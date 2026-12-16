<p align="center">
  <img src="../.github/branding/banners/github-profile-banner-1280x320.png" alt="HELIX Origin Banner" width="100%" />
</p>

# HELIX Origin — Organization Portal

<p>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/pages.yml?branch=main&amp;label=Portal%20Deploy&amp;style=plastic&amp;labelColor=090b12" alt="Portal Deploy" height="22" /></a>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/update-status.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/update-status.yml?branch=main&amp;label=Status%20Sync&amp;style=plastic&amp;labelColor=090b12" alt="Status Sync" height="22" /></a>
  <a href="https://www.helix-origin.club/"><img src="https://img.shields.io/badge/Portal-www.helix--origin.club-f43f5e?style=plastic&amp;labelColor=090b12" alt="Portal URL" height="22" /></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=plastic&amp;labelColor=090b12" alt="License: MIT" height="22" /></a>
</p>

Zero-build, modular static organization hub for **HELIX Origin** (`HELIX-Origin-Dev`), published via GitHub Actions Pages to **[www.helix-origin.club](https://www.helix-origin.club/)**. The site tree lives in this `portal/` directory (repo root holds `.github/`, license, and this project's meta files); pages are Markdown files with YAML front matter — see [Authoring pages](#authoring-pages-markdown--front-matter) below and the live [Guides](/docs/).

## Features

- **Automatic Repository Discovery**: Queries the GitHub REST API for all public active repositories under `HELIX-Origin-Dev` while excluding meta repositories (`.github` and `HELIX-Origin-Dev.github.io`).
- **Live CI & Workflow Status Matrix**: Displays real-time latest GitHub Actions runs across CI, Multi-OS Release, and Documentation workflows with health badges, branch/commit metadata, and durations.
- **Hybrid Zero-Blank Caching**: Pairs an Actions-refreshed `data/status.json` snapshot (generated site-side on every deploy and every 30 minutes, never committed to git, so stale health/CI data can never be served as current) with live browser GitHub API refreshes and 5-minute `localStorage` caching.
- **Announcements (purpose threads)**: Three standing threads in the Announcements category — **Releases**, **Docs**, **General** — simply receive comments whenever an eligible update is pushed: stable releases (summary + highlights), docs updates (full commit-message summary), and manual eligible updates. A scheduled hub announcer (`scripts/announce-releases.mjs`, every 30 min) plus per-repo sender workflows (immediate dispatch on release/docs events) post them; drafts/prereleases are never announced and re-runs dedupe by marker/URL. Announcements surface on the News page (header bell with unread badge linking to `/news/`, listing the newest comments across those threads).
- **Latest Releases & Multi-OS Asset Picker**: Surfaces direct OS-labeled download pills and an XSS-safe Release Notes viewer modal.
- **Community Discussions (Primary > Sub > Thread)**: No per-project categories and no catch-all guestbook surface. The sidebar selects a **category** (Q&A or General — GitHub Discussions categories; the thread is not the category): selecting a category shows its seeded “Instructions” explainer on top and uses its dedicated discussion thread by default. The main pane lists that category's **threads**, shows a concise recent-comments history for the selected category (last 10 comments, newest first), and picking a thread renders its comments from site-side generated `data/discussions.json` (`scripts/generate-guestbook.mjs`), including each comment author's highest actual role/group (org role → teams → repo permission → association) as a header pill, never a comment-body line. Announcements use the three standing purpose threads (Releases / Docs / General in the one Announcements GitHub category); announcements surface on the **News page** (header bell), not this section (Announcements are maintainer-post-only, so they are never sidebar-selectable and never a comment target; release cards link to the Releases thread). Each primary category has a seeded **explainer thread** (read-only for non-maintainers, shown at the top of the pane explaining the category) plus a **dedicated discussion thread** created on its first comment (not seeded) carrying the comments (Announcements additionally is the only category where only maintainers may create new threads). The compact comment box in the right column under the viewer (aligned to the right of the sidebar, themed via the custom giscus themes) posts into the **dedicated discussion thread for the selected category** (or the viewed user thread): Giscus is used solely as the GitHub sign-in/posting transport (timeline hidden; selection remounts it aimed at the target thread), synced with the portal's Dark/Light toggle.

## Modular Structure

```text
HELIX-Origin-Dev.github.io/          (repo root)
├── portal/                          # ← the entire site tree
│   ├── CNAME                        # www.helix-origin.club
│   ├── _config.yml                  # Site config + collections declarations
│   ├── _layouts/default.html        # Page skeleton (single layout)
│   ├── _includes/                   # Header/footer/modal partials (build-time inlined)
│   ├── _data/nav.yml                # Extra/anchor nav links, merged with front-matter nav
│   ├── _sass/                       # Theme styles: obsidian.scss entry → color-schemes/base/layout/navigation/content/responsive + vendor/ (giscus) → bundled to assets/css/obsidian.css
│   ├── _pages/                      # Normal pages: index/projects/releases/status/news/guides (.md)
│   ├── _guides/                     # `guides` collection items (.md → cards + detail pages)
│   ├── data/status.json             # CI-generated status snapshot (gitignored, never committed)
│   ├── data/discussions.json        # CI-generated discussion threads + roles (gitignored, never committed)
│   ├── assets/
│   │   ├── js/                      # Modular ESM JS (engine + features/; _config.yml is the only config source — no defaults)
│   │   │   └── vendor/              # Vendored js-yaml, DOMPurify, Mermaid (with LICENSE files)
│   │   └── img/                     # Brand SVG logo + per-repo icons/previews
│   └── scripts/
│       ├── build-pages.mjs          # Assemble Markdown pages/collections → _site (self-contained)
│       ├── vendor/marked.min.js     # Vendored Markdown parser (build-time only, not deployed)
│       ├── update-status.mjs        # Node snapshot updater used by GitHub Actions
│       ├── generate-guestbook.mjs   # Discussion threads + server-resolved role pills → data/discussions.json
│       ├── announce-releases.mjs    # Announcement commenter (purpose threads; 30-min scheduled + sender dispatch)
│       └── assets/                  # Brand asset generators (Windows/PowerShell, manual)
└── .github/                         # Workflows + branding kit
    └── workflows/                   # pages.yml + update-status.yml call the shared _portal-deploy.yml (working-directory: portal); announce-releases.yml posts purpose-thread comments
```

## Authoring pages (Markdown + front matter)

Adding a page = adding a Markdown file to `_pages/`; the build discovers
pages and collections automatically (no registry to edit). Front matter
supports `title`, `description`, `permalink`, `layout`, `modal`,
`nav_label`/`nav_order`/`nav_url` (floating-menu entry), a `hero:` block
(eyebrow/title/lead/actions/KPIs), typed `blocks:` (`spotlight`,
`repo_grid`, `releases`, `table`, `discussions`, `cards`, `collection`,
`markdown`, `html`), and page-level `cards:` custom-card data. The
Markdown body renders as a prose section (place it precisely with a
`- type: markdown` block). Collections are declared under `collections:`
in `_config.yml`; each item file's front matter feeds build-time cards
and optionally a detail page. Full schema with examples: the live
[Guides](/docs/), especially
[Adding Pages, Cards & Collections](/docs/obsidian/adding-pages-cards-collections/).

Build locally from this directory:

```bash
node scripts/build-pages.mjs _site
python -m http.server 8137 --bind 127.0.0.1 --directory _site
```

## Reusing this as a theme/starter

The `portal/` tree is split into a reusable **theme/engine** and
replaceable **site content**:

- **Theme/engine (keep):** `scripts/` (build + generators), `_layouts/`,
  `_includes/`, `_sass/`, and the engine parts of `assets/js/`
  (`render.js`, `api.js`, `theme*.js`, `features/`, `vendor/`).
- **Site content (replace with your own):** `_pages/`, collection dirs
  (`_guides/` here is example/dogfood content), `_config.yml` identity
  values + `collections:`, `_data/nav.yml`, `CNAME`, `assets/img/`
  branding, and the site-data fields in `_config.yml`
  (`org:`, `catalog.repos`, giscus repo/category IDs).

Reuse it with the bundled installer, which copies the engine into
your site's `portal/` and scaffolds starter content only where you
have none (re-running it is the update path):

```bash
node HELIX-Origin-Dev.github.io/portal/scripts/install-theme.mjs /path/to/my-site/portal
```

See [`THEME.md`](THEME.md) for the full install/update guide, the
content-replacement checklist, and a ready-to-paste Pages workflow.

One honest limitation: a Jekyll-style `remote_theme:` import will
**not** work, because GitHub's remote-theme support only applies to
Jekyll builds and this site assembles with a Node build instead. The
structure deliberately mirrors Jekyll conventions (`_pages`,
collections, front matter, `_layouts`/`_includes`/`_sass`) so a future
Jekyll port stays straightforward, but today the supported reuse paths
are the installer or a git subtree of `portal/`.

## Adding Future Projects

Any new public repository created in `HELIX-Origin-Dev` appears automatically. To add custom featured placement, icons, or documentation titles, ship a `.github/hub.json` in that repo (display name, category, docs links, card image sources — the hub build converts them to card WebPs), or add a fallback entry under `catalog.repos` in `_config.yml`.
