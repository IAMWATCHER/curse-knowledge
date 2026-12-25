// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { SITE } from './src/config/site.ts';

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
      changefreq: 'weekly',
      lastmod: new Date(),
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
