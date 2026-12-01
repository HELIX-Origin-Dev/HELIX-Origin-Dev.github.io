/**
 * HELIX Origin — Main Application Controller
 */

import { PORTAL_CONFIG } from './config.js';
import {
  clearLiveCache,
  fetchGitHubPlatformStatus,
  fetchLiveOrgData,
  fetchRepoReadme,
  getRateLimitState,
  getStoredPat,
  loadInitialSnapshot,
  setStoredPat,
} from './github-service.js';
import { escapeHtml, renderMarkdown } from './markdown.js';
import {
  renderActivityStream,
  renderAnnouncements,
  renderBadgeGeneratorOutput,
  renderEcosystemHub,
  renderHeaderAndTelemetry,
  renderKpis,
  renderLanguageFootprint,
  renderReleasesFeed,
  renderRepoDrawer,
  renderRepositoryExplorer,
  renderSettingsDiagnostics,
  renderStatusMatrix,
  showToast,
} from './ui.js';

const state = {
  dataset: null,
  platformStatus: null,
  statusIncludeForks: false,
  repoView: 'grid',
  repoSearch: '',
  repoFilter: 'all',
  repoLang: 'all',
  repoSort: 'pushed',
  releaseRepoFilter: 'all',
  activityFilter: 'all',
  selectedBadgeRepo: '',
  autoRefreshTimer: null,
  paletteItems: [],
  paletteIndex: 0,
};

function populateFilterDropdowns(dataset) {
  const langSelect = document.getElementById('repo-lang-filter');
  if (langSelect) {
    const langs = Array.from(
      new Set(
        dataset.repos.flatMap((r) => [r.language, ...Object.keys(r.languages || {})]).filter(Boolean)
      )
    ).sort();
    langSelect.innerHTML =
      '<option value="all">All Languages</option>' +
      langs
        .map(
          (l) => `<option value="${escapeHtml(l)}" ${state.repoLang === l ? 'selected' : ''}>${escapeHtml(l)}</option>`
        )
        .join('');
  }

  const relSelect = document.getElementById('release-repo-filter');
  if (relSelect) {
    const reposWithReleases = Array.from(new Set(dataset.allReleases.map((r) => r.repoName)));
    relSelect.innerHTML =
      '<option value="all">All Repositories</option>' +
      reposWithReleases
        .map(
          (name) =>
            `<option value="${escapeHtml(name)}" ${state.releaseRepoFilter === name ? 'selected' : ''}>${escapeHtml(name)}</option>`
        )
        .join('');
  }
}

