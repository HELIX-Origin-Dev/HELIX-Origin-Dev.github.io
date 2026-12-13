---
title: Site Data & Integrations
description: _config.yml explained — org/portal identity, feature toggles, catalog curation, discussions host/giscus wiring, health checks, and the generated data files.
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
are merged — at build time into a generated module for the browser,
and directly for the Node generators — over the fallback defaults in
`assets/js/config.js`. That file now holds only inert defaults plus
`LANGUAGE_COLORS`; you should rarely edit it.

The merged result is `PORTAL_CONFIG` (consumed by the browser app
and the generator scripts), with fields mapped as follows:

| Field | Meaning |
| --- | --- |
| `orgLogin`, `orgDisplayName` | GitHub org the catalog queries |
| `portalDomain` | Canonical domain (also in `_config.yml`) |
| `healthWorkerUrl`, `healthDashboardUrl` | Domain/edge health endpoint + dashboard |
| `wildcardDocsBase` | Base for per-repo docs URLs (`<repo>.<base>`) |
| `cacheTtlMs` | Browser cache lifetime for live GitHub data (default 5 min) |
| `excludedRepos` | Repos hidden from catalog/CI (meta repos) |
| `excludedHealthHosts` | Hosts hidden from the Domain Health table |
| `repoMeta` | Per-repo curation from `catalog.repos` (below) |
| `features.*` | Toggles from `_config.yml` `features:` (plus `releaseAnnouncements.enabled` derived from them) |
| `giscus.*` | Comment-box identity from `_config.yml` `discussions:` (below) |
| `discussionThreads`, `discussionTopics`, `seededThreads` | Discussion model from `discussions.threads`/`topics`/`seeded_threads` |
| `releaseAnnouncements` | Announcer category + limit (`announcements:`), on/off via `features.announcements` |
| `commentBadges.enabled` | Server-resolved author role pills |

## `catalog.repos` — curating the auto-discovered catalog

Every public repo in the org is discovered automatically at runtime.
An entry under `catalog.repos.<repo-name>` in `_config.yml` layers
curation on top (merged into `repoMeta`): `display_name`, `featured`
(spotlight + sort priority), `category`, `fallback_description`,
`docs_title`, `docs_url`, `icon`, `preview_image`, `platforms`,
`topics`. Icon/preview assets live under
`assets/img/repos/<repo>.webp` (icons) and `<repo>-preview.webp`
(1280×640 cards, quality-80 WebP — convert PNG previews with
`scripts/assets/convert-webp.mjs`) — generate them with
`scripts/assets/generate-*.mjs` (Windows/PowerShell) or drop in your
own files.

## Discussions & giscus

The portal renders GitHub Discussions from a generated snapshot
(`data/discussions.json`, produced by
`scripts/generate-guestbook.mjs`); [giscus](https://giscus.app) is used
only as the GitHub sign-in/posting transport, with its timeline hidden
by the custom themes in `_sass/vendor/giscus-*.css`. To adopt this on
your site you need: giscus installed on the discussions repo, then set
`discussions.repo` (the host `owner/repo` — the single place it's
configured), `repo_id`, `category`, and `category_id` in
`_config.yml`, and adjust `discussions.threads`/`seeded_threads`/
`topics` to your category layout.

If you don't want discussions at all, set `features.discussions:
false` in `_config.yml` — the section disappears at build time, the
generator becomes a no-op, and the announcer turns off with it.
(Turning off `features.repo_catalog` or `features.domain_health`
similarly removes those sections and skips their data work.)

## Generated data files

| File | Produced by | Consumed by |
| --- | --- | --- |
| `data/status.json` | `scripts/update-status.mjs` | Instant first paint (org repos, workflows, releases, domain health) |
| `data/discussions.json` | `scripts/generate-guestbook.mjs` | Community Discussions rendering + giscus targeting |

Both are gitignored and regenerated in CI on every deploy; locally,
run the scripts (they need `PAT_TOKEN`/`GH_TOKEN` for full-fidelity
role badges and write access — reads degrade gracefully) or rely on
the copies already in `data/`. The browser always falls back to live
GitHub API calls when snapshots are missing or stale.

## Environment variables (generators/CI)

| Variable | Used by | Purpose |
| --- | --- | --- |
| `PAT_TOKEN` | All generators + workflows | Org-scoped PAT; required for cross-repo discussion writes and for workflow dispatch chaining (`GITHUB_TOKEN` cannot do either) |
| `GH_TOKEN` | Workflows | Falls back to `PAT_TOKEN \|\| GITHUB_TOKEN` in the shipped workflows |

If `PAT_TOKEN` is unset, generation degrades (missing role pills,
skipped announcements) rather than failing hard in most paths — check
your Actions secrets if badges or announcements silently stop.
