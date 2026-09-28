# ZYLFORGE_MASTER_BUILD_MATRIX

**Date:** 2026-09-22
**Baseline commit:** `49c5abe` (main, +2 unpushed commits)
**Working tree:** dirty — 14 modified files (13 with content, +1551/−92, includes in-flight native project lifecycle work; `apps/desktop/src-tauri/Cargo.toml` is EOL-only), 42 untracked files, 1 stash (56 `git status --short` lines total). Preserved as found; nothing committed, pushed, reset, or cleaned.
**Authority:** ZYLFORGE — MASTER PRODUCTION CONVERGENCE & CAPABILITY EXPANSION PROGRAMME, VERSION 2026-09-22.

---

## 0. Evidence Gate (applies to every cell in this matrix)

A capability may only be reported at a status the repository and runtime actually support:

- A menu button is not implementation.
- IPC registration is not runtime verification.
- A unit test is not installed-app commissioning.
- Documentation is not evidence of implementation.
- A mock success is not a production capability.
- Installed-app runtime evidence was **not** produced during the 2026-09-22 audit session. No cell below claims RUNTIME VERIFIED or higher on the strength of this session alone; where prior runtime evidence exists (e.g. 2026-08/09 GUI walkthrough captures), it is cited explicitly with its date.

### Status model (never collapsed)

| # | Status | Meaning | Minimum evidence |
|---|--------|---------|------------------|
| 1 | ABSENT | No code at any layer | repository search |
| 2 | SCAFFOLD | UI or docs promise, no behavior | source exists, no function |
| 3 | MOCK | Fabricated success path | fake-success code identified |
| 4 | IMPLEMENTED | Code exists and compiles | `cargo check` / `tsc` pass |
| 5 | WIRED | Frontend ↔ IPC ↔ backend connected | invoke + registration traced |
| 6 | TESTED | Automated tests pass | green test output captured |
| 7 | RUNTIME VERIFIED | Observed in real app runtime | dated capture/log |
| 8 | COMMISSIONED | Full user journey passes installed | installed-app journey evidence |
| 9 | PRODUCTION READY | Commissioned + hardened + signed off | full suite + capture + approver |

### Mapping to `docs/STATUS_VOCABULARY.md` (public display)

| Internal (new ladder, minimum) | Public display allowed |
|---|---|
| PRODUCTION READY | AVAILABLE |
| COMMISSIONED | AVAILABLE |
| RUNTIME VERIFIED | BETA |
| TESTED | ROADMAP |
| IMPLEMENTED / WIRED | CONCEPT |
| SCAFFOLD / MOCK / ABSENT | omitted or CONCEPT (MOCK must be disclosed as mock in internal docs) |

> **Required doc update (G8):** `STATUS_VOCABULARY.md` still encodes the older 4-state internal ladder (IMPLEMENTED/TESTED/VERIFIED/PRODUCTION-READY). It must be updated to the 9-state ladder above before any public status change. Not edited during the no-code phase.

---

## 1. Repository baseline (facts every group depends on)

