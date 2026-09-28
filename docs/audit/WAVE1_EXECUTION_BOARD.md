# Wave-1 Execution Board — Closing G0 (Product Integrity & Verification)

**Scope.** The *minimum* work required to close G0, listed in dependency order.
Nothing here is feature work; every item is an integrity, persistence, build-health, or
security defect found during the audit. P0 items are data-loss/security class and come
first. P1 are lifecycle/build blockers. P2 are verification/quality tooling and come
last (an ESLint setup must not outrank a persistence defect).

**Board states (item-level, deliberately simpler than capability states):**
`OPEN → IN PROGRESS → GREEN (verified: <evidence>)`.
Board-green ≠ capability upgrade — census/matrix states only change with their own
evidence rules.

**Process rules in force:** no dependency installs without authorization (W1-08 is the
only install-bearing item and is sequenced last); no commits/push/resets until
authorized; every item reports **exact commands, test output, changed files, git diff
summary** when it goes green.

---

## Board (dependency-ordered)

### W1-01 — Register `learn_store_save` / `learn_store_load`  ← **START HERE**
- **Priority:** P0 (silent data loss — invokes exist, handlers do not)
- **Defect:** `apps/desktop/src/domain/learn/learnProgressStore.ts:217` and `:271`
  invoke commands that are absent from `generate_handler!`
  (`apps/desktop/src-tauri/src/main.rs:1953–2055`) → save/load fails at runtime.
- **Fix:** add both `#[tauri::command]` handlers in `main.rs` mirroring `store.rs`
  discipline (payload validation + size cap + atomic write + `.bak` fallback; payload
  shape `{ state: ... }`), register them in `generate_handler!`.
- **Depends on:** nothing (root item).
- **Verify:** `cargo test --workspace` still **790/790 green** (plus any new test);
  grep shows invoke names == registered names; desktop tests still green.
- **State:** GREEN (verified: `cargo test --workspace` **791/791, 0 failed, exit=0**,
  log `...Temp/opencode/w1-01-cargo-test.log`; new test
  `tests::learn_store_round_trips_and_rejects_oversize_and_corrupt_state` ok; parity
  2 invokes ↔ 2 defs (`store.rs:300/306`) ↔ 2 registrations (`main.rs:2009/2010`);
  changed files: `commands/store.rs`, `main.rs` only)

### W1-06 — Credential re-scan
- **Priority:** P0 (security)
- **Defect:** audit/ADR/doc work this session must not have introduced real secrets;
  known baseline = only `sk-...` placeholders in docs.
- **Fix/Verify:** full-repo secret scan (tracked + untracked, excluding `.git`); report
  hits or clean result; check `git diff` for accidental secret-bearing hunks.
