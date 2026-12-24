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
 * Per-post CSS sanitiser.
 *
 * Re-exported rather than defined here so the local posting tool can import
 * the very same function under bare Node and show an exact preview of what
 * the site will render. See src/lib/sanitize-css.mjs for why it lives there.
 */
export { sanitizePostCss } from './sanitize-css.mjs';