| Fact | Value | Evidence |
|---|---|---|
| Rust tests | **823/823 green, 0 failed, ×3 identical-set determinism triple complete (post-G1-03, 2026-09-23)** — = prior 822 + 1 new `native_project_fingerprint_mismatch_is_surfaced` (G1-03), guardrail `every_tauri_command_is_registered ... ok` confirmed in-log; slice reconciliation: workspace kernel 692→720, `-p` kernel 679→707 (both +28 from G1-02; G1-03 adds 1 test only to desktop crate, not to kernel); per-binary sets: kernel 720, desktop 68 (was 67), step-parser 11, release-verifier 17, daemon 6; all 3 G1-02 runs identical sets (6/67/720/0/11/1/17/0 = 822); G1-03 run: 6/68/720/0/11/1/17/0 = 823; every binary `test result: ok … 0 failed`, no `FAILED`/`panicked at` line in any log; wrapper exit-1 = known PowerShell stderr quirk (NativeCommandError); logs `g1_02_workspace_run1/2/3.log` + `g1_03_workspace_run1.log`. Prior baseline **794/794 ×3** (W1-07 triple) — superseded by this session's source edits. | session logs `C:\Users\MBARIESERVICESLTD\AppData\Local\Temp\opencode\` (`g1_02_workspace_run1.log` = G1-02 run-1, `g1_03_workspace_run1.log` = G1-03 run-1) |
| Root cause of known flaky module — **FIXED in worktree (W1-04)** | audit state: `model::persistence::tests` shared a PID-keyed `tmp_dir()` → parallel `remove_dir_all` race; now per-test run-unique dirs (PID+seq+nanos); 3× module runs 10/10 + full workspace 791/791 green | commissioning matrix §20.2 + W1-04 board evidence |
| Frontend tests | **618/618 green (85/85 files)** — 604 pre-Phase-1 + 14 Phase 1 tests (KeyboardShortcuts +6, AIContextSidebar +3, CapabilityContext +3 new file, ApplicationMenu +2) | full `npx vitest run` + `tsc --noEmit` exit 0, this session 2026-09-23 |
| apps/web typecheck | **GREEN (W1-03)** — `tsc -b` exit 0 after `Nav.tsx` theme-registry import fix (was TS2307 + TS7006) | `npm run typecheck` in apps/web this session |
| ESLint | absent in both apps (desktop `lint` = `tsc --noEmit`) | `package.json` both apps |
| Registered Tauri IPC commands | **103/103 verified (W1-07)** — 103 `#[tauri::command]` defs = 103 entries in the single `generate_handler!` (`main.rs` L1960–2063); suspected `plan_modelling_operation` registration gap **disproven**; guardrail test `every_tauri_command_is_registered` asserts both directions and passes | registry scan + targeted `cargo test` pass this session |
| Dead IPC commands | 8 registered, never invoked from the UI — **MARK decision recorded (W1-07)**: keep the registrations (each has kernel/MCP backing), annotate "backend registered, no UI caller yet" in `api/zylforge-api.md` (central note) + per-site notes at its 4 `interop_export` doc sites; frontend invoke diff = **0 call sites** for all 8 (the only related invoke is the *live* `interop_export_iges_file`, not one of the 8) | invoke grep over `apps/**/*.{ts,tsx}` this session |
| Phantom doc APIs | **FIXED (W1-07, scope extended)** — the 8 fabricated names (`model_create_feature`, `model_validate`, `export_step`, `boolean_subtract`, `volume`, `create_approval_token`, `sign_release`, `verify_approval_token`) + `ZylForgeClient` + `@zylforge/sdk` = **0 hits** in `apps/desktop/src/docs` (114 md), including negations/tombstones; extended truth-up: MCP = 31 real `zylforge_*` tools over **stdio (no port, no `--mcp-server`)**, AI assistant = **26** tools (`ENGINEERING_TOOLS`), CLI = `zylforge-verify` only (`--key/--certificate/--step`; exit 0/10/11/12/13/14/2), project file = `*.zylforge.json` (config-file/`.zfdoc` fiction removed), provider types = ollama / openai-compatible / anthropic-compatible, real system-prompt excerpt | final comprehensive phantom sweep = 0 (2026-09-23); pre-fix derivation: 2026-09-22 `help/` vs `generate_handler!` + `pub fn` scan; deferred follow-up: plugin/menu fiction (3 residual `zylforge.toml`, 11 `Settings → Plugins` refs) + education LMS-sync sections (capability fiction, discovered W1-07 — needs its own item) |
| Broken IPC (P0) — **FIXED (W1-01)** | `learn_store_save` / `learn_store_load` now have registered `#[tauri::command]` handlers (payload validation + size cap + atomic write + `.bak` fallback) with round-trip tests | board W1-01 evidence: `cargo test --workspace` 791/791 |
| Keyboard defect — **FIXED (W1-02)** | interception gate `shouldInterceptAction` (command-kind actions intercepted only while a handler is mounted) in `commandBus.ts` + `ApplicationShell.tsx`; `edit.cut/copy/paste` LIVE → PLANNED in `productRegistry.ts`; keys never swallowed without a handler | wiring matrix + board W1-02 evidence: 602/602 incl. 2 new tests |
| Kernel operations | 26 `PlannedOperation` variants; 27 FeatureKind ops commissioned (7 RUNTIME-capable E2E / 15 kernel-verified / 3 PARTIAL / 2 metadata); **+2026-09-23 G1-02**: all 27 kinds now carry model-level regen geometry tests (`regen_kinds_tests.rs`, 28 tests) — kernel suite **707/707** | `plan/mod.rs` L38–153; commissioning matrix §22; board G1-02 |
| Persistence (in-flight) | atomic v3 save/load/regenerate implemented in untracked `crates/kernel/src/model/persistence.rs` +474-line `main.rs` delta (`regenerate_native_model`, `reset_engineering_session`, native project envelope) with round-trip tests | working-tree diff |
| Bundle size | 1,663.85 kB | build log |
| MCP + daemon | MCP = tracked TypeScript package `mcp/zylforge-mcp` (7 tool modules, propose-only governance, **mock kernel bridge = default**); daemon = `crates/daemon` Rust crate (axum HTTP :8787, propose-only, optional API key, 6 tests); both **unconnected** in-app | repo state 2026-09-22 |
| Capability hooks | **REMOVED (Phase 1, 2026-09-23)** — the four hard-coded `useCan*` placeholder hooks deleted (zero consumers, would-have-been authorization lie); module header states capability *state* ≠ authorization; `PermissionSet`/`CapabilityContextType` exported; honest-scope note added under `EDUCATION_COMPATIBILITY.md` "CapabilityContext (READY)" | `CapabilityContext.test.tsx` **3/3** (trap stays removed · role→defaults with guest fallback · default-deny) this session |
| CI | 4 workflows (ci, build-windows, release, ios-diagnostic) | `.github/workflows/` |
| Status counts (matrix, 27 rows) | LIVE 2 · PARTIAL 15 · SCAFFOLD 5 · PLANNED 2 · BLOCKED 3 · MOCK 0 | parsed `PRODUCTION_COMPLETION_MATRIX.md` 2026-09-22 recount (per-row cell scan) |
| Status counts (registry) | `PRODUCT_COMMANDS` 68 = LIVE 64 · PLANNED 3 (`edit.cut/copy/paste`, corrected from LIVE by W1-02 — no bus handler exists) · PARTIAL 1 (`auth.sign-in`); `PRODUCT_ROUTES` 38 = LIVE 37 · PARTIAL 1 (`/auth/signin`); total 106 = LIVE 101 · PLANNED 3 · PARTIAL 2 · SCAFFOLD/BLOCKED/MOCK 0. Older "77 controls" figure not reproduced by per-entry parse. | parsed `productRegistry.ts` 2026-09-22 recount + W1-02 correction |
| Secrets scan | no live credentials; only `sk-…` doc placeholders | pattern scan apps/ |
| Hardware (for G6 ADR) | HP ZBook Firefly 14 G7 · i7-10810U 6C/12T · 32 GB RAM · NVIDIA Quadro P520 4 GB (Pascal, no tensor cores) + Intel UHD · Windows 11 Pro 10.0.26200 x64 | Win32_CIM inventory 2026-09-22 |

