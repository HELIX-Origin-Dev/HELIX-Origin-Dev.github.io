/**
 * Dual-Source Read-Only Public GitHub Data Service
 * 1. Instant hydration from automated static snapshot (./data/status.json)
 * 2. Live client-side public GitHub REST API refresh with smart localStorage TTL caching
 * 3. Live upstream GitHub Platform status via githubstatus.com
 */

import { PORTAL_CONFIG } from './config.js';

const CACHE_KEY = 'helix_portal_live_cache_v1';

const readmeMemoryCache = new Map();

let rateLimitState = {
  remaining: null,
  limit: null,
  resetAt: null,
};

export function clearLiveCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
  readmeMemoryCache.clear();
}

export function getRateLimitState() {
  return { ...rateLimitState };
}

function buildGitHubHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function ghFetchJson(url) {
  const res = await fetch(url, { headers: buildGitHubHeaders() });
  const remaining = res.headers.get('x-ratelimit-remaining');
  const limit = res.headers.get('x-ratelimit-limit');
  const reset = res.headers.get('x-ratelimit-reset');

  if (remaining !== null && limit !== null) {
    rateLimitState = {
      remaining: Number(remaining),
      limit: Number(limit),
      resetAt: reset ? Number(reset) * 1000 : null,
    };
  }

  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status} (${url})`);
    err.status = res.status;
    err.rateLimited = res.status === 403 && rateLimitState.remaining === 0;
    throw err;
  }

  return res.json();
}

function readCachedLiveData() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.syncedAt || !Array.isArray(parsed.repos)) return null;
    const age = Date.now() - new Date(parsed.syncedAt).getTime();
    return { data: parsed, fresh: age < PORTAL_CONFIG.liveCacheTtlMs, age };
  } catch {
    return null;
  }
}

function writeCachedLiveData(payload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota exceeded
  }
}

export function classifyCiState(runs) {
  if (!Array.isArray(runs) || runs.length === 0) {
    return { state: 'none', label: 'No CI', tone: 'neutral', latest: null };
  }
  const latest = runs[0];
  if (latest.status === 'in_progress' || latest.status === 'queued' || latest.status === 'waiting') {
    return { state: 'running', label: 'Running', tone: 'info', latest };
  }
  switch (latest.conclusion) {
    case 'success':
      return { state: 'passing', label: 'Passing', tone: 'ok', latest };
    case 'failure':
    case 'timed_out':
    case 'startup_failure':
      return { state: 'failing', label: 'Failing', tone: 'err', latest };
    case 'cancelled':
    case 'skipped':
    case 'neutral':
      return { state: 'warn', label: latest.conclusion === 'cancelled' ? 'Cancelled' : 'Neutral', tone: 'warn', latest };
    default:
      return { state: 'warn', label: latest.conclusion || latest.status || 'Unknown', tone: 'warn', latest };
  }
}

function normalizeUrl(url) {
  if (!url) return '';
  const clean = String(url).trim();
  if (!clean) return '';
  if (clean.startsWith('http://') && clean.includes(PORTAL_CONFIG.domain)) {
    return clean.replace(/^http:\/\//i, 'https://');
  }
  return clean;
}

function isExcludedRepo(name) {
  const excluded = Array.isArray(PORTAL_CONFIG.excludedRepos) ? PORTAL_CONFIG.excludedRepos : [];
  const lower = String(name || '').toLowerCase();
  return excluded.some((item) => String(item).toLowerCase() === lower);
}

function isExcludedEvent(ev) {
  const full = String(ev?.repo || '').toLowerCase();
  const shortName = full.includes('/') ? full.split('/').pop() : full;
  return isExcludedRepo(shortName);
}

export function enrichDataset(rawData, sourceLabel = 'Snapshot') {
  const orgRaw = rawData?.org || {};
  const rawRepos = (Array.isArray(rawData?.repos) ? rawData.repos : []).filter((r) => !isExcludedRepo(r?.name));
  const rawEvents = (Array.isArray(rawData?.events) ? rawData.events : []).filter((ev) => !isExcludedEvent(ev));

  const repos = rawRepos.map((repo) => {
    const curated = PORTAL_CONFIG.repoMeta[repo.name] || {};
    const ciRuns = Array.isArray(repo.ciRuns) ? repo.ciRuns : [];
    const releases = Array.isArray(repo.releases) ? repo.releases : [];
    const ci = classifyCiState(ciRuns);
    const docsUrl = normalizeUrl(repo.homepage || repo.pagesUrl || '');
    const mergedTopics = Array.from(
      new Set([...(Array.isArray(repo.topics) ? repo.topics : []), ...(curated.topics || [])])
    );
    const docsHealth =
      repo.docsHealth && normalizeUrl(repo.docsHealth.url) === docsUrl ? repo.docsHealth : null;

    return {
      ...repo,
      description: repo.description || curated.fallbackDescription || 'Open-source repository maintained by HELIX Origin.',
      category: curated.category || (repo.fork ? 'Upstream Fork' : 'Repository'),
      featured: Boolean(curated.featured),
      icon: curated.icon || '',
      docsTitle: curated.docsTitle || repo.name,
      docsUrl,
      hasDocsPortal: Boolean(docsUrl && !repo.fork && (repo.has_pages || docsUrl.includes(PORTAL_CONFIG.domain))),
      topics: mergedTopics,
      ciRuns,
      ci,
      releases,
      latestRelease: releases[0] || repo.latestRelease || null,
      languages: repo.languages || (repo.language ? { [repo.language]: 1 } : {}),
      docsHealth,
    };
  });

  // Aggregate releases across all repos sorted newest first
  const allReleases = repos
    .flatMap((repo) =>
      (repo.releases || []).map((rel) => ({
        ...rel,
        repoName: repo.name,
        repoUrl: repo.html_url,
      }))
    )
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0));

  // Aggregate language bytes across non-fork repos (fallback to all if none)
  const originalRepos = repos.filter((r) => !r.fork && !r.archived);
  const langSourceRepos = originalRepos.length ? originalRepos : repos;
  const languageTotals = {};
  for (const repo of langSourceRepos) {
    for (const [lang, bytes] of Object.entries(repo.languages || {})) {
      languageTotals[lang] = (languageTotals[lang] || 0) + Number(bytes || 0);
    }
  }

  // Compute overall operational health across active non-fork repos
  const evaluatedRepos = originalRepos.filter((r) => r.ci.state !== 'none');
  const passingCount = evaluatedRepos.filter((r) => r.ci.state === 'passing').length;
  const failingCount = evaluatedRepos.filter((r) => r.ci.state === 'failing').length;
  const runningCount = evaluatedRepos.filter((r) => r.ci.state === 'running').length;

  let overallStatus = {
    level: 'ok',
    label: 'All Systems Operational',
    detail:
      evaluatedRepos.length > 0
        ? `${passingCount}/${evaluatedRepos.length} active repository CI pipelines passing with live release & documentation endpoints.`
        : 'All monitored repositories are active and synchronized.',
  };

  if (failingCount > 0 && failingCount >= evaluatedRepos.length) {
    overallStatus = {
      level: 'err',
      label: 'CI Outage Detected',
      detail: `${failingCount} of ${evaluatedRepos.length} active repositories currently report failing CI runs.`,
    };
  } else if (failingCount > 0) {
    overallStatus = {
      level: 'warn',
      label: 'Partial CI Degradation',
      detail: `${failingCount} repository pipeline needs attention; ${passingCount}/${evaluatedRepos.length} passing.`,
    };
  } else if (runningCount > 0) {
    overallStatus = {
      level: 'info',
      label: 'CI Pipelines Running',
      detail: `${runningCount} workflow(s) currently in progress across active repositories.`,
    };
  }

  return {
    source: sourceLabel,
    syncedAt: rawData?.syncedAt || new Date().toISOString(),
    org: {
      login: orgRaw.login || PORTAL_CONFIG.orgLogin,
      displayName: PORTAL_CONFIG.displayName,
      avatar_url: orgRaw.avatar_url || 'assets/img/favicon.svg',
      html_url: orgRaw.html_url || PORTAL_CONFIG.orgUrl,
      location: orgRaw.location || 'United States of America',
      created_at: orgRaw.created_at || '2026-11-26T03:39:24Z',
      public_repos: orgRaw.public_repos ?? repos.length,
      followers: orgRaw.followers ?? 0,
    },
    repos,
    originalRepos,
    allReleases,
    events: rawEvents,
    discussions: Array.isArray(rawData?.discussions) ? rawData.discussions : [],
    languageTotals,
    health: {
      ...overallStatus,
      evaluatedCount: evaluatedRepos.length,
      passingCount,
      failingCount,
      runningCount,
      passRate: evaluatedRepos.length ? Math.round((passingCount / evaluatedRepos.length) * 100) : 100,
    },
  };
}

export async function loadInitialSnapshot() {
  const cached = readCachedLiveData();
  if (cached && cached.fresh) {
    return {
      dataset: enrichDataset(cached.data, 'Live API (Cached)'),
      needsLiveRefresh: false,
    };
  }

  try {
    const res = await fetch(`${PORTAL_CONFIG.snapshotUrl}?t=${Math.floor(Date.now() / 60000)}`);
    if (res.ok) {
      const json = await res.json();
      return {
        dataset: enrichDataset(json, 'Snapshot'),
        needsLiveRefresh: true,
      };
    }
  } catch {
    // Fall back to live fetch below
  }

  if (cached) {
    return {
      dataset: enrichDataset(cached.data, 'Cached Fallback'),
      needsLiveRefresh: true,
    };
  }

  return { dataset: null, needsLiveRefresh: true };
}

function summarizeEventPayload(ev) {
  const p = ev.payload || {};
  switch (ev.type) {
    case 'PushEvent': {
      const branch = (p.ref || '').replace('refs/heads/', '');
      const count = p.size || (Array.isArray(p.commits) ? p.commits.length : 1);
      const msg = p.commits?.[0]?.message?.split('\n')[0] || `Updated branch ${branch || 'main'}`;
      return { action: `pushed ${count} commit${count === 1 ? '' : 's'} to ${branch || 'main'}`, summary: msg, category: 'push' };
    }
    case 'ReleaseEvent': {
      const tag = p.release?.tag_name || 'release';
      const title = p.release?.name || tag;
      return { action: `${p.action || 'published'} release ${tag}`, summary: title, category: 'release', url: p.release?.html_url };
    }
    case 'CreateEvent':
      return { action: `created ${p.ref_type || 'ref'} ${p.ref || ''}`.trim(), summary: p.description || '', category: 'ref' };
    case 'DeleteEvent':
      return { action: `deleted ${p.ref_type || 'ref'} ${p.ref || ''}`.trim(), summary: '', category: 'ref' };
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
    case 'WatchEvent':
      return { action: 'starred repository', summary: '', category: 'collab' };
    case 'ForkEvent':
      return { action: 'forked repository', summary: p.forkee?.full_name || '', category: 'collab' };
    default:
      return { action: ev.type.replace(/Event$/, '').toLowerCase(), summary: '', category: 'other' };
  }
}

export async function fetchLiveOrgData({ previousDataset = null } = {}) {
  const orgLogin = PORTAL_CONFIG.orgLogin;
  const base = 'https://api.github.com';

  const [orgRes, reposRes, eventsRes] = await Promise.all([
    ghFetchJson(`${base}/orgs/${orgLogin}`),
    ghFetchJson(`${base}/orgs/${orgLogin}/repos?per_page=100&sort=pushed`),
    ghFetchJson(`${base}/orgs/${orgLogin}/events?per_page=30`).catch(() => []),
  ]);

  // Preserve previous docsHealth probes if snapshot had them
  const prevByName = new Map((previousDataset?.repos || []).map((r) => [r.name, r]));

  // Enrich active non-fork repos with CI runs, releases, and language bytes
  // Respect rate-limit: only fetch deep per-repo endpoints when quota permits
  const visibleRepos = reposRes.filter((r) => !isExcludedRepo(r?.name));
  const repos = await Promise.all(
    visibleRepos.map(async (repo) => {
      const prev = prevByName.get(repo.name);
      const shouldEnrichDeep = !repo.fork && !repo.archived && (rateLimitState.remaining === null || rateLimitState.remaining > 12);

      let ciRuns = prev?.ciRuns || [];
      let releases = prev?.releases || [];
      let languages = prev?.languages || (repo.language ? { [repo.language]: 1 } : {});

      if (shouldEnrichDeep) {
        const [runsData, relData, langData] = await Promise.all([
          ghFetchJson(`${base}/repos/${orgLogin}/${repo.name}/actions/runs?per_page=6`).catch(() => null),
          ghFetchJson(`${base}/repos/${orgLogin}/${repo.name}/releases?per_page=4`).catch(() => null),
          ghFetchJson(`${base}/repos/${orgLogin}/${repo.name}/languages`).catch(() => null),
        ]);

        if (runsData?.workflow_runs) {
          ciRuns = runsData.workflow_runs.map((run) => ({
            id: run.id,
            name: run.name,
            status: run.status,
            conclusion: run.conclusion,
            event: run.event,
            head_branch: run.head_branch,
            updated_at: run.updated_at,
            html_url: run.html_url,
          }));
        }

        if (Array.isArray(relData)) {
          releases = relData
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
        }

        if (langData && Object.keys(langData).length) {
          languages = langData;
        }
      }

      const nextDocsUrl = normalizeUrl(repo.homepage || prev?.pagesUrl || '');
      const docsHealth =
        prev?.docsHealth && normalizeUrl(prev.docsHealth.url) === nextDocsUrl ? prev.docsHealth : null;

      return {
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        description: repo.description || '',
        html_url: repo.html_url,
        homepage: repo.homepage || '',
        fork: Boolean(repo.fork),
        archived: Boolean(repo.archived),
        has_pages: Boolean(repo.has_pages),
        has_issues: Boolean(repo.has_issues),
        has_discussions: Boolean(repo.has_discussions),
        language: repo.language,
        languages,
        stargazers_count: repo.stargazers_count || 0,
        forks_count: repo.forks_count || 0,
        open_issues_count: repo.open_issues_count || 0,
        default_branch: repo.default_branch || 'main',
        license: repo.license ? { key: repo.license.key, spdx_id: repo.license.spdx_id, name: repo.license.name } : null,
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
    .filter((ev) => !isExcludedEvent({ repo: ev.repo?.name }))
    .slice(0, 25)
    .map((ev) => {
    const details = summarizeEventPayload(ev);
    return {
      id: ev.id,
      type: ev.type,
      repo: ev.repo?.name || '',
      actor: ev.actor?.login || 'github',
      actor_avatar: ev.actor?.avatar_url || '',
      created_at: ev.created_at,
      ...details,
    };
  });

  const payload = {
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
    discussions: Array.isArray(previousDataset?.discussions) ? previousDataset.discussions : [],
  };

  writeCachedLiveData(payload);
  return enrichDataset(payload, 'Live GitHub API');
}

export async function fetchGitHubPlatformStatus() {
  try {
    const res = await fetch('https://www.githubstatus.com/api/v2/summary.json');
    if (!res.ok) throw new Error('status unavailable');
    const data = await res.json();
    const indicator = data?.status?.indicator || 'none';
    const description = data?.status?.description || 'All Systems Operational';
    const tone =
      indicator === 'none' ? 'ok' : indicator === 'minor' ? 'warn' : indicator === 'major' || indicator === 'critical' ? 'err' : 'info';
    return { indicator, description, tone };
  } catch {
    return { indicator: 'unknown', description: 'Check githubstatus.com', tone: 'neutral' };
  }
}

export async function fetchRepoReadme(repoName, defaultBranch = 'main') {
  const cacheKey = `${repoName}@${defaultBranch}`;
  if (readmeMemoryCache.has(cacheKey)) {
    return readmeMemoryCache.get(cacheKey);
  }
  const branch = defaultBranch || 'main';
  const url = `https://raw.githubusercontent.com/${PORTAL_CONFIG.orgLogin}/${encodeURIComponent(repoName)}/${encodeURIComponent(branch)}/README.md`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`README fetch ${res.status}`);
  }
  const text = await res.text();
  readmeMemoryCache.set(cacheKey, text);
  return text;
}
