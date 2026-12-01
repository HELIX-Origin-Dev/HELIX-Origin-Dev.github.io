# HELIX Origin — Organization Portal & Live Status Hub

Official GitHub Pages organization portal, live CI/CD status matrix, repository explorer, release feed, and documentation directory for **HELIX Origin** (`@HELIX-Origin-Dev`).

## Highlights

- **Dual-Source Live Telemetry**: Hydrates instantaneously from an automated `data/status.json` snapshot (refreshed every 30 minutes via GitHub Actions) and polls live updates from the GitHub REST API with smart `localStorage` caching and rate-limit awareness.
- **Live CI/CD & Service Status Matrix**: Aggregates latest GitHub Actions workflow conclusions, 5-run reliability sparklines, latest release tags, live documentation portal health checks, and upstream GitHub Platform status (`githubstatus.com`).
- **Interactive Repository Explorer**: Search (`/`), filter by category/language/status, sort, toggle between card grid and compact table views, copy clone commands, and open a slide-over **Repository Inspector** with live `README.md` previews.
- **Unified Releases & Activity Feeds**: Cross-repository changelog viewer with asset download links (`.zip`, `.sha256`) and a filterable live public event stream.
- **Command Palette (`Ctrl+K` / `⌘K`) & Dual Theme**: Full keyboard navigation, persistent dark/light theme support, and an interactive Shields.io README badge generator.
- **Zero Build Chain**: Pure semantic HTML5, modular CSS (`assets/css/`), and ES modules (`assets/js/`) designed specifically for GitHub Pages.

## Project Structure

```text
.
├── .github/workflows/deploy-pages.yml  # Scheduled 30-min status sync & GitHub Pages deploy
├── assets/
│   ├── css/
│   │   ├── styles.css                  # Modular stylesheet entrypoint
│   │   ├── tokens.css                  # Design tokens & dark/light themes
│   │   ├── base.css                    # Reset, accessibility & primitives
│   │   ├── layout.css                  # Topbar, hero, sections & footer
│   │   ├── components.css              # Buttons, badges, controls, tables & toasts
│   │   ├── sections.css                # Telemetry, KPIs, matrix, repos, releases & hub
│   │   ├── overlays.css                # Inspector drawer, markdown, palette & modals
│   │   └── responsive.css              # Animations & responsive breakpoints
│   ├── img/favicon.svg                 # HELIX Origin geometric brand mark
│   └── js/
│       ├── config.js                   # Brand settings, curated repo metadata & announcements
│       ├── github-service.js           # Snapshot + live GitHub API + githubstatus.com engine
│       ├── markdown.js                 # Zero-dependency XSS-safe Markdown renderer
│       ├── ui.js                       # Component renderers
│       └── app.js                      # State management, deep links & shortcuts
├── data/status.json                    # Auto-synced organization status snapshot
├── scripts/sync-status.mjs             # Zero-dependency Node.js 20+ status sync script
├── index.html                          # Main portal page
├── 404.html                            # Branded GitHub Pages 404 page
└── .nojekyll                           # Disables Jekyll processing on GitHub Pages
```

## Local Development

Refresh the live snapshot (requires Node.js 20+):

```bash
node scripts/sync-status.mjs
```

Serve locally using any static server (ES modules require HTTP rather than `file://`):

```bash
npx --yes serve .
# or: python -m http.server 8080
```

## Customization

Edit [`assets/js/config.js`](assets/js/config.js) to:

- Update curated repository categories, featured flags, or documentation links (`repoMeta`).
- Publish maintenance notices or release banners (`announcements`).
- Update organization engineering standards (`governance`).

## GitHub Pages Deployment

1. Push this repository to `HELIX-Origin-Dev/HELIX-Origin-Dev.github.io`.
2. In repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy-pages.yml`) automatically refreshes `data/status.json` and deploys the site on every push to `main` and every 30 minutes on schedule.
4. *(Optional)* To use a custom domain (for example `helix-origin.club`), add a `CNAME` file containing your domain at the repository root and configure your DNS records.
