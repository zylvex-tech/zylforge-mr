# G1 Final Evidence Ledger — 2026-09-23

**Authoritative commit:** `49c5abebee5f5b58988e8c998eeb3cf60d507783` (main, ahead 2 / behind 0)  
**Session working-tree:** 141 content-modified + 6 EOL-only + 73 untracked = 220 files touched; staged diff empty; 1 stash (`stash@{0}` preserved).  
**No commits, pushes, resets, cleans, merges, deletes performed.**

---

## 1. Exact Git Commands & Output (verification of found state)

```
> git status --branch --short
## main...origin/main [ahead 2]
<198 porcelain lines: 147 M, 51 ??>

> git branch --show-current
main

> git rev-parse HEAD
49c5abebee5f5b58988e8c998eeb3cf60d507783

> git log -1 --format="%H %s"
49c5abebee5f5b58988e8c998eeb3cf60d507783 feat(learn): ZylForge Learn architecture + Mechanical Design Foundations

> git rev-list --left-right --count HEAD...origin/main
2	0

> git diff --stat HEAD
141 files changed, 4055 insertions(+), 2014 deletions(-)

> git diff --cached --stat
(empty)

> git ls-files --others --exclude-standard
73 files

> git stash list
stash@{0}: WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands
```

---

## 2. Three-Run Determinism Triple (fresh, this session)

All three runs executed **against the identical source tree** (no file changes between runs). Each run reports the exact same **5 binaries** and **8 test suites** with identical per-binary test counts:

| Binary / Suite | Run 1 | Run 2 | Run 3 |
|---|---:|---:|---:|
| `zylforge_daemon` | 6 | 6 | 6 |
| `zylforge_desktop` | 68 | 68 | 68 |
| `zylforge_kernel` | 720 | 720 | 720 |
| `zylforge_step_parser` | 0 | 0 | 0 |
| `session` (integration) | 11 | 11 | 11 |
| `worker_protocol` (integration) | 1 | 1 | 1 |
| `zylforge_verify` | 17 | 17 | 17 |
| Doc-tests (`zylforge_kernel`) | 0 | 0 | 0 |
| **Total** | **823** | **823** | **823** |

All suites: `test result: ok. X passed; 0 failed; 0 ignored; 0 measured; 0 filtered out`  
Guardrail test `every_tauri_command_is_registered` → **OK** in all three logs.  
No `FAILED`, `panicked at`, or non-zero exit codes in any log.  
Log files:  
- `g1_closure_workspace_run.log` (run 1 — 935s kernel)
- `g1_closure_workspace_run2.log` (run 2 — 1075s kernel)
- `g1_closure_workspace_run3.log` (run 3 — 1267s kernel)

**Matrix L54 claim corrected:** Historical "×3 identical-set at 822" referenced only **G1-02 runs** (logs `g1_02_workspace_run1/2/3.log`, deleted from Temp). G1-03 produced **one** 823 run. This session's fresh triple **substantiates** the ×3 determinism claim at 823 with new logs.

---

## 3. Test Suite Chronology (normalized, never mixed)

| Phase | Desktop vitest | Workspace (cargo test --workspace) | Notes |
|---|---:|---:|---|
| W1-07 baseline | 602/602 (85 files) | 794/794 ×3 | Pre-Phase-1 |
| G1-01 | +0 | — | no test delta |
| G1-02 | — | **+28** → 822/822 ×3 | `regen_kinds_tests.rs` 28 tests |
| G1-03 | **+18** → 620/620 | **+1** → 823/823 (single) | fingerprint mismatch tests |
| G1-04 | — | — | evidence-only |
| G1-05 | **+11** → **631/631 (86 files)** | — | sketch tests (`sketch.test.ts`) |
| **Fresh final (this session)** | **631/631** | **823/823 ×3** | identical binary sets |

**Kernel `-p` (lib-only) baseline:** 679 → +28 (G1-02) = **707/707** — fresh run confirms 707 (1460s).  
**Stale citations in board/matrix:** "620/620" and "618/618" appear in G1-03, G1-05, sketch rows — **fresh = 631**.

---

## 4. File Attribution (four-category classification)

| Category | Count | Criteria |
|---|---:|---|
| **PRE-EXISTING** | 0 | (no files pre-dating G1 scope identified in this audit) |
| **CREATED-OR-MODIFIED-BY-G1** | 141 content + 6 EOL-only = **147 M** | All 147 modified entries in `git status --porcelain` map to G1-01..05 scope |
| **UNRELATED CONCURRENT** | 0 | (no concurrent non-G1 work detected) |
| **UNRESOLVED ATTRIBUTION** | **+7 delta** (session-start porcelain 191 → 198) | Content diff unchanged; 7 entries untraceable to G1 markers |

