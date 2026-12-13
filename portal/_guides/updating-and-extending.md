---
title: Updating & Extending the Theme
description: Taking theme updates without losing your content, and extending the engine — custom blocks, JS feature modules, CSS modules, and asset generation.
category: Developing
weight: 10
icon: /assets/img/logo.svg
tags: [update, extend, develop, blocks]
---

## Updating the theme

Your content (`_pages/`, collections, `_config.yml`,
`assets/js/config.js`, `_data/nav.yml`, `assets/img/`, `CNAME`) is
never touched by an update. Engine files are replaced wholesale:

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
new config fields.

## Extending: custom blocks

Blocks are rendered by `blockHTML()` in `scripts/build-pages.mjs`.
To add one:

1. Add a `case 'myblock':` branch returning static HTML (use
   `escapeHtml()`, `mdInline()`, `resolveUrl()` helpers; the page
   `root` prefix is in scope for rebasing `/…` URLs).
2. Add it to the unknown-block error message's supported list.
3. Document it in
   [Writing Pages](/guides/obsidian/writing-pages/) if you fork the theme.

Dynamic sections follow the standing contract: the builder emits an
empty mount element with a stable `id`, and `assets/js/` fills it at
runtime (see `render.js`). Keep IDs documented in your block comment.

## Extending: JS feature modules

JS-driven behavior lives in `assets/js/features/` (one module per
feature: `nav-menu`, `viewport`, `release-modal`, `repo-filters`,
`giscus`), wired from the thin bootstrap in `app.js`. To add a
feature: create `features/my-feature.js` exporting an `initMyFeature()`
that queries its elements defensively (pages vary — every init is
null-guarded), import and call it from `app.js`, and re-render through
`render.js` helpers (`el()` builds nodes via `textContent`; only feed
sanitized/trusted HTML to `innerHTML` sinks). Bump `ASSET_VERSION`
afterwards (see Building & Deploying).

## Extending: CSS

Styles follow the just-the-docs layout: `_sass/obsidian.scss` is
the entry bundle importing `color-schemes/_dark` + `_light` (design
tokens), `base` (reset/primitives), `layout` (container/sections),
`navigation` (header, floating menu, buttons, footer), `content`
(page components), and `responsive` (breakpoints at `980px` /
`640px` / `480px`), in that cascade order; `_sass/vendor/` holds the
giscus theme sheets (copied individually, loaded by URL). The builder
concatenates the bundle into `assets/css/obsidian.css` with
`custom/_sass/custom.scss` last. Prefer token changes over new
component rules; keep reduced-motion and rotation-hardening
(`min-width: 0` on grid/flex items) intact when adding layouts.

## Overriding theme files (custom/ + hooks)

Your `custom/` directory shadows theme files and survives every
theme update (the installer never writes there except scaffolding an
example hook into an empty site):

- `custom/_layouts/<name>.html` replaces `_layouts/<name>.html`
- `custom/_includes/header.html`, `footer.html`, `modal.html` replace
  the theme partials
- `custom/_sass/<module>.css` replaces that CSS module (a full
  replacement `tokens.css` is the supported way to re-skin);
  custom-only modules are also copied to `assets/css/`. As in
  just-the-docs, `custom/_sass/custom.scss` is the additive layer:
  it is appended last into the `obsidian.css` bundle so your
  rules win at equal specificity without replacing any theme module
- Hook includes — `_includes/head_custom.html` (end of `<head>`),
  `header_custom.html` (inside `<header>`), `footer_custom.html`
  (after the footer), `body_custom.html` (end of `<body>`) — are
  spliced in only when present, custom version first. Hooks may use
  `{{ROOT}}` and `{{ASSET_VERSION}}`.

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
preview images, run `node scripts/assets/convert-webp.mjs --replace`
(needs a local `npm install --no-save --cache ./.npm-cache sharp` from `portal/` — the cache folder is gitignored) to convert
`*-preview.png` to ~80%-smaller WebP at the same dimensions, and
update `catalog.repos.*.preview_image` paths to match. Note the
deployed `assets/img/og-card.png` is a manual copy of the generated
branding social card — refresh it from `.github/branding/social/`
when regenerating.
