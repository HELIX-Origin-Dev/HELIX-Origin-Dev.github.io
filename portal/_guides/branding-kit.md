---
title: The Branding Kit Generator
description: Generate complete per-project branding kits — logos, banners, social cards, DMG art, and platform icon bundles in dark+light variants — from one spec per project.
category: Using the Theme
weight: 13
icon: /assets/img/logo.svg
tags: [branding, icons, images, assets]
---

## What it is

Every HELIX Origin project gets its visual identity from one generator:
the **branding kit** in `portal/scripts/branding/` (this repo). Give it a
project's brand spec and it writes the complete kit into that repo's
`.github/branding/`:

- **Logos** — SVG + master PNGs + PNG set + ICO, in **dark and light**
  variants (the hub and project portals switch between them with the
  site theme).
- **Banners & social cards** — README header, X/Twitter, LinkedIn,
  Discord, YouTube, GitHub preview (1280×640), OpenGraph, avatars.
  Brand-only by design: no screenshots or version numbers that go stale.
- **DMG backgrounds** (Electron apps only, `"dmg": true`) — 540×380
  macOS Finder-window art the packager copies into installer assets.
- **Platform icon bundles** (packaged apps only, `"iconBundles": true`) —
  Windows `.ico`, macOS `.icns`, Linux PNG set + hicolor, iOS
  AppIconset, Android launchers/adaptive layers, web favicons/PWA.

Script/CLI projects (PowerShell TUIs, the standards plugin, test
tooling) set neither opt-in: they ship no installers, so they get
logos, banners, socials, and avatars — no OS icon bundles, no DMG art.

## Quick start

Requires Node 20+. Rendering engines, in order: installed ImageMagick
(`magick` on PATH) → `@imagemagick/magick-wasm` (portable fallback,
`npm install` inside `portal/scripts/branding/`) → System.Drawing on
Windows. Select explicitly with `--engine magick|wasm|gdi`.

```bash
cd portal/scripts/branding
npm install   # only needed for the magick-wasm fallback engine

node generate.mjs <repoName|repoDir> --spec specs/<repo>.json
node verify.mjs <repoName|repoDir> --spec specs/<repo>.json
```

Generation stages into `out/<repo>/` inside the toolkit and copies
into the repo only on full success (`--no-copy` stages only;
`verify.mjs --staged` checks staging). A missing or mismatched spec
fails fast — kits can never land in the wrong repo (each spec's
`brandingDir` guard enforces this).

## Specs

One JSON spec per project in `specs/<repo>.json` (start from
`specs/example.json.example`). Each spec selects a named profile
(currently `helix-origin` — the detailed org style — or `minimal`),
declares palette/logo glyph operations per variant, banner title,
tagline, feature list, and the two opt-ins:

- `"dmg": true` — emit DMG backgrounds (Electron apps).
- `"iconBundles": true` — emit platform icon bundles (packaged apps).

Specs in this hub copy use `brandingDir` paths relative to
`portal/scripts/branding/` in the org workspace layout
(`../../../../../repos/<repo>/.github/branding`). Outside the org
workspace, pass an explicit repo directory and your own `--spec`.

## How the hub uses the kit

The hub's project cards ([Project Documentation](/docs/obsidian/project-docs/)
and the catalog in `_config.yml`) point at kit outputs via each repo's
`.github/hub.json`: the hub build downloads the named source images
(typically `logo/png/*-256x256-{dark,light}.png` and
`social/github-social-preview-1280x640-{dark,light}.png`), converts
them to card WebPs, and serves them in both color schemes. Regenerate
a project's kit and its hub card art updates on the next hub deploy —
no hub-side asset edits needed.

Repos only ever receive **generated outputs** (committed under
`.github/branding/`); generation always runs from this toolkit, never
from scripts inside a project repo.

## Keeping the copies in sync

This hub copy (`portal/scripts/branding/`) is the shipped, versioned
kit. The org workspace additionally keeps a working copy at
`scripts/branding/` (org root, local-only). Edit the hub copy, then
mirror back to the org copy (or vice versa) — the spec `brandingDir`
depth differs by location, as noted above; everything else is
identical, including the resolution fallback that lets bare repo
names resolve in either layout.
