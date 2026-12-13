---
title: HELIX Origin — Project Documentation
description: Documentation sites for HELIX Origin projects (mdBook, MkDocs, Jekyll, Hugo and more), catalogued in the portal theme.
permalink: /guides/project-docs/
layout: default
modal: false

hero:
  eyebrow: HELIX Origin • Documentation
  title: Project Documentation
  lead: Each project's own docs site — built with mdBook, MkDocs, Jekyll, Hugo, or another GitHub Pages generator — catalogued here in the portal theme, grouped by format.
  actions:
    - label: ← All Guides
      url: /guides/
    - label: Obsidian Theme Guide
      url: /guides/obsidian/

blocks:
  - type: docs_catalog
    id: project-docs
    title: Documentation Sites
    subtitle: Each project's docs live in its own repo and site — the cards below link out to them, grouped by format. (This hub's own theme documentation lives internally under the Obsidian Theme Guide.)

---

## Adding a project here

Declare the site in `_config.yml` under `docs_sites:` (repo, format,
optional title/url/description/icon overrides) — it appears above
automatically, grouped by format, linking out to the project's own
docs site. See
[Project Documentation & External Docs Sites](/guides/obsidian/project-docs/)
for the schema and how detection/fallbacks work.