function getFilteredRepos() {
  if (!state.dataset) return [];
  const q = state.repoSearch.trim().toLowerCase();

  let list = state.dataset.repos.filter((repo) => {
    if (state.repoFilter === 'original' && repo.fork) return false;
    if (state.repoFilter === 'forks' && !repo.fork) return false;
    if (state.repoFilter === 'docs' && !repo.docsUrl) return false;
    if (state.repoFilter === 'released' && !repo.latestRelease) return false;
    if (state.repoFilter === 'passing' && repo.ci.state !== 'passing') return false;

    if (state.repoLang !== 'all') {
      const hasLang =
        repo.language === state.repoLang || Object.prototype.hasOwnProperty.call(repo.languages || {}, state.repoLang);
      if (!hasLang) return false;
    }

    if (q) {
      const haystack = [
        repo.name,
        repo.description,
        repo.category,
        repo.language,
        ...Object.keys(repo.languages || {}),
        ...(repo.topics || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  switch (state.repoSort) {
    case 'featured':
      list.sort((a, b) => Number(b.featured) - Number(a.featured) || new Date(b.pushed_at) - new Date(a.pushed_at));
      break;
    case 'stars':
      list.sort((a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at));
      break;
    case 'release':
      list.sort(
        (a, b) =>
          new Date(b.latestRelease?.published_at || 0) - new Date(a.latestRelease?.published_at || 0)
      );
      break;
    case 'name':
      list.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'pushed':
    default:
      list.sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0));
      break;
  }

  return list;
}

function renderAll() {
  if (!state.dataset) return;
  renderAnnouncements(PORTAL_CONFIG.announcements);
  renderHeaderAndTelemetry(state.dataset, getRateLimitState(), state.platformStatus);
  renderKpis(state.dataset);
  renderLanguageFootprint(state.dataset);
  renderStatusMatrix(state.dataset, state.statusIncludeForks);
  populateFilterDropdowns(state.dataset);
  renderRepoListOnly();
  renderReleasesFeed(state.dataset.allReleases, state.releaseRepoFilter);
  renderActivityStream(state.dataset.events, state.activityFilter);
  renderEcosystemHub(state.dataset, state.selectedBadgeRepo);
}

function renderRepoListOnly() {
  if (!state.dataset) return;
  const filtered = getFilteredRepos();
  const hasActiveFilters = Boolean(
    state.repoSearch.trim() || state.repoFilter !== 'all' || state.repoLang !== 'all'
  );
  renderRepositoryExplorer(filtered, state.dataset.repos.length, state.repoView, hasActiveFilters);
}

async function copyToClipboard(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label, 'ok');
  } catch {
    showToast('Clipboard permission unavailable', 'warn');
  }
}

function setRefreshing(active) {
  const btn = document.getElementById('btn-refresh-live');
  if (btn) {
    btn.classList.toggle('is-spinning', active);
    btn.disabled = active;
  }
}

async function syncLive({ notify = false } = {}) {
  setRefreshing(true);
  try {
    const liveDataset = await fetchLiveOrgData({ previousDataset: state.dataset });
    state.dataset = liveDataset;
    renderAll();
    if (notify) {
      showToast('Live telemetry refreshed from GitHub API', 'ok');
    }
  } catch (err) {
    if (err?.rateLimited) {
      showToast('GitHub API rate limit reached — serving snapshot data', 'warn');
    } else if (notify) {
      showToast('Could not reach GitHub API — showing latest available data', 'warn');
    }
    renderHeaderAndTelemetry(state.dataset, getRateLimitState(), state.platformStatus);
  } finally {
    setRefreshing(false);
  }
}

// ============================================================================
// Repository Inspector Drawer
// ============================================================================
function openRepoDrawer(repoName) {
  if (!state.dataset) return;
  const repo = state.dataset.repos.find((r) => r.name.toLowerCase() === String(repoName).toLowerCase());
  if (!repo) return;

  renderRepoDrawer(repo);
  const backdrop = document.getElementById('repo-drawer-backdrop');
  if (backdrop) {
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  history.replaceState(null, '', `#repo=${encodeURIComponent(repo.name)}`);
}

function closeRepoDrawer() {
  const backdrop = document.getElementById('repo-drawer-backdrop');
  if (backdrop && !backdrop.hidden) {
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (location.hash.startsWith('#repo=')) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
}

// ============================================================================
// Command Palette
// ============================================================================
function buildPaletteEntries(query) {
  const q = query.trim().toLowerCase();
  const entries = [];

  if (state.dataset) {
    for (const repo of state.dataset.repos) {
      entries.push({
        type: 'Repo',
        title: repo.name,
        subtitle: `${repo.category} · ${repo.ci.label}${repo.latestRelease ? ` · ${repo.latestRelease.tag_name}` : ''}`,
        run: () => openRepoDrawer(repo.name),
      });
      if (repo.docsUrl) {
        entries.push({
          type: 'Docs',
          title: `${repo.docsTitle} Documentation`,
          subtitle: repo.docsUrl.replace(/^https?:\/\//, ''),
          run: () => window.open(repo.docsUrl, '_blank', 'noopener,noreferrer'),
        });
      }
    }
  }

  entries.push(
    {
      type: 'Action',
      title: 'Refresh Live Data from GitHub API',
      subtitle: 'Bypass cache and poll live repository & CI status',
      run: () => {
        clearLiveCache();
        syncLive({ notify: true });
      },
    },
    {
      type: 'Action',
      title: 'Toggle Dark / Light Theme',
      subtitle: 'Switch portal appearance',
      run: () => toggleTheme(),
    },
    {
      type: 'Action',
      title: 'Open API & Sync Settings',
      subtitle: 'Inspect rate limits or configure optional GitHub token',
      run: () => openSettingsModal(),
    },
    {
      type: 'Link',
      title: 'Open HELIX Origin on GitHub',
      subtitle: PORTAL_CONFIG.orgUrl,
      run: () => window.open(PORTAL_CONFIG.orgUrl, '_blank', 'noopener,noreferrer'),
    }
  );

  if (!q) return entries.slice(0, 12);
  return entries
    .filter((e) => `${e.title} ${e.subtitle} ${e.type}`.toLowerCase().includes(q))
    .slice(0, 12);
}

function renderPalette() {
  const listEl = document.getElementById('palette-list');
  if (!listEl) return;

  if (!state.paletteItems.length) {
    listEl.innerHTML = '<li class="palette-item"><span>No matching commands or repositories</span></li>';
    return;
  }

  listEl.innerHTML = state.paletteItems
    .map(
      (item, idx) => `
      <li class="palette-item ${idx === state.paletteIndex ? 'is-selected' : ''}" role="option" aria-selected="${idx === state.paletteIndex}" data-palette-idx="${idx}">
        <div>
          <strong style="display:block">${escapeHtml(item.title)}</strong>
          <span class="palette-item-sub">${escapeHtml(item.subtitle)}</span>
        </div>
        <span class="badge badge--neutral">${escapeHtml(item.type)}</span>
      </li>
    `
    )
    .join('');
}

function openPalette() {
  const backdrop = document.getElementById('command-palette-backdrop');
  const input = document.getElementById('palette-input');
  if (!backdrop || !input) return;
  backdrop.hidden = false;
  input.value = '';
  state.paletteIndex = 0;
  state.paletteItems = buildPaletteEntries('');
  renderPalette();
  input.focus();
}

function closePalette() {
  const backdrop = document.getElementById('command-palette-backdrop');
  if (backdrop) backdrop.hidden = true;
}

// ============================================================================
// Settings Modal & Theme
// ============================================================================
function openSettingsModal() {
  const backdrop = document.getElementById('settings-modal-backdrop');
  const patInput = document.getElementById('input-github-pat');
  if (!backdrop) return;
  const pat = getStoredPat();
  if (patInput) patInput.value = pat;
  renderSettingsDiagnostics(state.dataset, getRateLimitState(), Boolean(pat));
  backdrop.hidden = false;
}

function closeSettingsModal() {
  const backdrop = document.getElementById('settings-modal-backdrop');
  if (backdrop) backdrop.hidden = true;
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('helix_portal_theme', next);
  } catch {
    // ignore
  }
}

function resetRepoFilters() {
  state.repoSearch = '';
  state.repoFilter = 'all';
  state.repoLang = 'all';
  const search = document.getElementById('repo-search');
  if (search) search.value = '';
  const langSelect = document.getElementById('repo-lang-filter');
  if (langSelect) langSelect.value = 'all';
  document.querySelectorAll('#repo-filter-chips .chip').forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.filter === 'all');
  });
  renderRepoListOnly();
}

