/**
 * CURSE_KNOWLEDGE — API Worker
 *
 * Serves exactly three endpoints under /api/. Everything else on the site is a
 * static file served by Cloudflare's asset layer without invoking this script
 * at all — see `run_worker_first` in wrangler.jsonc. That split is what keeps
 * the site inside the Workers free plan: static asset requests are free and
 * unlimited, while Worker invocations are capped at 100,000 a day per account.
 * Setting `run_worker_first: true` instead of the path array would route every
 * image and stylesheet through here and burn that allowance in a day.
 *
 *   GET  /api/reactions?slug=...   totals for one post
 *   POST /api/reactions            increment one reaction on one post
 *   POST /api/feedback             private message to the operator
 *
 * Security posture, in order of what actually stops an attack:
 *
 *  1. Every SQL statement is a prepared statement with bound parameters. No
 *     query is assembled by string concatenation or interpolation anywhere in
 *     this file. This is what makes SQL injection structurally impossible
 *     rather than merely filtered against.
 *  2. Writes are accepted only for slugs in a build-time allowlist, so the
 *     tables cannot be grown with invented keys.
 *  3. State-changing requests must carry a same-origin `Origin` header, which
 *     blocks cross-site form posts.
 *  4. Bodies are size-capped before parsing, so a huge payload is rejected
 *     without being read into memory.
 *  5. Both write paths are rate limited.
 *
 * Note that `_headers` does NOT apply to responses from this Worker — it only
 * covers static asset responses — so the security headers for API responses
 * are set here, in secureHeaders().
 */

import { REACTION_IDS } from '../src/config/reactions';
import POST_SLUGS from './post-slugs.json';

/**
 * Minimal structural type for the Rate Limiting binding, declared locally
 * rather than imported so this file does not depend on a particular version
 * of the Workers type package shipping it.
 */
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  REACT_LIMITER: RateLimiter;
  FEEDBACK_LIMITER: RateLimiter;
  /**
   * Comma-separated allowed origins. A list rather than one value so that
   * attaching a custom domain later does not break writes during the window
   * when both the workers.dev host and the new domain serve the site.
   */
  SITE_ORIGIN: string;
}

const SLUGS: ReadonlySet<string> = new Set(POST_SLUGS as string[]);
const KINDS: ReadonlySet<string> = new Set(REACTION_IDS);

/** Reject before parsing. Legitimate bodies here are a few hundred bytes. */
const MAX_BODY_BYTES = 8_192;
const FEEDBACK_MIN_CHARS = 10;
const FEEDBACK_MAX_CHARS = 4_000;
/** Longest slug the allowlist could contain, plus slack. Bounds the Set probe. */
const MAX_SLUG_CHARS = 200;

/**
 * How long the EDGE may reuse a totals response, in seconds.
 *
 * Expressed as s-maxage with max-age=0 so the saving lands on D1 reads without
 * the browser also caching it. A plain `max-age` here looks equivalent and is
 * not: the reader's own browser then serves the pre-click totals back on the
 * next navigation, so someone reacts, reloads, and watches their reaction
 * vanish for half a minute.
 *
 * max-age=0 means the browser revalidates every time, which reaches this
 * Worker — but that costs nothing extra, since any request to /api/* is an
 * invocation regardless, and the Cache API lookup still spares the query.
 * `no-store` is not an option: the Cache API refuses to store such a response,
 * which would defeat the point.
 */
const TOTALS_TTL_SECONDS = 30;
const TOTALS_CACHE_CONTROL = `public, max-age=0, s-maxage=${TOTALS_TTL_SECONDS}`;

function secureHeaders(cacheControl: string): Headers {
  return new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    // A JSON response should never be treated as a document or framed.
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    Vary: 'Origin',
  });
}

function json(data: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(data), { status, headers: secureHeaders(cacheControl) });
}

/**
 * Generic failure. Deliberately says nothing about which check failed or what
 * the database did: an error message is free reconnaissance.
 */
function fail(status: number): Response {
  return json({ ok: false }, status);
}

/**
 * Browsers send `Origin` on every POST, same-origin included, so requiring it
 * costs nothing and rejects cross-site submissions outright.
 */
function originAllowed(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;
  return env.SITE_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .includes(origin);
}

/**
 * Parse a JSON body, enforcing the size cap first.
 *
 * Content-Length is checked as a cheap early out, but it is attacker-supplied
 * and absent on chunked requests, so the body is also counted as it arrives
 * and dropped the moment it passes the cap. Returns null on anything
 * malformed; callers turn that into a generic 400.
 */
async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const type = request.headers.get('Content-Type') ?? '';
  if (!type.toLowerCase().includes('application/json')) return null;

  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;

  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** A string field of bounded length, or null. */
function str(value: unknown, maxChars: number): string | null {
  if (typeof value !== 'string') return null;
  if (value.length > maxChars) return null;
  return value;
}

/**
 * Rate limit key.
 *
 * The client IP is passed to the limiter unhashed and is never stored. Hashing
 * it first would be theatre: the limiter is Cloudflare's own edge, which
 * already terminates the connection and therefore already knows the address.
 * What matters for the site's privacy promise is that nothing here writes the
 * address to the database or to a log, and nothing does.
 */
