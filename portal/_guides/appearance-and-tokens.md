---
title: Appearance & Design Tokens
description: Dark/light theming, the full CSS token reference, customizing colors/fonts/radii, the acrylic menu, and motion/accessibility defaults.
category: Customizing
weight: 7
icon: /assets/img/logo.svg
tags: [theme, css, tokens, dark-mode]
---

## Design-token architecture

All visual values live in `_sass/color-schemes/_dark.scss` and
`_light.scss` as CSS custom properties (imported by the
`_sass/obsidian.scss` entry bundle). Components
(`_sass/content.scss`, `_sass/navigation.scss`) and layout primitives
(`_sass/base.scss`, `_sass/layout.scss`) only reference tokens —
re-skinning the site means editing token values, not hunting hex
codes through component rules.

| Token group | Tokens | Notes |
| --- | --- | --- |
| Surfaces | `--bg-page`, `--bg-surface`, `--bg-elevated`, `--bg-input` | Layering: page < elevated/input < surface in light; reversed lightness steps in dark |
| Glass/acrylic | `--bg-glass`, `--bg-acrylic` | Header bar (85%) and floating menu (94% + backdrop blur) |
| Text | `--text-primary`, `--text-secondary`, `--text-muted` | Muted is sized for small labels — keep ≥4.5:1 contrast (dark: `#7d8aa0` ≈ 5.6:1 on cards) |
| Borders | `--border-subtle`, `--border-strong` | Alpha-based neutrals |
| Accents | `--accent`, `--accent-hover`, `--accent-solid`, `--accent-solid-hover`, `--accent-soft`, `--accent-border` (rose); `--accent-alt`, `--accent-alt-soft` (sky) | `-solid*` are the AA-checked button surfaces; `-soft`/`-border` are tinted fills/outlines |
| Status | `--ok`, `--ok-soft`, `--ok-border`; `--warn`, `--warn-soft`, `--warn-border`; `--fail`, `--fail-soft`, `--fail-border` | Pills/dots for health and CI states |
| Shape/shadow | `--radius-sm` (8px), `--radius-md` (14px), `--radius-lg` (20px), `--radius-pill`; `--shadow-sm`, `--shadow-md`, `--shadow-lg` | |
| Type | `--font-sans`, `--font-mono` | Inter + JetBrains Mono by default (Google Fonts links live in the layouts) |
| Layout | `--container-max` (1180px), `--transition` (180ms ease) | The `entry` layout widens its container to 1320px (see `_sass/layout.scss`) |

Both scheme files define the same token names with different values;
a token missing from one scheme falls back to nothing (invalid at
use site) — keep the sets in sync when shadowing a scheme. These
same tokens feed the generated giscus comment themes: the builder
maps `--bg-surface`, `--bg-elevated`, `--bg-input`, `--text-*`,
`--border-*`, `--accent*`, and `--accent-alt` into the
`%%TOKEN%%` placeholders of `_sass/giscus/overrides.template.css`
(an unresolved placeholder fails the build).

## Overriding CSS (just-the-docs style)

Three ways to change the look, from lightest to heaviest:

1. **`custom/_sass/custom.scss`** — additive rules appended **last**
   into the `obsidian.css` bundle, after every theme module, so
   they win at equal specificity. This is the everyday tweak layer;
   theme updates never touch `custom/`.
2. **Shadow a color-scheme module** — `custom/_sass/color-schemes/_dark.scss`
   (or `_light.scss`) replaces that whole token file when you want a
   different palette foundation.
3. **Shadow any `_sass/<module>.scss`** — replace a whole module
   (e.g. `content.scss`) with your edited copy under `custom/_sass/`.

Extras you add under `custom/_sass/` are copied to `assets/css/`;
link them from `head_custom.html`.

> [!NOTE]
> Some head values are **hardcoded in the shipped layouts**, not
> driven by config/tokens: the Content-Security-Policy meta tag
> (which allowlists `giscus.app`, Google Fonts, `api.github.com`,
> and the HELIX health host), the `og:image`/`twitter:image` URL
> (`https://www.helix-origin.club/assets/img/og-card.png`), the
> favicon/logo paths, and the Google Fonts stylesheet. Hooks
> cannot override these — shadow the layout you need to change
> (`custom/_layouts/<name>.html`) for CSP, social-image, or
> font changes.

## Customizing the palette

Edit the values inside the `[data-theme="dark"]` and/or
`[data-theme="light"]` blocks. To re-brand, the highest-leverage tokens
are `--accent`/`--accent-hover` (highlights, hovers) and
`--accent-alt` (links). Primary buttons use the separate
`--accent-solid`/`--accent-solid-hover` tokens — darker roses chosen
so their white text meets WCAG AA contrast (4.7:1 / 6.3:1); keep
that property if you re-brand them. The page background also blends two radial
accent washes (rose top-left, sky top-right, from `--accent-soft` /
`--accent-alt-soft` in `_sass/base.css`) — deepening the page color
makes the blend more visible, which is how the light theme gets its
tinted corners.

```css
[data-theme="dark"] {
  --accent: #f43f5e;        /* your brand primary */
  --accent-hover: #fb7185;
  --accent-solid: #e11d48;  /* primary-button surface (AA with white text) */
  --accent-solid-hover: #be123c;
  --accent-alt: #38bdf8;    /* your secondary accent */
}
```

## Theme switching mechanics

- `<html data-theme>` defaults to `dark` in the layout markup.
- A tiny blocking script (`assets/js/theme-init.js`, loaded in `<head>`
  before the stylesheets) applies the saved theme from `localStorage`
  (`helix_portal_theme_v1`) **before first paint** — no dark flash for
  light users.
- Three modes exist: **dark**, **light**, and **auto** (follow the OS
  `prefers-color-scheme`). Auto is the default when nothing is saved,
  resolves against the live media query (OS changes apply instantly),
  and the header toggle cycles dark → light → auto (◐ glyph) so
  visitors can always get back to device mode. `assets/js/theme.js`
  owns the mode logic and keeps the giscus comment box and any
  theme-sensitive diagrams (Mermaid) in sync via its themed
  stylesheets (generated at build time from `_sass/vendor/giscus-*.css`
  bases plus `_sass/giscus/overrides.template.css` filled from these
  very tokens — see `scripts/build-pages.mjs`).

## The acrylic floating menu

The navigation popover uses `--bg-acrylic` (94% surface tint) plus
`backdrop-filter: blur(32px) saturate(160%)` under an `@supports`
guard, falling back to solid `--bg-surface`. 32px is deliberate: at
smaller radii large headings behind the panel stay legible. If you
raise/lower the tint, keep text behind the menu unreadable.

## Motion & accessibility defaults

- `@media (prefers-reduced-motion: reduce)` collapses animations and
  transitions and disables smooth scrolling.
- Cards never force horizontal overflow: grid items use `min-width: 0`
  and long tokens wrap, so portrait layouts survive rotation on mobile
  (see `_sass/base.scss` / `_sass/content.scss` rotation-hardening notes).
- Focus is visible (`:focus-visible` outline in `base.scss`); the skip
  link appears on focus and targets `main#top`.
- Touch targets: header buttons are 36px; small buttons/chips are
  denser — bump them under `@media (pointer: coarse)` if your audience
  is touch-first.
