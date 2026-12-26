#!/usr/bin/env node
/**
 * CURSE_KNOWLEDGE — local posting tool.
 *
 *   npm run admin   →   http://127.0.0.1:4455
 *
 * This replaces the web admin panel that was originally planned. That design
 * would have needed a GitHub token with write access stored as a Worker
 * secret, on a repository that auto-deploys — so anyone who obtained it could
 * push code that ships straight to the live site, and read the commit history
 * while they were at it. For a solo operator who already has the repository on
 * disk, that is a large permanent attack surface bought for the convenience of
 * posting from a phone.
 *
 * So this runs on the author's machine instead. It has no public surface, no
 * stored credential, and no login — because there is nothing to log in to.
 * Posts are written as Markdown files; publishing is `git push`, same as any
 * other change.
 *
 * What it is actually for: the three things that are genuinely awkward by hand.
 *   1. Frontmatter that satisfies the content schema, validated before saving,
 *      so a typo fails here instead of breaking the deploy.
 *   2. Images stripped of EXIF (which carries GPS and camera serials — a real
 *      deanonymisation risk for an anonymous author) and resized.
 *   3. A preview of what the per-post CSS becomes after sanitising, using the
 *      very same function the site runs.
 *
 * Security, despite being local-only: a page in the author's browser could
 * otherwise POST to this server, and DNS rebinding could point a hostile
 * hostname at 127.0.0.1. Hence the Host and Origin checks below. It binds to
 * the loopback interface only and must never be exposed to a network.
 */

import { createServer } from 'node:http';
import { readFile, writeFile, readdir, mkdir, stat, rename } from 'node:fs/promises';
import { join, extname, basename, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { sanitizePostCss } from '../../src/lib/sanitize-css.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const POSTS_DIR = join(ROOT, 'src', 'content', 'posts');
const IMAGES_DIR = join(POSTS_DIR, 'images');
/**
 * Deleted posts land here rather than being unlinked.
 *
 * A post already committed is recoverable from Git, but one written and
 * deleted in the same session is not — and that is exactly when a misclick
 * costs real work. The folder is outside src/ so the content loader never
 * sees it, and gitignored so it never ships.
 */
const TRASH_DIR = join(ROOT, '.post-trash');
const PORT = Number(process.env.ADMIN_PORT ?? 4455);
const HOST = '127.0.0.1';
const ORIGIN = `http://${HOST}:${PORT}`;

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_WIDTH = 1600;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/* ------------------------------------------------------------------ *
 * Categories
 *
 * Read out of the TypeScript config by pattern rather than imported,
 * because that module pulls in lucide-react icon components which bare
 * Node cannot resolve. Only the slug and label are needed here. If the
 * shape of that file ever changes this fails loudly at startup rather
 * than silently offering an empty dropdown.
 * ------------------------------------------------------------------ */
async function loadCategories() {
  const source = await readFile(join(ROOT, 'src', 'config', 'categories.ts'), 'utf8');
  const found = [];
  const re = /slug:\s*'([^']+)'[\s\S]{0,400}?label:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(source)) !== null) found.push({ slug: m[1], label: m[2] });
  if (found.length === 0) {
    throw new Error(
      'Could not read any categories from src/config/categories.ts — the file format may have changed.'
    );
  }
  return found;
}

/**
 * Animations, read out of the registry by pattern for the same reason as the
 * categories: that module is TypeScript, and this tool runs under bare Node.
 * Only id, category and name are needed here.
 */
async function loadAnimations() {
  const src = await readFile(join(ROOT, 'src', 'config', 'animations.ts'), 'utf8');
  const found = [];
  const re = /id:\s*'([^']+)',\s*category:\s*'([^']+)',\s*name:\s*'([^']+)'/g;
  let m;
  while ((m = re.exec(src)) !== null) found.push({ id: m[1], category: m[2], name: m[3] });
  if (found.length === 0) {
    throw new Error('Could not read any animations from src/config/animations.ts.');
  }
  return found;
}

/* ------------------------------------------------------------------ *
 * Frontmatter
 * ------------------------------------------------------------------ */

function splitFrontmatter(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) return { fm: '', body: raw };
  return { fm: m[1], body: m[2] };
}

