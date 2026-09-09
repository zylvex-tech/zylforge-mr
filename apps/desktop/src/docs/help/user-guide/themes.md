# Themes & Appearance

ZylForge ships with 6 themes that change the entire application appearance.
All themes use the same `--zf-*` token system, so every component responds
to theme changes automatically.

## Available Themes

| Theme | ID | Accent | Description |
|---|---|---|---|
| **Forge Night** | core | Teal #00D4C8 | Signature charcoal and cyan command-center |
| **Cryogenic** | arctic | Ice Cyan #67E8F9 | Glass-clear ice for immersive research |
| **Blueprint Lab** | blueprint | Cobalt #60A5FA | Technical-drawing workspace |
| **Titanium** | graphite | Amber #FBBF24 | Neutral industrial metal with amber instrumentation |
| **Spectral** | aurora | Cyan #22D3EE | Deep research violet with thermal-energy accents |
| **Precision Day** | light | Teal #0891B2 | Low-glare daylight for classrooms and review |

## Switching Themes

1. Click the **Theme** selector in the top-right of the application shell
2. Select a theme from the dropdown
3. The entire application updates immediately

Your theme preference is persisted in local storage.

## Token System

Every color in ZylForge is defined as a CSS custom property (`--zf-*` token).
There are 59 tokens per theme covering:

- **Surfaces** — app background, panels, raised/sunken surfaces, overlays, glass
- **Text** — primary, secondary, muted, disabled, inverse
- **Borders** — subtle, default, strong, focus
- **Accent** — primary, hover, active, muted, contrast
- **Status** — success, warning, error, info, neutral
- **Engineering** — valid, invalid, warning, unverified, live, coming-online, planned, future
- **Glass** — background, border, blur (frosted glass effect)
- **Glow** — accent glow, accent ring (teal glow effects)
- **Motion** — easing curve, duration (fast/normal/slow)
- **Focus** — ring shadow (box-shadow form)
- **Selection** — text selection color
- **Hover/Active/Disabled** — interactive state colors

## Glass Panel System

The Zinc+teal glass system provides frosted-glass effects:

- `.zf-glass-panel` — static frosted glass (background + backdrop-filter + border)
- `.zf-glass-interactive` — glass that glows on hover with smooth transition
- `.zf-glow-border` — teal glow box-shadow
- `.zf-glow-border-sm` — smaller teal glow

## Font Stack

ZylForge uses local font stacks (no CDN, no runtime fetches):

- **Sans**: Inter, Segoe UI, system-ui, sans-serif
- **Mono**: JetBrains Mono, Cascadia Mono, Consolas, monospace

## Zoom

Use **Ctrl+Plus** / **Ctrl+Minus** to zoom the interface. **Ctrl+0** resets
to default. The zoom level is persisted in local storage.
