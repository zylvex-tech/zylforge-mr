# ZylForge Wave D1.3 — Solver Semantics Plan: Mathematical Contract

**Date:** 2026-10-05
**Wave:** D1.3 ONLY — SKETCH-039 (DOF computation), SKETCH-040 (solver/constraint
status), and the SKETCH-041 set-level remainder deferred from D1.2.
**Baseline:** `e17a16d` (D1.2 OWNER-ACCEPTED at its documented evidence level).
**Authorization:** D1.3 OPEN, per owner mandate 2026-10-05.

This document is the mathematical contract the implementation must satisfy. It is
written BEFORE implementation, per the owner's execution sequence.

---

## 1. Architecture investigation findings (the solver as it exists at `e17a16d`)

| Aspect | Existing reality in `crates/kernel/src/sketch/mod.rs` |
|---|---|
| Solver variables | 2 per `SketchPoint` (x, y), packed into one flat vector. Arcs/circles own NO variables of their own — a circle's radius IS its rim point's position; an arc's radius is DERIVED (`|start − centre|`). |
| Residual rows | One per pre-D1.2 constraint equation; TWO per D1.2 constraint (`ResidualRow::ConstraintPart`, `constraint_row_count`); one implicit `ArcWellFormed` row per arc (always on, never listed as a user constraint). Rows for unresolvable references evaluate to `0.0` — an INACTIVE row, not an error. |
| Jacobian | Finite differences, `epsilon = 1e-7`, built from the SAME rows the Newton steps use. |
| Rank | `jacobian_rank`: pivoted Gaussian elimination with relative pivot tolerance `scale·1e-7·√rows` (scale = max |J| entry), computed at the exit point, over FREE columns only (columns pinned by `FixPoint` are dropped). |
| Fixed variables | `FixPoint(p, x, y)` freezes both coordinates of `p`; frozen columns are excluded from the LM step and from the rank. `FixPoint` contributes NO residual row. |
| Convergence | `converged = max_residual < tolerance` at exit (or early exit). LM damping `lambda ∈ [1e-12, 1e12]`, ×10 on rejection, ÷10 on acceptance. |
| Status | `SolverStatus::{FullyConstrained, UnderConstrained{dof}, OverConstrained, Conflicting}` with `dof = (free − rank).max(0)`. |
| Serialization | `SolverStatus` is serde (`snake_case`); `SolveResult` itself is kernel-internal. IPC mirror `SketchSolverStatus` (internally tagged) in src-tauri; TS union `SketchSolverStatus` in `domain/sketch.ts`. |
| Persistence | Solve results are DERIVED evidence, never persisted; documents persist entities + constraints. No schema change is needed or made. |

### Findings that motivate D1.3 (each verified against the code at `e17a16d`)

1. **`OverConstrained` is unreachable dead code.** Rank is eliminated over FREE
   columns only, so `rank ≤ free` always, so the branch `else if rank > free →
   OverConstrained` can never fire. Every non-converged solve — genuine
   contradiction OR exhausted iterations — is labelled `Conflicting`. That
   collapses SOLVER FAILURE into CONFLICTING.
2. **Non-finite geometry manufactures a verdict.** NaN coordinates make every
   comparison false, so the solve runs its iterations, fails to converge, and is
   labelled `Conflicting` — a mathematical verdict manufactured from garbage
   input.
3. **Redundancy is invisible at the sketch level.** Rank counts independent
   equations (duplicates correctly remove one DOF — `diagnostics_counts_redundant_constraints_once`)
   but NOTHING reports that the constraint set contains dependent rows. A
   fully-constrained sketch plus a duplicate reports plain `FullyConstrained`.
   REDUNDANT is not distinguishable from its absence.
4. **Set-level inconsistency is undetectable** — the SKETCH-041 remainder. The
   D1.2 probe proves PAIRWISE facts only; three-way inconsistency (A, B, C
   pairwise satisfiable, jointly not) has no evidence path.
5. **Gauge freedoms are real and currently undocumented.** The solver's
   parametrization has no privileged frame: rigid-body modes (2 translations +
   1 rotation) are removed ONLY by coordinate-frame constraints (`FixPoint` is
   the only anchoring constraint in this solver). The reported DOF therefore
   INCLUDES gauge freedoms. This is honest and must be documented, not silently
   subtracted.
