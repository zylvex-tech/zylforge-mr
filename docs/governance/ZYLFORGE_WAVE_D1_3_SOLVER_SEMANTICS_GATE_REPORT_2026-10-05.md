# ZylForge Wave D1.3 — Solver Semantics: Owner Review Gate Report

**Date:** 2026-10-05
**Scope delivered:** D1.3 ONLY — SKETCH-039 (DOF computation), SKETCH-040
(solver/constraint status), and the SKETCH-041 set-level remainder deferred
from D1.2.
**Baseline:** `e17a16d` (D1.2 evidence commit; D1.2 OWNER-ACCEPTED at its
documented evidence level 2026-10-05).
**Plan of record:** `docs/governance/ZYLFORGE_WAVE_D1_3_SOLVER_SEMANTICS_PLAN_2026-10-05.md`
(written before implementation; the one contract correction made during
implementation — the freeze-absorption boundary — is documented in plan §3
AND in §4 of this report).
**Out-of-scope work performed: none.** No D1.4/D1.5/D1.6 capability, no
splines, no mirror, no website work, no cosmetic UI expansion. The D1.2
pairwise probe system was extended, never replaced.

---

## 0. Repository-state reconciliation (owner mandate §0, performed before any change)

- **HEAD at D1.3 open:** `e17a16d` (`test(sketch, D1.2): focused suites, registry rows and gate report`)
- **origin/main:** `5871e06`
- **Ahead/behind (fresh):** ahead 7 / behind 0 — `bf1f3da`, `be197d3`,
  `1d179e3`, `aa7e71d`, `a8cdb66`, `8433ace`, `e17a16d`.
- **stash@{0}:** verified intact at `23b8074535463a9b63217db96fbc841f3c292be2`
  (re-verified again at the end of this wave, §9).
- **Owner work:** the 40 unrelated dirty entries (5 modified website/brand
  files + 35 untracked, incl. `CANONICAL_TOOL_REGISTRY.md`) were preserved
  unstaged, unmodified, un-deleted, un-stashed throughout.
- **D1.2 reporting discrepancy, resolved WITHOUT modifying D1.2:** at
  gate-report authoring time `e17a16d` did not exist, so "ahead 6" was the
  correct count at that instant; the report's parenthetical enumeration
  wrongly listed "this commit" among the six and omitted `bf1f3da`. After the
  evidence commit landed, ahead became 7 — the figure the execution summary
  reported. Both numbers were honest at their respective instants; only the
  enumeration inside the D1.2 gate report was faulty. No D1.2 file was
  touched to reconcile it.

---

## 1. Commands executed and regression totals (all run to completion)

| # | Command (cwd) | Exit code | Result |
|---|---|---|---|
| 1 | `cargo test --workspace --locked` (repo root) | 0 | **1030 passed / 0 failed** |
| 2 | `node ./node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false` (apps/desktop) | 0 | **999 passed / 106 files / 0 failed** |
| 3 | `npx tsc --noEmit` (apps/desktop) | 0 | clean |

Workspace breakdown for run 1:

| Test target | Result |
|---|---|
| `zylforge_daemon` unittests | 6 passed / 0 failed |
| `zylforge_desktop` unittests (src-tauri) | **98 passed** / 0 failed |
| `zylforge_kernel` lib unittests | **897 passed** / 0 failed |
| `zylforge_step_parser` | 0 passed / 0 failed |
| `session` (integration) | 11 passed / 0 failed |
| `worker_protocol` (integration) | 1 passed / 0 failed |
| `zylforge_verify` unittests | 17 passed / 0 failed |
| `zylforge_kernel` doc-tests | 0 passed / 0 failed |
| **Total** | **1030 passed / 0 failed, EXITCODE=0** |

### Arithmetic against the D1.2-accepted reference (998 / 992 / tsc 0)

**Rust: 998 → 1030 (+32), fully accounted:**
- kernel lib 872 → **897** (+25 — the 25 new `d13_*` tests; the sketch module
  went 66 → 91 `#[test]`s)