/** Enough YAML to read back what this tool writes. Not a general parser. */
function parseFrontmatter(fm) {
  const data = {};
  const lines = fm.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = /^([A-Za-z][A-Za-z0-9_]*):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1];
    let value = m[2];

    if (/^\|2?-?$/.test(value)) {
      // Block scalar: take the following indented lines.
      const block = [];
      let j = i + 1;
      for (; j < lines.length; j++) {
        if (lines[j].trim() === '') {
          block.push('');
          continue;
        }
        if (!/^\s{2,}/.test(lines[j])) break;
        block.push(lines[j].replace(/^ {2}/, ''));
      }
      i = j - 1;
      data[key] = block.join('\n').replace(/\n+$/, '');
      continue;
    }

    if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, '').replace(/''/g, "'"))
        .filter(Boolean);
      continue;
    }

    if (value === 'true' || value === 'false') {
      data[key] = value === 'true';
      continue;
    }

    data[key] = value.replace(/^'(.*)'$/s, '$1').replace(/^"(.*)"$/s, '$1').replace(/''/g, "'");
  }
  return data;
}

/** YAML single-quoted scalar, on one line. The only escape is a doubled quote. */
const q = (s) => `'${String(s).replace(/\s*[\r\n]+\s*/g, ' ').replace(/'/g, "''")}'`;

function buildFrontmatter(d) {
  const out = [];
  out.push(`title: ${q(d.title)}`);
  out.push(`description: ${q(d.description)}`);
  out.push(`category: ${q(d.category)}`);
  out.push(`publishedAt: ${d.publishedAt}`);
  if (d.updatedAt) out.push(`updatedAt: ${d.updatedAt}`);
  if (d.heroImage) {
    out.push(`heroImage: ${q(d.heroImage)}`);
    if (d.heroAlt) out.push(`heroAlt: ${q(d.heroAlt)}`);
  }
  out.push(`tags: [${(d.tags ?? []).map(q).join(', ')}]`);
  if (d.animation) out.push(`animation: ${q(d.animation)}`);
  if (d.draft) out.push('draft: true');
  if (d.customCss && d.customCss.trim()) {
    // "|2" states the indent. With a bare "|", YAML guesses it from the first
    // line, and CSS that starts with a space would break the build.
    out.push('customCss: |2');
    for (const line of d.customCss.replace(/\r\n/g, '\n').split('\n')) {
      out.push(`  ${line}`);
    }
  }
  return out.join('\n');
}

/* ------------------------------------------------------------------ *
 * Validation — mirrors the Zod schema in src/content.config.ts so that
 * a mistake surfaces here rather than as a failed build or, worse, a
 * failed deploy.
 * ------------------------------------------------------------------ */
const realDate = (s) => {
  const t = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s;
};

function validate(d, categories, animations) {
  const errors = [];
  const title = (d.title ?? '').trim();
  const description = (d.description ?? '').trim();

  if (!title) errors.push('Title is required.');
  else if (title.length > 120) errors.push(`Title is ${title.length} characters; the limit is 120.`);

  if (description.length < 50)
    errors.push(`Description is ${description.length} characters; at least 50 are required.`);
  else if (description.length > 300)
    errors.push(`Description is ${description.length} characters; the limit is 300.`);

  if (!categories.some((c) => c.slug === d.category)) errors.push('Pick a category.');

  if (!SLUG_RE.test(d.slug ?? ''))
    errors.push('Slug must be lowercase letters, digits and single hyphens.');

  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.publishedAt ?? ''))
    errors.push('Publish date must look like 2026-12-24.');
  else if (!realDate(d.publishedAt)) errors.push(`${d.publishedAt} is not a real date.`);

  if (!(d.body ?? '').trim()) errors.push('The post has no body.');

  if (d.animation && !animations.some((a) => a.id === d.animation))
    errors.push(`Unknown animation "${d.animation}".`);

  return errors;
}

/* ------------------------------------------------------------------ *
 * Request helpers
 * ------------------------------------------------------------------ */

function send(res, status, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    // No other website may show this tool in a frame or read its answers.
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    ...extra,
  });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

