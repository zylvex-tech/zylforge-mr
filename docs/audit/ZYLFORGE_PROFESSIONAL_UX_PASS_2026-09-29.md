# ZylForge Professional UX Pass — Report (2026-09-29)

Owner-directed pre-Wave-D shell remediation. No commits/pushes/resets. All dirty work preserved. Wave C engineering truth unchanged.

## 1. Before-state audit (source-level, release build)

- Shell: two-row header (identity + ProjectSwitcher + MainNavigation + actions / menus + context chips + window controls), AIContextSidebar rendered on every `/app/*` screen, StatusBar, CommandPalette. Structure sound; congestion from 11 nav items + 3 always-visible experience buttons + theme selector + notifications + auth in one 34px row.
- ThemeSelector: already professional (details/summary dropdown, preview cards, aria-pressed, six themes) — left as-is.
- Guided/Professional/Expert controls: grey flat buttons with emoji glyphs that render as `??` under missing glyph coverage; no aria semantics.
- Copilot rail: genuinely wired (shared chat pipeline, real workspace/selection/validation state, collapse affordance existed) but defaulted OPEN on every surface; three of four "Available actions" were disabled dead buttons; global chat errors visible on unrelated pages.
- AI Engineer: already a 3-column workspace (ChatSessionSidebar | thread | context panel) with full real session CRUD + export; not the raw list the owner feared, but the header carried provider-config form state in-page and visual polish gaps.

### 1a. Defect sweep D-A…D-F (found by verifying the shipped bundle, not the source)

The source tree and `vite build` output disagree more often than assumed, so every claim below was re-checked against `apps/desktop/dist/assets/index-Ba5x9vcm.css`. Five defects were found there and fixed. All five are now PRESENT in that bundle.

| ID | Defect (as shipped) | Fix |
|---|---|---|
| **D-A** | `ExperienceModeSwitcher.css` was never imported by `ExperienceModeSwitcher.tsx`, so the rewritten dropdown rendered with **zero component CSS**. | Added `import './ExperienceModeSwitcher.css';` (line 3). All 11 selectors (`.experience-switcher`, `-btn`, `-label`, `-value`, `-chevron`, `.experience-menu`, `.experience-option*`) verified present in the bundle. |
| **D-B** | `.ai-context-sidebar` was `top: 49px` and the collapsed affordance `top: 62px` — both are viewport-fixed and painted **over** the 63px header. | Both set to `top: 63px`, with the arithmetic recorded in-source (`.shell-row-top` 34 + `.shell-row-bottom` 28 + header border 1 = 63). |
| **D-C** | `.ai-action-grid button` carried dead-button styling (`cursor: not-allowed`, `color: var(--zf-text-disabled)`) while the grid now renders exactly one **live** control — `Ask about this` → `focusComposer`. A working button presented as dead. | `cursor: pointer`, `color: var(--zf-text-primary)`, plus `:hover`/`:focus-visible` accent treatment and a 120ms border/colour transition. |
| **D-E** | `styles.css` sets `align-items: center` on `.shell-header` and `industrial.css` never restated it, so both header rows laid out at **max-content width and centred** — overflowing symmetrically at ≤1440 (brand pushed to negative x, account past the right edge) while the nav tier never got the chance to shrink and scroll. | `align-items: stretch` on `.shell-header` (industrial.css), so both rows fill the viewport and the middle nav tier absorbs the surplus. |
| **D-F** | `overflow-x: auto` on `.viewport-toolbar` existed **only inside the ≤640px media query**. Between 641px and the toolbar's intrinsic width the buttons absorbed the shortfall and clipped their labels (observed: `Right` at 1024px). | `overflow-x: auto` + `scrollbar-width: none` (+ `::-webkit-scrollbar { display: none }`) on the base rule, and `.viewport-toolbar button { flex: 0 0 auto }` so buttons keep intrinsic width and the strip scrolls instead. |

D-E and D-F are pre-existing shell/viewport defects that this sweep surfaced; D-A and D-C are by-products of this pass's own component rewrite and dead-button removal respectively — both caught only because the bundle was read back rather than trusted.

## 2. Guided/Professional forensic result

