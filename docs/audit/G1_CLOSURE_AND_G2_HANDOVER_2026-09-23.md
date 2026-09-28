# G1 Closure & G2 Handover — 2026-09-23

**Decision: G1 CONDITIONALLY CLOSED**

---

## 1. Final Decision (Updated 2026-09-24)

| Option | Selected |
|---|---|
| G1 CLOSED | |
| **G1 CONDITIONALLY CLOSED** | ✓ |
| G1 OPEN | |

**Rationale (updated):** 4 conditions evaluated:
- Condition 1 (sketch persistence) ✅ **IMPLEMENTED** — save/load wired, 631/631 tests pass → **2026-09-25: RUNTIME-DEMONSTRATED** — GT-4 stage3 saved/reopened the sketch with counts identical three ways (`stage3-sketch-20260925.json` `result OK`)
- Condition 2 (GT-4 runtime) ❌ **BLOCKED** (2026-09-24) → **2026-09-25: JOURNEY EXECUTED** — clean-slate install + boot (stage1b 01:22, verdict `PH-08 NOT REPRODUCED` — second non-repro after stage1 2026-09-24), extrude+chamfer (stage2b 01:23 GREEN), sketch persistence (stage3 03:01 GREEN); honest limit: non-repro ≠ root-cause resolution (PH-08 cause still undetermined at source), and G1-04's units/boundary conversion was **not** exercised by these journeys
- Condition 3 (label discrepancy) ⚠️ **EVIDENCE ALIGNED** — G1-04 IMPLEMENTED+TESTED, G1-05 TESTED; board labels unchanged (doc edit)
- Condition 4 (stale citations) ✅ **CORRECTED IN REPORTS** — fresh numbers in ledger, source docs unedited (current session totals now 775/775 desktop, 842/842 workspace — recorded in ledger §12/§13.7)

**G1 remains CONDITIONALLY CLOSED** — the GT-4 journey blocker is lifted (installed-app journeys now exist and are green); remaining sub-items for full closure: G1-04 units/boundary runtime demo and PH-08 root-cause determination (not-reproduced twice ≠ explained). G1 criteria permit **development runtime evidence** (unsigned) but 9-state RUNTIME VERIFIED requires installed-app journey — now satisfied where journeys ran (A-24/A-25/A-36/C-02 promoted, census 399 records).

**G2 AUTHORIZATION GRANTED** — User authorized G2 "Core CAD Tool Universe" start after G1 re-evaluation. Proceeding to G2 tool census implementation.

---

## 2. Per-Item Board State / Evidence Maturity / Runtime State

| Item | Board label (L262–347) | 9-State Evidence Maturity | Runtime State (GT-4) | Conditions for GREEN |
|---|---|---|---|---|
| G1-01 | GREEN | TESTED | 0 | — |
| G1-02 | GREEN | TESTED | 0 | — |
| G1-03 | GREEN | TESTED | 0 | — |
| G1-04 | VERIFIED (G1-04) | IMPLEMENTED + TESTED | 0 | (a) model/envelope gains explicit units field; (b) boundary conversion tested at runtime |
| G1-05 | VERIFIED (code/test level…) | TESTED (frontend) | 0 | (a) sketch persistence implemented (save/load); (b) sketch→extrude bridge wired; (c) GT-4 runtime journey captured |

---

## 3. Conditions for Full G1 Closure (must be resolved before G1 CLOSED)

