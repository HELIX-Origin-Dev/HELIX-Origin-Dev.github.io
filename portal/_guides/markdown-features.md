---
title: Markdown Features — GFM, Callouts, Footnotes & Mermaid
description: Everything the portal's Markdown renderer supports beyond core Markdown — full GitHub-flavored Markdown, alert callouts, footnotes, and Mermaid diagrams rendered in your browser.
category: Using the Theme
weight: 5
icon: /assets/img/logo.svg
tags: [markdown, gfm, mermaid, callouts]
---

Pages and collection items are rendered with full **GitHub-flavored
Markdown (GFM)** plus three GitHub extensions the vanilla parser
doesn't ship. Everything on this page is a live example — view source
(`/docs/obsidian/markdown-features/` in the repo at
`portal/_guides/markdown-features.md`) to see exactly what was written.

## GitHub-flavored core

Tables, strikethrough, autolink literals, and task lists work out of
the box:

| Feature | Syntax | Renders as |
| --- | --- | --- |
| Strikethrough | `~~old~~` | ~~old~~ |
| Autolink | `www.example.com` | www.example.com |
| Task list | `- [x] done` | checkbox list below |

- [x] GFM tables, strikethrough, and autolinks
- [x] Task lists with rendered checkboxes
- [ ] Your own idea here

## Alert callouts

GitHub alert syntax (`> [!TYPE]`) becomes a themed callout box. Five
types are supported — `NOTE`, `TIP`, `IMPORTANT`, `WARNING`,
`CAUTION` — optionally followed by a custom title on the same line:

> [!NOTE]
> Callouts are expanded at build time from blockquote lines, so the
> body inside supports full Markdown (lists, code, links).

> [!TIP] Custom title
> A trailing title after `[!TIP]` replaces the default label. The
> default labels are Note / Tip / Important / Warning / Caution.

> [!WARNING]
> Warnings render in the amber `--warn` token color in both themes.

> [!CAUTION]
> Caution is the strongest treatment (fail red). Use it sparingly.

> [!IMPORTANT]
> Important uses the indigo `#818cf8` from the HELIX gradient family.

Callouts must be top-level blockquotes (not nested in lists), and
their contents are never transformed inside fenced code — fence a
callout example and it stays literal, exactly as shown in most docs.
The `[!TYPE]` marker is case-insensitive, and a custom title after
it is inline Markdown — but only the five types above exist; an
unknown `[!TYPE]` stays a plain blockquote.

## Footnotes

Standard `[^id]` references (ids: letters, digits, `_`, `-`) with
definitions collected from anywhere in the document (usually the
end)[^demo]. Definitions are numbered in first-reference order and
rendered as a footnotes section with back links; unreferenced
definitions are dropped. Continuation lines indented by four spaces
(or a tab) fold into the same note.

[^demo]: This text lives in a `[^demo]:` definition at the bottom of
    the source file and was pulled into the footnotes section — the
    reference itself is inline, just like GitHub.

## Mermaid diagrams

Fenced `mermaid` blocks render as diagrams in the browser (no
pre-rendered images to maintain). The 2.7MB Mermaid runtime is
vendored and **lazily loaded only on pages that contain a diagram**,
initialized with `securityLevel: 'strict'`, and re-rendered
automatically when the visitor toggles dark/light. The runtime is
only *included in the built site* when configured or needed:
`features.mermaid` in `_config.yml` wins when set; otherwise the
build auto-detects ` ```mermaid ` fences and ships it only if a page
actually uses diagrams — sites without diagrams don't pay the 2.7MB
artifact cost:

```mermaid
flowchart LR
    subgraph Visitor["Visitor"]
        A["Open page"] --> B{"Diagram on page?"}
    end
    B -->|no| C["Nothing extra loads"]
    B -->|yes| D["Lazy-load Mermaid runtime"]
    D --> E["Render SVG (strict security)"]
    E --> F["Re-render on theme toggle"]
```

Until the runtime arrives (or if JavaScript is off), the diagram
source stays visible as a code block — progressive enhancement by
construction. All Mermaid diagram types work (flowchart, sequence,
class, state, ER, gantt, pie, gitGraph, …).

> [!IMPORTANT]
> Keep diagram text free of raw HTML — strict mode escapes labels,
> which is what you want for safety, but HTML inside labels will show
> literally rather than render.

## Where Markdown compiles

Full block Markdown (everything above) compiles in page bodies.
**Inline** Markdown — the same parser, inline-only — also compiles
in hero `title`/`lead`, section `title`/`subtitle`, subtitle leads,
and card `title`/`description` fields, so `**bold**`, `` `code` ``,
and links work there without writing HTML. Plain-text fields
(hero `eyebrow`, card `badge`/`category`/`tags`/`meta`, button
labels) are HTML-escaped instead. Fenced code accepts both
`` ``` `` and `~~~` fences; fence contents (including callout/
footnote lookalikes and Mermaid sources) always stay literal.

## Raw HTML safety

Inline/board HTML in Markdown passes through, with GitHub-style
filtering applied **outside fenced code blocks**: `script`, `iframe`,
`object`, `embed`, `form`, `style`, `link`, `meta`, `base`, and
`title` tags are stripped, as are `on*` event-handler attributes and
`javascript:` URLs. Inside fences everything stays literal, so
documentation can safely show dangerous examples. Authored content is
first-party repo content — this filtering is defense in depth, not a
license to paste untrusted markup.