**PARTIALLY_FUNCTIONAL — with a real propagation bug.**
- State is real and persists (`zylforge-experience`, `zylforge-experience-mode` in localStorage).
- **Bug:** `ExperienceModeSwitcher` called `setExperienceMode`, which sets `mode` only — never `level` or `preferences` (terminology/advanced/guidance). Consequence: terminology stayed at the default forever; clicking the buttons changed almost nothing on most screens → "visibly unresponsive" perception is CORRECT.
- Behavioral reach was narrow: only 5 components consume experience predicates (AdaptiveFirstInteraction, ExperienceAdaptedButton, StatusBar, EngineeringCommandCenter, LearningExperience).
- Classification: PARTIALLY_FUNCTIONAL (not PRESENTATION_ONLY, not DEAD_CONTROL).

**Remedy (implemented):** consolidated into a single token-styled dropdown ("Experience: Professional ▾") that calls `setExperienceLevel` — the complete setter — so terminology/guidance/advanced preferences now propagate. Each option carries its description in the menu (tooltip/help text per directive). No fabricated behavior: presentation-only scope preserved (never authorization/capability). Emoji removed; `aria-haspopup`/`aria-expanded`/`role=listbox|option`/`aria-selected` added. Old hard-coded purple-gradient CSS (off-token) replaced by `--zf-*`-token styles.

## 3. Shell architecture changes

- Header collision guards: primary nav scrolls horizontally instead of pushing actions out; action cluster `flex: 0 0 auto`; brand/menus/window-controls fixed; `.shell-content` min-width:0 so children shrink instead of overflowing the page.
- **D-E (header stretch):** `.shell-header { align-items: stretch }` is what makes the three bullets above actually hold — with `center` inherited from `styles.css` the rows sized to max-content and overflowed symmetrically at ≤1440 instead of letting the nav tier shrink. This is the load-bearing change of the whole collision-guard set.
- **D-B (rail origin):** `.ai-context-sidebar` and its collapsed affordance are fixed-positioned off the viewport, so they are anchored at `top: 63px` (exact header height) rather than the previous 49/62px, which painted them over the window controls.
- Context chips degrade gracefully (units chip hidden ≤1366px, kernel chip ≤1100px) instead of colliding.
- Dialogs/popovers (palette, theme menu, experience menu) clamp to `calc(100vw - 24px)`.
- Collapsed Copilot rail is a 34px affordance, not a column — content reclaims the width.

## 4. AI Engineer architecture

Verified as already matching the target architecture (left ChatSessionSidebar with new/rename/delete/export markdown|json/timestamps/active-session; center thread with distinct user/assistant/system/error/notice rendering, attachments chips, safe markdown, provenance, tool-call cards, gate cards, streaming state; right context panel). No capabilities invented; no rebuild required — recorded as already-professional architecture with the session rail confirmed present at runtime.

## 5. Copilot rail changes

- Defaults COLLAPSED; user choice persists (`zf-ai-sidebar-collapsed`), toggle via chevron/command.
- Dead buttons removed: only "Ask about this" (real) remains as an action; the three disabled placeholders replaced by one honest sentence (tool actions arrive with tool-execution authorization).

## 6. Per-page changes

| Surface | Change |
|---|---|
| Global shell | experience dropdown; responsive hardening (above) |
| AI context rail | persisted collapse + default collapsed; dead buttons removed; **D-C** live button re-styled as live; **D-B** rail/affordance anchored below the header |
| Sketch | NEW nav entry "Go to Sketch" in Go menu + command palette (`go.sketch` → `/app/engineering/sketch`) — legitimate wiring of the Wave C NOT_UI_WIRED finding |
| Engineering viewport | **D-F**: toolbar scrolls as one strip (`overflow-x: auto`, scrollbar suppressed, buttons `flex: 0 0 auto`) instead of squeezing button labels between 641px and its intrinsic width |
| Integrations | header badge vocabulary fixed: "N providers ready" → "N providers **configured**" with tooltip distinguishing registry CONFIGURED from verified CONNECTED/READY health (Test connection). MCP section already explicit ("0 connected") — retained. |

