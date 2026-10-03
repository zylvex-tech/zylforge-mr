# ZylForge Wave D1 — Advanced Sketching: Reconnaissance & Execution Plan

**Status:** GOVERNING PROPOSAL · 2026-10-02 · **Baseline:** `5871e06409a99a551a15e7dea328342091a0185c` (D0 ACCEPTED, remotely checkpointed, 0/0)
**Evidence ladder:** `PLANNED → IMPLEMENTED → TESTED → UI_WIRED → RUNTIME_VERIFIED → EVIDENCE_RECORDED → ACCEPTED` (non-collapsible, per governance).
**This pass is reconnaissance only. No production implementation. No commits. STOP for owner review before implementation.**

---

## 1. Architecture map (as found, from source — not filenames)

```
SketchScreen.tsx (/engineering/sketch, UI_WIRED via go.sketch D0 fix)
  └─ SketchCanvas.tsx (1565 lines — drawing surface, imperative document model)
       ├─ SketchTool: select|point|line|rectangle|arc|circle|spline|dimension|trim|extend
       ├─ SketchDocument { points, segments(line|arc|circle|spline), constraints }
       ├─ UI constraints: horizontal|vertical|coincident|tangent|parallel|
       │   perpendicular|fix_point  (7 UI-applicable)
       └─ onChange → SketchContext (currentSketch)
  └─ Solve button → domain/sketch.ts canvasDocToSolveRequest()
       ├─ lines + circles → SketchSolveRequest (kernel schema)
       ├─ arcs/splines → unsupported[] (honest degradation)
       └─ invoke("solve_sketch") → commands/sketch.rs → kernel SketchSolver
            └─ Newton-Raphson + Levenberg-Marquardt, finite-difference Jacobian
            └─ SolveResult { converged, iterations, max_residual,
               dof (Jacobian rank evidence), status:
               FullyConstrained|UnderConstrained{dof}|OverConstrained|Conflicting }
       └─ kernel diagnostics rendered authoritatively in SketchScreen
  └─ sketchToProfile() (domain/modelling.ts) — closed outline → ExtrudeProfile
       profile bridge (ModellingPanel profile-shape "sketch" option)
  └─ Persistence: SketchDocument serialized into the project envelope `sketch`
       field (save/reopen verified in D0 chain; malformed sketch refused
       honestly, stale sketch cleared)
  └─ Undo/Redo: NOT integrated (sketch edits bypass plan::undo — D0 capture is
       geometry-document/model-scoped, not canvas-document-scoped)
```

## 2. Capability census & evidence states

### 2.1 Kernel entities (SketchSolver native)
| Entity | State | Notes |
|---|---|---|
| Point | TESTED | `SketchPoint` |
| Line segment | TESTED | `SketchEdge` |
| Circle (center + rim) | TESTED | `SketchCircle`, radius/diameter constraints geometry-aware |
| Arc | NOT_IMPLEMENTED (kernel) | UI can *draw* arcs but `canvasDocToSolveRequest` cannot solve them |
| Spline/B-spline | NOT_IMPLEMENTED (kernel) | canvas draws; solver has no representation |
| Conic / slot / ellipse / text / equation curve | NOT_IMPLEMENTED | registry SKETCH-007..012 |

### 2.2 Constraints (15 kernel / 7 UI)
| Constraint | Kernel | UI | Registry |
|---|---|---|---|
| Horizontal (point + edge variants) | TESTED | UI_WIRED | SKETCH-022/023 |
| Vertical | TESTED | UI_WIRED | SKETCH-023 |
| Coincident | TESTED | UI_WIRED | SKETCH-024 |
| Tangent (external, geometry-aware) | TESTED | UI_WIRED | SKETCH-025 |
| Internal tangent | TESTED | UI_WIRED | SKETCH-026 |
| Parallel | TESTED | UI_WIRED | SKETCH-027 |
| Perpendicular | TESTED | UI_WIRED | SKETCH-028 |
| Distance (point-point) | TESTED | UI_WIRED | SKETCH-029 |
| Equal length | TESTED | none | TESTED (SKETCH-030) |
| Fix point | TESTED | UI_WIRED | SKETCH-031 |
| Angle | TESTED | UI_WIRED | SKETCH-032 |
| Radius | TESTED | UI_WIRED | SKETCH-033 |
| Diameter | TESTED | UI_WIRED | SKETCH-034 |
| Concentric / Collinear / Midpoint / Symmetric | NOT_IMPLEMENTED | — | SKETCH-035..038 (D1.2) |

