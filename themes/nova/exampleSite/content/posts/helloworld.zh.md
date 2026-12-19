---
title: "Hello World"
date: 2026-07-11T00:00:00+08:00
slug: "helloworld"
categories: ["示例"]
tags: ["hello", "入门", "demo"]
draft: false
summary: "从第一篇草稿到生产发布：用 Nova 配置文章、摘要与导航，并了解搜索和可选站点信息。"
---

欢迎使用 **Nova 主题**！这篇已发布的最小示例带你完成写作与发布。

## 从草稿到发布

先按主题 README 创建 Hugo 站点，将主题安装到 `themes/nova` 并复制安装配置与最小内容，然后在自己的站点根目录执行（PowerShell 同样适用）：

```powershell
hugo new content --kind posts posts/my-first-post.zh.md
hugo server -D
```

编辑 `content/posts/my-first-post.zh.md` 的标题、日期、摘要和正文。新文章默认 `draft: true`；确认可发布后改为 `draft: false`，确保 `date` / `publishDate` 不在未来，停止预览并执行：

```powershell
hugo --environment production --minify
```

设置真实 `baseURL` 后，将生产生成的 `public` 内容交给静态托管服务；不要使用带 `-D` 或 `-F` 的构建发布。找不到文章时，先检查草稿和日期，再检查语言后缀、`mainSections` 与 `hidden*` 开关。当前示例 `slug: helloworld` 搭配安装配置的 `posts = '/:slug/'`，中文地址为 `/helloworld/`（子目录部署还会加站点前缀）；既有站点改规则前须为旧地址配置 `aliases`。

### 摘要与图片

本页 front matter 的 `summary` 是实际列表摘要。也可以不设置 `summary`，在开篇段落后单独一行写 &lt;!--more--&gt;，由开篇文字生成摘要。无需启用原始 HTML。

图片建议使用 page bundle：把正文放在 `content/posts/my-story/index.zh.md`，图片放在同目录 `photo.jpg`，正文以 `![图片说明](photo.jpg)` 引用；`figure` 与 Markdown 图片共用响应式处理。

## 特性展示

### 代码高亮

```go
package main

import "fmt"

func main() {
    fmt.Println("Hello, Nova!")
}
```

### 引用

> Nova 是一个三栏 Grid 布局、中英双语的现代 Hugo 主题。

### 列表

- 三栏 Grid 布局
- 中英双语支持
- Fuse.js 全站搜索
- 时间线归档

## 为自己的博客配置导航

首页和侧栏共用 Hugo 主菜单。使用 `pageRef` 引用内容页面，即使修改文章或功能页的地址，链接仍然能够跟随。

```toml
[[menu.main]]
  identifier = "about"
  name = "关于"
  pageRef = "about"
  weight = 50
```

## 阅读与搜索

打开搜索页后输入关键词，可以使用方向键浏览结果，Enter 打开文章，Escape 清空搜索。手机上的目录位于正文前，点击目录标题即可展开。

| 设置 | 用途 |
| --- | --- |
| `mainSections` | 选择首页与归档展示的栏目 |
| `homeRecentPosts` | 首页最近文章数量 |
| `ShowToc` | 是否显示文章目录 |
| `searchHidden` | 是否从搜索索引排除文章 |

## 可选的站点信息

右栏将问候、About、一言和站点运行时间放在同一张卡片中。介绍和备用一言可通过站点参数替换；一言默认在右栏可见时获取，也能手动更新，定时轮换需另行配置。隐私模式在站点设置 `[params.widgets.quote] remote = false` 以禁用一言外部请求；默认请求不带 Cookie/Referer 仍不等于隐藏 IP 或 Origin。评论和统计需站点主动覆盖对应 partial 接入，不会仅因开关或 ID 自动运行。运行时间须填写真实起始日期，未填写时会明确提示。ICP 和公安备案都是可选项，默认不显示。

更多设置请查看主题仓库的中文说明文档。

---

_用 Nova 记录值得分享的内容。_
