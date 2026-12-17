---
title: Configuring Your Site
description: Every key in _config.yml and _data/nav.yml — identity, domain, header/footer, features, collections, and navigation merging, explained.
category: Using the Theme
weight: 3
icon: /assets/img/logo.svg
tags: [config, navigation, domain]
---

## `_config.yml` reference

The build reads this file for page titles/descriptions, the header,
canonical URLs, feature gates, and collection declarations. The
runtime-relevant values are extracted **at build time** into a
generated module (`assets/js/site-config.generated.js`) that the
browser imports — there is no runtime fetch or YAML parsing in
the browser, and **no defaults**: `PORTAL_CONFIG` starts empty and
is hydrated solely from `_config.yml`. The Node generator scripts
read `_config.yml` directly through the same merge
([Site Data & Integrations](/docs/obsidian/site-data-and-integrations/)).
Editing `_config.yml` therefore requires a rebuild to take effect
(true in CI anyway). `_config.yml` is the single configuration
source for the site.

### Identity & layout

| Key | Purpose |
| --- | --- |
| `title` | Fallback page `<title>` when front matter has none; also the header brand-label fallback |
| `description` | Fallback meta/OG description |
| `logo` | **Reserved — currently unused.** Layouts reference `/assets/img/logo.svg` and `/assets/img/favicon.ico` directly; replace those files (or shadow a layout) to rebrand |
| `color_scheme` | **Documentation value only.** The shipped default mode resolves to dark (saved visitor preference → `auto` OS-following; see [Appearance & Design Tokens](/docs/obsidian/appearance-and-tokens/)). Changing this key changes nothing |
| `aux_links` | Map of header aux links. Only the `GitHub Org` entry is read (fallback for the header GitHub-org link when `header.github_org_url` is unset); other keys are inert |
| `org.login` / `org.display_name` | Organization identity (footer org login, catalog API queries, label fallbacks) |
| `heading_anchors` | **Reserved — currently unused.** Prose headings render without builder-added anchor links |

### Domain & portal endpoints (`portal:`)

| Key | Purpose |
| --- | --- |
| `portal.domain` | Canonical domain for `og:url`/canonical links and the footer domain link |
| `portal.hub_url` | Hub origin for Status/News header links on satellite sites (per-project docs sites point these at the hub; when its hostname equals `portal.domain` — or it is unset — links stay root-relative) |
| `portal.health_worker_url` | Domain-health endpoint (`/health`) polled by the status page JS |
| `portal.health_dashboard_url` | Linked full-status dashboard |
| `portal.wildcard_docs_base` | Base domain for per-repo docs URLs (`https://<repo>.<base>/`) |

### Feature toggles (`features:`)

All default `true`. `false` removes blocks at build time, skips the
related generator/fetch work, and (for `discussions`) disables the
announcer too. `mermaid` is tri-state (below).

