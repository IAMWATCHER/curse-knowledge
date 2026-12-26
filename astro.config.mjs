// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { SITE } from './src/config/site.ts';

/**
 * Real "last changed" dates for the sitemap, read from each post. Stamping
 * every page with the build time instead teaches search engines to ignore it.
 */
const POSTS = new URL('./src/content/posts/', import.meta.url);
const changed = new Map();
for (const file of readdirSync(POSTS)) {
  if (!/\.mdx?$/.test(file)) continue;
  const text = readFileSync(new URL(file, POSTS), 'utf8');
  const day = (key) => new RegExp(`^${key}:\\s*['"]?(\\d{4}-\\d{2}-\\d{2})`, 'm').exec(text)?.[1];
  const date = day('updatedAt') ?? day('publishedAt');
  if (date) changed.set(`/posts/${file.replace(/\.mdx?$/, '')}/`, date);
}

export default defineConfig({
  /** Drives canonical URLs, sitemap and RSS. Change in src/config/site.ts only. */
  site: SITE.url,

  /**
   * 'static' prerenders every post to real HTML at build time — the whole
   * reason we moved off the Vite SPA. Crawlers get content, not an empty div.
   */
  output: 'static',

  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.includes('/admin') && !page.includes('/search') && !page.includes('/preview/'),
      serialize(item) {
        const date = changed.get(new URL(item.url).pathname);
        if (date) item.lastmod = date;
        return item;
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
    build: {
      // three.js is large; split it so it never blocks first paint.
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
          },
        },
      },
    },
  },

  build: {
    inlineStylesheets: 'auto',
  },

  image: {
    // Remote images are disallowed by default; we self-host everything.
    domains: [],
  },

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
});