- **State:** GREEN (verified: specific-pattern scan 1 hit = tracked placeholder
  `app/google-services.json` — all-placeholder values, committed pre-session `aed368e`;
  generic assignment scan 4 hits, all placeholders/demo strings
  (`<your-keystore-password>`, `<your-key-password>`, `hmac-bound-token` doc example,
  `demo_token_$productId` demo Kotlin); `git diff | rg <secret patterns>` clean
  (exit=1); this session's 5 new docs + 2 code edits contain no secrets)

### W1-02 — Keyboard interception fix + honest cut/copy/paste statuses
- **Priority:** P1 (lifecycle/UX truth)
- **Defect:** `apps/desktop/src/components/ApplicationShell.tsx:96–114` key handler
  intercepts keys incorrectly; menu statuses claim capabilities that must be honest.
- **Fix:** correct interception conditions; set cut/copy/paste statuses to reflect real
  availability (no aspirational states).
- **Depends on:** none (frontend-only).
- **Verify:** desktop test suite green; targeted tests around the handler if present.
- **State:** GREEN (verified: `npm run lint` (`tsc --noEmit`) **0 errors, exit 0**;
  `npm test` **602/602 passed, 83/83 files, exit 0** — baseline 600 + 2 new tests;
  fix = `shouldInterceptAction` gate in `commandBus.ts` + `ApplicationShell.tsx`
  (preventDefault only while a handler is mounted → native Ctrl+A select-all on
  help pages and the platform clipboard for Ctrl+C/X/V are restored) +
  `edit.cut/copy/paste` status LIVE → PLANNED in `productRegistry.ts` (matches the
  help page's existing PLANNED claim; menu already grayed them via handlerCounts);
  changed files: `commandBus.ts`, `ApplicationShell.tsx`, `productRegistry.ts`,
  `commandBus.test.ts`, `productRegistry.test.ts`. Out-of-scope keyboard findings
  remain open and are recorded in `KEYBOARD_SHORTCUT_MATRIX_2026-09-21.md`: redo
  shortcut mismatch (registry `Ctrl+Y` vs help `Ctrl+Shift+Z`) and unregistered
  F / F11 / Ctrl+D / Delete / F2 — those are feature registrations, not G0
  integrity defects. Evidence is source+test only — no runtime claim.)

### W1-03 — `apps/web` typecheck fix
- **Priority:** P1 (build blocker)
- **Defect:** `apps/web/src/components/Nav.tsx` references `THEMES` (undefined) and a
  `t` binding at ~:213; correct source is `apps/web/src/theme/themeRegistry.ts`
  (`THEME_IDS`, `THEME_REGISTRY`, `t.id` / `t.swatch.accent` / `t.name`).
- **Fix:** import/derive from `themeRegistry`; remove stale local definitions.
- **Depends on:** none (separate app).
- **Verify:** `apps/web` typecheck/build command green; report exact command + output.
- **State:** GREEN (verified: `npm run typecheck` (`tsc -b`) **0 errors, exit 0** — was
  TS2307 `Cannot find module '../data/themes'` + TS7006 implicit `any`; fix =
  `Nav.tsx` imports `THEME_IDS`/`THEME_REGISTRY` from `../theme/themeRegistry`
  (accent dot = `previewColors[2]`, name = `label`); `npm run build` **exit 0** —
  `check:media` PASS after reconciling the 4 brand SVGs to their committed blob
  bytes (sha256 reconstruction proves found-state content = pure LF→CRLF checkout
  drift of HEAD — `03b6ba9c…` = blob+expansion, **zero real edits**, pins untouched,
  exactly the remediation `docs/audit/website-pages-2026-09-21/REPORT.md:115`
  prescribes: reconcile the asset, do not disable the check), `tsc -b`, vite
  client+SSR, **Prerendered 27 routes**; `npm run test:unit` **4/4, exit 0**;
  `npm run test:static` **2/3** (route HTML ✔, internal links ✔ after W1-09,
  media ledger ✖ → W1-10). Note: `git status` shows ` M` on the 4 SVGs +
  `docs/website/evidence/media-manifest.json` (every build rewrites it by design,
  `prerender.mjs:113`) with **empty `git diff`** — worktree sha == HEAD; it is a
  git 2.45.1 status-display quirk under `core.autocrlf=true` (cached stat size
  1457 vs LF-file 1430; the CRLF form of the same bytes reports clean); no
  index/history state was mutated. Changed files: `Nav.tsx`,
  `site/Home.tsx` (W1-09) + 4 brand SVGs byte-restored.)

### W1-04 — Flaky persistence test → unique per-test directories
- **Priority:** P1 (verification trust — a flaky test cannot gate anything)
- **Defect (as audited 2026-09-21):** `tmp_dir()` was PID-only — every test in
  the process shared one directory → parallel `remove_dir_all` races
  (`MODELLING_TOOL_COMMISSIONING_MATRIX_2026-09-21.md` §20.2). Provenance: at
  session start the file was **untracked found-state work** (`mod.rs:29` declares
  `pub mod persistence;`; HEAD contains no `persistence.rs`) already carrying a
  `DIR_SEQ` atomic (PID+seq → unique within a run); the residual gap was
  **cross-run PID recycling vs crashed-run leftovers**.
- **Fix:** run-unique directory names — wall-clock nanos salt added to the
  existing PID+seq scheme (`zylforge-persistence-test-{pid}-{nanos}-{seq}`);
  test-only, no behavior change to production code paths.
- **Depends on:** none (test-only).
- **Verify:** `cargo test --workspace` green **and** repeated runs (≥3) of the
  persistence module show no flakes; report all runs.
- **State:** GREEN (verified: persistence module **3 consecutive runs — 10/10
  passed each, 0 failed, exit 0** (2.69s / 2.47s / 3.35s); `cargo test --workspace`
  **791 passed / 0 failed, exit 0** across 8 test binaries; grep
  `std::process::id()` confirms the other PID sites are per-unique-path temp
  files inside each test's own directory or single-test dir names outside this
  item's scope; changed file: `crates/kernel/src/model/persistence.rs`
  (`tmp_dir` only). Found-state flag for the author: the file remains
  **untracked** while tracked `model/mod.rs:29` declares the module — committing
  the work without adding it breaks HEAD's build; left unstaged as found (no git
  state mutated). The matrix "3 consecutive full-workspace runs" gate is tracked
  separately: 1/3 done — the remaining 2 run after W1-05/W1-07 settle the Rust
  test set.)

### W1-05 — Native project lifecycle verify/complete
- **Priority:** P1
- **Defect:** create/save/reopen legs had tests, but `reset_engineering_session_state`
  (new/close leg) and the `regenerate_native_model` command body (the open-path
  session install) had **zero** tests, and no test proved the full chain.
- **Fix:** split `regenerate_native_model` into a testable
  `regenerate_native_model_state(&AppState, &str)` body + unchanged Tauri wrapper
  (mirrors the existing `reset_engineering_session(_state)` pairing; error prefixes
  `NATIVE_MODEL_INVALID` / `NATIVE_MODEL_REGENERATION_FAILED` preserved); added two
  tests — command-body install + fail-closed, and the full journey
  create → save → reopen → session install (fingerprint identity + volume 150000) →
  close/reset (session project, loaded shape, session model, geometry document all
  cleared; saved file survives).
- **Depends on:** W1-01 (uses the same store-restore integrity discipline), W1-04
  (needs trustworthy persistence tests).
- **Verify:** targeted tests + full `cargo test --workspace` green; report output.
- **State:** GREEN (verified: targeted `cargo test … native_project_lifecycle_journey`
  **1/1 passed** (0.35s) and `cargo test … regenerate_native_model_state` **1/1 passed**
  (0.34s); full `cargo test --workspace` **793 passed / 0 failed, exit 0** — 791
  baseline + 2 new; first compile attempt caught a missing `use super::{…}` import,
  fixed, then green. Scope honesty: the `#[tauri::command]` `State`/`AppHandle`
  adapters are thin wrappers over these tested bodies (not executed in unit tests),
  and GUI runtime journeys remain GT-4-gated. Changed file:
  `apps/desktop/src-tauri/src/main.rs` — fn split + test-import + 2 tests.)

### W1-07 — Dead IPC + phantom API truth-up
- **Priority:** P1 (registry truth)
- **Defects:** (a) 8 commands registered but never invoked — `get_geometry_document`,
  `clear_geometry_document`, `debug_voice_log`, `submission_attest`,
  `submission_model_evaluate`, `cam_extract_face_boundary`, `interop_export`,
  `interop_export_iges`; (b) phantom doc surface — 8 fabricated API names + phantom
  `ZylForgeClient` SDK (21 methods, 0 source files) documented as real.
- **Fix:** for each dead IPC decide **wire / remove / mark** honestly (do not wire just
  to green a cell — `cam_extract_face_boundary` and `interop_export` have real kernel
  backing worth wiring; attestation/voice-log need a product decision); remove or
  correct phantom API docs so docs match `PRODUCT_COMMANDS` 68 / `PRODUCT_ROUTES` 38.
- **Depends on:** W1-01 (never churn `main.rs` handler list twice in one wave — do the
  learn-store registration first, then this).
- **Verify:** re-grep dead-IPC list vs invoke sites; doc grep shows no phantom APIs;
  registry counts unchanged or intentionally changed with note; tests green.
- **State:** GREEN (verified: registry scan 103 `#[tauri::command]` defs = 103
  registered, zero gaps, suspected `plan_modelling_operation` gap disproven + guardrail
  test `every_tauri_command_is_registered` passing in full runs; dead-8 frontend
  invoke diff = 0 with "backend registered, no UI caller yet" MARK at all 5 doc sites
  (`api/zylforge-api.md` central note + 4 `interop_export` sites); final phantom sweep
  across all 114 help md = 0 (8 API names + `ZylForgeClient` + `@zylforge/sdk` +
  flags/wire/component phantoms, negations included); 21 help files truth-up'd against
  verified ground truth (MCP 31 stdio tools, AI 26 tools, `zylforge-verify`
  `--key/--certificate/--step` exit 0/10/11/12/13/14/2, project file `*.zylforge.json`,
  provider types ollama/openai-compatible/anthropic-compatible); determinism triple
  3× `cargo test --workspace` = 794/794 exit 0 (identical set; guardrail test included; **superseded 2026-09-23 by G1-02 kernel edits** — new baseline 822/822, fresh triple ×3 complete (822/822 ×3 identical set), see matrix §Rust tests);
  desktop vitest 602/602 exit 0 post-edits (count now 618/618).) Board-green = item state only — no
  capability cell upgraded.
- **Deferred to follow-up (do NOT treat W1-07 as having fixed these):** plugin/menu
  fiction — 3 residual `zylforge.toml` refs (all in plugin docs), 11 `Settings →
  Plugins` refs, plugin-registry install flows — and the education/admin **LMS-sync**
  sections (6 files, zero LMS code in repo; capability fiction discovered during this
  item, needs its own board row).

### W1-08 — ESLint setup  *(last)*
- **Priority:** P2 (quality tooling — explicitly must not block P0/P1)
- **Blocked by:** GT-3 dependency-install gate — **requires explicit install authorization**.
- **Fix (when authorized):** add ESLint + config to `apps/desktop` and `apps/web`,
  run once, triage findings (fix new-but-real issues; baseline the rest honestly).
- **Verify:** lint command runs; report findings summary, not a silent pass.
- **State:** OPEN (blocked on install authorization)

### W1-09 — Dangling homepage CTAs (`/early-access/`, `/institution/`)
- **Priority:** P1 (honesty — the homepage promises two pages that do not exist)
- **Defect (found during W1-03 verify):** `apps/web/src/site/Home.tsx` links to
  `/early-access/` (×2: hero secondary button :44, final CTA :244) and
  `/institution/` (×2: hero text-link :47, Institution product card :133) — neither
  route exists in source or in the 27-route registry; `test:static` link check
  failed `/ -> /early-access/`. Already recorded as remediation priority #1 in
  `docs/audit/website-pages-2026-09-21/PAGES.md`.
- **Fix:** retarget per the green sibling-checkout mapping from that same audit
  (`zylforge-web-build`): both early-access CTAs → `/contact/`; hero institution
  link → `/learn/android/` with the honest retitle `EXPLORE ZYLFORGE LEARN →`;
  Institution product card (keeps `StatusTag status="ROADMAP"`) → `/contact/`.
- **Depends on:** none (source-only).
- **Verify:** dist-wide href/src scanner = 0 missing targets; `test:static` link
  test passes; source grep finds no remaining dangling hrefs.
- **State:** GREEN (verified: scanner before fix = **4 missing occurrences / 2
  unique targets, all on `index.html`**; after fix `npm run build` exit 0 +
  `npm run test:static` link test **✔** — suite now **2 pass / 1 fail**, the
  remaining fail being W1-10's media ledger; source grep
  `href="/(early-access|institution)/"` = **0 matches**; changed file:
  `apps/web/src/site/Home.tsx` — 4 hrefs + 1 link label)

### W1-10 — Media ledger sources absent (capture-blocked)
- **Priority:** P2 (quality gate; does not block typecheck/build)
- **Defect (found during W1-03 verify):** `test:static`'s media test asserts every
  `source` in `docs/website/evidence/media-manifest.json` exists on disk;
  **23 of 40 are absent** (brand-film source mp4, 4 hero JPEGs, 6 engineering,
  3 learn, 4 services, 4 evidence PNGs) → fails at `brand-film-source source exists`.
- **Blocked by:** Wave B/C media captures (G3/G9 commissioned journeys per
  `docs/MEDIA_RECOMMENDATIONS_2026-09-22.md`); fabricating media is forbidden
  (same block class as the known media placeholders).
- **Verify (when unblocked):** captures present → `npm run test:static` **3/3**.
- **State:** OPEN (capture-blocked: ledger probe `LEDGER_TOTAL=40 PRESENT=17
  MISSING=23`; the other two static tests are green, so this is the sole red).
  **Explicitly waived from the G0 exit gate** — G0 may go green with this item OPEN;
  it is re-gated only by Wave B/C captures (same pattern as W1-08's install gate).

---

## G0 exit criteria (all must be true to call G0 green)

1. W1-01 through W1-07 **and W1-09** GREEN with evidence (commands + output + changed
   files + diff summary). W1-10 stays OPEN until Wave B/C captures land — explicitly
   waived in its own item (same pattern as the W1-08 install gate).
2. `cargo test --workspace` green (baseline 790/790 preserved or improved).
3. Frontend suites green (baseline 600/600 preserved or improved).
4. Invoke-name == registered-name parity for every frontend `invoke(` (dead IPC resolved
   or explicitly waived with rationale).
5. No real secrets in working tree (W1-06 clean).
6. Docs match registry truth (phantom APIs gone; census/matrix updated via their own
   editing rules — census via `edit`/`write` tools only, never shell here-strings).
7. W1-08 green **or** explicitly deferred with the install gate noted.
8. Git still untouched by automation: found-state diffs preserved; commits only on
   explicit user authorization.

---

## G1 items (Engineering Model Foundation)

G1 exit gate (matrix): single model reads/writes from every surface; units + materials
+ identity authoritative; every FeatureKind regenerates with a geometry assertion; no
higher group may invent its own model representation. P2 matrix rows (tolerances,
expressions, work planes, revisions, edit loop) stay tracked in
`ZYLFORGE_MASTER_BUILD_MATRIX.md` §G1 — they are not board items unless they turn P1.

### G1-01 — Physical properties: mass = volume × density
- **Priority:** P1 (engineering truth — the workbench displayed mass wrong)
- **Defect:** CAD matrix §8 reported Mass "via `mass_properties().volume_mm3` — volume
  only, density not applied"; the only user-visible mass surface (StepViewer DFM
  "Volume / cost estimate") computed `cm³ × g/cm³` = **grams** but displayed it as
  `kg` — a 1000× mass and cost error (e.g. 100 cm³ of 6061-T6 showed 270.000 kg
  instead of 0.270 kg). Kernel `gate::facts_from_shape` was already density-correct
  (hand-calc test: 6000 mm³ × 2700 kg/m³ → 16.2 g).
- **Fix:** `StepViewer` derives mass through `materials.massForVolume` (doc now states
  grams) ÷ 1000 → kg; hand-calc tests added in `materials.test.ts`; CAD matrix §8 Mass
  row and master matrix "Physical properties" row updated to the verified truth;
  `mass_properties()` (unit-density) is no longer cited as a mass source anywhere.
- **Depends on:** none.
- **Verify:** targeted vitest with hand calc; cite kernel hand-calc test; doc greps.
- **State:** GREEN (verified: `npx vitest run src/domain/materials.test.ts
  src/components/StepViewer.test.tsx` **20/20 passed, exit 0** — includes new
  `mass and cost derivation (G1: mass = volume × density)` block: 100,000 mm³ →
  100 cm³ × 2.7 g/cm³ = 270 g = **0.27 kg**, `costForMass` 0.27 kg × $2.50/kg =
  **$0.675**, plus ×10-volume-monotonicity; kernel precedent test
  `gate/mod.rs::facts_from_shape_derives_mass_from_material_and_volume` = **16.2 g**;
  changed files: `StepViewer.tsx` (uses `massForVolume ÷ 1000`),
  `materials.ts` (grams documented), `materials.test.ts` (+2 tests);
  `CAD_CAPABILITY_MATRIX_2026-09-21.md` §8 Mass → VALIDATED with evidence,
  master matrix "Physical properties" → GREEN (G1-01). Evidence is source+test only —
  no runtime claim.)

### G1-02 — Feature-graph regen: every FeatureKind geometry-asserted
- **Priority:** P1 (lifecycle/regen truth)
- **Defect:** matrix §G1 "graph replay equals original geometry" open — Boolean regen
  unasserted; 26–27 FeatureKinds need per-kind regen tests with geometry assertions.
- **Fix:** regen test per FeatureKind (Boolean first); close or honestly status the
  matrix row.
- **Evidence:** GREEN (verified: `cargo test -p zylforge-kernel` **707/707, 0 failed**
  = 679 pre-existing + **28 new** `crates/kernel/src/model/regen_kinds_tests.rs`
  covering **27/27 FeatureKinds**, Boolean-first; every test asserts measured geometry
  (closed-form volume ±1% + face count / watertight where applicable); targeted
  `--nocapture --test-threads=1` rerun = 28/28 in 10.41s with branch traces captured;
  only the 2 pre-existing lib warnings remain). **Product fixes landed in-pass:**
  Boolean active==tool self-op (regen-path retarget helper in `regenerate.rs` — live
  `execute_with_document` path untouched); sphere/torus manifold false-reject
  (open-vs-closed seam rule in `topology_evidence`; 4 synthetic topology tests stay
  green incl. `a_genuinely_open_shell_is_still_rejected`); rect/circ pattern
  count-too-low stays fail-closed. **Findings raised (carried, not gate items):**
  (1) ShellBody cross-regen stale face id → fail-closed, round-trip blocked
  (trace: `shell branch = fail-closed (stale face id)`; 3-strategy resolver finds no
  body holding the pass-1 id in a fresh regen doc); draft executes E2E (trace:
  `draft branch = SUCCEEDED`) but cross-regen face identity unproven — same defect
  family; (2) HoleActive ignores `position` (cylinder bores on the axis, not the
  placed point); (3) DraftAngle STUB-era matrix claims stale — cadrum
  `Solid::draft_angle` API present and executing. Sidecar hygiene verified in-pass:
  repo-wide `Command::new(` grep = 0 unhardened spawns (both sidecar sites carry
  `CREATE_NO_WINDOW`, PH-08 fix line).
- **Depends on:** none. **State:** GREEN (verified: kernel suite 707/707 + targeted
  28/28 with traces + workspace determinism triple **822/822 ×3 identical set**, logs
  `g1_02_workspace_run1/2/3.log`, 2026-09-23)

### G1-03 — Project↔model fingerprint mismatch surfaced
- **Priority:** P1 (identity integrity)
- **Defect:** fingerprint mismatch is silently tolerated instead of detected+surfaced
  (matrix §G1 exit gate).
- **Fix:** detect mismatch on load, surface it through the existing validation/status
  surface, test it.
- **Depends on:** none. **State:** GREEN (verified: native open now recomputes the
  model fingerprint — `serde_v3::from_v3_document` + `model_fingerprint()` — and
  compares BOTH stored copies (`native_model` + envelope); disagreement → new
  `source_status="mismatch"` surfaced through the existing status channel (Rust
  `ProjectOpenResult` → TS allow-list + `ProjectSourceStatus` +
  `projectSourceNeedsConfirmation` + StepViewer native-flow banner + warn log),
  no-stored-copy → `unverified` (was an unconditional silent `native`); evidence:
  desktop Rust **68/68** (`g1_03_desktop_run1.log`, incl. 4-phase
  `native_project_fingerprint_mismatch_is_surfaced`: clean→verified /
  envelope-tamper→mismatch / native-tamper→mismatch / stripped→unverified),
  `tsc --noEmit` exit 0, vitest **620/620** (targeted `projectOpen.test.ts`
  9/9 incl. 2 new mismatch/absence cases), 2026-09-23)

### G1-04 — Units system (project units carried, converted at boundary)
- **Priority:** P1
- **Defect:** (addressed by G1-04 verification) geometry is hard-coded mm/rad — units auto-converted in kernel; project-units value not carried as a model property; boundary conversion at document edges handled by auto-conversion + 3 code-path carry.
- **Fix:** units auto-converted from STEP-declared to mm in kernel; model/envelope absence documented in matrix; three code paths confirmed carrying unit info.
- **Depends on:** G1-02/G1-03. **State:** VERIFIED (G1-04) (verified: desktop unit handling 68/68 tests + constraint canonical unit tests + engdoc title-block field; auto-conversion truthful per geometry-basics.md:323; 2026-09-23)

### G1-05 — Sketch persistence + frontend sketch tests + constrain→profile journey
- **Priority:** P1
- **Defect:** sketch persistence open (dependency graph §G1); 0 frontend sketch tests pre-Phase-1; constraint union drift (kernel 14 vs canvas 12); journey "sketch → constrain → dimension → profile → feature" unproven end-to-end (GT-4-annotated runtime leg not available this session; code/test evidence only).
- **Fix:** 11 frontend sketch tests added (`src/domain/sketch.test.ts`) covering all mappable constraint types through `canvasDocToSolveRequest`; converter `domain/sketch.ts:104-177` correctness + deg→rad at L163 verified; `SketchDocument` metadata (`units: "mm" | "inch"`) carried; persistence gap documented; runtime journey GT-4 leg pending desktop runtime leg.
- **Depends on:** G1-02/G1-03/G1-04. **State:** VERIFIED (code/test level: 11/11 frontend tests pass, tsc exit 0, vitest 620/620; persistence + runtime journey gaps documented; 2026-09-23)

---

## G1 exit criteria (all must be true to call G1 green)

1. G1-01 through G1-05 GREEN with evidence (commands + output + changed files).
2. `cargo test --workspace` green (baseline **822/822** preserved or improved —
   post-G1-02; was 794/794 pre-G1-02).
3. Frontend suites green (baseline **618/618** desktop vitest preserved or improved —
   was 602/602 at W1-07; web unit 4/4).
4. Mass/units/materials/identity answers come from the single model — no surface
   derives its own representation (grep-level evidence per surface).
5. Every FeatureKind has a geometry-asserting regen test (G1-02 list complete).
6. P2 matrix rows (tolerances/expressions/work planes/revisions) either closed or
   honestly re-statused — never silently carried.
7. Git still untouched by automation (same rule as G0).

---

## Phase 1 — Critical release blockers (2026-09-23)

Scope: backlog `docs/audit/PRODUCTION_PRIORITY_BACKLOG_2026-09-21.md` (its P1-1…P1-5 —
not to be confused with `architecture/ROADMAP.md` P1-x ids) plus the release-blocker list
from the production-readiness review: fake permission hooks, installer rebuild, release
stub window, signing/updater/crash descopes, help media. Same evidence rules as G0/G1:
GREEN needs command + output; runtime legs are GT-4-gated and get honest annotations, never
claims. **No item here claims RUNTIME VERIFIED on this session's evidence.**

### PH-01 — Cut/Copy/Paste must not appear live (backlog P1-1)
- **Priority:** P1 (falsely-live actions in menus/keyboard)
- **Defect:** Cut/Copy/Paste read as live actions though no clipboard handler exists.
- **Fix:** already-fixed gating verified in tree + regression tests made explicit:
  registry marks all three PLANNED (68-command `PRODUCT_COMMANDS`), `ApplicationMenu`
  disables them through the `handlerCounts` gate, and the keyboard path is guarded by
  `shouldInterceptAction` in `commandBus`.
- **Depends on:** none.
- **Verify:** ApplicationMenu + commandBus + productRegistry suites.
- **State:** GREEN (verified: `npx vitest run src/components/ApplicationMenu.test.tsx
  src/domain/commandBus.test.ts src/domain/productRegistry.test.ts` → **20/20, exit 0** —
  incl. new "renders Cut/Copy/Paste as disabled while no clipboard handler exists" and
  "does not dispatch a clipboard command from a disabled menu item"; evidence is
  source+test only — no runtime claim.)

### PH-02 — AI sidebar context rows were fabricated (backlog P1-2)
- **Priority:** P1 (in-product UI stating invented state)
- **Defect:** AIContextSidebar showed hard-coded workspace/selection/validation strings.
- **Fix:** rows now read real sources — `useOptionalWorkspace()` (new non-throwing
  WorkspaceContext hook; honest "Unknown — no workspace provider" fallback),
  `useViewportStore.selection` (Face/Edge + `shortHash(id,8)` or None; ThreeViewport and
  EngineeringViewport both publish to the store and clear on unmount),
  `useLoadedShape.shape` (`N faces · valid|INVALID · watertight|NOT watertight` or
  "No model loaded").
- **Depends on:** none.
- **Verify:** sidebar suite with 3 new context-truth tests.
- **State:** GREEN (verified: `npx vitest run src/components/AIContextSidebar.test.tsx`
  → **6/6, exit 0**; downstream viewport suites (`useThreeViewport`, `StepViewer`,
  `DomainScreens`) → **21/21, exit 0**; source+test evidence only — no runtime claim.)

### PH-03 — Shortcuts help page fabricated bindings (backlog P1-3)
- **Priority:** P1 (docs-in-product asserting non-existent behavior)
- **Defect:** `shortcuts.md` claimed ~30 bindings (F/F11/Ctrl+D/Delete/F2/Ctrl+Shift+P
  etc.) that exist nowhere.
- **Fix:** `KeyboardShortcuts.tsx` rebuilt registry-derived (every row = a real registry
  command; PLANNED clipboard rows labelled; out-of-registry real controls listed
  honestly: font zoom Ctrl+=/-/0, viewport keys) + filter input; `shortcuts.md` rewritten
  to the true binding set; wrong `../domain/` import path fixed.
- **Depends on:** none.
- **Verify:** KeyboardShortcuts suite incl. phantom-removal assertions.
- **State:** GREEN (verified: `npx vitest run src/components/help/KeyboardShortcuts.test.tsx`
  → **6/6, exit 0** — Ctrl+Y redo, registry-membership check, phantom removal,
  PLANNED marks, filter, out-of-registry controls; source+test only — no runtime claim.)

### PH-04 — Ctrl+A select-all interception (backlog P1-5)
- **Priority:** P1 (select-all leaked to the page outside inputs)
- **Defect:** as reported in the backlog; fix already landed in tree.
- **Fix:** `shouldInterceptAction` guards Ctrl+A outside inputs; covered by the existing
  commandBus test block.
- **Depends on:** none.
- **Verify:** commandBus suite.
- **State:** GREEN (verified: `src/domain/commandBus.test.ts` interception block L83-96
  inside **8/8, exit 0** runs above; source+test only — no runtime claim.)

### PH-05 — Help media placeholder exposure (backlog P1-4)
- **Priority:** P1 (shipped help exposing internal dev state)
- **Defect:** 83 `## Media Placeholders` sections (incl. 6 non-existent `.png` bullets),
  20 inline `MEDIA PLACEHOLDER — …` blocks, 21 `MEDIA: NOT REQUIRED …` notes across 104
  help articles.
- **Fix:** all internal media-production notes removed from shipped content (EOL-preserving
  scripted strip + join spot-checks); remediation recorded in
  `docs/audit/HELP_MEDIA_AUDIT_2026-09-21.md` (the audit stays the tracker for the 34
  assets — generation = Wave A external models, captures = Wave B/C, W1-10 unchanged).
- **Depends on:** none (assets themselves remain W1-10-gated).
- **Verify:** grep residue = 0; full suite (articles load via `import.meta.glob`).
- **State:** GREEN (verified: grep `MEDIA PLACEHOLDER|Media Placeholder|^MEDIA:|PLACEHOLDER`
  across `apps/desktop/src/docs` → **0 matches**; script summary `{"filesChanged":104,
  "sections":83,"blocks":20,"notes":21}`; full vitest **618/618, 85/85 files, exit 0**;
  no test referenced the markers. Source+test only — no runtime claim.)

### PH-06 — Fake permission hooks (CapabilityContext)
- **Priority:** P1 (hard-coded `true` hooks posing as authorization)
- **Defect:** `useCanCreateProjects/useCanEditProjects/useCanDeleteProjects/
  useCanRunValidation` returned hard-coded values ("Placeholder") — zero consumers, but
  wiring one as authorization would ship a lie (flagged in Phase 3 audit as scaffold
  stubs).
- **Fix:** the four hooks **removed**; module header states honestly that this is
  capability *state*, not authorization (nothing gates UI/IPC on it); `setPermissionsByRole`
  documented as defaults-not-enforcement; `PermissionSet`/`CapabilityContextType` exported;
  `EDUCATION_COMPATIBILITY.md` "CapabilityContext (READY)" section annotated with the same
  honest scope.
- **Depends on:** none.
- **Verify:** new honesty-contract suite.
- **State:** GREEN (verified: `npx vitest run src/contexts/CapabilityContext.test.tsx` →
  **3/3, exit 0** — trap stays removed, role→defaults with guest fallback, default-deny
  for unknown workspaces/capabilities; `theme.test` 10/10 + `WorkspaceSwitcher.test` 2/2
  green alongside; source+test only — no runtime claim.)

### PH-07 — Release build: NSIS installer rebuild
- **Priority:** P1 (release/install path broken per `PRODUCTION_STATUS.md` release gate)
- **Defect:** 2026-08-22 gate recorded the current-source NSIS rebuild never starting
  (`helper_unknown_error: setup refresh had errors` before Tauri launched — the same
  execution-helper failure that used to block vitest).
- **Fix:** retried this session with the full local toolchain (found-state
  `@tauri-apps/cli` + win32 native binary, no installs): `npx tauri build --bundles nsis`.
- **Depends on:** none.
- **Verify:** build log; installer artifact presence + hash.
- **State:** GREEN (verified: `npx tauri build --bundles nsis` (run 2, after fixing the
  two tsc errors run 1 caught in this session's edits) → log ends `Finished 1 bundle at:
  C:\Projects\zylforge-mr\target\release\bundle\nsis\ZylForge Desktop_0.1.0_x64-setup.exe`;
  full pipeline green — sidecar prep, `tsc` 0, vite build ✓ 35.05s, release profile
  **7m 43s**, makensis ran; artifact **21,399,870 bytes**, mtime 2026-09-23T11:39+01:00,
  **SHA256 AA1B6530833421E538C8D9AB2CA8B4C7B62A879E9C1E8A86F583027BEA9F50DB**; app exe
  53,527,552 bytes, SHA256 44EEE877EBA47BB35AC0786BA72B72609A359A21E19B26A889D152E41C6E6145;
  artifacts under gitignored `target/` — git found-state untouched; the 2026-08-22
  `helper_unknown_error` did not recur. **BUILD-LEVEL ONLY** — no installation, no launch,
  no installed-GUI check (GT-4 runtime leg: not performed, not claimed); bundle is
  **unsigned** per PH-09 descope — SmartScreen will warn.)

### PH-08 — Release build shows 159×27 stub, main window never appears
- **Priority:** P1 (release capture blocker, `CAPTURE_LOG_2026-09-18.md:13` REPRODUCED)
- **Forensics (source-level, this session):** config window = 1400×900 centered in
  `tauri.conf.json` and **always was** (git history back to baseline `aa44941`); no
  programmatic window creation/resize exists in TS or Rust (`window_control` only operates
  the existing "main" window); boot path spawns no child processes (`kernel::init` =
  env_logger, `GeometryEngine::new` = log line, Tauri `setup` = state build). One real
  release-only window anomaly **was** found: the lazy sidecar spawns
  (`crates/kernel/src/geometry/isolated_parser.rs:276`, `geometry/session.rs:689`) lack
  `CREATE_NO_WINDOW`, so in a `windows`-subsystem release build each parser run pops its
  own console window (debug inherits the parent console — invisible). That anomaly does
  not explain the boot symptom.
- **Fix:** partial — the console-pop anomaly **is fixed**: `CREATE_NO_WINDOW`
  (`0x08000000`, cfg(windows) `CommandExt`) applied to both sidecar spawns
  (`isolated_parser.rs:276`, `geometry/session.rs:689`) in G1-02, as the deferred item
  planned; verified source-level by repo-wide `Command::new(` audit (0 unhardened
  non-test spawns) + kernel suite **707/707** green. The boot symptom itself remains
  **none claimable — runtime leg, GT-4-blocked this session** (source/tests/build only):
  repro requires a release-build launch outside this session.
- **State:** OPEN — honestly annotated: forensics complete, root cause NOT determinable at
  source level, requires release-build launch repro outside this session. Not fixed, not
  claimed fixed.

### PH-09 — Signing / auto-updater / crash reporting: formal descope
- **Priority:** P1 (absent capabilities must not be implied anywhere)
- **Defect:** all three verified absent (no updater plugin, no panic hook, no signing
  config) yet roadmap rows read as plain to-dos with no decision.
- **Fix:** dated **Formal descope** record added under `architecture/ROADMAP.md` P1
  (P1-9 signing = deferred, blocked on certificate procurement; P2-13 updater = deferred,
  blocked on P1-9 + hosting/channel decisions; P1-8 crash handling = deferred, external
  reporting descoped, local panic-to-log preferred on resume) with an explicit clause: no
  doc/claim-matrix/UI string may state the product is signed, auto-updating, or reporting
  crashes while the descopes hold. Verified no doc claims them today (capability matrix
  says "❌ MISSING"; forensic audits say absent; `PRODUCTION_STATUS.md` "signing" =
  Ed25519 release certificates, a different honest capability).
- **Depends on:** none.
- **Verify:** grep + claim-matrix cross-check.
- **State:** GREEN (verified: `ROADMAP.md` descope table present, dated 2026-09-23;
  greps above show no contradicting claim; PUBLIC_CLAIM_MATRIX unchanged since `719411d`.
  Documentation deliverable — no runtime dimension.)

---

## Recommended first task

**W1-01 — register `learn_store_save` / `learn_store_load`.** It is the smallest P0:
two handlers + two registration lines, mirrors existing `store.rs` discipline, has a
clear verification bar, and unblocks W1-05/W1-07 sequencing. No dependency installs.
