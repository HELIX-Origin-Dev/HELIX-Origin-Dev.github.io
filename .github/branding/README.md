# HELIX Origin — Brand Asset Kit

Official logos, icons, banners, avatars, and social preview images for **HELIX Origin** (`HELIX-Origin-Dev`), synced from the canonical brand kit in [`HELIX-Origin-Dev/.github`](https://github.com/HELIX-Origin-Dev/.github/tree/main/branding).

![HELIX Origin Banner](./banners/github-profile-banner-1280x320.png)

---

## Brand Color Palette

| Role | Hex | Usage |
| --- | --- | --- |
| **Deep Space Background** | `#090B12` | Primary dark surface & banner base |
| **Elevated Card** | `#131627` | Logo card & UI containers |
| **Helix Sky** | `#38BDF8` | Primary cyan strand & accent gradient start |
| **Helix Indigo** | `#818CF8` | Center rung & gradient midpoint |
| **Helix Crimson** | `#F43F5E` | Secondary crimson strand & CTA accent |
| **Light Text / Rungs** | `#E2E8F0` | Primary typography & outer rungs |

---

## Asset Directory

### 1. Logos & Icons (`branding/logo/`)

| File | Format / Sizes | Best Used For |
| --- | --- | --- |
| `logo/helix-origin-logo.svg` | Scalable SVG (dark rounded card) | Web headers, portals, docs favicons |
| `logo/helix-origin-mark-transparent.svg` | Scalable SVG (transparent mark) | Overlays, dark/light surfaces, watermarks |
| `logo/helix-origin.ico` | Multi-frame ICO (`16`–`256` px) | Windows shortcuts, browser `favicon.ico` |
| `logo/png/helix-origin-{N}x{N}.png` | `16`, `24`, `32`, `48`, `64`, `128`, `180`, `192`, `256`, `512`, `1024` px | App icons, Apple touch icons, web manifests, badges |
| `logo/png/helix-origin-mark-{N}x{N}.png` | `128`, `256`, `512`, `1024` px (transparent) | Merch, thumbnails, light/dark compositing |

### 2. Platform Banners (`branding/banners/`)

| File | Dimensions | Aspect | Platform |
| --- | --- | --- | --- |
| `banners/github-profile-banner-1280x320.png` | `1280 × 320` | `4:1` | GitHub Org Profile README header |
| `banners/twitter-x-header-1500x500.png` | `1500 × 500` | `3:1` | X / Twitter Profile Header |
| `banners/discord-banner-960x540.png` | `960 × 540` | `16:9` | Discord Server Banner |
| `banners/youtube-banner-2560x1440.png` | `2560 × 1440` | `16:9` | YouTube Channel Art (centered TV/desktop/mobile safe zone) |

### 3. Social Previews & Avatars (`branding/social/`)

| File | Dimensions | Aspect | Platform |
| --- | --- | --- | --- |
| `social/github-social-preview-1280x640.png` | `1280 × 640` | `2:1` | GitHub Organization / Repo Social Preview *(also copied to `.github/social-preview.png`)* |
| `social/og-card-1200x630.png` | `1200 × 630` | `1.91:1` | OpenGraph (`og:image`), Discord embeds, LinkedIn, Facebook |
| `social/avatar-512x512.png` | `512 × 512` | `1:1` | GitHub Org Avatar, Discord Icon, X/Twitter Avatar |
| `social/avatar-1024x1024.png` | `1024 × 1024` | `1:1` | High-DPI Avatar / Press Kit |

---

## Regenerating Assets

```bash
node scripts/generate-brand-assets.mjs
```

## Regeneration (brand-only)

Social cards and banners contain no UI screenshots, version numbers, or account claims, so they never go stale. Regenerate from the repo root:

```powershell
node scripts/assets/generate-social-preview.mjs
node scripts/assets/generate-banners.mjs
```

Both require Windows (.NET System.Drawing).
