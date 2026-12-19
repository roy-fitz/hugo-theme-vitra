---
title: "Hello World"
date: 2026-07-11T00:00:00+08:00
slug: "helloworld"
categories: ["Demo"]
tags: ["hello", "getting-started", "demo"]
draft: false
summary: "From your first draft to a production build: configure Nova posts, summaries and navigation, then explore search and optional site information."
---

Welcome to **Nova**! This published minimal example walks you through writing and publication.

## From Draft to Publication

Follow the theme README to create a Hugo site, install Nova at `themes/nova`, and copy the installation configuration and minimal content. Then run in your own site root (also works in PowerShell):

```powershell
hugo new content --kind posts posts/my-first-post.en.md
hugo server -D
```

Edit the title, date, summary and body in `content/posts/my-first-post.en.md`. New posts start with `draft: true`. When ready, change it to `draft: false`, ensure `date` / `publishDate` is not in the future, stop the preview and run:

```powershell
hugo --environment production --minify
```

Set the real `baseURL` and upload the production `public` content to static hosting; never publish a build made with `-D` or `-F`. For missing posts, check draft/date first, then the language suffix, `mainSections` and `hidden*` settings. This sample's `slug: helloworld` and the installation rule `posts = '/:slug/'` produce `/en/helloworld/` in the default bilingual setup (plus any deployment prefix). Existing sites must add `aliases` for old URLs before changing the rule.

### Summaries and Images

This page's front matter contains a real `summary` for lists. Alternatively, omit `summary` and put &lt;!--more--&gt; on its own line after the opening paragraph to use that paragraph as the summary. Raw HTML does not need to be enabled.

For a page bundle, put the body in `content/posts/my-story/index.en.md` and the image alongside it as `photo.jpg`, then use `![Image description](photo.jpg)`. Markdown images and `figure` share responsive image handling.

## Feature Showcase

### Code Highlighting

```go
package main

import "fmt"

func main() {
    fmt.Println("Hello, Nova!")
}
```

### Blockquote

> Nova is a modern three-column Grid bilingual Hugo theme.

### List

- Three-column Grid layout
- Bilingual (CN/EN) support
- Fuse.js full-text search
- Timeline archives

## Configure Your Navigation

Home and sidebar share Hugo's main menu. Reference content with `pageRef` so links follow custom page URLs.

```toml
[[menu.main]]
  identifier = "about"
  name = "About"
  pageRef = "about"
  weight = 50
```

## Reading and Search

Search as you type, use the arrow keys to browse results, Enter to open an article and Escape to clear. On mobile, expand the table of contents above the article to jump between sections.

| Setting | Purpose |
| --- | --- |
| `mainSections` | Sections used by home and archives |
| `homeRecentPosts` | Number of recent homepage entries |
| `ShowToc` | Show the article table of contents |
| `searchHidden` | Exclude an article from the search index |

## Optional Site Information

The sidebar groups a greeting, About, a quote and site runtime into one card. Override the introduction and fallback quote in site parameters. Quotes refresh when the sidebar is visible or with the button; periodic refresh is opt-in. For privacy mode, set `[params.widgets.quote] remote = false` in your site to disable quote requests. Omitting cookies/Referer does not hide the connection IP or Origin. Comments and analytics require explicit site partial overrides; switches or IDs alone do not run a service. Runtime requires a real start date and clearly indicates when it is not configured. ICP and public-security registration remain optional and hidden by default.

See the theme documentation for the complete configuration guide.

---

_Happy blogging with Nova!_
