import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES } from './config/categories';
import { ANIMATION_IDS } from './config/animations';

const categorySlugs = CATEGORIES.map((c) => c.slug) as [string, ...string[]];

/**
 * Posts collection.
 *
 * Right now this reads Markdown from src/content/posts/. When the Cloudflare
 * D1 backend lands, only the `loader` below changes — it becomes a custom
 * loader that fetches published rows from the Workers API at build time. The
 * schema, the pages and every component stay exactly as they are.
 */
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().max(120),
      /** Used verbatim as <meta name="description"> and as the card excerpt */
      description: z.string().min(50).max(300),
      category: z.enum(categorySlugs),
      publishedAt: z.coerce.date(),
      updatedAt: z.coerce.date().optional(),
      /** Side image on category cards and the social share image */
      heroImage: image().optional(),
      heroAlt: z.string().optional(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
      /**
       * Which full-screen intro plays on this post. Omitted means none —
       * there is deliberately no per-category default. Validated against the
       * registry, so a mistyped id fails the build instead of silently
       * showing nothing.
       */
      animation: z.enum(ANIMATION_IDS).optional(),
      /**
       * Per-post CSS authored in the admin panel. Injected scoped under
       * .post-body so a bad rule cannot escape and break the site shell.
       */
      customCss: z.string().optional(),
      /** Estimated reading time override; computed if absent */
      readingMinutes: z.number().optional(),
    }),
});

export const collections = { posts };
