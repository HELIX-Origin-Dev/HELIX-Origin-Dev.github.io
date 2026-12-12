import { LANGUAGE_COLORS, PORTAL_CONFIG } from './config.js';
import { getClientOs, pickReleaseAsset } from './api.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function safeExternalLink(href, className, text) {
  const a = el('a', className, text);
  if (typeof href === 'string' && /^https?:\/\//i.test(href)) {
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  } else {
    a.href = '#';
  }
  return a;
}

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = n;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 2592000) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(iso).toISOString().slice(0, 10);
}

export function formatDuration(sec) {
  if (sec === null || sec === undefined) return '—';
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function classifyWorkflowStatus(run) {
  if (!run) return { tone: 'neutral', label: 'No Runs' };
  if (run.status === 'in_progress' || run.status === 'queued' || run.status === 'waiting') {
    return { tone: 'warn', label: run.status === 'queued' ? 'Queued' : 'Running' };
  }
  if (run.conclusion === 'success') return { tone: 'ok', label: 'Passing' };
  if (run.conclusion === 'failure' || run.conclusion === 'timed_out') return { tone: 'fail', label: 'Failing' };
  if (run.conclusion === 'cancelled') return { tone: 'warn', label: 'Cancelled' };
  return { tone: 'neutral', label: run.conclusion || run.status || 'Unknown' };
}

function summarizeRepoCI(repo) {
  const runs = repo.workflows || [];
  if (runs.length === 0) return { tone: 'neutral', label: 'No CI' };
  if (runs.some((r) => r.status === 'in_progress' || r.status === 'queued')) {
    return { tone: 'warn', label: 'CI Running' };
  }
  if (runs.some((r) => r.conclusion === 'failure' || r.conclusion === 'timed_out')) {
    return { tone: 'fail', label: 'CI Failing' };
  }
  if (runs.every((r) => r.conclusion === 'success' || r.conclusion === 'skipped')) {
    return { tone: 'ok', label: 'CI Passing' };
  }
  return { tone: 'neutral', label: 'CI Mixed' };
}

function buildStatusPill(tone, label) {
  const cls =
    tone === 'ok'
      ? 'status-pill is-ok'
      : tone === 'warn'
        ? 'status-pill is-warn'
        : tone === 'fail'
          ? 'status-pill is-fail'
          : 'status-pill';
  const pill = el('span', cls);
  pill.appendChild(el('span', 'status-dot'));
  pill.appendChild(document.createTextNode(label));
  return pill;
}

function classifyAssetOS(fileName) {
  const f = (fileName || '').toLowerCase();
  if (f.endsWith('-setup.exe')) return 'Windows Installer';
  if (f.endsWith('-portable.exe')) return 'Windows Portable';
  if (f.endsWith('.exe') || f.endsWith('.msi')) return 'Windows';
  if (f.endsWith('.dmg')) return 'macOS DMG';
  if (f.includes('mac') && f.endsWith('.zip')) return 'macOS ZIP';
  if (f.endsWith('.appimage')) return 'Linux AppImage';
  if (f.endsWith('.deb')) return 'Linux DEB';
  if (f.endsWith('.rpm')) return 'Linux RPM';
  if (f.endsWith('.apk')) return 'Android APK';
  return 'Package';
}

function getFilteredHealthSites(domainHealth) {
  const excludedHosts = new Set([
    ...(PORTAL_CONFIG.excludedHealthHosts || []).map((h) => h.toLowerCase()),
    String(window.location.hostname || '').toLowerCase(),
  ]);
  return (domainHealth?.sites || []).filter(
    (s) => !excludedHosts.has(String(s.host || '').toLowerCase())
  );
}

export function renderOrgHealthAndKpis(payload) {
  const repos = payload.repos || [];
  const allRuns = repos.flatMap((r) => r.workflows || []);
  const passingRuns = allRuns.filter((w) => w.conclusion === 'success').length;
  const failingRuns = allRuns.filter((w) => w.conclusion === 'failure' || w.conclusion === 'timed_out').length;
  const activeRuns = allRuns.filter((w) => w.status === 'in_progress' || w.status === 'queued').length;

  const sites = getFilteredHealthSites(payload.domainHealth);
  const unhealthyDomains = sites.filter((s) => !s.ok).length;

  const totalStars = repos.reduce((sum, r) => sum + (r.stars || 0), 0);
  const totalDownloads = repos.reduce((sum, r) => sum + (r.latestRelease?.totalDownloads || 0), 0);
  const latestRel = repos.map((r) => r.latestRelease).filter(Boolean)[0] || null;

  const tone =
    failingRuns > 0 || unhealthyDomains > 0
      ? 'fail'
      : activeRuns > 0
        ? 'warn'
        : allRuns.length > 0 || sites.length > 0
          ? 'ok'
          : '';

  let summary = 'Checking Status...';
  if (failingRuns > 0 || unhealthyDomains > 0) {
    const parts = [];
    if (unhealthyDomains > 0) {
      parts.push(`${unhealthyDomains} Domain${unhealthyDomains === 1 ? '' : 's'} Unhealthy`);
    }
    if (failingRuns > 0) {
      parts.push(`${failingRuns} Workflow${failingRuns === 1 ? '' : 's'} Failing`);
    }
    summary = parts.join(' • ');
  } else if (activeRuns > 0) {
    summary = `${activeRuns} Build Running`;
  } else if (allRuns.length > 0 || sites.length > 0) {
    summary = 'All Systems Operational';
  }

  // Header overall health indicator
  const headerPill = document.getElementById('org-health-pill');
  if (headerPill) {
    if (headerPill.classList.contains('status-icon-btn')) {
      headerPill.classList.remove('is-ok', 'is-warn', 'is-fail');
      if (tone) headerPill.classList.add(`is-${tone}`);
      const label = `System Status: ${summary}`;
      headerPill.title = label;
      headerPill.setAttribute('aria-label', label);
    } else {
      headerPill.className = tone ? `status-pill is-${tone}` : 'status-pill';
      headerPill.textContent = '';
      headerPill.appendChild(el('span', 'status-dot'));
      headerPill.appendChild(el('span', 'status-text-long', summary));
    }
  }

  // KPI strip
  const kpiWrap = document.getElementById('kpi-grid');
  if (kpiWrap) {
    kpiWrap.textContent = '';
    const items = [
      { label: 'Active Projects', value: String(repos.length), sub: 'Meta repos excluded' },
      {
        label: 'CI Workflows',
        value: allRuns.length ? `${passingRuns}/${allRuns.length}` : '—',
        sub: failingRuns ? `${failingRuns} need attention` : 'Passing latest runs',
      },
      {
        label: 'Latest Release',
        value: latestRel ? latestRel.tagName : '—',
        sub: latestRel ? formatRelativeTime(latestRel.publishedAt) : 'No releases yet',
      },
      { label: 'Release Downloads', value: totalDownloads.toLocaleString(), sub: 'Latest release assets' },
      { label: 'GitHub Stars', value: totalStars.toLocaleString(), sub: PORTAL_CONFIG.orgLogin },
    ];
    for (const item of items) {
      const card = el('div', 'kpi-card');
      card.appendChild(el('div', 'kpi-label', item.label));
      card.appendChild(el('div', 'kpi-value', item.value));
      card.appendChild(el('div', 'kpi-sub', item.sub));
      kpiWrap.appendChild(card);
    }
  }

  // Sync bar metadata
  const syncEl = document.getElementById('sync-meta-text');
  if (syncEl) {
    const srcLabel =
      payload.source === 'live'
        ? 'Live GitHub API'
        : payload.source === 'cache'
          ? 'Cached GitHub API'
          : 'Synced Snapshot';
    const rl =
      payload.rateLimit && payload.rateLimit.limit
        ? ` • API quota ${payload.rateLimit.remaining}/${payload.rateLimit.limit}`
        : '';
    syncEl.textContent = `${srcLabel} • Updated ${formatRelativeTime(payload.generatedAt)}${rl}`;
  }
}

export function renderStatusKpis(payload) {
  const kpiWrap = document.getElementById('status-kpi-grid');
  if (!kpiWrap) return;

  const repos = payload.repos || [];
  const allRuns = repos.flatMap((r) => r.workflows || []);
  const passingRuns = allRuns.filter((w) => w.conclusion === 'success').length;
  const failingRuns = allRuns.filter((w) => w.conclusion === 'failure' || w.conclusion === 'timed_out').length;
  const activeRuns = allRuns.filter((w) => w.status === 'in_progress' || w.status === 'queued').length;

  const sites = getFilteredHealthSites(payload.domainHealth);
  const okSites = sites.filter((s) => s.ok).length;
  const unhealthySites = sites.length - okSites;
  const latencies = sites.map((s) => s.latencyMs).filter((ms) => typeof ms === 'number' && ms >= 0);
  const avgMs = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null;

  kpiWrap.textContent = '';
  const items = [
    {
      label: 'Domains Operational',
      value: sites.length ? `${okSites}/${sites.length}` : '—',
      sub: unhealthySites ? `${unhealthySites} unhealthy` : sites.length ? 'All endpoints healthy' : 'Waiting on worker',
    },
    {
      label: 'CI Workflows Passing',
      value: allRuns.length ? `${passingRuns}/${allRuns.length}` : '—',
      sub: failingRuns ? `${failingRuns} need attention` : 'Latest workflow runs',
    },
    {
      label: 'Active Runs',
      value: String(activeRuns),
      sub: activeRuns ? 'Currently queued or running' : 'Idle across org',
    },
    {
      label: 'Avg Edge Latency',
      value: avgMs !== null ? `${avgMs} ms` : '—',
      sub: sites.length ? 'Measured from Cloudflare edge' : 'Waiting on edge telemetry',
    },
  ];
  for (const item of items) {
    const card = el('div', 'kpi-card');
    card.appendChild(el('div', 'kpi-label', item.label));
    card.appendChild(el('div', 'kpi-value', item.value));
    card.appendChild(el('div', 'kpi-sub', item.sub));
    kpiWrap.appendChild(card);
  }
}

export function renderFeaturedSpotlight(repos, onOpenRelease, qaByProject = {}) {
  const container = document.getElementById('spotlight-container');
  const section = document.getElementById('spotlight-section');
  if (!container || !section) return;

  const metaOrder = Object.keys(PORTAL_CONFIG.repoMeta || {});
  const featured = repos
    .filter((r) => r.featured)
    .sort((a, b) => {
      const ia = metaOrder.indexOf(a.name);
      const ib = metaOrder.indexOf(b.name);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.displayName.localeCompare(b.displayName);
    });

  const list = featured.length > 0 ? featured : repos.slice(0, 1);
  if (list.length === 0) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  container.textContent = '';

  const grid = el('div', list.length === 1 ? 'spotlight-grid is-single' : 'spotlight-grid');

  for (const item of list) {
    const card = el('article', 'spotlight-card');

    if (item.previewImage) {
      const preview = el('div', 'spotlight-preview');
      const shot = el('img');
      shot.src = item.previewImage;
      shot.alt = `${item.displayName} preview`;
      shot.loading = 'lazy';
      preview.appendChild(shot);
      card.appendChild(preview);
    }

    const body = el('div', 'spotlight-body');
    const head = el('div', 'spotlight-head');
    if (item.icon) {
      const img = el('img', 'repo-icon');
      img.src = item.icon;
      img.alt = `${item.displayName} icon`;
      head.appendChild(img);
    }
    const titleCol = el('div');
    titleCol.appendChild(el('div', 'repo-category', `Flagship • ${item.category}`));
    titleCol.appendChild(el('h3', 'repo-name', item.displayName));
    head.appendChild(titleCol);
    body.appendChild(head);

    const badgeRow = el('div', 'tag-row');
    badgeRow.style.marginBottom = '12px';
    const ci = summarizeRepoCI(item);
    badgeRow.appendChild(buildStatusPill(ci.tone, ci.label));
    if (item.latestRelease) {
      badgeRow.appendChild(el('span', 'tag-pill is-accent', item.latestRelease.tagName));
    }
    for (const p of item.platforms || []) {
      badgeRow.appendChild(el('span', 'tag-pill', p));
    }
    body.appendChild(badgeRow);

    body.appendChild(el('p', 'repo-desc', item.description));

    const actions = el('div', 'repo-actions');
    actions.style.marginTop = 'auto';
    actions.style.paddingTop = '16px';
    if (item.latestRelease) {
      // OS-aware download: point straight at the right installer asset
      // (Windows setup .exe, macOS .dmg, Linux AppImage, Android .apk);
      // fall back to the release page when nothing matches.
      const pickedAsset = pickReleaseAsset(item.latestRelease.assets, getClientOs());
      const dlBtn = safeExternalLink(
        pickedAsset?.downloadUrl || item.latestRelease.htmlUrl,
        'btn btn-primary btn-sm',
        'Download'
      );
      if (pickedAsset) dlBtn.title = `Download ${pickedAsset.name} for your system`;
      actions.appendChild(dlBtn);
      const notesBtn = el('button', 'btn btn-sm', 'Release Notes');
      notesBtn.type = 'button';
      notesBtn.addEventListener('click', () => onOpenRelease(item));
      actions.appendChild(notesBtn);
    }
    if (item.docsUrl) {
      actions.appendChild(safeExternalLink(item.docsUrl, 'btn btn-sm', 'Docs'));
    }
    if (qaByProject[item.name]) {
      actions.appendChild(safeExternalLink(qaByProject[item.name].url, 'btn btn-sm', 'Q&A'));
    }
    actions.appendChild(safeExternalLink(item.htmlUrl, 'btn btn-sm btn-ghost', 'GitHub Repo'));
    body.appendChild(actions);

    card.appendChild(body);
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

export function renderRepoGrid(repos, onOpenRelease, qaByProject = {}) {
  const grid = document.getElementById('repo-grid');
  if (!grid) return;
  grid.textContent = '';

  if (repos.length === 0) {
    grid.appendChild(el('div', 'empty-box', 'No repositories match your current search or filter.'));
    return;
  }

  for (const repo of repos) {
    const card = el('article', 'repo-card');

    const top = el('div', 'repo-card-top');
    const ident = el('div', 'repo-ident');
    if (repo.icon) {
      const img = el('img', 'repo-icon');
      img.src = repo.icon;
      img.alt = `${repo.displayName} icon`;
      img.loading = 'lazy';
      ident.appendChild(img);
    }
    const nameWrap = el('div');
    nameWrap.appendChild(el('h3', 'repo-name', repo.displayName));
    nameWrap.appendChild(el('div', 'repo-category', repo.category));
    ident.appendChild(nameWrap);
    top.appendChild(ident);

    const ci = summarizeRepoCI(repo);
    top.appendChild(buildStatusPill(ci.tone, ci.label));
    card.appendChild(top);

    card.appendChild(el('p', 'repo-desc', repo.description));

    const tags = el('div', 'tag-row');
    if (repo.latestRelease) {
      tags.appendChild(el('span', 'tag-pill is-accent', repo.latestRelease.tagName));
    }
    for (const topic of (repo.topics || []).slice(0, 6)) {
      tags.appendChild(el('span', 'tag-pill', topic));
    }
    card.appendChild(tags);

    const metrics = el('div', 'repo-metrics');
    if (repo.language && repo.language !== 'Unknown') {
      const langSpan = el('span');
      const dot = el('span', 'lang-dot');
      dot.style.background = LANGUAGE_COLORS[repo.language] || '#94a3b8';
      langSpan.appendChild(dot);
      langSpan.appendChild(document.createTextNode(repo.language));
      metrics.appendChild(langSpan);
    }
    metrics.appendChild(el('span', '', `★ ${repo.stars}`));
    metrics.appendChild(el('span', '', `Forks ${repo.forks}`));
    if (repo.license) metrics.appendChild(el('span', '', repo.license));
    metrics.appendChild(el('span', '', `Updated ${formatRelativeTime(repo.updatedAt)}`));
    card.appendChild(metrics);

    const actions = el('div', 'repo-actions');
    actions.appendChild(safeExternalLink(repo.htmlUrl, 'btn btn-sm btn-primary', 'Repository'));
    if (repo.docsUrl) {
      actions.appendChild(safeExternalLink(repo.docsUrl, 'btn btn-sm', 'Docs'));
    }
    if (qaByProject[repo.name]) {
      actions.appendChild(safeExternalLink(qaByProject[repo.name].url, 'btn btn-sm', 'Q&A'));
    }
    if (repo.latestRelease) {
      const relBtn = el('button', 'btn btn-sm', `Release ${repo.latestRelease.tagName}`);
      relBtn.type = 'button';
      relBtn.addEventListener('click', () => onOpenRelease(repo));
      actions.appendChild(relBtn);
    }
    card.appendChild(actions);

    grid.appendChild(card);
  }
}

export function renderDomainHealth(domainHealth) {
  const tbody = document.getElementById('domain-health-tbody');
  const sub = document.getElementById('domain-health-sub');
  if (!tbody) return;
  tbody.textContent = '';

  const sites = getFilteredHealthSites(domainHealth);

  if (sub && domainHealth?.checkedAt) {
    const allOk = sites.length > 0 && sites.every((s) => s.ok);
    const stateLabel = allOk ? 'Operational' : domainHealth.status === 'ok' ? 'Operational' : domainHealth.status || 'Checked';
    sub.textContent = `Cloudflare Worker (${domainHealth.host || 'health.helix-origin.club'}) • Overall: ${stateLabel} • Checked ${formatRelativeTime(domainHealth.checkedAt)}`;
  }

  if (sites.length === 0) {
    const tr = el('tr');
    const td = el('td', '', 'No external project sites reported by health.helix-origin.club/health.');
    td.colSpan = 5;
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const site of sites) {
    const tr = el('tr');
    tr.appendChild(el('td', '', site.label || site.host));

    const tdHost = el('td');
    tdHost.appendChild(safeExternalLink(`https://${site.host}/`, 'ci-link mono', site.host));
    tr.appendChild(tdHost);

    const tdSt = el('td');
    tdSt.appendChild(buildStatusPill(site.ok ? 'ok' : 'fail', site.ok ? 'Operational' : 'Unhealthy'));
    tr.appendChild(tdSt);

    tr.appendChild(el('td', 'mono', site.status ? `HTTP ${site.status}` : 'ERR'));
    tr.appendChild(el('td', 'mono', typeof site.latencyMs === 'number' ? `${site.latencyMs} ms` : '—'));
    tbody.appendChild(tr);
  }
}

export function renderCIMatrix(repos) {
  const tbody = document.getElementById('ci-tbody');
  if (!tbody) return;
  tbody.textContent = '';

  const rows = [];
  for (const repo of repos) {
    for (const run of repo.workflows || []) {
      rows.push({ repo, run });
    }
  }

  rows.sort((a, b) => Date.parse(b.run.updatedAt || 0) - Date.parse(a.run.updatedAt || 0));

  if (rows.length === 0) {
    const tr = el('tr');
    const td = el('td', '', 'No GitHub Actions workflow runs found yet.');
    td.colSpan = 6;
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const { repo, run } of rows) {
    const tr = el('tr');

    const tdRepo = el('td');
    tdRepo.appendChild(safeExternalLink(repo.htmlUrl, 'ci-link', repo.displayName));
    tr.appendChild(tdRepo);

    const tdWf = el('td');
    tdWf.appendChild(safeExternalLink(run.htmlUrl, 'ci-link', run.name));
    if (run.commitTitle) {
      const sub = el('div', 'asset-meta', run.commitTitle);
      tdWf.appendChild(sub);
    }
    tr.appendChild(tdWf);

    const tdStatus = el('td');
    const st = classifyWorkflowStatus(run);
    tdStatus.appendChild(buildStatusPill(st.tone, st.label));
    tr.appendChild(tdStatus);

    tr.appendChild(el('td', 'mono', `${run.branch || 'main'} @ ${run.sha || '—'}`));
    tr.appendChild(el('td', 'mono', formatDuration(run.durationSec)));
    tr.appendChild(el('td', '', formatRelativeTime(run.updatedAt)));

    tbody.appendChild(tr);
  }
}

export function renderReleasesFeed(repos, onOpenRelease, announcementsByTitle = {}) {
  const list = document.getElementById('releases-list');
  if (!list) return;
  list.textContent = '';

  const withReleases = repos.filter((r) => r.latestRelease);
  if (withReleases.length === 0) {
    list.appendChild(el('div', 'empty-box', 'No published releases found yet.'));
    return;
  }

  for (const repo of withReleases) {
    const rel = repo.latestRelease;
    const card = el('article', 'release-card');

    const head = el('div', 'release-head');
    const left = el('div');
    left.appendChild(el('h3', 'repo-name', `${repo.displayName} ${rel.tagName}`));
    left.appendChild(
      el(
        'div',
        'asset-meta',
        `Published ${formatRelativeTime(rel.publishedAt)} • ${rel.totalDownloads.toLocaleString()} downloads`
      )
    );
    head.appendChild(left);

    const right = el('div', 'repo-actions');
    const notesBtn = el('button', 'btn btn-sm', 'View Release Notes');
    notesBtn.type = 'button';
    notesBtn.addEventListener('click', () => onOpenRelease(repo));
    right.appendChild(notesBtn);
    const announcementThread = announcementsByTitle[rel.name];
    if (announcementThread) {
      const discBtn = safeExternalLink(announcementThread.url, 'btn btn-sm', 'Discussion');
      discBtn.title = `${announcementThread.commentCount || 0} comment(s) on this release`;
      right.appendChild(discBtn);
    }
    right.appendChild(safeExternalLink(rel.htmlUrl, 'btn btn-sm btn-primary', 'Open on GitHub'));
    head.appendChild(right);
    card.appendChild(head);

    if (rel.assets && rel.assets.length > 0) {
      const grid = el('div', 'asset-grid');
      for (const asset of rel.assets) {
        const pill = safeExternalLink(asset.downloadUrl, 'asset-pill');
        const info = el('div');
        info.appendChild(el('div', 'asset-os', classifyAssetOS(asset.name)));
        info.appendChild(el('div', 'asset-meta mono', asset.name));
        pill.appendChild(info);

        const sizeWrap = el('div', 'asset-meta mono', formatBytes(asset.size));
        pill.appendChild(sizeWrap);
        grid.appendChild(pill);
      }
      card.appendChild(grid);
    }

    list.appendChild(card);
  }
}

export function openReleaseModal(repo) {
  const backdrop = document.getElementById('release-modal');
  const title = document.getElementById('release-modal-title');
  const body = document.getElementById('release-modal-body');
  const link = document.getElementById('release-modal-link');
  if (!backdrop || !title || !body || !link || !repo?.latestRelease) return;

  const rel = repo.latestRelease;
  title.textContent = `${repo.displayName} ${rel.tagName}`;
  link.href = /^https?:\/\//i.test(rel.htmlUrl) ? rel.htmlUrl : '#';
  body.textContent = '';

  const pre = el('pre', 'release-notes-pre', rel.body || 'No release notes body published.');
  body.appendChild(pre);

  backdrop.classList.add('is-open');
  backdrop.setAttribute('aria-hidden', 'false');
}

function buildRolePill(role) {
  return el('span', 'role-badge', role);
}

/**
 * Renders the Community Discussions section from generated
 * data/discussions.json: one card per project Q&A thread with the
 * latest activity and the author's server-resolved role pill.
 * Posting happens on GitHub (each card links to its thread).
 */
export function renderDiscussions(data) {
  const host = document.getElementById('discussions-threads');
  if (!host) return;
  host.textContent = '';

  const qaThreads = data?.threads?.qa || [];
  if (!qaThreads.length) {
    const empty = el('div', 'empty-box');
    empty.appendChild(document.createTextNode('Per-project Q&A threads are being seeded — check back shortly, or join the conversation on '));
    empty.appendChild(safeExternalLink('https://github.com/HELIX-Origin-Dev/.github/discussions', '', 'GitHub Discussions'));
    empty.appendChild(document.createTextNode('.'));
    host.appendChild(empty);
    return;
  }

  const grid = el('div', 'discussions-grid');
  for (const thread of qaThreads) {
    const card = el('article', 'discussion-card');

    const head = el('div', 'discussion-head');
    const titleLink = safeExternalLink(thread.url, 'discussion-title', thread.title);
    head.appendChild(titleLink);
    head.appendChild(el('span', 'disc-count', `${thread.commentCount || 0} comment${thread.commentCount === 1 ? '' : 's'}`));
    card.appendChild(head);

    if (thread.latestComment) {
      const lc = thread.latestComment;
      card.appendChild(el('p', 'disc-excerpt', lc.excerpt || ''));
      const meta = el('div', 'disc-meta');
      meta.appendChild(document.createTextNode(`Latest by @${lc.author} `));
      if (lc.role) meta.appendChild(buildRolePill(lc.role));
      meta.appendChild(document.createTextNode(` · ${formatRelativeTime(lc.createdAt)}`));
      card.appendChild(meta);
    } else {
      card.appendChild(el('p', 'disc-meta', 'No comments yet — ask the first question.'));
    }

    card.appendChild(safeExternalLink(thread.url, 'btn btn-sm', 'Open discussion'));
    grid.appendChild(card);
  }
  host.appendChild(grid);
}

export function closeReleaseModal() {
  const backdrop = document.getElementById('release-modal');
  if (!backdrop) return;
  backdrop.classList.remove('is-open');
  backdrop.setAttribute('aria-hidden', 'true');
}