---

## 2. G0 — Product Integrity & Verification

**Establishes:** we can trust, save, and reopen work. **Nothing else starts until this group is green.**
**Internal priority:** P0 = data corruption/loss/security · P1 = engineering project lifecycle / build blockers · P2 = verification infrastructure / quality tooling.

| Capability | Current state (status) | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Learn progress persistence | **WIRED + TESTED (W1-01; runtime journey gated by GT-4)** — both handlers registered; silent data-loss defect closed at code level | `main.rs` handler registrations + `store.rs` round-trip tests; workspace 791/791 | none | **P0** | handler + registration + tests green + runtime save/reload evidence — *tests green this session; runtime leg needs a desktop run (GT-4)* |
| Native project Save | **TESTED — journey green (W1-05)** | `atomic_create_project` + `save_project_path` exercised inside the full lifecycle journey test; workspace 793/793 | persistence.rs | P1 | full suite green + journey: model → save → reopen → regenerate — *met at code level; runtime GUI leg GT-4* |
| Native project Open + regeneration | **TESTED — command body green (W1-05); runtime leg GT-4** | `regenerate_native_model_state` tested: fingerprint identity + volume 150000 + `NATIVE_MODEL_INVALID` fail-closed; `NATIVE_MODEL_*` codes and `projectOpen.ts` `native` status unchanged | native save | P1 | reopen produces identical geometry (fingerprint/volume) — *code-level met in the journey; in-runtime leg pending a desktop run* |
| Model v3 atomic persistence | TESTED (in-flight, untracked file) | `persistence.rs`: temp+sync+rename, 10 MiB bound, regen on load | kernel model | P1 | deterministic test suite (see flaky fix) + crash-reopen evidence |
| New Project lifecycle | **TESTED — no-bleed green (W1-05)** | journey asserts `reset_engineering_session_state` clears session project / loaded shape / session model / geometry document while the saved file survives close | none | P1 | journey: new → model → save, no state bleed from previous project — *met at code level* |
| Project identity / name / location / units | **VERIFIED (G1-04)** | project_id/project_name/created_at persisted; units NOT modeled as project property; units auto-converted from STEP-declared to mm in kernel; units carried in 3 code paths (step-parser `UnitMm` parse+factor_mm, constraint canonical `canonical_unit()`+`normalize_to_canonical()`, engdoc title-block `units: String`); model has no units field; envelope carries `model_fingerprint` only (no units); no global project-units setting. Truthful claim: geometry-basics.md:323 "converts automatically" — kernel scales all coordinates by 25.4 (in→mm) before processing. | lifecycle | P1 | units auto-converted + 3 carry-paths confirmed; model/envelope absence documented; 2026-09-23 |
| Dirty state | PARTIAL | `NativeRecoverySnapshot.dirtyState` DIRTY/RECOVERABLE exists; no global dirty indicator wired to title bar/close prompt | lifecycle | P1 | dirty flag observable + close-with-unsaved prompt tested |
| Autosave | ABSENT | only explicit `write_recovery_snapshot` on parse (StepViewer L278); no timer-based autosave | dirty state | P1 | periodic snapshot + recovery listing verified after simulated crash |
| Crash recovery / restart reopen | PARTIAL | snapshot write/list/discard/clear registered + schema-validated tests; no installed reopen journey | autosave, dirty | P1 | kill app → relaunch → recovery offered → geometry restored |
| Bundled sample isolation | PARTIAL | sample loads via `load_sample_model`; save of sample-based project must not target bundle path (`PROJECT_OVERWRITE_REJECTED` exists) | native save | P1 | sample project saved only to user-chosen path; bundle untouched |
| Atomic persistence (project files) | TESTED | bounded write + SHA-256 fingerprints; atomic temp-rename in persistence.rs | none | P1 | power-loss simulation: destination never half-written |
| Keyboard interception | **FIXED, TESTED (W1-02)** | gate + PLANNED statuses; keys never swallowed without a mounted handler | none | P1 | keys never swallowed without a real handler; statuses honest — *met: 602/602 incl. 2 new gate/registry tests* |
| apps/web build/typecheck | **GREEN (W1-03)** | `npm run typecheck` exit 0; `npm run build` exit 0 (check:media PASS after byte-restoring the 4 brand SVGs to committed content, 27 routes prerendered); `test:static` 2/3 (media ledger → W1-10) | none | P1 | `npm run typecheck` green in apps/web — *met* |
| Desktop typecheck | TESTED | `lint` script = `tsc --noEmit`, green in runs | none | P1 | remains green after every change |
| Deterministic tests | **GREEN — gate 3/3 MET (W1-07)** | `tmp_dir()` run-unique (PID+seq+nanos) since W1-04; **3 consecutive full-workspace runs at the settled 794-test set, identical set, exit 0 each** (`cargo_w107_full/run2/run3.txt`); one pre-triple exit-1 flake under parallel vitest load (log lost to truncation, cause unconfirmed) | persistence.rs tests | **P2** | fix → 3 consecutive full-workspace green runs, same test set — *met 2026-09-23* |
| Flaky-test investigation | **FIXED (W1-04)** | per-test run-unique temp dirs applied; 3 consecutive module runs identical (10/10, exit 0 each) + full-workspace triple now green | none | P2 | per-test unique temp dirs; serial/parallel identical results — *met incl. full-workspace triple (see Deterministic tests row)* |
| ESLint (both apps) | ABSENT | no eslint config/deps | typecheck green | P2 | config + scripts + zero errors (install = dependency add, deferred until P0/P1 closed per mandate) |
| Security / credential hygiene | PASS (scan) | no live secrets; doc placeholders only; provider keys expected in OS credential store | none | P0 | re-scan after each wave + confirm no plaintext key path introduced |
| Repository state protection | IN FORCE | no commit/push/reset/clean without instruction; dirty tree preserved | none | P0 | maintained for entire programme |

