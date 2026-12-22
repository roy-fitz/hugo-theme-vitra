# Vitra

A blended liquid-glass Hugo theme. Glass that melts into the background — no outlines, no nested frames, no distortion. Just material, light, and water.

**Live demo:** https://hugo-theme-vitra.pages.dev

![Vitra dark](https://raw.githubusercontent.com/roy-fitz/hugo-theme-vitra/main/images/screenshot-dark.png)
![Vitra light](https://raw.githubusercontent.com/roy-fitz/hugo-theme-vitra/main/images/screenshot-light.png)

## Features

- **Blended liquid glass** — transparent surfaces with soft specular highlights; buttons and pills are invisible at rest and light up on hover, press down 1px on click
- **Five gradient palettes**, each with a light and a dark variant, switched by the theme palette button (shirt icon) and remembered across visits:
  - Aurora — soft blue and violet
  - Ocean — teal and sea blue
  - Sakura — cherry pink and rose
  - Indigo — indigo and violet, deep-night dark mode
  - Sand — sand gold and warm cream
- **Water ripple cursor** — moving the mouse skims ripples across the page surface; toggled by the droplet icon, on by default on desktop, off on mobile, respects `prefers-reduced-motion`
- **Unified controls** — every pill, button, and icon shares the same size, height, hover, and press states across all pages
- **Three-column layout** at 1133px and up (profile / content / about-quote-runtime, table of contents on article pages) that fluidly narrows instead of pushing the right rail off-screen; below 1133px, single column with a sticky top bar. Short viewports get a compact sidebar so nothing is cut off
- Search, archives timeline, tags, site runtime counter
- **Any number of social icons** — rows balance themselves (sidebar max four per row, never a lone icon), function controls on their own row
- Table of contents follows rotation: collapsed in single-column portrait, expanded in three-column landscape
- Code blocks with an overlay copy button (no empty toolbar bar); heading anchors clear the mobile top bar
- Light theme with a soft, low-saturation gradient; dark theme with deep aurora glow
- System fonts only, no webfont downloads, no JavaScript framework

## How Vitra differs from Nova

Vitra started from the Nova theme's source (itself derived from PaperMod) and reworks it substantially:

- A complete liquid-glass material layer in pure CSS: blended transparent surfaces, unified pills/buttons/icons, hover highlights and press states on every page
- Five switchable gradient palettes (light + dark each), remembered across visits
- A water-ripple cursor effect with a droplet toggle
- Layout elements rendered natively in templates — scripts only fill dynamic numbers and bind interactions, so there is no layout jump on hard refresh
- Inline CSS and pre-paint theme/palette resolution for a stable first frame

## Quick start

Requires **Hugo Extended ≥ 0.146**.

```bash
hugo new site my-blog
cd my-blog
git clone https://github.com/roy-fitz/hugo-theme-vitra.git themes/vitra
cp -r themes/vitra/exampleSite/content/. content/
cp -r themes/vitra/exampleSite/static/. static/
cp themes/vitra/exampleSite/hugo.toml hugo.toml
hugo server        # preview at http://localhost:1313
hugo --minify      # build to public/
```

Deploy `public/` anywhere static: Cloudflare Pages, GitHub Pages, Netlify, or your own server.

## Make it yours

1. Edit `hugo.toml` — site title, `author`, `description`, social links, quote, menu
2. Replace `static/images/avatar.webp` and the favicons in `static/`
3. Write posts in `content/posts/*.en.md`:

```markdown
---
title: "My Post"
date: 2026-01-01
slug: "my-post"
summary: "One-line summary for lists and search."
tags: ["example"]
---

> TL;DR: The short version, shown as a callout.

<!--more-->

## First heading

Body text…
```

## Configuration notes

- `params.widgets.quote` — fixed quote shown in the right sidebar. Remote quotes are off by default (`remote = false`). Set `remote = true` to fetch rotating quotes: the visitor's browser then requests the quote API directly (English sites: api.adviceslip.com; Chinese sites: v1.hitokoto.cn). If the request fails, the locally rendered quote stays as-is; no other service is tried.
- `params.sidebarMode` — left sidebar behavior on desktop: `smart` (default; starts aligned with the post tags, pins while scrolling, never pushed up at the page bottom) or `fixed` (always pinned at 84px)
- `params.tocMode` — table-of-contents behavior on desktop: `smart` (default; starts aligned with the post tags, pins while scrolling) or `fixed` (always pinned at 84px). TOC height is capped to the left sidebar with internal scrolling and scrollspy follow
- `params.siteStartDate` — start point for the Site Runtime counter
- `params.viewsApi` — optional JSON endpoint returning `{"views": N}`; when unset, no view counter is shown. [cf-views-api](https://github.com/roy-fitz/cf-views-api) is a ready-made backend for this, reading Cloudflare Web Analytics
- `params.authorUrl` — optional external URL for the homepage avatar and footer author link; defaults to the site home
- `params.articleTagTaxonomy` — taxonomy used for `article:tag` Open Graph tags; defaults to the language tag taxonomy (`tags`)
- `params.cloudflareBeaconToken` — optional Cloudflare Web Analytics beacon token; when unset, no beacon script is emitted
- `params.socialIcons` — any number of icons shown under the avatar, balanced across rows automatically; theme, palette, and water controls sit on the row below (homepage only on mobile)

- Content rendering — the theme defaults Goldmark `unsafe = true` so raw HTML in Markdown (and the `rawhtml` shortcode) renders as-is. That suits a personal blog where you write all content yourself. If your site accepts external contributions or pull requests from other authors, audit submitted content or disable it in your site config (`markup.goldmark.renderer.unsafe = false`), since raw HTML can carry scripts.
- Content Security Policy — interaction logic (palette, water ripple, greeting, runtime, view counter, TOC) lives in the external fingerprinted `vitra.js`, so a strict `script-src 'self'` works for it. A few anti-flash snippets stay inline by design (theme preference, palette/water state, critical CSS in `vitra_head.html`, and the optional Chinese-home redirect): under a strict CSP, allow those specific inline blocks with a hash or nonce in `script-src`/`style-src`, or accept a first-paint flash of the default theme. The `<noscript>` fallback styles likewise need a `style-src` hash/nonce to apply when JavaScript is disabled.
- Languages — UI translations are complete for English (`en`) and Simplified Chinese (`zh`) only. Other languages fall back to English strings; add an `i18n/<lang>.yaml` in your site to localize.

## Credits and licenses

Vitra is built on the [Nova](https://github.com/timoforge/hugo-theme-nova) Hugo theme (itself derived from PaperMod), with an original liquid-glass layer, palette system, and water effect.

- Hugo — Apache-2.0
- Nova / PaperMod — MIT (see `LICENSE`)
- GitHub icon — Simple Icons, CC0
- Mail / notebook icons — Lucide style, ISC
- Placeholder avatar and favicons — replace with your own

See `LICENSES.md` for the full list.
