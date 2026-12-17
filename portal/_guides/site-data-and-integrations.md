---
title: Site Data & Integrations
description: _config.yml explained — org/portal identity, feature toggles, catalog curation, discussions host/giscus wiring, health checks, environment variables, and the generated data files.
category: Customizing
weight: 8
icon: /assets/img/logo.svg
tags: [config, api, giscus, data]
---

## Configuration lives in `_config.yml`

`_config.yml` is the single configuration source for a site built
with this theme. Identity (`org:`/`portal:`), feature toggles
(`features:`), the discussions host and giscus identity
(`discussions:`), announcer settings (`announcements:`), catalog
curation (`catalog:`), and misc settings (`site:`) all live there and
are merged — at build time into a generated module for the browser
(`assets/js/site-config.js`), and directly by the Node generators
(`scripts/lib/portal-config.mjs`, same merge). There are **no
defaults**: `PORTAL_CONFIG` starts empty and `_config.yml` is the
sole source — a section it omits stays absent. Every key is
reference-tabled in
[Configuring Your Site](/docs/obsidian/configuring-your-site/); this
guide covers how the runtime pieces behave.

The merged result is `PORTAL_CONFIG`, with fields mapped as follows:

| Field | Meaning |
| --- | --- |
| `orgLogin`, `orgDisplayName` | GitHub org the catalog queries (`org.login` / `org.display_name`) |
| `portalDomain` | Canonical domain (`portal.domain`) |
| `healthWorkerUrl`, `healthDashboardUrl` | Domain/edge health endpoint + dashboard (`portal.health_*`) |
| `wildcardDocsBase` | Base for per-repo docs URLs (`<repo>.<base>`) |
| `cacheTtlMs` | Browser cache lifetime for live GitHub data (`site.cache_ttl_ms`, default 5 min) |
| `excludedRepos` | Repos hidden from catalog/CI (`catalog.excluded_repos`) |
| `excludedHealthHosts` | Hosts hidden from the Domain Health table (`catalog.excluded_health_hosts`) |
| `repoMeta` | Per-repo curation from `catalog.repos` (below) |
| `features.*` | Toggles from `features:` (anything not exactly `false` is on; `releaseAnnouncements.enabled` is additionally forced off when discussions or announcements are off) |
| `giscus.*` | Comment-box identity from `discussions:` (below) |
| `discussionThreads`, `discussionTopics` | Discussion model from `discussions.threads`/`topics` (seeded/mandatory threads are derived live by the generator — site config carries no seeded-discussion list) |
| `releaseAnnouncements` | Announcer category + limit (`announcements:`), on/off via `features.announcements` |
| `commentBadges.enabled` | Server-resolved author role pills (`discussions.comment_badges.enabled`) |

## `catalog.repos` — curating the auto-discovered catalog

Every public repo in the org is discovered automatically at runtime. An
entry under `catalog.repos.<repo-name>` in `_config.yml` layers
curation on top: `display_name`, `featured` (spotlight + sort
priority), `category`, `fallback_description`, `docs_title`,
`docs_url`, `icon`, `preview_image`, `platforms`, `topics`. Icon/preview
assets live under `assets/img/repos/<repo>.webp` (icons) and
`<repo>-preview.webp` (1280×640 cards, quality-80 WebP — convert PNG
previews with `scripts/assets/convert-webp.mjs`) — generate them with
`scripts/assets/generate-*.mjs` (Windows/PowerShell) or drop in your
own files. Renaming an upstream repo requires renaming its
`catalog.repos` key and files; discovery itself stays automatic.

## Discussions & giscus

