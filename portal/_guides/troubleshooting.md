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
| `layout "<name>" not found` | Front matter `layout:` names a missing `custom/_layouts/<name>.html` / `_layouts/<name>.html` |
| `layout <name>.html has no {{CONTENT}} placeholder` | Custom layout lacks the content splice point |
| `unknown block type "<t>"` | Typo or unsupported `blocks:` type (see Writing Pages) |
| `unknown collection "<name>"` | A `collection` block or `book:` names a collection not declared under `collections:` in `_config.yml` |
| `duplicate output <path>` | Two pages/items claim the same permalink |
| `unresolved layout tokens` | A `{{TOKEN}}` reached the skeleton unfixed — check includes |
| `expected exactly 1 "<header\|main\|footer>"` | Token substitution duplicated structure (often token syntax inside a comment) |
| `cache-bust version … != ASSET_VERSION` | `theme.js` `?v=` strings drifted from `scripts/build-pages.mjs` — sync them |
| `@import … did not resolve` | A `_sass/obsidian.scss` import (or your shadow edit of it) names a module missing from both `custom/_sass/` and `_sass/` |
| `unresolved %%TOKEN%% … giscus` | A token referenced by `_sass/giscus/overrides.template.css` is missing/renamed in a color-scheme file |
| `refusing to use unsafe output dir` | Build output dir is the site root, a filesystem root, or a parent of the site root — pass a normal dir like `_site` |

## Mermaid diagrams render as plain code

Either the page has no diagrams (nothing to load — by design) or
`features.mermaid: false` excluded the runtime while diagrams exist;
the build warns about exactly that combination
(`features.mermaid=false but mermaid diagrams exist`). Set
`features.mermaid: true` (or unset it for auto-detection) and
rebuild. Diagrams also need JavaScript — without it the fenced
source stays visible as a code block (progressive enhancement).

## A draft page still appears (or a page vanished)

`draft: true` excludes `_pages/` pages and collection items from
output entirely (no page, menu, listing, or sidebar entry). If a
page disappeared unexpectedly, check its front matter for a stray
`draft: true`; if a draft still shows, you may be looking at a
stale `_site/` — rebuild (the build cleans the output dir).

## Custom fonts/analytics blocked, or wrong og:image

The shipped layouts carry a Content-Security-Policy meta tag and a
hardcoded `og:image` (`www.helix-origin.club` social card). Hook
includes (`head_custom.html`, …) are spliced *inside* that policy —
they cannot relax it. To change CSP, fonts, or social images,
shadow the layout under `custom/_layouts/` and edit its `<head>`
(see [Appearance & Design Tokens](/docs/obsidian/appearance-and-tokens/)).

## A config key seems to do nothing

Some keys are reserved/documentation-only today and are accepted
without effect: `color_scheme`, `logo`, `heading_anchors`,
`search.enabled`, `footer.content`, and `aux_links` keys other than
`GitHub Org`. Unknown keys are likewise ignored rather than errors.
The truth table is in
[Configuring Your Site](/docs/obsidian/configuring-your-site/).

## Icons or previews 404 in the catalog

Repo icons/previews are resolved from `assets/img/repos/` via
`catalog.repos` in `_config.yml`. A renamed upstream repo keeps
its old catalog key/icon until you update the entry — add the new
icon files and rename the key (discovery itself is automatic; only
curation is manual).

## The menu doesn't open when JavaScript is off

By design the toggle needs JS; with JS disabled a `<noscript>` style
shows the menu as a static block instead. If the menu is missing with
JS **on**, check the console for a failed module load (a 404 on
`assets/js/features/*.js` usually means a partial `assets/` copy —
rebuild so the self-contained build copies the full tree).
