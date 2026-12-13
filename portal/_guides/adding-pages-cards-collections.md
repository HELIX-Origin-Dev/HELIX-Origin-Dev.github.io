---
title: Adding Pages, Cards & Collections
description: Custom cards from front matter, typed content blocks, and file-based collections with detail pages.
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

Each card supports `title`, `description` (inline Markdown), `icon`,
`image` (+ `image_alt`), `badge`, `tags`, `meta`, `category`, `actions`
(each with `label`, `url`, and optional `style: primary|ghost`), or a
single `url` (rendered as a default "Read more" action). Declare the
grid with a block:

```yaml
blocks:
  - type: cards
    id: my-cards
    title: Section Title
    subtitle: Optional section subtitle (inline Markdown).
```

## Collections

Collections turn a folder of Markdown files into both a card listing
and (optionally) one detail page per item. Declare them under
`collections:` in `_config.yml`:

```yaml
collections:
  guides:
    label: Guide
    source: _guides
    output: true
    permalink: /docs/:slug/
    index: /docs/
```

Drop files into `portal/_guides/` — each item's front matter uses the
card fields above plus `weight` (ordering), `date`, `slug` (URL
override), and `draft: true` to hide an item everywhere. Then list the
collection anywhere with a block:

```yaml
blocks:
  - type: collection
    source: guides
    title: Guides & Documentation
    sort: weight   # weight | title | date
    limit: 10      # optional
    category: Authoring  # optional filter
```

Detail pages are built from the item's front matter (hero with title,
description, category eyebrow, and a back-to-index action) plus the
item's Markdown body. This very page is one such detail page — you are
reading card #2 of the `guides` collection.
