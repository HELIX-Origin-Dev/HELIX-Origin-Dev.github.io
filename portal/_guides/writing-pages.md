---
title: Writing Pages — Front Matter & Markdown Reference
description: The complete front-matter schema (hero, blocks, cards, layouts, shelf shorthand, layout tokens) and what Markdown the prose renderer supports.
category: Using the Theme
weight: 4
icon: /assets/img/logo.svg
tags: [markdown, front-matter, blocks, reference]
---

Every `.md` file in `_pages/` (and every collection item) starts with
YAML between `---` fences. **All keys are optional** — a page with no
front matter beyond `title:` builds fine. This page is the complete
schema reference; anything the builder reads is listed here, and
anything not listed here is ignored.

## Page front matter

| Key | Meaning |
| --- | --- |
| `title` | Page `<title>`; falls back to `_config.yml` `title:` |
| `description` | Meta/OG/Twitter description; falls back to site `description:` |
| `permalink` | Output URL path. Derived from the filename when omitted (`_pages/about.md` → `/about/`, `_pages/guide/index.md` → `/guide/`, `_pages/index.md` → `/`). Duplicate permalinks fail the build |
| `layout` | Layout name under `_layouts/` (see Layouts below). Default `default`; unknown layout fails the build |
| `modal` | `true` includes the release-notes modal markup (`_includes/modal.html`) |
| `nav_label` | Floating-menu label; presence (with `nav_order` or `nav: true`) adds the page to the menu |
| `nav_order` | Menu ordering (number, ascending; ties keep discovery order) |
| `nav_url` | Menu target override; defaults to the page permalink |
| `nav` | `true` alone also adds a menu entry (label = `nav_label` or `title`, order 0) |
| `draft` | `true` excludes the page from output entirely — no page, no menu entry, no sidebar entry |
| `hero` | Hero card (below) |
| `blocks` | Ordered typed sections (below). When present and non-empty, the shelf shorthand is ignored |
| `cards` | Card items for a `cards` block without its own `items:` (see Card schema) |
| `featured` | Shelf shorthand: one card rendered wide (see Shelf shorthand) |
| `catalog` | Shelf shorthand: `true` or `{id, title, subtitle}` → a `docs_catalog` block |
| `catalog_title` / `catalog_subtitle` | Shorthand catalog heading text (overridden by the object form of `catalog:`) |
| `book` | Docs-sidebar book: a collection name from `_config.yml` `collections:` (sidebar renders only in layouts containing the docs-nav token, i.e. `docs`) |
| `docs_nav` | Docs-sidebar spec object, overriding `book` (see Docs sidebar) |

Collection items additionally read `slug`, `weight`, `category`,
`date`, and the card fields (`icon`, `badge`, `tags`, `image`,
`actions`, `url`, …) — see
[Adding Pages, Cards & Collections](/docs/obsidian/adding-pages-cards-collections/).

## Layouts

Three layouts ship in `_layouts/`; a site can add its own (or shadow
one under `custom/_layouts/`):

| Layout | Use | Notes |
| --- | --- | --- |
| `default` | Ordinary pages | Standard container (config `--container-max`, 1180px) |
| `docs` | Documentation detail pages | Two-column shell: `{{DOCS_NAV}}` sidebar (mobile toggle + backdrop) beside the content |
| `entry` | Entry-point/shelf pages | Display-width container (1320px) for hero + wide featured card + grids; the hub `/docs/` pattern |

A layout must contain a `{{CONTENT}}` placeholder (the build fails
without one) and exactly one `<header>`, `<main>`, and `<footer>` in
the assembled output. Layouts are plain HTML skeletons with
`{{TOKEN}}` placeholders (full token list below); the builder
substitutes tokens in the layout/include scaffolding only — authored
Markdown containing `{{…}}` text passes through literally.

## The `hero:` block

```yaml
hero:
  eyebrow: HELIX Origin • Documentation   # small accent label (plain text)
  title: Guides                            # inline Markdown allowed
  lead: Short intro paragraph.             # inline Markdown allowed
  kpis: org                                # org | status | omit (see below)
  sync_text: Loading live GitHub data...   # optional status line (rendered as #sync-meta-text)
  actions:
    - label: ← Back to Portal
      url: /
      style: primary                       # primary | ghost | (default button)
    - label: External Docs
      url: https://example.com/docs        # http(s) links open in a new tab
```

- `kpis: org` renders the org KPI strip container; `kpis: status`
  renders the status KPI strip. Both are filled by JavaScript from
  live/snapshot data and are suppressed entirely when
  `features.repo_catalog: false`.
