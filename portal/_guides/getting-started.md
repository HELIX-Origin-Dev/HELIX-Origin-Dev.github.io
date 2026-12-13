---
title: Getting Started with Portal Pages
description: Every portal page is a Markdown file with YAML front matter — create the file, and the build discovers it.
category: Using the Theme
weight: 1
icon: /assets/img/logo.svg
tags: [markdown, front-matter, build]
---

## Adding a page is adding a file

Normal pages live in `_pages/`. Create `_pages/<name>.md` with YAML front
matter between `---` fences, write your content in Markdown below it, and
the build (`scripts/build-pages.mjs`) discovers it automatically — there is
no page registry to edit.

```yaml
---
title: HELIX Origin — My Page
description: One-line summary used for meta/OG tags.
permalink: /my-page/        # optional: derived from the filename when omitted
layout: default            # optional
modal: false               # true = include the release-notes modal
nav_label: My Page         # optional: adds this page to the floating menu
nav_order: 6               # optional: menu ordering
---

# Heading

Body Markdown renders as a prose section.
```

## Building locally

From the `portal/` directory:

```bash
node scripts/build-pages.mjs _site
node scripts/serve-local.mjs
```

Then open `http://localhost:8137/` (the bundled server sends CORS
headers so the giscus comment-box theme loads locally too). The build is self-contained: it
assembles HTML from Markdown, copies CSS, and copies `assets/`, `data/`,
`CNAME`, and `_config.yml` into `_site/` — the same output the GitHub
Pages workflow deploys. Live GitHub data loads in the browser as usual;
the generated `data/status.json` / `data/discussions.json` snapshots are
produced by `scripts/update-status.mjs` and
`scripts/generate-guestbook.mjs` (the committed/last-known copies in
`data/` are used when present).

## Typed blocks

Pages that need the portal's dynamic sections declare them in front
matter instead of hand-writing HTML. The available block types are
`spotlight`, `repo_grid`, `releases`, `table`, `discussions`,
`news_list`, `docs_catalog`, `cards`, `collection`, `markdown`, and
`html` (raw escape hatch), plus the page-level `hero:` block. Three
layouts ship — `default`, `docs` (sidebar), and `entry` (wide
shelf) — see [Writing Pages](/docs/obsidian/writing-pages/) for the
full schema.
