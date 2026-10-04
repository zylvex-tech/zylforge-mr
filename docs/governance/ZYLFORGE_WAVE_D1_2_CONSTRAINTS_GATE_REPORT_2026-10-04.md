# ZylForge Wave D1.2 — Constraints + Conflict/Inference UX: Gate Report

**Date:** 2026-10-04 (authored); verification runs completed 2026-10-05.
**Scope delivered:** D1.2 ONLY — SKETCH-035 (Concentric), SKETCH-036 (Collinear),
SKETCH-037 (Midpoint), SKETCH-038 (Symmetric), SKETCH-041 (Conflict
identification), SKETCH-042 (Constraint inference), SKETCH-043 (Conflict
prevention UI).
**Baseline commit:** `aa7e71d` (OWNER_RATIFIED Q2 ruling; parent chain
`5871e06 → bf1f3da → be197d3 → 1d179e3 → aa7e71d` — untouched, unamended).
**Implementation commits:**
- `a8cdb66` — kernel: the four D1.2 constraints + provable conflict identification (parent `aa7e71d`)
- `8433ace` — IPC/domain/canvas: probe command, inference, prevention UX (parent `a8cdb66`)
- this commit — D1.2 focused tests (frontend + one kernel test hygiene fix), registry rows, and this gate report

**D1.1 was not reopened.** The accepted D1.1 arc representation
`{id, center, start, end, ccw}` and the mapping `canvas.clockwise == !kernel.ccw`
are preserved and regression-tested (§6).
**Out-of-scope work performed: none.** SKETCH-039/040 (D1.3), SKETCH-014..021
(D1.4), D1.5/D1.6, splines, mirror, website, and unrelated CAD were not touched.

---

## 1. Commands executed and regression totals (all run to completion, no assumed green)

| # | Command (cwd) | Exit code | Result |
|---|---|---|---|
| 1 | `cargo test --workspace --locked` (repo root) | 0 | **998 passed / 0 failed** |
| 2 | `node ./node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false` (apps/desktop) | 0 | **992 passed / 106 files / 0 failed** |
| 3 | `npx tsc --noEmit` (apps/desktop) | 0 | clean |
| 4 | Focused: vitest on `src/domain/sketch.test.ts src/components/engineering/SketchCanvas.test.tsx src/domain/sketchConflictPrevention.test.ts src/domain/sketchInference.test.ts` | 0 | **126 passed / 4 files / 0 failed** |

Workspace breakdown for run 1:

| Test target | Result |
|---|---|
| `zylforge_daemon` unittests | 6 passed / 0 failed |
| `zylforge_desktop` unittests (src-tauri) | **91 passed** / 0 failed |
| `zylforge_kernel` lib unittests | **872 passed** / 0 failed |
| `zylforge_step_parser` | 0 passed / 0 failed |
| `session` (integration) | 11 passed / 0 failed |
| `worker_protocol` (integration) | 1 passed / 0 failed |
| `zylforge_verify` unittests | 17 passed / 0 failed |
| `zylforge_kernel` doc-tests | 0 passed / 0 failed |
| **Total** | **998 passed / 0 failed, EXITCODE=0** |

### Arithmetic against the accepted pre-D1.2 reference (955 / 903 / tsc 0)

**Rust: 955 → 998 (+43), fully accounted:**
- kernel lib 842 → **872** (+30 — the sketch module alone went 36 → 66 `#[test]`s)
- src-tauri desktop 78 → **91** (+13 — `apps/desktop/src-tauri/src/commands/sketch.rs` went 4 → 17 `#[test]`s)
- all other targets byte-identical (6 / 0 / 11 / 1 / 17 / 0)

**Frontend: 903 / 104 files → 992 / 106 files (+89 tests, +2 files), fully accounted:**
- `src/domain/sketchInference.test.ts` **new file, +46 tests**
- `src/domain/sketchConflictPrevention.test.ts` **new file, +26 tests**
- `src/domain/sketch.test.ts` 31 → 40 (+9)
- `src/components/engineering/SketchCanvas.test.tsx` 6 → 14 (+8)
- 46 + 26 + 9 + 8 = 89 ✓; files 104 + 2 = 106 ✓