async function readBody(req, limit) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error('too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Reject requests that did not come from this tool's own page.
 *
 * The Host check is the DNS-rebinding defence: a hostile domain can resolve to
 * 127.0.0.1, but the browser still sends that hostname in Host, so pinning it
 * to the loopback literals keeps such a page from reaching this server.
 */
function originOk(req, method) {
  const host = req.headers.host ?? '';
  const hostName = host.split(':')[0];
  if (hostName !== '127.0.0.1' && hostName !== 'localhost') return false;
  if (method === 'GET') return true;
  const origin = req.headers.origin;
  return origin === ORIGIN || origin === `http://localhost:${PORT}`;
}

/* ------------------------------------------------------------------ *
 * Posts on disk
 * ------------------------------------------------------------------ */

async function listPosts() {
  let entries = [];
  try {
    entries = await readdir(POSTS_DIR, { withFileTypes: true });
  } catch {
    return [];
  }
  const posts = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    const ext = extname(e.name).toLowerCase();
    if (ext !== '.md' && ext !== '.mdx') continue;
    const full = join(POSTS_DIR, e.name);
    const raw = await readFile(full, 'utf8');
    const { fm } = splitFrontmatter(raw);
    const data = parseFrontmatter(fm);
    const info = await stat(full);
    posts.push({
      slug: basename(e.name, ext),
      title: data.title ?? e.name,
      category: data.category ?? '',
      publishedAt: data.publishedAt ?? '',
      updatedAt: data.updatedAt ?? '',
      tags: data.tags ?? [],
      draft: data.draft === true,
      touchedMs: info.mtimeMs,
    });
  }
  // Ordered by when the file was last written, so whatever you just edited is
  // at the top. Publish date would bury a correction to an old post.
  posts.sort((a, b) => b.touchedMs - a.touchedMs);
  return posts;
}

