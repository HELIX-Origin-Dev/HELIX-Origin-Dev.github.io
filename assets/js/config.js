/**
 * HELIX Origin — Portal Configuration
 * Single source of truth for branding, curated repository metadata,
 * announcements, governance highlights, and language colors.
 */

export const PORTAL_CONFIG = {
  // Brand identity displayed across the UI
  displayName: 'HELIX Origin',
  tagline:
    'Self-contained portable developer toolchains, cross-agent AI workflow infrastructure, and open-source utilities engineered for zero-bloat reliability.',
  domain: 'helix-origin.club',

  // GitHub organization handle used for API calls & links
  orgLogin: 'HELIX-Origin-Dev',
  orgUrl: 'https://github.com/HELIX-Origin-Dev',
  snapshotUrl: './data/status.json',

  // Live API cache TTL (ms) — protects unauthenticated public GitHub API quota
  liveCacheTtlMs: 10 * 60 * 1000,

  // Repositories excluded from the public portal & status hub
  excludedRepos: ['.github', 'HELIX-Origin-Dev.github.io'],

  // Whether forked repositories appear in the Status & CI Matrix
  includeForksInStatus: false,

  // Active announcements or maintenance banners (leave empty for none)
  // Example: { level: 'info' | 'warn' | 'err', title: '...', message: '...', url: '...' }
  announcements: [],

  // Curated metadata layered onto live GitHub repository data (no URL overrides)
  repoMeta: {
    'portable-toolchain-manager': {
      featured: true,
      category: 'Portable Toolchain',
      fallbackDescription:
        'Unified zero-Admin PowerShell 7.x TUI & headless CLI for 38+ pure-ZIP Windows developer toolchains, IDEs, SDKs, compilers & CLI tools with modular per-tool INI configs and profiles.',
      docsTitle: 'Portable Toolchain Manager',
      icon: 'assets/img/repos/portable-toolchain-manager.png',
      topics: ['windows', 'portable', 'powershell', 'toolchain', 'tui', 'cli', 'zip'],
    },
    'agents-ecosystem': {
      featured: true,
      category: 'AI Agent Infrastructure',
      fallbackDescription:
        'Portable source-of-truth repository and native OS installers synchronizing rules, skills, subagents, commands, and plugins across Claude Code, Codex, Cursor, Google Antigravity, GitHub Copilot, and OpenCode.',
      docsTitle: 'Portable Agent Ecosystem',
      icon: 'assets/img/repos/agents-ecosystem.png',
      topics: ['ai-agents', 'cli', 'powershell', 'bash', 'cross-platform', 'mdbook'],
    },
    'portable-vscode-manager': {
      featured: false,
      category: 'Portable Toolchain (Archived)',
      docsTitle: 'Portable VS Code & VSCodium Manager',
      icon: 'assets/img/repos/portable-vscode-manager.png',
      topics: ['vscode', 'vscodium', 'windows', 'portable', 'powershell', 'archived'],
    },
    'portable-node-manager': {
      featured: false,
      category: 'Portable Toolchain (Archived)',
      docsTitle: 'Portable Node.js Manager',
      icon: 'assets/img/repos/portable-node-manager.png',
      topics: ['nodejs', 'windows', 'portable', 'powershell', 'toolchain', 'archived'],
    },
    'portable-python-manager': {
      featured: false,
      category: 'Portable Toolchain (Archived)',
      docsTitle: 'Portable Python Manager',
      icon: 'assets/img/repos/portable-python-manager.png',
      topics: ['python', 'windows', 'portable', 'powershell', 'venv', 'archived'],
    },
    'portable-dotnet-manager': {
      featured: false,
      category: 'Portable Toolchain (Archived)',
      docsTitle: 'Portable .NET Manager',
      icon: 'assets/img/repos/portable-dotnet-manager.png',
      topics: ['dotnet', 'windows', 'portable', 'powershell', 'sdk', 'archived'],
    },
    'windows-utilities-menu': {
      featured: true,
      category: 'Windows System Utilities',
      fallbackDescription:
        'Extensive PowerShell 7.x & Batch Windows 11 system management CLI and compact TUI featuring 67 native utilities across 9 categories, live search, safe --dry-run testing, and pluggable modules.',
      docsTitle: 'Windows Utilities Menu',
      icon: 'assets/img/repos/windows-utilities-menu.png',
      topics: ['windows-11', 'powershell', 'cli', 'tui', 'system-utilities', 'winget'],
    },
    'HELIX-Origin-Dev.github.io': {
      featured: false,
      category: 'Organization Portal',
      docsTitle: 'HELIX Origin Portal',
      icon: 'assets/img/repos/helix-origin-portal.png',
      topics: ['portal', 'status', 'github-pages'],
    },
    Playnite: {
      featured: false,
      category: 'Upstream Fork',
      topics: ['gaming', 'csharp', 'windows', 'fork'],
    },
  },

  // Organization engineering standards & governance cards
  governance: [
    {
      title: 'SHA-256 Verified Releases',
      description:
        'Automated release packaging workflows publish deterministic archives paired with SHA-256 checksums and allowlist audits.',
      badge: 'Verified',
      badgeTone: 'ok',
    },
    {
      title: 'Continuous Validation & Rulesets',
      description:
        'Repositories enforce branch protection, AST/lint checks, behavioral tests, and automated CI validation on pull requests and pushes.',
      badge: 'CI Enforced',
      badgeTone: 'info',
    },
    {
      title: 'MIT Open-Source Licensing',
      description:
        'Permissive MIT licensing across flagship repositories with standardized SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, and SUPPORT guides.',
      badge: 'MIT',
      badgeTone: 'accent',
    },
    {
      title: 'Zero-Admin Portable Design',
      description:
        'Windows portable managers operate strictly within user-scoped paths and HKCU boundaries with clean reversible uninstallation.',
      badge: 'Portable',
      badgeTone: 'indigo',
    },
  ],

  // GitHub Linguist language palette
  languageColors: {
    PowerShell: '#012456',
    TypeScript: '#3178c6',
    JavaScript: '#f1e05a',
    Shell: '#89e051',
    'C#': '#178600',
    HTML: '#e34c26',
    CSS: '#563d7c',
    Python: '#3572a5',
    Batchfile: '#c1f12e',
    Rust: '#dea584',
    Go: '#00add8',
    Dockerfile: '#384d54',
    Markdown: '#083fa1',
    Other: '#64748b',
  },
};

export function getLanguageColor(lang) {
  return PORTAL_CONFIG.languageColors[lang] || PORTAL_CONFIG.languageColors.Other;
}
