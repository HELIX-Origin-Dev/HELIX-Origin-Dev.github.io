/**
 * Include renderer (zero-build `_includes/` analogue): fills every
 * `<div data-include="header|footer" data-root=".." data-current="..">`
 * placeholder with the shared partials from header.js/footer.js.
 * Runs in bootstrap after site-config load and before theme/nav
 * wiring, so injected controls (theme toggle, hamburger, status
 * pill) exist before listeners/renderers attach.
 */
import { headerHTML } from './header.js';
import { footerHTML } from './footer.js';

export function renderIncludes() {
  document.querySelectorAll('[data-include="header"]').forEach((host) => {
    host.innerHTML = headerHTML({
      root: host.dataset.root || '',
      current: host.dataset.current || '',
    });
  });
  document.querySelectorAll('[data-include="footer"]').forEach((host) => {
    host.innerHTML = footerHTML({ root: host.dataset.root || '' });
  });
}