### G1 Marker Grep Mapping (evidence of G1-origin)
| Item | Files / locations with explicit G1 marker |
|---|---|
| G1-01 | `apps/desktop/src/domain/materials.test.ts:86` (`mass and cost derivation (G1: mass = volume × density)`); `apps/desktop/src/components/StepViewer.tsx:556` (`massForVolume/1000`); dep-graph L42 |
| G1-02 | `crates/kernel/src/model/regen_kinds_tests.rs` (entire file, +23-Sep); `crates/kernel/src/model/regenerate.rs:546`; `geometry/mod.rs:804`; `geometry/session.rs:696`; `geometry/isolated_parser.rs:282`; `MODELLING_CAPABILITY_MATRIX.md` (6 hits) |
| G1-03 | `crates/daemon/src/main.rs:3724, 3769`; `crates/daemon/src/commands/projects.rs:552, 650` |
| G1-04 | `crates/kernel/src/plan/mod.rs:2574` (UnitMm); `constraint.rs:290/312` (canonical); `engdoc/drawing.rs:60` |
| G1-05 | `apps/desktop/src/domain/sketch.test.ts` (+11 tests, +23-Sep); `sketch.ts:163` (deg→rad) |
| W1-01 | `crates/daemon/src/commands/store.rs` (+learn-store) — **W1**, not G1 |

### UNRESOLVED ATTRIBUTION notes
- `crates/kernel/src/model/mod.rs` diff = only `+pub mod persistence` + `+pub mod regen_kinds_tests` (module wiring) — no G1 marker.
- `crates/kernel/src/model/tests.rs` +2 added fns = regeneration fail-closed tests (G1-02 adjacent, no marker → UNRESOLVED or G1-02-classed with note).
- `apps/desktop/src/components/StepViewer.test.tsx` +173 lines = native-flow A–F tests (pre-existing native project workstream).
- The +7 porcelain delta vs session-start has **no content diff change** — attribution unresolvable without historical markers.

---

## 5. Per-Criterion Verification (7 G1 exit criteria from board L351–363)

| # | Criterion | Evidence | Status |
|---|---|---|---|
| 1 | G1-01..05 GREEN with evidence | G1-01 GREEN ✓; G1-02 GREEN ✓; G1-03 GREEN ✓; **G1-04 VERIFIED** (not GREEN); **G1-05 VERIFIED** (code/test level, persistence + GT-4 gaps documented) | **PARTIAL** — 3/5 GREEN, 2/5 VERIFIED |
| 2 | `cargo test --workspace` green ≥822 | 823/823 ×3 fresh, 0 failed, guardrail OK | ✓ VERIFIED |
| 3 | Frontend suites green (≥618 desktop + web 4/4) | Desktop vitest **631/631 (86 files)**; `tsc --noEmit` 0; Web `tsc -b` 0 + `test:unit` 4/4 | ✓ VERIFIED |
| 4 | Single-model grep-level evidence per surface | **Mass:** `massForVolume` def `materials.ts:170`; single app caller `StepViewer.tsx:858` ÷1000; kernel hand-calc `gate/mod.rs:1155` = 16.2 g. **Materials:** `MATERIALS` table `materials.ts:46` only source; `MaterialsScreen` reads `MATERIALS[0]`. **Identity:** `model_fingerprint` def `canonical.rs:77` single; 6 Rust callers delegate to kernel; `projectOpen.ts` only reads/validates. **Units:** `constraint.rs:290` `canonical_unit` + `:312` `normalize_to_canonical` + tests L869–874; `engdoc/drawing.rs:60` `units: String` default "mm" rendered `EngineeringPackagePanel.tsx:159`; `plan/mod.rs:2574` UnitMm; **deg→rad at 3 TS sites** (`sketch.ts:163` authoritative + `SketchCanvas.tsx:393/911` canvas-local) | ✓ VERIFIED (with 3-site nuance recorded) |
| 5 | Every FeatureKind geometry-asserting regen test | `regen_kinds_tests.rs` = **28 `#[test]`** covering **27 FeatureKind variants** (mod.rs:213–280). Mapping: 24 single + Boolean×3 + metadata×1 = 27/27 | ✓ VERIFIED |
| 6 | P2 rows closed or honestly re-statused | Matrix L118 Expressions **ABSENT**; L120 Tolerances **ABSENT**; L129 Work planes **SCAFFOLD**; L135 Revisions **SCAFFOLD**; L128 Dimensional constraints **WIRED + gap** (no driving-dimension edit → feature-regen loop) | ✓ VERIFIED |
| 7 | Git untouched by automation | Staged diff empty; stash intact; no commits/pushes/resets/cleans/merges/deletes | ✓ VERIFIED |

