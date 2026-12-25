/**
 * Which categories have an abstract header signature drawn for them.
 *
 * The post page reads this to decide how much top padding the article needs:
 * a signature gets its own band above the breadcrumb rather than sitting
 * behind it, because a network of lines crossing small uppercase text makes
 * both harder to read.
 *
 * Add a slug here only once its artwork exists in CategorySignature.astro, or
 * the page will reserve empty space for a drawing that never arrives.
 */
export const SIGNATURE_CATEGORIES: readonly string[] = ['tech-ai'];

export function hasSignature(slug: string): boolean {
  return SIGNATURE_CATEGORIES.includes(slug);
}