- src-tauri desktop 91 → **98** (+7 — the 7 new D1.3 IPC tests; sketch.rs
  17 → 24 `#[test]`s)
- all other targets byte-identical (6 / 0 / 11 / 1 / 17 / 0)

**Frontend: 992 / 106 → 999 / 106 (+7), fully accounted:**
- `src/domain/sketch.test.ts` 40 → 47 (+7 — the `D1.3 solver status rendering` block)
- no other test file changed; no test was weakened, deleted, skipped, or
  rewritten.

**One historical test-retarget during kernel development, disclosed:** two
pre-existing tests (`diagnostics_reports_fully_constrained_for_the_pinned_rectangle`,
`anchoring_the_slot_rim_points_reaches_zero_geometric_dof`) briefly failed
under my FIRST over-constraint rule (`converged ∧ rank_all > free →
OverConstrained`). Investigation showed the rule was wrong for this solver's
hard-freeze semantics (§4) — the tests' expectation (FullyConstrained for the
pinned rectangle) is CORRECT and was preserved by fixing the classification,
not the tests. No historical test was edited in the final state.

---

## 2. Architecture investigation (owner mandate §2) — summary

Full findings are in the plan §1. The load-bearing ones:

1. **The solver already contained mathematically valid rank machinery** (Wave
   B): finite-difference Jacobian + pivoted Gaussian elimination with a
   relative pivot tolerance. D1.3 extends it; **no architectural change was
   needed**, so no §12 stop condition fired.
2. **`OverConstrained` was unreachable dead code** — the Wave-B rank ran over
   free columns only, so `rank > free` could never fire; every
   non-converged solve collapsed to `Conflicting`.
3. **NaN geometry manufactured a `Conflicting` verdict** (all NaN comparisons
   false → falls through the loop → non-converged → Conflicting).
4. **Redundancy was invisible** beyond DOF correctness — a duplicate on a
   fully constrained sketch reported plain `FullyConstrained`.
5. **Gauge freedoms are real** and were undocumented: `FixPoint` is the only
   frame anchor, so reported DOF INCLUDES rigid-body freedoms (H/V
   constraints are frame-relative, so an unanchored fully dimensioned
   rectangle keeps exactly its translations).
6. **Persistence:** solve results are derived evidence, never persisted; the
   document schema is unchanged. **IPC/frontend:** the status mirror and TS
   union existed with 4 variants; both extended, never replaced.

---

## 3. SKETCH-039 — the DOF definition as implemented

**`dof = (free variables not frozen by FixPoint) − rank(J over free columns)`,
where `J` is the same finite-difference Jacobian the Newton steps use, ranked
at the exit point with pivot tolerance `max|J|·1e-7·√rows`.**

Never `variables − constraints`:

- rank decides independence — `diagnostics_counts_redundant_constraints_once`
  (Wave B) and the D1.3 duplicate tests prove duplicates remove zero extra DOF;
- inactive rows (dangling refs, degenerate axes) are zero rows: no rank
  contribution, no DOF change, and NOT counted as redundant
  (`d13_degenerate_axis_rows_are_inactive_not_redundant`,
  `d13_dangling_reference_is_an_inactive_row_and_changes_nothing`);
- the arc well-formedness invariant removes exactly one DOF per arc
  (`d13_arc_well_formedness_removes_exactly_one_dof`);
- each two-equation D1.2 constraint removes exactly two
  (`d13_concentric_removes_exactly_two_dof`, `d13_collinear_removes_exactly_two_dof`,
  `d13_midpoint_fully_determines_the_point_on_a_pinned_segment`,
  `d13_symmetric_leaves_two_dof_with_a_pinned_axis`).

**Gauge ruling (implemented and documented):** the reported DOF includes
rigid-body/gauge freedoms and is never "corrected" to hide them.
`d13_unanchored_but_fully_dimensioned_rectangle_keeps_its_gauge_dof` proves a
shape-fully-dimensioned unanchored rectangle keeps exactly its translational
freedom, and that one FixPoint per anchor consumes it to FullyConstrained.

