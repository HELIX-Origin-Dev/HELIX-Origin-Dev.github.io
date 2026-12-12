# Changelog

All notable changes to the **HELIX Origin organization portal** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The portal deploys continuously from `main` and is not version-tagged; entries below group notable changes by date rather than release version.

## [Unreleased]

### Added

- OS-aware Download buttons on flagship cards (Windows setup `.exe`, macOS `.dmg`, Linux AppImage, Android `.apk` via `detectClientOs`/`pickReleaseAsset`).
- Guestbook release announcer + actual-role badge sync (`scripts/announce-releases.mjs`, `scripts/sync-guestbook-badges.mjs`).
- Windows Utility Manager flagship card, icon, and preview.

### Fixed

- Scheduled status deploy now includes `status/` in the Pages artifact (the `/status/` page previously disappeared after scheduled refreshes).
- Health/status data is generated site-side at deploy time and no longer committed to git, so stale snapshots can never be served as current.
- Live-refresh rate-limit failures no longer strip version tags/buttons already shown from the snapshot (per-repo fallback merge).