The portal renders GitHub Discussions from a generated snapshot
(`data/discussions.json`, produced by
`scripts/generate-guestbook.mjs`); [giscus](https://giscus.app) is
used only as the GitHub sign-in/posting transport, with its timeline
hidden by the generated comment themes (see
[Appearance & Design Tokens](/docs/obsidian/appearance-and-tokens/)). To
adopt this on your site you need: giscus installed on the discussions
repo, then set in `_config.yml`:

| Key | Meaning |
| --- | --- |
| `discussions.repo` | Host `owner/repo` — the single place it's configured (runtime, generator, announcer, header link all derive from it) |
| `discussions.repo_id` / `category_id` | Node IDs from the giscus setup for that repo/category |
| `discussions.category` | Default category name |
| `discussions.mapping` | Giscus mapping strategy: `specific` (ships, with `term`), or giscus's `pathname` / `url` / `title` / `og:title` / `category` |
| `discussions.term` | Lookup term when mapping is `specific` (default `Instructions`) |
| `discussions.threads[]` | `{key, category, listAll, limit}` — panel thread lists per category |
| `discussions.topics[]` | `{name, keywords[]}` — classification rows for routing threads to topics |
| _(derived live)_ | Seeded/mandatory threads are identified from the discussion data itself — Announcements purpose threads (Releases/Docs/General) and per-category “Welcome to …” intro posts. The posts live only in the discussions-host repo; site config carries no seeded list. A legacy `discussions.seeded_threads[]` list, if a site defines one, is still honored as a fallback. |
| `discussions.comment_badges.enabled` | Render server-resolved role pills next to comment authors |

If you don't want discussions at all, set `features.discussions:
false` — the section disappears at build time, the generator becomes
a no-op, and the announcer turns off with it. (Turning off
`features.repo_catalog` or `features.domain_health` similarly
removes those sections and skips their data work.)

## Generated data files

| File | Produced by | Consumed by |
| --- | --- | --- |
| `data/status.json` | `scripts/update-status.mjs` | Instant first paint (org repos, workflows, releases, domain health) |
| `data/discussions.json` | `scripts/generate-guestbook.mjs` | Community Discussions rendering + giscus targeting |

Both hold the last CI-generated snapshot (org/repo/workflow/release/
health state; discussion threads, comments, and badges respectively).
They're regenerated in CI on every deploy; locally, run the scripts
(they need `PAT_TOKEN`/`GH_TOKEN` for full-fidelity role badges and
write access — reads degrade gracefully) or rely on the copies
already in `data/`. The browser always falls back to live GitHub API
calls when snapshots are missing or stale, subject to
`site.cache_ttl_ms`. There is deliberately no refresh button (see
[Troubleshooting](/docs/obsidian/troubleshooting/)); developers can
force a refresh in devtools via `window.HELIX_PORTAL.refreshLive()`.

## Environment variables (generators/CI)

| Variable | Used by | Purpose |
| --- | --- | --- |
| `GH_TOKEN` → `PAT_TOKEN` → `GITHUB_TOKEN` | `update-status.mjs`, `generate-guestbook.mjs`, `announce-releases.mjs` | API token, tried in that precedence order |
| `GITHUB_TOKEN` → `GH_TOKEN` → `PAT_TOKEN` | Docs importer (`mirror: true`) | API token for fetching project docs at build time |
| `PAT_TOKEN` | Workflows | Org-scoped PAT secret; required for cross-repo discussion writes and workflow-dispatch chaining (`GITHUB_TOKEN` cannot do either). The hub deploy workflow fails fast when it's missing |
| `ANNOUNCE_MODE` | `announce-releases.mjs` | `release` (default), `docs`, or `news` announcement mode |
| `ANNOUNCE_REPO` / `ANNOUNCE_TAG` / `ANNOUNCE_SHA` | `announce-releases.mjs` | Restrict/annotate the announcement (repo, release tag, commit SHA) |
| `ANNOUNCE_TITLE` / `ANNOUNCE_BODY` / `ANNOUNCE_MESSAGE` / `ANNOUNCE_URL` / `ANNOUNCE_ID` | `announce-releases.mjs` (`docs`/`news` modes) | Custom announcement text/link/id (message defaults to `Documentation updated`) |
| `PORT` | `serve-local.mjs` | Preview port (default 8137) |

If `PAT_TOKEN` is unset, generation degrades (missing role pills,
skipped announcements) rather than failing hard in most paths — check
your Actions secrets if badges or announcements silently stop. Generator
CLI flags (`--dry-run`, `--clean-bodies`) are in
[Building & Deploying](/docs/obsidian/building-and-deploying/).
