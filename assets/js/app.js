import { PORTAL_CONFIG } from './config.js';
import { enrichClientOs, fetchDomainHealth, fetchLiveOrgStatus, loadStaticSnapshot } from './api.js';
import {
  closeReleaseModal,
  openReleaseModal,
  pickDefaultDiscussion,
  renderCIMatrix,
  renderDiscussions,
  renderDomainHealth,
  renderFeaturedSpotlight,
  renderOrgHealthAndKpis,
  renderReleasesFeed,
  renderRepoGrid,
  renderStatusKpis,
} from './render.js';
import { getActiveTheme, giscusThemeFor, initThemeToggle } from './theme.js';
import { loadSiteConfig } from './site-config.js';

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
  renderFeaturedSpotlight(repos, openReleaseModal);
  populateCategories(repos);
  renderRepoGrid(getFilteredRepos(), openReleaseModal);
  renderDomainHealth(currentPayload.domainHealth || null);
  renderCIMatrix(repos);
  renderReleasesFeed(repos, openReleaseModal, releasesThread());
  const activeThread = renderDiscussions(discussionsData, handleDiscussionSelect, handleDiscussionReply);
  if (activeThread) syncGiscusThread(activeThread);
}

// Hybrid giscus: retained ONLY as the GitHub sign-in + comment box
// (its timeline is hidden by the custom themes). Thread display and
// routing are handled by our generated discussions data + renderer:
// the sidebar selects the active category, and the comment box
// posts into that category's dedicated discussion thread (or the
// viewed user thread). Target changes REMOUNT the widget with fresh
// data-term/category/category-id: runtime setConfig retargeting did
// not update giscus's search category, so posts created duplicate
// threads instead of finding the existing dedicated thread
// (observed live: duplicate "General discussion" threads).
// Giscus session token persists in its own localStorage origin
// across remounts, so users stay signed in.
let mountedGiscusKey = null;

function mountGiscus(thread) {
  const host = document.getElementById('giscus-container');
  if (!host) return;
  const key = thread ? `${thread.category || ''}:${thread.title}` : null;
  if (key && key === mountedGiscusKey && host.querySelector('iframe,script')) return;
  if (!key && host.querySelector('script')) return;
  mountedGiscusKey = key;
  host.textContent = '';

  const g = PORTAL_CONFIG.giscus;
  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.setAttribute('data-repo', g.repo);
  script.setAttribute('data-repo-id', g.repoId);
  script.setAttribute('data-category', thread?.category || g.category);
  if (thread?.categoryId) {
    script.setAttribute('data-category-id', thread.categoryId);
  } else if (!thread) {
    script.setAttribute('data-category-id', g.categoryId);
  }
  script.setAttribute('data-mapping', g.mapping);
  script.setAttribute('data-term', thread?.title || g.term);
  script.setAttribute('data-strict', g.strict);
  script.setAttribute('data-reactions-enabled', g.reactionsEnabled);
  script.setAttribute('data-emit-metadata', g.emitMetadata);
  script.setAttribute('data-input-position', g.inputPosition);
  script.setAttribute('data-theme', giscusThemeFor(getActiveTheme()));
  script.setAttribute('data-lang', g.lang);
  script.setAttribute('data-loading', 'lazy');
  host.appendChild(script);
}

function newDiscussionUrl(thread) {
  const slug =
    thread.categorySlug ||
    String(thread.category || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const base = `https://github.com/${PORTAL_CONFIG.giscus.repo}/discussions/new`;
  return slug ? `${base}?category=${encodeURIComponent(slug)}` : base;
}

/** The thread site comments actually post into: the dedicated
 *  discussion thread for the selected primary category
 *  ("<Primary> discussion", else the primary's first non-seeded
 *  thread) when a seeded explainer is viewed; otherwise the
 *  viewed thread itself. */
function commentTargetFor(thread) {
  if (!thread.seeded) return thread;
  const primary = thread.primary || thread.category;
  const pool = [
    ...(discussionsData?.threads?.qa || []).map((t) => ({ ...t, primary: 'Q&A' })),
    ...(discussionsData?.threads?.general || []).map((t) => ({ ...t, primary: 'General' })),
  ].filter((t) => t.primary === primary);
  // Prefer the dedicated thread actually carrying comments if a
  // duplicate was ever created (giscus created one live when
  // setConfig retargeting failed to find the seeded thread).
  const dedicated = pool
    .filter((t) => t.title === `${primary} discussion`)
    .sort(
      (a, b) =>
        (b.commentCount || 0) - (a.commentCount || 0) ||
        Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0)
    );
  if (dedicated[0]) return dedicated[0];
  const firstUserThread = pool.find((t) => !t.seeded);
  if (firstUserThread) return firstUserThread;
  // No discussion thread exists in this category yet and none is
  // seeded: synthesize the dedicated target — giscus creates the
  // "<Primary> discussion" thread on the first comment posted.
  return {
    title: `${primary} discussion`,
    category: primary,
    categoryId: thread.categoryId || pool[0]?.categoryId || null,
    primary,
    seeded: false,
    synthetic: true,
  };
}