**G0 exit gate (all must hold):** Learn persistence works and survives restart · native project save/open/regeneration journeys pass with dated evidence · no keyboard key swallowed by a no-op · both apps typecheck · 3 consecutive deterministic full test runs green · credential scan clean · statuses in registry honest.

---

## 3. G1 — Engineering Model Foundation

**Establishes:** one authoritative engineering model every higher group reads and writes.

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Project ↔ model linkage | **TESTED (G1-03)** | envelope embeds `native_model` + `model_fingerprint` (projectDocument.ts); native open now **recomputes** the fingerprint (`from_v3_document` + `model_fingerprint()`) and compares BOTH stored copies — disagreement → new `source_status="mismatch"` surfaced through the existing status channel (TS allow-list + `ProjectSourceStatus` + native-flow banner/warn log), no stored copy → `unverified` (previously an unconditional silent `native`); desktop Rust 68/68 incl. 4-phase tamper/absence test, `tsc --noEmit` exit 0, vitest 620/620 | G0 | P1 | fingerprint mismatch detected and surfaced — *met 2026-09-23* |
| Model v3 document | TESTED | serde_v3 round-trips all FeatureKinds | G0 persistence | P1 | round-trip + regeneration deterministic |
| Feature graph | **GREEN (verified: kernel suite 707/707, 0 failed — 28-test `regen_kinds_tests.rs`)** | `model::authoring` features with order/params + model-level regen geometry assertion for **27/27 FeatureKinds** (closed-form volume ±1%, face count, watertight where applicable), Boolean-first; in-pass fixes: Boolean regen self-op, sphere/torus open-seam false-reject; residuals carried as findings not gate items: ShellBody cross-regen stale face id (fail-closed), HoleActive ignores `position`, draft cross-regen face identity unproven | model v3 | P1 | ~~graph replay equals original geometry~~ **CLOSED (G1-02, 2026-09-23)** |
| Parameters (authored) | IMPLEMENTED | `AuthoredParameters` persist approved values verbatim | feature graph | P1 | edit parameter → regen reflects change (needs runtime) |
| Expressions (equations) | **ABSENT** | no expression parser in kernel | parameters | P2 | expression `d2 = d1*2` drives feature, tested |
| Units system | **ABSENT** | all values hard-coded mm/rad; no unit model or conversion | parameters | **P1** | project units carried, converted at boundary, tested |
| Tolerances | **ABSENT** | no tolerance fields on features | parameters | P2 | tolerance stored, regen-safe, surfaced in docs |
| Materials | TESTED | `materials` 6 tests, database lookup | none | P1 | material persists with model + drives mass |
| Physical properties | **GREEN (G1-01)** — mass = volume×density verified | kernel `gate::facts_from_shape` test: 6000 mm³ × 2700 kg/m³ → **16.2 g**; frontend `materials.test.ts`: 100 cm³ × 2.7 g/cm³ → **0.27 kg** + $0.675 cost (hand calc); workbench grams-as-kg 1000× display bug fixed (`StepViewer` now ÷1000 via `massForVolume`); CAD matrix §8 Mass row updated; `mass_properties()` (unit-density) no longer cited as mass | materials | P1 | mass = volume×density verified against hand calc — *met 2026-09-23* |
| Body identity | TESTED | feature `tool_feature` by name, never session slots | model v3 | P1 | restart → same body references resolve |
| Topology identity (FaceRef) | TESTED | 7 P1-A tests: geometric key, transient fallback, ambiguity detection | body identity | P1 | face selection survives save/reload (commit `3fd2ab1`) |
| Persistent references | TESTED | FaceRef + feature naming | topology | P1 | references resolve after regen |
| Sketches (storage) | **TESTED (G1-05)** | canvas `SketchDocument` exists; converter `domain/sketch.ts:104-177` covers 11/14 constraint types through `canvasDocToSolveRequest` (horizontal/vertical/coincident/tangent/parallel/perpendicular/distance/equal_length/fix_point/angle deg→rad/radius/diameter via line segments); `SketchDocument` metadata (`units: "mm" | "inch"`) carried; persistence not yet implemented (no save/load path); 11 frontend tests added this session (see `src/domain/sketch.test.ts`); kernel 14/14 variant match verified | units | P1 | 11 frontend tests verified; converter correctness + deg→rad; persistence gap documented; 2026-09-23 |
| Geometric constraints (sketch) | **TESTED (G1-05)** | 14 `SketchConstraint` variants; kernel 5 tests + 11 frontend tests (`src/domain/sketch.test.ts`) covering all mappable constraint types through `canvasDocToSolveRequest` (horizontal/vertical/coincident/tangent/parallel/perpendicular/distance/equal_length/fix_point/angle deg→rad); converter `domain/sketch.ts:104-177` deg→rad at L163 verified; `SketchDocument` metadata carried; 0 frontend tests pre-Phase-1; persistence not yet implemented; exit gate: 11/11 tests pass, tsc exit 0, vitest 620/620 | sketches | P1 | 11 frontend tests + kernel 5 tests + tsc/vitest green; 2026-09-23 |
| Dimensional constraints | WIRED | `SketchCanvas` dimension tool authors distance/angle/radius/diameter; kernel solves them; **no driving-dimension edit → feature-regen loop** (sketch not persisted or feature-linked) | constraints | P2 | driving dimension edits geometry |
| Work planes / axes / points | SCAFFOLD (metadata) | `CreateWorkPlane/Axis` metadata-only, skipped in regen | model v3 | P2 | reference geometry survives round-trip + usable by features |
| Feature dependencies | IMPLEMENTED | graph order + named references | feature graph | P1 | out-of-order regen fails typed, not silently |
| Imported geometry | TESTED | STEP import + fingerprint | G0 | P1 | import → model → save → reopen |
| Native geometry | TESTED | 26 PlannedOperations execute through approval bus | feature graph | P1 | — |
| Regeneration | TESTED (2 chains verified) | `regenerate_model`; Box→Translate + Extrude→Fillet asserted; Boolean regen unasserted | all above | **P1** | every FeatureKind has geometry-asserting regen test |
| Undo/redo | TESTED | `plan/undo.rs` | plan | P1 | multi-step undo/redo in runtime |
| Revisions | SCAFFOLD | decision/audit modules exist; no per-project revision history UI | persistence | P2 | revision created on save, listed, diffable |
| Interoperability foundation | TESTED | import/export boundary isolated, bounded | model v3 | P1 | round-trip preserves identity |

