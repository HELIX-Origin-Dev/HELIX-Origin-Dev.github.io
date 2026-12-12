/**
 * Shared header include (just-the-docs `_includes/header` analogue).
 *
 * Rendered into `<div data-include="header" data-root=".." data-current="..">`
 * placeholders by assets/js/includes/render.js. Navigation comes from
 * _config.yml `nav` (loaded by site-config.js) sorted by nav_order,
 * falling back to config.js `navItems`. System Status is never a nav
 * item — the header status button already links there.
 */
import { PORTAL_CONFIG } from '../config.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function navItems() {
  const fromYaml = PORTAL_CONFIG.__siteConfig?.nav;
  const source = Array.isArray(fromYaml) && fromYaml.length ? fromYaml : PORTAL_CONFIG.navItems || [];
  return source
    .filter((item) => item && typeof item.title === 'string' && typeof item.url === 'string')
    .slice()
    .sort((a, b) => (Number(a.nav_order) || 0) - (Number(b.nav_order) || 0));
}

function rebasedUrl(root, url) {
  return root + String(url).replace(/^\//, '');
}

function isCurrent(url, current) {
  if (!current || current === 'home') return false;
  return String(url).includes(`/${current}/`);
}

export function headerHTML({ root = '', current = '' } = {}) {
  const items = navItems();
  const githubOrgUrl =
    PORTAL_CONFIG.__siteConfig?.aux_links?.['GitHub Org'] ||
    PORTAL_CONFIG.auxLinks?.['GitHub Org'] ||
    'https://github.com/HELIX-Origin-Dev';
  const brandHref = root ? root : '#top';

  const navLink = (item) => {
    const currentAttr = isCurrent(item.url, current) ? ' aria-current="page"' : '';
    return `<a href="${escapeHtml(rebasedUrl(root, item.url))}"${currentAttr}>${escapeHtml(item.title)}</a>`;
  };

  return `
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${escapeHtml(brandHref)}" aria-label="HELIX Origin Home">
        <img src="${escapeHtml(root)}assets/img/logo.svg" alt="HELIX Origin" />
        <span>HELIX Origin</span>
      </a>

      <nav class="nav-links" aria-label="Primary navigation">
        ${items.map(navLink).join('\n        ')}
      </nav>

      <div class="header-actions">
        <button
          id="nav-toggle"
          class="btn btn-icon nav-toggle"
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded="false"
          aria-controls="mobile-nav"
        >
          ☰
        </button>
        <a
          id="org-health-pill"
          class="btn btn-icon status-icon-btn"
          href="${escapeHtml(root)}status/"
          aria-label="System Status: Checking..."
          title="System Status: Checking..."
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
          </svg>
          <span class="status-dot" aria-hidden="true"></span>
        </a>
        <button
          id="theme-toggle"
          class="btn btn-icon"
          type="button"
          aria-label="Toggle color theme"
          title="Toggle Dark / Light Theme"
        >
          ☀
        </button>
        <a
          id="github-org-link"
          class="btn btn-sm btn-primary"
          href="${escapeHtml(githubOrgUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub Org
        </a>
      </div>
    </div>

    <nav id="mobile-nav" class="mobile-nav" aria-label="Mobile navigation" hidden>
      ${items.map(navLink).join('\n      ')}
    </nav>
  </header>`;
}
