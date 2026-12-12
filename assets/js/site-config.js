/**
 * Runtime site configuration loader (`_config.yml`, just-the-docs style).
 *
 * Fetches /_config.yml, parses it with the vendored js-yaml
 * (assets/js/vendor/js-yaml.min.js, MIT), and merges supported keys
 * over the PORTAL_CONFIG defaults from config.js. This is a
 * zero-build adaptation of the Jekyll model: no conversion to
 * Jekyll, and ANY failure (missing file, parse error, file://
 * preview, no js-yaml global) falls back to the config.js defaults
 * unchanged, so the site behaves exactly as before.
 */
import { PORTAL_CONFIG } from './config.js';

let loadPromise = null;

function pickString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function applyConfig(yaml) {
  if (!yaml || typeof yaml !== 'object') return;

  const orgLogin = pickString(yaml.org?.login);
  if (orgLogin) PORTAL_CONFIG.orgLogin = orgLogin;

  const orgDisplayName = pickString(yaml.org?.display_name);
  if (orgDisplayName) PORTAL_CONFIG.orgDisplayName = orgDisplayName;

  const portal = yaml.portal || {};
  const domain = pickString(portal.domain);
  if (domain) PORTAL_CONFIG.portalDomain = domain;

  const healthWorkerUrl = pickString(portal.health_worker_url);
  if (healthWorkerUrl) PORTAL_CONFIG.healthWorkerUrl = healthWorkerUrl;

  const healthDashboardUrl = pickString(portal.health_dashboard_url);
  if (healthDashboardUrl) PORTAL_CONFIG.healthDashboardUrl = healthDashboardUrl;

  const wildcardDocsBase = pickString(portal.wildcard_docs_base);
  if (wildcardDocsBase) PORTAL_CONFIG.wildcardDocsBase = wildcardDocsBase;

  // Raw parsed config kept for includes (nav list, aux links, footer).
  PORTAL_CONFIG.__siteConfig = yaml;
}

export async function loadSiteConfig() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      await import('./vendor/js-yaml.min.js');
      const parseYaml = window.jsyaml?.load;
      if (typeof parseYaml !== 'function') {
        throw new Error('vendored js-yaml global unavailable');
      }
      const url = new URL('/_config.yml', window.location.origin);
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching _config.yml`);
      const yaml = parseYaml(await res.text());
      applyConfig(yaml);
    } catch (err) {
      console.warn('[site-config] _config.yml unavailable — using config.js defaults:', err?.message || err);
    }
    return PORTAL_CONFIG;
  })();
  return loadPromise;
}