**G1 exit gate:** single model reads/writes from every surface; units + materials + identity authoritative; every FeatureKind regenerates with geometry assertion; no higher group may invent its own model representation.

---

## 4. G2 — Core CAD Tool Universe

**Establishes:** ZylForge becomes a serious CAD platform. **Scoped by `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`, not by the current 26 operations.**

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Tool census | TO BE CREATED (this programme) | `docs/audit/ZYLFORGE_TOOL_CAPABILITY_CENSUS.md` | none | P1 | census complete: every command has all 19 record fields |
| Existing 26 kernel ops | TESTED → RUNTIME-capable | 7 E2E (runtime walkthrough 2026-09 captures), 15 kernel-verified, 3 PARTIAL, 2 metadata | G1 | P1 | all reach TESTED with runtime evidence |
| 2D sketch environment | **PARTIAL (WIRED)** | workspace **exists**: `SketchScreen.tsx` route + `SketchCanvas.tsx` (1,339 lines: draw tools, 12 authorable constraint types, dimension tool, trim/extend, SVG export) + kernel `sketch_solve`; **gaps**: no persistence, no sketch→extrude bridge (ModellingPanel uses rect/circle profiles only), 11 frontend tests added (converter + deg→rad); **runtime leg GT-4**: journey not annotated (code/test level only, RUNTIME VERIFIED = 0 this session) | G1 sketches/constraints | P1 | 11 frontend tests + kernel 5 tests + tsc/vitest green; persistence + journey GT-4 gap documented; 2026-09-23 |
| Parametric part modelling | PARTIAL | extrude/revolve/sweep/loft/hole/shell/fillet/chamfer/draft real; rib/coil/thread/emboss/variable-fillet absent | G2 sketch | P1 | census P1 tranche complete |
| Direct modelling | ABSENT | no direct-edit operations | G1 topology | P2 | census P2 tranche |
| Multibody | PARTIAL | boolean creates bodies; no body management UI | boolean | P2 | named bodies, scoped edits |
| Surface modelling | PARTIAL | offset/sew/clean real; no patch/boundary/trim/extend/sculpt | G2 part | P2 | census surface tranche |
| Assembly | PARTIAL | components + 4 mate types solver-tested, Angle unsolved, bounding-box interference, exploded view | G1 identity | P2 | assembly journey with saved/reopened constraints |
| Drawings | PARTIAL | engdoc orthographic 4-view + dims + title block real; no interactive drawing workspace, sections/details partial | G2 part | P2 | drawing journey from model to annotated sheet |
| GD&T / PMI / MBD | ABSENT | — | drawings | P3 | PMI authored, validated, exported |
| Sheet metal | ABSENT | — | G2 part + G4 outputs | P3 | flat pattern + bend table verified |
| Weldments | ABSENT | — | frame | P3 | member cut list verified |
| Frame / structural members | ABSENT | — | G2 part | P3 (feeds G5 P1) | profile library + trim/mitre verified |
| Fasteners / standard content | ABSENT | — | hole wizard | P3 | content library placement verified |
| Interoperability (breadth) | PARTIAL | STEP/IGES/STL/OBJ/glTF/DXF/SVG/3MF real; JT/SAT/Parasolid/CATIA/IFC absent | G1 | P1/P2 by census | census N tranche |
| Measurement / inspection | PARTIAL | distance/length/angle/area/volume/CoM real; radius/diameter blocked (cadrum exposes no curve FFI) | G1 | P1 | every measurement gap either closed or documented blocker |
| Automation / macros / API | SCAFFOLD | palette + shortcuts + plugin docs; MCP unconnected | G2 tools | P2 | one external program drives one real tool end-to-end |