- Button `style` values: `primary` (accent-solid) and `ghost`
  (outline); any other value renders the plain button style.

## Section blocks: common fields

Most block types render a `<section>` with a section head. These
fields are shared:

| Field | Meaning |
| --- | --- |
| `id` | Section anchor id. Defaults per type (see table) |
| `title` | `<h2>` heading — inline Markdown allowed |
| `subtitle` | Lead paragraph — inline Markdown allowed |
| `subtitle_id` | Optional `id` on the subtitle element (JS hooks target it, e.g. the domain-health status line) |
| `action` | Optional right-aligned small button `{label, url, style}` |

## Block types

Blocks render in order after the hero. The Markdown body is appended
at the end unless a `- type: markdown` block places it explicitly.
An unknown `type` fails the build and names the supported set.

| Type | Key fields (defaults) | Renders | Feature gate |
| --- | --- | --- | --- |
| `spotlight` | `id` (`spotlight-section`), `title`, `subtitle` | Flagship section with sync-meta line + `#spotlight-container` (filled by JS) | `features.repo_catalog` |
| `repo_grid` | `id` (`projects`), `title`, `subtitle` | Search/filter/sort toolbar + `#repo-grid` (filled by JS) | `features.repo_catalog` |
| `releases` | `id` (`releases`), `title`, `subtitle` | Releases list `#releases-list` (filled by JS) | `features.repo_catalog` |
| `table` | `id` (required), `title`, `subtitle`, `subtitle_id`, `action`, `columns[]` (required), `tbody_id` (required), `loading_text` (default `Loading…`) | Panel with a table whose `<tbody>` JS fills by `tbody_id` | `features.domain_health` when `id` is `domain-health` |
| `discussions` | `id` (`community`), `title`, `subtitle`, `action` | Community Discussions card shell incl. giscus mount points | `features.discussions` |
| `news_list` | `id` (`news`), `title`, `subtitle`, `action` | Announcements list host `#news-list` (filled by JS) | — |
| `docs_catalog` | `id` (`project-docs`), `title`, `subtitle` | External docs sites from `_config.yml` `docs_sites:`, grouped by format (see [Project Documentation](/docs/obsidian/project-docs/)) | — |
| `cards` | `id`, `title`, `subtitle`, `items` (or page `cards:`) | Static card grid from card items (below) | — |
| `collection` | `source` (required), `title`, `subtitle`, `sort`, `limit`, `category` | Card grid from a collection's items | — |
| `markdown` | — | The page body, at this position | — |
| `html` | `html` (required) | Raw HTML, verbatim (trusted, first-party only — no filtering) | — |

Feature gates remove the block at build time when the toggle is
`false` — the section simply doesn't exist in the output HTML.

`collection` block details: `source` names a collection declared
under `collections:` in `_config.yml` (unknown source fails the
build). Draft items are excluded; `category` filters by item
`category:`; `sort` is `weight` (default: ascending `weight`, then
title), `title` (A–Z), or `date` (newest first); `limit` caps the
count. Card links default to each item's detail permalink when the
collection has `output: true` (an item's own `url:` front matter
overrides).

## Card schema

Card items (in `cards:` front matter, a `cards` block's `items:`, a
`featured:` card, or collection-item front matter) support:

| Field | Meaning |
| --- | --- |
| `title` | Card heading — inline Markdown allowed |
| `description` | Card body text — inline Markdown allowed |
| `icon` | Small square icon (256×256 render). `/…` paths rebase per page; `assets/…` relative paths and `http(s)://`/`data:` URLs pass through |
| `image` | Large preview image (1280×640 render) above the description |
| `image_alt` | Preview `alt` text (defaults to the card title) |
| `badge` | Accent pill at the card's top-right (e.g. a framework label) |
| `category` | Small eyebrow above the title |
| `tags` | List rendered as plain pills under the description |
| `meta` | Plain-text meta line under the tags |
| `wide` | `true` spans the full grid row (featured cards default to wide) |
| `actions[]` | Buttons `{label, url, style}` rendered small (`btn-sm`); `style`: `primary` \| `ghost` \| default |
| `url` + `action_label` | Single-link shorthand: when no `actions:` are given, one button to `url` labeled `action_label` (default `Read more`) |

A `cards` block with neither `title` nor `id` renders a bare grid
(no section wrapper). A `cards` block's `items:` win over the page's
`cards:` front-matter list.

