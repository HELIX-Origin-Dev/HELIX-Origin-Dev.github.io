---
title: Building & Deploying
description: The self-contained build, local development loop, data generators, and the three GitHub Actions workflows that ship the site.
category: Developing
weight: 9
icon: /assets/img/logo.svg
tags: [build, deploy, workflows, ci]
---

## Local build (self-contained)

From the `portal/` directory:

```bash
node scripts/build-pages.mjs _site
node scripts/serve-local.mjs
# open http://localhost:8137/
```

`serve-local.mjs` is a tiny static server for built output that adds
`Access-Control-Allow-Origin: *` — required for the giscus widget
iframe to fetch its theme CSS from your local origin (a plain
`python -m http.server` leaves the comment box unthemed locally).

The build (Node 18+, zero `npm install` — `js-yaml` and `marked` are
vendored) cleans the output dir, discovers `_pages/` and collection
items, renders Markdown + typed blocks, inlines header/footer/modal
partials, rebases canonical URLs per page depth, bundles
`_sass/obsidian.scss` (entry order = cascade order, custom
layer last) into `assets/css/obsidian.css`, and copies `CNAME`, `_config.yml`,
`assets/`, and `data/` (when present) into `_site/` — so the output is
deployable exactly as built. It fails loudly on: missing front matter,
unknown block types, missing layouts, duplicate output paths,
unresolved layout tokens, duplicated document structure, and
cache-bust version drift between `ASSET_VERSION` in the builder and
`theme.js`.

## Data generation (CI and local)

| Script | Output | When it runs |
| --- | --- | --- |
| `scripts/update-status.mjs` | `data/status.json` | Every deploy workflow, before the build |
| `scripts/generate-guestbook.mjs` | `data/discussions.json` (+ `--clean-bodies` badge cleanup) | Every deploy; announcer also runs `--clean-bodies` after posting |
| `scripts/announce-releases.mjs` | Posts announcement comments | Scheduled every 30 min + per-repo sender dispatch |

Run them locally with `PAT_TOKEN`/`GH_TOKEN` exported to refresh
snapshots with full-fidelity role badges.

## The three workflows

All three run with `working-directory: portal` and share the `pages`
artifact model (least-privilege permissions, `configure-pages` +
`upload-pages-artifact` + `deploy-pages`, HTTPS enforced):

- **`pages.yml`** — deploy on push to `main`. Regenerates both data
  files, builds, writes the `/health` JSON probe into `_site`, uploads.
- **`update-status.yml`** — scheduled refresh (`*/30 * * * *`) + manual
  dispatch; same pipeline, keeps snapshots and the announcements
  panel current between pushes.
- **`announce-releases.yml`** — posts announcement comments into the
  standing purpose threads, cleans legacy badges, then dispatches
  `update-status.yml` (with `PAT_TOKEN`) so the panel refreshes
  immediately. Sender repos dispatch it on release/docs events.

## CDNs, caching, and asset versions

Pages serves `_site/` as-is. Cache-busting is manual and deliberate:
bump `ASSET_VERSION` in `scripts/build-pages.mjs` (and the matching
strings in `assets/js/theme.js`) whenever CSS/JS changes; the build
fails if they diverge. At build time every relative `.js`/`.mjs`
import specifier in the output module graph is rewritten with
`?v=<ASSET_VERSION>`, so the entry script and all of its submodules
bust together.

## Deploy checklist for a fresh site

1. Repo Settings → Pages → Source: **GitHub Actions**.
2. Secrets: `PAT_TOKEN` (org PAT with the scopes your generators need).
3. Workflow `working-directory: portal`, artifact path `portal/_site`.
4. `CNAME` in `portal/` (or none for `*.github.io`), Enforce HTTPS once
   the certificate provisions.
5. First manual run via `workflow_dispatch` to shake out generator
   permission errors before relying on schedules.
