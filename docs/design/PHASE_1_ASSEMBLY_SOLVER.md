# Phase 1 - Assembly mate solver: design note

**Item:** Phase 1, work items 1-2 (mate library, solver diagnostics)
**Status of this increment:** all ten mate kinds now run the full plan → validate → approve → execute → persist → regenerate loop with UI authoring, and the MCP provenance encoder covers every operation in the union (22 arms were silently hashing to a prefix-only digest). Read-only diagnostics exposure (Tauri command + MCP tool) is next.

## Goal

Turn the existing assembly data model and simple iterative solver into a real
solver-driven assembly product path: a mate library over faces/edges/points/axes/
planes, a 3D rigid-body constraint solver with rank analysis and the six-state
taxonomy, flexible sub-assemblies, large-assembly performance, interference and
clearance, exploded views, extended BOM/mass properties, standard-part libraries,
persistence/undo/approvals/authorship, and STEP AP242 round trip.

## What exists today (measured)

`crates/kernel/src/assembly/mod.rs` (~103 KB with audit, B-rep overlap, history,
persistence): 5 mates (`Coincident`, `Parallel`, `Perpendicular`, `Distance`,
`Angle`), a Gauss-Seidel-style iterative solver (translation corrections plus a
normal-alignment pass), `positional_dof()` from the rank of translation rows, a
`unsupported` list for orientation mates without face normals, sub-assembly
grouping, mass properties, and a mate graph.

## This increment - diagnostics

- `AssemblySolveState`: the same six-state vocabulary as the sketcher
  (`FullyConstrained`, `UnderConstrained { dof }`, `OverConstrained`,
  `Conflicting`, `NonConverged`, `Indeterminate`) with assembly-specific
  semantics documented on each variant.
- `SolveResult` gains `state`, `conflicted_constraints` (mates still violated at
  the final placement) and `redundant_rows` (rows minus rank).
- `positional_dof()` and the taxonomy share one `positional_rows()` source, so a
  DOF count and its rank evidence cannot drift.
- `conflict_set()`: removal-based first-order conflict set (a mate whose removal
  lets the rest converge). This complements the residual list, because a
  sequential pass always satisfies the mate it applied last.
- Classification: `Indeterminate` when a mate could not be enforced or a
  residual is non-finite; converged solves are Fully/Under by DOF; failed solves
  are OverConstrained when the rows are linearly dependent, Conflicting when the
  normalised residual stalled without redundancy, NonConverged otherwise.
- Rotation-aware DOF: `rotational_dof` is 3 per free component minus the rank of
  the orientation rows. A direction-aligned mate (parallel/concentric, or an
  angle target at 0/π) contributes two rows at the solution because it removes
  two rotational DOF and leaves the spin; a non-singular scalar angle mate
  contributes one. The translational `dof` field keeps its contract, while
  `UnderConstrained { dof }` carries the SUM of both, and `FullyConstrained`
  requires both to be zero. A translation-only `Lock` therefore reports
  `UnderConstrained { dof: 3 }`, not a false "fully constrained".
- Simultaneous rotational refinement: after the sequential orientation pass, a
  damped least-squares step over all free components uses a NUMERICAL Jacobian
  (forward differences of the angular error under a small rotation). This is
  correct where the analytic `n_a × n_b` gradient vanishes (aligned normals),
  and a conflicting set settles at a compromise instead of oscillating with the
  last mate. The step is clamped to 0.5 rad and stops when it stops improving.

## Data model touched

`MateConstraint`, `SolveResult`, new `AssemblySolveState`. Serde defaults keep
older saved results readable (`state` defaults to `Indeterminate`, never to a
success claim).

### Mate library extension in this increment

| Mate | Enforced | Not enforced (named, never pretended) |
|---|---|---|
| `Fixed { component }` | The component is anchored for the solver and its translations leave the DOF rank (same effect as the component flag, but as a removable mate) | - |
| `Lock { face_a, face_b, offset_mm }` | All three translation axes (`origin_b = origin_a + offset`), three scalar rows for rank | Orientation |
| `Concentric { face_a, face_b }` | Normal alignment (the axis-direction half) | The positional half (axes on one line): `FaceRef` carries no cylindrical axis or radius yet |