6. **Dependent constraint sets can arise without explicit duplicates.** Four
   H/V constraints on a closed quadrilateral have rank 3, not 4 (the fourth
   follows from the other three on a closed loop). Rank handles this correctly
   already; D1.3 makes it VISIBLE.

**Conclusion:** the existing solver already contains mathematically valid
information (Jacobian + rank) sufficient for truthful DOF and status. D1.3
extends and exposes it; NO architectural change is required. No stop condition
of §12 is triggered.

---

## 2. SKETCH-039 — the DOF definition (mathematical contract)

**Definition.** Let

- `n` = number of `SketchPoint`s ⇒ solver variables `2n`;
- `F` = the set of variables NOT frozen by a `FixPoint` (|F| = `free`);
- `R` = the residual rows: one per pre-D1.2 constraint equation, two per D1.2
  constraint, one `ArcWellFormed` row per arc;
- `J` = the finite-difference Jacobian of `R` at the exit point, over ALL `2n`
  columns;
- `rank_free` = rank of `J` restricted to columns `F`;
- `rank_all` = rank of `J` over all columns;
- `active` = number of rows whose max |J| entry exceeds the rank tolerance;
- `dof = max(0, free − rank_free)`.

**SKETCH-039 reports `dof`, with `rank_free`, `rank_all` and `active − rank_all`
(redundant rows) as accompanying evidence.**

This is emphatically NOT `variables − constraints`:

- rank, not row count, decides independence — a duplicate removes zero
  additional DOF (`diagnostics_counts_redundant_constraints_once`);
- inactive rows (dangling references, degenerate axes) have zero Jacobian rows,
  contribute nothing to rank, and therefore neither raise nor lower `dof` — the
  honest answer for a constraint that enforces nothing;
- the arc well-formedness row is a real equation and removes exactly one DOF per
  arc (D1.1 behaviour, preserved);
- a two-equation D1.2 constraint removes up to two DOF (`a_two_equation_d12_constraint_removes_two_degrees_of_freedom`, preserved).

**Distinct quantities, explicitly not conflated:**

| Quantity | Meaning | Reported as |
|---|---|---|
| Solver variables | `2n` coordinates | structural, not reported per solve |
| Residual-row count | equations authored (+ arc invariants) | `active`/redundant evidence |
| Independent constraint rank | `rank_free` (over free columns) | `rank` field |
| DOF | `free − rank_free` | `dof` |
| Redundant rows | `active − rank_all` dependent equations | `redundant_rows` |
| Geometric/gauge DOF | rigid-body modes included in `dof` | documented interpretation, below |

**Gauge ruling.** `dof` is the mechanical DOF of the sketch in the solver's
coordinate frame and INCLUDES rigid-body freedoms. A rectangle whose shape is
fully dimensioned but which has no `FixPoint` reports `dof = 3` (translation ×2,
rotation ×1). This is truthful: nothing in such a sketch pins it to the frame.
Gauge freedoms are removed the way the solver always removed them — by anchoring
constraints (`FixPoint`). The DOF number is never "corrected" to hide them.

**Numerical tolerances (one table, all named):**

| Tolerance | Value | Role |
|---|---|---|
| FD epsilon | `1e-7` | Jacobian differencing step |
| rank pivot tolerance | `max|J| · 1e-7 · √rows` | above FD noise (~`1e-9·scale`), below any real equation |
| `ARC_DEGENERATE_EPS` | `1e-12` | arc well-formedness floor |
| degenerate-line floor | `1e-12` | residual guards |
| `DIMENSION_VALUE_EPS` | `1e-9` | D1.2 conflict value comparison (unchanged) |
| solve tolerance | caller-supplied (default `1e-6`) | convergence + unsatisfied-row threshold |

**Stability statement.** The rank tolerance sits above the finite-difference
noise floor for CAD-scale coordinates (entries O(1..1e3)); determinism is
tested explicitly (regression matrix item V) by requiring identical
rank/dof/status across repeated analyses.

---

## 3. SKETCH-040 — the status taxonomy (mathematical contract)

Six states. Mathematically different states are never collapsed; redundancy is
EVIDENCE attached to a status rather than a status of its own, because
redundancy coexists with fully-constrained AND under-constrained systems and a
flat enum could not encode both combinations without losing information.

