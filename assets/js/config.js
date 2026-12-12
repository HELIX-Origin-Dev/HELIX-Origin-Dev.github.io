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

  // Giscus = GitHub login + posting transport ONLY (bound to
  // HELIX-Origin-Dev/.github). Its timeline is hidden by the custom
  // themes. The left sidebar selects the active discussion; app.js
  // retargets this box at the selected thread via giscus setConfig
  // (term/category/categoryId from generated data). The term/category
  // below are only the pre-data fallback for the initial mount; the
  // legacy Guestbook thread is never selected by the sidebar.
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

  // Standard: each project's latest stable release gets its OWN discussion thread in
  // the Announcements category (scripts/announce-releases.mjs, scheduled workflow),
  // linked from the portal's release cards. Set enabled=false to disable.
  releaseAnnouncements: {
    enabled: true,
    category: 'Announcements',
    limit: 20,
  },

  // Discussion routing (deterministic, one thread per purpose — no single
  // catch-all guestbook thread anymore):
  //  - announcements: one thread per release (title = release name)
  //  - qa:            one "<Project> — Q&A" thread per repoMeta project
  // Generated site-side into data/discussions.json by
  // scripts/generate-guestbook.mjs (incl. categoryId per thread, used
  // to retarget the giscus comment box); missing threads are skipped
  // with a warning (seed them via the .github repo's seed-discussions
  // workflow). The portal's left sidebar lists the Q&A threads
  // (selected thread's comments render in the main pane); the
  // newest Announcement thread shows in a read-only panel above
  // (maintainer-post-only category, never selectable/commentable).
  // The legacy "Guestbook & Comments" thread remains on GitHub with its
  // comments intact but is no longer surfaced on the portal.
  discussionThreads: [
    { key: 'announcements', category: 'Announcements', listAll: true, limit: 20 },
    { key: 'qa', category: 'Q&A', perProject: true },
  ],

  // Discussion role badges (server-resolved): GitHub's API does not expose the
  // Discussions "Post as Admin" alias choice, so scripts/generate-guestbook.mjs
  // resolves each comment author's highest ACTUAL role/group via the PAT (org
  // membership role, org teams, discussions-repo permission, association fallback
  // — nothing hardcoded) into data/discussions.json, rendered by the portal as a
  // header pill. Roles are never written into comment bodies; legacy badge lines
  // are stripped. A comment can opt out of its pill with
  // <!-- helix-role-badge:off --> in its body.
  commentBadges: {
    enabled: true,
  },

  // Per-repository curated metadata overrides (any unlisted org repo is still discovered automatically)
  repoMeta: {
    'lz-launcher': {
      displayName: 'LZ Launcher',
      featured: true,
      category: 'Desktop Launcher',
      fallbackDescription:
        'Clean, account-free cross-platform desktop storefront, two-tier multi-host download manager, and game library for LewdZone.',
      docsTitle: 'LZ Launcher Docs',
      docsUrl: 'https://lz-launcher.helix-origin.club/',
      icon: './assets/img/repos/lz-launcher.png',
      previewImage: './assets/img/repos/lz-launcher-preview.png',
      platforms: ['Windows', 'macOS', 'Linux'],
      topics: ['helix-origin', 'electron', 'react', 'typescript', 'game-launcher'],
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
