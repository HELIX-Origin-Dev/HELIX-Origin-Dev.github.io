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
native theme and navigation. The hub catalogue on the
[/docs/](/docs/) page brings them together in **this** site's
theme: one themed listing, grouped by format, with a card per
project docs site.

The model: **each project stores its documentation files in its own
repo and publishes/hosts them itself** on its own domain —
configuration (framework, theme, hosting) is done per project site.
HELIX's project sites all run this same Obsidian engine, so the hub
build can also **import their content and render it as real hub
pages** (`mirror: true`, below): readers arriving via the hub stay
on the hub domain inside the portal theme, while the originals
remain canonical on the project domains. The hub's own theme
documentation (the Obsidian book) is kept inside the hub site as
before.

> [!NOTE]
> Without `mirror: true` an entry is linking-only: the card links
> out to the project's own site. With it, the card links internally
> to the imported hub pages and keeps an “Original site” action.

## Declaring a docs site

Add an entry to `docs_sites:` in `_config.yml` (the same file already
carries this org's seven project docs sites):

```yaml
docs_sites:
  - repo: lz-launcher        # catalog key: icon/description/docs_url fallbacks
    format: obsidian         # obsidian | mdbook | mkdocs | jekyll | hugo | docusaurus | quarto | website
    mirror: true             # import portal/_docs content as themed hub pages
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
| `repo` | one of repo/url | Catalog key (for icon/description fallback + GitHub link). Accepts `name` (org from `org.login`) or `owner/name` |
| `format` | no (default `website`) | Grouping label; declared, not detected (generator detection from a homepage is unreliable) |
| `framework` | no | Primary framework shown as the card pill (e.g. `Electron · React`, `PowerShell`); no pill when unset |
| `title` | no | Defaults to the catalog `display_name`, else the repo name |
| `url` | no | Defaults to catalog `docs_url`, else `https://<repo>.<wildcard_docs_base>/` |
| `description` | no | Defaults to catalog `fallback_description` |
| `icon` | no | Defaults to catalog `icon` |
| `mirror` | no | `true` imports the repo's `portal/_docs/**` (+ landing) from GitHub at build time into `/docs/<repo>/…` (requires an Obsidian site in that repo); card links internally, originals stay canonical. Any failure degrades to an external link |
| `source_branch` | no | Branch to import from when `mirror: true` (default: the repo's default branch) |

Entries are grouped by format (Obsidian first — HELIX's own project
sites now run this theme — then mdBook, MkDocs, Jekyll, Hugo,
Docusaurus, Quarto, Website, Markdown, then anything else) in
declaration order within each group. Cards link out in a new tab and
include a secondary GitHub repo link when `repo` is set — mirrored
entries instead link internally first, then offer the original site.

## Mirroring same-engine sites into the hub (`mirror: true`)

When a project site runs this same theme/engine, its docs content
is portable Markdown with front matter — so mirroring is a clean
import, not scraping: at build time
(`scripts/lib/import-project-docs.mjs`) the hub fetches the repo's
`portal/_docs/**/*.md` and `portal/_pages/index.md` (the landing
page) via the GitHub API from `source_branch` or the repo's default
branch (authenticated with `GITHUB_TOKEN`/`GH_TOKEN`/`PAT_TOKEN` in
that precedence — the workflow token in CI), preserves each
item's title/description/slug/category/weight, rewrites internal
`.md` links to hub permalinks and assets to raw GitHub URLs, and
registers the pages under `/docs/<repo>/…` in the
docs layout with a per-project sidebar (grouped by the source
categories, e.g. User/Developer). Each imported page keeps a
“View original site” action to its canonical project-domain URL.

Mirroring is best-effort by design: rate limits, network failures,
or a repo without a `portal/_docs/` folder degrade that entry to a
plain external card — the build never fails because of import.
Rebuilds re-import, so hub copies track the source sites.

## Keeping hub copies current

Mirrored hub pages are **build artifacts**: every hub build
re-imports the current `portal/_docs/**` from GitHub `main`, so
hub copies track the source sites automatically. Rebuilds happen
on every hub deploy — pushes and the ~30-minute status-snapshot
cycle included — and a dedicated **weekly scheduled rebuild**
(`.github/workflows/weekly-docs-refresh.yml`, Sundays 04:17 UTC,
also manually dispatchable) guarantees a full refresh at least
weekly even if the hub repo goes quiet.

Because a hub copy can still lag the source between rebuilds,
every entry point keeps a direct route to the canonical original:
catalog cards carry an **Original site** button (to the project's
own domain) alongside the internal **Read docs** button, and every
mirrored page's hero has **View original site**. When in doubt,
follow those — the project domain always serves the latest docs.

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