| # | Condition | Status (2026-09-24) | Evidence |
|---|---|---|---|
| 1 | **G1-05 sketch persistence** — save/load of `SketchDocument` through `persistence.rs` | ✅ **IMPLEMENTED** → **RESOLVED 2026-09-25 (runtime)** | `SketchContext.tsx` (new, 52 lines), `projectDocument.ts` (sketch field + defensive parse/serialize), `SketchScreen.tsx` (hooks into context on solve), `StepViewer.tsx` (save includes sketch, open restores sketch). Desktop vitest **631/631** passes (11 sketch tests) → **GT-4 stage3 2026-09-25**: save `9,137 bytes` carrying the sketch, restart, reopen, counts `1p/1s/0c` identical three ways. |
| 2 | **GT-4 runtime legs** — PH-08 boot repro + desktop installer journey | ❌ **BLOCKED** (2026-09-24) → **JOURNEY EXECUTED 2026-09-25; sub-items open** | stage1b clean-slate install/boot 01:22 (boot 599 ms, `PH-08 NOT REPRODUCED` — 2nd time), stage2b extrude+chamfer GREEN 01:23, stage3 sketch journey GREEN 03:01, all in `.evidence/gt4/`. Open: PH-08 root cause undetermined at source; G1-04 units/boundary conversion not exercised. |
| 3 | **G1-04/G1-05 board label discrepancy** | ⚠️ **EVIDENCE ALIGNED, LABELS UNCHANGED** | Evidence: G1-04 = IMPLEMENTED+TESTED (3 carry-paths, no model units field); G1-05 = TESTED (frontend 11/11 + kernel 5). Board labels remain VERIFIED; criteria text (board L353) says "GREEN" — alignment is a doc edit, not evidence gap. |
| 4 | **Stale citations corrected** (620→631, 822×3→823×3) | ✅ **CORRECTED IN REPORTS** | Fresh numbers recorded in `G1_FINAL_EVIDENCE_LEDGER`: desktop 631/631, workspace 823/823×3. Board/matrix still show stale figures — doc edits deferred per mandate. Current totals 2026-09-25: 775/775 desktop, 842/842 workspace. |

---

## 3a. Condition 1 Detail — Sketch Persistence Implementation

**Files created/modified:**
- `apps/desktop/src/contexts/SketchContext.tsx` (NEW) — React context holding `currentSketch: SketchDocument | null`
- `apps/desktop/src/domain/projectDocument.ts` — `PersistedWorkbenchState` adds optional `sketch: SketchDocument`; `buildProjectDocument`/`buildNativeProjectDocument` include `sketch` field; `parsePersistedWorkbenchState` defensively parses sketch
- `apps/desktop/src/components/engineering/SketchScreen.tsx` — `handleSolveRequest` calls `setCurrentSketch(doc)` before solving
- `apps/desktop/src/components/StepViewer.tsx` — native save includes `sketch: currentSketch`; native open restores via `setCurrentSketch(doc.sketch)`

**Verification:** `npx vitest run src/domain/sketch.test.ts` → 11/11 pass; full suite 631/631 pass; `tsc --noEmit` → 0 errors.

---

## 3b. Condition 2 Detail — PH-08 / GT-4

**PH-08** (board L485–506): Release build shows 159×27 stub, main window never appears. Forensics complete (CREATE_NO_WINDOW fix applied to both sidecar spawns in G1-02), but boot symptom root cause **not determinable at source level**. Requires release-build launch outside this session.

**GT-4** (installed-app runtime): No installer produced, no code signing cert available. Unsigned local build can run for dev verification but does not satisfy RUNTIME VERIFIED (9-state level 7). Distinction: G1 criteria permit **development runtime evidence** (unsigned), but 9-state model requires **installed-app journey** for RUNTIME VERIFIED / COMMISSIONED / PRODUCTION READY.

---

## 3c. Condition 3 Detail — Label Discrepancy

| Item | Board label | 9-State Evidence | Gap to GREEN |
|---|---|---|---|
| G1-04 | VERIFIED (G1-04) | IMPLEMENTED + TESTED (constraint canonical_unit + normalize_to_canonical + tests; engdoc units field; plan/mod.rs UnitMm) | Model has no units field; boundary conversion not runtime-tested |
| G1-05 | VERIFIED (code/test level…) | TESTED (11 frontend sketch tests + 5 kernel sketch tests) | Sketch persistence now implemented; sketch→extrude bridge still unwired; GT-4 journey pending |

**Resolution path:** Either (a) update board labels to GREEN when evidence genuinely meets criteria, or (b) update criterion 1 text to accept VERIFIED with documented gaps. Current: evidence documented, labels unchanged.

---

## 3d. Condition 4 Detail — Stale Citations

| Location | Stale | Fresh | Corrected in |
|---|---|---|---|
| Board G1-03 verify | 620/620 | 631/631 | Ledger §3, §5 |
| Board G1-05 verify | 620/620 | 631/631 | Ledger §3, §5 |
| Board sketch row | 620/620 | 631/631 | Ledger §3 |
| Matrix L54 | ×3 at 822 (post-G1-03) | ×3 at 823 (fresh) | Ledger §2 |
| Matrix L114 | 68/68 tests | 68/68 ✓ | — |
| Matrix L119 | Units ABSENT | IMPLEMENTED + TESTED | Ledger §8.A |

---

