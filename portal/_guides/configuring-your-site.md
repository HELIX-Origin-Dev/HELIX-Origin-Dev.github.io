---
title: Configuring Your Site
description: Every key in _config.yml and _data/nav.yml — identity, domain, aux links, collections, and navigation merging, explained.
category: Using the Theme
weight: 3
icon: /assets/img/logo.svg
tags: [config, navigation, domain]
---

## `_config.yml` reference

The build reads this file for page titles/descriptions, the header
aux link, the canonical domain, and collection declarations. The
runtime-relevant identity values (`org.login`, `portal.*`) are
extracted **at build time** into a generated module
(`assets/js/site-config.generated.js`) that the browser imports and
merges over the defaults in `assets/js/config.js` — there is no
runtime fetch or YAML parsing in the browser. Editing `_config.yml`
therefore requires a rebuild to take effect (true in CI anyway).

| Key | Purpose |
| --- | --- |
| `title` | Fallback page `<title>` when front matter has none |
| `description` | Fallback meta/OG description |
| `logo` | Site logo path (used by meta tooling) |
| `color_scheme` | Documentation value (`dark` ships as default theme) |
| `aux_links` | Header link(s), e.g. `GitHub Org: <url>` |
| `org.login` / `org.display_name` | Organization identity (footer, fallback labels) |
| `portal.domain` | Canonical domain for `og:url` / canonical links |
| `portal.hub_url` | Hub origin for Status/News header links on satellite sites (e.g. per-project docs sites point these at the hub; on the hub itself they stay relative) |
| `header.*` | Shared top-bar overrides, all optional: `brand_label`, `brand_href`, `status_url`, `news_url`, `github_org_url`, `github_org_label`, `discussions_url` (defaults derive from title/org/hub_url/aux_links/discussions) |
| `portal.health_worker_url` | Domain-health endpoint (`/health`) |
| `portal.health_dashboard_url` | Linked full-status dashboard |
| `portal.wildcard_docs_base` | Base domain for per-repo docs URLs |
| `footer.content` | Footer text base |
| `search.enabled` | Reserved (client-side search is built in) |
| `collections` | Collection declarations (see below) |
| `features.*` | Toggles: `discussions`, `announcements`, `repo_catalog`, `domain_health`, `mermaid` (all default true; `false` removes the blocks at build time and skips their generator/fetch work. `mermaid` controls whether the 2.7MB vendor runtime ships at all — when unset it is auto-detected from ` ```mermaid ` fences in built pages) |
| `discussions.*` | Host repo (`owner/repo`), giscus `repo_id`/`category`/`category_id`/`mapping`/`term`, optional `threads`/`topics`/`seeded_threads`/`comment_badges` overrides |
| `announcements.*` | Announcer category + limit (on/off is `features.announcements`) |
| `site.cache_ttl_ms` | Browser cache lifetime for live GitHub data |
| `catalog.*` | `excluded_repos`, `excluded_health_hosts`, and per-repo curation under `catalog.repos` (see Site Data guide) |
| `docs_sites[]` | External documentation sites (`repo`, `format`, optional `title`/`url`/`description`/`icon`) catalogued on `/guides/` with cards linking to mirrored hub pages (or out to each project's own site) (see Project Documentation guide) |

`_config.yml` is the single configuration source for the site —
run-time, build-time, and the Node generators all merge it over the
fallback defaults in `assets/js/config.js` (which you should rarely
edit; it now holds only generic defaults plus language colors).

## Collections declaration

```yaml
collections:
  guides:
    label: Guide            # eyebrow text on detail pages
    index_label: Guides     # "← All Guides" back-link label
    source: _guides         # folder (relative to portal/)
    output: true            # generate a detail page per item
    permalink: /guides/:slug/
    index: /guides/         # used for the detail-page back link
```

`:slug` is the item filename (or its `slug:` front matter);
`:collection` expands to the collection name. Items with
`draft: true` are excluded from listings and output.

## Navigation: two merged sources

The floating menu is built from two sources, merged and deduped by
URL (front matter wins), then sorted by `nav_order`:

1. **`_data/nav.yml`** — for anchor/standalone links that don't
   correspond to a page (e.g. `/#spotlight-section`, `/#community`).
2. **Page front matter** — any page with `nav_label` (and usually
   `nav_order`) gets a menu entry pointing at its permalink, or at
   `nav_url` when set.

System Status is deliberately not a menu item on the HELIX site — the
header status button links there permanently. Your site can do the
same or add it like any page.

## Domain (`CNAME`)

Create `portal/CNAME` containing only your domain (one line). The
build copies it into `_site/` automatically. For a `*.github.io`
site, simply omit the file. Wildcard subdomains such as
`<repo>.example.com` are a DNS/CDN concern outside the theme — if
your DNS already routes them, per-repo docs links built from
`portal.wildcard_docs_base` will work.
