<p align="center">
  <img src=".github/branding/banners/github-profile-banner-1280x320.png" alt="HELIX Origin Banner" width="100%" />
</p>

# HELIX Origin — Organization Portal

Zero-build, modular static organization hub for **HELIX Origin** (`HELIX-Origin-Dev`), published via GitHub Actions Pages to **[www.helix-origin.club](https://www.helix-origin.club/)**.

## Features

- **Automatic Repository Discovery**: Queries the GitHub REST API for all public active repositories under `HELIX-Origin-Dev` while excluding meta repositories (`.github` and `HELIX-Origin-Dev.github.io`).
- **Live CI & Workflow Status Matrix**: Displays real-time latest GitHub Actions runs across CI, Multi-OS Release, and Documentation workflows with health badges, branch/commit metadata, and durations.
- **Hybrid Zero-Blank Caching**: Pairs an Actions-refreshed `data/status.json` snapshot (updated every 30 minutes without noisy Git commits) with live browser GitHub API refreshes and 5-minute `localStorage` caching.
- **Latest Releases & Multi-OS Asset Picker**: Surfaces direct OS-labeled download pills and an XSS-safe Release Notes viewer modal.
- **Unified Community Discussions (Giscus)**: Embeds Giscus bound strictly to the single pinned group discussion thread (`Guestbook & Comments`) hosted in `HELIX-Origin-Dev/.github`, synced live with the portal's Dark/Light theme toggle.

## Modular Structure

```text
HELIX-Origin-Dev.github.io/
├── CNAME                           # www.helix-origin.club
├── index.html                      # Portal shell & strict CSP
├── data/status.json                # Initial & CI-refreshed status snapshot
├── assets/
│   ├── css/                        # Modular CSS (tokens, base, components, responsive)
│   ├── js/                         # Modular ESM JS (config, api, render, theme, app)
│   └── img/                        # Brand SVG logo + 256x256 per-repo icons
├── scripts/update-status.mjs       # Node 24 snapshot updater used by GitHub Actions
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
