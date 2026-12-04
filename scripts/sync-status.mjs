#!/usr/bin/env node
/**
 * HELIX Origin — Live Status Snapshot Generator
 * Zero-dependency Node.js 20+ script used both locally and in GitHub Actions
 * to generate ./data/status.json for instant portal hydration on GitHub Pages.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORG_LOGIN = process.env.HELIX_ORG_LOGIN || 'HELIX-Origin-Dev';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const DOMAIN = 'helix-origin.club';
const EXCLUDED_REPOS = new Set(['.github', 'helix-origin-dev.github.io']);

function isExcludedRepo(name) {
  return EXCLUDED_REPOS.has(String(name || '').toLowerCase());
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '..', 'data', 'status.json');

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'helix-origin-portal-sync',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: buildHeaders() });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchOrgDiscussions() {
  if (!GITHUB_TOKEN) {
    console.warn('Skipping GraphQL discussions sync (GITHUB_TOKEN not set).');
    return [];
  }
  const query = `
    query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        discussions(first: 25, orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            number
            title
            url
            createdAt
            updatedAt
            upvoteCount
            isAnswered
            category { name slug }
            author { login avatarUrl }
            comments { totalCount }
          }
        }
        pinnedDiscussions(first: 10) {
          nodes {
            discussion { number }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        ...buildHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables: { owner: ORG_LOGIN, name: '.github' } }),
    });
    if (!res.ok) {
      console.warn(`Discussions GraphQL HTTP ${res.status}; continuing without discussions.`);
      return [];
    }
    const json = await res.json();
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      console.warn(`Discussions GraphQL warning: ${json.errors.map((e) => e.message).join('; ')}`);
      return [];
    }
    const repo = json.data?.repository;
    const pinnedSet = new Set(
      (repo?.pinnedDiscussions?.nodes || [])
        .map((p) => p?.discussion?.number)
        .filter((n) => typeof n === 'number')
    );
    const items = (repo?.discussions?.nodes || []).map((d) => ({
      number: d.number,
      title: d.title,
      url: d.url,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      upvoteCount: d.upvoteCount || 0,
      isAnswered: Boolean(d.isAnswered),
      isPinned: pinnedSet.has(d.number),
      category: {
        name: d.category?.name || 'General',
        slug: (d.category?.slug || 'general').toLowerCase(),
      },
      author: {
        login: d.author?.login || 'github',
        avatarUrl: d.author?.avatarUrl || '',
      },
      commentsCount: d.comments?.totalCount || 0,
    }));

    items.sort(
      (a, b) =>
        Number(b.isPinned) - Number(a.isPinned) ||
        new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0)
    );
    return items;
  } catch (err) {
    console.warn(`Discussions sync skipped: ${err.message}`);
    return [];
  }
}

async function resolvePagesUrl(repo) {
  if (repo.homepage) return String(repo.homepage).trim();
  if (!repo.has_pages || repo.fork) return '';

  // If GitHub Pages is enabled without a homepage set, check CNAME or book.toml on default branch
  const branch = repo.default_branch || 'main';
  for (const file of ['CNAME', 'book.toml']) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${ORG_LOGIN}/${repo.name}/${branch}/${file}`);
      if (!res.ok) continue;
      const text = await res.text();
      if (file === 'CNAME') {
        const host = text.trim().split(/\s+/)[0];
        if (host) return `https://${host}/`;
      } else {
        const siteMatch = text.match(/^\s*site-url\s*=\s*"([^"]+)"/m);
        if (siteMatch?.[1]) return siteMatch[1].trim();
        const cnameMatch = text.match(/^\s*cname\s*=\s*"([^"]+)"/m);
        if (cnameMatch?.[1]) return `https://${cnameMatch[1].trim()}/`;
      }
    } catch {
      // ignore fallback errors
    }
  }
  return `https://${ORG_LOGIN.toLowerCase()}.github.io/${repo.name}/`;
}

async function probeUrl(rawUrl) {
  if (!rawUrl) return null;
  let target = String(rawUrl).trim();
  if (target.startsWith('http://') && target.includes(DOMAIN)) {
    target = target.replace(/^http:\/\//i, 'https://');
  }
  if (!/^https?:\/\//i.test(target)) return null;

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(target, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'helix-origin-portal-healthcheck' },
    });
    const latencyMs = Date.now() - started;
    if (res.status === 405 || res.status === 403) {
      const getRes = await fetch(target, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'helix-origin-portal-healthcheck' },
      });
      return {
        url: target,
        ok: getRes.ok,
        status: getRes.status,
        latencyMs: Date.now() - started,
        checkedAt: new Date().toISOString(),
      };
    }
    return {
      url: target,
      ok: res.ok,
      status: res.status,
      latencyMs,
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      url: target,
      ok: false,
      status: 0,
      latencyMs: Date.now() - started,
      checkedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

function summarizeEvent(ev) {
  const p = ev.payload || {};
  switch (ev.type) {
    case 'PushEvent': {
      const branch = (p.ref || '').replace('refs/heads/', '');
      const count = p.size || (Array.isArray(p.commits) ? p.commits.length : 1);
      const msg = p.commits?.[0]?.message?.split('\n')[0] || `Updated branch ${branch || 'main'}`;
      return {
        action: `pushed ${count} commit${count === 1 ? '' : 's'} to ${branch || 'main'}`,
        summary: msg,
        category: 'push',
      };
    }
    case 'ReleaseEvent': {
      const tag = p.release?.tag_name || 'release';
      return {
        action: `${p.action || 'published'} release ${tag}`,
        summary: p.release?.name || tag,
        category: 'release',
        url: p.release?.html_url,
      };
    }
    case 'CreateEvent':
      return {
        action: `created ${p.ref_type || 'ref'} ${p.ref || ''}`.trim(),
        summary: p.description || '',
        category: 'ref',
      };
    case 'DeleteEvent':
      return {
        action: `deleted ${p.ref_type || 'ref'} ${p.ref || ''}`.trim(),
        summary: '',
        category: 'ref',
      };
    case 'PullRequestEvent':
      return {
        action: `${p.action || 'updated'} PR #${p.pull_request?.number || ''}`,
        summary: p.pull_request?.title || '',
        category: 'collab',
        url: p.pull_request?.html_url,
      };
    case 'IssuesEvent':
      return {
        action: `${p.action || 'updated'} issue #${p.issue?.number || ''}`,
        summary: p.issue?.title || '',
        category: 'collab',
        url: p.issue?.html_url,
      };
    default:
      return {
        action: ev.type.replace(/Event$/, '').toLowerCase(),
        summary: '',
        category: 'other',
      };
  }
}

async function main() {
  const base = 'https://api.github.com';
  console.log(`Syncing public telemetry for @${ORG_LOGIN}...`);

  const [orgRes, reposRes, eventsRes, discussions] = await Promise.all([
    fetchJson(`${base}/orgs/${ORG_LOGIN}`),
    fetchJson(`${base}/orgs/${ORG_LOGIN}/repos?per_page=100&sort=pushed`),
    fetchJson(`${base}/orgs/${ORG_LOGIN}/events?per_page=30`).catch(() => []),
    fetchOrgDiscussions(),
  ]);

  const repos = await Promise.all(
    reposRes
      .filter((r) => !r.private && !isExcludedRepo(r.name))
      .map(async (repo) => {
        const pagesUrl = !repo.fork ? await resolvePagesUrl(repo) : '';
        const [runsData, relData, langData, docsHealth] = await Promise.all([
          repo.fork
            ? Promise.resolve(null)
            : fetchJson(`${base}/repos/${ORG_LOGIN}/${repo.name}/actions/runs?per_page=6`).catch(() => null),
          repo.fork
            ? Promise.resolve([])
            : fetchJson(`${base}/repos/${ORG_LOGIN}/${repo.name}/releases?per_page=4`).catch(() => []),
          fetchJson(`${base}/repos/${ORG_LOGIN}/${repo.name}/languages`).catch(() => ({})),
          pagesUrl ? probeUrl(pagesUrl) : Promise.resolve(null),
        ]);

        const ciRuns = (runsData?.workflow_runs || []).map((run) => ({
          id: run.id,
          name: run.name,
          status: run.status,
          conclusion: run.conclusion,
          event: run.event,
          head_branch: run.head_branch,
          updated_at: run.updated_at,
          html_url: run.html_url,
        }));

        const releases = (Array.isArray(relData) ? relData : [])
          .filter((rel) => !rel.draft)
          .map((rel) => ({
            id: rel.id,
            tag_name: rel.tag_name,
            name: rel.name || rel.tag_name,
            published_at: rel.published_at,
            html_url: rel.html_url,
            prerelease: Boolean(rel.prerelease),
            body: rel.body || '',
            assets: (rel.assets || []).map((a) => ({
              name: a.name,
              size: a.size,
              download_count: a.download_count,
              browser_download_url: a.browser_download_url,
            })),
          }));

        return {
          id: repo.id,
          name: repo.name,
          full_name: repo.full_name,
          description: repo.description || '',
          html_url: repo.html_url,
          homepage: repo.homepage || '',
          pagesUrl,
          fork: Boolean(repo.fork),
          archived: Boolean(repo.archived),
          has_pages: Boolean(repo.has_pages),
          has_issues: Boolean(repo.has_issues),
          has_discussions: Boolean(repo.has_discussions),
          language: repo.language,
          languages: langData || {},
          stargazers_count: repo.stargazers_count || 0,
          forks_count: repo.forks_count || 0,
          open_issues_count: repo.open_issues_count || 0,
          default_branch: repo.default_branch || 'main',
          license: repo.license
            ? { key: repo.license.key, spdx_id: repo.license.spdx_id, name: repo.license.name }
            : null,
          topics: Array.isArray(repo.topics) ? repo.topics : [],
          created_at: repo.created_at,
          updated_at: repo.updated_at,
          pushed_at: repo.pushed_at,
          ciRuns,
          releases,
          docsHealth,
        };
      })
  );

  const events = (Array.isArray(eventsRes) ? eventsRes : [])
    .filter((ev) => {
      const full = String(ev.repo?.name || '');
      const shortName = full.includes('/') ? full.split('/').pop() : full;
      return !isExcludedRepo(shortName);
    })
    .slice(0, 25)
    .map((ev) => ({
    id: ev.id,
    type: ev.type,
    repo: ev.repo?.name || '',
    actor: ev.actor?.login || 'github',
    actor_avatar: ev.actor?.avatar_url || '',
    created_at: ev.created_at,
    ...summarizeEvent(ev),
  }));

  const snapshot = {
    syncedAt: new Date().toISOString(),
    org: {
      login: orgRes.login,
      avatar_url: orgRes.avatar_url,
      html_url: orgRes.html_url,
      location: orgRes.location,
      created_at: orgRes.created_at,
      public_repos: orgRes.public_repos,
      followers: orgRes.followers,
    },
    repos,
    events,
    discussions,
  };

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${repos.length} repositories, ${events.length} events, and ${discussions.length} discussions to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Status sync failed:', err.message);
  process.exitCode = 1;
});