**New evidence fields** (kernel `SolveResult` → IPC `SketchSolveOutput` → TS
optional fields): `rank` (free-column rank), `redundant_rows` (active rows −
rank over ALL columns), `unsatisfied_constraints` (authored indices above
tolerance at exit). Always populated on the wire; optional in TS with
"absent = no evidence" semantics.

**Determinism:** `d13_repeated_analysis_is_deterministic` proves two analyses
of the same sketch agree on status, dof, rank, redundant rows, unsatisfied
set, converged, iterations, AND max_residual bit-for-bit.

---

## 4. SKETCH-040 — the status taxonomy as implemented

Six kernel/IPC states with stable snake_case wire tags:

| Status | Condition (as implemented) |
|---|---|
| `fully_constrained` | converged ∧ `dof = 0` (redundancy travels as `redundant_rows` evidence) |
| `under_constrained { dof }` | converged ∧ `dof > 0` |
| `over_constrained` | ¬converged ∧ `rank_all > free` (reachable at last) |
| `conflicting` | ¬converged ∧ `rank_all ≤ free` ∧ stalled (LM damping at its ceiling) |
| `non_converged` | ¬converged ∧ ¬stalled (solver failure — a property of the RUN) |
| `indeterminate` | non-finite coordinates or residuals — no verdict possible |

**The three mandated non-collapses, each enforced by tests:**

1. **REDUNDANT ≠ CONFLICTING** — `d13_duplicate_on_a_fully_constrained_sketch_is_redundant_not_conflicting`
   (and its IPC twin) keeps a converged duplicate at `FullyConstrained` with
   `redundant_rows = 1`; `d13_contradictory_dimensions_are_conflicting_with_both_facts_in_evidence`
   shows contradictory dimensions report `Conflicting` AND both facts in the
   evidence (row-dependence AND both unsatisfied indices).
2. **SOLVER FAILURE ≠ OVER-CONSTRAINED** — `d13_exhausted_iterations_while_progressing_is_non_converged`
   (kernel + IPC): one iteration cannot reach 1e-15; the damping had NOT hit
   its ceiling, so the honest verdict is `NonConverged`.
3. **NO EVIDENCE ≠ FULLY CONSTRAINED** — `Indeterminate` for non-finite input
   (kernel + IPC); the frontend renders ANY unrecognised status as
   `INDETERMINATE — NO KERNEL VERDICT` (tested with a status this build does
   not know).

**Over-constraint, the freeze-absorption boundary, and the one contract
correction.** My first rule classified CONVERGED solves with `rank_all > free`
as over-constrained too. Two accepted tests caught it: in this solver
`FixPoint` is a hard freeze, and rows conditioning only frozen coordinates
(an `EdgeHorizontal` between two pinned points) legitimately raise `rank_all`
above `free` — the accepted Wave-B pinned rectangle (`3 FixPoints + 4 H/V`,
`rank_all = 4 > free = 2`) is fully determined and converges. Relabelling it
would have rewritten an accepted contract. The corrected rule — ¬converged ∧
`rank_all > free` → `OverConstrained` — keeps the pinned rectangle
`FullyConstrained` (`d13_frozen_condition_rows_are_absorbed_not_over_constrained`)
while making genuine structural overspecification reachable and truthful:
`d13_distance_between_pinned_points_violating_them_is_over_constrained`
(a `Distance` between two pinned points that the pinned geometry violates)
reports `OverConstrained` with the unsatisfied index named, and its
consistent twin (`d13_matching_distance_between_pinned_points_converges_fully_constrained`)
converges `FullyConstrained`. The plan §3 was amended BEFORE implementation
commit to record this correction. **Documented limitation:** redundancy WITH
THE FREEZE (a constraint implied by the FixPoints) is not separable from
other active rows by rank evidence alone and is not reported as a count.

---

