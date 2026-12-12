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

  // Fallback site navigation (just-the-docs `nav` + `nav_order` model).
  // Overridden by _config.yml `nav` when the runtime loader succeeds
  // (assets/js/site-config.js); mirrored there — keep both in sync.
  // System Status is intentionally absent: the header status button
  // already links there on every page.
  navItems: [
    { title: 'Flagships', url: '/#spotlight-section', nav_order: 1 },
    { title: 'Projects', url: '/projects/', nav_order: 2 },
    { title: 'Releases', url: '/releases/', nav_order: 3 },
    { title: 'Community', url: '/#community', nav_order: 4 },
  ],

  // Fallback auxiliary links (just-the-docs `aux_links`), overridden
  // by _config.yml `aux_links` when loaded.
  auxLinks: {
    'GitHub Org': 'https://github.com/HELIX-Origin-Dev',
  },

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
    term: 'Instructions',
    strict: '1',
    reactionsEnabled: '1',
    emitMetadata: '0',
    inputPosition: 'top',
    lang: 'en',
  },

  // Standard: announcements are three standing purpose THREADS in the
  // Announcements category — Releases, Docs, General (seeded) — that
  // simply receive comments per eligible update (scripts/announce-
  // releases.mjs scheduled + per-repo sender dispatch; detailed-but-
  // concise summaries, marker-deduped). GitHub discussions have no
  // subcategories — the org's categories are exactly: Announcements,
  // General, Ideas, Polls, Q&A, Show and tell. The site displays only
  // the newest announcement COMMENT across the purpose threads,
  // read-only; release cards link to the Releases thread.
  // Set enabled=false to disable.
  releaseAnnouncements: {
    enabled: true,
    category: 'Announcements',
    limit: 20,
  },

  // Discussion model (Primary > Sub > Thread; no per-project categories):
  //  - Primary:     a GitHub Discussions category (Q&A, General).
  //  - Sub:         a topic subcategory within the primary (below),
  //                 classified in the generator from the thread title
  //                 ([Help]/[Troubleshooting]/[Feature] prefixes, then
  //                 keyword match, else the General fallback topic).
  //  - Thread:      an individual discussion in that subcategory.
  // The portal sidebar selects Primary > Sub; the main pane lists the
  // sub's threads, clicking one shows its comments, and the comment
  // box posts into that selected thread. Announcement purpose
  // threads are NOT sidebar primaries: the site shows only the
  // newest announcement comment across them in a read-only panel
  // (maintainer-post-only, never selectable/commentable). There is
  // no single catch-all
  // guestbook surface anymore; the legacy Guestbook thread is simply
  // one General-category thread among others.
  // Generated site-side into data/discussions.json by
  // scripts/generate-guestbook.mjs (incl. categoryId + topic per
  // thread; categoryId retargets the giscus comment box).
  discussionThreads: [
    {
      key: 'announcements',
      // The one Announcements GitHub category, holding the standing
      // Releases/Docs/General purpose threads. The site shows only
      // the newest comment across them (read-only panel).
      category: 'Announcements',
      listAll: true,
      limit: 20,
    },
    { key: 'qa', category: 'Q&A', listAll: true, limit: 50 },
    { key: 'general', category: 'General', listAll: true, limit: 50 },
  ],

  // Topic subcategories for the Q&A and General primaries, in sidebar
  // order. Keyword lists are matched (lowercase substring) against
  // the thread TITLE by the generator; explicit title
  // prefixes ([Help], [Troubleshooting], [Feature Request]) win.
  // Threads matching nothing fall back to the General topic.
  // Non-announcement categories each have a single seeded purpose
  // thread (e.g. the one Q&A thread) — no per-project threads.
  discussionTopics: [
    {
      name: 'Help & Support',
      keywords: ['help', 'support', 'how to', 'how do', 'question', 'install', 'setup', 'getting started', 'guide'],
    },
    {
      name: 'Troubleshooting',
      keywords: ['troubleshoot', 'bug', 'crash', 'error', 'broken', 'failed', 'failure', 'problem', 'issue', 'fix'],
    },
    {
      name: 'Feature Requests',
      keywords: ['feature request', 'feature', 'suggestion', 'idea', 'enhancement', 'roadmap', 'request'],
    },
  ],

  // Seeded EXPLAINER threads (exact category + title). Each
  // primary category pairs its seeded explainer thread (READ-ONLY
  // for everyone except maintainers; shown at the top of the pane
  // explaining the category; never a comment target) with a
  // dedicated discussion thread ("<Primary> discussion") that
  // carries comments: the site comment box posts into the
  // dedicated thread for the selected category (or the viewed
  // user thread). Announcements' explainer-equivalents are its
  // three purpose threads (Releases/Docs/General), which receive
  // announcer comments. Announcements is additionally the only
  // category where only maintainers may create new threads
  // (GitHub category setting), panel-only, never a sidebar primary.
  // Explainer threads are simply titled "Instructions" (one per
  // category) so they are easy to tell apart from discussion
  // threads; announcement purpose threads keep their purpose names.
  seededThreads: [
    { category: 'Q&A', title: 'Instructions' },
    { category: 'General', title: 'Instructions' },
    { category: 'Ideas', title: 'Instructions' },
    { category: 'Polls', title: 'Instructions' },
    { category: 'Show and tell', title: 'Instructions' },
    { category: 'Announcements', title: 'Releases' },
    { category: 'Announcements', title: 'Docs' },
    { category: 'Announcements', title: 'General' },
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
      icon: '/assets/img/repos/lz-launcher.png',
      previewImage: '/assets/img/repos/lz-launcher-preview.png',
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
      icon: '/assets/img/repos/nh-reader.png',
      previewImage: '/assets/img/repos/nh-reader-preview.png',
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
      icon: '/assets/img/repos/r34v-player.png',
      previewImage: '/assets/img/repos/r34v-player-preview.png',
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
      icon: '/assets/img/repos/windows-cfa-manager.png',
      previewImage: '/assets/img/repos/windows-cfa-manager-preview.png',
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
      icon: '/assets/img/repos/windows-mklink-tui.png',
      previewImage: '/assets/img/repos/windows-mklink-tui-preview.png',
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
      icon: '/assets/img/repos/windows-utility-manager.png',
      previewImage: '/assets/img/repos/windows-utility-manager-preview.png',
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
      icon: '/assets/img/repos/helix-standards.png',
      previewImage: '/assets/img/repos/helix-standards-preview.png',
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