| Key | Effect when `false` |
| --- | --- |
| `features.discussions` | No discussions section/giscus box; guestbook generator no-ops; announcer off |
| `features.announcements` | Announcer off (news panel data still renders if present) |
| `features.repo_catalog` | No spotlight/repo-grid/releases sections, no KPI strips |
| `features.domain_health` | No Domain & Edge Health table; health fetch skipped |
| `features.mermaid` | Explicit `true`/`false` ships/excludes the 2.7MB Mermaid vendor runtime. When **unset**, the build auto-detects <code>```mermaid</code> fences and ships it only if a page uses diagrams. `false` with diagrams present warns at build time (diagrams render as code) |

A docs-only satellite site typically sets `discussions`,
`announcements`, `repo_catalog`, and `domain_health` to `false` and
leaves `mermaid` unset or `true`.

### Discussions, announcements & misc runtime config

| Key | Purpose |
| --- | --- |
| `discussions.repo` | Host repo `owner/repo` — the **only** place it's configured; runtime, generators, announcer, and the header Discussions link all derive from it |
| `discussions.repo_id` / `category_id` | GitHub node IDs for the giscus/discussions host (from giscus setup) |
| `discussions.category` | Default discussion category name |
| `discussions.mapping` | Giscus thread mapping (`specific` ships; giscus also supports `pathname`, `url`, `title`, `og:title`, `category`) |
| `discussions.term` | Giscus lookup term for `specific` mapping (default `Instructions`) |
| `discussions.threads[]` | Thread lists `{key, category, listAll, limit}` driving the discussions panel |
| `discussions.topics[]` | Topic rows `{name, keywords[]}` used to route/classify threads |
| _(derived live)_ | Seeded/mandatory threads (Announcements purpose threads + per-category “Welcome to …” intros) identified from discussion data — no seeded list in site config (optional legacy `discussions.seeded_threads[]` fallback still honored) |
| `discussions.comment_badges.enabled` | Server-resolved author role pills on comments (needs `PAT_TOKEN` for fidelity) |
| `announcements.category` / `announcements.limit` | Announcer target category + fetched-thread cap (on/off is `features.announcements`) |
| `site.cache_ttl_ms` | Browser cache lifetime for live GitHub data (default 300000 = 5 min) |
| `catalog.excluded_repos` | Repos hidden from the catalog/CI matrix (e.g. `.github`) |
| `catalog.excluded_health_hosts` | Hosts hidden from the Domain Health table |
| `catalog.repos.<name>` | Per-repo curation (see [Site Data & Integrations](/docs/obsidian/site-data-and-integrations/)) |
| `docs_sites[]` | External docs sites catalogued on `/docs/` (`repo`, `format`, `framework`, `mirror`, optional `title`/`url`/`description`/`icon`/`source_branch`) — see [Project Documentation](/docs/obsidian/project-docs/) |

### Header & footer

| Key | Purpose |
| --- | --- |
| `header.brand_label` | Top-bar brand text (default: site `title`, then `org.display_name`) |
| `header.brand_href` | Brand link target (default: site root) |
| `header.status_url` / `header.news_url` | Status/News destinations (default: derived from `portal.hub_url`, else root-relative `/status/` · `/news/`) |
| `header.github_org_url` / `header.github_org_label` | Header GitHub-org link (defaults: `aux_links['GitHub Org']`, then `https://github.com/HELIX-Origin-Dev`; label defaults to `GitHub Org`) |
| `header.discussions_url` | Header Discussions link (default: `https://github.com/<discussions.repo>/discussions`) |
| `footer.content` | **Reserved — currently unused.** The footer renders from `_includes/footer.html` tokens (`ORG_LOGIN`, `DOMAIN`, `HOME_HREF`, `ROOT`); shadow that include under `custom/_includes/` to change footer text/links |
| `search.enabled` | **Reserved — currently unused.** The `repo_grid` search/filter/sort toolbar always renders when the block is used; there is no separate site-search feature |

## Collections declaration

```yaml
collections:
  guides:
    label: Guide            # eyebrow fallback on detail pages
    index_label: Docs       # "← All Docs" back-link label (default: label)
    book_title: My Guide    # docs-sidebar title (default: label)
    layout: docs            # detail-page layout (default: default)
    book: guides            # default sidebar book for items (default: collection name)
    source: _guides         # folder, relative to portal/ (default: _<name>)
    output: true            # generate a detail page per item (default: false)
    permalink: /docs/obsidian/:slug/
    index: /docs/obsidian/  # detail-page back-link target; also the sidebar home
```

- `:slug` expands to the item's `slug:` front matter or filename;
  `:collection` expands to the collection name. Default permalink
  pattern is `/<name>/:slug/`.
- `draft: true` items are excluded from output, listings, and the
  sidebar. With `output: false`, items are listing-only (cards link
  to the item's `url:` front matter when set).
- Per-item front matter can override the collection defaults:
  `layout:`, `book:`, and a full `hero:` block replace the
  synthesized detail-page hero (eyebrow = item `category` or
  collection `label`, back-action from `index:`/`index_label:`).

## Navigation: two merged sources

The floating menu is built from two sources, merged and deduped by
URL (front matter wins), then sorted by `nav_order`:

1. **`_data/nav.yml`** — for anchor/standalone links that don't
   correspond to a page (e.g. `/#spotlight-section`, `/#community`).
   Items are `{title, url, nav_order}`.
2. **Page front matter** — any page with `nav_label` (plus
   `nav_order`, or `nav: true`) gets a menu entry pointing at its
   permalink, or at `nav_url` when set.

When neither source yields entries, a built-in default menu
(Flagships/Projects/Releases/Community anchors) is used. System
Status is deliberately not a menu item on the HELIX site — the
header status button links there permanently. Your site can do the
same or add it like any page.

## Domain (`CNAME`)

Create `portal/CNAME` containing only your domain (one line). The
build copies it into `_site/` automatically. For a `*.github.io`
site, simply omit the file. Wildcard subdomains such as
`<repo>.example.com` are a DNS/CDN concern outside the theme — if
your DNS already routes them, per-repo docs links built from
`portal.wildcard_docs_base` will work.
