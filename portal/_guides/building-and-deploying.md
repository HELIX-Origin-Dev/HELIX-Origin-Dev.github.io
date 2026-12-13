---
title: Building & Deploying
description: The self-contained build, local development loop, data generators, asset scripts, and the GitHub Actions workflows that ship the site.
category: Developing
weight: 9
icon: /assets/img/logo.svg
tags: [build, deploy, workflows, ci]
---

## Local build (self-contained)

From the `portal/` directory (Node 18+; zero `npm install` —
`js-yaml` and `marked` are vendored):

```bash
node scripts/build-pages.mjs _site   # output dir optional; default _site
node scripts/serve-local.mjs         # PORT=8080 node scripts/serve-local.mjs to change port
# open http://localhost:8137/
```

The output-dir argument is safety-checked: the builder refuses to
wipe the site root, a filesystem root, or any parent of the site
root. `serve-local.mjs` is a tiny static server for built output
that adds `Access-Control-Allow-Origin: *` — required for the
giscus widget iframe to fetch its theme CSS from your local origin
(a plain `python -m http.server` leaves the comment box unthemed
locally). It binds `0.0.0.0` (LAN-accessible); port via `PORT`
(default 8137).

The build cleans the output dir, discovers `_pages/` and collection
items (plus mirrored docs sites, see
[Project Documentation](/docs/obsidian/project-docs/)), renders
Markdown + typed blocks, inlines header/footer/modal partials,
rebases canonical URLs per page depth, and emits:

- one `index.html` per page/collection detail under its permalink,
- `assets/css/obsidian.css` — the `_sass/obsidian.scss` bundle
  (entry `@import` order = cascade order, shadow modules resolved
  through `custom/_sass/` first, `custom/_sass/custom.scss` last),
- generated `assets/css/giscus-dark_dimmed.css` / `giscus-light.css`
  (vendored Primer bases + token overrides from the color schemes),
- copies of any other `_sass/vendor/*` and unused `custom/_sass/*`
  modules as individual CSS files,
- the Mermaid vendor runtime **only when configured/used**
  (`features.mermaid` tri-state — see
  [Configuring Your Site](/docs/obsidian/configuring-your-site/)),
- `assets/js/site-config.generated.js` extracted from `_config.yml`,
- copies of `CNAME`, `_config.yml`, `assets/`, and `data/` (when
  present) — so the output is deployable exactly as built.

It fails loudly on: missing front matter, unknown block types,
unknown collection sources/books, missing layouts, layouts without
`{{CONTENT}}`, duplicate output paths, unresolved layout tokens or
giscus `%%TOKEN%%` placeholders, duplicated document structure,
unresolvable SCSS `@import`s, unsafe output dirs, and cache-bust
version drift between `ASSET_VERSION` in the builder and `theme.js`.

## Data generation (CI and local)

| Script | Output / effect | Flags | When it runs |
| --- | --- | --- | --- |
| `scripts/update-status.mjs` | `data/status.json` snapshot | — | Every deploy workflow, before the build |
| `scripts/generate-guestbook.mjs` | `data/discussions.json`; `--clean-bodies` also strips badge lines on GitHub itself | `--dry-run`, `--clean-bodies` | Every deploy; announcer also runs `--clean-bodies` after posting |
| `scripts/announce-releases.mjs` | Posts announcement comments into purpose threads | `--dry-run`; mode via `ANNOUNCE_MODE` env (`release` default, `docs`, `news`) | Scheduled every 30 min + per-repo sender dispatch |

Run them locally with `PAT_TOKEN`/`GH_TOKEN` exported to refresh
snapshots with full-fidelity role badges. Environment variables
(including the `ANNOUNCE_*` family) are tabled in
[Site Data & Integrations](/docs/obsidian/site-data-and-integrations/).

Asset scripts under `scripts/assets/` (`generate-social-preview.mjs`,
`generate-banners.mjs`, `generate-icons.mjs`, `convert-webp.mjs
[--replace]`) are manual Windows/PowerShell branding tools — see
[Updating & Extending](/docs/obsidian/updating-and-extending/).

## Workflows

### Hub-style site (full featured portal)