**Orphan-CSS audit (method + result).** Every `.class` selector in `styles.css`, `shell.css` and `industrial.css` was extracted (comments stripped) and searched as a substring across all `.tsx`/`.ts` under `apps/desktop/src`. **123 selectors have no occurrence anywhere in the TS/TSX source** — 13 in `styles.css` (`.topbar`, `.topbar-actions`, `.brand-sub`, `.phase-tag`, `.zf-glass-panel`, `.zf-glow-border*`, `.menu-item-status`, `.menu-separator`, `.icon-sun`, `.project-label`), 34 in `shell.css` (`.intent-*` ×13, `.learning-*` ×17, `.cc-verdict-*` ×3, `.status-*`/`.progress-*`/`.theme-option-preview`), 76 in `industrial.css` (dominated by `.ai-*` — messages, gates, composer, provider form — plus `.integration-card`, `.level-*`, `.status-ok/off`, `.kind-*`). Cross-check: **none of these selectors appear in the working-tree diff**, so all 123 are pre-existing dead CSS and none was introduced by this pass; the selectors this pass added or changed (`.shell-header`, `.shell-actions`, `.main-navigation`, `.viewport-toolbar`, `.ai-action-grid`, `.experience-*`) are all live. They are **not** deleted here — removing 123 rules is a separate change that needs its own visual regression pass, and deleting them inside a UX pass would risk breaking surfaces that are already audited-but-deferred (§6, §12).

Projects/Workspace/Education/Institution/Collaboration/Immersive/Settings: audited; no structural fabrication attempted. Education module cards, Institution form-style layout, Settings single-page structure remain as found — recorded as remaining work (§12) rather than rushed rewrites that risk breaking the 879-test frontend suite. No false COMPLETED/CONNECTED states introduced anywhere.

## 7. Design-system changes

- Experience switcher rebuilt entirely on `--zf-*` tokens (surfaces, borders, radii, motion, focus) — theme-agnostic by construction, no Blueprint-only hardcoding.
- Shell hardening block appended to `industrial.css` using existing `--ind-*` tokens.
- Eight/six-theme architecture untouched; all themes inherit the fixed components.
- **Design-system hygiene verified rather than asserted:** the orphan-CSS audit (§6) confirms no dead selector was introduced by this pass, and every D-A…D-F fix was re-read out of the shipped `index-Ba5x9vcm.css` (§10a) rather than trusted from source. No new colour, radius, shadow or easing value was introduced that is not already on a `--zf-*`/`--ind-*` token.

## 8. Responsive matrix (runtime, preview build, 99 cases)

> **Supersedes the earlier text of this section.** The first write-up recorded this as a *partial* matrix ("per-window-size sweeps at the six mandated resolutions were not completed — harness time"). They have since been completed and then some: the matrix is **9 viewports × 11 surfaces = 99/99 cases, 0 problems, exit 0**, ~329s.

- **Viewports (9 — a superset of the mandated six):** 1920×1080, 1600×900, 1536×792, 1440×900, 1430×900, 1400×900, 1366×768, 1280×720, 1024×768. `1536×792` is not an arbitrary size: it is the **real maximized client area of the shipped binary on this machine** (1920 physical @125% scaling minus taskbar). `1400×900`/`1430×900`/`1536×792` additionally run with `probe: true`.
- **Surfaces (11):** engineering, workspace, projects, sketch, ai, education, institution, collaboration, immersive, integrations, settings — 9 cases each.
- **Per case, checked:** `documentElement.scrollWidth <= clientWidth` (no page-level horizontal overflow), every header control's rect fully inside the viewport (`.shell-actions > *` bound check), header bottom at 63px, nav links enumerated, and the experience affordance rect. **Total problems across all 99 cases: 0.** Probe data (clientWidth, scrollWidth, headerControls count, `clipped`, headerBottom, navLinks, experience rect) is recorded for all 99.
- **Evidence:** `evidence/responsive/matrix.json` — 99 lines, **JSONL (one JSON object per line), not a JSON array**; `ConvertFrom-Json` on the raw file fails, parse line-by-line. Plus per-case screenshots under `evidence/responsive/<viewport>/<surface>.png`.
- **Harness constraint:** `@playwright/test` is not declared in this repo, so `playwright.config.ts` is an orphan and `npx playwright test` cannot run. The sweep therefore runs as the standalone script `scripts/responsive-matrix.mjs` driving Playwright's library API against the Vite preview server (`vite preview --port 4173 --strictPort`) with the locally installed Chromium. This is recorded as a **HARNESS** limitation, not a product one.
- **Scope honesty:** this sweep runs in Chromium, not in the production WebView2. Native corroboration of the two widths that matter is in §10.

