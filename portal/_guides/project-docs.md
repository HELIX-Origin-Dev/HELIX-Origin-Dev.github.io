---
title: Project Documentation & External Docs Sites
description: Catalogue external GitHub Pages documentation sites (mdBook, MkDocs, Jekyll, Hugo, Docusaurus…) in the portal theme via docs_sites in _config.yml.
category: Using the Theme
weight: 12
icon: /assets/img/logo.svg
tags: [docs-sites, mdbook, mkdocs, jekyll, hugo, external]
---

## The problem this solves

HELIX Origin projects publish their own documentation sites on GitHub
Pages — mdBook, MkDocs, Jekyll, Hugo, and others, each with its own
native theme and navigation. The hub catalogue at
[/guides/project-docs/](/guides/project-docs/) brings them together
in **this** site's theme: one themed listing, grouped by format, with
a card per docs site linking out to it.

The model: **docs files are not imported into the hub site.** Each
project stores all its documentation files in its own repo (its docs
folder/site) and publishes/hosts them itself; the hub simply
provides the guides cards linking out to them. The hub's own theme
documentation (the Obsidian book) is kept inside the hub site.
Configuration (generator, theme, hosting, domain) is done per
project site in its own repo; the hub config only declares the
catalog entry that links to it.

> [!NOTE]
> By default this is a linking-only integration: the catalog page is
> rendered in the portal theme, and each card links out to the
> project's own site (which keeps its native theme and hosting).
> The hub does not import, mirror, or re-skin external pages.

## Declaring a docs site

Add an entry to `docs_sites:` in `_config.yml` (the same file already
carries this org's seven project docs sites):

```yaml
docs_sites:
  - repo: lz-launcher        # catalog key: icon/description/docs_url fallbacks
    format: mdbook           # mdbook | mkdocs | jekyll | hugo | docusaurus | quarto | website
  - repo: my-other-project
    format: mkdocs
    title: My Other Project Docs      # optional overrides
    description: Short pitch shown on the card.
    url: https://docs.example.com/    # defaults to catalog docs_url,
                                      # else https://<repo>.<wildcard_docs_base>/
    icon: /assets/img/repos/my-other-project.webp
```

| Field | Required | Meaning |
| --- | --- | --- |
| `repo` | one of repo/url | Catalog key (for icon/description fallback + GitHub link) |
| `format` | no (default `website`) | Badge + grouping label; declared, not detected (generator detection from a homepage is unreliable) |
| `title` | no | Defaults to the catalog `display_name`, else the repo name |
| `url` | no | Defaults to catalog `docs_url`, else `https://<repo>.<wildcard_docs_base>/` |
| `description` | no | Defaults to catalog `fallback_description` |
| `icon` | no | Defaults to catalog `icon` |

Entries are grouped by format (mdBook first, then MkDocs, Jekyll,
Hugo, Docusaurus, Quarto, Website, Markdown, then anything else) in
declaration order within each group. Cards link out in a new tab and
include a secondary GitHub repo link when `repo` is set.

## Rendering a catalog anywhere

Any page can render the catalog with a `docs_catalog` block (optional
`title`/`subtitle` section head):

```yaml
blocks:
  - type: docs_catalog
    id: project-docs
    title: Documentation Sites
```

## Adding a new format

No builder change is needed for a new label: use it as the `format`
value and it groups after the known formats with its name capitalized
as written. (The known set only controls badge wording and group
ordering.)