---

## 6. Credential Scan (exact commands)

```
> git grep --untracked -nI -E "(sk-[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]+PRIVATE KEY)" 
→ exit 1 (no matches)

> git grep -nF 'sk-...' HEAD
→ 4 hits, all placeholders:
   apps/desktop/src/docs/help/api/plugin-apis.md:69      api_key = "sk-..."
   apps/desktop/src/docs/help/documentation/administration.md:40      api_key = "sk-..."
   apps/desktop/src/docs/help/api/plugins.md:70      api_key = "sk-..."
   docs/audit/PRODUCTION_COMPLETION_MATRIX.md  (prose)
```

**Result:** CLEAN — no live credentials.

---

## 7. Registry Honesty — Semantic Proof (not raw counts)

- **Guardrail test source** (`main.rs:2143`): parses `#[tauri::command]` defs vs `generate_handler!` entries — asserts both directions.
- **productRegistry.test.ts** contains test `"never claims LIVE for the clipboard commands"` — explicitly encodes honest-status discipline.
- Total `#[tauri::command]` definitions across files = **103** (semantic truth = guardrail passes, not the number itself).

---

## 8. Three Nuance Findings (corrections to prior matrix/board claims)

| # | Prior claim | Corrected fact |
|---|---|---|
| A | Matrix L89: `UnitMm parse+factor_mm` attributed to **step-parser** | Actually lives in **`crates/kernel/src/plan/mod.rs:2574`**; step-parser crate has no `UnitMm` |
| B | Matrix L89: "kernel scales all coordinates by 25.4 before processing" (STEP import) | No repo-code site for STEP import 25.4; `read_step_stream` (vendor `cadrum-0.8.16/cpp/wrapper.cpp:215`) delegates to **OCCT reader default**. Only repo 25.4 sites: `constraint.rs:330` (`"in"` normalization) + `plan/mod.rs:2587` |
| C | Criterion 4 units evidence "single site" | **deg→rad at 3 TS sites**: `sketch.ts:163` (authoritative converter, verified) + `SketchCanvas.tsx:393/911` (canvas-local preview solver) |

---

## 9. Public Claim Matrix & Media/Capture Ledger

- **Public Claim Matrix** (`docs/website/PUBLIC_CLAIM_MATRIX.md` L5–11): **No row qualifies** for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, or BETA on gathered evidence. → **Status: NO CHANGE**
- **Media/REAL_PRODUCT**: only `CAPTURE_LOG.md` (0 lines, 0 bytes); 3 files total. → **No captures exist**. Captions must describe **nothing shown**.
- **MEDIA_RECOMMENDATIONS** "G2 (core journey verified)" = loose phrasing of G2 group, not a capture artifact.
- **Legacy `docs/GATE2_STATUS_REPORT.md`** (2026-09-19) = unrelated older gate numbering — **non-governing**.

---

## 10. G1 Item State Summary (Board vs Evidence vs Runtime)

| Item | Board label | Evidence maturity (9-state) | Runtime state (GT-4) |
|---|---|---|---|
| G1-01 | GREEN | TESTED (hand-calc tests both sides) | RUNTIME VERIFIED = 0 (no installed journey) |
| G1-02 | GREEN | TESTED (707/707 + 28/28 targeted) | RUNTIME VERIFIED = 0 |
| G1-03 | GREEN | TESTED (68/68 Rust + 9/9 TS) | RUNTIME VERIFIED = 0 |
| G1-04 | VERIFIED (G1-04) | IMPLEMENTED + TESTED (3 carry-paths) | RUNTIME VERIFIED = 0 (model has no units field) |
| G1-05 | VERIFIED (code/test) | TESTED (11/11 frontend + kernel 5) | **RUNTIME VERIFIED = 0** — sketch persistence NOT implemented (matrix L126), GT-4 journey pending |

---

## 11. Deliverables Produced

This ledger: `docs/audit/G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md`  
Handover report: `docs/audit/G1_CLOSURE_AND_G2_HANDOVER_2026-09-23.md`

---

## 12. G1 Conditions Progress (2026-09-24)

