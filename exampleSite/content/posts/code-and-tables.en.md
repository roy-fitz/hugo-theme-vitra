---
title: "Code, Tables, and Quotes"
date: 2026-06-15
slug: "code-and-tables"
summary: "Syntax highlighting with a copy button, glass tables, and blockquotes."
tags: ["demo", "code", "design"]
---

> TL;DR: Code blocks get highlighting and a copy button, tables and quotes sit on the same liquid-glass surface as the rest of the page.

<!--more-->

## Code with a copy button

Hover the block and use the copy button in its corner:

```go
package main

import "fmt"

func main() {
    fmt.Println("liquid glass, no outlines")
}
```

```css
.glass {
  background: var(--glass);
  backdrop-filter: blur(18px) saturate(1.7);
  border: 0;
}
```

## Tables

| Palette | Light | Dark |
| --- | --- | --- |
| Aurora | blue-teal | deep blue |
| Ocean | sea green | abyss |
| Sakura | soft pink | plum |
| Indigo | violet | midnight |
| Sand | warm beige | espresso |

## Quotes

> Build things that last.
>
> Glass has no color of its own — it borrows the light around it.

Inline `code`, **bold**, *italic*, and [links](https://gohugo.io/) all follow the same restrained system.
