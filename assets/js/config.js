/**
 * HELIX Origin Organization Portal — Central Configuration
 * Edit `repoMeta` whenever flagship repos, icons, or custom docs titles change.
 */

export const PORTAL_CONFIG = {
  orgLogin: 'HELIX-Origin-Dev',
  orgDisplayName: 'HELIX Origin',
  portalDomain: 'www.helix-origin.club',
  healthWorkerUrl: 'https://health.helix-origin.club/health',
  healthDashboardUrl: 'https://health.helix-origin.club/',
  wildcardDocsBase: 'helix-origin.club',
  cacheTtlMs: 5 * 60 * 1000, // 5-minute client-side cache for live GitHub API calls

  // Meta repositories automatically hidden from the public project catalog & CI matrix
  excludedRepos: ['.github', 'helix-origin-dev.github.io'],

  // Portal's own hostnames excluded from the Domain Health table (if you're viewing the portal, it's up!)
  excludedHealthHosts: ['www.helix-origin.club', 'helix-origin.club', 'helix-origin-dev.github.io'],

  // Giscus single-thread community integration (bound to HELIX-Origin-Dev/.github)
  giscus: {
    repo: 'HELIX-Origin-Dev/.github',
    repoId: 'R_kgDOWCsWNg',
    category: 'General',
    categoryId: 'DIC_kwDOWCsWNs4DMY99',
    mapping: 'specific',
    term: 'Guestbook & Comments',
    strict: '1',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    lang: 'en',
  },

  // Standard: each project's latest stable release is auto-announced as a comment in the
  // Guestbook & Comments discussion above (scripts/announce-releases.mjs, scheduled workflow).
  // Set enabled=false to stop all announcements without removing the workflow.
  releaseAnnouncements: {
    enabled: true,
  },

  // Guestbook role badges (hybrid sync): GitHub's API does not expose the Discussions
  // "Post as Admin" alias choice, so scripts/sync-guestbook-badges.mjs resolves each
  // comment author's highest ACTUAL role/group via the PAT (org membership role,
  // org teams, discussions-repo permission, association fallback — nothing hardcoded)
  // and syncs it into the comment body as a HELIX badge line. The custom giscus
  // themes (assets/css/giscus-*.css) hide the default association pill entirely, so
  // only this actual-role badge displays. A comment can opt out with
  // <!-- helix-role-badge:off --> in its body.
  commentBadges: {
    enabled: true,
  },

  // Per-repository curated metadata overrides (any unlisted org repo is still discovered automatically)
  repoMeta: {
    'lewdzone-launcher': {
      displayName: 'LewdZone Launcher',
      featured: true,
      category: 'Desktop & Mobile Launcher',
      fallbackDescription:
        'Clean, account-free cross-platform storefront, two-tier multi-host download manager, game library, and native Android companion for LewdZone.',
      docsTitle: 'LewdZone Launcher Docs',
      docsUrl: 'https://lewdzone-launcher.helix-origin.club/',
      icon: './assets/img/repos/lewdzone-launcher.png',
      previewImage: './assets/img/repos/lewdzone-launcher-preview.png',
      platforms: ['Windows', 'macOS', 'Linux', 'Android'],
      topics: ['helix-origin', 'electron', 'react', 'typescript', 'capacitor', 'android', 'game-launcher'],
    },
    'nh-reader': {
      displayName: 'NH Reader',
      featured: true,
      category: 'Desktop Doujin Reader',
      fallbackDescription:
        'Clean desktop doujin reader, two-layer hard-filtering catalog browser, Personal API Key account sync, and direct offline CBZ library for nhentai.net.',
      docsTitle: 'NH Reader Docs',
      docsUrl: 'https://nh-reader.helix-origin.club/',
      icon: './assets/img/repos/nh-reader.png',
      previewImage: './assets/img/repos/nh-reader-preview.png',
      platforms: ['Windows', 'macOS', 'Linux'],
      topics: ['helix-origin', 'electron', 'react', 'typescript', 'nhentai', 'doujin-reader', 'cbz'],
    },
    'r34v-player': {
      displayName: 'R34V Player',
      featured: true,
      category: 'Desktop & Mobile Video Client',
      fallbackDescription:
        'Ad-free cross-platform desktop & Android client with an enhanced HTML5 video player, progressive stream proxy, two-layer hard-filtering, account sync, and offline MP4 library for rule34video.com.',
      docsTitle: 'R34V Player Docs',
      docsUrl: 'https://r34v-player.helix-origin.club/',
      icon: './assets/img/repos/r34v-player.png',
      previewImage: './assets/img/repos/r34v-player-preview.png',
      platforms: ['Windows', 'macOS', 'Linux', 'Android'],
      topics: ['helix-origin', 'electron', 'react', 'typescript', 'capacitor', 'android', 'video-player', 'adblock'],
    },
    'windows-cfa-manager': {
      displayName: 'Windows CFA Manager',
      featured: false,
      category: 'Windows Security TUI',
      fallbackDescription:
        'Compact PowerShell 5.1 & 7+ TUI and CLI for safely bulk-managing Windows Defender Controlled Folder Access with multi-layer safety scanning and JSON rollback snapshots.',
      docsTitle: 'Windows CFA Manager Docs',
      docsUrl: 'https://windows-cfa-manager.helix-origin.club/',
      icon: './assets/img/repos/windows-cfa-manager.png',
      previewImage: './assets/img/repos/windows-cfa-manager-preview.png',
      platforms: ['Windows', 'PowerShell 5.1', 'PowerShell 7+'],
      topics: ['helix-origin', 'windows', 'powershell', 'tui', 'windows-defender', 'security', 'cfa'],
    },
    'windows-mklink-tui': {
      displayName: 'Windows MKLink TUI',
      featured: false,
      category: 'Windows System TUI',
      fallbackDescription:
        'Compact PowerShell 5.1 & 7+ TUI and CLI for native Windows mklink (Symlinks, Junctions, Hardlinks) with pre-flight NTFS validation, safe unlinking, and JSON manifests.',
      docsTitle: 'Windows MKLink TUI Docs',
      docsUrl: 'https://windows-mklink-tui.helix-origin.club/',
      icon: './assets/img/repos/windows-mklink-tui.png',
      previewImage: './assets/img/repos/windows-mklink-tui-preview.png',
      platforms: ['Windows', 'PowerShell 5.1', 'PowerShell 7+'],
      topics: ['helix-origin', 'windows', 'powershell', 'tui', 'mklink', 'symlinks', 'ntfs'],
    },
    'windows-utility-manager': {
      displayName: 'Windows Utility Manager',
      featured: true,
      category: 'Windows Utility TUI',
      fallbackDescription:
        'Compact PowerShell 5.1 & 7+ TUI and CLI catalog for built-in Windows admin tools — native utilities, Sysinternals per-tool, PowerToys per-module, and Optional Features with safety gates plus explicit opt-in installs.',
      docsTitle: 'Windows Utility Manager Docs',
      docsUrl: 'https://windows-utility-manager.helix-origin.club/',
      icon: './assets/img/repos/windows-utility-manager.png',
      previewImage: './assets/img/repos/windows-utility-manager-preview.png',
      platforms: ['Windows', 'PowerShell 5.1', 'PowerShell 7+'],
      topics: ['helix-origin', 'windows', 'powershell', 'tui', 'sysinternals', 'powertoys', 'winget'],
    },
    'helix-standards': {
      displayName: 'HELIX Standards',
      featured: false,
      category: 'Antigravity Plugin',
      fallbackDescription:
        'Official HELIX Origin Antigravity plugin containing always-on engineering guardrails, per-OS security baselines, Git/GitHub CLI rules, and cross-OS installers.',
      docsTitle: 'HELIX Standards Docs',
      docsUrl: 'https://helix-standards.helix-origin.club/',
      icon: './assets/img/repos/helix-standards.png',
      previewImage: './assets/img/repos/helix-standards-preview.png',
      platforms: ['Windows', 'macOS', 'Linux'],
      topics: ['helix-origin', 'antigravity', 'plugin', 'standards', 'skills', 'git', 'security'],
    },
  },
};

export const LANGUAGE_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  SCSS: '#c6538c',
  CSS: '#563d7c',
  HTML: '#e34c26',
  Java: '#b07219',
  Kotlin: '#A97BFF',
  Rust: '#dea584',
  Python: '#3572A5',
  Shell: '#89e051',
  PowerShell: '#012456',
};