| Status | Condition | Reading |
|---|---|---|
| `fully_constrained` | converged ∧ `dof = 0` | consistent and completely determined (redundancy, if any, travels as `redundant_rows` evidence) |
| `under_constrained { dof }` | converged ∧ `dof > 0` | consistent, motion remains (redundancy travels as evidence here too) |
| `over_constrained` | ¬converged ∧ `rank_all > free` | more independent equations than the free variables plus the freeze can absorb, and the solve could NOT reconcile them (e.g. a `Distance` between two pinned points the pinned geometry violates). The infeasibility is carried by `converged = false`; the status names the structural cause. |
| `conflicting` | ¬converged ∧ `rank_all ≤ free` ∧ stalled | the LM damping hit its ceiling with residual above tolerance: the solver is STUCK at a non-solution. Pairwise causes are named by the D1.2 probe; set-level causes surface as `unsatisfied_constraints`. |
| `non_converged` | ¬converged ∧ `rank_all ≤ free` ∧ ¬stalled | iterations exhausted while the solver was still making progress — a SOLVER FAILURE, never reported as over-constrained or conflicting. |
| `indeterminate` | non-finite coordinates or residuals at entry/exit | no mathematical verdict is possible; NO EVIDENCE ≠ FULLY CONSTRAINED. |

**Freeze-absorption boundary (investigation finding, resolved).** The first
draft of this contract classified CONVERGED solves with `rank_all > free` as
over-constrained too. That is wrong for this solver: `FixPoint` is a hard
freeze, and rows that only condition frozen coordinates (an `EdgeHorizontal`
between two pinned points) legitimately raise `rank_all` — the accepted
Wave-B pinned rectangle (`3 FixPoints + 4 H/V`, `rank_all = 4 > free = 2`)
would be relabelled, breaking an accepted contract. The corrected boundary is
the one in the table above: converged overspecification keeps its DOF status
with redundancy as evidence; `over_constrained` is reserved for overspecification
the solve could not reconcile. Documented limitation: redundancy WITH THE
FREEZE (a constraint implied by the FixPoints) is not separable from other
active rows by rank evidence alone and is not reported as a count.

**The three non-collapses the owner mandated, as enforced rules:**

1. `REDUNDANT ≠ CONFLICTING` — redundant rows keep `dof` honest and carry a
   `redundant_rows` count with a CONVERGED solve; conflicting requires the
   solver to be stuck. A contradictory dimension pair is both (its two rows are
   dependent AND the system is stuck) — the status is `conflicting` and BOTH
   facts appear in the evidence, never only one.
2. `SOLVER FAILURE ≠ OVER-CONSTRAINED` — `non_converged` exists precisely so
   iterations-exhausted is never dressed up as a mathematical property of the
   constraint set.
3. `NO EVIDENCE ≠ FULLY CONSTRAINED` — `indeterminate` in the kernel for
   non-finite input; at the IPC/frontend layer, a MISSING field or an
   unrecognised status renders as indeterminate, never as a health claim.

**FixPoint double-pinning note.** Two `FixPoint`s on one point with different
coordinates are a D1.2-provable pairwise conflict (`ConflictingFix`); the solve
path pins last-wins. This stays a PROBE-level truth; the solver's freeze
mechanism is unchanged.

---

## 4. SKETCH-041 remainder — set-level inconsistency (mathematical contract)

Preserve the D1.2 pairwise proof system untouched (`probe_constraint`,
`probe_all`, `conflict_between`, typed `ConflictKind`). EXTEND it:

**Set-level evidence.** At solve exit, map residual rows back to their
constraints (rows are authored in constraint order; `constraint_row_count`
gives the mapping; arc rows are excluded). A constraint is UNSATISFIED when the
max |residual| over its rows exceeds the solve tolerance. `SolveResult` (and
the IPC output) carries `unsatisfied_constraints: Vec<usize>`.

**The three-way contract.** For constraints A, B, C that are individually and
pairwise satisfiable but jointly inconsistent, the system must report:

- `status = conflicting` (stuck above tolerance);
- `probe_all()` finds NO non-duplicate pair — no arbitrary pair is blamed;
- `unsatisfied_constraints` names the constraints unsatisfied at the best point
  found — the SET-level evidence.

The canonical instance is the triangle-inequality violation:
`Distance(p0,p1,10)`, `Distance(p1,p2,10)`, `Distance(p0,p2,30)`.

