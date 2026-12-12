const THEME_KEY = 'helix_portal_theme_v1';

export function getActiveTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function giscusThemeFor(theme) {
  // Custom HELIX themes (giscus base 'light' / 'dark_dimmed' + badge pill
  // and comment-badge overrides) hosted on this origin; giscus loads the
  // CSS URL inside its iframe and swaps it on setConfig theme changes.
  const cssBase = new URL('/assets/css/', window.location.origin).href;
  return theme === 'light'
    ? `${cssBase}giscus-light.css?v=20261212l`
    : `${cssBase}giscus-dark_dimmed.css?v=20261212l`;
}

export function syncGiscusTheme(theme) {
  const iframe = document.querySelector('iframe.giscus-frame');
  if (!iframe || !iframe.contentWindow) return;
  iframe.contentWindow.postMessage(
    {
      giscus: {
        setConfig: {
          theme: giscusThemeFor(theme),
        },
      },
    },
    'https://giscus.app'
  );
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.textContent = theme === 'dark' ? '☀' : '☾';
  }
  syncGiscusTheme(theme);
}

export function initThemeToggle() {
  const initial = getActiveTheme();
  applyTheme(initial);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }
  return initial;
}
