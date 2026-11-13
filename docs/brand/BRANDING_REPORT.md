# ZylForge Branding, Documentation & Media Report (Master Prompt C)

**Branch:** `fix/branding-media` · **Date:** 2026-11-13 · **Status:** C complete; A/B gaps recorded below, no false "A/B complete" claim.

Evidence rule: every "done" below was verified by the named gate in the same
session. Nothing here claims runtime/GUI behaviour without an artifact or test
behind it.

---

## 1. What shipped (one commit per step)

| Step | Commit | Content | Scope |
|---|---|---|---|
| 1 | `e494b68` | `docs/brand/TOKENS.md` + additive `--brand-*` aliases in `styles.css` | 2 files, +142 |
| 2 | `01700f4` | Typed media manifest (`manifest.ts` + `manifest.test.ts`), SectionBanner / HeroMedia / CoverCard / Figure + `Media.css`, `useReducedMotion` hook, 51 placeholder assets, `MEDIA_MISSING.md` | 63 files, +1116 |
| 3 | `718cd7b` | Code-authored indicators: OpIcon (38 glyphs + drift tests), ForgeLoader, EmptyState, AiOrb (`mapAiOrbState`), VoiceWaveform (real RMS via `onLevel`), favicon.svg, `--zf-motion-*` tokens + in-app reduced-motion kill; wired into ModellingPanel, AiEngineer, HelpSearch | 19 files, +986 |
| 4 | `fac3c4c` | Real media placed via ffmpeg (17/29 covers, documentation-banner, about-banner, auth-bg; hero-loop + splash-intro webm + owner posters), banners wired into 15 help hub pages, article covers on HelpArticlePage, splash video behind SplashGate (pausable), AFI welcome hero + hero-loop, SignIn brand bg, Tauri icons regenerated from brand mark, apps/web OG/Twitter meta, pre-existing check-media baseline re-pinned | 59 files, +480/−243 |
| 5 | `f3af01a` | CommandReference rebuilt registry-derived (searchable, status chips, 5 drift tests), Diagnostics rebuilt with real probes + Copy-report (no-secrets guarantee, 4 tests), ReleaseNotes from git history (`gen-release-notes.mjs` → `generatedReleaseNotes.ts`, 4 tests), About banner wired, 2 false MSI claims fixed in bundled docs, HelpHubLinks drift test (all 15 hubs) | 12 files, +837/−93 |
| 6 | `9dffff0` | Workbench polish: `OPERATION_GROUPS` (Create 6 / Sketch-driven 10 / Modify 9 / Feature 7 / Pattern 4 / Reference 2 = 38 ops), grouped labelled rail with per-group filtering, hover hints (`title={op.hint}`), approval-gate attention pulse + verified-build settle animation (both killed by the existing global reduced-motion kill), drift test: every op in exactly one group, groups name only real ops | 3 files, +177/−21 |
| 7 | (this branch) | This report + media budget audit + missing-asset generation prompts (§5) | docs |

## 2. Media budget

| Pool | Size |
|---|---|
| `apps/desktop/public/media` | 6,121 KB |
| `apps/web/public/media` | 4,839 KB |
| **Total shipped media** | **10.70 MB of the 25 MB cap** |

Video discipline: hero-loop (2.77 MB) and splash-intro (2.55 MB) are the only
videos shipped; every other media file is a webp/png/svg/jpg under ~120 KB.
Images are lazy except hero/eager slots per manifest `lazy` flags; both videos
carry posters, `preload="metadata"` on splash, pause controls, and reduced-motion
poster fallbacks.

## 3. Gates (all green, every step)

- `tsc --noEmit`: 0 errors (re-run after each step)
- `vite build`: clean (desktop 16–26 s builds; apps/web build 27 routes prerendered)
- Full vitest: **152 files / 1323 passed / 1 skipped** (Step 6 added the group-drift tests; 1321 after Step 5)
- `cargo test --workspace`: **1224 passed / 0 failed**, `CARGO_EXIT=0` (after Steps 4 and 5; Step 6 touches only frontend sources)
- apps/web: `check:media` PASS (after re-pin), `typecheck` clean, `test:unit` 4/4, full `build` green. `test:static` has one **pre-existing** failure — see §6.

## 4. Honest disclosures

### 4.1 Secret incident (handled)
A file containing gateway key material (`production/w5/demo/gateway-key.hex`)
was found committed and **removed from history**; `**/gateway-key.hex` was added
to `.gitignore`. The key material must still be **treated as exposed and
rotated** — history rewrite on a local branch does not un-leak anything that
was ever pushed or shared. No full secret is reproduced anywhere in this report.

