import { PORTAL_CONFIG } from './config.js';

const CACHE_KEY = 'helix_portal_live_cache_v1';
const API_BASE = 'https://api.github.com';

const EXCLUDED_SET = new Set(PORTAL_CONFIG.excludedRepos.map((r) => r.toLowerCase()));

function isExcludedRepo(name) {
  return EXCLUDED_SET.has(String(name || '').toLowerCase());
}

async function fetchJson(url, signal) {
  const res = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  const rateLimit = {
    limit: Number(res.headers.get('x-ratelimit-limit') || 0),
    remaining: Number(res.headers.get('x-ratelimit-remaining') || 0),
    reset: Number(res.headers.get('x-ratelimit-reset') || 0),
  };

  if (!res.ok) {
    const err = new Error(`GitHub API HTTP ${res.status} for ${url}`);
    err.status = res.status;
    err.rateLimit = rateLimit;
    throw err;
  }

  return { data: await res.json(), rateLimit };
}

/**
 * Fetches live domain edge status from the helix-health Cloudflare Worker.
 * Note: The Worker intentionally returns HTTP 503 with valid JSON when degraded.
 */
export async function fetchDomainHealth(signal) {
  try {
    const res = await fetch(`${PORTAL_CONFIG.healthWorkerUrl}?t=${Date.now()}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    const data = await res.json();
    if (data && Array.isArray(data.sites)) {
      return { ...data, source: 'worker-live' };
    }
  } catch {
    // CORS or transient network error — caller keeps snapshot domainHealth
  }
  return null;
}

/**
 * Loads the build-time / Actions-refreshed `data/status.json` snapshot for instant zero-blank paint.
 */
export async function loadStaticSnapshot() {
  try {
    const url = new URL('../../data/status.json', import.meta.url);
    url.searchParams.set('t', String(Math.floor(Date.now() / 60000)));
    const res = await fetch(url, {
      cache: 'no-cache',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function readClientCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.fetchedAt || Date.now() - parsed.fetchedAt > PORTAL_CONFIG.cacheTtlMs) {
      return null;
    }
    return parsed.payload;
  } catch {
    return null;
  }
}

function writeClientCache(payload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), payload }));
  } catch {
    // ignore storage quota errors
  }
}

function summarizeWorkflowRuns(runs) {
  // Keep latest run per unique workflow name
  const byWorkflow = new Map();
  for (const run of runs || []) {
    const key = run.name || run.path || String(run.workflow_id);
    if (!byWorkflow.has(key)) {
      const started = run.run_started_at ? Date.parse(run.run_started_at) : Date.parse(run.created_at);
      const updated = Date.parse(run.updated_at);
      const durationSec =
        Number.isFinite(started) && Number.isFinite(updated) && updated >= started
          ? Math.round((updated - started) / 1000)
          : null;

      byWorkflow.set(key, {
        id: run.id,
        name: run.name || 'Workflow',
        status: run.status, // queued | in_progress | completed
        conclusion: run.conclusion || null, // success | failure | cancelled | skipped | null
        branch: run.head_branch || '',
        sha: (run.head_sha || '').slice(0, 7),
        event: run.event || '',
        commitTitle: (run.display_title || '').trim(),
        htmlUrl: run.html_url,
        updatedAt: run.updated_at,
        durationSec,
      });
    }
  }
  return Array.from(byWorkflow.values());
}

function normalizeRelease(rel) {
  if (!rel || !rel.tag_name) return null;
  const assets = (rel.assets || [])
    .filter((a) => !/builder-debug\.yml$|\.blockmap$|^latest.*\.yml$/i.test(a.name || ''))
    .map((a) => ({
      name: a.name,
      size: a.size,
      downloadCount: a.download_count || 0,
      downloadUrl: a.browser_download_url,
    }));

  const totalDownloads = (rel.assets || []).reduce((sum, a) => sum + (a.download_count || 0), 0);

  return {
    tagName: rel.tag_name,
    name: rel.name || rel.tag_name,
    publishedAt: rel.published_at || rel.created_at,
    htmlUrl: rel.html_url,
    prerelease: Boolean(rel.prerelease),
    body: rel.body || '',
    totalDownloads,
    assets,
  };
}

/**
 * Queries live GitHub REST API for all active org repositories, workflow runs, and latest releases.
 * Automatically excludes meta repos (`.github` and `HELIX-Origin-Dev.github.io`).
 */
export async function fetchLiveOrgStatus({ force = false, signal } = {}) {
  if (!force) {
    const cached = readClientCache();
    if (cached) return { ...cached, source: 'cache' };
  }

  const org = PORTAL_CONFIG.orgLogin;
  const { data: rawRepos, rateLimit: lastRateLimit } = await fetchJson(
    `${API_BASE}/orgs/${encodeURIComponent(org)}/repos?type=public&sort=updated&per_page=100`,
    signal
  );

  let latestRate = lastRateLimit;

  const activeRepos = (rawRepos || []).filter(
    (r) => !isExcludedRepo(r.name) && !r.archived && !r.disabled
  );

  const enriched = await Promise.all(
    activeRepos.map(async (repo) => {
      const meta = PORTAL_CONFIG.repoMeta[repo.name] || {};
      let workflows = [];
      let latestRelease = null;

      try {
        const runsRes = await fetchJson(
          `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/actions/runs?per_page=15`,
          signal
        );
        latestRate = runsRes.rateLimit;
        workflows = summarizeWorkflowRuns(runsRes.data?.workflow_runs || []);
      } catch {
        workflows = [];
      }

      try {
        const relRes = await fetchJson(
          `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/releases/latest`,
          signal
        );
        latestRate = relRes.rateLimit;
        latestRelease = normalizeRelease(relRes.data);
      } catch {
        // Fallback: check recent non-draft releases if latest is a prerelease
        try {
          const allRels = await fetchJson(
            `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/releases?per_page=3`,
            signal
          );
          latestRate = allRels.rateLimit;
          const firstPub = (allRels.data || []).find((x) => !x.draft);
          latestRelease = normalizeRelease(firstPub);
        } catch {
          latestRelease = null;
        }
      }

      const docsUrl =
        meta.docsUrl ||
        (repo.homepage && /^https?:\/\//i.test(repo.homepage) ? repo.homepage : '') ||
        (repo.has_pages ? `https://${repo.name}.${PORTAL_CONFIG.wildcardDocsBase}/` : '');

      return {
        name: repo.name,
        displayName: meta.displayName || repo.name,
        fullName: repo.full_name,
        description: repo.description || meta.fallbackDescription || 'Open-source project by HELIX Origin.',
        category: meta.category || 'Open-Source Project',
        featured: Boolean(meta.featured),
        icon: meta.icon || null,
        previewImage: meta.previewImage || null,
        platforms: meta.platforms || [],
        htmlUrl: repo.html_url,
        docsUrl,
        docsTitle: meta.docsTitle || 'Documentation',
        language: repo.language || 'Unknown',
        license: repo.license?.spdx_id || '',
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        openIssues: repo.open_issues_count || 0,
        defaultBranch: repo.default_branch || 'main',
        updatedAt: repo.pushed_at || repo.updated_at,
        topics: Array.isArray(repo.topics) && repo.topics.length ? repo.topics : meta.topics || [],
        workflows,
        latestRelease,
      };
    })
  );

  // Sort featured repos first, then stars, then recently pushed
  enriched.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0);
  });

  const payload = {
    generatedAt: new Date().toISOString(),
    org: PORTAL_CONFIG.orgLogin,
    orgDisplayName: PORTAL_CONFIG.orgDisplayName,
    source: 'live',
    rateLimit: latestRate,
    repos: enriched,
  };

  writeClientCache(payload);
  return payload;
}
