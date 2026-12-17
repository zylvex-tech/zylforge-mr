# Phase 1 - Assembly mate solver: design note

**Item:** Phase 1, work items 1-2 (mate library, solver diagnostics)
**Status of this increment:** solve taxonomy + rank evidence + conflict-set identification implemented; `Fixed`, `Lock` and `Concentric` added to the mate library (extension continues).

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
  (the assembly is never mutated).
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
- `Width { tab_a, tab_b, center }`: the center's projection on the tab axis sits
  at the midpoint (one scalar row `+d` on the center and `-d/2` on each tab).
  The correction moves the center first, else splits between free tabs.
- Interference broad phase: each component STEP blob is parsed **once** (was
  once per pair), placed in assembly space, and AABB-tested before the exact
  OCCT boolean. The AABB can only reject - it never confirms interference - and
  `InterferenceStats` records pairs examined / pruned / exact checks as
  evidence.

## Kernel / IPC / UI surfaces

Kernel only in this increment. IPC and UI exposure of `state`/`conflict_set`
belong to a later Phase 1 item, together with the mate library extension.

## Risks

- Rank-based OverConstrained cannot by itself distinguish a duplicate mate from
  a geometrically impossible closed loop; the verdict states the structural
  cause, and the conflict set names the mates involved.
- The solver enforces one scalar row per positional mate on component origins,
  so rotational DOF are not counted; `dof` is documented as translational.
- Removal-based diagnosis is O(n) trial solves - acceptable for typical
  assemblies, not for the 10,000-part target; it stays out of the solve path.

## Test plan

Taxonomy tests (one per state, each reachable by a real scenario), conflict-set
test for duplicate and independent-target conflicts, plus the existing assembly
suite as regression. `cargo test -p zylforge-kernel --lib assembly::` must stay
green.