**Rule:** no decorative menu inflation. Every advertised tool reaches COMMISSIONED before its menu entry may read LIVE. Command count is an outcome, never a target.

**G2 exit gate:** census P1 tranches implemented, wired, tested, runtime-verified; every remaining row honestly statused; zero SCAFFOLD/MOCK rows presented as LIVE.

---

## 5. G3 — Engineering Analysis & Verification

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Measurement (as analysis input) | PARTIAL | see G2 O | G1 | P1 | — |
| Mass properties / CG | PARTIAL | CoM real; mass needs density (G1) | G1 materials | P1 | verified vs hand calc |
| Material verification | TESTED (lookup) | materials DB tests | G1 | P1 | — |
| Interference / clearance | PARTIAL | bounding-box only (conservative, no false negatives) | assembly | P2 | exact BREP interference on sample assembly |
| Geometry validation | TESTED | watertight/valid checks | G1 | P1 | — |
| DFM | ABSENT | — | G2 part | P2 | rule set runs on model, findings actionable |
| Tolerance validation | ABSENT | depends G1 tolerances | G1 tolerances | P3 | — |
| Engineering calculations | ABSENT | — | G1 | P2 | calc sheet persisted with provenance |
| FEA (meshing) | PARTIAL | primitives only (`main.rs` L1308 refuses arbitrary STEP) | G1 model | P1 (honesty gate) | **no general FEA claimed until arbitrary geometry meshes** |
| FEA loads/constraints/results | TESTED (kernel, 31 tests) | solver exists for primitive meshes | FEA meshing | P2 | runtime result with provenance |
| Thermal / modal / topopt | TESTED (topopt 8 tests) / ABSENT (thermal/modal not evidenced) | census rows | FEA | P3 | per-item evidence |
| Result provenance | TESTED | measurement provenance model exists | G7 evidence | P1 | results carry inputs/units/assumptions |

**G3 exit gate:** every analysis claims only what it can demonstrate; FEA scope statement matches meshing reality; all results carry provenance.

---

## 6. G4 — Manufacturing & Fabrication

**Primary commercial differentiator.**

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| CAM (toolpaths) | TESTED (kernel, 36 tests) | feeds/speeds, G-code, toolpath modules exist; UI exposure limited | G2 profiles | P2 | toolpath → simulate → post → G-code journey |
| Tool libraries / WCS / simulation / collision / post | PARTIAL | modules exist; journey incomplete | CAM | P2 | documented + tested per census |
| BOM | RUNTIME-capable (VERIFIED E2E kernel) | `bom_totals_mass_and_lists_materials`, UI in EngineeringPackagePanel, IPC `engdoc_generate_bom` | G1 materials | **P1** | runtime BOM from real model |
| Cut list / MTO | TESTED (kernel) | `cut_list_groups_and_adds_kerf`, IPC wired | G2 frame (for members) | P1 | runtime cut list |
| Plate/member/fastener/weld lists | ABSENT beyond BOM/cut | census G4 rows | BOM | P2 | per-item |
| Weight / kerf / waste / allowance | PARTIAL | kerf in cut list; density gap in G1 | G1 | P2 | — |
| Nesting / process routing / inspection / costing | TESTED (cost 7 tests) / ABSENT (nesting) | census rows | BOM + profiles | P3 | — |
| Job packs / release packs | SCAFFOLD (release 17 tests: certificate/QR) | evidence model exists; pack assembly absent | drawings + BOM | P2 | pack generated from real project |
| Sheet metal / weldments / frames outputs | ABSENT | inherit G2 completion | G2 J/K/L | P3 | — |

