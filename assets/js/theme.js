const THEME_KEY = 'helix_portal_theme_v1';

export function getActiveTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function giscusThemeFor(theme) {
  return theme === 'light' ? 'light' : 'dark_dimmed';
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
