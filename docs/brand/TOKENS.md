# Design tokens — extracted baseline (Prompt C, Step 1)

**Status: DOCUMENTATION OF RUNTIME TOKENS.** This file records the tokens the
shipped CSS actually uses, compares them with the owner-proposed palette, and
records the additive decision. It does **not** promote any brand value:
per `BRAND.md`, production `brand.tokens.json` is still forbidden this phase,
`docs/brand/tokens/brand.tokens.proposed.json` stays PROPOSED, and
accessibility certification remains **NOT YET VALIDATED** at brand level
(contrast numbers below are measurements of the current implementation, not a
certification).

Extraction date: 2026-11-12. Sources (read directly):

| Source | Contents |
|---|---|
| `apps/desktop/src/styles.css:4–91` | `--zf-*` system + migration aliases |
| `apps/desktop/src/industrial.css:…` `:root` | `--ind-*` engineering theme |
| `apps/desktop/src/*.css` | font stacks, radius, motion, statuses |

## 1. What the app uses today

### 1.1 Core surfaces and text (`--zf-*`, styles.css)

| Token | Value | Role |
|---|---|---|
| `--zf-surface-app` | `#1e1e20` | application background |
| `--zf-surface-panel` | `#2a2a2d` | panels |
| `--zf-surface-panel-raised` | `#363639` | raised panels / hover |
| `--zf-surface-panel-sunken` | `#161618` | sunken wells |
| `--zf-surface-input` | `#222225` | inputs |
| `--zf-surface-overlay` | `#2a2a2dcc` | overlays |
| `--zf-text-primary` | `#f0ece6` | primary text (warm white) |
| `--zf-text-secondary` | `#b8b2a8` | secondary text |
| `--zf-text-muted` | `#8a8478` | muted text (warm grey) |
| `--zf-text-disabled` | `#5c5850` | disabled text |
| `--zf-border-subtle/default/strong` | `#333336` / `#484848` / `#6b6b6b` | borders |
| `--zf-accent` + hover/active/muted | `#d97706` / `#ea9a24` / `#b45309` / `#451a03` | **amber accent** |
| `--zf-focus-ring` | `#d97706` | focus |
| `--zf-status-success/warning/error/info/neutral` | `#22c55e` / `#f59e0b` / `#ef4444` / `#3b82f6` / `#64748b` | status |
| `--zf-engineering-*` | valid `#22c55e`, invalid `#ef4444`, warning `#f59e0b`, unverified `#94a3b8`, live `#22c55e`, planned `#94a3b8`, future `#38bdf8` | capability semantics |
| `--zf-ease` / `--zf-dur-fast/dur/slow` | `cubic-bezier(.25,.46,.45,.94)` / `120ms` / `200ms` / `350ms` | motion |
| `--zf-radius` (alias) | `4px`, `--radius-lg 6px` | radius |
| `--sans` / `--mono` | `Inter, Segoe UI, system-ui…` / `JetBrains Mono, Cascadia Mono, Consolas…` | fonts |

### 1.2 Engineering theme (`--ind-*`, industrial.css)

| Token | Value | Role |
|---|---|---|
| `--ind-surface-inset` | `#080b11` | inputs, code, tables |
| `--ind-line-subtle/line/line-strong` | `#1a2230` / `#232d3d` / `#334155` | lines |
| `--ind-text-faint` | `#46546a` | faint text |
| `--ind-accent` + strong/dim | `#22d3ee` / `#06b6d4` / `#0e7490` | **cyan primary action** |
| `--ind-teal` + dim | `#2dd4bf` / `#0f766e` | validation accent |
| `--ind-ok/warn/err/info` | `#34d399` / `#fbbf24` / `#f87171` / `#60a5fa` | status |
| `--ind-radius` / `--ind-radius-lg` | `3px` / `5px` | radius |
| `--ind-sans` / `--ind-mono` | `Inter…` / `JetBrains Mono…` | fonts |
| `--ind-dur-fast/dur/slow` | `150ms` / `250ms` / `400ms` | motion |

There is **no numeric spacing scale** anywhere in the CSS: spacing is literal
px values per rule. Themes `forge, precision, aurora, blueprint, alloy, field`
are selected via `data-theme` on `<html>`; the token tables above are the
shared base those themes ride on.

## 2. Owner-proposed palette vs. what ships

Proposed (Prompt C): graphite `#0B0F14`, panel `#141B26`, cyan `#3DD6F5`,
ember `#FF7A1A`, text `#E6EDF3`, muted `#8B98A9`.

