# HELIX Origin — Organization Portal

<p>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/pages.yml?branch=main&amp;label=Portal%20Deploy&amp;style=plastic&amp;labelColor=090b12" alt="Portal Deploy" height="22" /></a>
  <a href="https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/actions/workflows/update-status.yml"><img src="https://img.shields.io/github/actions/workflow/status/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/update-status.yml?branch=main&amp;label=Status%20Sync&amp;style=plastic&amp;labelColor=090b12" alt="Status Sync" height="22" /></a>
  <a href="https://www.helix-origin.club/"><img src="https://img.shields.io/badge/Portal-www.helix--origin.club-f43f5e?style=plastic&amp;labelColor=090b12" alt="Portal URL" height="22" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=plastic&amp;labelColor=090b12" alt="License: MIT" height="22" /></a>
</p>

Zero-build, modular static organization hub for **HELIX Origin** (`HELIX-Origin-Dev`), published via GitHub Actions Pages to **[www.helix-origin.club](https://www.helix-origin.club/)**.

**The entire site lives in [`portal/`](portal/README.md)** — Markdown pages with YAML front matter, typed content blocks, custom cards, and collections, assembled by a zero-dependency Node build. This repo root holds only `.github/` (Pages/status/announcer workflows, which run with `working-directory: portal`), the license, and meta files.

- 📖 Site documentation & authoring guide: [`portal/README.md`](portal/README.md)
- 🧭 Live guides: [www.helix-origin.club/guides/](https://www.helix-origin.club/guides/)
- ♻️ Reuse the portal as a theme/starter for your own site: see “Reusing this as a theme/starter” in `portal/README.md`

```bash
cd portal
node scripts/build-pages.mjs _site
python -m http.server 8137 --bind 127.0.0.1 --directory _site
```
