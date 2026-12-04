/**
 * HELIX Origin — Modular UI Renderers
 */

import { PORTAL_CONFIG, getLanguageColor } from './config.js';
import { escapeHtml, renderMarkdown } from './markdown.js';

export function formatRelativeTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function renderRepoAvatar(repo, size = 'md') {
  if (!repo?.icon) return '';
  return `<img src="${escapeHtml(repo.icon)}" alt="" class="repo-avatar repo-avatar--${size}" loading="lazy">`;
}

export function showToast(message, tone = 'info') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 3200);
}

export function renderAnnouncements(announcements = []) {
  const slot = document.getElementById('announcement-slot');
  if (!slot) return;
  const active = Array.isArray(announcements) ? announcements : [];
  if (active.length === 0) {
    slot.hidden = true;
    slot.innerHTML = '';
    return;
  }
  const item = active[0];
  const level = item.level || 'info';
  slot.hidden = false;
  slot.innerHTML = `
    <div class="container">
      <div class="announcement-bar announcement-bar--${escapeHtml(level)}">
        <div>
          <strong>${escapeHtml(item.title || 'Notice')}:</strong>
          <span>${escapeHtml(item.message || '')}</span>
        </div>
        ${
          item.url
            ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="link-inline">Details →</a>`
            : ''
        }
      </div>
    </div>
  `;
}

export function renderHeaderAndTelemetry(dataset, rateLimit, platformStatus) {
  if (!dataset) return;
  const { org, health, source, syncedAt } = dataset;

  // Brand & Org Identity (Always use official brand name)
  const avatar = document.getElementById('org-avatar');
  if (avatar && org.avatar_url) {
    avatar.src = org.avatar_url;
  }
  const handleEl = document.getElementById('org-handle');
  if (handleEl) handleEl.textContent = `@${org.login}`;

  const nameEl = document.getElementById('org-display-name');
  if (nameEl) nameEl.textContent = org.displayName;

  const taglineEl = document.getElementById('org-tagline');
  if (taglineEl) taglineEl.textContent = PORTAL_CONFIG.tagline;

  const locEl = document.getElementById('org-location');
  if (locEl && org.location) locEl.textContent = org.location;

  const createdEl = document.getElementById('org-created');
  if (createdEl && org.created_at) {
    const dt = new Date(org.created_at);
    createdEl.textContent = `Active since ${dt.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`;
  }

  // Global Topbar Status Pill
  const pill = document.getElementById('global-status-pill');
  if (pill) {
    pill.className = `status-pill status-pill--${health.level}`;
    pill.innerHTML = `
      <span class="status-dot" aria-hidden="true"></span>
      <span class="status-pill-label">${escapeHtml(health.label)}</span>
    `;
  }

  // Telemetry Card
  const tHead = document.getElementById('telemetry-status-heading');
  if (tHead) tHead.textContent = health.label;

  const tDetail = document.getElementById('telemetry-status-detail');
  if (tDetail) tDetail.textContent = health.detail;

  const srcBadge = document.getElementById('data-source-badge');
  if (srcBadge) {
    const tone = source.includes('Live') ? 'ok' : 'info';
    srcBadge.className = `badge badge--${tone}`;
    srcBadge.textContent = source;
  }

  const syncEl = document.getElementById('last-synced-time');
  if (syncEl) {
    syncEl.textContent = formatRelativeTime(syncedAt);
    syncEl.title = new Date(syncedAt).toLocaleString();
  }

  const platEl = document.getElementById('github-platform-status');
  if (platEl && platformStatus) {
    platEl.innerHTML = `
      <span class="status-dot status-dot--${escapeHtml(platformStatus.tone)}"></span>
      <span>${escapeHtml(platformStatus.description)}</span>
    `;
  }
}

export function renderKpis(dataset) {
  const grid = document.getElementById('kpi-grid');
  if (!grid || !dataset) return;

  const totalRepos = dataset.repos.length;
  const originalCount = dataset.originalRepos.length;
  const forkCount = totalRepos - originalCount;
  const totalReleases = dataset.allReleases.length;
  const latestRel = dataset.allReleases[0];
  const docsCount = dataset.repos.filter((r) => r.hasDocsPortal).length;
  const openIssues = dataset.originalRepos.reduce((sum, r) => sum + (r.open_issues_count || 0), 0);
  const stars = dataset.repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const forks = dataset.repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  const ciTone =
    dataset.health.passRate === 100
      ? 'kpi-value--ok'
      : dataset.health.passRate >= 70
      ? 'kpi-value--warn'
      : 'kpi-value--err';

  const cards = [
    {
      label: 'CI Health',
      value: `${dataset.health.passRate}%`,
      valueClass: ciTone,
      sub: `${dataset.health.passingCount}/${dataset.health.evaluatedCount || 0} pipelines passing`,
    },
    {
      label: 'Public Repositories',
      value: String(totalRepos),
      sub: `${originalCount} original · ${forkCount} fork${forkCount === 1 ? '' : 's'}`,
    },
    {
      label: 'Published Releases',
      value: String(totalReleases),
      sub: latestRel ? `Latest: ${latestRel.tag_name} (${formatRelativeTime(latestRel.published_at)})` : 'No releases yet',
    },
    {
      label: 'Docs Portals',
      value: String(docsCount),
      sub: `Live on *.${PORTAL_CONFIG.domain}`,
    },
    {
      label: 'Open Issues & PRs',
      value: String(openIssues),
      sub: openIssues === 0 ? 'Zero backlog across flagship repos' : 'Active triage queue',
    },
    {
      label: 'Community Signals',
      value: `${stars} ★`,
      sub: `${forks} fork${forks === 1 ? '' : 's'} · ${dataset.events.length} recent events`,
    },
  ];

  grid.innerHTML = cards
    .map(
      (c) => `
      <div class="kpi-card">
        <span class="kpi-label">${escapeHtml(c.label)}</span>
        <strong class="kpi-value ${c.valueClass || ''}">${escapeHtml(c.value)}</strong>
        <span class="kpi-sub">${escapeHtml(c.sub)}</span>
      </div>
    `
    )
    .join('');
}

export function renderLanguageFootprint(dataset) {
  const bar = document.getElementById('org-lang-bar');
  const legend = document.getElementById('org-lang-legend');
  if (!bar || !legend || !dataset) return;

  const entries = Object.entries(dataset.languageTotals || {})
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1]);

  const total = entries.reduce((sum, [, b]) => sum + b, 0);
  if (!total) {
    bar.innerHTML = '';
    legend.innerHTML = '<span class="panel-hint">No language metrics available yet.</span>';
    return;
  }

  bar.innerHTML = entries
    .map(([lang, bytes]) => {
      const pct = (bytes / total) * 100;
      return `<div class="lang-bar-seg" data-lang-filter="${escapeHtml(lang)}" style="width:${pct.toFixed(2)}%;background:${getLanguageColor(lang)}" title="${escapeHtml(lang)}: ${pct.toFixed(1)}%"></div>`;
    })
    .join('');

  legend.innerHTML = entries
    .map(([lang, bytes]) => {
      const pct = ((bytes / total) * 100).toFixed(1);
      return `
        <button type="button" class="lang-legend-btn" data-lang-filter="${escapeHtml(lang)}">
          <span class="lang-dot" style="background:${getLanguageColor(lang)}"></span>
          <span>${escapeHtml(lang)}</span>
          <span class="mono" style="opacity:0.75">${pct}%</span>
        </button>
      `;
    })
    .join('');
}

function renderCiSparkline(runs) {
  if (!runs || runs.length === 0) {
    return '<span class="repo-cell-sub mono">—</span>';
  }
  const slice = runs.slice(0, 5).reverse();
  return `
    <div class="ci-sparkline" title="Most recent ${slice.length} workflow runs (oldest → newest)">
      ${slice
        .map((run) => {
          let tone = 'neutral';
          if (run.status === 'in_progress' || run.status === 'queued') tone = 'info';
          else if (run.conclusion === 'success') tone = 'ok';
          else if (run.conclusion === 'failure' || run.conclusion === 'timed_out') tone = 'err';
          else if (run.conclusion) tone = 'warn';
          const tip = `${run.name}: ${run.conclusion || run.status} (${formatRelativeTime(run.updated_at)})`;
          return `<a href="${escapeHtml(run.html_url)}" target="_blank" rel="noopener noreferrer" class="ci-spark-bar ci-spark-bar--${tone}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"></a>`;
        })
        .join('')}
    </div>
  `;
}

export function renderStatusMatrix(dataset, includeForks = false) {
  const banner = document.getElementById('status-banner');
  const dot = document.getElementById('status-banner-dot');
  const title = document.getElementById('status-banner-title');
  const desc = document.getElementById('status-banner-desc');
  const meta = document.getElementById('status-banner-meta');
  const tbody = document.getElementById('status-table-body');
  if (!dataset || !tbody) return;

  if (banner) banner.className = `status-banner status-banner--${dataset.health.level}`;
  if (dot) dot.className = `status-indicator-lg status-indicator--${dataset.health.level}`;
  if (title) title.textContent = dataset.health.label;
  if (desc) desc.textContent = dataset.health.detail;
  if (meta) meta.textContent = `Updated ${formatRelativeTime(dataset.syncedAt)}`;

  const list = dataset.repos
    .filter((r) => includeForks || !r.fork)
    .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0));

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No repositories match the current view.</td></tr>';
    return;
  }

  tbody.innerHTML = list
    .map((repo) => {
      const latestRun = repo.ci.latest;
      const ciBadge = latestRun
        ? `<a href="${escapeHtml(latestRun.html_url)}" target="_blank" rel="noopener noreferrer" class="badge badge--${repo.ci.tone}">${escapeHtml(repo.ci.label)}</a>
           <span class="ci-meta-sub" title="${escapeHtml(latestRun.name)}">${escapeHtml(latestRun.name)}</span>`
        : `<span class="badge badge--neutral">No workflows</span>`;

      const releaseCell = repo.latestRelease
        ? `<a href="${escapeHtml(repo.latestRelease.html_url)}" target="_blank" rel="noopener noreferrer" class="badge badge--accent mono">${escapeHtml(repo.latestRelease.tag_name)}</a>
           <span class="ci-meta-sub">${formatRelativeTime(repo.latestRelease.published_at)}</span>`
        : `<span class="repo-cell-sub">—</span>`;

      let docsCell = '<span class="repo-cell-sub">None</span>';
      if (repo.docsUrl) {
        const docsTone = repo.docsHealth
          ? repo.docsHealth.ok
            ? 'ok'
            : 'warn'
          : repo.has_pages
          ? 'ok'
          : 'neutral';
        const docsLabel = repo.docsHealth
          ? repo.docsHealth.ok
            ? `Live (${repo.docsHealth.status})`
            : `Check (${repo.docsHealth.status || 'ERR'})`
          : repo.has_pages
          ? 'Pages Active'
          : 'External Link';
        docsCell = `
          <a href="${escapeHtml(repo.docsUrl)}" target="_blank" rel="noopener noreferrer" class="badge badge--${docsTone}">${escapeHtml(docsLabel)}</a>
          <span class="ci-meta-sub mono">${escapeHtml(repo.docsUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span>
        `;
      }

      return `
        <tr>
          <td>
            <div class="repo-cell-row">
              ${renderRepoAvatar(repo, 'sm')}
              <div class="repo-cell-name">
                <button type="button" class="repo-cell-link link-inline" data-inspect-repo="${escapeHtml(repo.name)}" style="color:var(--text);text-align:left;">
                  <span>${escapeHtml(repo.name)}</span>
                  ${repo.fork ? '<span class="badge badge--neutral">Fork</span>' : ''}
                </button>
                <span class="repo-cell-sub">${escapeHtml(repo.category)} · <code>${escapeHtml(repo.default_branch)}</code></span>
              </div>
            </div>
          </td>
          <td>${ciBadge}</td>
          <td>${renderCiSparkline(repo.ciRuns)}</td>
          <td>${releaseCell}</td>
          <td>${docsCell}</td>
          <td>
            <span class="mono" style="font-size:12.5px">${formatRelativeTime(repo.pushed_at)}</span>
            <span class="ci-meta-sub">${formatShortDate(repo.pushed_at)}</span>
          </td>
          <td class="text-right">
            <button type="button" class="btn btn-ghost btn-xs" data-inspect-repo="${escapeHtml(repo.name)}">Inspect</button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderMiniLangBar(languages) {
  const entries = Object.entries(languages || {}).filter(([, b]) => b > 0);
  const total = entries.reduce((sum, [, b]) => sum + b, 0);
  if (!total) return '';
  return `
    <div class="repo-mini-lang-bar" aria-hidden="true">
      ${entries
        .sort((a, b) => b[1] - a[1])
        .map(
          ([lang, bytes]) =>
            `<span style="width:${((bytes / total) * 100).toFixed(2)}%;background:${getLanguageColor(lang)}" title="${escapeHtml(lang)}: ${((bytes / total) * 100).toFixed(1)}%"></span>`
        )
        .join('')}
    </div>
  `;
}

export function renderRepositoryExplorer(repos, totalCount, viewMode = 'grid', hasActiveFilters = false) {
  const container = document.getElementById('repo-container');
  const countLabel = document.getElementById('repo-count-label');
  const resetBtn = document.getElementById('btn-reset-filters');
  if (!container) return;

  if (countLabel) {
    countLabel.textContent = `Showing ${repos.length} of ${totalCount} repositories`;
  }
  if (resetBtn) {
    resetBtn.hidden = !hasActiveFilters;
  }

  if (repos.length === 0) {
    container.className = 'repo-grid';
    container.innerHTML = `
      <div class="empty-state">
        <strong>No matching repositories found</strong>
        <p style="margin:6px 0 14px">Try adjusting your search query, language filter, or quick filter chips.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-reset">Reset All Filters</button>
      </div>
    `;
    return;
  }

  if (viewMode === 'table') {
    container.className = '';
    container.innerHTML = `
      <div class="table-card">
        <div class="table-scroll">
          <table class="status-table" aria-label="Repositories table">
            <thead>
              <tr>
                <th>Repository</th>
                <th>Language</th>
                <th>CI</th>
                <th>Release</th>
                <th>License</th>
                <th>Pushed</th>
                <th class="text-right">Links</th>
              </tr>
            </thead>
            <tbody>
              ${repos
                .map(
                  (repo) => `
                <tr>
                  <td>
                    <div class="repo-cell-row">
                      ${renderRepoAvatar(repo, 'sm')}
                      <div class="repo-cell-name">
                        <button type="button" class="repo-cell-link link-inline" data-inspect-repo="${escapeHtml(repo.name)}" style="color:var(--text);text-align:left;">
                          ${escapeHtml(repo.name)}
                        </button>
                        <span class="repo-cell-sub" style="max-width:46ch;white-space:normal">${escapeHtml(repo.description)}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    ${
                      repo.language
                        ? `<span class="stat-item"><span class="lang-dot" style="background:${getLanguageColor(repo.language)}"></span>${escapeHtml(repo.language)}</span>`
                        : '—'
                    }
                  </td>
                  <td><span class="badge badge--${repo.ci.tone}">${escapeHtml(repo.ci.label)}</span></td>
                  <td>${repo.latestRelease ? `<span class="badge badge--accent mono">${escapeHtml(repo.latestRelease.tag_name)}</span>` : '—'}</td>
                  <td class="mono" style="font-size:12px">${escapeHtml(repo.license?.spdx_id || '—')}</td>
                  <td class="mono" style="font-size:12px">${formatRelativeTime(repo.pushed_at)}</td>
                  <td class="text-right">
                    <div class="repo-card-actions" style="justify-content:flex-end">
                      <button type="button" class="btn btn-ghost btn-xs" data-inspect-repo="${escapeHtml(repo.name)}">Inspect</button>
                      ${
                        repo.docsUrl
                          ? `<a href="${escapeHtml(repo.docsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs">Docs</a>`
                          : ''
                      }
                      <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs">GitHub</a>
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  container.className = 'repo-grid';
  container.innerHTML = repos
    .map((repo) => {
      const lang = repo.language || Object.keys(repo.languages || {})[0] || '';
      const cloneCmd = `git clone ${repo.html_url}.git`;
      return `
        <article class="repo-card ${repo.featured ? 'repo-card--featured' : ''}">
          <div class="repo-card-top">
            <div class="repo-id-group">
              ${renderRepoAvatar(repo, 'md')}
              <div>
                <span class="section-kicker" style="font-size:10.5px;margin-bottom:2px">${escapeHtml(repo.category)}</span>
                <h3 class="repo-card-title">
                  <button type="button" data-inspect-repo="${escapeHtml(repo.name)}">${escapeHtml(repo.name)}</button>
                  ${repo.fork ? '<span class="badge badge--neutral">Fork</span>' : ''}
                </h3>
              </div>
            </div>
            <span class="badge badge--${repo.ci.tone}" title="Latest CI pipeline status">${escapeHtml(repo.ci.label)}</span>
          </div>

          <p class="repo-card-desc">${escapeHtml(repo.description)}</p>

          ${
            repo.topics.length
              ? `<div class="repo-card-tags">${repo.topics
                  .slice(0, 5)
                  .map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`)
                  .join('')}</div>`
              : ''
          }

          ${renderMiniLangBar(repo.languages)}

          <div class="repo-card-stats">
            ${
              lang
                ? `<span class="stat-item"><span class="lang-dot" style="background:${getLanguageColor(lang)}"></span>${escapeHtml(lang)}</span>`
                : ''
            }
            ${
              repo.latestRelease
                ? `<a href="${escapeHtml(repo.latestRelease.html_url)}" target="_blank" rel="noopener noreferrer" class="stat-item mono" style="color:var(--accent)">${escapeHtml(repo.latestRelease.tag_name)}</a>`
                : ''
            }
            <span class="stat-item" title="Stars">★ ${repo.stargazers_count}</span>
            <span class="stat-item" title="Open Issues">${repo.open_issues_count} issues</span>
            ${repo.license?.spdx_id ? `<span class="stat-item mono">${escapeHtml(repo.license.spdx_id)}</span>` : ''}
            <span class="stat-item" style="margin-left:auto">${formatRelativeTime(repo.pushed_at)}</span>
          </div>

          <div class="repo-card-footer">
            <div class="repo-card-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-inspect-repo="${escapeHtml(repo.name)}">Details</button>
              ${
                repo.docsUrl
                  ? `<a href="${escapeHtml(repo.docsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs">Docs ↗</a>`
                  : ''
              }
              <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-xs">GitHub ↗</a>
            </div>
            <button type="button" class="btn btn-ghost btn-xs mono" data-copy-text="${escapeHtml(cloneCmd)}" title="Copy git clone command">
              Clone
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderReleasesFeed(allReleases, filterRepo = 'all') {
  const container = document.getElementById('releases-feed');
  if (!container) return;

  // allReleases is sorted newest-first, so the first release seen per repo is its latest
  const seenRepos = new Set();
  const latestPerRepo = allReleases.filter((rel) => {
    if (seenRepos.has(rel.repoName)) return false;
    seenRepos.add(rel.repoName);
    return true;
  });

  const list =
    filterRepo === 'all' ? latestPerRepo : latestPerRepo.filter((r) => r.repoName === filterRepo);

  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No published releases found</strong>
        <p style="margin:6px 0 0">Published GitHub Releases across HELIX Origin repositories will appear here automatically.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list
    .slice(0, 12)
    .map((rel, idx) => {
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      return `
        <article class="release-card">
          <div class="release-card-header">
            <div>
              <button type="button" class="release-repo-name link-inline" data-inspect-repo="${escapeHtml(rel.repoName)}">${escapeHtml(rel.repoName)}</button>
              <h3 class="release-title">${escapeHtml(rel.name || rel.tag_name)}</h3>
            </div>
            <span class="badge ${rel.prerelease ? 'badge--warn' : 'badge--accent'} mono">${escapeHtml(rel.tag_name)}</span>
          </div>

          <div class="release-meta">
            <span>Published ${formatShortDate(rel.published_at)} (${formatRelativeTime(rel.published_at)})</span>
            ${rel.prerelease ? '<span class="badge badge--warn">Pre-release</span>' : ''}
          </div>

          <div class="release-notes md-body" id="release-notes-${idx}">
            ${renderMarkdown(rel.body, { maxLines: 65 })}
          </div>

          ${
            assets.length
              ? `<div class="release-assets">
                  ${assets
                    .slice(0, 4)
                    .map(
                      (a) =>
                        `<a href="${escapeHtml(a.browser_download_url)}" target="_blank" rel="noopener noreferrer" class="asset-pill" title="Download ${escapeHtml(a.name)} (${formatBytes(a.size)})">↓ ${escapeHtml(a.name)}</a>`
                    )
                    .join('')}
                </div>`
              : ''
          }

          <div class="release-footer">
            <button type="button" class="link-inline" data-toggle-release="release-notes-${idx}">Expand notes</button>
            <a href="${escapeHtml(rel.html_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-xs">View Release ↗</a>
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderActivityStream(events, filter = 'all') {
  const listEl = document.getElementById('activity-list');
  if (!listEl) return;

  const filtered =
    filter === 'all' ? events : events.filter((ev) => ev.category === filter);

  if (!filtered.length) {
    listEl.innerHTML = '<li class="activity-empty">No recent public activity matches this filter.</li>';
    return;
  }

  listEl.innerHTML = filtered
    .slice(0, 18)
    .map((ev) => {
      const repoShort = (ev.repo || '').replace(`${PORTAL_CONFIG.orgLogin}/`, '');
      const repoHref = ev.url || `https://github.com/${ev.repo}`;
      const avatar = ev.actor_avatar || 'assets/img/favicon.svg';
      return `
        <li class="activity-item">
          <div class="activity-main">
            <img src="${escapeHtml(avatar)}" alt="" class="activity-avatar" loading="lazy">
            <div class="activity-body">
              <div class="activity-headline">
                <strong>${escapeHtml(ev.actor)}</strong>
                <span>${escapeHtml(ev.action || ev.type)}</span>
                <span>in</span>
                <a href="${escapeHtml(repoHref)}" target="_blank" rel="noopener noreferrer" class="link-inline mono">${escapeHtml(repoShort)}</a>
              </div>
              ${ev.summary ? `<p class="activity-summary" title="${escapeHtml(ev.summary)}">${escapeHtml(ev.summary)}</p>` : ''}
            </div>
          </div>
          <time class="activity-time mono" datetime="${escapeHtml(ev.created_at)}" title="${new Date(ev.created_at).toLocaleString()}">
            ${formatRelativeTime(ev.created_at)}
          </time>
        </li>
      `;
    })
    .join('');
}

export function renderEcosystemHub(dataset) {
  const docsGrid = document.getElementById('docs-portals-grid');
  const govList = document.getElementById('governance-list');
  if (!dataset) return;

  if (docsGrid) {
    const docRepos = dataset.repos.filter((r) => !r.fork && r.docsUrl);
    docsGrid.innerHTML = docRepos.length
      ? docRepos
          .map(
            (repo) => `
          <a href="${escapeHtml(repo.docsUrl)}" target="_blank" rel="noopener noreferrer" class="doc-card">
            <div class="doc-card-head">
              <div class="repo-id-group">
                ${renderRepoAvatar(repo, 'sm')}
                <span class="badge badge--${repo.has_pages ? 'ok' : 'info'}">${repo.has_pages ? 'Docs Live' : 'Portal'}</span>
              </div>
              ${repo.latestRelease ? `<span class="mono" style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(repo.latestRelease.tag_name)}</span>` : ''}
            </div>
            <h4>${escapeHtml(repo.docsTitle)}</h4>
            <p>${escapeHtml(repo.description)}</p>
            <span class="doc-card-url">${escapeHtml(repo.docsUrl.replace(/^https?:\/\//, ''))} ↗</span>
          </a>
        `
          )
          .join('')
      : '<p class="panel-desc">Documentation sites will appear here once configured on repository homepages.</p>';
  }

  if (govList) {
    govList.innerHTML = PORTAL_CONFIG.governance
      .map(
        (g) => `
        <div class="governance-item">
          <div>
            <strong>${escapeHtml(g.title)}</strong>
            <span>${escapeHtml(g.description)}</span>
          </div>
          <span class="badge badge--${escapeHtml(g.badgeTone)}">${escapeHtml(g.badge)}</span>
        </div>
      `
      )
      .join('');
  }
}

export function renderRepoDrawer(repo) {
  const catEl = document.getElementById('drawer-repo-category');
  const titleEl = document.getElementById('drawer-repo-title');
  const bodyEl = document.getElementById('drawer-body');
  if (!bodyEl || !repo) return;

  if (catEl) catEl.textContent = repo.category;
  if (titleEl) titleEl.textContent = repo.name;

  const httpsClone = `git clone ${repo.html_url}.git`;
  const sshClone = `git clone git@github.com:${repo.full_name}.git`;
  const ghClone = `gh repo clone ${repo.full_name}`;

  const langEntries = Object.entries(repo.languages || {})
    .filter(([, b]) => b > 0)
    .sort((a, b) => b[1] - a[1]);
  const langTotal = langEntries.reduce((s, [, b]) => s + b, 0);

  const checks = [
    { label: 'License', ok: Boolean(repo.license), text: repo.license?.spdx_id || 'Missing' },
    { label: 'CI Workflows', ok: repo.ciRuns.length > 0, text: repo.ci.label },
    { label: 'Docs Portal', ok: Boolean(repo.docsUrl), text: repo.docsUrl ? 'Configured' : 'None' },
    { label: 'Published Releases', ok: repo.releases.length > 0, text: repo.latestRelease?.tag_name || 'None' },
    { label: 'Issue Tracker', ok: Boolean(repo.has_issues), text: repo.has_issues ? 'Enabled' : 'Disabled' },
    { label: 'Default Branch', ok: true, text: repo.default_branch || 'main' },
  ];

  bodyEl.innerHTML = `
    <div>
      <div class="repo-id-group" style="margin-bottom:14px;align-items:flex-start">
        ${renderRepoAvatar(repo, 'lg')}
        <p style="margin:0;color:var(--text-secondary)">${escapeHtml(repo.description)}</p>
      </div>
      <div class="hero-cta-row">
        <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open on GitHub ↗</a>
        ${
          repo.docsUrl
            ? `<a href="${escapeHtml(repo.docsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">Documentation ↗</a>`
            : ''
        }
        <a href="${escapeHtml(repo.html_url)}/actions" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Actions</a>
        <a href="${escapeHtml(repo.html_url)}/issues" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Issues</a>
        <a href="${escapeHtml(repo.html_url)}/security" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Security</a>
      </div>
    </div>

    <div class="drawer-metrics">
      <div class="drawer-metric"><span>CI Status</span><strong>${escapeHtml(repo.ci.label)}</strong></div>
      <div class="drawer-metric"><span>Latest Tag</span><strong class="mono">${escapeHtml(repo.latestRelease?.tag_name || '—')}</strong></div>
      <div class="drawer-metric"><span>Stars / Forks</span><strong>${repo.stargazers_count} / ${repo.forks_count}</strong></div>
      <div class="drawer-metric"><span>Last Push</span><strong>${formatRelativeTime(repo.pushed_at)}</strong></div>
    </div>

    <div>
      <h3 class="drawer-section-title">Quick Clone</h3>
      <div class="clone-tabs" role="tablist">
        <button type="button" class="chip is-active" data-clone-cmd="${escapeHtml(httpsClone)}">HTTPS</button>
        <button type="button" class="chip" data-clone-cmd="${escapeHtml(sshClone)}">SSH</button>
        <button type="button" class="chip" data-clone-cmd="${escapeHtml(ghClone)}">GitHub CLI</button>
      </div>
      <div class="code-box">
        <pre><code id="drawer-clone-code">${escapeHtml(httpsClone)}</code></pre>
        <button type="button" class="btn btn-secondary btn-xs copy-inline-btn" id="btn-copy-drawer-clone">Copy</button>
      </div>
    </div>

    ${
      langTotal
        ? `<div>
            <h3 class="drawer-section-title">Language Breakdown</h3>
            ${renderMiniLangBar(repo.languages)}
            <div class="lang-legend" style="margin-top:8px">
              ${langEntries
                .map(
                  ([lang, bytes]) =>
                    `<span class="stat-item" style="font-size:12px"><span class="lang-dot" style="background:${getLanguageColor(lang)}"></span>${escapeHtml(lang)} <span class="mono" style="color:var(--text-muted)">${((bytes / langTotal) * 100).toFixed(1)}%</span></span>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }

    <div>
      <h3 class="drawer-section-title">Repository Health Checklist</h3>
      <div class="checklist-grid">
        ${checks
          .map(
            (c) => `
          <div class="check-item">
            <span>${escapeHtml(c.label)}</span>
            <span class="badge badge--${c.ok ? 'ok' : 'neutral'} mono">${escapeHtml(c.text)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div>
      <h3 class="drawer-section-title">Recent CI Workflow Runs</h3>
      ${
        repo.ciRuns.length
          ? `<div class="run-list">
              ${repo.ciRuns
                .slice(0, 5)
                .map((run) => {
                  const tone =
                    run.status === 'in_progress'
                      ? 'info'
                      : run.conclusion === 'success'
                      ? 'ok'
                      : run.conclusion === 'failure'
                      ? 'err'
                      : 'warn';
                  return `
                    <a href="${escapeHtml(run.html_url)}" target="_blank" rel="noopener noreferrer" class="run-row">
                      <div>
                        <strong style="display:block;font-size:13px">${escapeHtml(run.name)}</strong>
                        <span class="repo-cell-sub mono">${escapeHtml(run.head_branch)} · ${escapeHtml(run.event)} · ${formatRelativeTime(run.updated_at)}</span>
                      </div>
                      <span class="badge badge--${tone}">${escapeHtml(run.conclusion || run.status)}</span>
                    </a>
                  `;
                })
                .join('')}
            </div>`
          : '<p class="panel-desc" style="margin:0">No GitHub Actions runs recorded for this repository.</p>'
      }
    </div>

    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <h3 class="drawer-section-title" style="margin:0">Live README Preview</h3>
        <button type="button" class="btn btn-secondary btn-xs" id="btn-load-readme" data-readme-repo="${escapeHtml(repo.name)}" data-readme-branch="${escapeHtml(repo.default_branch || 'main')}">Load README.md</button>
      </div>
      <div id="drawer-readme-slot" class="readme-box md-body" hidden></div>
    </div>
  `;
}

export function renderDiscussionsSection(discussions, { activeCategory = 'all', activeNumber = null } = {}) {
  const chipsEl = document.getElementById('discussions-category-chips');
  const listEl = document.getElementById('discussions-thread-list');
  const countEl = document.getElementById('discussions-count-label');
  const titleEl = document.getElementById('discussions-active-title');
  const metaEl = document.getElementById('discussions-active-meta');
  const linkEl = document.getElementById('discussions-active-link');
  const items = Array.isArray(discussions) ? discussions : [];

  if (chipsEl) {
    const categories = new Map();
    for (const d of items) {
      const slug = d.category?.slug || 'general';
      if (!categories.has(slug)) categories.set(slug, d.category?.name || 'General');
    }
    const chips = [
      `<button type="button" class="chip ${activeCategory === 'all' ? 'is-active' : ''}" data-discussion-cat="all">All Categories</button>`,
      ...Array.from(categories.entries()).map(
        ([slug, name]) =>
          `<button type="button" class="chip ${activeCategory === slug ? 'is-active' : ''}" data-discussion-cat="${escapeHtml(slug)}">${escapeHtml(name)}</button>`
      ),
    ];
    chipsEl.innerHTML = chips.join('');
  }

  const filtered =
    activeCategory === 'all'
      ? items
      : items.filter((d) => (d.category?.slug || 'general') === activeCategory);

  if (countEl) {
    countEl.textContent = `${filtered.length} thread${filtered.length === 1 ? '' : 's'}`;
  }

  const active =
    items.find((d) => d.number === activeNumber) || filtered[0] || items[0] || null;

  if (titleEl && metaEl && linkEl) {
    if (active) {
      titleEl.textContent = `#${active.number} ${active.title}`;
      metaEl.textContent = `${active.category?.name || 'Discussion'} · @${active.author?.login || 'github'} · ${active.commentsCount || 0} replies · updated ${formatRelativeTime(active.updatedAt)}`;
      linkEl.href = active.url || PORTAL_CONFIG.discussions?.discussionsUrl || 'https://github.com/orgs/HELIX-Origin-Dev/discussions';
    } else {
      titleEl.textContent = 'Community Discussion';
      metaEl.textContent = 'Sign in with GitHub below to join the conversation.';
      linkEl.href = PORTAL_CONFIG.discussions?.discussionsUrl || 'https://github.com/orgs/HELIX-Origin-Dev/discussions';
    }
  }

  if (!listEl) return active;

  if (!filtered.length) {
    listEl.innerHTML = `<li class="activity-empty">No synced discussions in this category yet. <a href="${escapeHtml(PORTAL_CONFIG.discussions?.discussionsUrl || 'https://github.com/orgs/HELIX-Origin-Dev/discussions')}" target="_blank" rel="noopener noreferrer" class="link-inline">Browse on GitHub ↗</a></li>`;
    return active;
  }

  listEl.innerHTML = filtered
    .map((d) => {
      const isSelected = active && d.number === active.number;
      return `
        <li>
          <button type="button" class="discussion-item-btn ${isSelected ? 'is-active' : ''}" data-discussion-number="${d.number}" aria-current="${isSelected ? 'true' : 'false'}">
            <div class="discussion-item-top">
              <span class="badge badge--neutral">${escapeHtml(d.category?.name || 'General')}</span>
              <span class="mono" style="font-size:11px;color:var(--text-muted)">#${d.number}</span>
            </div>
            <span class="discussion-item-title">${escapeHtml(d.title)}</span>
            <div class="discussion-item-meta mono">
              ${d.isPinned ? '<span class="badge badge--accent">Pinned</span>' : ''}
              ${d.isAnswered ? '<span class="badge badge--ok">Answered</span>' : ''}
              <span>💬 ${d.commentsCount || 0}</span>
              <span>▲ ${d.upvoteCount || 0}</span>
              <span>${formatRelativeTime(d.updatedAt)}</span>
            </div>
          </button>
        </li>
      `;
    })
    .join('');

  return active;
}
