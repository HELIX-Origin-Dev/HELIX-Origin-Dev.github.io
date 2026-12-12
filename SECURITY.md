# Security Policy

## Scope

This repository is the HELIX Origin organization portal: a zero-build static site deployed via GitHub Pages Actions. It publishes no executables and stores no secrets. Relevant security properties:

- **Strict Content Security Policy** on every page (self-only scripts/styles by default; narrowly scoped exceptions for fonts, the GitHub API, the Cloudflare health worker, and the giscus comment widget).
- **No secrets in the repo.** Workflows use `PAT_TOKEN`/`GITHUB_TOKEN` secrets from GitHub Actions; generated status snapshots (`data/status.json`, `health`) are produced site-side at deploy time and are never committed.
- **Third-party embeds are pinned to known origins** (giscus.app frames, Google Fonts, shields.io badges) and all external links open with `rel="noopener noreferrer"`.

## Reporting a Vulnerability

If you discover a security flaw in the portal (CSP bypass, workflow token exposure, misleading-data issue in the status snapshot), please report it responsibly:

- Open a **Private Security Advisory** on [GitHub Security Advisories](https://github.com/HELIX-Origin-Dev/HELIX-Origin-Dev.github.io/security/advisories/new).
- Do not publicly disclose the issue before a fix is available.
- Include reproduction steps and the affected page/workflow.