| Proposed | Nearest existing | Distance | Verdict |
|---|---|---|---|
| graphite `#0B0F14` | `--zf-surface-app #1e1e20` (also `--ind-surface-inset #080b11`) | proposed is darker & cooler than `#1e1e20`; very close to `#080b11` | **Keep existing.** `#1e1e20` is referenced by dozens of rules incl. `--zf-text-inverse`; swapping it would restyle every screen — exactly what Step 1 forbids. The industrial theme already ships a near-identical dark. |
| panel `#141B26` | `--zf-surface-panel #2a2a2d` (lines `#232d3d`) | proposed is bluer/darker | Keep existing. |
| cyan `#3DD6F5` | `--ind-accent #22d3ee` | ΔE small — same hue family, slightly lower luminance proposed | **Already real** in the engineering theme; keep `#22d3ee`, expose proposed value as an additive token. |
| ember `#FF7A1A` | `--zf-accent #d97706` | very close (amber-600 vs brighter orange) | Keep `#d97706`; additive token records the proposed value. |
| text `#E6EDF3` | `--zf-text-primary #f0ece6` | existing is warmer | Keep. |
| muted `#8B98A9` | `--zf-text-muted #8a8478` | existing is warmer/greener | Keep. |

**Decision (Step 1 rule: keep what works, add accents, break nothing):**
the existing tokens are kept byte-for-byte; the proposed palette is added as
*additive, currently-unreferenced* aliases in `styles.css` (`--brand-*`), so
wiring can be tested (Step 2 manifest) without altering a single painted pixel.

## 3. Additive brand tokens (added by this step, zero visual change)

```css
/* Prompt C Step 1 — owner-proposed palette, additive aliases only.
   PROPOSED values (BRAND.md token gate: not promoted, not certified).
   Nothing below is referenced by existing rules yet. */
--brand-graphite: #0B0F14;
--brand-panel:    #141B26;
--brand-cyan:     #3DD6F5;
--brand-ember:    #FF7A1A;
--brand-text:     #E6EDF3;
--brand-muted:    #8B98A9;
```

## 4. Contrast measurements (computed this step, WCAG 2.x formula)

| Foreground on background | Ratio | AA (4.5:1 normal text) |
|---|---|---|
| `--brand-text #E6EDF3` on `#0B0F14` | 16.27 | PASS |
| `--brand-muted #8B98A9` on `#0B0F14` | 6.55 | PASS |
| `--brand-muted #8B98A9` on `#141B26` | 5.90 | PASS |
| `--brand-cyan #3DD6F5` on `#141B26` | 9.99 | PASS |
| `--brand-ember #FF7A1A` on `#0B0F14` | 7.37 | PASS |
| existing `--zf-text-primary #f0ece6` on `#1e1e20` | 14.14 | PASS |
| existing `--zf-accent #d97706` on `#1e1e20` | 5.22 | PASS |
| existing `--ind-accent #22d3ee` on `#080b11` | 10.90 | PASS |
| **existing `--zf-text-muted #8a8478` on `#1e1e20`** | **4.48** | **marginal FAIL (needs 4.5)** |
| **existing `--zf-text-muted #8a8478` on `#2a2a2d` panel** | **3.85** | **FAIL** |

The two failing rows are **pre-existing** (`--zf-text-muted` on panel) and are
NOT changed here (Step 1 forbids breaking screens; Step 7's AA requirement
applies to surfaces this branding work creates). They are logged as a deferred
finding in `docs/brand/BRANDING_REPORT.md`.

## 5. Differences summary (the "report differences" deliverable)

1. **Two accent systems coexist**: amber `#d97706` (app-wide `--zf-accent`)
   and cyan `#22d3ee` (engineering `--ind-accent`) — the proposed palette
   picks the cyan+ember pair, i.e. it endorses *both* families rather than
   replacing one. No conflict to resolve today; tokens for both are now named.
2. **Proposed graphite/panel are cooler and darker** than the shipped zinc-ish
   surfaces; the engineering theme already runs near the proposed graphite.
3. **Proposed text/muted are cooler** than the shipped warm greys.
4. **No spacing scale exists** to extract; only radius (`3/4/5/6px`) and
   motion tokens (`120–400ms`, two easings).
5. **Contrast debt pre-dates this work**: `--zf-text-muted` on panels fails
   AA at 3.85:1 (deferred, §4).