**No pre-existing test was weakened, deleted, skipped, or rewritten to obtain
green.** The one kernel test-line change in this commit
(`midpoint_rejects_a_segment_with_a_missing_endpoint`: `let mut solver` →
`let solver`) removes an unused mutability binding; the assertion set is
untouched. One D1.1-era assertion about WHERE least-squares parks a symmetric
pair was corrected **during `a8cdb66` development by its own author** (a test
had asserted the points land ON the axis; a symmetric pair is a one-parameter
family and least squares picks the minimum-norm member) — the replacement
asserts the exact reflection identity plus that the solve moved the points,
which is a strictly stronger claim. This is recorded in the `a8cdb66` commit
message.

> Feature-unification note (same as D1.1): the kernel lib reports 872 under
> `--workspace` because `apps/desktop/src-tauri` enables `cloud-http`. All
> before/after figures here are same-command.

---

## 2. Files changed

**Commit `a8cdb66` (kernel):**
- `crates/kernel/src/sketch/mod.rs` (+1478 / −9) — and nothing else

**Commit `8433ace` (IPC / domain / canvas):**
- `apps/desktop/src-tauri/src/commands/sketch.rs` (+491)
- `apps/desktop/src-tauri/src/main.rs` (+15 — command registration)
- `apps/desktop/src/components/engineering/SketchCanvas.tsx` (+313)
- `apps/desktop/src/domain/sketch.ts` (+267)
- `apps/desktop/src/domain/sketchConflictPrevention.ts` (+437, new)
- `apps/desktop/src/domain/sketchInference.ts` (+994, new)

**This commit (tests / registry / evidence):**
- `apps/desktop/src/domain/sketchInference.test.ts` (new, 629 lines, 46 tests)
- `apps/desktop/src/domain/sketchConflictPrevention.test.ts` (new, 472 lines, 26 tests)
- `apps/desktop/src/domain/sketch.test.ts` (+184)
- `apps/desktop/src/components/engineering/SketchCanvas.test.tsx` (+207)
- `crates/kernel/src/sketch/mod.rs` (1-line unused-mut hygiene fix in a test)
- `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` (7 rows, §9)
- `docs/governance/ZYLFORGE_WAVE_D1_2_CONSTRAINTS_GATE_REPORT_2026-10-04.md` (this file)

---

## 3. Capability-by-capability evidence

Implementation uses the EXISTING sketch constraint architecture — one solver,
one `SketchConstraint` enum, one residual-row vector. No second solver, no
parallel constraint system, no schema change. Every D1.2 constraint is a
TWO-equation condition expanded into `ResidualRow::ConstraintPart` rows
(`constraint_row_count` returns 2 for exactly the four D1.2 variants and 1 for
everything else), so `total_row_count` leaves every pre-D1.2 residual vector,
Jacobian rank, and DOF byte-identical — proven by
`pre_d12_dof_accounting_is_unchanged`.

### SKETCH-035 Concentric — TESTED
- Two residual rows: `cx_a − cx_b = 0`, `cy_a − cy_b = 0`.
- Resolves both entities through the D1.1 `round_geometry` lookup, so
  circle↔circle, arc↔arc, and circle↔arc are all legitimate.
- Arc derived-radius behaviour untouched:
  `concentric_spans_circle_and_arc_without_disturbing_the_derived_radius`.
- Invalid combinations fail truthfully: a line entity is refused as
  `NotARoundEntity`, an unknown id as `UnknownEdge`, self-pairing as
  `DegenerateScope` (`concentric_rejects_a_line_and_an_unknown_edge`).
- Round-trip: `d12_constraints_round_trip_through_serde` (kernel serde) +
  `every_d12_constraint_round_trips_through_the_ipc_boundary` (src-tauri).

