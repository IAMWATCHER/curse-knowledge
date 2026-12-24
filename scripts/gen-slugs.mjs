#!/usr/bin/env node
/**
 * Generate worker/post-slugs.json — the allowlist of slugs the API will
 * accept writes for.
 *
 * Why an allowlist at all, when every query is a bound prepared statement and
 * injection is already impossible? Because injection is not the only way to
 * abuse a write endpoint. Without this, anyone could POST reactions for
 * slugs that do not exist and keep inventing new ones, growing the table
 * without bound. D1's free plan caps a database at 500 MB, and the daily
 * write allowance is 100,000 rows. An allowlist caps the reactions table at
 * (number of published posts x number of reaction kinds) rows, permanently —
 * currently a few dozen. That is a structural guarantee, not a rate limit
 * that an attacker can wait out.
 *
 * The rule below must stay identical to getPublishedPosts() in
 * src/lib/posts.ts: not a draft, and published at or before now. A post
 * dated in the future has no page built for it, so it must not accept
 * reactions either.
 *
 * Regenerated on every build, so the list cannot drift from the content.
 */

import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, relative, extname, sep } from 'node:path';

const POSTS_DIR = join('src', 'content', 'posts');
const OUT = join('worker', 'post-slugs.json');

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

/**
 * Read just the two frontmatter fields that decide visibility.
 *
 * A full YAML parser is deliberately avoided: it would be another dependency
 * in the build, and the content schema is validated properly by Zod during
 * `astro build` anyway. This only has to agree with that on draft and date.
 */
function readVisibility(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!m) return { draft: false, publishedAt: null };
  const fm = m[1];

  const draft = /^draft:\s*true\s*$/im.test(fm);

  const dateMatch = /^publishedAt:\s*(.+?)\s*$/im.exec(fm);
  let publishedAt = null;
  if (dateMatch) {
    const value = dateMatch[1].replace(/^['"]|['"]$/g, '');
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) publishedAt = parsed;
  }
  return { draft, publishedAt };
}

const now = Date.now();
const slugs = [];
const skipped = [];

for await (const file of walk(POSTS_DIR)) {
  const ext = extname(file).toLowerCase();
  if (ext !== '.md' && ext !== '.mdx') continue;

  // Astro's glob loader ids are the path relative to `base`, without the
  // extension, with posix separators.
  const id = relative(POSTS_DIR, file).slice(0, -ext.length).split(sep).join('/');

  const { draft, publishedAt } = readVisibility(await readFile(file, 'utf8'));
  if (draft) {
    skipped.push(`${id} (draft)`);
  } else if (publishedAt && publishedAt.getTime() > now) {
    skipped.push(`${id} (future-dated)`);
  } else {
    slugs.push(id);
  }
}

slugs.sort();

await mkdir('worker', { recursive: true });
await writeFile(OUT, JSON.stringify(slugs, null, 2) + '\n', 'utf8');

console.log(
  `  post-slugs.json written — ${slugs.length} published` +
    (skipped.length ? `, ${skipped.length} excluded: ${skipped.join(', ')}` : '')
);