function clientKey(request: Request, scope: string): string {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  return `${scope}:${ip}`;
}

function totalsCacheKey(url: URL, slug: string): Request {
  return new Request(`${url.origin}/api/reactions?slug=${encodeURIComponent(slug)}`, {
    method: 'GET',
  });
}

/** Fill in zeros so the shape is identical whether or not rows exist yet. */
function shapeCounts(rows: { kind: string; count: number }[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of REACTION_IDS) counts[id] = 0;
  for (const row of rows) {
    // Ignore kinds retired from the config but still present in storage.
    if (KINDS.has(row.kind)) counts[row.kind] = row.count;
  }
  return counts;
}

async function getReactions(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL
): Promise<Response> {
  const slug = str(url.searchParams.get('slug'), MAX_SLUG_CHARS);
  if (!slug || !SLUGS.has(slug)) return fail(404);

  const cache = caches.default;
  const key = totalsCacheKey(url, slug);
  const hit = await cache.match(key);
  if (hit) return hit;

  const { success } = await env.REACT_LIMITER.limit({ key: clientKey(request, 'reactions-read') });
  if (!success) return fail(429);

  const result = await env.DB.prepare('SELECT kind, count FROM reactions WHERE slug = ?1')
    .bind(slug)
    .all<{ kind: string; count: number }>();

  const response = json(
    { ok: true, counts: shapeCounts(result.results ?? []) },
    200,
    TOTALS_CACHE_CONTROL
  );
  ctx.waitUntil(cache.put(key, response.clone()));
  return response;
}

async function postReaction(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL
): Promise<Response> {
  if (!originAllowed(request, env)) return fail(403);

  const body = await readJson(request);
  if (!body) return fail(400);

  const slug = str(body.slug, MAX_SLUG_CHARS);
  const kind = str(body.kind, 64);
  if (!slug || !kind || !SLUGS.has(slug) || !KINDS.has(kind)) return fail(400);

  const { success } = await env.REACT_LIMITER.limit({ key: clientKey(request, 'reactions-write') });
  if (!success) return fail(429);

  // One transaction: increment, then read back the post's totals. The upsert
  // means a post's first reaction needs no seeded row.
  const statements = await env.DB.batch<{ kind: string; count: number }>([
    env.DB.prepare(
      `INSERT INTO reactions (slug, kind, count) VALUES (?1, ?2, 1)
       ON CONFLICT(slug, kind) DO UPDATE SET count = count + 1`
    ).bind(slug, kind),
    env.DB.prepare('SELECT kind, count FROM reactions WHERE slug = ?1').bind(slug),
  ]);

  const totals = statements[1]?.results ?? [];

  // The cached totals are now wrong; drop them so the next read is accurate.
  ctx.waitUntil(caches.default.delete(totalsCacheKey(url, slug)));

  return json({ ok: true, counts: shapeCounts(totals) });
}

async function postFeedback(request: Request, env: Env): Promise<Response> {
  if (!originAllowed(request, env)) return fail(403);

  const body = await readJson(request);
  if (!body) return fail(400);

  const message = str(body.body, FEEDBACK_MAX_CHARS)?.trim();
  if (!message || message.length < FEEDBACK_MIN_CHARS) return fail(400);

  // Optional, but if supplied it must be a real post. Rejecting an unknown
  // slug rather than quietly storing null keeps tampering visible.
  let slug: string | null = null;
  if (body.slug !== undefined && body.slug !== null && body.slug !== '') {
    slug = str(body.slug, MAX_SLUG_CHARS);
    if (!slug || !SLUGS.has(slug)) return fail(400);
  }

  // A honeypot field: hidden from people by CSS, so anything filled it in is
  // automated. Accepted with 200 so the bot has no signal to adapt to.
  if (typeof body.website === 'string' && body.website !== '') {
    return json({ ok: true });
  }

  const { success } = await env.FEEDBACK_LIMITER.limit({ key: clientKey(request, 'feedback') });
  if (!success) return fail(429);

  await env.DB.prepare(
    'INSERT INTO feedback (created_at, slug, body, status) VALUES (?1, ?2, ?3, ?4)'
  )
    .bind(Date.now(), slug, message, 'new')
    .run();

  return json({ ok: true });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Defensive: with the current config only /api/* reaches this script, but
    // if that is ever changed, fall through to the asset layer rather than
    // 404ing the entire site.
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (url.pathname === '/api/reactions') {
        if (request.method === 'GET') return await getReactions(request, env, ctx, url);
        if (request.method === 'POST') return await postReaction(request, env, ctx, url);
        return fail(405);
      }

      if (url.pathname === '/api/feedback') {
        if (request.method === 'POST') return await postFeedback(request, env);
        return fail(405);
      }

      return fail(404);
    } catch {
      // Never surface an exception message or stack to the client.
      return fail(500);
    }
  },
} satisfies ExportedHandler<Env>;
