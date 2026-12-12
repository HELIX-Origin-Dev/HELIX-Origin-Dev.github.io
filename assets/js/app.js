import { PORTAL_CONFIG } from './config.js';
import { enrichClientOs, fetchDomainHealth, fetchLiveOrgStatus, loadStaticSnapshot } from './api.js';
import {
  closeReleaseModal,
  openReleaseModal,
  renderCIMatrix,
  renderDiscussions,
  renderDomainHealth,
  renderFeaturedSpotlight,
  renderOrgHealthAndKpis,
  renderReleasesFeed,
  renderRepoGrid,
  renderStatusKpis,
} from './render.js';
import { giscusThemeFor, initThemeToggle } from './theme.js';

let currentPayload = {
  generatedAt: new Date().toISOString(),
  source: 'snapshot',
  repos: [],
};

const filterState = {
  query: '',
  category: 'all',
  sort: 'featured',
};

function populateCategories(repos) {
  const sel = document.getElementById('category-filter');
  if (!sel) return;
  const current = sel.value || 'all';
  const categories = Array.from(new Set(repos.map((r) => r.category).filter(Boolean))).sort();

  sel.textContent = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'All Categories';
  sel.appendChild(allOpt);

  for (const c of categories) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    sel.appendChild(opt);
  }
  sel.value = categories.includes(current) ? current : 'all';
}

function getFilteredRepos() {
  const q = filterState.query.trim().toLowerCase();
  let list = [...(currentPayload.repos || [])];

  if (filterState.category !== 'all') {
    list = list.filter((r) => r.category === filterState.category);
  }

  if (q) {
    list = list.filter((r) => {
      const hay = [
        r.name,
        r.displayName,
        r.description,
        r.category,
        r.language,
        ...(r.topics || []),
        ...(r.platforms || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  if (filterState.sort === 'updated') {
    list.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  } else if (filterState.sort === 'stars') {
    list.sort((a, b) => (b.stars || 0) - (a.stars || 0));
  } else if (filterState.sort === 'name') {
    list.sort((a, b) => a.displayName.localeCompare(b.displayName));
  } else {
    list.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (b.stars || 0) - (a.stars || 0);
    });
  }

  return list;
}

function renderAll() {
  const repos = currentPayload.repos || [];
  renderOrgHealthAndKpis(currentPayload);
  renderStatusKpis(currentPayload);
  renderFeaturedSpotlight(repos, openReleaseModal, qaByProject());
  populateCategories(repos);
  renderRepoGrid(getFilteredRepos(), openReleaseModal, qaByProject());
  renderDomainHealth(currentPayload.domainHealth || null);
  renderCIMatrix(repos);
  renderReleasesFeed(repos, openReleaseModal, announcementsByTitle());
  renderDiscussions(discussionsData);
}

// Hybrid giscus: retained ONLY as the GitHub sign-in + comment box
// (its timeline is hidden by the custom themes). Thread display and
// routing are handled by our generated discussions data + renderer.
function mountGiscus(initialTheme) {
  const host = document.getElementById('giscus-container');
  if (!host || host.querySelector('script')) return;

  const g = PORTAL_CONFIG.giscus;
  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-repo', g.repo);
  script.setAttribute('data-repo-id', g.repoId);
  script.setAttribute('data-category', g.category);
  script.setAttribute('data-category-id', g.categoryId);
  script.setAttribute('data-mapping', g.mapping);
  script.setAttribute('data-term', g.term);
  script.setAttribute('data-strict', g.strict);
  script.setAttribute('data-reactions-enabled', g.reactionsEnabled);
  script.setAttribute('data-emit-metadata', g.emitMetadata);
  script.setAttribute('data-input-position', g.inputPosition);
  script.setAttribute('data-theme', giscusThemeFor(initialTheme));
  script.setAttribute('data-lang', g.lang);
  script.setAttribute('data-loading', 'lazy');
  host.appendChild(script);
}

let discussionsData = null;

function qaByProject() {
  const map = {};
  for (const t of discussionsData?.threads?.qa || []) map[t.project] = t;
  return map;
}

function announcementsByTitle() {
  const map = {};
  for (const t of discussionsData?.threads?.announcements || []) map[t.title] = t;
  return map;
}

async function loadDiscussions() {
  try {
    const url = new URL('data/discussions.json', document.baseURI);
    url.searchParams.set('t', String(Math.floor(Date.now() / 60000)));
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function refreshLive(force = false) {
  const btn = document.getElementById('refresh-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Syncing...';
  }
  try {
    const [live, health] = await Promise.all([
      fetchLiveOrgStatus({ force, fallbackRepos: currentPayload.repos }),
      fetchDomainHealth(),
    ]);
    if (live && Array.isArray(live.repos)) {
      currentPayload = {
        ...live,
        domainHealth: health || currentPayload.domainHealth || null,
      };
      renderAll();
    } else if (health) {
      currentPayload = { ...currentPayload, domainHealth: health };
      renderOrgHealthAndKpis(currentPayload);
      renderStatusKpis(currentPayload);
      renderDomainHealth(health);
    }
  } catch (err) {
    const syncEl = document.getElementById('sync-meta-text');
    if (syncEl) {
      const note = err?.status === 403 ? 'GitHub API rate limit reached — showing cached snapshot' : 'Using synced snapshot';
      syncEl.textContent = note;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '↻ Refresh Live';
    }
  }
}

async function bootstrap() {
  const initialTheme = initThemeToggle();
  mountGiscus(initialTheme);

  // Wire controls
  const searchInput = document.getElementById('repo-search');
  const categoryFilter = document.getElementById('category-filter');
  const sortSelect = document.getElementById('repo-sort');
  const refreshBtn = document.getElementById('refresh-btn');
  const modalClose = document.getElementById('release-modal-close');
  const modalBackdrop = document.getElementById('release-modal');

  searchInput?.addEventListener('input', (e) => {
    filterState.query = e.target.value || '';
    renderRepoGrid(getFilteredRepos(), openReleaseModal, qaByProject());
  });

  categoryFilter?.addEventListener('change', (e) => {
    filterState.category = e.target.value || 'all';
    renderRepoGrid(getFilteredRepos(), openReleaseModal, qaByProject());
  });

  sortSelect?.addEventListener('change', (e) => {
    filterState.sort = e.target.value || 'featured';
    renderRepoGrid(getFilteredRepos(), openReleaseModal, qaByProject());
  });

  refreshBtn?.addEventListener('click', () => void refreshLive(true));
  modalClose?.addEventListener('click', closeReleaseModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeReleaseModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeReleaseModal();
    } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput?.focus();
    }
  });

  // Enrich OS detection with async high-entropy hints (Chromium) so the
  // first paint already picks the correct-arch installer; bounded so a
  // slow hint promise can never block rendering (sync detection is used).
  await Promise.race([
    enrichClientOs().catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);

  discussionsData = await loadDiscussions();

  // 1. Instant first paint from `data/status.json` snapshot
  const snap = await loadStaticSnapshot();
  if (snap && Array.isArray(snap.repos)) {
    currentPayload = { ...snap, source: 'snapshot' };
    renderAll();
  }

  // 2. Live refresh from GitHub REST API (uses 5-min localStorage cache)
  await refreshLive(false);
}

void bootstrap();
