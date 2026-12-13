---
title: HELIX Origin — Guides
description: Documentation entry points for this site and the Obsidian theme it ships with — user and developer guides.
permalink: /guides/
layout: default
modal: false
nav_label: Guides
nav_order: 5

hero:
  eyebrow: HELIX Origin • Documentation
  title: Guides
  lead: Complete user and developer documentation — pick a guide below. Each card is the entry point to a structured docs set with its own navigation.
  actions:
    - label: ← Back to Portal
      url: /
      style: primary

blocks:
  - type: cards
    id: guide-books
    title: Documentation
    subtitle: User guides and developer references, organized as proper documentation sets.
    items:
      - title: Obsidian Theme Guide
        description: Install, configure, write for, theme, deploy, update, and extend the Obsidian portal theme that powers this very site — for users adopting it in their own sites and developers extending it.
        icon: /assets/img/logo.svg
        badge: Theme Docs
        category: Documentation
        tags: [install, configure, markdown, blocks, collections, deploy]
        actions:
          - label: Read the docs
            url: /guides/obsidian/
            style: primary
      - title: Project Documentation
        description: Documentation sites for HELIX Origin projects — mdBook and other GitHub Pages docs hosted by each project, catalogued here in the portal theme and grouped by format.
        icon: /assets/img/logo.svg
        badge: External Docs
        category: Documentation
        tags: [mdbook, mkdocs, jekyll, hugo, docs-sites]
        actions:
          - label: Browse project docs
            url: /guides/project-docs/
            style: primary
---