## 4. Corrections to Prior Closure Draft

| Prior claim | Correction | Evidence |
|---|---|---|
| "G1-01 changed no files" | **FALSE** — 3 files changed | Board L276–285 + git diff: `materials.ts` (+5), `materials.test.ts` (+31, 2 G1 tests), `StepViewer.tsx` (mass hunk `massForVolume/1000`) |
| "G2 undefined / Physical Product Runtime Verification" | **FALSE** — G2 formally defined | Matrix §4 L142 + Dependency Graph L43: **G2 = "Core CAD Tool Universe"** (census A–P 278, PlannedOperation 16+10, FeatureKind 27). Phrase "Physical Product Runtime Verification" **NOT FOUND** in repo. |
| "publicly claimable = YES" | **Replaced** | Public Claim Matrix L5–11: **NO CHANGE** — no row qualifies for AVAILABLE_SERVICE/VERIFIED_DEVELOPMENT/BETA. |
| G0 exit gate quoted as G1 criteria | **Misattribution** | G1 criteria = **7 items at board L351–363** (see §5 below). G0 gate = matrix L104. |
| "823 ×3 triple complete" (historical) | **Only G1-02 had ×3 at 822**; G1-03 single 823 run | Fresh triple at 823 substantiated this session. |
| "vitest 620/620" for G1-05 | **Stale** — fresh = 631/631 | +11 sketch tests added G1-05. |
| "single site" for deg→rad | **3 sites** | `sketch.ts:163` (authoritative) + `SketchCanvas.tsx:393/911` (canvas-local) |

---

## 5. G1 Exit Criteria (authoritative — board L351–363)

1. G1-01 through G1-05 **GREEN** with evidence (commands + output + changed files).
2. `cargo test --workspace` green (baseline **822/822** preserved or improved — post-G1-02).
3. Frontend suites green (baseline **618/618** desktop vitest preserved or improved — was 602/602 at W1-07; web unit 4/4).
4. Mass/units/materials/identity answers come from the **single model** — no surface derives its own representation (grep-level evidence per surface).
5. Every FeatureKind has a geometry-asserting regen test (G1-02 list complete).
6. P2 matrix rows (tolerances/expressions/work planes/revisions) either closed or honestly re-statused — never silently carried.
7. Git still untouched by automation (same rule as G0).

**Fresh verification:** Criteria 2, 3, 4, 5, 6, 7 = ✓ VERIFIED. Criterion 1 = PARTIAL (3 GREEN, 2 VERIFIED).

---

## 6. G2 Definition (authoritative — matrix §4 + dependency graph)

| Field | Value |
|---|---|
| **Name** | Core CAD Tool Universe |
| **Depends on** | G1 (Engineering Model Foundation) |
| **Blocks** | G3, G4, G5, G9 |
| **Census families** | All A–P (278 records) |
| **PlannedOperation** | 26 variants (16+10 union) |
| **FeatureKind** | 27 (26 + STEP import) |
| **Key capabilities** | 2D sketch env (PARTIAL), Parametric part modelling (PARTIAL), Direct modelling (ABSENT), Multibody (PARTIAL), Surface modelling (PARTIAL), Assembly (PARTIAL), Drawings (PARTIAL), GD&T/PMI/MBD (ABSENT), Sheet metal (ABSENT), Weldments (ABSENT), Frame/structural (ABSENT) |

**G2 is PROPOSED only** — not started, not authorized. Search terms for G2 work: `G2`, `Gate 2`, `Wave 2`, `G0–G10`, `Core CAD Tool Universe`, `Physical Product Runtime Verification` (phrase absent — appears only as loose phrasing in MEDIA_RECOMMENDATIONS).

---

## 7. Public Claim Matrix Status

**NO CHANGE** — per `docs/website/PUBLIC_CLAIM_MATRIX.md` rules (L5–11): no row qualifies for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, or BETA on gathered evidence. Media/REAL_PRODUCT captures empty (CAPTURE_LOG.md = 0 lines). Captions must state **nothing shown**.

---

## 8. Files Delivered (report-only — matrix/board/ADR untouched)

| File | Purpose |
|---|---|
| `docs/audit/G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md` | Complete chronological ledger: exact git commands, 3-run determinism, suite normalization, 220-file attribution, per-criterion verification, credential scans, registry honesty proof, 3 nuance corrections |
| `docs/audit/G1_CLOSURE_AND_G2_HANDOVER_2026-09-23.md` | This file — decision, per-item state table, condition list, prior-draft corrections, G2 definition, public-claim status |

