import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTAL_CONFIG } from '../assets/js/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'status.json');

const TOKEN = process.env.GH_TOKEN || process.env.PAT_TOKEN || process.env.GITHUB_TOKEN || '';
const API_BASE = 'https://api.github.com';
const EXCLUDED = new Set(PORTAL_CONFIG.excludedRepos.map((r) => r.toLowerCase()));

async function ghGet(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'HELIX-Origin-Portal-Status/1.0',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

function summarizeRuns(runs) {
  const byWf = new Map();
  for (const run of runs || []) {
    const key = run.name || run.path || String(run.workflow_id);
    if (!byWf.has(key)) {
      const started = run.run_started_at ? Date.parse(run.run_started_at) : Date.parse(run.created_at);
      const updated = Date.parse(run.updated_at);
      const durationSec =
        Number.isFinite(started) && Number.isFinite(updated) && updated >= started
          ? Math.round((updated - started) / 1000)
          : null;
      byWf.set(key, {
        id: run.id,
        name: run.name || 'Workflow',
        status: run.status,
        conclusion: run.conclusion || null,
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
  return Array.from(byWf.values());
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

async function main() {
  const org = PORTAL_CONFIG.orgLogin;
  const rawRepos = await ghGet(`${API_BASE}/orgs/${encodeURIComponent(org)}/repos?type=public&sort=updated&per_page=100`);

  const active = (rawRepos || []).filter(
    (r) => !EXCLUDED.has(String(r.name).toLowerCase()) && !r.archived && !r.disabled
  );

  const repos = [];
  for (const repo of active) {
    const meta = PORTAL_CONFIG.repoMeta[repo.name] || {};
    let workflows = [];
    let latestRelease = null;

    try {
      const runs = await ghGet(
        `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/actions/runs?per_page=15`
      );
      workflows = summarizeRuns(runs.workflow_runs || []);
    } catch {
      workflows = [];
    }

    try {
      const rel = await ghGet(
        `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/releases/latest`
      );
      latestRelease = normalizeRelease(rel);
    } catch {
      try {
        const rels = await ghGet(
          `${API_BASE}/repos/${encodeURIComponent(org)}/${encodeURIComponent(repo.name)}/releases?per_page=3`
        );
        const firstPub = (rels || []).find((x) => !x.draft);
        latestRelease = normalizeRelease(firstPub);
      } catch {
        latestRelease = null;
      }
    }

    const docsUrl =
      meta.docsUrl ||
      (repo.homepage && /^https?:\/\//i.test(repo.homepage) ? repo.homepage : '') ||
      (repo.has_pages ? `https://${repo.name}.${PORTAL_CONFIG.wildcardDocsBase}/` : '');

    repos.push({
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
    });
  }

  repos.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0);
  });

  const excludedHealthHosts = new Set((PORTAL_CONFIG.excludedHealthHosts || []).map((h) => h.toLowerCase()));
  let domainHealth = null;
  if (PORTAL_CONFIG.healthWorkerUrl) {
    try {
      const hRes = await fetch(PORTAL_CONFIG.healthWorkerUrl, {
        headers: { Accept: 'application/json', 'User-Agent': 'HELIX-Origin-Portal-Status/1.0' },
        signal: AbortSignal.timeout(10000),
      });
      const hData = await hRes.json();
      if (hData && Array.isArray(hData.sites)) {
        domainHealth = {
          ...hData,
          sites: hData.sites.filter((s) => !excludedHealthHosts.has(String(s.host || '').toLowerCase())),
        };
      }
    } catch {
      domainHealth = null;
    }
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    org: PORTAL_CONFIG.orgLogin,
    orgDisplayName: PORTAL_CONFIG.orgDisplayName,
    domainHealth,
    repos,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Wrote data/status.json (${repos.length} active repo(s)).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
