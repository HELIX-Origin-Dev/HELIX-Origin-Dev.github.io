# Changelog

All notable changes to the **HELIX Origin organization portal** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The portal deploys continuously from `main` and is not version-tagged; entries below group notable changes by date rather than release version.

## [Unreleased]

### Added

- OS-aware Download buttons on flagship cards (Windows setup `.exe`, macOS `.dmg`, Linux AppImage, Android `.apk` via `detectClientOs`/`pickReleaseAsset`).
- Routed Community Discussions (Primary > Sub > Thread, no per-project categories): every Q&A/General thread is generated site-side into `data/discussions.json` (`scripts/generate-guestbook.mjs`) with server-resolved actual-role header pills (never comment-body lines; legacy badge lines stripped) and a generator-classified topic subcategory (Help & Support / Troubleshooting / Feature Requests / General fallback from config `discussionTopics`); the announcer opens one Releases-subcategory thread per release instead of guestbook comments. Announcement subcategories are real GitHub Discussions categories by purpose (Releases, Documentation, News, …); the Community Discussions section shows only the **newest actual announcement across those subcategories in a read-only panel** (maintainer-post-only — never selectable, never a comment target), while its **left sidebar selects Primary (Q&A/General) > topic Sub**, the main pane lists that sub's threads and renders the picked thread's comments, and the compact, portal-themed comment box in the right column under the viewer posts into the **selected thread** — Giscus is used solely as the GitHub login/posting transport (timeline hidden by the custom themes; sidebar/thread selection retargets it via `setConfig`).
- Windows Utility Manager flagship card, icon, and preview.

### Fixed

- Scheduled status deploy now includes `status/` in the Pages artifact (the `/status/` page previously disappeared after scheduled refreshes).
- Health/status data is generated site-side at deploy time and no longer committed to git, so stale snapshots can never be served as current.
- Live-refresh rate-limit failures no longer strip version tags/buttons already shown from the snapshot (per-repo fallback merge).
