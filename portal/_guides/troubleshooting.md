---
title: Troubleshooting
description: Fixes for the common failures — blank dynamic sections, giscus darkness on localhost, stale builds, missing nav entries, and generator stalls.
category: Developing
weight: 11
icon: /assets/img/logo.svg
tags: [faq, debug, help]
---

## The page loads but dynamic sections are empty

The static shell (hero, headings, toolbars) is build-time HTML; the
cards/tables/discussions are filled by JavaScript from
`data/status.json` / `data/discussions.json` snapshots and then live
GitHub API calls. Empty sections usually mean the data fetch failed:
check the browser console and Network tab. `data/discussions.json`
404s **on subpages when run from a folder without generated data** are
expected locally until you run `scripts/generate-guestbook.mjs`; the
snapshot fetch has a live-API fallback for status data. Also note the
discussions fetch is skipped entirely on pages without a discussions
host element by design intent — if you add a `- type: discussions`
block, the host exists and the fetch runs.

## The comment box is blank locally

Giscus loads its theme CSS from **your origin** inside its iframe.
Browsers block that cross-origin fetch unless the origin sends CORS
headers — a plain `python -m http.server` doesn't, so locally the
comment box renders with unthemed Primer defaults. Use the bundled
preview server instead, which sends `Access-Control-Allow-Origin: *`:

```bash
node scripts/build-pages.mjs _site
node scripts/serve-local.mjs   # http://localhost:8137/
```

(LAN-IP `http://` origins may still be blocked as mixed content by
the HTTPS widget iframe — localhost is the reliable local test, and
production Pages sends CORS headers itself.)

## My changes don't show up after deploying

CSS/JS URLs are cache-busted by `ASSET_VERSION` (the build versions
the whole JS module graph) — a hard refresh (Ctrl+Shift+R) covers any
remaining browser cache. If content is stale instead, check the deploy workflow:
the pages artifact is regenerated from generators on every run, so
stale panels usually mean the generator step failed (see
`PAT_TOKEN` below) and an older artifact is still being served.

## Role badges or announcements silently missing

Both depend on `PAT_TOKEN`. Without an org PAT, role resolution
degrades (badges absent) and announcement posting/dispatch silently
no-ops (`GITHUB_TOKEN` cannot write cross-repo discussions or trigger
workflows). Confirm the secret exists in repo Settings → Secrets →
Actions and that runs log no auth errors.

## A page isn't in the floating menu

Menu entries come from `_data/nav.yml` plus any page with
`nav_label` (and ideally `nav_order`) in front matter, deduped by URL
and sorted by `nav_order`. A page without `nav_label` will build and
be reachable by URL but won't appear in the menu. Anchors like
`/#community` belong in `_data/nav.yml` (they don't correspond to a
page of their own).

## There's no Refresh button (by design)

A manual "Refresh Live" button would bypass the client cache and
burn the unauthenticated GitHub API quota (60 requests/hour/IP shared
across every visitor behind the same NAT) for marginal freshness on a
static Pages site. Instead: page reloads (F5) re-run the cached
load-time refresh against the snapshot, and the scheduled CI
regeneration keeps data current server-side. There is deliberately
no refresh button in the header at any permission level. Developers
who truly need a forced refresh can call
`window.HELIX_PORTAL.refreshLive()` in devtools.

## Build errors and what they mean

| Error | Cause / fix |
| --- | --- |
| `missing YAML front matter` | `.md` file doesn't start with `---` fences |
| `layout "<name>" not found` | Front matter `layout:` names a missing `_layouts/<name>.html` |
| `unknown block type "<t>"` | Typo or unsupported `blocks:` type (see Writing Pages) |
| `duplicate output <path>` | Two pages/items claim the same permalink |
| `unresolved layout tokens` | A `{{TOKEN}}` reached the skeleton unfixed — check includes |
| `expected exactly 1 "<header\|main\|footer>"` | Token substitution duplicated structure (often token syntax inside a comment) |
| `cache-bust version … != ASSET_VERSION` | `theme.js` `?v=` strings drifted from `scripts/build-pages.mjs` — sync them |

## Icons or previews 404 in the catalog

Repo icons/previews are resolved from `assets/img/repos/` via
`repoMeta` in `assets/js/config.js`. A renamed upstream repo keeps
its old `repoMeta` key/icon until you update the entry — add the new
icon files and rename the key (discovery itself is automatic; only
curation is manual).

## The menu doesn't open when JavaScript is off

By design the toggle needs JS; with JS disabled a `<noscript>` style
shows the menu as a static block instead. If the menu is missing with
JS **on**, check the console for a failed module load (a 404 on
`assets/js/features/*.js` usually means a partial `assets/` copy —
rebuild so the self-contained build copies the full tree).