## 5. SKETCH-041 remainder — set-level inconsistency CLOSED

The D1.2 pairwise proof system is untouched. The new machinery adds SET-level
evidence at solve exit: `unsatisfied_constraints` names the constraints above
tolerance at the best point found.

**The mandated demonstration**
(`d13_set_level_inconsistency_detected_where_pairwise_probe_finds_nothing`,
kernel + IPC twin `a_set_level_inconsistency_reports_its_unsatisfied_set_over_ipc`):

- A = `Distance(p0,p1,10)`, B = `Distance(p1,p2,10)`, C = `Distance(p0,p2,30)`
  — the triangle inequality 10 + 10 < 30.
- Every PAIR is proven satisfiable **by solving each pair** in the test
  (pairwise-converged assertions), and `probe_all()` names NO non-duplicate
  pair on the triple — no arbitrary pair is blamed.
- Together: ¬converged, `status = Conflicting` (stalled above tolerance),
  `unsatisfied_constraints.len() ≥ 2` — the SET is the evidence.

**What is NOT claimed:** minimality of the unsatisfied set (IIS computation is
NP-hard in general and was not attempted); global solver health beyond the
six-state classification. Tangent-vs-radius fights surface through the same
stall machinery as unsatisfied-set evidence; where the pairwise rules CAN
prove a pair, the stronger deterministic pairwise proof still fires — the
probe was extended, not replaced.

---

## 6. Runtime truthfulness (owner mandate §7)

- The kernel owns every verdict; IPC transports it; the frontend renders it.
  No frontend code infers "fully constrained", "over-constrained", "DOF = X",
  or "conflict-free" from UI state — verified: `SketchScreen` sets
  diagnostics only from a real `sketch_solve` result and clears it on any
  edit; `SketchCanvas` renders through `kernelStatusLabel` /
  `kernelStatusDetail` / `kernelConflictSummary`.
- Missing kernel evidence stays indeterminate: optional TS fields with
  "absent = no evidence"; an unrecognised runtime status renders
  `INDETERMINATE — NO KERNEL VERDICT`; a non-computable residual travels as
  the documented `-1.0` sentinel and is rendered as "residual not computable",
  never as a number (JSON cannot carry NaN — this also removes a latent
  `null.toExponential()` crash).

## 7. Gate requirements (owner mandate §9) — each with its evidence

| # | Requirement | Evidence |
|---|---|---|
| 1 | DOF changes correctly as independent constraints are introduced | `d13_free_line_reports_four_dof` → `d13_horizontal_on_a_free_line_removes_one_dof` (rank 0→1, dof 4→3); `d13_concentric_removes_exactly_two_dof` (6→4); per-constraint D1.2 accounting tests |
| 2 | Redundant constraints do not falsely reduce DOF | `diagnostics_counts_redundant_constraints_once` (Wave B, still green); `d13_duplicate_on_a_fully_constrained_sketch_is_redundant_not_conflicting` (dof stays 0, redundancy VISIBLE) |
| 3 | Fully constrained known geometry reaches expected DOF/status | `d13_frozen_condition_rows_are_absorbed_not_over_constrained`, `d13_midpoint_fully_determines_the_point_on_a_pinned_segment`, gauge test's anchored half |
| 4 | Under-constrained geometry remains under-constrained | items B/D/E/F/H/L/M/O/P/Q of the plan's matrix, all asserting `UnderConstrained` with exact dof |
| 5 | Contradictory constraints distinguished from harmless redundancy | §4 item 1 tests, kernel + IPC |
| 6 | Set-level inconsistency beyond pairwise demonstrated | §5 tests, kernel + IPC |
| 7 | D1.1/D1.2 regressions remain green | full suites: kernel 897 (incl. all 66 D1.1/D1.2 sketch tests), frontend 999 (incl. `maps canvas clockwise to kernel ccw`), 0 failed |
| 8 | No NaN/degenerate input manufactures a valid status | `d13_nan_geometry_is_indeterminate_never_conflicting`, `d13_nan_dimension_is_indeterminate`, `d13_degenerate_axis_rows_are_inactive_not_redundant` |
| 9 | Kernel → IPC → frontend semantics identical | `d13_all_six_statuses_round_trip_through_serde` + `all_six_solver_statuses_round_trip_through_the_ipc_boundary` (stable snake_case tags) + the TS union/labels; the D1.3 evidence fields asserted present on the wire |

