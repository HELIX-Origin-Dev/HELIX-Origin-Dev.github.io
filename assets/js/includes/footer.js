/**
 * Shared footer include (just-the-docs `_includes/footer` analogue).
 * Rendered into `<div data-include="footer" data-root="..">`
 * placeholders by assets/js/includes/render.js.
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

export function footerHTML({ root = '' } = {}) {
  const home = root || './';
  const orgLogin = PORTAL_CONFIG.orgLogin || 'HELIX-Origin-Dev';
  const domain = PORTAL_CONFIG.portalDomain || 'www.helix-origin.club';
  return `
  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>HELIX Origin</strong> (<span class="mono">${escapeHtml(orgLogin)}</span>) •
        <a href="https://${escapeHtml(domain)}/">${escapeHtml(domain)}</a>
      </div>
      <div class="footer-links">
        <a href="${escapeHtml(home)}">Portal Home</a>
        <a href="${escapeHtml(root)}projects/">Projects</a>
        <a href="${escapeHtml(root)}releases/">Releases</a>
        <a href="${escapeHtml(root)}status/">System Status</a>
        <a href="https://github.com/${escapeHtml(orgLogin)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://github.com/${escapeHtml(orgLogin)}/.github/discussions" target="_blank" rel="noopener noreferrer">
          Discussions
        </a>
        <a
          href="https://github.com/${escapeHtml(orgLogin)}/lz-launcher/security/advisories/new"
          target="_blank"
          rel="noopener noreferrer"
        >
          Security
        </a>
      </div>
    </div>
  </footer>`;
}