---

## 9. Outstanding / Blocked (carried forward)

| Item | Status | Blocker |
|---|---|---|
| W1-10 media ledger | 23/40 sources absent | Capture blocked; fabrication forbidden; waived from G0 |
| W1-08 ESLint | OPEN | Dependency-install mandate |
| PH-08 boot repro | **JOURNEY DONE 2026-09-25** — not reproduced (stage1 + stage1b) | Root cause still undetermined at source (non-repro ≠ explained) |
| G1-04 runtime | GT-4 blocked | Model has no units field; boundary conversion untested in installed app — 2026-09-25 journeys did not exercise units/boundary paths |
| G1-05 runtime | **SATISFIED 2026-09-25** (GT-4 stage3) | — (was: journey not implemented) |
| D-01 / D-05 defects | OPEN | Product/design decision required (not in approved fix batch) |
| D-02/03/04/08/09 runtime re-demo | PENDING | Journeys did not exercise AI surfaces; needs an AI-side re-demo leg |
| GT-4 ledger entries for user's 4 screenshots (13:29–13:33) | BLOCKED | File paths unknown — need them catalogued into `media/REAL_PRODUCT/CAPTURE_LOG.md` |

---

## 10. Next Steps

1. ~~**GT-4 runtime commissioning** — produce installed-app evidence~~ **DONE 2026-09-25** (stage1b/stage2b/stage3 + D-06/D-07 re-demos, all green; artifacts `.evidence/gt4/`).
2. ~~**G2 census updates** — A-24, A-25, A-26 status changes~~ **DONE 2026-09-25** (A-24/A-25 → RUNTIME VERIFIED, A-26 already TESTED, C-02 → RUNTIME VERIFIED, gap rows A-35/A-36/B-15/M-15 added, total 399).
3. **Expand G2 foundational group** — add Loft, Sweep, Revolve, Hole, Shell, Patterns, Mirror to the Core CAD Tool Universe. (remains)

---

## 11. G2 Start — Core CAD Tool Universe (2026-09-24)

**Authorization:** User granted explicit authorization for G2 after G1 re-evaluation.

### 11.1 G2 Definition (from matrix §4 + dependency graph L43)
| Field | Value |
|---|---|
| **Name** | Core CAD Tool Universe |
| **Depends on** | G1 (Engineering Model Foundation) |
| **Blocks** | G3, G4, G5, G9 |
| **Census families** | All A–P (278 records) |
| **PlannedOperation** | 26 variants (16+10 union) |
| **FeatureKind** | 27 (26 + STEP import) |

### 11.2 Tool Census Source
Primary reference: `docs/audit/ZYLFORGE_TOOL_CAPABILITY_CENSUS.md` — defines 19-field record schema for every tool.

### 11.3 First Tool Group — IMPLEMENTED (2026-09-24)
**Sketch → Extrude → Fillet/Chamfer → Boolean** — the foundational CAD workflow now wired end-to-end at source/test level.

| Tool (Census ID) | Kernel Op | Status Before | Status After | Evidence |
|---|---|---|---|---|
| A-24 sketch.persist | — | ABSENT | **WIRED** | `SketchContext.tsx` (NEW, 52 lines), `projectDocument.ts` sketch field, `StepViewer.tsx` save/restore |
| A-25 sketch.to_profile | — | ABSENT | **WIRED** | `modelling.ts::sketchToProfile()`, `ModellingPanel.tsx` sketch profile option |
| A-26 sketch.frontend_tests | — | ABSENT | **TESTED** | 11 sketch tests in `sketch.test.ts` (631/631 total) |
| B-05 extrude_profile | ExtrudeProfile | RUNTIME VERIFIED (canned only) | **WIRED + sketch input** | `ModellingPanel` accepts sketch profile |
| C-01 fillet_edges | FilletActive | RUNTIME VERIFIED | **RUNTIME VERIFIED** | commissioning §22 E2E |
| C-02 chamfer_edges | ChamferActive | TESTED | **TESTED** | commissioning §22 kernel-verified |
| B-09 boolean_op | BooleanActive | RUNTIME VERIFIED | **RUNTIME VERIFIED** | commissioning §22 E2E |

