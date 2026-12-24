import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, getCategoryBySlug, type Category } from '../config/categories';

export type Post = CollectionEntry<'posts'>;

const isPublished = (p: Post) =>
  !p.data.draft && p.data.publishedAt.getTime() <= Date.now();

/** Newest first. Drafts and future-dated posts are excluded from the build. */
export async function getPublishedPosts(): Promise<Post[]> {
  const all = await getCollection('posts');
  return all
    .filter(isPublished)
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getPostsByCategory(slug: string): Promise<Post[]> {
  const all = await getPublishedPosts();
  return all.filter((p) => p.data.category === slug);
}

/** Per-category published counts, for the homepage tiles. */
export async function getCategoryCounts(): Promise<Record<string, number>> {
  const all = await getPublishedPosts();
  const counts: Record<string, number> = {};
  for (const cat of CATEGORIES) counts[cat.slug] = 0;
  for (const p of all) counts[p.data.category] = (counts[p.data.category] ?? 0) + 1;
  return counts;
}

export function categoryOf(post: Post): Category {
  const cat = getCategoryBySlug(post.data.category);
  if (!cat) throw new Error(`Unknown category "${post.data.category}" on ${post.id}`);
  return cat;
}

export const postUrl = (post: Post) => `/posts/${post.id}/`;

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** ISO date for <time datetime> and structured data. */
export const isoDate = (d: Date) => d.toISOString();

export function readingTime(post: Post, body: string): number {
  if (post.data.readingMinutes) return post.data.readingMinutes;
  const words = body.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}

/**
 * Strip anything from author-supplied CSS that could escape the .post-body
 * sandbox or reach the network. The admin panel is single-user and trusted,
 * but defence in depth costs nothing here and protects against a stolen
 * admin session writing a malicious stylesheet.
 */
export function sanitizePostCss(css: string | undefined): string {
  if (!css) return '';
  const cleaned = cleanCssText(css);
  if (!cleaned.trim()) return '';
  /**
   * Wrap everything in `.post-body { ... }` using native CSS nesting, so an
   * author rule like `.callout {}` becomes `.post-body .callout {}` and can
   * never match anything in the site shell. If a browser were too old to
   * support nesting the rules are simply ignored — which fails closed rather
   * than leaking site-wide.
   */
  return `.post-body {\n${cleaned}\n}`;
}

function cleanCssText(css: string): string {
  return (
    css
      // No external fetches: @import, url(), image-set()
      .replace(/@import[^;]*;?/gi, '')
      .replace(/url\s*\(/gi, 'blocked-url(')
      .replace(/image-set\s*\(/gi, 'blocked-image-set(')
      // No escaping the sandbox by styling the shell
      .replace(/(^|[\s,{}])(html|body|:root)\b/gi, '$1.post-body')
      // No JS-in-CSS legacy vectors
      .replace(/expression\s*\(/gi, 'blocked(')
      .replace(/javascript\s*:/gi, 'blocked:')
      .replace(/-moz-binding/gi, 'blocked')
      // No breaking out of the <style> element.
      // Only "</style>" can actually terminate a style element, but rather
      // than depend on that, drop "<" entirely. CSS needs ">" (the child
      // combinator) but has no real use for "<" outside media range syntax,
      // so this kills every possible tag opening at negligible cost.
      .replace(/</g, '')
      .replace(/-->/g, '')
      // Keep it from covering the whole viewport
      .replace(/position\s*:\s*fixed/gi, 'position: static')
      .slice(0, 20000)
  );
}
