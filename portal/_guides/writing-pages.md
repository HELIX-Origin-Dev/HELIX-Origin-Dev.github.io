---
title: Writing Pages — Front Matter & Markdown Reference
description: The complete front-matter schema (hero, blocks, nav, layout options) and what Markdown the prose renderer supports.
category: Using the Theme
weight: 4
icon: /assets/img/logo.svg
tags: [markdown, front-matter, blocks, reference]
---

## Front matter schema

Every `.md` file in `_pages/` (and every collection item) starts with
YAML between `---` fences. All keys are optional except `title`
(falls back to the site title):

| Key | Meaning |
| --- | --- |
| `title` | Page `<title>` and hero `<h1>` source when no `hero:` block |
| `description` | Meta/OG/Twitter description |
| `permalink` | Output URL path; derived from the filename when omitted (`_pages/about.md` → `/about/`, `_pages/index.md` → `/`) |
| `layout` | Layout name under `_layouts/` (only `default` ships; unknown layout fails the build) |
| `modal` | `true` includes the release-notes modal markup |
| `nav_label` / `nav_order` / `nav_url` | Floating-menu entry (see Configuring Your Site) |
| `hero` | Hero card (below) |
| `blocks` | Ordered typed sections (below) |
| `cards` | Custom card data for a `cards` block without `items:` |
| `draft` | `true` excludes the page/item from output |

## The `hero:` block

```yaml
hero:
  eyebrow: HELIX Origin • Documentation   # small accent label
  title: Guides                            # inline Markdown allowed
  lead: Short intro paragraph.             # inline Markdown allowed
  kpis: org                                # org | status | omit
  sync_text: Loading live GitHub data...   # optional status line (id=sync-meta-text)
  actions:
    - label: ← Back to Portal
      url: /
      style: primary                       # primary | ghost | (default button)
    - label: External Docs
      url: https://example.com/docs        # http(s) links open in a new tab
```

URLs starting with `/` are rebased per-page (so they work both at a
domain root and under a sub-path); `http(s)://` URLs open in a new tab
with `rel="noopener noreferrer"`.

## Block types

Blocks render in order; the Markdown body is appended at the end
unless a `- type: markdown` block places it explicitly.

| Type | Key fields | Renders |
| --- | --- | --- |
| `spotlight` | `id`, `title`, `subtitle` | Flagship section + sync meta/refresh + `#spotlight-container` (filled by JS) |
| `repo_grid` | `id`, `title`, `subtitle` | Search/filter/sort toolbar + `#repo-grid` (filled by JS) |
| `releases` | `id`, `title`, `subtitle` | Releases list `#releases-list` (filled by JS) |
| `table` | `id`, `title`, `subtitle`, `subtitle_id`, `action`, `columns`, `tbody_id`, `loading_text` | Panel with a table whose body JS fills |
| `discussions` | `id`, `title`, `subtitle`, `action` | Community Discussions card shell incl. giscus mount points |
| `news_list` | `id`, `title`, `subtitle`, `action` | Announcements list host (`#news-list`, filled by JS) |
| `docs_catalog` | `id`, `title`, `subtitle` | External docs sites from `_config.yml` `docs_sites:`, grouped by format; `mirror: true` entries link to themed pages imported into this site, others link out (see Project Documentation guide) |
| `cards` | `id`, `title`, `subtitle`, `items` (or page `cards:`) | Static card grid — set `wide: true` on an item to span the full grid width (see Adding Pages, Cards & Collections) |
| `collection` | `source`, `title`, `subtitle`, `sort`, `limit`, `category` | Card grid from a collection's items |
| `markdown` | — | The page body, at this position |
| `html` | `html` | Raw HTML escape hatch (trusted, first-party only) |

Subtitles and leads accept **inline Markdown** (`**bold**`, `` `code` ``,
links, raw `<span class="mono">` HTML), compiled with the same parser as
the body.

## Entry-point pages (`layout: entry`)

For a shelf/landing page that is the entry point to several docs
sets (like this site's `/docs/`), use the **`entry` layout**: a
display-width container (1320px) designed for a full-width hero, a
**wide featured card**, and card grids below it. The layout is
front-matter driven — declare `featured:` (rendered as the wide
card), optional `cards:` (grid items), and `catalog: true` (the
`docs_catalog` grid) directly on the page, no `blocks:` array
needed:

```yaml
---
permalink: /docs/
layout: entry
nav_label: Docs
nav_order: 2
hero:
  eyebrow: Documentation
  title: Docs
  lead: Pick a guide below.
featured:
  title: My Guide
  description: The docs set hosted by this site itself.
  badge: Node.js
  actions: [{ label: Read the docs, url: /docs/my-guide/, style: primary }]
catalog: true
catalog_title: Project Documentation
---
```

Explicit `blocks:` (a `cards` block with `wide: true` items plus a
`docs_catalog` block) still work on any layout and take precedence
when present — the hub's own `/docs/` page uses that form. The
`featured:`/`cards:`/`catalog:` shorthand itself is builder-wide:
it applies on **any** layout (default, docs, entry) whenever a page
declares no explicit `blocks:` — `entry` only adds the wider
display-width container.

The installer scaffolds a ready-made example at `_pages/docs.md` —
copy it, adjust the featured card and links, and declare any
external docs under `docs_sites:` in `_config.yml`.

## Markdown body support

Bodies render with full GitHub-flavored Markdown — tables,
strikethrough, task lists, autolink literals — plus GitHub **alert
callouts** (`> [!NOTE]` …), **footnotes** (`[^id]`), and **Mermaid**
diagrams (fenced `mermaid` blocks rendered in the browser). See
[Markdown Features](/docs/obsidian/markdown-features/) for live examples of
each. Rendered prose gets `.prose` styling (see
[Appearance & Design Tokens](/docs/obsidian/appearance-and-tokens/)).
First-party raw HTML passes through with GitHub-style filtering
(dangerous tags/handlers stripped outside fenced code, where content
stays literal).