`is_anchored()` is the single definition of "cannot move" shared by the solver,
the orientation pass and the DOF rank, so a `Fixed` mate and the component flag
can never disagree.

### Assembly composition in this increment

- `ComponentInstance::suppressed` (serde default false) - a suppressed
  component keeps its record and mates but is skipped by the positional and
  orientation passes, the DOF rank, the residual list, the unsupported list and
  the mass properties. `MateConstraint::component_ids()` is the one place that
  knows which components a mate names, used by all of those paths.
- `AssemblyModel::set_component_suppressed` and
  `AssemblyModel::replace_component_feature` (keeps id, placement and mates -
  mates name components, so they stay valid).
- Seed-driven component patterns: `ComponentPattern` with `Linear` and
  `Circular` kinds. Instances are real components
  (`${seed}#${pattern}#${i}`) marked with `PatternInstance`; `regenerate_patterns`
  re-derives them from the seed (so moving the seed moves them), adds missing
  ones, removes stale ones (and their mates) and applies per-instance
  suppression. `add_pattern`/`remove_pattern` own the lifecycle. Pattern
  parameters are part of the canonical document hash and are validated on
  persistence.
- Standard-parts library (`assembly::standard_parts`): ISO 261 coarse metric
  table (M3..M20), ISO 4014/4017 hex bolts, ISO 4032 hex nuts and ISO 7089
  plain washers. Geometry is BUILT by the kernel (hex = intersection of three
  strips centred before rotation; washer = bored cylinder; bolt = hex + shank),
  exported to STEP and re-loadable, with density from the real materials DB.
  Threads are represented by nominal diameter + pitch in the BOM, explicitly
  NOT modelled as helices. Unknown sizes/materials fail closed.
- Drag-with-constraints: `drag_component` places one component at the cursor
  target, temporarily anchors it and re-solves the mates, then restores its
  previous `fixed` flag - the standard CAD drag semantics.
- Exploded views: `ExplodedView` of keyframed `ExplosionStep`s;
  `exploded_positions(view, t)` interpolates per component and is render-only
  (the assembly is never mutated). `exploded_frames(view, frames)` samples the
  SAME interpolation at even t values, and `assembly_export_exploded_csv`
  writes those samples as CSV (one row per frame, one x/y/z triple per
  component; frames clamped to 2..1000). The preview and the file cannot
  disagree because both go through `exploded_positions`.
- `Symmetric { face_a, face_b, plane }`: B is mirrored into A about the plane
  (plane origin = point on the plane, plane normal from the FaceRef). Three
  scalar rows whose seed Jacobian is the mirror matrix `I - 2nn^T`; the plane
  is a fixed reference. Persistence validates all three face refs.
- Mass properties carry a **point-mass inertia tensor** about the centre of
  mass (`inertia_kg_mm2`), explicitly documented as excluding each body's own
  centroidal inertia (the kernel exposes no second moments). Volume, mass,
  centre of mass, BOM lines and the missing-volume/missing-density lists are
  unchanged, and suppressed components stay excluded.
- Component mirrors: `ComponentMirror { id, sources, plane_point_mm,
  plane_normal }` materialises reflected copies (`${source}#${mirror}#m`,
  marked `mirror_of`). The basis rows are reflected (handedness flips) and the
  origin is reflected as a point; `regenerate_mirrors` keeps copies following
  their source and removes stale ones. Parameters join the canonical hash and
  are validated on persistence.
- Rigid / flexible sub-assemblies: `SubAssembly.rigid` (serde default false -
  every older document keeps solving flexibly). A rigid group's components
  solve as ONE body: translations apply to every member, rotations orbit the
  body's origin centroid (a per-member rotation would tear it apart), the DOF
  columns are counted per body, and a fixed member anchors the whole body.
  Membership follows the tree (nested groups under a rigid one are rigid).
  Mates between two members of one body are frozen: they still contribute
  their residual so an unsatisfiable internal mate is reported (failed solve,
  named in `conflicted_constraints`) instead of silently "satisfied".
  `create_sub_assembly` carries `rigid` (canonical tag 61 appends one byte;
  the cross-language vectors were regenerated with both encoders updated).