## Shelf shorthand: `featured:` / `cards:` / `catalog:`

For entry-point pages on any layout, a page
with **no explicit `blocks:`** gets its shelf synthesized from
front matter alone, in this order:

1. `featured:` → a `cards` block (id `featured`) holding that one
   card, forced wide unless the card sets `wide: false`.
2. `cards:` → a `cards` block (id `entry-cards`) with those items.
3. `catalog:` → a `docs_catalog` block. `true` uses defaults;
   `{id, title, subtitle}` overrides them; `catalog_title` /
   `catalog_subtitle` front matter supplies the text when the object
   form is absent (`title` defaults to `Project Documentation`).

Explicit `blocks:` always take precedence when present.

## Entry-point pages (`layout: entry`)

For a shelf/landing page that is the entry point to several docs
sets (like this site's `/docs/`), use the **`entry` layout**: a
display-width container (1320px) designed for a full-width hero, a
**wide featured card**, and card grids below it:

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

The installer scaffolds a ready-made example at `_pages/docs.md` —
copy it, adjust the featured card and links, and declare any
external docs under `docs_sites:` in `_config.yml`.

## Docs sidebar (`book:` / `docs_nav:`)

On layouts that include the docs-nav token (the shipped `docs`
layout), a page declares its sidebar one of two ways:

- `book: <collection-name>` — items come from that collection,
  grouped by `category` (first-appearance order), weight-sorted
  within groups, current page marked. The sidebar title/link come
  from the collection's `book_title:`/`index:` (see
  [Configuring Your Site](/docs/obsidian/configuring-your-site/)).
  Collection detail pages get this automatically.
- `docs_nav: {title, index, items[]}` — an explicit spec (the form
  the project-docs importer generates): `items` are
  `{slug, permalink, fm: {title, category, weight}}` records,
  grouped/sorted the same way.

`docs_nav:` wins over `book:` when both are set. An unknown `book:`
name fails the build.

## URL rules

Authored URLs (hero/card/section actions, menu targets, icon
sources) resolve by these rules:

- `/…` root-relative URLs rebase to the current page depth, so they
  work at a domain root and under sub-paths.
- `http(s)://…` URLs pass through and (on buttons) open in a new tab
  with `rel="noopener noreferrer"`.
- `#anchor`, `mailto:…`, protocol-relative `//…`, `data:` (icons
  only), and plain relative paths pass through untouched.

## Layout tokens

Custom layouts/includes are HTML skeletons with `{{TOKEN}}`
placeholders. The builder fails on unresolved tokens in the
skeleton, so every token a shipped layout uses is guaranteed
filled. Tokens available in layouts:

| Token | Value |
| --- | --- |
| `TITLE` / `DESCRIPTION` | Page title/description (escaped; config fallbacks) |
| `CANONICAL_URL` | `https://<portal.domain><permalink>` |
| `ROOT` | Per-page relative prefix back to the site root (`''`, `'../'`, …) |
| `ASSET_VERSION` | Cache-bust version string (see Building & Deploying) |
| `HEADER` / `FOOTER` | Rendered `_includes/header.html` / `footer.html` (see below) |
| `CONTENT` | Rendered hero + blocks + body (exactly one per layout) |
| `MODAL` | `_includes/modal.html` when front matter `modal: true`, else empty |
| `DOCS_NAV` | Rendered docs sidebar (`book:`/`docs_nav:`), else empty |
| `HEAD_CUSTOM` / `FOOTER_CUSTOM` / `BODY_CUSTOM` | Hook includes (see Updating & Extending) |

Inside `_includes/header.html`, the builder substitutes:
`ROOT`, `BRAND_HREF`, `BRAND_LABEL`, `BRAND_ARIA`, `NAV_MENU`
(the merged menu links), `STATUS_HREF`, `NEWS_HREF`,
`GITHUB_ORG_URL`, `GITHUB_ORG_LABEL`, `DISCUSSIONS_URL`, and
`HEADER_CUSTOM` (the header hook). Inside `_includes/footer.html`:
`ROOT`, `HOME_HREF`, `ORG_LOGIN`, `DOMAIN`. Hook files themselves
may use only `{{ROOT}}` and `{{ASSET_VERSION}}`.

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
stays literal). Inline Markdown (the same parser) is also compiled
in hero `title`/`lead`, section `title`/`subtitle`, and card
`title`/`description` fields; plain-text fields (`eyebrow`, `badge`,
`category`, `tags`, `meta`, button labels) are HTML-escaped.
