# Changelog

All notable changes to the **HELIX Origin organization portal** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The portal deploys continuously from `main` and is not version-tagged; entries below group notable changes by date rather than release version.

## [Unreleased]

### Added

- Modular site structure modeled on Jekyll/just-the-docs (no Jekyll conversion): root `_config.yml` (site/org/portal settings, `aux_links`) is fetched at runtime by `assets/js/site-config.js` (vendored js-yaml) and merged over `config.js` defaults — any load failure falls back to the defaults unchanged. At deploy time `scripts/build-pages.mjs` assembles each page from `_layouts/` skeletons + `_includes/` partials (header/footer/modal) + `_data/nav.yml` (nav with `nav_order`) + front-matter page sources (title/description/permalink/layout/modal), inlining header/footer into complete static HTML; CSS modules moved to `_sass/` and are copied to `assets/css/` in `_site` by the build. Rollback checkpoint: tag `checkpoint/pre-yaml-config`.
- Dedicated sub-pages following the `/status/` pattern: **Organization Repositories** moved to `/projects/` and **Latest Releases & Downloads** to `/releases/` (own headers/nav, same assets/app.js with null-guarded renderers). The portal home keeps the hero, Flagship Projects spotlight, and Community Discussions; nav/hero/footer links updated accordingly.
- OS-aware Download buttons on flagship cards (Windows setup `.exe`, macOS `.dmg`, Linux AppImage, Android `.apk` via `detectClientOs`/`pickReleaseAsset`).
- Routed Community Discussions (Primary > Sub > Thread, no per-project categories): every Q&A/General thread is generated site-side into `data/discussions.json` (`scripts/generate-guestbook.mjs`) with server-resolved actual-role header pills (never comment-body lines; legacy badge lines stripped) and a generator-classified topic subcategory (Help & Support / Troubleshooting / Feature Requests / General fallback from config `discussionTopics`); the announcer comments eligible updates into three standing purpose threads (Releases / Docs / General in the one Announcements GitHub category) with detailed-but-concise summaries, dispatched immediately by per-repo sender workflows on release/docs events (30-min scheduled run remains the safety net). The Community Discussions section shows only the **newest announcement comment across those purpose threads in a read-only panel** (maintainer-post-only — never selectable, never a comment target; release cards link to the Releases thread), while its **left sidebar selects Primary (Q&A/General) > topic Sub**, the main pane lists that sub's threads and renders the picked thread's comments, and each primary category pairs a seeded read-only explainer thread (shown atop the pane) with a dedicated discussion thread, and the compact, portal-themed comment box in the right column under the viewer posts into the dedicated discussion thread for the selected category (or the viewed user thread; Announcements is the only maintainer-only-creation category) — Giscus is used solely as the GitHub login/posting transport (timeline hidden by the custom themes; thread selection retargets it via `setConfig`).
- Windows Utility Manager flagship card, icon, and preview.

### Fixed

- Scheduled status deploy now includes `status/` in the Pages artifact (the `/status/` page previously disappeared after scheduled refreshes).
- Health/status data is generated site-side at deploy time and no longer committed to git, so stale snapshots can never be served as current.
- Live-refresh rate-limit failures no longer strip version tags/buttons already shown from the snapshot (per-repo fallback merge).