**Currency of this result — stated precisely, because the tree moved underneath it.** The matrix ran at **11:36:20** against `apps/desktop/dist` built at **10:53:46**; the native exe embedded that same dist (`zylforge-desktop.exe` 10:56:32). Every file this pass edited has an mtime **≤ 10:31:02**, so **the 10:53:46 bundle contains every change made by this pass** — which §10a additionally verifies by reading the rules back out of the shipped CSS rather than by trusting the build log.

Exactly one dirty frontend source file is **newer than the bundle**: `FeatureHistoryPanel.tsx` (13:28:47) — a concurrent session's untracked, in-flight component (the other dirty files newer than the matrix are `*.test.ts(x)`, which never enter a production bundle). **This matrix does not attest it**, and no rebuild was attempted for two reasons: rebuilding `dist` would put it *after* the exe and break the native-evidence chain of §10a, and the other session was still editing at the time — the target was moving. Anyone claiming the *current* tree is responsive-verified must rebuild and re-run this matrix after that work lands (§12 item 1a).

## 9. Accessibility findings

- Experience control now has full listbox semantics, Escape/outside-click close, focus-visible states.
- Pre-existing findings retained: emoji-glyph controls elsewhere (attachments chips use 📐/🖼/📄 — render-dependent), ThemeSelector remains `details/summary` (keyboard-operable), Notifications button unchanged.

## 10. Runtime evidence

### 10a. Build chain (production path, verified current)

`cargo tauri build --features custom-protocol --no-bundle --ci` from `apps/desktop` → **exit 0**. `custom-protocol` is not optional here: the plain release build succeeds but loads `devUrl` (an empty/localhost page) instead of the shipped assets, so every "runtime verified" claim below would be worthless without it.

Chain freshness was measured rather than assumed:

| Artefact | Mtime | Note |
|---|---|---|
| `apps/desktop/dist/assets/index-Ba5x9vcm.css` | 10:53:46 | newest bundle |
| newest source feeding it (`StepViewer.tsx`) | 10:33:59 | — |
| `target/release/zylforge-desktop.exe` (53,660,672 B) | 10:56:32 | **postdates dist** → the `dist` embedded at compile time is the one under test |

The shipped bundle was read back for each fix rather than trusted: **D-C** (`.ai-action-grid button { cursor: pointer }` + hover/focus), **D-E** (`.shell-header { align-items: stretch }`), **D-F** (`.viewport-toolbar { overflow-x: auto }`, `button { flex: 0 0 auto }`) and all 11 **D-A** `.experience-*` selectors are present in `index-Ba5x9vcm.css`.

Earlier UIA run (PID 34616) captured: `Experience: Professional. Change experience mode` present; menu renders all three options with descriptions; `Open AI context sidebar` (collapsed affordance) present; `Go to Sketch` present in Go menu; header controls enumerated with no overlap at full width. Current run: PID 28144.

### 10b. Native screenshots (DPI-aware, real WebView2)

| File | Size | Content |
|---|---|---|
| `evidence/app/01-workspace.png` | 1768×1102 | default window (CSS 1400×900), Engineering Workbench — home route |
| `evidence/app/01-workspace-uia.txt` | — | UIA tree for the same moment |
| `evidence/app/02-projects.png` | 1938×1038 | **Projects** — "ENGINEERING PROJECT EXPLORER", recent-projects table with 2 real local `.zylforge.json` entries |
| `evidence/app/03-ai-engineer.png` | 1768×1102 | AI Engineer |
| `evidence/app/04-education.png` | 1768×1102 | Education |
| `evidence/app/05-collaboration.png` | 1768×1102 | Collaboration |
| `evidence/app/07-maximized.png` | 1938×1038 | maximized (CSS 1536×792) |
| `evidence/app/zoom-navstrip.png` | 2240×76 | 2× zoom of the nav strip, source of the original click coordinates |