/** JPEG, PNG, GIF or WebP, judged by content rather than by filename. */
function imageKind(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (/^GIF8[79]a$/.test(b.toString('latin1', 0, 6))) return 'gif';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** Refuse any path that would land outside the posts directory. */
function postPath(slug) {
  if (!SLUG_RE.test(slug)) throw new Error('bad slug');
  const target = join(POSTS_DIR, `${slug}.md`);
  const rel = relative(POSTS_DIR, target);
  if (rel.startsWith('..') || rel.includes(sep)) throw new Error('bad slug');
  return target;
}

/* ------------------------------------------------------------------ *
 * Routes
 * ------------------------------------------------------------------ */

const categories = await loadCategories();
const animations = await loadAnimations();

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', ORIGIN);

  if (!originOk(req, req.method ?? 'GET')) {
    return send(res, 403, { ok: false, errors: ['Blocked: request did not come from this tool.'] });
  }

  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      // The preview shows raw HTML from the post. This policy lets only the
      // tool's own script run, so pasted text cannot act as code here, and it
      // blocks outside images, which would show this computer's address to
      // whoever hosts them.
      const nonce = randomBytes(16).toString('base64');
      const page = await readFile(join(HERE, 'ui.html'), 'utf8');
      const html = page.replace('<script type="module">', `<script type="module" nonce="${nonce}">`);
      return send(res, 200, html, 'text/html; charset=utf-8', {
        'Content-Security-Policy':
          `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; ` +
          `img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      });
    }

    if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
      return send(res, 200, { ok: true, categories, animations, posts: await listPosts() });
    }

    if (req.method === 'GET' && url.pathname === '/api/post') {
      const slug = url.searchParams.get('slug') ?? '';
      const raw = await readFile(postPath(slug), 'utf8');
      const { fm, body } = splitFrontmatter(raw);
      return send(res, 200, { ok: true, slug, data: parseFrontmatter(fm), body });
    }

    if (req.method === 'POST' && url.pathname === '/api/sanitize') {
      const payload = JSON.parse((await readBody(req, 200_000)).toString('utf8'));
      return send(res, 200, { ok: true, css: sanitizePostCss(payload.css ?? '') });
    }

    if (req.method === 'POST' && url.pathname === '/api/save') {
      const d = JSON.parse((await readBody(req, 2_000_000)).toString('utf8'));
      const errors = validate(d, categories, animations);
      if (errors.length) return send(res, 400, { ok: false, errors });

      const target = postPath(d.slug);

      // Creating must not silently replace an existing post.
      if (!d.overwrite) {
        try {
          await stat(target);
          return send(res, 409, {
            ok: false,
            errors: [`A post called "${d.slug}" already exists. Open it from the list to edit it.`],
          });
        } catch {
          /* does not exist — good */
        }
      }

      // Recording an update is the author's call, not automatic: a typo fix
      // should not tell every reader the piece has changed.
      if (d.markUpdated) {
        // Never earlier than the publish date, which can happen just after midnight.
        const today = new Date().toISOString().slice(0, 10);
        d.updatedAt = today < d.publishedAt ? d.publishedAt : today;
      } else if (!d.keepUpdatedAt) {
        delete d.updatedAt;
      }

      const body = d.body.replace(/\r\n/g, '\n').trim();
      await writeFile(target, `---\n${buildFrontmatter(d)}\n---\n\n${body}\n`, 'utf8');
      const waits = !d.draft && Date.parse(`${d.publishedAt}T00:00:00Z`) > Date.now();
      return send(res, 200, {
        ok: true,
        slug: d.slug,
        path: relative(ROOT, target),
        updatedAt: d.updatedAt ?? '',
        note: waits
          ? `The date ${d.publishedAt} has not started yet (dates run on UTC), so this post stays hidden until you build again after that. For it to appear now, use an earlier date.`
          : '',
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/delete') {
      const d = JSON.parse((await readBody(req, 10_000)).toString('utf8'));
      const target = postPath(d.slug);
      await stat(target); // throws into the 400 handler if it is not there
      await mkdir(TRASH_DIR, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      const resting = join(TRASH_DIR, `${d.slug}--${stamp}.md`);
      await rename(target, resting);
      return send(res, 200, { ok: true, movedTo: relative(ROOT, resting) });
    }

    if (req.method === 'POST' && url.pathname === '/api/image') {
      let original = 'image';
      try {
        original = decodeURIComponent(String(req.headers['x-filename'] ?? 'image'));
      } catch {
        /* keep the default name */
      }
      const bytes = await readBody(req, MAX_IMAGE_BYTES);

      // Decided from the file's own first bytes, before any decoder sees it.
      // AVIF, HEIC, SVG and TIFF are refused: their decoders are where serious
      // image exploits keep turning up, and a blog does not need them.
      if (!imageKind(bytes)) {
        return send(res, 400, {
          ok: false,
          errors: ['Use a JPG, PNG, WebP or GIF. For any other type, take a screenshot of it first.'],
        });
      }

      const stem =
        basename(original, extname(original))
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 60) || 'image';

      const image = sharp(bytes, { failOn: 'error' });
      const meta = await image.metadata();
      if (!meta.width) return send(res, 400, { ok: false, errors: ['Not a readable image.'] });

      const isPng = meta.format === 'png';
      const ext = isPng ? '.png' : '.jpg';

      // sharp drops EXIF unless withMetadata() is called, so simply passing the
      // image through strips GPS coordinates, camera serial numbers and
      // timestamps. For an author publishing anonymously that is the single
      // most valuable thing this tool does. rotate() first so the orientation
      // tag is baked into the pixels before it is discarded.
      let pipeline = image.rotate();
      if (meta.width > MAX_IMAGE_WIDTH) pipeline = pipeline.resize({ width: MAX_IMAGE_WIDTH });
      pipeline = isPng
        ? pipeline.png({ compressionLevel: 9 })
        : pipeline.jpeg({ quality: 82, mozjpeg: true });

      await mkdir(IMAGES_DIR, { recursive: true });
      const out = await pipeline.toBuffer();

      // Another post may already use this filename. Add -2, -3 and so on
      // instead of replacing its picture. The same picture twice is reused.
      let name = `${stem}${ext}`;
      for (let n = 2; ; n++) {
        const taken = await readFile(join(IMAGES_DIR, name)).catch(() => null);
        if (!taken || taken.equals(out)) break;
        name = `${stem}-${n}${ext}`;
      }
      await writeFile(join(IMAGES_DIR, name), out);

      return send(res, 200, {
        ok: true,
        path: `./images/${name}`,
        was: `${(bytes.length / 1024).toFixed(0)} KB`,
        now: `${(out.length / 1024).toFixed(0)} KB`,
        strippedExif: Boolean(meta.exif) || Boolean(meta.icc),
      });
    }

    return send(res, 404, { ok: false, errors: ['Not found'] });
  } catch (err) {
    return send(res, 400, { ok: false, errors: [err?.message ?? 'Request failed'] });
  }
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  CURSE_KNOWLEDGE posting tool');
  console.log(`  ${ORIGIN}`);
  console.log('');
  console.log(`  categories: ${categories.map((c) => c.slug).join(', ')}`);
  console.log(`  animations: ${animations.length}`);
  console.log(`  posts dir:  ${relative(ROOT, POSTS_DIR)}`);
  console.log('');
  console.log('  Loopback only — not reachable from any other machine.');
  console.log('  Ctrl+C to stop.');
  console.log('');
});
