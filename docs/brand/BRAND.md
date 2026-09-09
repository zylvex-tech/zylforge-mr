# ZylForge Brand System

> **Status:** Canonical brand definition. All external materials (website, deck,
> app chrome, docs) derive from this file. Version 1.0 — 2026-09-08.
>
> **Parent:** [Zylvex Technologies Ltd](https://www.zylvex.tech) · **Product site:** [zylforge.com](https://www.zylforge.com)

---

## 1. Positioning

**ZylForge** is the **AI-native Engineering Operating System** — a sovereign,
physics-first platform that takes a mechanical idea from concept to manufacture:
model, analyse, document, and release, entirely on the engineer's own machine.

**One-liner (universal):**
> From idea to manufacture — one sovereign engineering OS.

**One-liner (university/Nigeria):**
> The engineering operating system that runs on your campus, not someone else's cloud.

**Category:** AI-orchestrated CAD / FEA / CAM / engineering documentation, air-gapped.

**Proof pillars (never claim beyond these):**
1. **Real geometry** — OCCT 8.0.0 kernel, deterministic, verifiable measurements.
2. **Fail-closed governance** — AI never drives the machine directly; every
   operation passes an HMAC-signed approval gate.
3. **Sovereign** — local-first, no cloud dependency, IP never leaves the device.
4. **Idea → manufacture** — model, FEA, CAM/G-code, drawings, BOM, release cert.

---

## 2. Brand personality

| Trait | Means | Shows up as |
|-------|-------|-------------|
| **Sovereign** | Independent, self-owned, African-origin world-class | "Runs on your machine." Ownership language. |
| **Precise** | Engineering rigor, no hand-waving | Real numbers, tolerances, provenance hashes. |
| **Immersive** | Cinematic, spatial, holographic-industrial | Depth, glass, glow, motion — never flat. |
| **Honest** | States limits plainly; earns trust | "UNKNOWN is never a pass." No fabricated capability. |
| **Forged** | Strength, heat, transformation | The name. Cyan-hot on graphite. Metal + light. |

**Voice:** Confident, technical, plain. Short declarative sentences. We show the
measurement, not the adjective. We never oversell — the honesty *is* the pitch.

---

## 3. Logo & mark

- **Wordmark:** `ZylForge` — "Zyl" in text-1, "Forge" in accent cyan, or full
  monochrome on busy backgrounds. Set in the display sans (see §5).
- **Mark:** the stylized `Z` glyph (`apps/desktop/src/assets/zylforge-mark.svg`),
  usable standalone at ≥ 24 px.
- **Clear space:** ≥ the height of the `Z` on all sides.
- **Don't:** stretch, recolor outside palette, add drop shadows to the wordmark,
  place cyan wordmark on cyan.
- **Lockup with parent:** "ZylForge — a Zylvex Technologies product" in footers.

---

## 4. Color system

ZylForge is a **product under Zylvex Technologies** and must read as one family with
the live parent site (zylvex.tech). The authoritative family system is
**Zinc-950 + teal**: a near-black zinc base, cool grey mid-tones, and a teal
accent — "the teal is the life in the machine."

> **Source of truth:** the live Zylvex site (`C:\Projects\zylvex-website`,
> `tailwind.config.ts` + `app/globals.css`). External ZylForge materials (website,
> deck) MUST use these exact values.

### Zylvex family palette (authoritative — website + deck)

| Token | Hex | Role |
|-------|-----|------|
| `--z-bg` | `#09090B` | Page background (Zinc-950) |
| `--z-mid` | `#111113` | Mid background |
| `--z-surface` | `#18181B` | Card / surface (Zinc-900) |
| `--z-elevated` | `#27272A` | Elevated surface (Zinc-800) |
| `--z-border` | `#3F3F46` | Borders (Zinc-700) |
| `--z-text` | `#FAFAFA` | Primary text |
| `--z-secondary` | `#A1A1AA` | Secondary text |
| `--z-muted` | `#71717A` | Muted text |
| `--z-teal` | `#00D4C8` | **Primary accent — teal** |
| `--z-teal-grad` | `#22D3EE` | Gradient partner (hero text) |
| `--z-amber` | `#F59E0B` | Secondary accent |
| success `#22C55E` · warning `#F59E0B` · error `#EF4444` | | Semantic |

- Fonts: **Inter** (headings 700–800, body 400) + **JetBrains Mono**, via `next/font`.
- Radii: button 8px, card 16px, modal 20px, pill 100px.
- Glass: `.dark-glass` = `rgba(9,9,11,0.85)` + `backdrop-filter: blur(20px) saturate(180%)`.
- Motion: framer-motion, 150–400 ms, `cubic-bezier(0.16, 1, 0.3, 1)`, parallax ≤ 30 px.

> ⚠️ **Brand governance flag:** the live site uses teal `#00D4C8`, but the written
> brand docs (`zylvex-company/01-brand`) specify `#00B4D8`. One is stale. Until the
> brand owner reconciles, external ZylForge materials follow the **live** value
> (`#00D4C8`) so the sibling site matches what actually renders.

### ZylForge desktop-app palette (in-app tokens)

The desktop app ships six themes via `--zf-*` tokens (see `apps/desktop/src/domain/theme.ts`).
Its signature accent has historically been cyan `#22d3ee` (cyan-400) — visually a
near-sibling of the family teal `#00D4C8`. **Recommendation:** migrate the app's
default accent toward the family teal so app and site align; this is a scoped
theme-token change, not a component rewrite (components already read `--zf-accent`,
never hardcoded hex).

| `--zf-*` token | Value (Forge Night default) | Role |
|----------------|------------------------------|------|
| `--zf-bg` | `#06090f` → align to `#09090B` | App background |
| `--zf-surface-1..4` | `#0b0f16`…`#1c2432` | Wells → cards |
| `--zf-text-1/2/3` | `#e6edf3` / `#a9b6c6` / `#6b7a8d` | Text tiers |
| `--zf-accent` | `#22d3ee` → align to `#00D4C8` | Primary action |
| `--zf-teal` | `#2dd4bf` | Validation / success paths |
| `--zf-ok/warn/err/info` | `#34d399` / `#fbbf24` / `#f87171` / `#60a5fa` | Semantic |

### Semantic (theme-independent meaning)

- **Action / interactive** → accent teal
- **Validated / measured-true** → teal / success green
- **Caution / unverified** → amber/warn
- **Fail-closed / refused** → error red
- **Provenance / hashes** → muted mono

### The 6 desktop modes

The product ships six themes; all map the SAME semantic tokens so components
never hardcode hex. Immersive layer (glow, glass, depth) is theme-aware.

| # | Mode | Base | Accent | Feel |
|---|------|------|--------|------|
| 1 | **Forge Night** (default) | Zinc/graphite `#09090B`/`#0b0e14` | Teal `#00D4C8` | Cinematic dark lab |
| 2 | **Cryogenic** | Blue-black `#07131f` | Ice `#67e8f9` | Cold, clinical, deep |
| 3 | **Blueprint Lab** | Navy `#07182e` | Blueprint `#60a5fa` | Classic drafting |
| 4 | **Titanium** | Warm graphite `#111315` | Amber-steel `#fbbf24` | Industrial, machined |
| 5 | **Spectral** | Violet-black `#100d1c` | Cyan-violet `#22d3ee` | Futuristic, XR |
| 6 | **Precision Day (Light)** | Paper `#eef3f7` | Teal `#0891b2` | Bright shop-floor / print |

### Immersive layer (the "wow")

- **Glass panels:** `backdrop-filter: blur(20px) saturate(180%)` + zinc border at
  50% opacity + surface tint at ~85% opacity.
- **Accent glow:** interactive/active elements carry a teal glow
  (`box-shadow: 0 0 30px rgba(0,212,200,0.15)`; hero blobs `0 0 80px rgba(0,212,200,0.12)`).
- **Depth:** three shadow tiers; viewport uses a radial vignette + faint grid for
  the "holo-stage" feel.
- **Motion:** 150–400 ms `cubic-bezier(0.16, 1, 0.3, 1)`; hover lifts 1–2 px; hero
  uses slow parallax (≤ 30 px) on the 3D stage. Respect `prefers-reduced-motion`.
- **No** neon/cyberpunk, **no** rainbow/holographic gradients (teal-only), **no** emoji.

---

## 5. Typography

| Role | Family | Use |
|------|--------|-----|
| **Display / headings** | `"Space Grotesk", "Inter", system-ui` | Hero, section titles, wordmark |
| **UI / body** | `"Inter", "Segoe UI", system-ui` | All interface + prose |
| **Mono / numeric** | `"JetBrains Mono", "Cascadia Mono", Consolas` | Measurements, hashes, G-code, tables |

- Tabular numerals for all measured values (`font-variant-numeric: tabular-nums`).
- Headings: tight tracking (`-0.02em`), weight 600–700.
- Body: 1.5 line-height, weight 400–450.

---

## 6. Iconography & imagery

- **Icons:** line icons, 1.5 px stroke, rounded joins (existing `assets/icons/nav`).
- **Hero imagery:** holographic wireframe assemblies (jet engines, gearboxes,
  brackets) glowing cyan over graphite + glass facilities — matches the
  ZylForge Core inspiration frame. Real engineering subjects only, never generic
  stock "tech."
- **Screenshots:** always the real app in Forge Night, with a measured result
  visible (provenance panel, FEA contour, or G-code) — proof over polish.

---

## 7. Company & contact (external footer block)

**Zylvex Technologies Ltd** — Pan-African engineering software company.
Building infrastructure for autonomous engineering and digital ownership,
demonstrating world-class physical-AI engineering software from Africa.

- **Product:** ZylForge — AI-native Engineering OS (this product)
- **Sibling products:** Eagle Rock (aerothermal propulsion suite), AERI Initiative (university lab hardware)
- **HQ:** 4B5, Bonny Island, Rivers State, Nigeria
- **Email:** contact@zylvex.tech
- **Phone:** +234 (0) 813 915 1102
- **Social:** https://github.com/zylvex-tech
- **Founder / Lead:** Haroon Ahmed Amin
- **Web:** zylvex.tech (company) · zylforge.com (product)

> Company identity confirmed: Founder Haroon Ahmed Amin; phone +234 (0) 813 915 1102;
> GitHub https://github.com/zylvex-tech. These appear in the website footer, deck
> closing slide, and in-app About.

---

## 8. Messaging bank

**Headlines**
- "From idea to manufacture."
- "The engineering OS that answers to you."
- "Real geometry. Verified. Sovereign."
- "AI proposes. The engineer approves. The kernel proves."

**University (Nigeria)**
- "Train engineers on the real thing — on your own campus, offline."
- "One licence. Every lab. No cloud, no data leaving Nigeria."
- "Built in Africa, for engineering education everywhere."

**Trust line (always available)**
- "ZylForge never lets AI touch the machine directly. Every operation is
  human-approved and cryptographically sealed."

---

## 9. Do / Don't

**Do:** show real measurements; keep cyan for action only; use glass+glow for
depth; state limits honestly; credit Zylvex parent.

**Don't:** claim capabilities not shipped; use cyan as body text; flatten the UI;
mix more than one accent hue per screen; use generic stock tech imagery.