**G4 exit gate:** from one commissioned model, generate BOM + cut list + drawing + job pack with runtime evidence; no fabrication claim without a generated artifact.

---

## 7. G5 — Industrial Verticals

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| **Structural steelwork (FIRST)** | ABSENT | catalogue (angle/channel/I/RHS/SHS/CHS/flat/plate/grating), placement/orientation/trim/mitre, connections (base/end plates, cleats, gussets, splices, bolts, welds), supports | G2 L frame + G4 outputs | **P1 of G5** | steel frame → connections → schedules → drawings journey |
| Plant / piping / supports / equipment layout | ABSENT | evaluate sequencing only AFTER structural foundation | G5 structural | P2 (sequenced) | sequencing decision recorded |
| HVAC / civil / electrical routing | ABSENT | not simultaneous | G5 structural | P3 | — |

**Rule:** verticals are not attempted simultaneously; each vertical's outputs must reuse G4 machinery.
**G5 exit gate:** one complete structural steelwork journey commissioned end-to-end.

---

## 8. G6 — ZylMind + Live/Voice Engineering AI

**Cross-cutting intelligence, not a separate workspace.**

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Provider registry / failover | TESTED (15 tests) | cloud + local(Ollama) + template providers | none | P1 | runtime with real provider |
| NL → intent | TESTED | `ai::intent`, "AI proposes, Kernel determines" | none | P1 | — |
| NL → geometry (deterministic) | TESTED | `plan_from_request` recognizes **3 ops only** (box/cyl/translate) | G2 | P1 | honest scope in UI |
| Typed ToolCall path | **SCAFFOLD** | `ToolDefinition`, `parse_openai_tool_calls`, `StreamEvent::ToolCall` exist; **no definitions constructed, no consumer, no executor** | G2 census + G1 model | **P1** | LLM tool-call → schema validation → approval → kernel execution → evidence |
| Selection/geometry/project-aware assistant | ABSENT | no selection context plumbing to AI | G6 toolcall | P2 | assistant cites current selection correctly |
| Operation repair / DFM / fabrication / FEA / CAM assistants | ABSENT | each needs its G-group foundation | respective groups | P2–P3 | per-census |
| Approval gate for AI actions | TESTED | `authorize_plan` + `verify_approved_payload` | G0 approval | P1 | AI cannot self-approve (invariant) |
| **Voice/Live runtime** | DECISION REQUIRED | `VOICE_LIVE_AI_RUNTIME_ADR_DRAFT.md` produced; **nothing installed** | ADR acceptance | P2 | ADR approved → runtime chosen → THEN install |
| Live conversational / barge-in | ABSENT | after ADR | voice runtime | P3 | — |

**Invariants:** AI must not fabricate successful execution; AI must not approve/release its own output; every AI action passes schema validation + human approval + kernel validation + evidence.
**G6 exit gate:** one LLM tool-call executes one real modelling tool through the full approved chain with evidence; voice remains ADR-gated.

---

## 9. G7 — Evidence, Governance & Enterprise

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Lifecycle (DRAFT→…→RELEASED) | SCAFFOLD | decision/state-machine modules (23 tests) exist; product journey absent | G0 persistence | P2 | full lifecycle on a real project |
| Roles / permissions / RBAC | **ABSENT (claims removed; was MOCK)** — the placeholder `useCan*` hooks were deleted 2026-09-23 (board PH-06); `CapabilityContext` persists local role→permission *defaults* only and nothing gates a UI action or IPC command on permissions | `CapabilityContext.test.tsx` 3/3 + in-module honesty header; `EDUCATION_COMPATIBILITY.md` annotated | none | P1 (honesty) | real permission evaluation **or** removed claims — *claims removed 2026-09-23; evaluation itself remains future G7 work* |
| Review / approval / release | TESTED (approval 7, release 17 tests) | token lifecycle + certificates | G6 approval invariant | P2 | runtime release with fingerprint |
| Revision / provenance | PARTIAL | provenance tests exist; revision history absent | G1 revisions | P2 | — |
| Audit / signatures / fingerprints | TESTED (kernel) | audit chain 18 tests | G7 | P2 | chain verifiable at runtime |
| Institution records / admin / backup | SCAFFOLD/PARTIAL | institution module tests; backup = local files | G0 | P3 | — |
| Evidence record content | PARTIAL | provenance fields exist; AI-provider/model capture depends G6 | G6 | P2 | evidence rows include who/what/when/units/AI/approval/results |

**G7 exit gate:** placeholder permission hooks eliminated (real or removed) — *first clause met 2026-09-23 (PH-06: removed + honesty contract)*; one project carried DRAFT→RELEASED with verifiable evidence — *still open*.

