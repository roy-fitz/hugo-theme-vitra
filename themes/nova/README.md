# Nova Theme

[简体中文](README-zh.md) · [Default parameters](config/_default/params.toml) · [Site configuration](exampleSite/hugo.toml)

Nova is a lightweight Hugo blog theme derived from [PaperMod](https://github.com/adityatelange/hugo-PaperMod): a three-column desktop grid, bilingual content, browser-side full-text search, timeline archives, taxonomy pages and a collapsible mobile table of contents. Styles and scripts are native CSS/JavaScript processed by Hugo Pipes, with no Node.js build environment required.

![Nova Theme](images/tn.png)

## Quick start

### Requirements

- **Hugo Extended 0.146.0 or later**
- Git

### Install into your own site

These commands start from a new working directory and create your own blog site, not the theme repository itself:

```powershell
hugo new site my-blog
Set-Location my-blog
git init
git submodule add https://github.com/timoforge/hugo-theme-nova.git themes/nova
# Pick an existing full commit SHA in the theme repository to pin your version
$novaRevision = Read-Host 'Nova commit SHA'
git -C themes/nova checkout --detach $novaRevision
Copy-Item themes/nova/exampleSite/hugo.toml ./hugo.toml
Copy-Item themes/nova/exampleSite/content/* ./content/ -Recurse
hugo server -D
```

Copy only into a **new site**. For an existing site, merge configuration and content item by item instead of overwriting them. The sample content includes bilingual home, search, archive and a Hello World post; keep the utility pages and replace the sample posts.

If you prefer not to use submodules, download a source archive of a verified commit and extract it as `themes/nova` (without an extra wrapper directory). With submodules, record the selected theme commit in your site repository alongside your content.

### Site configuration

Edit your site's `hugo.toml` and set at least a real `baseURL`, `title` and language. The installation example explicitly declares root-level `outputs`, `markup` and the URL rule, matching the repository preview:

```toml
[permalinks]
  posts = '/:slug/'

[outputs]
  home = ['HTML', 'RSS', 'JSON']   # JSON is also the source of the search index
```

**Do not blindly apply this permalink rule to an existing site**, or old `/posts/article/` links will break. Keep your existing rule, or add `aliases` to the affected pages:

```yaml
aliases: ['/posts/old-slug/']
```

Hugo handles language prefixes and deployment subdirectories, so you never write them by hand. The installation example sets `markup.goldmark.renderer.unsafe = false`; normal Markdown and shortcodes do not need raw HTML enabled.

### Utility pages

The search and archive pages are ordinary content pages; select the layout in front matter:

```yaml
---
title: Search
layout: search
---
```

Use `layout: archives` for the archive page. Custom `url` values work; the search index URL comes from the current language's home JSON output and does not depend on the page directory depth.

## Languages

The theme declares two languages, `zh` and `en`. Use `defaultContentLanguage = 'zh'` when Chinese is the root language.

### English as the root language

Set both options together:

```toml
defaultContentLanguage = 'en'
[params]
  preferChineseHome = false
```

`preferChineseHome` only controls whether home-page visitors are guided to the Chinese version when the default language is not Chinese. It does not change Hugo's root language. Its behavior is bounded:

- After a visitor switches language on the page, the choice is kept for that session as long as browser storage is available
- Home links that may redirect carry a `nova-lang` marker, so middle-click and context-menu new tabs respect the choice. The destination removes the marker after handling it; canonical and hreflang are unaffected
- When JavaScript is disabled or session storage cannot be read, no forced redirect happens

### Monolingual site

Exclude the other language at the **root level** (not inside `[params]`):

```toml
disableLanguages = ['en']
```

### Translations and parameter layering

Pair translations as `article.zh.md` and `article.en.md`; not every article needs a translation. Parameters are layered:

- Common feature switches go in `[params]` and apply to all languages
- Language-specific content goes in `[languages.zh.params]` or `[languages.en.params]`

The theme does not repeat feature switches at the language level, so it cannot shadow your site-wide settings.

The repository ships basic translations for 46 languages; Chinese and English cover the full custom interface, and other languages can be extended in your site's `i18n` directory. Hugo 0.158+ uses `label` / `locale` / `direction`; the theme handles the fields of older supported versions.

### Common parameters

```toml
[params]
  author = 'Your Name'
  authorUrl = 'https://example.org'
  mainSections = ['posts']
  homeRecentPosts = 3
  defaultTheme = 'auto'   # auto / light / dark
  ShowToc = true
  ShowReadingTime = true
  ShowCodeCopyButtons = true
  [params.profileMode]
    enabled = true
    imageUrl = 'images/avatar.png'

[languages.en.params]
  description = 'My English blog description'
[languages.zh.params]
  description = '中文博客介绍'
```

`mainSections` filters articles by Section and also supports custom Types; home, sidebar and archives share this article collection. Setting `profileMode.enabled` to `false` turns the home page into a paginated article list.

## Navigation menu

Home and sidebar read the same Hugo main menu. Prefer `pageRef` for content pages, so language, subdirectory deployment and custom page URLs all follow automatically:

```toml
[[menu.main]]
  identifier = 'about'
  name = 'About'
  pageRef = 'about'
  weight = 50
```

Use `url` instead of `pageRef` for external links, and `[[languages.en.menu.main]]` for a language-specific menu.

Note: **as soon as your site declares any `[[menu.main]]`, it replaces the theme menu entirely**, so include every entry you want to keep. The default theme menu contains Posts, Archives, Tags and Search; the Posts entry follows the first `mainSections` item and is omitted when the page does not exist.

## Home page and profile

The left column of the home page is the profile area, controlled by `profileMode`:

```toml
[params.profileMode]
  enabled = true
  title = ''
  subtitle = ''
  imageUrl = 'images/avatar.png'
  imageWidth = 150
  imageHeight = 150
```

When `title` and `subtitle` are empty, they fall back to the site title and localized introduction text. Without a configured avatar, a placeholder is shown instead of requesting a nonexistent image.

## Sidebar widgets

The desktop sidebar is one card arranged as “greeting → About → quote → site runtime”. Each section can be disabled independently; when `content` is empty the section uses localized default text rather than disappearing. The card scrolls independently in short windows and is hidden entirely at widths of 1200px or less, giving the space back to the article.

```toml
[params]
  # Real site start date in ISO 8601 format; empty shows "start date not set"
  siteStartDate = ''

[params.widgets.greeting]
  enabled = true

[params.widgets.about]
  enabled = true
  content = 'Your introduction here, **Markdown** supported.'
  url = ''            # Optional "Learn more" link; empty tries to find the about page

[params.widgets.quote]
  enabled = true
  remote = true
  provider = 'auto'   # auto follows the page language; or pin hitokoto / adviceslip
  apiURL = ''         # Empty uses the selected service's default address
  refreshInterval = 0 # Seconds; 0 disables periodic refresh, minimum 10 when enabled
  content = ''        # Local fallback; empty uses the built-in Chinese/English quote
  author = ''

[params.widgets.runtime]
  enabled = true
```

### How quotes update

Three modes coexist: one automatic fetch when the page opens and the sidebar is visible; manual refresh through the “New quote” button; and periodic refresh when `refreshInterval` is a positive number (minimum 10 seconds, disabled by default).

The button is disabled during a request, and a five-second timeout or API failure keeps the current sentence instead of emptying the card. When the page moves to the background or the widget is hidden, periodic refresh pauses and in-flight requests are cancelled.

### Choosing a quote service

- Defaults `provider = 'auto'` and `apiURL = ''`: English pages (`en` / `en-*`) use `https://api.adviceslip.com/advice`, other languages use the [Hitokoto API](https://developer.hitokoto.cn/sentence/demo.html) at `https://v1.hitokoto.cn/?max_length=80`
- With `auto`, a legacy `apiURL` exactly matching that default Hitokoto address also follows the page language. Other custom addresses keep their URL and the `hitokoto` response format, except that the hostname `api.adviceslip.com` is parsed as Advice Slip automatically
- Explicit `provider = 'hitokoto'` or `'adviceslip'` pins the service and parser instead of selecting by language. An empty `apiURL` then uses that service's default address, while a nonempty value keeps your custom address. Custom endpoints must support CORS and match the provider format: Hitokoto returns a `hitokoto` string with optional `from` and `from_who`; Advice Slip returns a `slip.advice` string

[Advice Slip](https://api.adviceslip.com/ "Advice Slip documents a keyless random-advice endpoint with a two-second cache.") provides short English advice, not famous quotations, and its API needs no key. When you use it, the button has an additional 2.1-second cooldown after each request; duplicate content is not retried immediately but reports a “same quote returned” status. **Random results are not guaranteed to differ each time**, and the theme promises neither third-party availability nor unlimited calls.

### Privacy boundaries

Requests to both services use `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`, so no cookies or full-page Referer are sent. **This is not anonymity**: the selected service still sees your connection IP, and cross-origin requests may carry `Origin`.

To send no requests to either quote service at all, disable it explicitly in your site configuration:

```toml
[params.widgets.quote]
  remote = false
```

This disables only the quote network requests and the refresh button; the local fallback text and the no-JavaScript path remain. External avatars, images, comments and analytics need separate review — this setting does not promise a site with no external connections.

### Site runtime

Runtime measures elapsed time from `siteStartDate`; it is not availability monitoring. When the start date is empty, invalid or in the future, the card shows an explanation and `--` instead of inventing a day count. With a configured date but JavaScript disabled, it shows an enable-JavaScript message. This is a static theme with no admin backend, so these switches are changed through Hugo configuration.

To localize the introduction or quote, use paths such as `[languages.en.params.widgets.about]` and `[languages.zh.params.widgets.quote]`.

## Social icons

The home introduction and the inner-page profile sidebar share one set of entries in a fixed order: **X, LinkedIn, Facebook, Telegram, GitHub, Email, RSS**. Configure only the entries you want to enable:

```toml
[[params.socialIcons]]
  name = 'github'
  url = 'https://github.com/your-account'

[[params.socialIcons]]
  name = 'email'
  url = 'mailto:hello@example.org'
```

Key points:

- **An unconfigured GitHub entry falls back to the theme repository** (`params.themeInfo.repository`). Set your own address to override it, or empty that parameter to disable the fallback and show a disabled button
- **RSS needs no separate entry**: when the site home publishes an RSS output, the theme resolves the current language's feed URL automatically and makes the last icon clickable; without a home RSS output it stays disabled. Explicit `index.xml`, `/index.xml`, `/en/index.xml` or `/zh/index.xml` values also work, and external feed addresses behave as ordinary links
- Names are case-insensitive: `twitter` aliases `x` and `mail` aliases `email`; the last configured entry wins for a repeated default icon
- Optional `title` customizes the accessible name. Other icons supported by `svg.html` (such as `mastodon`) are appended in configuration order without replacing the seven defaults
- Addresses support `http://`, `https://`, `mailto:`, protocol-relative URLs and site paths (keeping the deployment subdirectory). Empty or malformed values and unsupported schemes such as `javascript:` or `data:` render genuinely disabled, non-navigable buttons, never placeholder links

## Writing

### Create a post

```powershell
hugo new content --kind posts posts/my-first-post.en.md
```

The generated file starts with `draft: true`, and `hugo server -D` is only for previewing drafts.

### Front matter

```yaml
---
title: Article title
date: 2026-07-11T00:00:00+08:00
slug: article-slug
tags: [Hugo, Writing]
categories: [Tech]
summary: One sentence describing the article.
draft: false
---
```

Tags, categories and custom taxonomies all use real term Page URLs, and you can set `title`, `slug` or `url` in `content/tags/xxx/_index.md`. Taxonomy post counts are deduplicated.

### Summaries

Choose one of two methods. In front matter:

```yaml
summary: 'One sentence describing the article.'
```

Or omit `summary` and mark the divider in the body:

```markdown
This paragraph appears as the list summary.

<!--more-->

The full article continues here.
```

Without an explicit summary, the theme removes code blocks, tables and headings before generating plain text, capped at 180 characters by default (`[params] summaryLength`). An explicit summary keeps the author's choice. Lists, search summaries and page metadata share the same text strategy. **Summaries do not require `unsafe`.**

### Images

Organize body images as a page bundle:

```text
content/posts/my-story/
├── index.en.md
└── photo.jpg
```

Reference them with `![Photo description](photo.jpg)`; use figure for a caption or a critical first-screen image:

```markdown
{{< figure src="photo.jpg" alt="Photo description" caption="Caption" loading="eager" >}}
```

Markdown images and `figure` share responsive processing: automatic dimensions and responsive production sizes, without upscaling or converting animated GIFs. Static and external images keep their original addresses and may provide explicit dimensions, and URLs with query strings or fragments keep their suffixes. Adjust the behavior in `[params.imageProcessing]`:

```toml
[params.imageProcessing]
  responsive = true
  widths = [480, 768, 1024, 1440]
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 85vw, 800px"
```

Body images default to lazy loading, single-page covers are eager and list covers are lazy. Avatars and favicons accept external addresses; a favicon is emitted only when configured in `[params.assets]`, never by requesting a nonexistent default icon.

### Hiding and excluding

These front matter parameters control where an article appears:

| Parameter | Scope |
| --- | --- |
| `hidden` | Main article lists, taxonomy lists and search index |
| `hiddenInList` | Main article lists and taxonomy lists |
| `hiddenInHomeList` | Homepage list only |
| `hiddenInArchive` | Archives only |
| `searchHidden` | Search index and search-page recommendations |
| `hiddenInRss` | RSS only |

These are presentation switches, **not access control**: a published page is still reachable by its URL, so do not use them to hide sensitive content.

RSS first removes utility pages and `hiddenInRss` articles before applying `[services.rss] limit`; section feeds include nested sections and taxonomy-index feeds deduplicate articles. Articles without a date appear under an “Undated” archive group instead of emitting a fabricated default date.

## Search

Search runs in the browser and is powered by Fuse.js:

- By default it searches titles, tags, categories, summaries and body content, with weights of `title: 0.4`, `tags: 0.2`, `categories: 0.15`, `summary: 0.15` and `content: 0.1`
- Custom `keys` in your site's `[params.fuseOpts]` **replace** the default fields and weights:

```toml
[params.fuseOpts]
  limit = 50
  keys = [
    { name = "title", weight = 0.7 },
    { name = "content", weight = 0.3 }
  ]
```

- Results show a snippet around the match and highlight matching fragments in titles, snippets, tags and categories. This is browser-side fuzzy matching, not a guarantee of advanced Chinese word segmentation or natural-language understanding
- Queries stay in the address bar as `?q=`, supporting refresh, sharing and browser history restoration. The index downloads only for the **first non-empty query** (including a query restored from the URL), not for empty input or focus alone
- When the browser and security policy allow Web Workers, index download, parsing, indexing and queries run in the background; if Workers are unavailable or fail, everything falls back to the main thread. Network or index errors offer a failure message and a retry, never a fake “no results”
- Keyboard: ↑/↓ moves between the input and results, Enter searches or opens a result, Escape clears within the component. There is a separate clear button inside the input, and the search help expands on demand
- The initial view lists recent posts before the “browse by tag” entry. Empty results and load failures offer short suggestions and browse entries when those pages exist. Recommended posts and tags stay browsable without JavaScript
- `limit` only bounds how many results are rendered; when results are truncated the UI says only the first few are shown and suggests a narrower query, without claiming a complete match count or offering result pagination
- **The full-text index is still downloaded and scanned in full**: Web Workers do not remove network, memory or scale costs, and `limit` does not shrink the index. Large sites should measure index size and search latency before considering sharding or a separate search backend; main-thread fallback may still cause computation pauses

## Appearance and display switches

### Light and dark theme

The header has a single toggle button whose icon shows the target appearance: a sun when the current theme is dark, a moon when it is light. The default `defaultTheme = 'auto'` follows the system; the first click immediately reverses the resolved appearance, and later clicks switch between `light` and `dark` while saving the manual preference, without a menu or an automatic step in the cycle.

Touch, Tab and Enter/Space are supported. With working storage the choice persists across pages, reloads and same-origin tabs; when a write fails, the current page and its back-forward cache restoration keep the choice, but persistence after a full reload is not guaranteed. Setting `disableThemeToggle` to `true` hides the button, and the default `auto` still follows the system.

### Common display switches

```toml
[params]
  defaultTheme = 'auto'
  disableThemeToggle = false
  disableLangToggle = false    # Hide the language switcher
  displayFullLangName = true   # Show the full language name, not the code
  ShowToc = true
  UseHugoToc = true
  ShowReadingTime = true
  ShowWordCount = false
  ShowCodeCopyButtons = true
  ShowPostNavLinks = true      # Previous / next post
  ShowBreadCrumbs = true
  ShowPageNums = true          # Pagination shows "current / total"
  ShowShareButtons = false
  ShowRssButtonInSectionTermList = true
  ShowFullTextinRSS = false
  hideMeta = false
  hideSummary = false
  hideFooter = false
  disableScrollToTop = false
  summaryLength = 180
```

Most of these can also be overridden per page: write the same parameter in an article's front matter, for example `ShowToc: false`, `hideMeta: true` or `disableShare: true`.

The complete parameter list, including `[params.cover]`, `[params.editPost]`, `[params.label]` and `[params.schema]`, is in [`config/_default/params.toml`](config/_default/params.toml).

### Layout breakpoints

- ≥1201px: three columns (left navigation, article, right sidebar), when the corresponding sidebars exist
- 1025–1200px: two columns
- ≤1024px: one column

On narrow screens the search page keeps its main navigation, and taxonomy term pages keep their return-to-index entry. The mobile table of contents is collapsed by default and works with keyboard navigation and without JavaScript. The “skip to content” link moves keyboard focus to the real page content rather than the sidebar.

## Footer and registration

The footer shows copyright and “Powered by” by default and can be adjusted item by item:

```toml
[params.footer]
  hideCopyright = false
  hidePoweredBy = false
  text = ''
```

**ICP and Chinese public-security registration are supported but hidden by default, and neither the theme defaults nor the example site contain any registration numbers.** Fill them in only when you need them:

```toml
[params.footer]
  icp = 'Your real ICP registration number'
  police = 'Your real public-security registration number'
  policeURL = 'URL of your official registration details'
```

The two can be configured independently, and an empty value hides that item. ICP links to the MIIT query portal; public-security registration without a details URL links to the official portal. `hideFooter = true` hides the whole footer.

## Customization

### Styles and templates

Extend on the **site side**; do not edit `themes/nova` directly:

- Styles: `assets/css/extended/*.css`
- Templates: override using the same `layouts` relative paths as the theme
- Local extension points: `layouts/partials/extend_head.html`, `extend_footer.html`, `extend_post_content.html`

CSS and JavaScript are minified and fingerprinted by Hugo; set `params.assets.disableFingerprinting = true` to disable fingerprinting.

### Comments and analytics

The following partials are empty extension points by default. **Setting `comments = true` or an analytics ID alone loads no service.** Create the same path in your own site and follow your chosen provider's instructions:

| Site file | Invocation contract |
| --- | --- |
| `layouts/partials/comments.html` | Called after the content by the single-page template when `.Param "comments"` is true; `.` is the current Page. `.Permalink` can serve as the discussion identifier. A global `[params] comments = true` can be disabled per page with `comments: false` |
| `layouts/partials/google_analytics.html` | Called in `<head>` only in production, with the current Page as `.`. The integration reads configuration such as `site.Config.Services.GoogleAnalytics.ID` and emits the provider script; this hook can also host non-Google analytics |

Your override owns the service endpoints, site or discussion identifiers, privacy disclosure and any consent-based loading. Never put service secrets in templates or client-side configuration. Without those overrides, neither position makes any external request. After integrating, verify the real loading behavior in the production output and the browser network panel.

## Build and deploy

### Production build

```powershell
hugo --environment production --minify
```

Set a real `baseURL` before deploying; GitHub Pages project sites must keep `/repository-name/`. Production output includes absolute canonical links, OpenGraph, Twitter Cards and JSON-LD; paginated lists use the current pager's canonical URL, and pages after the first omit hreflang rather than declaring potentially different cross-language result sets equivalent. The search and 404 pages are not indexed. `enableRobotsTXT` is required for robots.txt to be generated.

### Deployment artifact

Deploy only the `public` directory produced by the production build, and **never** a build made with `-D` or `-F`.

Using Netlify as an example, uploading the artifact manually is enough — no deployment workflow is needed: sign in and drop the locally built output directory into the team's Projects dropzone or Netlify Drop, then upload updates to the same project's Deploys page. [Netlify Docs](https://docs.netlify.com/deploy/create-deploys/ "Netlify accepts pre-built output folders and updated output folders on the Deploys page.")

1. Decide the domain first. If the platform assigns it only after the first upload, update the site `baseURL` to that domain and rebuild before uploading again
2. Run `hugo --environment production --minify` in your site root. Build into a fresh empty output directory, or clear the old `public` only after confirming it contains generated files alone, to avoid retaining pages you deleted
3. Drop the `public` directory (its top level must contain `index.html` directly). **Do not upload site source, drafts or `themes`** — you are uploading pre-built artifacts, not relying on the platform to run Hugo for you
4. Verify bilingual posts, search JSON, images, 404 and HTTPS. After binding or changing a domain, update `baseURL` and rebuild. Repeat the local production build and upload for every update

## Upgrading the theme

The theme publishes no releases, so pin a version by commit SHA:

1. Record the current full theme commit SHA and Hugo Extended version, and pin the build environment. Back up site configuration, `content`, `layouts`, `assets`, `static` and a known-good deployment artifact
2. Keep customization on the site side. Before upgrading, confirm no unsaved personal edits remain inside the theme directory. Select and review the target commit in a separate preview copy instead of letting production track the latest branch:

```powershell
git -C themes/nova fetch origin
$novaRevision = Read-Host 'Reviewed Nova commit SHA'
git -C themes/nova checkout --detach $novaRevision
```

3. Merge configuration changes selectively and **never overwrite your site with a new exampleSite**. Review each site template override against the updated theme, especially head, search, images and extension partials — old overrides can mask security or compatibility fixes. Archive installations should keep the previous copy before replacing the theme directory with a clean copy of the selected commit
4. Preview locally first, then run a production build without `-D` / `-F` and check URLs and aliases, languages, search, images, comment and analytics integrations, and narrow-screen navigation. Only after verification, record the new theme commit in your site repository and go live. If verification fails, restore service from the backed-up version or artifact instead of blindly overwriting local edits

## Troubleshooting

**A post produces no page?** Check `draft` and a future `date` / `publishDate` (including timezone). `-D` does not include future posts, and `-F` is for local diagnosis only.

**A post has the wrong language?** Check the file's `.zh.md` / `.en.md` suffix, the current language home page and the root-level `disableLanguages`.

**A page has a URL but no list entry?** Check whether the article's Section belongs to `[params] mainSections`, and review the `hidden*` / `searchHidden` switches above. The home page may also show only the most recent few posts.

**Search cannot find a just-published article?** The search index is generated at build time, so rebuild; also confirm the article is not excluded by `hidden` or `searchHidden`.

**Links changed after migrating an old site?** A changed permalink rule breaks old addresses. Keep the original rule, or add `aliases` to the affected pages and verify the redirects.

## License

[MIT](LICENSE). Derived from [PaperMod](https://github.com/adityatelange/hugo-PaperMod), retaining upstream copyright notices.
