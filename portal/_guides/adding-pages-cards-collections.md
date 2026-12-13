---
title: Adding Pages, Cards & Collections
description: Custom cards from front matter, typed content blocks, and file-based collections with detail pages — the full item schema.
category: Using the Theme
weight: 6
icon: /assets/img/logo.svg
tags: [cards, collections, front-matter]
---

## Custom cards

Any page can render a grid of static cards from a `cards:` list in its
front matter — no JavaScript involved, the cards are built into the HTML:

```yaml
cards:
  - title: Windows Utility Manager
    description: One-app Windows cleanup and debloat toolkit.
    icon: /assets/img/repos/windows-utility-manager.png
    badge: Flagship
    tags: [windows, powershell]
    category: Windows Tools
    actions:
      - label: Repository
        url: https://github.com/HELIX-Origin-Dev/windows-utility-manager
        style: primary
```

Declare the grid with a block (its `items:` win over the page-level
`cards:` list):

```yaml
blocks:
  - type: cards
    id: my-cards
    title: Section Title
    subtitle: Optional section subtitle (inline Markdown).
```

Each card item supports the full schema (`title`, `description` —
inline Markdown; `icon`; `image` + `image_alt`; accent `badge`;
`tags`; `meta`; `category` eyebrow; `wide: true` full-row span;
`actions[]` of `{label, url, style: primary|ghost}`) or the
single-link shorthand `url` + `action_label` (default label
`Read more`). See the Card schema table in
[Writing Pages](/docs/obsidian/writing-pages/) for field-by-field
semantics, including icon URL resolution.

## Collections

Collections turn a folder of Markdown files into both a card listing
and (optionally) one detail page per item. Declare them under
`collections:` in `_config.yml` (every key below; full reference in
[Configuring Your Site](/docs/obsidian/configuring-your-site/#collections-declaration)):

```yaml
collections:
  guides:
    label: Guide
    source: _guides        # default: _guides (i.e. _<name>)
    output: true           # detail page per item; false = listing-only
    permalink: /docs/:slug/
    index: /docs/
```

Drop files into the source folder (subfolders are walked recursively).
Each item is a Markdown file whose front matter may use any card
field plus:

| Key | Meaning |
| --- | --- |
| `slug` | URL slug override (default: filename without `.md`) |
| `weight` | Ordering weight (ascending; ties break by title) |
| `date` | Date string used by `sort: date` (newest first) |
| `category` | Listing filter + docs-sidebar group + detail-hero eyebrow |
| `draft` | `true` hides the item from output, listings, and sidebar |
| `layout` / `book` / `hero` | Per-item overrides of the collection's detail-page defaults |

Then list the collection anywhere with a block:

```yaml
blocks:
  - type: collection
    source: guides
    title: Guides & Documentation
    sort: weight   # weight (default) | title | date
    limit: 10      # optional cap
    category: Authoring  # optional filter by item category
```

Card links point at each item's detail permalink when the collection
has `output: true` (an item's own `url:` front matter overrides);
with `output: false` there is no detail page and cards use `url:`
when set. An undeclared `source` fails the build.

Detail pages are built from the item's front matter (hero with title,
description, category eyebrow, and a back-to-index action) plus the
item's Markdown body — unless the item declares its own `hero:`,
`layout:`, or `book:`. On the `docs` layout, detail pages also get
the collection sidebar automatically (grouped by `category`,
weight-sorted). This very page is one such detail page — you are
reading an item of the `guides` collection.
