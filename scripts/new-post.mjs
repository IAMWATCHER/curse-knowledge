#!/usr/bin/env node
/**
 * Scaffold a new post.
 *
 *   npm run new-post -- "Your Post Title" tech-ai
 *
 * Creates src/content/posts/<slug>.md with today's date and valid
 * frontmatter, so the build cannot fail on a typo'd category or a missing
 * required field. Prints the path and the next commands.
 */

import { writeFile, access, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const POSTS = join(ROOT, 'src', 'content', 'posts');

// Kept in step with src/config/categories.ts
const CATEGORIES = [
  'history-geopolitics',
  'myths-theories-facts',
  'programming',
  'stories-people',
  'tech-ai',
  'universe-earth',
];

const [, , rawTitle, rawCategory] = process.argv;

if (!rawTitle) {
  console.error(`
Usage:  npm run new-post -- "Your Post Title" <category>

Categories:
${CATEGORIES.map((c) => `  ${c}`).join('\n')}

Example:
  npm run new-post -- "Kessler Syndrome Explained" universe-earth
`);
  process.exit(1);
}

const category = rawCategory ?? 'tech-ai';
if (!CATEGORIES.includes(category)) {
  console.error(`\n  "${category}" is not a category.\n`);
  console.error(`  Valid: ${CATEGORIES.join(', ')}\n`);
  process.exit(1);
}

const slug = rawTitle
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9\s-]/g, '')
  .trim()
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
  .slice(0, 60);

if (!slug) {
  console.error('\n  That title produced an empty slug. Use some letters or digits.\n');
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const file = join(POSTS, `${slug}.md`);

try {
  await access(file);
  console.error(`\n  ${slug}.md already exists. Pick another title or edit that file.\n`);
  process.exit(1);
} catch {
  /* good — it does not exist */
}

// Escape single quotes for the YAML single-quoted scalar.
const yamlSafe = (s) => s.replace(/'/g, "''");

const body = `---
title: '${yamlSafe(rawTitle)}'
description: 'TODO: 120-160 characters. This is the Google result snippet and the category card excerpt. Write it as a promise the post keeps.'
category: '${category}'
publishedAt: ${today}
tags: []
draft: true
---

Opening paragraph. Say the thing. No throat-clearing, no "in this article we
will explore".

## First subheading

Body. Headings start at ## — the template supplies the <h1>.

## Second subheading

More body.
`;

await mkdir(POSTS, { recursive: true });
await writeFile(file, body, 'utf8');

console.log(`
  Created  src/content/posts/${slug}.md
  URL      /posts/${slug}/
  Category ${category}

  It is draft: true, so it will not build until you flip that to false.

  Next:
    1. Write it
    2. Fill in the description and tags
    3. Set draft: false
    4. git add . && git commit -m "Post: ${rawTitle}" && git push
`);