// ============================================================================
// Event Binding
// ============================================================================
function bindEvents() {
  // Theme & Mobile nav
  document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme);

  const mobileBtn = document.getElementById('btn-mobile-menu');
  const mobileNav = document.getElementById('mobile-nav');
  mobileBtn?.addEventListener('click', () => {
    if (!mobileNav) return;
    const isHidden = mobileNav.hidden;
    mobileNav.hidden = !isHidden;
    mobileBtn.setAttribute('aria-expanded', String(isHidden));
  });
  mobileNav?.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      mobileNav.hidden = true;
      mobileBtn?.setAttribute('aria-expanded', 'false');
    }
  });

  // Live refresh buttons
  const handleManualRefresh = () => {
    clearLiveCache();
    syncLive({ notify: true });
  };
  document.getElementById('btn-refresh-live')?.addEventListener('click', handleManualRefresh);
  document.getElementById('btn-status-refresh')?.addEventListener('click', handleManualRefresh);

  // Auto-refresh switch
  document.getElementById('toggle-autorefresh')?.addEventListener('change', (e) => {
    if (state.autoRefreshTimer) {
      clearInterval(state.autoRefreshTimer);
      state.autoRefreshTimer = null;
    }
    if (e.target.checked) {
      state.autoRefreshTimer = setInterval(() => {
        clearLiveCache();
        syncLive({ notify: false });
      }, PORTAL_CONFIG.autoRefreshIntervalMs);
      showToast('Auto-refresh enabled (every 5 minutes)', 'info');
    } else {
      showToast('Auto-refresh paused', 'info');
    }
  });

  // Status Matrix fork toggle
  document.getElementById('status-include-forks')?.addEventListener('change', (e) => {
    state.statusIncludeForks = e.target.checked;
    renderStatusMatrix(state.dataset, state.statusIncludeForks);
  });

  // Repository explorer controls
  document.getElementById('repo-search')?.addEventListener('input', (e) => {
    state.repoSearch = e.target.value;
    renderRepoListOnly();
  });

  document.getElementById('repo-lang-filter')?.addEventListener('change', (e) => {
    state.repoLang = e.target.value;
    renderRepoListOnly();
  });

  document.getElementById('repo-sort')?.addEventListener('change', (e) => {
    state.repoSort = e.target.value;
    renderRepoListOnly();
  });

  document.getElementById('repo-filter-chips')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    state.repoFilter = chip.dataset.filter;
    document.querySelectorAll('#repo-filter-chips .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    renderRepoListOnly();
  });

  document.getElementById('btn-reset-filters')?.addEventListener('click', resetRepoFilters);

  document.querySelectorAll('.view-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.repoView = btn.dataset.view;
      document.querySelectorAll('.view-toggle-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderRepoListOnly();
    });
  });

  // Releases & Activity filters
  document.getElementById('release-repo-filter')?.addEventListener('change', (e) => {
    state.releaseRepoFilter = e.target.value;
    renderReleasesFeed(state.dataset?.allReleases || [], state.releaseRepoFilter);
  });

  document.getElementById('activity-filter-chips')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-event-filter]');
    if (!chip) return;
    state.activityFilter = chip.dataset.eventFilter;
    document
      .querySelectorAll('#activity-filter-chips .chip')
      .forEach((c) => c.classList.toggle('is-active', c === chip));
    renderActivityStream(state.dataset?.events || [], state.activityFilter);
  });

  // Badge generator
  document.getElementById('badge-repo-select')?.addEventListener('change', (e) => {
    state.selectedBadgeRepo = e.target.value;
    renderBadgeGeneratorOutput(state.selectedBadgeRepo);
  });
  document.getElementById('btn-copy-badges')?.addEventListener('click', () => {
    const text = document.getElementById('badge-markdown-output')?.textContent || '';
    if (text) copyToClipboard(text, 'Copied Markdown badges');
  });

  // Global delegated clicks (inspect repo, language bar click, copy buttons, release expand, readme load)
  document.addEventListener('click', async (e) => {
    const inspectBtn = e.target.closest('[data-inspect-repo]');
    if (inspectBtn) {
      openRepoDrawer(inspectBtn.dataset.inspectRepo);
      return;
    }

    const langTrigger = e.target.closest('[data-lang-filter]');
    if (langTrigger) {
      state.repoLang = langTrigger.dataset.langFilter;
      const select = document.getElementById('repo-lang-filter');
      if (select) select.value = state.repoLang;
      renderRepoListOnly();
      document.getElementById('repositories')?.scrollIntoView({ behavior: 'smooth' });
      showToast(`Filtered repositories by ${state.repoLang}`, 'info');
      return;
    }

    const copyBtn = e.target.closest('[data-copy-text]');
    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copyText, 'Clone command copied');
      return;
    }

    if (e.target.closest('#btn-empty-reset')) {
      resetRepoFilters();
      return;
    }

    const toggleRelBtn = e.target.closest('[data-toggle-release]');
    if (toggleRelBtn) {
      const target = document.getElementById(toggleRelBtn.dataset.toggleRelease);
      if (target) {
        const expanded = target.classList.toggle('is-expanded');
        toggleRelBtn.textContent = expanded ? 'Collapse notes' : 'Expand notes';
      }
      return;
    }

    const cloneTab = e.target.closest('[data-clone-cmd]');
    if (cloneTab) {
      const codeEl = document.getElementById('drawer-clone-code');
      if (codeEl) codeEl.textContent = cloneTab.dataset.cloneCmd;
      cloneTab.parentElement
        ?.querySelectorAll('.chip')
        .forEach((c) => c.classList.toggle('is-active', c === cloneTab));
      return;
    }

    if (e.target.closest('#btn-copy-drawer-clone')) {
      const text = document.getElementById('drawer-clone-code')?.textContent || '';
      if (text) copyToClipboard(text, 'Clone command copied');
      return;
    }

    const readmeBtn = e.target.closest('#btn-load-readme');
    if (readmeBtn) {
      const slot = document.getElementById('drawer-readme-slot');
      if (!slot) return;
      readmeBtn.disabled = true;
      readmeBtn.textContent = 'Loading…';
      try {
        const md = await fetchRepoReadme(readmeBtn.dataset.readmeRepo);
        slot.hidden = false;
        slot.innerHTML = renderMarkdown(md, { maxLines: 220 });
        readmeBtn.textContent = 'Loaded';
      } catch {
        slot.hidden = false;
        slot.innerHTML = '<p><em>Unable to load README via GitHub API right now. Open the repository on GitHub directly.</em></p>';
        readmeBtn.disabled = false;
        readmeBtn.textContent = 'Retry';
      }
    }
  });

  // Drawer close
  document.getElementById('btn-close-drawer')?.addEventListener('click', closeRepoDrawer);
  document.getElementById('repo-drawer-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'repo-drawer-backdrop') closeRepoDrawer();
  });

  // Command Palette
  document.getElementById('btn-open-palette')?.addEventListener('click', openPalette);
  document.getElementById('command-palette-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'command-palette-backdrop') closePalette();
  });
  document.getElementById('palette-input')?.addEventListener('input', (e) => {
    state.paletteIndex = 0;
    state.paletteItems = buildPaletteEntries(e.target.value);
    renderPalette();
  });
  document.getElementById('palette-list')?.addEventListener('click', (e) => {
    const item = e.target.closest('[data-palette-idx]');
    if (!item) return;
    const entry = state.paletteItems[Number(item.dataset.paletteIdx)];
    closePalette();
    entry?.run?.();
  });

  // Settings modal
  document.getElementById('btn-open-settings')?.addEventListener('click', openSettingsModal);
  document.getElementById('rate-limit-pill')?.addEventListener('click', openSettingsModal);
  document.getElementById('btn-close-settings')?.addEventListener('click', closeSettingsModal);
  document.getElementById('settings-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'settings-modal-backdrop') closeSettingsModal();
  });

  document.getElementById('btn-save-pat')?.addEventListener('click', () => {
    const val = document.getElementById('input-github-pat')?.value || '';
    setStoredPat(val);
    clearLiveCache();
    closeSettingsModal();
    showToast(val.trim() ? 'GitHub token saved locally — syncing live' : 'Token cleared', 'ok');
    syncLive({ notify: false });
  });

  document.getElementById('btn-clear-pat')?.addEventListener('click', () => {
    setStoredPat('');
    const input = document.getElementById('input-github-pat');
    if (input) input.value = '';
    renderSettingsDiagnostics(state.dataset, getRateLimitState(), false);
    showToast('Stored GitHub token cleared', 'info');
  });

  document.getElementById('btn-clear-cache')?.addEventListener('click', () => {
    clearLiveCache();
    closeSettingsModal();
    syncLive({ notify: true });
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const paletteBackdrop = document.getElementById('command-palette-backdrop');
    const paletteOpen = paletteBackdrop && !paletteBackdrop.hidden;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (paletteOpen) closePalette();
      else openPalette();
      return;
    }

    if (e.key === 'Escape') {
      closePalette();
      closeSettingsModal();
      closeRepoDrawer();
      return;
    }

    if (paletteOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.paletteIndex = (state.paletteIndex + 1) % Math.max(1, state.paletteItems.length);
        renderPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.paletteIndex =
          (state.paletteIndex - 1 + Math.max(1, state.paletteItems.length)) %
          Math.max(1, state.paletteItems.length);
        renderPalette();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const entry = state.paletteItems[state.paletteIndex];
        closePalette();
        entry?.run?.();
      }
      return;
    }

    // "/" focuses repo search when not typing in an input
    const tag = document.activeElement?.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault();
      const search = document.getElementById('repo-search');
      search?.focus();
      document.getElementById('repositories')?.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

// ============================================================================
// Bootstrap
// ============================================================================
async function init() {
  bindEvents();

  // Check GitHub Platform upstream status in parallel
  fetchGitHubPlatformStatus().then((status) => {
    state.platformStatus = status;
    renderHeaderAndTelemetry(state.dataset, getRateLimitState(), state.platformStatus);
  });

  // 1. Instant hydration from cached live data or static data/status.json
  const { dataset, needsLiveRefresh } = await loadInitialSnapshot();
  if (dataset) {
    state.dataset = dataset;
    renderAll();
  }

  // Handle deep-link #repo=<name>
  if (location.hash.startsWith('#repo=')) {
    const repoName = decodeURIComponent(location.hash.slice('#repo='.length));
    if (repoName && state.dataset) {
      openRepoDrawer(repoName);
    }
  }

  // 2. Background live refresh from GitHub REST API if snapshot is older than cache TTL
  if (needsLiveRefresh) {
    await syncLive({ notify: false });
    if (location.hash.startsWith('#repo=') && document.getElementById('repo-drawer-backdrop')?.hidden) {
      const repoName = decodeURIComponent(location.hash.slice('#repo='.length));
      if (repoName) openRepoDrawer(repoName);
    }
  }
}

init();
