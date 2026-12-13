---
title: HELIX Origin — Docs
description: Documentation entry points for this site and the projects it catalogues — the Obsidian theme guide and per-project documentation, mirrored here and on each project's own domain.
permalink: /docs/
layout: default
modal: false
nav_label: Docs
nav_order: 5

hero:
  eyebrow: HELIX Origin • Documentation
  title: Docs
  lead: Complete user and developer documentation — pick a guide below. The theme guide is a structured docs set with its own navigation; each project card leads to that project's docs, mirrored here in the portal theme with the original site one click away.
  actions:
    - label: ← Back to Portal
      url: /
      style: primary

blocks:
  - type: cards
    id: theme-guide
    title: Theme Documentation
    subtitle: User guides and developer references for this site's reusable theme, organized as a proper documentation set.
    items:
      - title: Obsidian Theme Guide
        description: Install, configure, write for, theme, deploy, update, and extend the Obsidian portal theme that powers this very site — for users adopting it in their own sites and developers extending it.
        icon: /assets/img/logo.svg
        badge: Theme Docs
        wide: true
        category: Documentation
        tags: [install, configure, markdown, blocks, collections, deploy]
        actions:
          - label: Read the docs
            url: /docs/obsidian/
            style: primary

  - type: docs_catalog
    id: project-docs
    title: Project Documentation
    subtitle: Each project's docs live in its own repo and are mirrored here as themed hub pages at build time (refreshed on every deploy, plus a weekly scheduled rebuild) — originals stay canonical on project domains, linked from every card.
---
