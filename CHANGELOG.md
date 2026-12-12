# Changelog

All notable changes to the **HELIX Origin organization portal** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The portal deploys continuously from `main` and is not version-tagged; entries below group notable changes by date rather than release version.

## [Unreleased]

### Added

- OS-aware Download buttons on flagship cards (Windows setup `.exe`, macOS `.dmg`, Linux AppImage, Android `.apk` via `detectClientOs`/`pickReleaseAsset`).
- Routed Community Discussions: per-project `<Project> — Q&A` threads and per-release Announcement threads generated site-side into `data/discussions.json` (`scripts/generate-guestbook.mjs`) with server-resolved actual-role header pills (never comment-body lines; legacy badge lines stripped); the announcer now opens one Announcement thread per release instead of guestbook comments, and the legacy Guestbook thread is no longer surfaced on the portal. The Community Discussions section shows the **newest Announcement thread in a read-only panel** (Announcements are maintainer-post-only — never selectable, never a comment target) and uses a **left sidebar to select the active Q&A discussion** (main pane renders its comments); the comment box posts into the **selected Q&A** — Giscus is used solely as the GitHub login/posting transport (timeline hidden by the custom themes; sidebar selection retargets it via `setConfig`).
- Windows Utility Manager flagship card, icon, and preview.

### Fixed

- Scheduled status deploy now includes `status/` in the Pages artifact (the `/status/` page previously disappeared after scheduled refreshes).
- Health/status data is generated site-side at deploy time and no longer committed to git, so stale snapshots can never be served as current.
- Live-refresh rate-limit failures no longer strip version tags/buttons already shown from the snapshot (per-repo fallback merge).
