---
title: Updating & Extending the Theme
description: Taking theme updates without losing your content, and extending the engine — custom blocks, JS feature modules, CSS modules, overrides/hooks, and asset generation.
category: Developing
weight: 10
icon: /assets/img/logo.svg
tags: [update, extend, develop, blocks]
---

## Updating the theme

Your content (`_pages/`, collections, `_config.yml`,
`assets/js/config.js` defaults if you edited them, `_data/nav.yml`,
`assets/img/`, `CNAME`, `custom/`) is never touched by an update.
Engine files are replaced wholesale:

```bash
# installer path (recommended)
node /path/to/HELIX-Origin-Dev.github.io/portal/scripts/install-theme.mjs ./portal

# or, if you adopted via subtree
git subtree pull --prefix=portal <theme-repo-url> main --squash
```

`portal/theme.json` holds the theme `version` — compare it before and
after updating to see what you jumped. Breaking engine changes are
called out in `portal/CHANGELOG.md` under `[Unreleased]`/release
headings; content files you scaffolded (e.g. an older
`assets/js/config.js`) are **not** migrated automatically — diff them
against the new scaffold in `theme-scaffold/` when a version requires
new config fields. After updating, rebuild and bump `ASSET_VERSION`
if you touched CSS/JS (see Building & Deploying).

## Extending: custom blocks

Blocks are rendered by `blockHTML()` in `scripts/build-pages.mjs`.
To add one:

1. Add a `case 'myblock':` branch returning static HTML (use
   `escapeHtml()`, `mdInline()`, `resolveUrl()` helpers; the page
   `root` prefix is in scope for rebasing `/…` URLs).
2. For feature gates, follow the existing pattern at the top of
   `blockHTML()`: return `''` early when the matching
   `features.*` toggle is `false`.
3. Add it to the unknown-block error message's supported list.
4. Document it in
   [Writing Pages](/docs/obsidian/writing-pages/) if you fork the theme.

Dynamic sections follow the standing contract: the builder emits an
empty mount element with a stable `id`, and `assets/js/` fills it at
runtime (see `render.js`). Keep IDs documented in your block comment.

## Extending: JS feature modules

JS-driven behavior lives in `assets/js/features/` (one module per
feature, wired from the thin bootstrap in `app.js`):

| Module | Owns |
| --- | --- |
| `nav-menu.js` | Floating navigation menu toggle/popover (Escape layering sits above the modal) |
| `docs-nav.js` | Docs-layout sidebar toggle + backdrop (no-op off docs pages) |
| `viewport.js` | Rotation/resize recovery: closes the floating menu and forces reflow after mobile viewport changes settle (height-only URL-bar resizes ignored) |
| `repo-filters.js` | `repo_grid` toolbar: search query, category select, sort select, `/` keyboard shortcut (`createRepoFilters`) |
| `release-modal.js` | Release-notes modal close/backdrop/Escape/Focus-trap wiring |
| `giscus.js` | Points the comment box at the selected discussion thread and (re)mounts it; exposes the discussions snapshot to other features |
| `mermaid.js` | Lazy-loads the Mermaid runtime only on pages with diagrams, renders them, and re-renders on theme toggle |
| `notifications.js` | Header News link unread badge (seen announcement IDs in `localStorage`, `helix_notifications_seen_v1`) |

To add a feature: create `features/my-feature.js` exporting an
`initMyFeature()` that queries its elements defensively (pages vary —
every init is null-guarded), import and call it from `app.js`, and
re-render through `render.js` helpers (`el()` builds nodes via
`textContent`; only feed sanitized/trusted HTML to `innerHTML`
sinks). Bump `ASSET_VERSION` afterwards (see
[Building & Deploying](/docs/obsidian/building-and-deploying/)).

## Extending: CSS

Styles follow the just-the-docs layout: `_sass/obsidian.scss` is the
entry bundle importing, in cascade order, `color-schemes/dark` +
`color-schemes/light` (the design tokens, `_sass/color-schemes/_dark.scss`
/ `_light.scss`), `base` (reset/primitives), `layout`
(container/sections, including the wider `entry` container),
`navigation` (header, floating menu, buttons, footer), `content`
(page components), and `responsive` (breakpoints at `980px` /
`640px` / `480px`). `_sass/vendor/` holds the vendored giscus theme
bases (consumed by the builder to *generate* the per-scheme giscus
CSS from the tokens + `_sass/giscus/overrides.template.css`); any
other vendor sheet is copied to `assets/css/` individually. The
builder concatenates the bundle into `assets/css/obsidian.css`
with `custom/_sass/custom.scss` last. Prefer token changes
(full token reference in
[Appearance & Design Tokens](/docs/obsidian/appearance-and-tokens/))
over new component rules; keep reduced-motion and
rotation-hardening (`min-width: 0` on grid/flex items) intact when
adding layouts.

## Overriding theme files (custom/ + hooks)

Your `custom/` directory shadows theme files and survives every
theme update (the installer never writes there except scaffolding
example hooks into an empty site):

- `custom/_layouts/<name>.html` replaces `_layouts/<name>.html`
  (or provides a brand-new layout name) — the way to change CSP,
  fonts, og:image, or page chrome
- `custom/_includes/header.html`, `footer.html`, `modal.html`
  replace the theme partials
- `custom/_sass/color-schemes/_dark.scss` (or `_light.scss`)
  replaces that whole token file; `custom/_sass/<module>.scss`
  replaces any other bundle module (the builder resolves each
  `obsidian.scss` `@import` through `custom/_sass/` first, then
  `_sass/`); custom-only modules are also copied to `assets/css/`
  (link them from `head_custom.html`). As in just-the-docs,
  `custom/_sass/custom.scss` is the additive layer: it is appended
  last into the `obsidian.css` bundle so your rules win at equal
  specificity without replacing any theme module (a comment-only
  custom layer is treated as absent)
- Hook includes — `_includes/head_custom.html` (end of `<head>`),
  `header_custom.html` (inside `<header>`), `footer_custom.html`
  (after the footer), `body_custom.html` (end of `<body>`) — are
  spliced in only when they contain real markup (absent, empty, or
  comment-only = treated as not there; custom version wins).
  Hooks may use the `{{ROOT}}` and `{{ASSET_VERSION}}` tokens. Note
  hooks cannot relax the layout's CSP meta or change hardcoded
  head values (og:image, fonts) — shadow the layout for those.

Prefer hooks and tokens for customization; shadow-override layouts
or includes only for structural changes.

## Brand asset generation

`scripts/assets/generate-*.mjs` are manual, Windows/PowerShell tools
(System.Drawing) for regenerating banners, social cards, and icon
sets from the master logo in the repo-root `.github/branding/` kit.
They are not run in CI. On Windows:

```powershell
node portal/scripts/assets/generate-social-preview.mjs
node portal/scripts/assets/generate-banners.mjs
node portal/scripts/assets/generate-icons.mjs
```

Regenerate after (re)branding, then commit the outputs. For repo
preview images, run `node scripts/assets/convert-webp.mjs`
(add `--replace` to also delete the PNG sources) — it needs a local
`npm install --no-save --cache ./.npm-cache sharp` from `portal/`
(the cache folder is gitignored) to convert `*-preview.png` to
~80%-smaller WebP at the same dimensions — and update
`catalog.repos.*.preview_image` paths to match. Note the deployed
`assets/img/og-card.png` is a manual copy of the generated branding
social card — refresh it from `.github/branding/social/` when
regenerating.
