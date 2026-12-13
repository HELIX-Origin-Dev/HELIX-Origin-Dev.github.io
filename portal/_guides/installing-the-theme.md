---
title: Installing the Theme in Your Own Site
description: Install the Obsidian theme into a new or existing GitHub Pages repo with the bundled installer — engine files, starter content, and safe updates.
category: Using the Theme
weight: 2
icon: /assets/img/logo.svg
tags: [install, setup, theme]
---

## What you need

- A **GitHub repository** for your site (GitHub Pages with GitHub Actions
  as the build type works out of the box).
- **Node.js 18+** on your machine, only for local builds — CI installs
  its own Node.
- This repo cloned somewhere local (the installer reads the theme from
  your clone; you do not commit the clone into your site).

## Run the installer

```bash
node HELIX-Origin-Dev.github.io/portal/scripts/install-theme.mjs /path/to/my-site/portal
```

The installer reads `portal/theme.json` and copies two kinds of paths:

- **Theme/engine paths** (`scripts/`, `_layouts/`, `_includes/`,
  `_sass/`, the engine modules in `assets/js/`, `theme.json`,
  `THEME.md`) — always written. Re-running the installer is how you
  take theme updates.
- **Scaffold content** (`_config.yml`, `_pages/index.md`,
  `_pages/docs.md` entry-layout example, `_data/nav.yml`,
  `assets/js/config.js`, example `custom/` hook + stylesheet,
  logo/favicon) — copied **only where your site has none yet**. Your
  existing content is never overwritten unless you pass `--force`.

Flags: `--dry-run` prints the copy plan without changing anything;
`--force` also overwrites scaffold files; `--help`/`-h` prints
usage. The target directory argument defaults to `./portal` (from
the current working directory), and the installer refuses to
install into the theme clone itself.

## After installing

1. Edit `portal/_config.yml` — title, domain, org (search for
   `YOUR-ORG` and `example.com`).
2. Configure everything else in `_config.yml` — org/portal identity,
   `features:` toggles, discussions/giscus IDs, catalog curation
   (see [Configuring Your Site](/docs/obsidian/configuring-your-site/)
   and [Site Data & Integrations](/docs/obsidian/site-data-and-integrations/)).
   `assets/js/config.js` holds only fallback defaults; edit it only
   to change the shipped defaults themselves.
3. Replace `portal/_pages/` and `portal/assets/img/` with your content
   and branding.
4. Add `portal/CNAME` with your domain, or skip it for `*.github.io`.
5. Add a Pages workflow (see
   [Building & Deploying](/docs/obsidian/building-and-deploying/)) with
   `working-directory: portal`.

## Alternative: track the theme with git subtree

If you prefer engine updates as mergeable commits instead of file
copies:

```bash
git subtree add --prefix=portal https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io main --squash
git subtree pull --prefix=portal https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io main --squash
```

The installer is the recommended path for most sites: it scaffolds
starter content and guarantees content files are never clobbered.

## Why not a Jekyll `remote_theme:`?

GitHub's `remote_theme:` feature only works with Jekyll builds. This
theme assembles with a Node build instead (needed for the data
generators, token assembly, and typed blocks). The directory layout
deliberately mirrors Jekyll conventions (`_pages`, collections,
`_layouts`, `_includes`, `_sass`, YAML front matter), so the content
model stays familiar — but installation is the installer/subtree
above, not a `remote_theme:` line.
