<p align="center">
  <img src=".github/branding/banners/github-profile-banner-1280x320.png" alt="HELIX Origin Banner" width="100%" />
</p>

# HELIX Origin — Organization Portal

<p>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/pages.yml?branch=main&amp;label=Portal%20Deploy&amp;style=plastic&amp;labelColor=090b12" alt="Portal Deploy" height="22" /></a>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/update-status.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/update-status.yml?branch=main&amp;label=Status%20Sync&amp;style=plastic&amp;labelColor=090b12" alt="Status Sync" height="22" /></a>
  <a href="https://www.helix-origin.club/"><img src="https://img.shields.io/badge/Portal-www.helix--origin.club-f43f5e?style=plastic&amp;labelColor=090b12" alt="Portal URL" height="22" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=plastic&amp;labelColor=090b12" alt="License: MIT" height="22" /></a>
</p>

Zero-build, modular static organization hub for **HELIX Origin** (`HELIX-Origin-Dev`), published via GitHub Actions Pages to **[www.helix-origin.club](https://www.helix-origin.club/)**.

## Features

- **Automatic Repository Discovery**: Queries the GitHub REST API for all public active repositories under `HELIX-Origin-Dev` while excluding meta repositories (`.github` and `HELIX-Origin-Dev.github.io`).
- **Live CI & Workflow Status Matrix**: Displays real-time latest GitHub Actions runs across CI, Multi-OS Release, and Documentation workflows with health badges, branch/commit metadata, and durations.
- **Hybrid Zero-Blank Caching**: Pairs an Actions-refreshed `data/status.json` snapshot (generated site-side on every deploy and every 30 minutes, never committed to git, so stale health/CI data can never be served as current) with live browser GitHub API refreshes and 5-minute `localStorage` caching.
- **Announcements (purpose threads)**: Three standing threads in the Announcements category — **Releases**, **Docs**, **General** — simply receive comments whenever an eligible update is pushed: stable releases (summary + highlights), docs updates (full commit-message summary), and manual eligible updates. A scheduled hub announcer (`scripts/announce-releases.mjs`, every 30 min) plus per-repo sender workflows (immediate dispatch on release/docs events) post them; drafts/prereleases are never announced and re-runs dedupe by marker/URL. The portal panel shows only the newest announcement comment across those threads.
- **Latest Releases & Multi-OS Asset Picker**: Surfaces direct OS-labeled download pills and an XSS-safe Release Notes viewer modal.
- **Community Discussions (Primary > Sub > Thread)**: No per-project categories and no catch-all guestbook surface. The sidebar selects a **category** (Q&A or General — GitHub Discussions categories; the thread is not the category): selecting a category shows its seeded “Instructions” explainer on top and uses its dedicated discussion thread by default. The main pane lists that category's **threads**, shows a concise recent-comments history for the selected category (last 10 comments, newest first), and picking a thread renders its comments from site-side generated `data/discussions.json` (`scripts/generate-guestbook.mjs`), including each comment author's highest actual role/group (org role → teams → repo permission → association) as a header pill, never a comment-body line. Announcements use the three standing purpose threads (Releases / Docs / General in the one Announcements GitHub category); the section shows only the **newest announcement comment across those threads in a read-only panel** (Announcements are maintainer-post-only, so they are never sidebar-selectable and never a comment target; release cards link to the Releases thread). Each primary category has a seeded **explainer thread** (read-only for non-maintainers, shown at the top of the pane explaining the category) plus a **dedicated discussion thread** created on its first comment (not seeded) carrying the comments (Announcements additionally is the only category where only maintainers may create new threads). The compact comment box in the right column under the viewer (aligned to the right of the sidebar, themed via the custom giscus themes) posts into the **dedicated discussion thread for the selected category** (or the viewed user thread): Giscus is used solely as the GitHub sign-in/posting transport (timeline hidden; selection remounts it aimed at the target thread), synced with the portal's Dark/Light toggle.

## Modular Structure

```text
HELIX-Origin-Dev.github.io/
├── CNAME                           # www.helix-origin.club
├── _config.yml                     # Site config (just-the-docs-style; runtime-loaded, config.js defaults as fallback)
├── _layouts/                       # Page skeletons (default/page/home) composed at build time
├── _includes/                      # Header/footer/modal partials (build-time inlined)
├── _data/nav.yml                   # Navigation list (nav_order), consumed at build time
├── _sass/                          # CSS modules (tokens/base/components/responsive/giscus themes) → built to assets/css/
├── index.html                      # Portal home (hero, Flagships, Community) & strict CSP
├── projects/index.html             # /projects/ — Organization Repositories directory (own page)
├── releases/index.html             # /releases/ — Latest Releases & Downloads (own page)
├── status/index.html               # /status/ — System Status & Live CI (own page)
├── data/status.json                # CI-generated status snapshot (gitignored, never committed)
├── data/discussions.json           # CI-generated discussion threads + roles (gitignored, never committed)
├── assets/
│   ├── css/                        # Modular CSS (tokens, base, components, responsive)
│   ├── js/                         # Modular ESM JS (config, site-config, api, render, theme, app)
│   │   └── vendor/                 # Vendored js-yaml (MIT; see js-yaml-LICENSE.txt)
│   └── img/                        # Brand SVG logo + 256x256 per-repo icons
├── scripts/
│   ├── build-pages.mjs             # Assemble pages from _layouts + _includes + _data/nav.yml + _config.yml → _site
│   ├── update-status.mjs           # Node snapshot updater used by GitHub Actions
│   ├── generate-guestbook.mjs      # Discussion threads + server-resolved role pills → data/discussions.json
│   └── announce-releases.mjs       # Per-release Announcement discussion creator (30-min scheduled)
└── .github/
    ├── branding/                   # Full HELIX Origin brand kit (logos, icons, banners, social cards)
    ├── social-preview.png          # 1280x640 GitHub repository social preview
    └── workflows/
        ├── pages.yml               # Deploy on push to main / manual dispatch
        ├── update-status.yml       # Scheduled 30-min snapshot refresh + Pages deploy
        └── cleanup-runs.yml        # Weekly + manual pruning of failed/cancelled Actions runs
```

## Adding Future Projects

Any new public repository created in `HELIX-Origin-Dev` appears automatically. To add custom featured placement, icons, or documentation titles, add an entry in `assets/js/config.js` (`PORTAL_CONFIG.repoMeta`) and place a `256×256` icon at `assets/img/repos/<repo>.png`.