### SKETCH-036 Collinear — TESTED
- Two SIGNED-distance rows: each endpoint of the second segment against the
  first segment's INFINITE line. Signed (not `abs`) so the residual is smooth
  through zero; infinite (not segment-bounded) so legitimate collinear points
  outside the first segment are not rejected.
- `collinear_pulls_both_endpoints_onto_the_first_segments_line`;
  `collinear_handles_a_vertical_reference_segment` (no numerical special case);
  `collinear_is_deterministic_across_repeated_solves`.
- A circle is refused as `NotALineEntity`; an unknown id as `UnknownEdge`.

### SKETCH-037 Midpoint — TESTED
- Two rows: `px − (sx+ex)/2 = 0`, `py − (sy+ey)/2 = 0` — pins BOTH axes. The
  dominant-component trick used by `Coincident` was deliberately rejected: a
  midpoint that pinned only one axis would be a coincidence constraint lying
  about its own semantics.
- `(s+e)/2` is commutative, so endpoint-order invariance is a property of the
  mathematics: `midpoint_is_invariant_to_reversing_the_segment_endpoints`.
- A segment with a missing endpoint is refused as `DanglingEdge` (not merely
  "unknown") — `midpoint_rejects_a_segment_with_a_missing_endpoint`.
- No hidden coordinate snap: the constraint is persisted in the document and
  re-enforced by the solver on every solve.

### SKETCH-038 Symmetric — TESTED
- Two rows about the INFINITE line through an axis segment: equal coordinate
  ALONG the normalised axis, equal-and-opposite ACROSS it.
- Point-about-a-line symmetry only. This is NOT a general mirror feature —
  `d12_added_exactly_four_constraints_and_no_mirror_feature` proves the enum
  grew by exactly the four variants and no SKETCH-018 (D1.4) capability.
- A degenerate axis (zero-length direction) yields an inactive row, never a NaN.
- `symmetric_reflects_two_points_across_the_axis_line`;
  `symmetric_reflects_about_a_diagonal_axis`;
  `symmetric_rejects_invalid_combinations`.