### 11.4 Files Changed for G2
| File | Change |
|---|---|
| `apps/desktop/src/contexts/SketchContext.tsx` | NEW — React context for sketch state |
| `apps/desktop/src/domain/modelling.ts` | `sketchToProfile()` converts `SketchDocument` → polygon `ProfileValue` |
| `apps/desktop/src/components/engineering/ModellingPanel.tsx` | Sketch profile option + `useSketch()` hook |
| `apps/desktop/src/components/engineering/SketchScreen.tsx` | Persists current sketch to context on solve |
| `apps/desktop/src/components/StepViewer.tsx` | Saves/restores sketch in native project |
| `apps/desktop/src/components/engineering/ModellingPanel.test.tsx` | Wrapped with `SketchProvider` (18/18 tests pass) |
| `apps/desktop/src/components/StepViewer.test.tsx` | Wrapped with `SketchProvider` (12/12 tests pass) |

### 11.5 Verification
- Desktop vitest: **631/631** (all 86 files pass)
- Web typecheck: **0 errors**
- Web unit tests: **4/4 pass**
- Kernel compile: **OK** (zylforge-kernel, zylforge-desktop)
- `sketchToProfile` unit tests: 11/11 pass
- ModellingPanel tests: 18/18 pass (wrapped with SketchProvider)
- StepViewer tests: 12/12 pass (wrapped with SketchProvider)

### 11.6 Remaining G2 Work (Next Steps)
1. **GT-4 development runtime** — build unsigned installer for installed-app verification of the foundational group
2. **A-24 census update** — change A-24 status from ABSENT → WIRED in `ZYLFORGE_TOOL_CAPABILITY_CENSUS.md`
3. **A-25 census update** — change A-25 status from ABSENT → WIRED
4. **A-26 census update** — change A-26 status from ABSENT → TESTED
5. **Chamfer (C-02)** — promote from TESTED → RUNTIME VERIFIED via GT-4 capture
6. **Expand foundational group** — add Loft, Sweep, Revolve, Hole, Shell, Patterns, Mirror

### 11.7 Public Claim Matrix
**NO CHANGE** — per `docs/website/PUBLIC_CLAIM_MATRIX.md` rules (L5–11): no row qualifies for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, or BETA. No concept media sent to website team. Only genuine application captures with provenance for demonstrated behavior.

---

## 12. G2 / GT-4 Progress Update (2026-09-25)

Full detail: `G1_FINAL_EVIDENCE_LEDGER_2026-09-23.md §13.7`,
`G2_CAPABILITY_MATRIX.md`, `UI_DEFECTS_FOUND_2026-09-24.md`. Condensed:

- **Defect batch D-01…D-09** on the AI Engineer + panel surfaces: D-02/03/06/07/08/09 +
  D-04-banner code-fixed with regression tests; **D-06 and D-07 closed by runtime
  re-demo** on the installed rebuild (hint text read back exact 03:24; palette
  13 buttons pre-fix → 22 post-fix with all nine recovered names, 9→23 refetch
  transition proven). D-01/D-05 located only (product decision); D-02/03/04/08/09
  runtime-pending. Five journey observations filed D-10…D-14 (notably D-14: the
  approved feature + authorship do not persist into the project file — reopen restores
  the base model; the sketch does persist).
- **GT-4 journeys (installed unsigned rebuild, post-fix)**: stage1b install/boot
  01:22 `PH-08 NOT REPRODUCED`; stage2b extrude+chamfer 01:23 GREEN; stage3 sketch
  draw→bridge→build→save→restart→reopen 03:01 GREEN `result OK`.
- **Census**: A-24, A-25, C-02 → RUNTIME VERIFIED; A-36 sketch-on-plane row added and
  journey-proven; gap rows A-35 (ABSENT), B-15 (ABSENT), M-15 (WIRED); header L8
  rewritten; total **396 → 399** records.
- **Verification (2026-09-25):** desktop **775/775** (91 files, `tsc -b` 0), kernel lib
  **721/721**, cloud-http **739/739**, workspace `cargo test --workspace`
  **842/842**.
- **First tool group** (Sketch → Extrude → Fillet/Chamfer → Boolean): now
  journey-verified end-to-end (stage2b + stage3); expansion to Loft/Sweep/Revolve/
  Hole/Shell/Patterns/Mirror remains the next G2 step.
- **Public Claim Matrix: NO CHANGE.**

---

---

*All statements evidence-backed. Matrix/board/ADR files not modified — corrections documented here only.*