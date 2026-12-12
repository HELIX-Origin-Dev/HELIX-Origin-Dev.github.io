/**
 * Zero-build page assembly (just-the-docs/Jekyll analogue without Jekyll).
 *
 * Reads each page source (front-matter comment + <main> content) and
 * composes the final HTML from:
 *   _layouts/{layout}.html   page skeleton (default/page/home)
 *   _includes/header.html    shared header partial (tokens filled here)
 *   _includes/footer.html    shared footer partial
 *   _includes/modal.html     release-notes modal (front matter modal: true)
 *   _config.yml              site config (title/description/org/portal/aux)
 *   _data/nav.yml            navigation list (nav_order)
 *   _sass/*.css              copied to <out>/assets/css/
 *
 * Usage: node scripts/build-pages.mjs <outDir>   (default: _site)
 * The vendored js-yaml (assets/js/vendor/) is required directly —
 * no npm install needed. Runtime JS includes injection is not used;
 * assembled pages are complete static HTML.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const yaml = require('../assets/js/vendor/js-yaml.min.js');

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.resolve(process.argv[2] || path.join(ROOT_DIR, '_site'));

// Bump manually whenever CSS/JS assets change (cache-busting ?v=).
const ASSET_VERSION = '20261212l';

const PAGES = [
  { src: 'index.html', out: 'index.html' },
  { src: 'projects/index.html', out: 'projects/index.html' },
  { src: 'releases/index.html', out: 'releases/index.html' },
  { src: 'status/index.html', out: 'status/index.html' },
];

const DEFAULT_NAV = [
  { title: 'Flagships', url: '/#spotlight-section', nav_order: 1 },
  { title: 'Projects', url: '/projects/', nav_order: 2 },
  { title: 'Releases', url: '/releases/', nav_order: 3 },
  { title: 'Community', url: '/#community', nav_order: 4 },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function applyTokens(template, tokens) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : match
  );
}

function loadYaml(file, fallback) {
  try {
    return yaml.load(fs.readFileSync(path.join(ROOT_DIR, file), 'utf8')) ?? fallback;
  } catch (err) {
    console.warn(`[build-pages] WARN: could not load ${file} (${err.message}) — using defaults`);
    return fallback;
  }
}

const siteConfig = loadYaml('_config.yml', {});
const navData = loadYaml('_data/nav.yml', DEFAULT_NAV);
const navItems = (Array.isArray(navData) && navData.length ? navData : DEFAULT_NAV)
  .filter((item) => item && typeof item.title === 'string' && typeof item.url === 'string')
  .slice()
  .sort((a, b) => (Number(a.nav_order) || 0) - (Number(b.nav_order) || 0));

function rebasedUrl(root, url) {
  return root + String(url).replace(/^\//, '');
}

function navLinkHTML(item, root, currentSegment) {
  const currentAttr =
    currentSegment && String(item.url).includes(`/${currentSegment}/`) ? ' aria-current="page"' : '';
  return `<a href="${escapeHtml(rebasedUrl(root, item.url))}"${currentAttr}>${escapeHtml(item.title)}</a>`;
}

function headerTokens(root, currentSegment) {
  return {
    ROOT: escapeHtml(root),
    BRAND_HREF: escapeHtml(root ? root : '#top'),
    NAV_DESKTOP: navItems.map((item) => navLinkHTML(item, root, currentSegment)).join('\n        '),
    NAV_MOBILE: navItems.map((item) => navLinkHTML(item, root, currentSegment)).join('\n      '),
    STATUS_HREF: escapeHtml(`${root}status/`),
    GITHUB_ORG_URL: escapeHtml(
      siteConfig.aux_links?.['GitHub Org'] || 'https://github.com/HELIX-Origin-Dev'
    ),
  };
}

function footerTokens(root) {
  return {
    ROOT: escapeHtml(root),
    HOME_HREF: escapeHtml(root || './'),
    ORG_LOGIN: escapeHtml(siteConfig.org?.login || 'HELIX-Origin-Dev'),
    DOMAIN: escapeHtml(siteConfig.portal?.domain || 'www.helix-origin.club'),
  };
}

function parseSource(file) {
  const text = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
  const match = text.match(/^<!--\n---\n([\s\S]*?)\n---\n-->\n\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing front matter + content structure`);
  const frontMatter = yaml.load(match[1]) || {};
  return { frontMatter, content: match[2].trim() + '\n' };
}

const headerTpl = fs.readFileSync(path.join(ROOT_DIR, '_includes/header.html'), 'utf8');
const footerTpl = fs.readFileSync(path.join(ROOT_DIR, '_includes/footer.html'), 'utf8');
const modalTpl = fs.readFileSync(path.join(ROOT_DIR, '_includes/modal.html'), 'utf8');

for (const page of PAGES) {
  const { frontMatter, content } = parseSource(page.src);
  const permalink = frontMatter.permalink || '/';
  const segments = permalink.split('/').filter(Boolean);
  const root = segments.length ? '../'.repeat(segments.length) : '';
  const currentSegment = segments[0] || '';

  const layoutName = frontMatter.layout || 'default';
  const layoutPath = path.join(ROOT_DIR, `_layouts/${layoutName}.html`);
  const layout = fs.existsSync(layoutPath)
    ? fs.readFileSync(layoutPath, 'utf8')
    : fs.readFileSync(path.join(ROOT_DIR, '_layouts/default.html'), 'utf8');

  const domain = siteConfig.portal?.domain || 'www.helix-origin.club';
  const tokens = {
    TITLE: escapeHtml(frontMatter.title || siteConfig.title || 'HELIX Origin'),
    DESCRIPTION: escapeHtml(frontMatter.description || siteConfig.description || ''),
    CANONICAL_URL: `https://${domain}${permalink}`,
    ROOT: escapeHtml(root),
    ASSET_VERSION,
    HEADER: applyTokens(headerTpl, headerTokens(root, currentSegment)),
    CONTENT: content,
    MODAL: frontMatter.modal === true ? modalTpl.trim() : '',
    FOOTER: applyTokens(footerTpl, footerTokens(root)),
  };

  const html = applyTokens(layout, tokens);
  const leftover = html.match(/\{\{(\w+)\}\}/g);
  if (leftover) {
    throw new Error(`${page.src}: unresolved layout tokens ${[...new Set(leftover)].join(', ')}`);
  }

  // Regression guard: token substitution must never duplicate
  // document structure (e.g. token syntax listed inside an HTML
  // comment in a layout gets substituted there too, and the first
  // --> in the injected content then dumps a duplicate copy).
  for (const tag of ['<header', '<main', '<footer']) {
    const occurrences = html.split(tag).length - 1;
    if (occurrences !== 1) {
      throw new Error(`${page.src}: expected exactly 1 "${tag}" in assembled output, found ${occurrences}`);
    }
  }

  const outPath = path.join(OUT_DIR, page.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
  console.log(`built ${page.out} (layout=${layoutName}, root="${root}")`);
}

// _sass/ is the CSS source module dir; serve its files as assets/css/.
const sassDir = path.join(ROOT_DIR, '_sass');
const cssOutDir = path.join(OUT_DIR, 'assets/css');
fs.mkdirSync(cssOutDir, { recursive: true });
for (const file of fs.readdirSync(sassDir).filter((f) => f.endsWith('.css'))) {
  fs.copyFileSync(path.join(sassDir, file), path.join(cssOutDir, file));
  console.log(`copied _sass/${file} -> assets/css/${file}`);
}

console.log('build-pages complete');