- STEP AP242 assembly exchange (`assembly::step_assembly`): the XDE bridge
  writes a real product structure - one named component per part with its
  placement as a product location, root product named - and reads it back
  into (name, world placement, local solids). The kernel refuses to pair a
  file whose solid count differs from its component count (a multi-solid
  component cannot be matched to one name without guessing), and refuses an
  empty export. Kernel test: a two-part assembly round-trips names,
  placements and measured volume. `assembly_export_step` exposes the export,
  `assembly_preview_step` the read-only inspection (names, placements and
  measured per-component volumes) and `assembly_insert_step` the insertion
  into the session: geometry is staged through the isolated OCCT worker
  first (a parse failure touches nothing), then one body per component and
  one placed component per body are added together, with the assembly
  snapshotted into its history. Every component's `feature_id` names exactly
  one body - the invariant that keeps the two documents one assembly
  (pinned by a test).
- `Width { tab_a, tab_b, center }`: the center's projection on the tab axis sits
  at the midpoint (one scalar row `+d` on the center and `-d/2` on each tab).
  The correction moves the center first, else splits between free tabs.
- Interference broad phase: each component STEP blob is parsed **once** (was
  once per pair), placed in assembly space, and AABB-tested before the exact
  OCCT boolean. The AABB can only reject - it never confirms interference - and
  `InterferenceStats` records pairs examined / pruned / exact checks as
  evidence.

## This increment - plan / approval / IPC / UI exposure

The five Phase 1 mate kinds (`Fixed`, `Lock`, `Concentric`, `Symmetric`,
`Width`) are no longer kernel-only: each runs the same loop as the original
five mates.

- **Plan**: `PlannedOperation` variants `MateFixed`…`MateWidth` with canonical
  tags 64-68 (continuing past every tag in use; payloads are full-precision -
  `MateLock` offsets and every face ref hash exactly as approved).
- **Validate**: plan-time refusal before the approval dialog is drawn -
  component must exist, the two face refs must name different components, and
  every numeric payload must be finite (Symmetric's plane component may live on
  either of the two parts; Width checks its center the same way).
- **Feature model**: `FeatureKind` + `AuthoredParameters` variants; face refs
  live on the kind (regeneration reads them from there - parameters alone
  re-mated the wrong parts when ids shifted), while parameters carry the
  numeric payload the panel edits (`offset_x/y/z` for `Lock`). A `session_op`
  mapping returns `None` for mates: a mate is a real feature, not a transient
  session state.
- **Persistence**: `serde_v3` writes and schema-validates all five kinds; a
  saved-and-reopened mate replans to the SAME approval hash (test:
  `phase1_mates_round_trip_through_the_parameter_bridge_and_v3_document`).
- **Regeneration**: `feature_intent` maps each kind back to its operation;
  `MateLock` re-reads its offsets from the `offset_x/y/z` roles like
  `MateDistance` does for `distance_mm`.
- **Daemon + MCP registries**: `KNOWN_OPERATION_TAGS` and
  `PLANNED_OPERATION_TAGS` are 60/60/60 with the kernel (drift check green).
- **UI**: `AssemblyScreen` authors all ten types - Fixed grounds one component,
  Lock parses the offset, Symmetric picks plane component + face + normal
  (with the symmetric-normal warning), Width picks the center; the plan goes
  through the shared approve flow.
- **Provenance encoder fix (found while exposing mates)**: the MCP's
  `canonicalBytes` had NO arm for 22 union members - every assembly op plus
  `cut_extrude`, `sweep_spline`, `offset_face` and `bspline_solid` fell
  through the switch and hashed to the bare version prefix, so all of them
  shared ONE digest that matched no kernel plan. All 60 union members now have
  field-for-field arms, `AssemblyFaceRef` gained the `normal` the kernel
  binds into the hash, and 42 cross-language vectors are pinned in
  `plan::tests::mcp_canonical_hash_vectors_match{,_new_arms}` - update BOTH
  encoders together, never one.