**Five distinct pages** reached natively by synthetic input (Engineering, Projects, AI Engineer, Education, Collaboration) plus a maximized capture. Projects was reached only after replacing the zoom-derived guesses with **DOM-measured coordinates**: a headless probe against the same production bundle at 1400×900 returned the link's rect (`Projects → x 346.9–410.7, cy 16.5`), converted to window-rect physical as `x = 9 + cssX·1.25`, `y = 37 + cssY·1.25` — the transform validated against the three clicks that had already worked (phys 700/810/1030 → AI Engineer/Education/Collaboration). All six captures were then verified programmatically to contain header chrome: bright-pixel count in the header band (y 40–115) is 99–190 for every file — see §10e for why that check was necessary.

### 10c. Native ↔ matrix reconciliation (pixel-measured, not eyeballed)

All values below were re-measured from the PNGs in this pass (physical px → CSS via `(x − 9) / 1.25`, the window's 9px border offset and 125% scale).

| Quantity | Native (default) | Native (maximized) | Matrix reference | Agreement |
|---|---|---|---|---|
| Client area width | 1399.2 CSS | 1535.2 CSS | 1400 / 1536 | exact |
| Content background right edge | **CSS 1400** (frame begins x=1759) | **CSS 1536** (frame x=1929) | — | **no clipping at either size** |
| Header band (top row → bottom border) | y 38→116 phys = **79px = 63.2 CSS** | same | `headerBottom: 63` | 0.2px |
| Header row 1 rightmost content | CSS 1377.6 | CSS 1513.6 | — | well inside client |
| Header row 2 rightmost content | CSS 1374.4 | CSS 1510.4 | — | well inside client |
| Collapsed Copilot affordance `top` | CSS 63.2 | CSS 63.2 | `y: 63` | 0.2px |
| Collapsed Copilot affordance `right` | CSS **1389.6** | CSS **1525.6** | `right: 1390` / `1526` | **0.4px** |
| Affordance height (border→border) | 37.6 CSS | 37.6 CSS | `h: 38` | 0.4px |

This is the reconciliation that settles the "native header clips at 1400/1536" question: the designed 10px right inset holds natively at both sizes to within 0.4px, the header is 63.2 CSS against the matrix's 63, and the content background runs to the exact client edge. A ~6px vertical track sits just inside the right edge (scrollbar) at CSS 1392–1398 / 1528–1534; it does not overlap the header controls or the affordance.

Also confirmed: `.shell-brand-name { display: none }` lives in `@media (max-width: 1280px)` (industrial.css:2561-2567) and **is** in the shipped bundle. The brand is visible natively only because the native CSS viewport at default size is 1400 > 1280 — i.e. native and browser agree at the same CSS width; this was earlier read as an inconsistency and is not one.

### 10d. Harness defect found: DPI crop (HARNESS, now fixed)

The first native captures appeared to show the header clipped at the right edge. They did not — **the capture scripts were the defect**:

- Both `scripts/capture-app.ps1` and `scripts/app-nav.ps1` called `GetWindowRect`/`PrintWindow` without claiming process DPI awareness. On this 125%-scaled display that returns **logical** rectangles (1414×882) while `PrintWindow` writes **physical** pixels (1767×1102) into a bitmap sized from the logical rect → the screenshot was cropped to the left ~80% (= 1/1.25) of the window.
- Proof: bitmap/window ratios 1414/1767 = **0.800** and 1550/1920 = **0.807**; with the fix the header measures 79 physical px = 63.2 CSS against the browser's 63 CSS (exactly 1.25× when done wrong).
- **Fix:** `[DllImport("user32.dll")] SetProcessDPIAware()` declared and called immediately after `Add-Type`, before any DPI-dependent call — now at lines 28/41 of `capture-app.ps1` and 22/31 of `app-nav.ps1`.
- **Invalid evidence quarantined, not deleted:** `evidence/app/invalid-dpi-crop/` holds `06-restored-1400.png`, `07-maximized-1536.png`, `zoom-corner.png`, `zoom-header-right.png`, `zoom-native-topleft.png`, `zoom-1536-rightedge.png` plus a `README.txt` stating they are not product evidence.

**Correction of earlier statements in this report.** Two earlier readings are superseded by §10c: (a) "native header clips at 1536" and the associated right-edge zoom crops — a crop artefact of this defect, not an app defect; (b) the earlier native "1407 / flush at 1400" reading, which was a threshold artefact — the content background actually terminates at exactly CSS 1400. The earlier pass's UIA/preview-only basis for §8 ("not fully runtime-verified") is likewise superseded by the 99/99 matrix plus §10b–§10c.

### 10e. Second harness defect: header "disappearing" in captures (HARNESS, false alarm caught)

While capturing Projects, one screenshot showed the **entire two-row shell header missing** — title bar, content and status bar present, header band empty — with the page content *not* moving up, i.e. the header still occupying layout space but unpainted. This looked like a serious product defect (chrome silently vanishing).

It was not, and it was caught before being reported:

- **Source check first:** `styles.css:154` and `industrial.css:109` define `.shell-header` with no `opacity`, `visibility`, `transform` or hide-state; a repo-wide search for `headerHidden` / `hideHeader` / `.shell-header-hidden` and friends returns **nothing**. There is no code path that hides the header.
- **Root cause:** `PrintWindow(…, PW_RENDERFULLCONTENT)` does not reproduce the header's `backdrop-filter: var(--ind-glass-blur)` layer **while another window covers the app** — Chromium stops compositing that layer for an occluded window. A second capture method (`Graphics.CopyFromScreen` of the same rect) confirmed the covering window, and bringing the app to the foreground (ALT-key + `SetForegroundWindow`, then asserting `GetForegroundWindow() == hwnd`) made the header reappear: `(200,57)` brand blue `82,142,218`, `(800,57)` nav text `149,176,205`, `(1793,169)` New-project button `104,165,250`.
- **Lesson encoded as a check:** every native capture is now validated by a bright-pixel count over the header band rather than by eye. All six shipped captures pass (99–190).
- **Evidence retained:** `evidence/app/02-projects.HEADER-MISSING-occlusion-artifact.png` is the bad frame, kept to document the artefact. It is **not** a product defect and must not be cited as one.
- Contributing condition, recorded because it affects anyone re-running this: a **second agent session was concurrently driving this repository and this machine** during the pass (observed killing test PIDs and working the same Wave C test files), which is what put the app behind another window.

## 11. Regression results

**This pass touched zero `.rs` files** (§14), so the Rust rows below are the results *of the tree as found* — they include another session's uncommitted work — and are classified accordingly rather than claimed as this pass's.

| Gate | Result | Classification |
|---|---|---|
| `tsc --noEmit` (`npm run lint`) | **0 errors** (re-run at the end of the pass; earlier 3 errors in `chatStore.test.ts` were fixed with proper casts) | **green** |
| Vitest canonical (`npm --prefix apps/desktop run test`) | **final run: 104 files / 889 tests → 889 passed, 0 failed, exit 0** (299s) | **green** |
| └ an earlier run in the same pass | 102 files / 879 tests → 875 passed, **4 failed**, all in `ModellingPanel.test.tsx` | **transient concurrent-actor state** — the other session's in-flight edit; by the final run (13:4x) they had landed the fix themselves and the failures were gone |
| Rust workspace, run as-shipped | **does not complete** — hangs indefinitely (0 CPU) at `edit_feature_parameters_regenerates_and_captures_undo` | **BLOCKED** — concurrent uncommitted test |
| Rust workspace, `--no-fail-fast`, 2 deadlock tests `--skip`ed | **8 suites: 929 passed / 1 failed / 2 skipped**, exit 101 | mixed, broken down below |
| └ kernel (`zylforge_kernel`) | **823 passed / 0 failed** (717s) — supersedes the Wave C figure of 803/0 | **green** |
| └ daemon | 6 / 0 | **green** |
| └ desktop (`zylforge_desktop`) | 71 / **1**, plus 2 skipped | **PRE-EXISTING-uncommitted** |
| └ verify | 17 / 0 | **green** |
| └ session / worker_protocol / step_parser | 11 / 0 · 1 / 0 · 0 / 0 | **green** |
| The single Rust failure | `tests::feature_history_lists_features_in_authored_order` — `assertion failed: rows[0]["parameters"]["dz_mm"].as_f64() == Some(30.0)` at `apps/desktop/src-tauri/src/main.rs:4669` | **NEW-but-not-mine**: absent at HEAD, present only in the uncommitted tree |
| clippy · `cargo fmt --check` | **not re-run — no Rust touched.** Baseline recorded rather than hidden: **clippy 32 warnings**, **fmt 76 failures**. One `warning: unused import: execute_geometry_operation_inner` seen during the run is likewise pre-existing/concurrent. | not-applicable |

**How the blocking test was diagnosed, not guessed:** the process was observed at **0.1s total CPU over ~45 minutes** with 3 threads — a deadlock, not a slow test. The test locks `state.session_model` (`main.rs:4533`) and holds it across `regenerate_native_model_state` (`main.rs:4539`), which locks the same non-reentrant `std::sync::Mutex` again (`main.rs:661`) on the same thread. `git show HEAD:…main.rs` confirms the test does not exist at HEAD (0 occurrences vs 1 in the tree), which is what makes it *concurrent-actor* rather than *new-by-this-pass*. Per policy, that code was neither fixed nor reverted; only the two deadlocking names were skipped so the remaining 929 tests could run.

**Summary of the final state:** typecheck **0**; Vitest **889/889, exit 0**; native matrix **99/99, exit 0**; all six native captures header-verified; shipped bundle read back against source. Everything this pass *owns* is green.

The failures that remain (one Rust assertion, two Rust tests that hang the suite) are all concurrent-session work that this pass deliberately did not touch — and the frontend failures seen earlier in the pass cleared on their own when the other session landed its own fix, without this pass touching either the test or its source. That is precisely what the concurrent-actor policy is meant to produce: observed, classified, left alone, resolved by its owner.

| Gate | Final reading |
|---|---|
| `tsc --noEmit` | 0 errors |
| Vitest (canonical) | 104 files / **889 tests, 889 passed, 0 failed**, exit 0 |
| Responsive matrix | **99/99, 0 problems**, exit 0 |
| Native captures | 6 files, all header-verified, 5 distinct pages + maximized |
| Rust workspace | **929 passed / 1 failed / 2 skipped** — all three non-green items are the concurrent session's uncommitted tests (§11 detail, §12 items 2–3) |
| Rust touched by this pass | **0 files** (§14) |

## 12. Remaining gaps (honest)

**Superseded:** item 1 of the first write-up ("full six-resolution runtime sweep per page — CSS-verified only at 1366/1024") is **closed** — the 99/99 matrix in §8 covers nine viewports × eleven surfaces at runtime. Item 1 of the first extension of this section ("native Projects capture not obtained") is **also closed** — §10b now carries a verified `02-projects.png`; only the method of reaching it changed.

Gaps that remain after this pass:

1. **123 orphan CSS rules retained, not removed (deliberate).** §6 documents the audit and its pre-existing provenance; deleting them is a separate change requiring its own visual regression pass.
1a. **The matrix attests the 10:53:46 bundle, not the current working tree (disclosed, §8).** Every change of this pass is inside that bundle; a concurrent session's `FeatureHistoryPanel.tsx` (13:28:47) is newer than it. A rebuild + re-run is required before claiming the tree *as of now* is responsive-verified — not attempted here because it would break the §10a build-chain ordering and because the other session was still editing.
2. **Rust workspace suite cannot complete as-is (BLOCKED, not caused by this pass).** `cargo test --workspace -- --test-threads=1` hangs indefinitely at `edit_feature_parameters_regenerates_and_captures_undo`. Root cause is a self-deadlock: the test locks `state.session_model` (main.rs:4533) and holds it across `regenerate_native_model_state` (main.rs:4539), which locks the same non-reentrant `std::sync::Mutex` again (main.rs:661). Both that test and a second suspect (`edit_feature_parameters_rejects_plan_breaking_edit_fail_closed`) are **absent at HEAD** and present only in the uncommitted tree — i.e. a concurrent session's in-flight work. Per the concurrent-actor policy this code was **not** fixed or reverted; the suite was instead run with `--skip` on those two names and the results are recorded in §11. **Still blocking as of this report's last verification (13:29 mtimes on `main.rs` et al. show the other session actively working the area).**
3. **4 frontend test failures — observed mid-pass, now RESOLVED by the concurrent actor themselves.** All four were in `ModellingPanel.test.tsx`; that test file was unmodified (mtime 2026-09-24, clean in `git status`) while `ModellingPanel.tsx` was modified (10:30:19). Visible symptom included `Built. Measured volume NaN mm³`. Per the concurrent-actor policy this pass did **not** touch either file; by the final run (104 files / 889 tests) the other session had landed its own fix and **everything passed**. Recorded here rather than deleted, because it is the clearest evidence in this report of what the concurrent-actor policy looks like in practice: observed, classified, left alone, resolved by its owner.
4. **No `A-01` finding exists to correct.** A repo-wide search of this repository and the website repository finds no finding keyed `A-01`; the only occurrence is the tool-census id `A-01 = sketch.point` (`docs/audit/ZYLFORGE_TOOL_CAPABILITY_CENSUS.md:85`), which is not stale. The stale statements that *were* found are corrected explicitly in §10d/§10e.
5. AI Engineer in-page provider form still duplicates Settings (functional; candidate for compaction).
6. Projects/Workspace/Education/Institution/Settings section-architecture rebuilds (audited, deferred — higher-risk rewrites).
7. All Wave C truths stand: project store BLOCKED; undo/redo BLOCKED by it; feature-history NOT_UI_WIRED; MCP PARTIAL; vision slot NOT_IMPLEMENTED.
8. Known baseline, recorded not hidden: `cargo fmt --check` 76 failures, clippy 32 warnings. This pass touched **no** Rust, so neither was re-litigated.

## 13. Evidence-ladder changes

- Solver DOF UI: NOT_UI_WIRED → **UI_WIRED (navigation)** — route now reachable via Go menu/palette; screen content unchanged.
- Experience Mode: PARTIALLY_FUNCTIONAL → **FUNCTIONAL (presentation scope)** — full level propagation fixed.

## 14. Git

**Nothing was committed, pushed, reset, cleaned, stashed, rebased, amended, or deployed — in this repository or the website repository.** All dirty work, including another session's in-flight changes, is preserved exactly as found.

- `HEAD` = `feaf8f360ee740b43b726932be6fb69c2c155b6a` = `origin/main`, divergence **0 / 0** — the protected baseline is untouched.
- `git status --porcelain`: **78 entries** (32 modified, 46 untracked) at the end of the pass. **The count moved while the report was being written** — it was 71 (27 modified, 44 untracked) when §14 was first drafted — because a second agent session was writing to this working tree throughout. That drift is the strongest available evidence that the concurrent-actor classification in §11 is real rather than a convenient label; the numbers above are the final reading, taken after the last test run.

| Area | Modified | Attributed to |
|---|---|---|
| `apps/desktop/src` (frontend/CSS) | 13 | **this UX pass**, except `ModellingPanel.tsx` and `StepViewer.tsx` |
| `crates/kernel` (Rust) | 5 | Wave C / concurrent session (all mtimes 05:13) |
| `apps/desktop/src-tauri` (Rust) | 9 | concurrent session (10:12–10:13, plus 5 more at 13:29 while this report was being written) |
| `apps/web` (SVG brand + `Home.tsx`) | 5 | separate website track — untouched here |

**Rust footprint of this pass: zero files.** 13 `.rs` files are dirty, and **none** of them are this pass's — no `.rs` file was created, edited or deleted here. Every one carries an mtime belonging to another session (05:13, 10:12–10:13, 13:29), none of which is an edit window of this pass. This matters for reading §11: the Rust results are results *of the tree as found*, not of this pass's changes.

Untracked includes this pass's harness and report — `scripts/capture-app.ps1`, `scripts/app-nav.ps1`, `scripts/responsive-matrix.mjs`, `scripts/header-probe.mjs`, `evidence/`, `docs/audit/ZYLFORGE_PROFESSIONAL_UX_PASS_2026-09-29.md` — alongside prior-pass assets (`run-uia.ps1`, `explore-ui.ps1`, `.zcodeignore`, `media/REAL_PRODUCT/`) and the concurrent session's new files (`FeatureHistoryPanel.tsx`, `domain/projectStatus.ts`).

**Ownership caveat.** This working tree was edited by two sessions simultaneously throughout the pass — not only between 10:12 and 10:52 (`ModellingPanel.tsx` 10:30:19 interleaved with the CSS fixes at 10:29:25 / 10:31:02) but also at 13:29, while this report was being written. Files in those windows are attributed above by mtime and by which session's work they belong to; where attribution cannot be established with certainty it is stated rather than guessed. No file belonging to the other session was modified, reverted or "tidied up" by this pass — including the two Rust tests that block the suite.
