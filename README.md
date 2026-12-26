# CURSE_KNOWLEDGE

Static blog built with Astro. Every post is rendered to real HTML at build
time and served from Cloudflare's edge.

## Running it locally

```bash
npm install     # first time only
npm run dev     # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run admin` | Posting tool, on this computer only |
| `npm run check` | Type-check the API |

Requires Node 22 or newer (pinned in `.nvmrc` and `package.json`).

## Writing a post

Create `src/content/posts/your-slug.md`. The filename becomes the URL:
`your-slug.md` is served at `/posts/your-slug/`.

```markdown
---
title: 'Post title, 50-60 characters'
description: 'Summary, 120-160 characters. Used as the meta description and the card excerpt.'
category: 'tech-ai'
publishedAt: 2026-12-28
heroImage: './images/your-image.jpg'
heroAlt: 'Plain description of the image'
tags: ['tag one', 'tag two']
draft: false
---

Body in Markdown. Start headings at `##` — the template supplies the `<h1>`.
```

`category` must be one of the slugs in `src/config/categories.ts`:
`history-geopolitics`, `myths-theories-facts`, `programming`,
`stories-people`, `tech-ai`, `universe-earth`. Anything else fails the build
deliberately, so a typo can never ship a miscategorised post.

`draft: true` excludes a post from the build entirely. A `publishedAt` date in
the future does the same until the next build after that date.

Easier: run `npm run admin` and write the post there. It also strips hidden data
(GPS position, camera serial number) from photos. If you add an image by hand,
**strip its EXIF first**.

## Where things live

| Path | Contains |
| --- | --- |
| `src/config/site.ts` | Site name, URL, author, nav and footer links |
| `src/config/categories.ts` | Categories, slugs, icons, per-theme accents |
| `src/styles/global.css` | Theme tokens for all three modes |
| `src/lib/posts.ts` | Post queries, date helpers, CSS sanitiser |
| `src/lib/globalStats.ts` | Modelled figures for the homepage scan panel |
| `src/components/` | Nav, footer, cards, homepage effects |
| `src/components/home-intro/` | The homepage intros; `src/config/home-intros.ts` lists which ones play |
| `worker/` | The reactions and feedback API |
| `src/pages/` | Routes |
| `src/content/posts/` | The posts themselves |

## Themes

Three modes, switched from the nav and stored in `localStorage` under
`ck-theme`:

- **dark** — neon on black, the original design
- **light** — white background, saturated accents, no glows
- **color** — page background becomes the category colour, text goes black

Colours live as CSS custom properties in `global.css`. Every text/background
pairing is verified against WCAG AA.

## Deploying

Pushing to `main` triggers a Cloudflare Workers build. Settings are in
`wrangler.jsonc`, plus:

| Field | Value |
| --- | --- |
| Build command | `npm run build` |
| Node version | 22 |

A failed build leaves the previous version live. Roll back from the
Cloudflare dashboard under Deployments.

**After attaching a custom domain**, change `url` in `src/config/site.ts`, the
sitemap line in `public/robots.txt`, and add the domain to `SITE_ORIGIN` in
`wrangler.jsonc` or reactions and feedback will be refused. Canonical tags, the sitemap and the
RSS feed all derive from that one value.

## Per-post custom CSS

The `customCss` frontmatter field is injected scoped under `.post-body` using
native CSS nesting, after being stripped of `@import`, `url()`, `position:
fixed`, `<`, and selectors targeting `html`, `body` or `:root`. A post cannot
restyle or break the site shell.

## Licence

Site content is the author's. Earth textures derive from NASA Blue Marble
imagery, which is public domain.