/** Points the comment UI at the selected discussion.
 *  The giscus box (GitHub login + posting transport) is ALWAYS
 *  visible — users must have a way to sign in or they can never
 *  comment. Seeded explainer threads are read-only for
 *  non-maintainers: when one is viewed, the box retargets to
 *  the dedicated discussion thread for that primary category;
 *  if none exists yet, the box stays aimed at the explainer
 *  (sign-in still works) and the "start a new discussion" link
 *  is shown alongside. The widget remounts with fresh
 *  term/category attrs per target (setConfig retargeting created
 *  duplicate threads live — see mountGiscus note). */
function syncGiscusThread(thread) {
  if (!thread) return;

  const loginBlock = document.getElementById('giscus-login-block');
  const newRow = document.getElementById('new-discussion-row');
  const viewedSeeded = Boolean(thread.seeded);
  const target = commentTargetFor(thread);
  const noDedicatedYet = viewedSeeded && !target;

  if (loginBlock) loginBlock.hidden = false;
  if (newRow) {
    newRow.hidden = !noDedicatedYet;
    if (noDedicatedYet) {
      const label = thread.primary || thread.category || 'this category';
      const note = document.getElementById('new-discussion-note');
      if (note) {
        note.textContent = `“${thread.title}” is a seeded thread — read-only for non-maintainers, and no discussion thread exists in ${label} yet. Start the first one:`;
      }
      const link = document.getElementById('new-discussion-link');
      if (link) {
        link.href = newDiscussionUrl(thread);
        link.textContent = `Start a new discussion in ${label}`;
      }
    }
  }

  // Fall back to the viewed thread itself when no dedicated
  // thread exists yet so the sign-in button is always present.
  thread = target || thread;

  const note = document.getElementById('giscus-signin-note');
  if (note) {
    note.textContent = noDedicatedYet
      ? `Sign in with GitHub (seeded thread — read-only for non-maintainers):`
      : `Commenting in “${thread.title}” — sign in with GitHub:`;
  }

  mountGiscus(thread);
}

function handleDiscussionSelect(thread) {
  syncGiscusThread(thread);
}

/** Reply button on a rendered comment: aim the box at that
 *  comment's thread, label it as a reply to the author, and
 *  scroll it into view. The posted message lands as a comment
 *  in the thread it replies to (giscus is login/posting only). */
function handleDiscussionReply(thread, comment) {
  syncGiscusThread(thread);
  const note = document.getElementById('giscus-signin-note');
  if (note) {
    note.textContent = `Replying to @${comment?.author?.login || 'unknown'} in “${thread.title}” — sign in with GitHub:`;
  }
  document.getElementById('giscus-login-block')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

let discussionsData = null;

function releasesThread() {
  // Standing Releases purpose thread in Announcements (release
  // announcements are comments posted into it).
  const threads = discussionsData?.threads?.announcements || [];
  return (
    threads.find((t) => t.purpose === 'Releases') ||
    threads.find((t) => t.title === 'Releases') ||
    null
  );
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
  // Site config (_config.yml, just-the-docs style) merges over
  // config.js defaults; any failure leaves defaults untouched.
  // Header/footer partials are inlined at build time
  // (scripts/build-pages.mjs), so controls exist in the served
  // HTML before theme/hamburger wiring below.
  await loadSiteConfig();

  const initialTheme = initThemeToggle();

  // Mobile hamburger menu (button/panel only rendered <=980px via
  // CSS; wiring is guarded for pages without the elements).
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (navToggle && mobileNav) {
    const setOpen = (open) => {
      mobileNav.hidden = !open;
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.textContent = open ? '✕' : '☰';
    };
    navToggle.addEventListener('click', () => setOpen(mobileNav.hidden));
    mobileNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.hidden) setOpen(false);
    });
  }

  // Wire controls
  const searchInput = document.getElementById('repo-search');
  const categoryFilter = document.getElementById('category-filter');
  const sortSelect = document.getElementById('repo-sort');
  const refreshBtn = document.getElementById('refresh-btn');
  const modalClose = document.getElementById('release-modal-close');
  const modalBackdrop = document.getElementById('release-modal');

  searchInput?.addEventListener('input', (e) => {
    filterState.query = e.target.value || '';
    renderRepoGrid(getFilteredRepos(), openReleaseModal);
  });

  categoryFilter?.addEventListener('change', (e) => {
    filterState.category = e.target.value || 'all';
    renderRepoGrid(getFilteredRepos(), openReleaseModal);
  });

  sortSelect?.addEventListener('change', (e) => {
    filterState.sort = e.target.value || 'featured';
    renderRepoGrid(getFilteredRepos(), openReleaseModal);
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
  // Mount giscus aimed at the default active discussion; sidebar
  // selections retarget it via syncGiscusThread (setConfig).
  mountGiscus(pickDefaultDiscussion(discussionsData));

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
