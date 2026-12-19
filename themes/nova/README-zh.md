# Nova 主题

[English](README.md) · [默认参数](config/_default/params.toml) · [安装示例](exampleSite/hugo.toml)

Nova 是基于 [PaperMod](https://github.com/adityatelange/hugo-PaperMod) 定制的轻量 Hugo 博客主题：桌面三栏网格布局、中英双语、浏览器端全站搜索、时间线归档、分类标签页，以及移动端可折叠目录。样式与脚本都是原生 CSS/JavaScript，由 Hugo Pipes 处理，不需要 Node.js 构建环境。

![Nova 主题](images/tn.png)

## 快速开始

### 环境要求

- **Hugo Extended ≥ 0.146.0**
- Git

### 安装到自己的站点

以下命令从一个新的工作目录开始，创建的是你自己的博客站点，不是主题仓库本身：

```powershell
hugo new site my-blog
Set-Location my-blog
git init
git submodule add https://github.com/timoforge/hugo-theme-nova.git themes/nova
# 从主题仓库选一个实际存在的完整提交 SHA，固定本次使用的版本
$novaRevision = Read-Host 'Nova commit SHA'
git -C themes/nova checkout --detach $novaRevision
Copy-Item themes/nova/exampleSite/hugo.toml ./hugo.toml
Copy-Item themes/nova/exampleSite/content/* ./content/ -Recurse
hugo server -D
```

复制只用于**新站点**。已有站点请逐项合并配置与内容，不要整体覆盖。示例内容包含中英首页、搜索页、归档页和一篇 Hello World，保留功能页、替换示例文章即可。

不习惯用子模块时，也可以下载已核对提交的源码压缩包，解压为 `themes/nova`（不要多套一层目录）。使用子模块时，请把所选的主题提交一并记录在站点仓库中。

### 站点基础配置

编辑站点 `hugo.toml`，至少填写真实的 `baseURL`、`title` 和语言。安装示例显式声明了根级 `outputs`、`markup` 和 URL 规则，与主题仓库预览保持一致：

```toml
[permalinks]
  posts = '/:slug/'

[outputs]
  home = ['HTML', 'RSS', 'JSON']   # JSON 同时是搜索索引的来源
```

**已有站点不要直接套用这条 permalink 规则**，否则旧的 `/posts/文章名/` 链接会失效。请保留原有规则，或为受影响文章补 `aliases`：

```yaml
aliases: ['/posts/old-slug/']
```

语言前缀和部署子目录由 Hugo 处理，不需要手写。安装示例中 `markup.goldmark.renderer.unsafe = false`，普通 Markdown 和 shortcode 不需要放开原始 HTML。

### 功能页

搜索页和归档页是普通内容页，用 front matter 指定布局即可：

```yaml
---
title: 搜索
layout: search
---
```

归档页用 `layout: archives`。可以自定义 `url`；搜索索引地址取自当前语言的首页 JSON 输出，与页面目录深度无关。

## 语言设置

主题内置 `zh` 和 `en` 两个语言声明。中文作为根路径语言时使用 `defaultContentLanguage = 'zh'`。

### 英文作为根路径语言

需要同时设置两项：

```toml
defaultContentLanguage = 'en'
[params]
  preferChineseHome = false
```

`preferChineseHome` 只控制「默认语言不是中文时，是否把首页访客引导到中文版」，不会改变 Hugo 的根路径语言。它的行为边界是：

- 访客在页面上主动切换语言后，只要浏览器存储可用，本次会话会保留其选择
- 可能触发跳转的首页链接会带上 `nova-lang` 标记，因此中键、右键新标签打开也会尊重选择；目标页处理后移除标记，canonical 和 hreflang 不受影响
- 禁用 JavaScript 或无法读取会话存储时，不做强制跳转

### 单语言站点

在**根级**（不是 `[params]` 内）排除另一种语言：

```toml
disableLanguages = ['en']
```

### 翻译与参数分层

文章按 `文章名.zh.md` 与 `文章名.en.md` 配对，不要求所有文章都有翻译。参数分两层：

- 通用功能开关放 `[params]`，所有语言共用
- 语言专属内容放 `[languages.zh.params]` 或 `[languages.en.params]`

主题不在语言级重复声明功能开关，避免遮蔽站点的全局设置。

仓库附带 46 种语言的基础翻译，中文和英文覆盖全部自定义界面；其他语言可在站点的 `i18n` 目录补充。Hugo 0.158+ 使用 `label` / `locale` / `direction`，较早支持版本的字段由主题兼容处理。

### 常用参数

```toml
[params]
  author = '你的名字'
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

[languages.zh.params]
  description = '中文博客介绍'
[languages.en.params]
  description = 'An English description'
```

`mainSections` 按 Section 筛选文章，也兼容自定义 Type；首页、侧栏和归档共用这组文章。把 `profileMode.enabled` 设为 `false` 后，首页会变为分页文章列表。

## 导航菜单

首页和侧栏读取同一个 Hugo 主菜单。优先用 `pageRef` 引用内容页，这样语言、子目录部署和页面自定义地址都能自动跟随：

```toml
[[menu.main]]
  identifier = 'about'
  name = '关于'
  pageRef = 'about'
  weight = 50
```

外部链接用 `url` 而不是 `pageRef`；语言独立菜单用 `[[languages.en.menu.main]]`。

注意：**站点一旦声明任何 `[[menu.main]]`，就会整体替换主题菜单**，所以要把希望保留的条目一起写上。主题默认菜单包含「文章、归档、标签、搜索」四项，其中文章入口跟随 `mainSections` 的第一项，对应页面不存在时该入口不显示。

## 首页与个人资料

首页左侧是个人资料区，由 `profileMode` 控制：

```toml
[params.profileMode]
  enabled = true
  title = ''
  subtitle = ''
  imageUrl = 'images/avatar.png'
  imageWidth = 150
  imageHeight = 150
```

`title`、`subtitle` 留空时回退到站点标题和本地化介绍文案。未配置头像时显示占位头像，不会请求不存在的图片。

## 右栏组件

桌面右栏是一张卡片，按「问候 → About 本站 → 一言 → 站点运行时间」排列。各组件可以单独关闭；`content` 留空时使用本地化默认文案，而不是隐藏组件。卡片在矮窗口中可以独立滚动，宽度 ≤1200px 时整体隐藏，把空间让给正文。

```toml
[params]
  # 真实的建站起始日期，ISO 8601 格式；留空显示「未设置起始日期」
  siteStartDate = ''

[params.widgets.greeting]
  enabled = true

[params.widgets.about]
  enabled = true
  content = '这里填写你的介绍，支持 **Markdown**。'
  url = ''            # 可选「了解更多」地址；留空时尝试查找 about 页面

[params.widgets.quote]
  enabled = true
  remote = true
  provider = 'auto'   # auto 按页面语言选择；也可固定为 hitokoto / adviceslip
  apiURL = ''         # 留空使用所选服务的默认地址
  refreshInterval = 0 # 单位秒；0 关闭定时轮换，启用时最低 10 秒
  content = ''        # 本地备用文案，留空使用内置中英一言
  author = ''

[params.widgets.runtime]
  enabled = true
```

### 一言的更新方式

三种方式可以并存：页面打开且右栏可见时自动获取一次；点击「换一句」手动更新；把 `refreshInterval` 设为正数后定时更新（最低 10 秒，默认关闭）。

请求期间按钮禁用，5 秒超时或接口失败时保留当前句子，不会清空卡片。页面切到后台或组件不可见时，暂停定时刷新并取消进行中的请求。

### 一言服务的选择

- 默认 `provider = 'auto'`、`apiURL = ''`：英文页面（`en` / `en-*`）使用 `https://api.adviceslip.com/advice`，其他语言使用[一言 API](https://developer.hitokoto.cn/sentence/demo.html)，地址为 `https://v1.hitokoto.cn/?max_length=80`
- `auto` 模式下，旧配置中与上述一言默认地址完全相同的 `apiURL` 也会按语言切换；其他自定义地址保留原地址和 `hitokoto` 返回格式，主机名为 `api.adviceslip.com` 时自动按 Advice Slip 解析
- 显式设置 `provider = 'hitokoto'` 或 `'adviceslip'` 可固定服务与解析格式，不再按语言选择。此时 `apiURL` 留空用该服务的默认地址，非空则保留自定义地址。自定义接口需支持 CORS 并匹配 provider 格式：Hitokoto 返回 `hitokoto` 字符串及可选的 `from`、`from_who`；Advice Slip 返回 `slip.advice` 字符串

[Advice Slip](https://api.adviceslip.com/ "Advice Slip 提供无需密钥的随机建议接口，并说明随机结果有 2 秒缓存。")提供的是英文建议型短句，不是名人名言，接口无需密钥。使用它时，每次请求结束后按钮额外冷却 2.1 秒；返回相同内容不会立即重试，而是给出「返回相同句子」的状态提示。**随机结果不保证每次不同**，主题也不承诺第三方服务的可用性或调用量。

### 隐私边界

两个服务的请求都使用 `credentials: 'omit'` 和 `referrerPolicy: 'no-referrer'`，不发送 Cookie 或完整页面 Referer。**这不等于匿名**：所选服务仍然能看到你的连接 IP，跨源请求也可能携带 `Origin`。

需要完全不向一言服务发请求时，在站点配置中显式关闭：

```toml
[params.widgets.quote]
  remote = false
```

这只关闭一言的网络请求和刷新按钮，本地备用文案及无 JavaScript 降级仍然保留。外部头像、图片、评论和统计需要另行审查——这项设置不承诺「全站无外连」。

### 运行时间

运行时间按 `siteStartDate` 计算已经过去的时间，不监测站点可用性。起始日期留空、格式无效或位于未来时，显示对应说明和 `--`，不会虚构天数。配置了日期但禁用 JavaScript 时显示启用提示。主题是静态站点，没有管理后台，这些开关都通过 Hugo 配置修改。

按语言定制介绍或一言时，使用 `[languages.zh.params.widgets.about]`、`[languages.en.params.widgets.quote]` 这样的路径。

## 社交图标

首页个人介绍区和内页资料侧栏共用同一组入口，顺序固定为 **X、LinkedIn、Facebook、Telegram、GitHub、邮箱、RSS**。只配置需要启用的项即可：

```toml
[[params.socialIcons]]
  name = 'github'
  url = 'https://github.com/your-account'

[[params.socialIcons]]
  name = 'email'
  url = 'mailto:hello@example.org'
```

几个要点：

- **GitHub 未配置时会回退到主题仓库地址**（`params.themeInfo.repository`）。请配置自己的地址覆盖它，或把该参数置空以关闭回退并显示禁用按钮
- **RSS 不需要单独配置**：站点首页输出包含 RSS 时，主题会自动解析当前语言的 feed 地址并让最后一个图标可点击；未生成首页 RSS 时保持禁用。显式填写 `index.xml`、`/index.xml`、`/en/index.xml` 或 `/zh/index.xml` 也可以，外部 feed 地址按普通链接处理
- 名称不区分大小写：`twitter` 等同于 `x`，`mail` 等同于 `email`；同一默认入口重复配置时最后一项生效
- 可选 `title` 自定义读屏名称。`svg.html` 支持的其他图标（例如 `mastodon`）按配置顺序追加，不替换默认七项
- 地址支持 `http://`、`https://`、`mailto:`、协议相对地址和站内路径（保留部署子目录）。空值、格式错误或不支持的协议（如 `javascript:`、`data:`）显示真正禁用、不可跳转的按钮，不使用占位链接

## 写作

### 新建文章

```powershell
hugo new content --kind posts posts/my-first-post.zh.md
```

生成的文件默认 `draft: true`，`hugo server -D` 只用于预览草稿。

### Front matter

```yaml
---
title: 文章标题
date: 2026-07-11T00:00:00+08:00
slug: article-slug
tags: [Hugo, 写作]
categories: [技术]
summary: 一句话说明文章内容。
draft: false
---
```

分类、标签和自定义 taxonomy 都使用真实的 term 页面地址，支持在 `content/tags/xxx/_index.md` 中配置 `title`、`slug` 或 `url`。taxonomy 的文章总数按文章去重。

### 摘要

两种方式二选一。写在 front matter：

```yaml
summary: '一句话说明文章内容。'
```

或省略 `summary`，在正文中用分隔符标记：

```markdown
这一段会作为列表摘要显示。

<!--more-->

这里开始完整正文。
```

未指定摘要时，主题会先过滤代码块、表格和标题，再生成纯文本摘要，默认最多 180 个字符（`[params] summaryLength`）。显式摘要保留作者选择。列表、搜索摘要和页面元数据复用同一套文本策略。**摘要功能不需要开启 `unsafe`。**

### 图片

推荐用 page bundle 组织正文图片：

```text
content/posts/my-story/
├── index.zh.md
└── photo.jpg
```

正文中用 `![照片说明](photo.jpg)` 引用；需要图注或首屏加载时用 figure：

```markdown
{{< figure src="photo.jpg" alt="照片说明" caption="图注" loading="eager" >}}
```

Markdown 图片和 `figure` 共用响应式处理：自动补尺寸，生产构建生成响应式尺寸，不放大原图、不转换动态 GIF。静态图片和外部图片保留原地址，可以自行提供宽高，带查询参数或片段的地址会保留后缀。处理行为可在 `[params.imageProcessing]` 调整：

```toml
[params.imageProcessing]
  responsive = true
  widths = [480, 768, 1024, 1440]
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 85vw, 800px"
```

默认正文图片 lazy 加载，文章封面 eager，列表封面 lazy。头像和 favicon 支持外部地址；favicon 只在 `[params.assets]` 中指定后输出，不会请求不存在的默认图标。

### 隐藏与排除

以下 front matter 参数控制文章在各处列表中的可见性：

| 参数 | 作用范围 |
| --- | --- |
| `hidden` | 主栏目列表、分类标签列表和搜索索引 |
| `hiddenInList` | 主栏目与分类标签列表 |
| `hiddenInHomeList` | 仅首页列表 |
| `hiddenInArchive` | 仅归档 |
| `searchHidden` | 搜索索引及搜索页推荐 |
| `hiddenInRss` | 仅 RSS |

这些是展示开关，**不是访问控制**：已发布的页面仍然可以通过地址直接打开，不要用它们隐藏敏感内容。

RSS 会先排除功能页和 `hiddenInRss` 文章，再应用 `[services.rss] limit`；栏目订阅包含子栏目文章，分类索引订阅对文章去重。未填写日期的文章在归档中归入「未注明日期」，不会输出虚假的默认日期。

## 搜索

搜索在浏览器端完成，基于 Fuse.js：

- 默认在标题、标签、分类、摘要和正文中检索，权重分别为 `title: 0.4`、`tags: 0.2`、`categories: 0.15`、`summary: 0.15`、`content: 0.1`
- 站点 `[params.fuseOpts]` 中的自定义 `keys` 会**覆盖**默认字段和权重：

```toml
[params.fuseOpts]
  limit = 50
  keys = [
    { name = "title", weight = 0.7 },
    { name = "content", weight = 0.3 }
  ]
```

- 结果展示命中附近的摘要，并在标题、摘要和标签/分类中高亮匹配片段。这是浏览器端模糊匹配，不保证复杂中文分词或自然语言理解
- 查询保存在地址栏的 `?q=` 中，支持刷新、分享和浏览器历史恢复。**首次非空查询**（含从地址恢复的查询）才下载索引，空输入或仅聚焦不会下载
- 浏览器支持且安全策略允许 Web Worker 时，索引下载、解析、建索引和查询都在后台进行；Worker 不可用或运行失败时回退到主线程。网络或索引错误会显示失败和重试入口，不会伪装成「无结果」
- 键盘操作：↑/↓ 在输入框和结果之间移动，Enter 搜索或打开结果，Escape 在组件内清空。输入框内另有独立清空按钮，搜索帮助按需展开
- 初始页先展示最近文章，再提供「按标签浏览」入口。无结果或加载失败时给出简短建议和浏览入口（对应页面存在时）。禁用 JavaScript 后仍可浏览推荐文章和标签
- `limit` 只限制渲染数量；结果被截断时只说明展示了前若干条并提示缩小查询范围，不伪报完整匹配总数，也不提供搜索结果分页
- **全文索引仍需整份下载和扫描**：Web Worker 不消除网络、内存和规模成本，`limit` 也不缩小索引。大站应先实测索引体积和检索耗时，再考虑分片或独立搜索服务；回退到主线程时仍可能出现计算停顿

## 外观与显示开关

### 明暗主题

页头只有一个切换按钮，图标表示点击后的目标外观：当前深色时显示太阳，当前浅色时显示月亮。默认 `defaultTheme = 'auto'` 跟随系统；第一次点击立即反转实际明暗，此后在 `light` / `dark` 之间切换并保存手动偏好，不弹出菜单，也不循环经过自动档。

支持触屏、Tab 和 Enter/空格。存储正常时，选择会跨页面、刷新和同源多标签页保持；写入失败时当前页面及其往返缓存恢复仍保留选择，但无法保证重新加载后持久化。把 `disableThemeToggle` 设为 `true` 可以隐藏按钮，此时默认的 `auto` 仍跟随系统。

### 常用显示开关

```toml
[params]
  defaultTheme = 'auto'
  disableThemeToggle = false
  disableLangToggle = false    # 隐藏语言切换
  displayFullLangName = true   # 显示完整语言名而不是语言代码
  ShowToc = true
  UseHugoToc = true
  ShowReadingTime = true
  ShowWordCount = false
  ShowCodeCopyButtons = true
  ShowPostNavLinks = true      # 上一篇 / 下一篇
  ShowBreadCrumbs = true
  ShowPageNums = true          # 分页显示「当前页 / 总页数」
  ShowShareButtons = false
  ShowRssButtonInSectionTermList = true
  ShowFullTextinRSS = false
  hideMeta = false
  hideSummary = false
  hideFooter = false
  disableScrollToTop = false
  summaryLength = 180
```

这些开关大多也能按页面覆盖：在单篇文章的 front matter 中写同名参数即可，例如 `ShowToc: false`、`hideMeta: true`、`disableShare: true`。

完整参数列表（含 `[params.cover]`、`[params.editPost]`、`[params.label]`、`[params.schema]` 等）见 [`config/_default/params.toml`](config/_default/params.toml)。

### 布局断点

- ≥1201px：三栏（左侧导航、正文、右栏），存在对应侧栏时生效
- 1025–1200px：双栏
- ≤1024px：单栏

窄屏下搜索页保留主导航，分类条目页保留返回分类索引的入口。移动端目录默认折叠，键盘操作和禁用 JavaScript 时也能打开。「跳到正文」链接把键盘焦点送到真正的页面内容区域，而不是侧栏。

## 页脚与备案

页脚默认显示版权和「Powered by」，可以逐项调整：

```toml
[params.footer]
  hideCopyright = false
  hidePoweredBy = false
  text = ''
```

**ICP 备案和公安备案能力保留，但默认不显示，主题默认参数和示例站都不包含任何备案号码。** 需要时由站点主动填写：

```toml
[params.footer]
  icp = '填写真实的 ICP 备案号'
  police = '填写真实的公安备案号'
  policeURL = '填写官方备案详情链接'
```

两项可以独立配置，留空即隐藏。ICP 指向工信部查询站点；公安备案未提供详情链接时指向官方备案平台。`hideFooter = true` 会隐藏整个页脚。

## 自定义

### 样式与模板

请在**站点侧**扩展，不要直接修改 `themes/nova`：

- 样式：`assets/css/extended/*.css`
- 模板：用与主题相同的 `layouts` 相对路径覆盖
- 局部扩展入口：`layouts/partials/extend_head.html`、`extend_footer.html`、`extend_post_content.html`

CSS 和 JavaScript 由 Hugo 压缩并指纹化；设置 `params.assets.disableFingerprinting = true` 可以关闭指纹。

### 评论与统计

主题的以下 partial 默认是空扩展点，**只设置 `comments = true` 或统计 ID 不会加载任何服务**。需要在自己的站点创建同路径文件，按所选服务的说明接入：

| 站点文件 | 调用契约 |
| --- | --- |
| `layouts/partials/comments.html` | 单页模板在 `.Param "comments"` 为真时于正文后调用，`.` 是当前 Page。可用 `.Permalink` 作为讨论标识。全局 `[params] comments = true` 可由单篇 `comments: false` 关闭 |
| `layouts/partials/google_analytics.html` | 仅生产环境在 `<head>` 中调用，`.` 是当前 Page。接入者负责读取配置（如 `site.Config.Services.GoogleAnalytics.ID`）并输出服务脚本；此文件也可用于非 Google 的统计服务 |

覆盖文件负责服务端点、站点或讨论标识、隐私告知，以及必要时的同意后加载逻辑。不要把服务密钥写进模板或前端配置。未添加覆盖文件时，这两个位置不产生任何外部请求。接入后应在生产产物和浏览器网络面板中确认实际加载行为。

## 构建与部署

### 生产构建

```powershell
hugo --environment production --minify
```

部署前必须设置真实的 `baseURL`；GitHub Pages 项目站要保留 `/仓库名/`。生产输出包含绝对 canonical、OpenGraph、Twitter Cards 和 JSON-LD；分页列表使用当前页的规范地址，第二页起不声明可能不对应的跨语言分页 hreflang。搜索页和 404 页不参与索引。启用 `enableRobotsTXT` 才会生成 robots.txt。

### 部署产物

只部署生产构建产生的 `public` 目录，**不要**使用带 `-D` 或 `-F` 的构建结果。

以 Netlify 为例，手动上传产物即可，不需要部署工作流：登录后在团队 Projects 页的拖放区或 Netlify Drop 上传本地构建的输出目录，更新时在同一项目的 Deploys 页拖放新的输出目录。[Netlify 文档](https://docs.netlify.com/deploy/create-deploys/ "Netlify 支持拖放预构建站点目录，并在 Deploys 页面上传新的输出目录。")

1. 先确定域名。如果平台在首次上传后才分配域名，拿到域名后要把站点 `baseURL` 改成它并重新构建上传
2. 在站点根目录执行 `hugo --environment production --minify`。使用新建的空输出目录，或在确认旧 `public` 只含生成物后清空再构建，避免残留已删除的页面
3. 拖放 `public` 目录（顶层必须直接包含 `index.html`）。**不要上传站点源码、草稿或 `themes`**——这里上传的是预构建产物，不依赖平台替你运行 Hugo
4. 检查中英文章、搜索 JSON、图片、404 和 HTTPS。绑定或更换域名后，同步修改 `baseURL` 并重新构建。每次更新都重复本地生产构建和上传

## 主题升级

主题不发布 release，请用提交 SHA 固定版本：

1. 记录当前主题的完整提交 SHA 和 Hugo Extended 版本，固定构建环境。备份站点配置、`content`、`layouts`、`assets`、`static`，以及当前可回退的部署产物
2. 自定义只放在站点侧。升级前确认主题目录里没有未保存的个人改动。在独立的预览副本中选定并审查目标提交，不要让生产构建自动追踪最新分支：

```powershell
git -C themes/nova fetch origin
$novaRevision = Read-Host 'Reviewed Nova commit SHA'
git -C themes/nova checkout --detach $novaRevision
```

3. 对照配置变化逐项合并，**不要用新的 exampleSite 覆盖自己的站点**。重点审查每个站点覆盖模板与新版主题的差异，尤其是 head、搜索、图片和扩展 partial——旧覆盖可能遮蔽安全或兼容性修复。压缩包安装方式也要先保留旧副本，再替换为选定提交的干净主题目录
4. 先在本地预览，再运行不带 `-D` / `-F` 的生产构建，核对 URL 和 aliases、语言、搜索、图片、评论统计接入以及窄屏导航。确认无误后，在站点仓库中记录新的主题提交并上线。验证失败时，用备份的版本或产物恢复服务，不要盲目覆盖本地改动

## 常见问题

**文章没有生成页面？** 依次检查 `draft`、未来的 `date` / `publishDate`（含时区）。`-D` 不会包含未来文章，`-F` 只用于本地诊断。

**文章语言不对？** 检查文件的 `.zh.md` / `.en.md` 后缀、当前语言首页，以及根级 `disableLanguages`。

**页面有地址但列表里没有？** 检查文章所在栏目的 Section 是否属于 `[params] mainSections`，以及上文 `hidden*` / `searchHidden` 开关。首页也可能只显示最近几篇。

**搜索找不到刚发布的文章？** 搜索索引在构建时生成，需要重新构建；同时确认文章没有被 `hidden` 或 `searchHidden` 排除。

**从旧站迁移后链接变了？** permalink 规则变化会导致旧地址失效。请保留原规则，或为受影响文章补 `aliases` 并验证跳转。

## 许可证

[MIT](LICENSE)。主题基于 [PaperMod](https://github.com/adityatelange/hugo-PaperMod) 派生，保留上游版权声明。