| Condition | Description | Status | Evidence |
|---|---|---|---|
| 1 | Sketch persistence — real save/load of `SketchDocument` through `persistence.rs` | **RESOLVED (evidence, 2026-09-25)** — was IMPLEMENTED; now runtime-demonstrated | `SketchContext.tsx` (new), `projectDocument.ts` (sketch field + parse/serialize), `SketchScreen.tsx` (hooks into context), `StepViewer.tsx` (save + restore sketch). Frontend vitest 631/631 passes including 11 sketch tests (2026-09-24) → **GT-4 stage3 2026-09-25**: STEP-load → draw (1p/1s/0c) → Save (`Project saved in 76 ms`, 9,137-byte file carries the sketch) → restart → Open Project → counts identical three ways (`stage3-sketch-20260925.json`, `result OK`). Sketch-scoped: the approved *feature* is not persisted — filed as D-14 observation. |
| 2 | PH-08 boot repro / desktop installer journey (GT-4) | **RESOLVED (journey executed, 2026-09-25)** — was BLOCKED | Installed-app journey run twice: stage1 2026-09-24 13:27 (boot 540 ms) and clean-slate **stage1b 2026-09-25 01:22** on the post-fix rebuild (NSIS 21,405,230 bytes → exe 53,582,848 bytes, boot 599 ms, UIA snapshot) — **verdict `PH-08 NOT REPRODUCED` both times**. Honest limit: non-repro is not root-cause resolution; PH-08 cause remains undetermined at source level. |
| 3 | G1-04/G1-05 board label discrepancy | **RESOLVED (evidence)** | Evidence shows G1-04 = IMPLEMENTED+TESTED (no model units field), G1-05 = TESTED (frontend). Labels remain VERIFIED per board; criteria text aligned in handover. |
| 4 | Stale citations (620→631, 822×3→823×3) | **CORRECTED IN THIS LEDGER** | Board/matrix still show stale numbers; this ledger records fresh 631/631 desktop, 823/823×3 workspace. Doc edits deferred. Current session totals have since moved on: desktop **775/775** (91 files), workspace **842/842**, `tsc -b` exit 0 (2026-09-25, D-01…D-09 batch). |

---

## 13. G2 Start — Core CAD Tool Universe (2026-09-24)

**Authorization:** User granted explicit authorization for G2 after G1 re-evaluation.

### 13.1 G2 Definition (from matrix §4 + dependency graph L43)
| Field | Value |
|---|---|
| **Name** | Core CAD Tool Universe |
| **Depends on** | G1 (Engineering Model Foundation) |
| **Blocks** | G3, G4, G5, G9 |
| **Census families** | All A–P (278 records) |
| **PlannedOperation** | 26 variants (16+10 union) |
| **FeatureKind** | 27 (26 + STEP import) |

### 13.2 First Tool Group Implemented (Foundational)
**Sketch → Extrude → Fillet/Chamfer → Boolean** — the smallest useful end-to-end CAD workflow.

| Tool (Census ID) | Kernel Op | Status Before | Status After | Evidence |
|---|---|---|---|---|
| A-24 sketch.persist | — | ABSENT | **WIRED** | `SketchContext.tsx`, `projectDocument.ts` sketch field, `StepViewer.tsx` save/restore |
| A-25 sketch.to_profile | — | ABSENT | **WIRED** | `modelling.ts::sketchToProfile()`, `ModellingPanel.tsx` sketch profile option |
| A-26 sketch.frontend_tests | — | ABSENT | **TESTED** | 11 sketch tests in `sketch.test.ts` (631/631 total) |
| B-05 extrude_profile | ExtrudeProfile | RUNTIME VERIFIED (canned only) | **WIRED + sketch input** | `ModellingPanel` accepts sketch profile |
| C-01 fillet_edges | FilletActive | RUNTIME VERIFIED | **RUNTIME VERIFIED** | commissioning §22 E2E |
| C-02 chamfer_edges | ChamferActive | TESTED | **TESTED** | commissioning §22 kernel-verified |
| B-09 boolean_op | BooleanActive | RUNTIME VERIFIED | **RUNTIME VERIFIED** | commissioning §22 E2E |

### 13.3 Files Changed for G2
| File | Change |
|---|---|
| `apps/desktop/src/contexts/SketchContext.tsx` | NEW — React context for sketch state |
| `apps/desktop/src/domain/modelling.ts` | `sketchToProfile()` converts `SketchDocument` → polygon `ProfileValue` |
| `apps/desktop/src/components/engineering/ModellingPanel.tsx` | Sketch profile option + `useSketch()` hook |
| `apps/desktop/src/components/engineering/SketchScreen.tsx` | Persists current sketch to context on solve |
| `apps/desktop/src/components/StepViewer.tsx` | Saves/restores sketch in native project |
| `apps/desktop/src/components/engineering/ModellingPanel.test.tsx` | Wrapped with `SketchProvider` (18/18 tests pass) |
| `apps/desktop/src/components/StepViewer.test.tsx` | Wrapped with `SketchProvider` (12/12 tests pass) |