### 2.3 Solver diagnostics
| Capability | State | Notes |
|---|---|---|
| Jacobian-rank DOF | TESTED + displayed | `dof: i64` from rank of the same Jacobian Newton uses |
| Fully/Under/Over/Conflicting | TESTED + displayed | numeric evidence, not constraint counting |
| Redundant constraint counting | TESTED | counts once in DOF |
| Conflicting-constraint identification (named pair) | NOT_IMPLEMENTED | D1.2 |
| Auto constraint inference | NOT_IMPLEMENTED | D1.2 |
| Conflict prevention at authoring | NOT_IMPLEMENTED | D1.2 |

### 2.4 Editing & references
| Capability | State |
|---|---|
| Trim / Extend (UI tools exist) | PARTIAL — canvas tools present; solver-aware editing NOT verified |
| Split / Offset / Mirror / Move/Rotate/Scale/Copy / Stretch / Sketch fillet / chamfer / patterns | NOT_IMPLEMENTED (D1.4) |
| Projected / intersection / external geometry | NOT_IMPLEMENTED (D1.5) |

### 2.5 Persistence & downstream
| Capability | State |
|---|---|
| SketchDocument in project envelope | TESTED (round-trip; malformed refused; runtime-verified save path inherits D0) |
| Sketch → ExtrudeProfile bridge | TESTED (`sketchToProfile`, closed outline → profile; ModellingPanel "sketch" option) |
| Sketch DOF/status UI display | UI_WIRED (SketchScreen renders kernel diagnostics) |
| Sketch undo/redo | NOT_IMPLEMENTED |

## 3. Architecture assessment (10 questions)