## 8. Files changed

**Kernel + tests (commit 1):**
- `crates/kernel/src/sketch/mod.rs` — `SolverStatus` +2 variants;
  `SolveResult` +3 evidence fields; `jacobian_rank` → `jacobian_evidence`
  (rank over ALL columns + active-row count + free-column rank);
  `unsatisfied_constraint_indices`; `LM_LAMBDA_CEILING`; non-finite guards at
  entry/in-loop/exit; classification rewrite; +25 `d13_*` tests.

**IPC + domain + UI + tests (commit 2):**
- `apps/desktop/src-tauri/src/commands/sketch.rs` — `SketchSolverStatus` +2
  variants; `SketchSolveOutput` +3 fields + residual sentinel; +7 IPC tests.
- `apps/desktop/src/domain/sketch.ts` — TS union +2 variants; optional
  evidence fields; label map (+2 cases + indeterminate default);
  `kernelStatusDetail` renders redundancy + set-level evidence + sentinel.
- `apps/desktop/src/components/engineering/SketchScreen.tsx` — residual
  sentinel never rendered as a number.
- `apps/desktop/src/domain/sketch.test.ts` — +7 rendering tests.

**Governance (commit 3):**
- `docs/governance/ZYLFORGE_WAVE_D1_3_SOLVER_SEMANTICS_PLAN_2026-10-05.md` (new)
- `docs/governance/ZYLFORGE_WAVE_D1_3_SOLVER_SEMANTICS_GATE_REPORT_2026-10-05.md` (this file)
- `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` (3 rows)

## 9. Worktree safety, stash, push status

- Owner dirty work preserved exactly as at authorization (40 entries,
  unstaged, untouched). Only D1.3 files were staged, per §8.
- `stash@{0}` re-verified: `23b8074535463a9b63217db96fbc841f3c292be2`.
- **Nothing was pushed.** No amend, rebase, reset, or clean. D1.2 commits and
  all governance history untouched.

## 10. Registry changes (owner mandate §11 vocabulary)

| Capability | Old | New | Why not higher |
|---|---|---|---|
| SKETCH-039 DOF computation | UI_WIRED | **TESTED** | No installed-release runtime journey was executed |
| SKETCH-040 Solver status | UI_WIRED | **TESTED** | same |
| SKETCH-041 Conflict identification | PARTIAL | **TESTED** | set-level remainder closed by D1.3 evidence; minimality of the unsatisfied set not claimed |

No RUNTIME_VERIFIED claim was made anywhere.

## 11. Final gate determination

**TESTED / COMPLETE for the D1.3 wave — recommended for owner review as
ACCEPTED**, on the strength of: all nine owner gate requirements demonstrated
with named automated evidence (§7); +32 Rust and +7 frontend tests fully
accounted against the D1.2-accepted reference; the full canonical suites
green (1030 / 999 / tsc 0); no historical test rewritten (the one mid-wave
retarget was resolved by fixing MY classification, preserving the accepted
expectation); and every truthful-semantics boundary (redundant/conflicting,
solver-failure/over-constrained, no-evidence/fully-constrained) enforced by
tests at the kernel, IPC, and rendering layers.

**Limitations of record:** statuses are TESTED, not RUNTIME_VERIFIED (no
installed-release runtime journey); unsatisfied-set evidence does not claim
minimality; redundancy-with-the-freeze is not reported as a count; solver
failure detection is damping-ceiling vs progress-heuristic — a genuinely
adversarial non-convergence could still be labelled `Conflicting` rather than
`NonConverged` (documented, not hidden).