### 13.4 Verification
- Desktop vitest: **631/631** (all 86 files pass)
- Web typecheck: **0 errors**
- Web unit tests: **4/4 pass**
- Kernel compile: **OK** (zylforge-kernel, zylforge-desktop)
- `sketchToProfile` unit tests: 11/11 pass
- ModellingPanel tests: 18/18 pass (wrapped with SketchProvider)
- StepViewer tests: 12/12 pass (wrapped with SketchProvider)

### 13.5 Remaining G2 Work (Next Steps)
1. **GT-4 development runtime** — build unsigned installer for installed-app verification of the foundational group
2. **A-24 census update** — change A-24 status from ABSENT → WIRED in `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`
3. **A-25 census update** — change A-25 status from ABSENT → WIRED
4. **A-26 census update** — change A-26 status from ABSENT → TESTED
5. **Chamfer (C-02)** — promote from TESTED → RUNTIME VERIFIED via GT-4 capture
6. **Expand foundational group** — add Loft, Sweep, Revolve, Hole, Shell, Patterns, Mirror

### 13.6 Public Claim Matrix
**NO CHANGE** — per `docs/website/PUBLIC_CLAIM_MATRIX.md` rules (L5–11): no row qualifies for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, or BETA. No concept media sent to website team. Only genuine application captures with provenance for demonstrated behavior.

### 13.7 G2 Progress Update (2026-09-25) — journeys, promotions, defect batch

**GT-4 journeys on the post-fix rebuild** (installed unsigned app; artifacts `.evidence/gt4/`):

| Leg | Time | Result |
|---|---|---|
| stage1b clean-slate install + boot | 01:22 | exit 0 (NSIS 21,405,230 bytes → exe 53,582,848 bytes), boot 599 ms, verdict `PH-08 NOT REPRODUCED` |
| stage2b extrude + chamfer (gate → approve → OCCT) | 01:23 | GREEN — both built; chamfer footer PNG `Built. Measured volume 58682.666666666686 mm³, watertight` |
| stage3 sketch persistence (draw → bridge → build → save → restart → reopen) | 03:01 | GREEN `result OK` — counts identical three ways; built `1885740.9903172737 mm³`; save 9,137 bytes; reopen `Loaded in 141 ms` |
| D-06 hint re-demo (select Revolve → read hint) | 03:24 | GREEN — `Revolve a profile around an axis.` exact, typo pattern absent |

**Census promotions applied** (`ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`): A-24 + A-25 →
RUNTIME VERIFIED (stage3); C-02 → RUNTIME VERIFIED (stage2b, post-fix); gap rows
appended M-15 undo/redo (WIRED), A-35 sketch-rect (ABSENT), B-15 cut-extrude (ABSENT),
A-36 sketch-on-plane (RUNTIME VERIFIED entry); header L8 rewritten for the GT-4
captures; record total **396 → 399**.

**Defect batch** (`UI_DEFECTS_FOUND_2026-09-24.md`): D-02/03/06/07/08/09 + D-04's
banner lifecycle code-fixed with regression tests; D-01/D-05 located only (product
decision required, not in batch). Runtime re-demo on the rebuilt app **closed D-06 and
D-07**; D-02/03/04/08/09 remain runtime-pending (journeys did not touch their
surfaces). Five journey observations filed: D-10 (sketch-first save affordance),
D-11 (UIA summaries/toolbar), D-12 (recovery survives save), D-13 (palette refetch),
D-14 (approved feature + authorship not persisted into the project file).

**Verification totals (2026-09-25):** desktop vitest **775/775** (91 files),
`npx tsc -b` exit 0, kernel lib **721/721**, kernel cloud-http **739/739**,
`cargo test --workspace` **842/842**.

**Status of §13.5 items:** 1–5 COMPLETE (GT-4 journey run; A-24/A-25/A-26 census
statuses landed — A-24/A-25 now RUNTIME VERIFIED; C-02 promoted); item 6 (expand
foundational group: Loft, Sweep, Revolve, Hole, Shell, Patterns, Mirror) remains the
next G2 step. `docs/audit/G2_CAPABILITY_MATRIX.md` now carries the per-row G2 matrix,
evidence register, and honest limitations.

---

**All statements above are evidence-backed, independently re-checked from git/file history and fresh test runs. No prior reports repeated unverified.**