The hub ships one reusable pipeline,
`.github/workflows/_portal-deploy.yml` (`workflow_call`), so entry
points can never drift:

- **`pages.yml`** — deploy on push to `main` (calls the reusable
  workflow).
- **`update-status.yml`** — scheduled refresh (`*/30 * * * *`) +
  manual dispatch; same pipeline, keeps snapshots and the
  announcements panel current between pushes.
- **`announce-releases.yml`** — posts announcement comments into the
  standing purpose threads, cleans legacy badges, then dispatches
  `update-status.yml` (with `PAT_TOKEN`) so the panel refreshes
  immediately. Sender repos dispatch it on release/docs events.
- **`weekly-docs-refresh.yml`** — Sundays 04:17 UTC (+ dispatch):
  rebuilds so mirrored project docs refresh even when the hub repo
  is quiet.

The reusable pipeline runs with `working-directory: portal`:
checkout (PAT-aware) → setup-node 26 → **fail-fast `PAT_TOKEN`
check** → status snapshot → discussions data → `configure-pages` →
build (token env passed through for docs importing) → upload
artifact → deploy. The deploy job uses least-privilege permissions
(`contents: read`, `pages: write`, `id-token: write`),
`cancel-in-progress: false`, and an extended server-side Pages
wait: `actions/deploy-pages` caps its own polling at 10 minutes and
cancels the deployment on timeout, which can blank the site even
when Pages finishes publishing server-side — so on failure the
workflow polls the deployments API instead (any deployment for the
SHA reporting `success` is success; nothing is cancelled).

### Docs-only site (minimal project-docs workflow)

A satellite docs site (all hub features off in `_config.yml`) needs
no generators and no PAT-gated steps. This is the shape every HELIX
project docs site ships:

```yaml
name: Deploy Documentation (Obsidian)
on:
  push: { branches: [main], paths: ['portal/**', '.github/workflows/pages.yml'] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: false }
jobs:
  build:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with: { token: '${{ secrets.PAT_TOKEN || github.token }}' }
      - uses: actions/setup-node@v7
        with: { node-version: 26 }
      - uses: actions/configure-pages@v6
      - working-directory: portal
        run: |
          node scripts/build-pages.mjs _site
          printf '{"status":"ok"}\n' > _site/health
          touch _site/.nojekyll
      - uses: actions/upload-pages-artifact@v5
        with: { path: portal/_site }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    timeout-minutes: 20
    environment: { name: github-pages, url: '${{ steps.deployment.outputs.page_url }}' }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
        continue-on-error: true
        with: { timeout: 600000, error_count: 20 }
      # + the extended deployments-API wait described above
      # (if: failure()) — copy it from any HELIX project repo.
```

Notes: `configure-pages` + `upload-pages-artifact` +
`deploy-pages` is the whole contract — no `npm install` anywhere.
`_site/health` is a static probe the hub status page can poll;
`_site/.nojekyll` keeps Pages from running Jekyll over the output.

## CDNs, caching, and asset versions

Pages serves `_site/` as-is. Cache-busting is manual and deliberate:
bump `ASSET_VERSION` in `scripts/build-pages.mjs` (and the matching
strings in `assets/js/theme.js`) whenever CSS/JS changes; the build
fails if they diverge. At build time every relative `.js`/`.mjs`
import specifier in the output module graph is rewritten with
`?v=<ASSET_VERSION>`, so the entry script and all of its submodules
bust together. Layouts also carry a Content-Security-Policy meta
tag — when hardening or loosening it for your site (custom fonts,
analytics), shadow the layout under `custom/_layouts/`; hooks
cannot override a CSP header/meta already emitted (see
[Troubleshooting](/docs/obsidian/troubleshooting/)).

## Deploy checklist for a fresh site

1. Repo Settings → Pages → Source: **GitHub Actions**.
2. Secrets: `PAT_TOKEN` (org PAT with the scopes your generators
   need) — required only on featured/hub-style sites; docs-only
   sites run without it.
3. Workflow `working-directory: portal`, artifact path
   `portal/_site`.
4. `CNAME` in `portal/` (or none for `*.github.io`), Enforce HTTPS
   once the certificate provisions.
5. First manual run via `workflow_dispatch` to shake out generator
   permission errors before relying on schedules.