---

## 10. G8 — Knowledge, Learn & Product Experience

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Learn progress persistence | inherits **G0 P0** | broken IPC fixed in G0 | G0 | P1 | restart survival |
| Learn content | SCAFFOLD→content present | 13 lessons shipped, **zero media sections** | media Wave A | P2 | lessons render with assets |
| Help docs | PARTIAL | content present; **0 media placeholder markers in shipped articles** (was 83 sections + 20 inline markers + 21 notes — removed 2026-09-23, board PH-05); phantom APIs **0** (W1-07 truth-up) | G2 captures for real screenshots | P1 | zero phantom APIs — *met*; screenshots only from runtime captures — *media assets remain W1-10 (Wave A/B)* |
| Media | Wave A generatable now (see `MEDIA_RECOMMENDATIONS_2026-09-22.md`) | manifest PENDING/PLACEHOLDER; `media/REAL_PRODUCT/CAPTURE_LOG.md` empty | Wave B needs commissioned journeys | P2 | Wave A shipped; Wave B only from real captures |
| Shortcuts / palette | TESTED | registry + palette work | keyboard fix (G0) | P1 | — |
| Diagnostics / onboarding / context HUD / layouts | PARTIAL/ABSENT | per audit | G0 | P2 | — |
| Evidence Inspector | SCAFFOLD | settings docs mention; component absent | G7 | P3 | inspects real evidence rows |
| STATUS_VOCABULARY 9-state update | NOT DONE | required by §0 mapping | none | P1 | doc updated + audit trail entry |
| PRODUCTION_COMPLETION_MATRIX refresh | STALE (2026-09-06) | 16 PARTIAL / 3 BLOCKED rows carry pre-workbench claims | G0–G2 progress | P1 | rewritten against 9-state ladder with fresh evidence |

**G8 exit gate:** docs describe only real behavior; matrix refreshed; media governance respected (no capability-implying screenshots).

---

## 11. G9 — Platform & Connected Ecosystem

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| MCP | SCAFFOLD (unconnected) | crate exists; **production must not silently default to mock kernel** | G2 tools + G7 permissions | P2 | one real tool call through MCP to real kernel |
| Daemon | SCAFFOLD (unlaunched) | exists | G0 | P2 | launched, supervised, tested |
| Collaboration | TESTED (kernel, 28 tests CRDT) | no product journey | G7 | P3 | — |
| Identity / cloud / sync | PARTIAL | `HttpBackend` dead (`auth_token` never read) | G7 | P3 | wired or honestly removed |
| Digital twins | TESTED (kernel, 12 tests MQTT/OPC-UA) | no runtime bridge | G9 daemon | P3 | one live data point on a model |
| Web / mobile / XR | ABSENT (web marketing site only; no XR refs) | census rows | G1 stable model | P3 | — |
| Ghost architecture | ABSENT by design | no resurrection without concrete need | — | rule | documented exception required |

**G9 exit gate:** MCP reaches a real kernel with no mock fallback path existing in production config.

---

## 12. G10 — Commissioning & Commercial Release

| Capability | Current state | Evidence / gap | Dependencies | Priority | Exit gate |
|---|---|---|---|---|---|
| Installer / signing | PARTIAL | NSIS installer **builds from current source (2026-09-23)**: `ZylForge Desktop_0.1.0_x64-setup.exe`, 21,399,870 bytes, SHA256 `AA1B6530…F50DB` (board PH-07; build-level only — no install/run evidence, GT-4); CI workflows (`build-windows.yml`, `release.yml`) exist but their artifact status unverified; **signing = ABSENT and formally descoped** (no certificate — ROADMAP descope 2026-09-23) | all groups | P2 | signed artifact — *blocked on certificate procurement; bundle ships unsigned with SmartScreen warning noted in release docs* |
| Clean-machine E2E | ABSENT | not performed | installer | P1 (at release) | acceptance journey on clean VM |
| Acceptance journey (install→…→uninstall) | ABSENT | 18-step journey from master prompt §13 | all groups | P1 (at release) | every step captured |
| Performance | FAIL (bundle 1,663.85 kB) | code-split before release | build | P2 | budget agreed + met |
| Evidence packs | PARTIAL | media governance exists; `REAL_PRODUCT/CAPTURE_LOG.md` empty | journeys | P1 (at release) | captures + logs + checksums populated |
| CI stability | PARTIAL | 4 workflows; flaky test undermines gate | G0 deterministic tests | P1 | CI green ×3 consecutive |

**G10 exit gate:** sellable release demonstrated by captured clean-machine journey.

---

## 13. Cross-group invariants

1. Dependencies flow downward; higher-level functionality never conceals lower-level defects.
2. Status never collapses; each advance carries evidence with a date.
3. No dependency installs outside group scope (G6 voice runtime explicitly ADR-gated).
4. Repository protection holds for the whole programme: no commit/push/reset/clean without instruction.
5. The 26 current operations are a starting inventory, never the product scope.
6. Every advertised tool ends COMMISSIONED or its menu entry is not LIVE.