1. **Entity identity model:** string IDs in canvas document; positional `PointId(usize)`/`EdgeId(usize)` in kernel — **indices, not stable identity**. The canvas→kernel mapping is rebuilt per solve. Risk: D1.5 persistent references need a stable-ID strategy (string IDs preserved end-to-end, kernel map rebuilt deterministically — viable without replacement).
2. **Constraint representation:** typed Rust enum `SketchConstraint`; frontend has a parallel TS union. Extension = new enum variants + Jacobian residual rows + TS mirrors. Sound.
3. **Solver algorithm:** Newton-Raphson + LM damping over point coordinates; circles contribute center+rim points. **Supports the full D1 constraint universe** (each new constraint = one residual row). No replacement needed.
4. **DOF calculation:** Jacobian rank via the same finite-difference Jacobian — genuine evidence. Extensible to new constraints automatically.
5. **Conflict behavior:** Conflicting status reported; no constraint deletion. OverConstrained distinct from Conflicting. Missing: WHICH constraints conflict (D1.2 target).
6. **Serialization:** canvas document (JSON, string-ID keyed) persisted in the envelope `sketch` field; solver request rebuilt from canvas doc. Stable and versionable. Kernel-side `SketchSolver` itself is not persisted — the canvas document is the source of truth. Sound for D1.
7. **Undo/redo:** sketch edits are NOT captured by `plan::undo`. D1 needs canvas-document snapshots in the same two-stack pattern (D0's `before_mutation` architecture is the template) — extension, not replacement.
8. **Downstream dependency:** `sketchToProfile` converts a closed outline to `ProfileValue::Polygon` (or circle) at plan time — currently a snapshot conversion. D1 must decide: keep snapshot (simpler, sketch edits do not auto-propagate) vs live derivation (sketch edit → profile regenerates). **Recommendation for D1.6:** live derivation behind the existing `ParameterValue::profile` boundary is achievable because the profile bridge already produces the kernel-native `ProfileValue`.
9. **Persistent references across edits/restart:** the canvas document IS the persistent artifact; entity identity must become stable string IDs through solve/edit cycles (currently true for the document, but arcs/splines drop out of solving — entity-set asymmetry is the real risk).
10. **Can existing architecture support D1 without replacement? YES.** The solver (numerical core), constraint enum, document persistence, profile bridge, and D0's undo/telemetry infrastructure all extend. The largest genuine engineering items: arc/spline solver support, four new constraints, conflict identification, and sketch-scoped undo.

## 4. Gaps → dependency graph

```
D1.1 Entities (kernel: arc/spline representation; canvas→solver parity)
   ↓  (everything else needs solvable entities)
D1.2 Constraints (4 new + conflict identification + inference)
   ↓  (DOF diagnostics maturity rides the constraint set)
D1.3 Solver/DOF (conflict naming, authoring-time prevention UI)
   ↓  (editing needs solved, stable geometry)
D1.4 Editing (trim/extend/split/offset/mirror/transforms/patterns/sketch fillet)
   ↓  (references need editing + stable identity)
D1.5 References (projected/intersection, persistent entity IDs)
   ↓  (acceptance needs all of the above)
D1.6 Production acceptance journey (downstream B-Rep + persistence + restart)
```

**Blockers identified:** (a) arcs/splines unsolvable today — blocks D1.2 tangency work on arcs; (b) no stable entity identity through solve — blocks D1.5; (c) no sketch-scoped undo — blocks D1.6 journey; (d) sketch DOF panel is on a route with no canvas→modelling round-trip UI — D1.6 needs one integrated surface.

## 5. Implementation groups (proposed order = dependency order; no evidence for reordering)

| Group | Scope (registry IDs) | Gate |
|---|---|---|
| D1.1 Entities | SKETCH-004..013 (rectangle, polygon, arcs, ellipse, slot, spline, conic, construction) | entity solves + persists + shows in DOF |
| D1.2 Constraints | SKETCH-035..038, conflict naming, inference, prevention | conflict pair named; auto-constraint on rectangle |
| D1.3 Editing | SKETCH-014..021 | trim/extend/offset preserve constraints |
| D1.4 References | SKETCH-013, D1.5 projections | projected geometry stays associative |
| D1.5 Production journey | SKETCH-039..043, PART-044/045 integration | reference sketch below |

## 6. Reference acceptance sketch (deterministic, exact numbers)

**"D1 Reference Plate" — 120 × 80 plate, 2 holes, 1 slot, fully constrained:**

1. Rectangle: corners (0,0) → (120,0) → (120,80) → (0,80); constraints: 2× horizontal, 2× vertical, 4× coincident; dimensions: width 120, height 80; fix corner (0,0) at (0,0).
2. Circle A: center (30,40), Ø20 → radius constraint 10 + concentric-with-construction-point; distance-from-left-edge 30.
3. Circle B: center (90,40), Ø20, same pattern.
4. Slot: center-line from (50,70) to (70,70), width 12 (D1.1 slot entity).
5. Expected DOF progression: after rectangle + fix + 2 dimensions → rectangle fully constrained (0 DOF for its 8 variables); each circle + center fix + radius → fully constrained; total sketch **fully constrained, DOF = 0**.
6. Downstream: `sketchToProfile` → ExtrudeProfile **dz = 15 mm** → expected volume **120 × 80 × 15 − 2 × π × 10² × 15 − slot volume** (exact value computed and asserted at runtime; slot term added at D1.1 slot completion).
7. **Edit dimension 120 → 150**: volume must scale by 150/120 for the plate term; solver resolves; downstream extrude regenerates; measured volume asserted to tolerance.
8. Undo → back to 120 (180 000−term mm³ state... exact: 120×80×15 = 144 000 minus holes); Redo → 150 (180 000×150/120 = 225 000 minus holes).
9. Save → terminate → relaunch → reopen: same constraint set, same DOF=0, same measured volume, same fingerprint.

All assertions numeric, measured by OCCT/kernel — no visual judgement.

## 7. Risks

- **R1:** Arc/spline kernel representation is new solver math (arcs add angle variables; splines add control-point variables) — highest technical risk in D1.1.
- **R2:** Entity identity through solve round-trips — must keep canvas string IDs canonical; kernel indices are per-solve.
- **R3:** Conflict identification requires Jacobian nullspace/deletion-region analysis — new solver diagnostics work.
- **R4:** Sketch-scoped undo must not corrupt the D0 geometry undo stack (separate stack or unified frames — decide at implementation).
- **R5:** `sketchToProfile` snapshot semantics vs live derivation — design decision needed at D1.6, not before.

## 8. Explicitly deferred (NOT in D1)

Conics beyond ellipse (SKETCH-010 if architecturally awkward), equation-driven curves, sketch text, DWG/DXF import of sketch geometry, multi-sketch assemblies, constraint inheritance across boolean features.

## 9. Acceptance criteria (binding)

1. Every capability advances only through the evidence ladder via the **packaged application**.
2. Sketch state driving downstream features is kernel-authoritative.
3. Solver DOF/status from Jacobian-rank evidence, measurable.
4. Persistence claims require process-restart proof.
5. Downstream claims require real B-Reg (OCCT) regeneration with numeric volume assertions.
6. Conflicting constraints are reported, never silently dropped.
7. Dimensional edits target the same intended sketch entity after reopen/regenerate.
8. Undo/Redo restore engineering state (document + derived geometry), verified in-app.

---

**Deliverable status:** census ✓, evidence states ✓, architecture map ✓, gaps ✓, dependency graph ✓, implementation groups ✓, acceptance criteria ✓, reference sketch ✓, risks ✓, deferred list ✓.
**Recommendation:** authorize D1.1 (entities) implementation as the first execution pass, with the reference-sketch DOF journey as its acceptance target. Implementation NOT started — STOP for owner review.

---

## Appendix A — FROZEN D1 ACCEPTANCE SPECIMEN (2026-10-02, before implementation)

### Geometry (all coordinates in mm, sketch plane = XY, extrude +Z)

| Element | Definition |
|---|---|
| Plate | rectangle, corners (0,0) → (120,0) → (120,80) → (0,80) |
| Circle A (hole) | center (30,40), Ø20 (r=10) |
| Circle B (hole) | center (90,40), Ø20 (r=10) |
| Slot | straight slot, arc centers (50,65) and (70,65), width 12 (r=6) → spans x 44..76, y 59..71 |
| Extrusion | dz = 15 mm |

### Constraint/DOF plan (Jacobian-evidence semantics)

| Stage | Variables | Equations (full-rank) | Expected DOF |
|---|---|---|---|
| Rectangle: 4 pts, 4 edges, 2× EdgeHorizontal + 2× EdgeVertical | 8 | 4 | **4** |
| + FixPoint p1=(0,0) + Distance(p1,p2)=120 + Distance(p1,p4)=80 | 8 | 8 | **0** (rectangle fully constrained) |
| + Circle A (center+rim: 4 vars) with FixPoint center + Radius 10 | +4 | +3 | **1** (rim-angle gauge — see note) |
| + Circle B same | +4 | +3 | **2** |
| + Slot (2 arcs + 2 lines, tangent pairs, radii 6, centers fixed) | computed at D1.1 arc implementation | — | raw gauge DOF documented; **geometric DOF target = 0** |

**Gauge-freedom note (recorded truth):** a circle is geometrically determined by center+radius, but its rim point retains 1 rotational gauge DOF in the raw Jacobian count. D1.3 must either refine DOF reporting for parametric gauge freedoms or the specimen anchors rim points (e.g. Horizontal on the rim). Decision belongs to D1.3; both numbers recorded.

### Driving dimensions / construction geometry
- Driving: width 120, height 80, hole centers FixPoint (30,40)/(90,40), hole radii 10+10, slot arc-center separation 40, slot radius 6.
- Construction/reference: slot center-line (construction line between the two arc centers); hole center points.

### Expected measured values (frozen)

| Quantity | Formula | Value |
|---|---|---|
| Sketch area at width 120 | 9600 − 2·(π·10²) − (40·12 + π·6²) | **8378.584 mm²** |
| Solid volume, width 120, dz 15 | 8378.584 × 15 | **125 678.76 mm³** |
| Solid volume, width 150 (edit 120→150), dz 15 | (12000 − 628.319 − 593.097) × 15 = 10778.584 × 15 | **161 678.76 mm³** |
| Slot area | 40·12 + π·36 | 593.097 mm² |
| Holes area | 2·π·10² | 628.319 mm² |

(OCCT-measured values assert within tolerance; π terms make exact-equality wrong.)

### ⚠️ PROFILE-SYSTEM TRUTH (recorded immediately, per owner directive)

`sketchToProfile` currently produces a **single outer loop** (`ProfileValue::Polygon`). It **cannot represent the holes/slot as inner loops**. The frozen specimen therefore requires a D1.6 prerequisite: **multi-loop profile support** (outer loop + inner loops) in `ProfileValue`/the extrude path. Until that lands, the honest fallback is sketch-driven geometry only for the OUTER loop (holes/slot remain sketch geometry with sketch-level area assertions, no faked B-Rep subtraction of unrelated primitives). The multi-loop extension is D1-scope work (sketch-driven geometry), not a workaround.

### Profile-loop structure (frozen target)
- Outer loop: plate rectangle (4 lines).
- Inner loop 1: circle A. Inner loop 2: circle B. Inner loop 3: slot (2 arcs + 2 lines).

---

## Appendix B — D1.1 ARC SOLVER DESIGN (frozen 2026-10-02, implementation next pass)

### Representation

```rust
pub struct SketchArc {
    pub id: EdgeId,
    pub center: PointId,
    pub start: PointId,
    pub end: PointId,   // counterclockwise sweep start→end
}
```
Solver variables are the three POINTS (6 vars); radius is DERIVED: `r = |start − center|`, with one always-on well-formedness residual `|start−center| − |end−center| = 0` per arc. Effective arc DOF = 5 (center 2, radius 1, two angles) — matches the classic arc parameter count.

### Integration points identified (all in `sketch/mod.rs`)

1. `SketchArc` struct + `arcs: Vec<SketchArc>` + `arc_map: HashMap<EdgeId, usize>` on `SketchSolver` (mirrors `circle_map`).
2. `arc_geometry(eid, …) -> Option<(center_idx, radius)>` — reuse pattern of `circle_geometry` (radius derived from start point).
3. `eval_constraint` signature gains `arcs`/`arc_map`; `Radius(eid, r)` and `Tangent`/`InternalTangent` extend their matches to arcs via the derived radius (reuses `point_line_distance` and the circle↔circle rows verbatim).
4. Implicit well-formedness residual: appended per arc in `eval_residuals` (the closure at line 196) — NOT a user constraint, never counted as deletable.
5. Call sites to thread: `eval_residuals` closure, Jacobian loop (line 262), `jacobian_rank` (line 225/380/454), and the initial-residual call — 5 sites, all mechanical.
6. Serialization: `SketchArc` derives Serialize/Deserialize like `SketchCircle`; frontend TS mirror in `domain/sketch.ts`; `canvasDocToSolveRequest` maps canvas arcs → kernel arcs (removing today's honest "unsupported" entry).
7. Constraints introduced with arcs in D1.4/D1.2 (tangent-to-arc) reuse the derived-radius rows — no new math beyond well-formedness.

### Tests to write with the implementation
well-formedness drives |start−c| → |end−c|; Radius-on-arc converges; line↔arc tangency = distance-to-line equals derived radius; arc DOF contributes 5; persistence round-trip through the canvas document; degenerate arc (start == end) degrades honestly.

### Budget note (recorded 2026-10-02)
The arc slice was scoped to implementation this pass; the plumbing touches all 5 residual/Jacobian call sites plus serialization and the frontend mirror — larger than one remaining working session could complete safely against a green solver. Design frozen here; implementation opens the next session. No half-implemented solver state was committed.