### SKETCH-041 Conflict identification — PARTIAL (by design; see §5)
- `probe_constraint(candidate)` names the conflicting pair BEFORE commit;
  `probe_all()` names every pair already present. Evidence is stable: constraint
  INDICES (the candidate's would-be index is `constraints.len()`) plus
  `constraint_type_name` strings — machine-usable, not prose-only.
- `ConflictKind`: `ConflictingFix` (two FixPoints on one point, different
  coordinates), `ConflictingDimension` (same measured quantity, different
  values, over Distance/Radius/Diameter/Angle with canonical pair ordering;
  Radius(e,r) vs Diameter(e,d) with `d ≠ 2r`), `ConflictingOrientation`
  (edge both horizontal and vertical; pair both parallel and perpendicular),
  and `Duplicate` (structural `PartialEq` on the whole enum — adding a variant
  later cannot silently escape duplicate detection, the compiler points at the
  match).
- **GATE REQUIREMENT "conflict pair named": SATISFIED.**
  `two_contradictory_distances_name_the_conflicting_pair` and
  `a_conflicting_candidate_is_blocked_and_names_its_pair` (IPC) prove the pair
  is identified deterministically from the constraints alone.
- Every finding is a PROOF, not a heuristic: nothing consults the Jacobian,
  residual, or DOF. `DIMENSION_VALUE_EPS = 1e-9` bands value comparison;
  non-finite values can never manufacture a finding
  (`non_finite_values_never_produce_a_conflict_finding`).
- The IPC command `sketch_probe_constraint` returns
  `ConflictVerdict{Allow|Redundant|Blocked}` with the pairs and any typed
  violation, runs NO solve, and reports NO DOF
  (`the_probe_reports_no_degrees_of_freedom` asserts the JSON contains neither
  `dof` nor `under_constrained`). No global solver-health claim exists anywhere.

### SKETCH-042 Constraint inference — TESTED
- `apps/desktop/src/domain/sketchInference.ts`: inference MEASURES the actual
  geometry — there is no hard-coded "rectangle complete" flag and no UI-only
  simulation. Every proposal carries
  `{constraintType, measured, tolerance, unit, basis, entities}`; every skip is
  a `DeclinedInference` with a reason. Inference never mutates geometry —
  constraints are proposals the kernel enforces.
- **GATE REQUIREMENT "auto-constraint on rectangle": SATISFIED.**
  `addCornerRectangleWithEvidence` returns `{doc, inference}` and
  `infers exactly the four orientations plus two dimensions for a real
  rectangle` proves a real rectangle journey infers 2× horizontal, 2× vertical
  and 2 dimension constraints from measured geometry. A quadrilateral with all
  irregular edges infers NOTHING (`infers nothing from a quadrilateral whose
  edges are ALL irregular`).
- Thresholds are named, inspectable inputs, not buried literals:
  `DEFAULT_INFERENCE_TOLERANCE_MM = 1e-3` (overridable — one test raises it to
  1e-2 and the same geometry is then accepted), `INFERENCE_DEGENERATE_EPS =
  1e-12`, `DIMENSION_DUPLICATE_EPS = 1e-9` (mirrors the kernel's
  `DIMENSION_VALUE_EPS` so frontend and solver agree on "same dimension").
- Each inferred constraint must be able to fail on its own: parallel is
  declined when either segment is already axis-aligned or when the pair is also
  collinear; the parallel tolerance is a length converted to an angular
  deviation at the shorter segment, not a hidden second angular tolerance.
- No DOF semantics were implemented; no spline inference exists (§7).

### SKETCH-043 Conflict prevention UI — TESTED
- `apps/desktop/src/domain/sketchConflictPrevention.ts` + `SketchCanvas.tsx`.
  THREE outcomes, not two: `applied | refused | indeterminate`. `indeterminate`
  exists so "the kernel gave no evidence" can never be reported as success; the
  canvas renders it as a warning (amber wording and colour, asserted in tests),
  never with the applied styling.
- `decideFromProbe` is PURE — the refusal policy is testable exhaustively
  without a mock standing in for the kernel. The document is mutated in the
  `applied` branch and NOWHERE ELSE, so applied-and-refused is unrepresentable.
- NO banner renders when there is no outcome: a reassuring "no conflicts" that
  nobody checked is the failure mode this closes (asserted).
- Where the kernel discovers the conflict during application, the REAL result
  travels back: typed rejections arrive as JSON inside the existing
  `Result<_, String>` channel behind the `SKETCH_CONSTRAINT_REJECTED:` prefix;
  `parseConstraintRejection` returns null for anything that is not a rejection,
  so an unrelated failure is never converted into a constraint problem or a
  generic success.
- `toProbeCandidate` reuses `canvasDocToSolveRequest`'s own `pointIds`/`edgeIds`
  maps because the bridge skips a degenerate arc WITHOUT consuming an EdgeId —
  a hand-rolled counter would bind the constraint to the wrong entity (proven
  by a test with a Concentric candidate behind a degenerate arc).
- `reportSolveConflicts` distinguishes `conflicts: []` (proved no conflicting
  pair) from an ABSENT `conflicts` field (no evidence — a pre-D1.2 backend) and
  never promises the sketch is sound (that claim is D1.3's).
- No fake DOF values anywhere in the UI path.

---

## 4. Persistence / replay

- Kernel: `d12_constraints_round_trip_through_serde` proves all four D1.2
  constraints survive serde (the document persistence path).
- IPC: `every_d12_constraint_round_trips_through_the_ipc_boundary` proves no
  constraint is silently lost crossing the Tauri boundary.
- Solver: a D1.2 constraint with a dangling reference is refused with typed
  evidence over IPC
  (`a_d12_constraint_with_a_dangling_reference_is_refused_with_typed_evidence`).
- `solve_sketch` validates ONLY the four D1.2 variants: pre-D1.2 callers relied
  on dangling-reference tolerance, and validating them retroactively would
  reject already-accepted documents — i.e. reopen D1.1 from outside D1.1.

---

## 5. D1.3 boundary and dependencies (strict)

**Not claimed anywhere in D1.2:** whole-sketch DOF = 0, global solver status,
complete over/under-constrained classification, a generalized conflict graph.
The probe command structurally cannot report DOF (§3, SKETCH-041). The raw
gauge-DOF finding was not "fixed" and no historical test was altered to make a
new expectation pass.

**Recorded D1.3 dependencies (BLOCKED_PENDING_D1.3):**
1. Set-level conflict identification — three-way or higher-set inconsistency
   (e.g. A+B+C jointly unsatisfiable while all pairwise consistent) and
   tangent-vs-radius fights need global constraint-set classification, which is
   SKETCH-039/040 semantics. `probe_*` proves PAIRWISE facts only and says so.
2. SKETCH-041 registry status is therefore PARTIAL, not TESTED — the limitation
   is stated in the registry row rather than overstated.

No D1.3 semantics were implemented. The D1.3 question remains open.

---

## 6. Arc-path evidence (D1.1 preserved) — verified from tests, not assumed

- `d11_arc_behaviour_survives_alongside_d12_constraints` (kernel): D1.1 arc
  solves still pass with D1.2 constraints present in the same sketch.
- `concentric_spans_circle_and_arc_without_disturbing_the_derived_radius`:
  the derived-radius invariant `|start − centre| == |end − centre|` (the
  always-on `ArcWellFormed` row) is untouched by a concentric constraint.
- ccw/clockwise mapping regression (frontend,
  `src/domain/sketch.test.ts` → "maps canvas clockwise to kernel ccw at the
  conversion boundary"): `canvas.clockwise == !kernel.ccw` holds both
  directions for `clockwise ∈ {false, true}`. Still green in the 992-test run.
- Solving does not corrupt ccw arc semantics: `SketchArc.ccw` is stored data
  no D1.2 residual reads or writes; the sweep remains derived
  (`SketchArc::sweep_angle`).

## 7. Spline blocker evidence — unchanged and explicit

- SKETCH-009 (Spline) was NOT implemented.
- Inference declines splines EXPLICITLY and names SKETCH-009
  (`declines a SPLINE and names SKETCH-009`), and concentric inference
  declines a spline rather than inventing round-geometry for it.
- No spline-dependent constraint was built. The old blanket "arcs are blocked"
  position is NOT carried forward: the arc path above is verified.
- Split stated for the record: **verified arc-supported path** = all of §3 and
  §6; **blocked spline-dependent path** = spline tangency/geometry of any kind,
  BLOCKED_PENDING_SKETCH_009.

---

## 8. Truthfulness checks mandated by the authorization

- No UI-only simulation: every UI verdict originates in the kernel and crosses
  IPC as typed evidence (§3, SKETCH-043).
- No hard-coded demo result: inference measures geometry; the all-irregular
  quadrilateral test proves it can return nothing.
- No fake success state: `indeterminate` exists precisely so missing evidence
  is never success; kernel rejections surface as rejections.
- No geometry mutation masquerading as a constraint: all four constraints are
  persistent residual rows in the one solver; `add_constraint` remains
  deliberately dumb so callers construct intermediate states in tests, while
  `validate_constraint` + `probe_constraint` gate the user-facing path.
- Invalid references fail truthfully: typed `ConstraintViolation` variants
  (`UnknownPoint`, `UnknownEdge`, `DanglingEdge`, `NotALineEntity`,
  `NotARoundEntity`, `NonFiniteValue`, `DegenerateScope`), refused BEFORE a
  solve is allowed to run, over IPC as well.
- Degenerate geometry handled deliberately: zero-length axis / segment →
  inactive row, never NaN; degenerate arc → skipped by the bridge without
  consuming an EdgeId; self-reference → `DegenerateScope`.

---

## 9. Registry changes

`docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` — 7 rows
updated, from `NOT_IMPLEMENTED` to the strongest status actually demonstrated
under the registry's established semantics:

| Capability | Old | New | Why not higher |
|---|---|---|---|
| SKETCH-035 Concentric | NOT_IMPLEMENTED | **TESTED** | No RUNTIME_VERIFIED journey on an installed release build was executed |
| SKETCH-036 Collinear | NOT_IMPLEMENTED | **TESTED** | same |
| SKETCH-037 Midpoint | NOT_IMPLEMENTED | **TESTED** | same |
| SKETCH-038 Symmetric | NOT_IMPLEMENTED | **TESTED** | same |
| SKETCH-041 Conflict identification | NOT_IMPLEMENTED | **PARTIAL** | Pairwise-provable conflicts delivered; set-level conflicts BLOCKED_PENDING_D1.3 (§5) |
| SKETCH-042 Constraint inference | NOT_IMPLEMENTED | **TESTED** | same as 035..038 |
| SKETCH-043 Conflict prevention UI | NOT_IMPLEMENTED | **TESTED** | banner/applier wired in SketchCanvas but no owner screen yet drives a live probe end-to-end; no installed-release observation |

No row was promoted beyond its evidence; no RUNTIME_VERIFIED claim was made.

---

## 10. Remaining limitations

1. SKETCH-041 set-level remainder — BLOCKED_PENDING_D1.3 (§5).
2. No RUNTIME_VERIFIED status anywhere in D1.2: there was no installed-release
   app observation and no owner-driven runtime journey. The authoritative
   evidence is the automated suites in §1.
3. No routed toolbar buttons for the four new constraints: authoring flows
   through the existing `onApplyConstraint` path and the rectangle tool; this
   matches the D1.2 scope (solver-trustworthy foundation, not more buttons).
4. Tangent auto-inference is NOT implemented (tangency exists as
   SKETCH-025/026; auto-inferring it was deferred to avoid scope creep).
5. Frontend ownership: the banner renders real kernel evidence but no owner
   screen yet drives a live probe end-to-end in the running product shell.

---

## 11. Worktree safety, stash, push status

- **Owner dirty work preserved:** at authorization there were 40 unrelated
  dirty entries (5 modified website files + 35 untracked). All 40 remain in the
  working tree, unstaged, unmodified, un-deleted, un-stashed. Only the 7
  D1.2-related entries listed in §2 (this commit's file list) were staged.
- **stash@{0} verified intact:** `23b8074535463a9b63217db96fbc841f3c292be2`
  ("WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync
  commands") — re-verified immediately before this report.
- **Nothing was pushed.** `main` is **ahead 6 / behind 0** of `origin/main`
  (6 = `be197d3`, `1d179e3`, `aa7e71d`, `a8cdb66`, `8433ace`, this commit).
  No `git push`, no force-anything, no amend of historical governance commits.
- No stash, reset, rebase, or clean was performed.

---

## 12. Final gate determination

**PARTIALLY_ACCEPTED** — evidence-based, for owner ruling.

- The two canonical D1.2 gate requirements are **satisfied**: a conflicting
  pair is NAMED deterministically (SKETCH-041, §3) and a rectangle creation
  journey infers its constraints from measured geometry (SKETCH-042, §3).
- All four constraints are implemented with truthful two-equation semantics in
  the existing solver, tested positive and negative, round-trip-preserving,
  with D1.1 arc behaviour and the ccw mapping regression-proven intact (§6).
- The wave is not labeled fully ACCEPTED because exactly one of the seven
  capabilities — SKETCH-041 — is PARTIAL by its own recorded evidence: its
  set-level remainder is BLOCKED_PENDING_D1.3, and no capability in this wave
  carries RUNTIME_VERIFIED (no installed-release runtime journey was executed).
  The registry (§9) states both limitations rather than overstating them.

**Blocked on nothing for D1.3 to open** — D1.3 (SKETCH-039/040 DOF computation
and solver status) is the next wave and owns the recorded remainder.