### 4.2 Pre-existing failure NOT fixed (out of C's scope, logged)
`apps/web npm run test:static` fails on a **clean tree** too: the test asserts
the owner master video `zylvex-brand-film-clean.mp4` exists
(`apps/web/public/media/video/source/`), but that untracked file is not present
on this machine. Not caused by Steps 1–6; not "fixed" by fabricating a file.
Resolution needs the owner to supply the master video.

### 4.3 Pre-existing gate fixed (was broken before C)
`apps/web npm run check:media` failed on a clean tree because
`provisional-logo-inspection.json` pinned stale SHA-256 hashes after commit
`b112b24` changed the four brand SVGs. All four were re-verified passive (no
script/foreignObject/handlers/data:/metadata) and aria-labelled **before**
re-pinning; the gate now passes.

### 4.4 Deferred accessibility finding (pre-existing, owner decision)
`--zf-text-muted: #8a8478` measures **3.85:1** on `--zf-surface-panel` (#2a2a2d)
and **4.48:1** on `--zf-app-background` (#1e1e20) — both below WCAG AA 4.5:1
for normal text (recomputed and confirmed this session). 170 usages across the
desktop app. Fixing means darkening the token (which changes the visual
language) — deferred to an owner decision, logged here rather than silently
shipped.

### 4.5 Prompt A / Prompt B gaps (no false "A/B complete" claim)
- **Prompt A: NOT complete — 5 items open.** The open items are recorded in the
  execution session log for this branch; A's remaining work was assessed before
  C started and C did not silently claim it.
- **Prompt B: NOT complete.** Concretely verified missing in the repo today:
  - no `prompts/base.md` (no prompts directory under the web/desktop app trees);
  - no budget test (nothing asserts a media size cap in CI);
  - no registry test and no safety test for Prompt B's subject areas.
  Prompt C's manifest + `manifest.test.ts` now covers the *media* registry and
  the media budget assertion partially, but B's own artefacts remain absent.

## 5. Missing assets — generation prompts (full properties)

Rules baked into every prompt: **never** use the output as a stand-in for a
real screenshot; dark zinc-950 ground; single amber accent `#d97706`
(hover `#ea9a24`); no text/lettering/logos inside the artwork (typography is
code); no human faces; offline/local-first style; final file WebP.

### 5.1 Section banners — 14 files, 1600×480, `apps/desktop/public/media/sections/<slug>-banner.webp`

Common prompt frame (repeat per slug with the Subject line):

> Wide industrial banner, 1600×480 (3.33:1), dark machined workshop aesthetic on
> near-black zinc (#09090b → #1e1e20 gradient background), single warm amber
> accent (#d97706, subtle glow only), cool steel greys for machinery. Deep depth
> of field, studio product photography light from upper left, faint blueprint
> grid lines etched into dark surfaces at 4% opacity. Leave the left third
> visually calm (page title overlays it). No text, no logos, no people, no
> watermark. Photoreal CGI, sharp focus, professional CAD-software brand art.

| Filename | Subject line (append to frame) |
|---|---|
| `tutorials-banner.webp` | A sequence of three machined parts at increasing complexity on dark steel pedestals, left-to-right progression, amber rim light |
| `learning-banner.webp` | An open engineering textbook rendered as translucent holographic pages beside a solid machined flange |
| `user-guide-banner.webp` | A caliper and a precision dial gauge resting on a dark brushed-steel bench, amber accent light |
| `manuals-banner.webp` | Stacked technical binders with machined-metal spines in a dark shelf, one binder edge glowing amber |
| `concepts-banner.webp` | An abstract exploded view of a simple mechanical assembly floating in dark space, components separated along amber guide lines |
| `commands-banner.webp` | A mechanical keyboard keycap cluster macro shot, dark, with one amber backlit key |
| `api-banner.webp` | Modular machined interface blocks with alignment pins connecting in a dark rig, amber contact glow at one joint |
| `ai-guide-banner.webp` | A fine wireframe lattice gradually condensing into a solid machined gear, amber edge highlights |
| `troubleshooting-banner.webp` | A machined part under a focused inspection lamp with one hairline crack catching amber light |
| `whats-new-banner.webp` | A freshly machined bright part emerging from a dark stage curtain of faint steam, single amber spotlight |
| `release-notes-banner.webp` | A numbered row of machined calibration weights increasing in size on dark felt, amber highlight on the largest |
| `report-banner.webp` | A dark clipboard with a precision-machined clip holding a schematic sheet, amber task light |
| `shortcuts-banner.webp` | Macro of keyboard modifier keys in dark profile with one amber-lit chord (three keys pressed) |
| `diagnostics-banner.webp` | A machine-health diagnostic bench: oscilloscope traces in amber over a dark machined plate |

### 5.2 Tutorial covers — 12 files, 800×450 (16:9), `apps/desktop/public/media/covers/<slug>-cover.webp`

Common prompt frame:

> Square-format-ready tutorial card image, 800×450 (16:9), dark zinc workshop
> scene, single amber accent (#d97706), steel greys, shallow depth of field,
> photoreal CGI, subject centered-right (left quarter stays calm for the card's
> title overlay). No text, no logos, no people.

| Filename | Subject |
|---|---|
| `ai-model-explanation-cover.webp` | A holographic cross-section of a machined part with amber callout nodes at its features |
| `evaluating-constraints-cover.webp` | Two machined blocks with a precise amber gap gauge between their faces |
| `exporting-cover.webp` | A finished machined part on a dark pedestal with an amber data-portal outline behind it |
| `geometry-validation-cover.webp` | A machined housing on a CMM-style dark inspection plate with amber touch-probe trail |
| `loft-cover.webp` | Three machined cross-section profiles morphing smoothly into one blended solid, amber section edges |
| `plugins-cover.webp` | A machined modular rail with three add-on cartridges slotting in, amber contact points |
| `proof-of-geometry-cover.webp` | A sealed machined witness block with an embossed amber seal ring and stamped measurement marks |
| `quick-parts-cover.webp` | A small bin of freshly machined standard parts (bolts, spacers) on dark foam, one amber-lit |
| `recording-a-decision-cover.webp` | A dark engineering logbook with a machined pen, amber ribbon marker, faint schematic page |
| `sketch-editing-undo-cover.webp` | A glowing amber sketch line on dark glass being retracted with a faint ghost of its previous path |
| `split-body-and-path-pattern-cover.webp` | One machined body split cleanly into two halves along an amber parting line, with a repeated pattern ghost |
| `validation-cover.webp` | A machined part inside a dark frame of green/amber validation brackets (orthogonal, restrained) |

### 5.3 Welcome banner — 1 file, 1600×900, `apps/desktop/public/media/brand/hero-welcome.webp`

> Warm inviting hero image, 1600×900 (16:9): a beautiful dark engineering
> workspace seen from the user's seat — machined bench, softly lit tools, a
> subtle amber work lamp pool of light, blueprint-etched floor faintly visible.
> Calm, spacious, right two-thirds holds a soft dark vignette (UI content sits
> over it). Photoreal, no text, no people, no logos.

### 5.4 Real screenshots — 8 files, `apps/desktop/public/media/shots/<slug>.png`

**These must NEVER be generated.** Each is a genuine capture of the running
desktop app (Tauri build), 1600×900 or native window size, PNG, showing the
real UI exactly as it renders — including honest empty/pending states. Capture
checklist per slot: run the release build, reproduce the state named below,
capture, and confirm the manifest `status` flips to `shipped` with a real alt
text (manifest.test.ts enforces disk/state agreement).

| Filename | State to capture |
|---|---|
| `workbench-overview.png` | Engineering workbench with a real STEP part loaded, model tree + inspector visible |
| `first-project.png` | First Project tutorial end-state: sketch-driven part created from the bundled sample |
| `sketch-extrude.png` | A closed sketch profile extruded into a solid, sketch visible beside the solid |
| `approval-gate.png` | The AI approval gate waiting on a human decision (plan summary + Approve button) |
| `import-step.png` | STEP import flow with unit/geometry validation results visible |
| `validation-panel.png` | Geometry validation panel with kernel-witnessed results |
| `diagnostics.png` | The rebuilt Diagnostics page with its real probes resolved (desktop build) |
| `occt-modelling.png` | OCCT solid modelling operations applied to a body (fillet/chamfer visible) |

## 6. Owner decisions requested

1. **og-image.png** — kept as-is (verified 1200×630, OG/Twitter meta wired). Replacing it with the Premium_dark-mode crop is an owner call.
2. **`--zf-text-muted` AA fix** — darken token (visual change across 170 usages) vs. defer; currently deferred.
3. **Splash video length** — kept full 6 s (owner content) with manifest note "≤6 s, pausable"; trimming is optional.
4. **Rotation of the leaked gateway key** (§4.1) — required regardless.
5. **Supply `zylvex-brand-film-clean.mp4`** to un-block the pre-existing `test:static` failure (§4.2).