## Kernel / IPC / UI surfaces

Mate authoring is fully exposed (kernel plan/validate → daemon gate → MCP
types → desktop UI, one tag list checked by `capability_drift_check.py`).

Read-only diagnostics exposure is in place across all three surfaces: the
Tauri `assembly_diagnostics` command, the daemon's `POST
/v1/assembly/diagnostics` (the daemon holds no assembly session, so the
document travels in the request body - a pure read-only function), and the MCP
tool `zylforge_assembly_diagnostics` (read-only; the offline mock bridge
answers `Indeterminate` with a note, never a fake solve). Each returns ONE
report - the six-state solve verdict (solved on a **clone**, so the session
assembly is never moved), the first-order conflict set (only computed for a
failed solve), interference (absent with an explicit reason when a component's
body is missing, never a fake "no interference"), mass properties and the mate
graph. The composition is the kernel's `AssemblyModel::diagnose`, tested
without any app handle: a conflicting assembly reports the failure state and
names both conflicting mates, and the input document is byte-identical
afterwards.

## Risks

- Rank-based OverConstrained cannot by itself distinguish a duplicate mate from
  a geometrically impossible closed loop; the verdict states the structural
  cause, and the conflict set names the mates involved.
- The solver enforces one scalar row per positional mate on component origins,
  so rotational DOF are not counted; `dof` is documented as translational.
- Removal-based diagnosis is O(n) trial solves - acceptable for typical
  assemblies, not for the 10,000-part target; it stays out of the solve path.

## Large-assembly performance (measured)

The 10,000-part limit is the persistence bound (`MAX_PERSISTED_COMPONENTS`);
the probe is `solve_scales_to_a_large_assembly` (ignored by default -
wall-clock assertions do not belong in CI). Hub assembly: one fixed base,
`n-1` parts, `n-1` distance mates, DEBUG build:

| n | mates | solve time | verdict |
|---|---|---|---|
| 1,000 | 999 | 51 ms | UnderConstrained, dof 1998 |
| 3,000 | 2,999 | 459 ms | UnderConstrained, dof 5998 |
| 10,000 | 9,999 | 5.2 s | UnderConstrained, dof 19998 |

Three changes made this tractable, each a real cost removed rather than a
threshold raised:

- **One component index per solve.** Face normals, activity checks and
  residual evaluation resolved component ids by scanning the component list -
  O(components) per mate, quadratic overall. The index map is built once and
  threaded through.
- **Sparse DOF rows.** A row touches at most a few components, but it was
  stored as a dense `dim`-wide vector: at 10,000 parts that is ~2.4 GB of
  zeros. Rows are now `(column, coefficient)` lists and `matrix_rank`
  eliminates through a column -> rows index, merging sorted rows.
- **Refinement columns only for parts in orientation mates.** The
  least-squares orientation step built a numerical Jacobian over EVERY free
  component; columns for parts in no orientation mate are identically zero and
  are now skipped.

Honest limit: the numbers are debug-build and hub-shaped. A long chain
propagates one link per sweep (Gauss-Seidel), so its sweep count tracks its
length - a sequence cost, not a defect, and the taxonomy reports it as
NonConverged when the cap is reached rather than claiming success.

## Test plan

Taxonomy tests (one per state, each reachable by a real scenario), conflict-set
test for duplicate and independent-target conflicts, plus the existing assembly
suite as regression. `cargo test -p zylforge-kernel --lib assembly::` must stay
green.

Exposure increment: plan/validate/serde/regen tests per new mate kind
(`phase1_mates_record_their_constraints`, `phase1_mates_reject_unknown_components`,
`phase1_mate_plans_survive_json_round_trip`,
`phase1_mates_validate_like_the_original_five`,
`phase1_mates_round_trip_through_the_parameter_bridge_and_v3_document`,
`new_mate_variants_round_trip_through_serde` with Symmetric + Width), the
60-tag drift check, and the 42 pinned cross-language provenance vectors.