**What is NOT claimed:** minimality of the unsatisfied set (an
irreducible-inconsistent-subset computation is NP-hard in general and is NOT
attempted); global solver health beyond the classification above; any DOF claim
attached to a conflict.

---

## 5. IPC and frontend contract

- `SketchSolverStatus` (src-tauri) gains `NonConverged`, `Indeterminate` — the
  serde wire shape gains `"non_converged"` / `"indeterminate"` tags.
- `SketchSolveOutput` gains `rank: usize`, `redundant_rows: usize`,
  `unsatisfied_constraints: Vec<usize>` (always populated).
- TS `SketchSolverStatus` union extended; `SketchSolveResult` /
  `KernelSketchDiagnostics` gain OPTIONAL `rank?`, `redundant_rows?`,
  `unsatisfied_constraints?` — optional so a pre-D1.3 payload or a hand-built
  object is still typed, with "absent = no evidence" semantics.
- `kernelStatusLabel`: new statuses get labels; ANY unrecognised runtime status
  falls through to `INDETERMINATE — NO KERNEL VERDICT`.
- `kernelStatusDetail`: appends set-level evidence when present (jointly
  unsatisfied indices, no pairwise cause).
- The frontend computes NO status, NO DOF, and NO conflict verdicts locally.
  Existing rule re-verified: `SketchScreen`/`SketchCanvas` render IPC evidence
  only.

## 6. Regression matrix (owner-mandated A–W → tests)

Each item names its home. "new" = added in D1.3; "exists" = already green and
re-run.

| Item | Scenario | Test home |
|---|---|---|
| A | empty sketch | new — vacuously fully constrained, dof 0 |
| B | one free point | exists (`diagnostics_reports_dof_for_an_unconstrained_point`) |
| C | one fixed point | exists (`diagnostics_reports_fully_constrained_for_a_pinned_point`) |
| D | free line | new — UnderConstrained{4} |
| E | line, one endpoint fixed | new — UnderConstrained{2} |
| F | horizontal/vertical line constraints | new — EdgeHorizontal on free line → UnderConstrained{3} |
| G | fully constrained rectangle | exists (`diagnostics_reports_fully_constrained_for_the_pinned_rectangle`) |
| H | rectangle missing one independent constraint | new — UnderConstrained{1} |
| I | redundant duplicate constraint | exists + extended — `redundant_rows` evidence; and fully-constrained + duplicate stays FullyConstrained with redundancy visible (REDUNDANT ≠ CONFLICTING) |
| J | contradictory dimensions | exists + extended — Conflicting, dependent rows counted, both indices unsatisfied |
| K | three-way/set-level inconsistency | new — §4 contract, closes the SKETCH-041 remainder |
| L–O | D1.2 Concentric/Collinear/Midpoint/Symmetric | new DOF-accounting tests per constraint (2-equation rank evidence) |
| P | circle | new — fixed centre + radius → UnderConstrained{1} (rim angle free) |
| Q | arc with derived-radius invariant | new — invariant row removes exactly 1 DOF |
| R | D1.1 ccw/clockwise preservation | exists (frontend `maps canvas clockwise to kernel ccw…`) + full D1.1 suite re-run |
| S | degenerate geometry | new — zero-length symmetry axis leaves DOF unchanged; degenerate-arc refusal (exists) |
| T | dangling/invalid references | new — inactive row leaves DOF unchanged (pre-D1.2 variant); D1.2 refusal (exists) |
| U | non-finite values | new — NaN coordinate and NaN dimension → `indeterminate`, never a verdict |
| V | deterministic repeated analysis | new — two runs identical in rank/dof/status/redundant/unsatisfied |
| W | serialization/IPC round trip | new — all six statuses round-trip serde (kernel) and the IPC boundary (src-tauri) |

Plus the two gate-critical over-constrained cases: consistent (converged) and
inconsistent (not converged), and the gauge tests: 4 H/V on a closed quad →
dof 5 with one dependent row; shape-dimensioned rectangle without anchor →
dof 3.

## 7. Execution order

Plan (this document) → kernel foundation + kernel tests → IPC/domain contract →
minimal truthful UI labels → frontend/IPC tests → focused runs → full
regressions → registry → gate report → commits. No push. Owner work untouched.
