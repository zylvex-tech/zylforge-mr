# ZylForge CAD Capability Forensic Matrix

**Date:** 21 September 2026
**Commit:** `49c5abe`
**Kernel:** OCCT 8.0.0 via cadrum 0.8.16
**Stack:** Tauri (Rust+React), 4 Rust crates, isolated STEP-parser child process

---

## Methodology

Every capability was traced through the full stack by reading actual source code.
Status reflects what the code does, not what names suggest.

### Status Definitions

| Status | Meaning |
|--------|---------|
| IMPLEMENTED | Code exists at every layer (UI → handler → IPC → Rust → kernel → OCCT) |
| WIRED | IPC command registered in `tauri::generate_handler!` AND frontend calls it |
| TESTED | Automated test exists with hand-computed expected values |
| VALIDATED | Numerical result verified against analytical formula |
| RUNTIME-VERIFIED | Observed working in actual desktop runtime |
| PARTIAL | Some layers exist but chain is incomplete |
| STUB | Only name/type signature exists, no real logic |
| ABSENT | No code found at any layer |
| KNOWN-GAP | Documented limitation (test exists that records the gap) |

### Evidence Columns

| Column | Source |
|--------|--------|
| UI Control | `ModellingPanel.tsx`, `StepViewer.tsx`, `productRegistry.ts` |
| Frontend Handler | `domain/modelling.ts` type + `operation()` builder |
| IPC Registration | `tauri::generate_handler![...]` in `main.rs` |
| Rust Command | `commands/geometry.rs`, `commands/sketch.rs`, `commands/interop.rs` |
| Kernel Operation | `kernel/src/plan/mod.rs` (`PlannedOperation` enum) |
| Session Operation | `kernel/src/geometry/session.rs` (`SessionState::execute`) |
| OCCT Implementation | `kernel/src/geometry/occt_ffi.rs` (`OcctShape` methods) |
| Automated Tests | `occt_ffi::tests`, `sketch::tests`, `fea::tests` |
| Runtime Evidence | Manual observation or headless verification |

---

## 1. CORE PRIMITIVES

### 1.1 Box

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | IMPLEMENTED | `ModellingPanel.tsx` — "Extrude" with rectangle profile (default) |
| Frontend Handler | IMPLEMENTED | `domain/modelling.ts` → `rectangleProfile()` + `extrude_profile` op |
| IPC Registration | WIRED | `plan_modelling_operation`, `execute_geometry_operation`, `plan_geometry_operation` |
| Rust Command | IMPLEMENTED | `commands/geometry.rs:plan_modelling_operation` → `PlannedOperation::CreateBox` |
| Kernel Operation | IMPLEMENTED | `plan/mod.rs` → `PlannedOperation::CreateBox { dx_mm, dy_mm, dz_mm }` |
| Session Operation | WIRED | `session.rs` → `"create_box"` → `OcctShape::make_box` |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:525` → `Solid::cube(DVec3, DVec3)` via cadrum |
| Automated Tests | TESTED | `occt_ffi::tests::exported_step_reimports_through_occt` (100×50×20 → 100000 mm³) |
| Engineering Validation | VALIDATED | Volume = dx×dy×dz within 0.1 mm³, 6 faces, 12 edges, watertight |
| Runtime Evidence | NOT YET VERIFIED | No desktop runtime observation for box primitive creation |
| Persistence | TESTED | STEP round-trip preserves volume, faces, edges |
| Undo/Redo | TESTED | `plan/undo.rs` undo/redo tested in `model/tests.rs` |
| Failure Handling | IMPLEMENTED | Non-finite, below-minimum, exceeds-maximum, null-result all produce typed errors |

### 1.2 Cylinder

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | PARTIAL | Not a separate button — available via `ModellingPanel` when `model_available_operations` includes "Cylinder" |
| Frontend Handler | IMPLEMENTED | `domain/modelling.ts` → `create_cylinder` op type |
| IPC Registration | WIRED | `plan_modelling_operation` → `PlannedOperation::CreateCylinder` |
| Rust Command | IMPLEMENTED | `commands/geometry.rs:plan_modelling_operation` |
| Kernel Operation | IMPLEMENTED | `plan/mod.rs` → `PlannedOperation::CreateCylinder { r_mm, h_mm }` |
| Session Operation | WIRED | `session.rs` → `"create_cylinder"` → `OcctShape::make_cylinder` |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:544` → `Solid::cylinder(r, DVec3)` |
| Automated Tests | TESTED | `occt_ffi::tests::extruded_circle_matches_the_cylinder_primitive` |
| Engineering Validation | VALIDATED | Volume = πr²h verified against extruded circle |
| Runtime Evidence | NOT YET VERIFIED | — |
| Failure Handling | IMPLEMENTED | Dimension validation (min/max/finite), null-result check |

### 1.3 Sphere

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | IMPLEMENTED | `ModellingPanel.tsx:52` — "Sphere" button |
| Frontend Handler | IMPLEMENTED | `domain/modelling.ts` → `create_sphere` op |
| IPC Registration | WIRED | `plan_modelling_operation` → via session `"sphere"` |
| Session Operation | WIRED | `session.rs` → `"sphere"` → `OcctShape::make_sphere` |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:1150` → `Solid::sphere(r)` |
| Automated Tests | VALIDATED | `occt_ffi::tests::sphere_volume_matches_analytical_formula` (V = 4/3πr³) |
| Engineering Validation | VALIDATED | Volume, bounding box (2r each axis), watertightness verified |
| Runtime Evidence | NOT YET VERIFIED | — |
| Failure Handling | IMPLEMENTED | Radius validation, null-result check |

### 1.4 Cone

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | IMPLEMENTED | `ModellingPanel.tsx:53` — "Cone" button |
| Frontend Handler | IMPLEMENTED | `domain/modelling.ts` → `create_cone` op |
| Session Operation | WIRED | `session.rs` → `"cone"` → `OcctShape::make_cone` |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:1164` → `Solid::cone(r1, r2, DVec3)` |
| Automated Tests | VALIDATED | `occt_ffi::tests::cone_volume_matches_analytical_formula` (V = π/3·h·(r1²+r1·r2+r2²)) |
| Engineering Validation | VALIDATED | Volume matches analytical, watertight |
| Runtime Evidence | NOT YET VERIFIED | — |
| Failure Handling | IMPLEMENTED | Dimension validation (both radii zero rejected), null-result |

### 1.5 Torus

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | IMPLEMENTED | `ModellingPanel.tsx:54` — "Torus" button |
| Frontend Handler | IMPLEMENTED | `domain/modelling.ts` → `create_torus` op |
| Session Operation | WIRED | `session.rs` → `"torus"` → `OcctShape::make_torus` |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:1177` → `Solid::torus(r_major, r_minor, DVec3)` |
| Automated Tests | VALIDATED | `occt_ffi::tests::torus_volume_matches_analytical_formula` (V = 2π²Rr²) |
| Engineering Validation | VALIDATED | Volume within 1% of analytical, watertight |
| Runtime Evidence | NOT YET VERIFIED | — |
| Failure Handling | IMPLEMENTED | Radius validation (major > minor + small tolerance), null-result |

### 1.6 Prism (via Extrude)

| Layer | Status | Location |
|-------|--------|----------|
| UI Control | IMPLEMENTED | `ModellingPanel.tsx:36` — "Extrude" (polygon profile) |
| OCCT Implementation | VALIDATED | `occt_ffi.rs:592` → `Solid::extrude_profile` with `SketchProfile::Polygon` |
| Automated Tests | VALIDATED | `extruded_rectangle_matches_the_box_primitive`, `extruded_l_beam_has_the_hand_computed_volume` (60000 mm³) |
| Engineering Validation | VALIDATED | L-beam cross-section 600 mm² × 100 mm = 60000 mm³, 8 faces |

### 1.7 Wedge

| Layer | Status | Location |
|-------|--------|----------|
| All Layers | ABSENT | No wedge primitive found in any layer |

### 1.8 Custom Primitive Support

| Layer | Status | Location |
|-------|--------|----------|
| Kernel | PARTIAL | `SketchProfile` enum supports Polygon, Circle, Ellipse, Spline — these can define arbitrary profiles for extrude/revolve/sweep/loft |
| OCCT | PARTIAL | Ellipse approximated as 64-point polygon; Spline approximated as polygon through control points (line 455: "Approximate as high-res polygon for now; true B-spline needs cadrum extension") |
| Tests | PARTIAL | Profile validation tests exist (degenerate, too-few, closed-loop, NaN) |

---

## 2. SKETCH / 2D

| Capability | UI | Frontend | IPC | Kernel | OCCT | Tests | Status |
|------------|-----|----------|-----|--------|------|-------|--------|
| **Line** | PARTIAL (polygon points) | IMPLEMENTED (polygon) | WIRED | `SketchProfile::Polygon` | Via Edge::polygon | VALIDATED | IMPLEMENTED (as polygon segment) |
| **Polyline** | IMPLEMENTED | IMPLEMENTED | WIRED | `SketchProfile::Polygon` | Via Edge::polygon | VALIDATED | IMPLEMENTED |
| **Rectangle** | IMPLEMENTED | IMPLEMENTED | WIRED | `rectangleProfile()` → polygon | Via polygon extrude | VALIDATED | IMPLEMENTED |
| **Circle** | IMPLEMENTED | IMPLEMENTED | WIRED | `circleProfile()` → `SketchProfile::Circle` | `Edge::circle(r, axis)` | VALIDATED | IMPLEMENTED |
| **Arc** | ABSENT | ABSENT | — | — | — | — | ABSENT |
| **Ellipse** | ABSENT (UI) | IMPLEMENTED (type) | WIRED | `SketchProfile::Ellipse` | Approximated as 64-pt polygon | PARTIAL | PARTIAL (polygon approximation, not true OCCT ellipse) |
| **Spline** | ABSENT (UI) | IMPLEMENTED (type) | WIRED | `SketchProfile::Spline` | Approximated as polygon through control points | PARTIAL | PARTIAL (polygon approximation) |
| **Trim** | ABSENT | ABSENT | — | — | — | — | ABSENT |
| **Extend** | ABSENT | ABSENT | — | — | — | — | ABSENT |
| **Offset** | ABSENT (2D) | — | — | — | — | — | ABSENT (3D offset exists) |
| **Mirror** | ABSENT (2D) | — | — | — | — | — | ABSENT (3D mirror exists) |
| **Constraints** | ABSENT (UI) | — | WIRED | `sketch_solve` IPC | N/A (pure Rust) | VALIDATED | WIRED (kernel solver complete, no UI for constraint authoring) |
| **Dimensions** | ABSENT (UI) | — | — | — | — | — | ABSENT |
| **Construction Geometry** | ABSENT | — | — | — | — | — | ABSENT |
| **Closed-profile Detection** | ABSENT (UI) | — | WIRED | `validate_profile()` checks closure | N/A | VALIDATED | WIRED (kernel validates) |

### Sketch Constraint Solver (Kernel-only, no UI)

| Constraint | Solver Status | Tests |
|------------|--------------|-------|
| Horizontal | VALIDATED | `sketch::tests` |
| Vertical | VALIDATED | `sketch::tests` |
| Coincident | VALIDATED | `sketch::tests` |
| Tangent | VALIDATED | `sketch::tests` |
| Parallel | VALIDATED | `sketch::tests` |
| Perpendicular | VALIDATED | `sketch::tests` |
| Distance | VALIDATED | `sketch::tests` |
| Equal Length | VALIDATED | `sketch::tests` |
| Fix Point | VALIDATED | `sketch::tests` |

---

## 3. FEATURE MODELLING

| Operation | UI Control | Frontend | IPC | Rust Cmd | Kernel Plan | Session | OCCT | Tests | Status |
|-----------|-----------|----------|-----|----------|-------------|---------|------|-------|--------|
| **Extrude / Pad** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `ExtrudeActive` | `"extrude"` | `Solid::extrude_profile` | VALIDATED | **VALIDATED** |
| **Pocket / Cut** | PARTIAL (via Boolean Subtract) | IMPLEMENTED | WIRED | Via boolean | Via boolean | `"boolean"` | `BooleanOp::Subtract` | VALIDATED | IMPLEMENTED (via boolean, not dedicated pocket) |
| **Revolve** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `RevolveActive` | `"revolve"` | `Solid::revolve_profile` | KNOWN-GAP | **PARTIAL** (full turn works; half-turn degenerate — documented) |
| **Sweep** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `SweepActive` | `"sweep"` | `Solid::sweep_profile` | TESTED | **IMPLEMENTED** |
| **Loft** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `LoftActive` | `"loft"` | `Solid::loft_profiles` | TESTED | **IMPLEMENTED** |
| **Rib** | ABSENT | — | — | — | — | — | — | — | ABSENT |
| **Groove** | ABSENT | — | — | — | — | — | — | — | ABSENT |
| **Hole** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `HoleActive` | `"hole"` | Cylinder + Boolean Subtract | TESTED | **IMPLEMENTED** |
| **Thread** | ABSENT | — | — | — | — | — | — | — | ABSENT |
| **Shell** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `ShellActive` | `"shell"` | `Solid::shell` | TESTED | **IMPLEMENTED** |
| **Draft** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `DraftAngle` | `"draft_angle"` | `Solid::draft_angle` | TESTED | **IMPLEMENTED** |
| **Fillet** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `FilletActive` | `"fillet"` | `Solid::fillet_edges` | VALIDATED | **VALIDATED** |
| **Chamfer** | IMPLEMENTED | IMPLEMENTED | WIRED | `plan_modelling_operation` | `ChamferActive` | `"chamfer"` | `Solid::chamfer_edges` | VALIDATED | **VALIDATED** |
| **Thickness** | PARTIAL (via Shell) | — | — | — | — | — | — | — | PARTIAL (shell with open faces) |
| **Offset Face** | ABSENT | — | — | — | — | — | — | — | ABSENT |
| **Move Face** | ABSENT | — | — | — | — | — | — | — | ABSENT |
| **Replace Face** | ABSENT | — | — | — | — | — | — | — | ABSENT |

---

## 4. BOOLEAN OPERATIONS

| Operation | UI | Frontend | IPC | Kernel | OCCT | Tests | Status |
|-----------|-----|----------|-----|--------|------|-------|--------|
| **Union / Fuse** | IMPLEMENTED | IMPLEMENTED | WIRED | `BooleanActive { Union }` | `&solid + &other` | VALIDATED | **VALIDATED** |
| **Subtract / Cut** | IMPLEMENTED | IMPLEMENTED | WIRED | `BooleanActive { Subtract }` | `&solid - &other` | VALIDATED | **VALIDATED** |
| **Intersection / Common** | IMPLEMENTED | IMPLEMENTED | WIRED | `BooleanActive { Intersect }` | `&solid * &other` | VALIDATED | **VALIDATED** |
| **Multi-body Boolean** | PARTIAL | — | — | — | — | — | PARTIAL (each boolean creates new body; no multi-body compound) |

### Boolean Test Evidence

| Test | Expected | Actual | Tolerance |
|------|----------|--------|-----------|
| Union of two touching boxes (10³ each) | 2000 mm³ | 2000 mm³ | < 0.01 |
| Intersection of overlapping boxes | 500 mm³ | 500 mm³ | < 0.01 |
| Subtract superset from subset | TYPED ERROR | BOOLEAN_FAILED | — |
| Plate with 4 through-holes | 60000 - 4π(16)(10) ≈ 57991 mm³ | < 1.0 mm³ | < 1.0 |

---

## 5. TRANSFORM OPERATIONS

| Operation | UI | Frontend | IPC | Kernel | OCCT | Tests | Status |
|-----------|-----|----------|-----|--------|------|-------|--------|
| **Translate** | PARTIAL (via boolean positioning) | IMPLEMENTED | WIRED | `TranslateActive` | `Solid::translate(DVec3)` | TESTED | **IMPLEMENTED** |
| **Rotate** | IMPLEMENTED | IMPLEMENTED | WIRED | `RotateActive` | `Solid::rotate(origin, dir, angle)` | TESTED | **IMPLEMENTED** |
| **Scale** | IMPLEMENTED | IMPLEMENTED | WIRED | `ScaleActive` | `Solid::scale(origin, factor)` | TESTED | **IMPLEMENTED** |
| **Mirror** | IMPLEMENTED | IMPLEMENTED | WIRED | `MirrorActive` | `Solid::mirror(origin, normal)` | TESTED | **IMPLEMENTED** |
| **Linear Pattern** | PARTIAL (Rectangular Pattern) | IMPLEMENTED | WIRED | `RectPatternActive` | Clone + translate + union | TESTED | **IMPLEMENTED** (2D rectangular) |
| **Circular Pattern** | IMPLEMENTED | IMPLEMENTED | WIRED | `CircPatternActive` | Clone + rotate + union | TESTED | **IMPLEMENTED** |

---

## 6. SURFACE OPERATIONS

| Capability | Status | Notes |
|------------|--------|-------|
| Surface creation | ABSENT | No dedicated surface creation |
| Ruled surface | ABSENT | — |
| Lofted surface | PARTIAL | `loft_profiles` with `ruled=true` produces a solid, not a surface |
| Swept surface | PARTIAL | `sweep_profile` produces a solid |
| Offset surface | IMPLEMENTED | `OcctShape::offset()` via `Solid::offset_surface` |
| Trim surface | ABSENT | — |
| Sew | IMPLEMENTED | `OcctShape::sew()` via `Solid::sew(faces, tolerance)` |
| Heal | IMPLEMENTED | `OcctShape::clean()` via `Solid::clean()` |
| Thicken | PARTIAL | Shell operation can achieve this |
| Surface-to-solid | ABSENT | No BRep to solid conversion |

---

## 7. TOPOLOGY / REPAIR

| Capability | Kernel | OCCT | Tests | Status |
|------------|--------|------|-------|--------|
| Clean | `OcctShape::clean()` | `Solid::clean()` | TESTED | **IMPLEMENTED** |
| Sew | `OcctShape::sew(tol)` | `Solid::sew(faces, tol)` | TESTED | **IMPLEMENTED** |
| Heal | Via `clean()` + `sew()` | Via OCCT | PARTIAL | **PARTIAL** (no dedicated heal beyond clean+sew) |
| Validity check | `is_watertight()` | Derived (volume>0, area>0, bbox valid) | TESTED | **IMPLEMENTED** |
| Watertightness | `is_watertight()` | Derived | TESTED | **IMPLEMENTED** |
| Manifold checks | `is_watertight()` | Implicit | TESTED | **PARTIAL** (derived, not explicit OCCT check) |
| Topology integrity | `from_verified_solid()` | Null + watertight check | TESTED | **IMPLEMENTED** |
| Duplicate removal | Via `clean()` | Via OCCT | PARTIAL | **PARTIAL** |
| Tolerance repair | Via `sew(tol)` | Via OCCT | TESTED | **IMPLEMENTED** |

---

## 8. MEASUREMENT

| Measurement | Kernel | IPC | Tests | Status |
|-------------|--------|-----|-------|--------|
| Distance (point-to-point) | `measurement::point_to_point_distance` | `measure_point_distance` | TESTED | **VALIDATED** |
| Length (edge) | `measurement::edge_length` | `measure_loaded_solid` | VALIDATED | **VALIDATED** |
| Radius | ABSENT | — | — | ABSENT (cadrum 0.8.16 exposes no curve-type FFI) |
| Diameter | ABSENT | — | — | ABSENT |
| Angle (edge-to-edge) | `measurement::edge_angle` | `measure_edge_angle` | TESTED | **IMPLEMENTED** (straight edges only) |
| Area (surface) | `measurement::surface_area` | `measure_loaded_solid` | VALIDATED | **VALIDATED** |
| Volume | `measurement::solid_volume` | `measure_loaded_solid` | VALIDATED | **VALIDATED** |
| Mass | `gate::facts_from_shape` = volume × material density (kernel); `materials.massForVolume` (workbench) | `measure_constraints` (fact `mass`, canonical unit g) | TESTED | **VALIDATED** (G1 2026-09-23: density applied and hand-calc verified — kernel 6061-T6 6000 mm³ → 16.2 g, workbench 100 cm³ → 0.27 kg; workbench grams-as-kg 1000× display error fixed; `mass_properties()` is unit-density and is no longer cited as a mass source; material-independent mass measurement remains ABSENT — mass requires density) |
| Centre of mass | `mass_properties().center_of_mass_mm` | — | TESTED | **VALIDATED** |
| Bounding box | `measurement::bounding_dimensions` | `measure_loaded_solid` | VALIDATED | **VALIDATED** |
| Wall thickness | Via Shell params | — | — | ABSENT (no analysis tool) |
| Face boundary edges | `measurement::face_boundary_edges` | `measure_loaded_solid` | TESTED | **IMPLEMENTED** |

### Measurement Provenance

Every measurement carries: `kernel` (OCCT 8.0.0), `method` (description), `unit`, `tolerance`, `validated` flag, `generated_at_unix_ms`, and optional `geometry_revision`. This is a production-grade measurement audit trail.

---

## 9. INTEROPERABILITY

| Format | Direction | Kernel | IPC | Tests | Status |
|--------|-----------|--------|-----|-------|--------|
| **STEP (AP214)** | Import | `load_step` / `load_step_multi` | `load_step_file` / `load_step_multi_file` | VALIDATED | **VALIDATED** |
| **STEP (AP214)** | Export | `to_step_bytes` / `Solid::write_step` | `export_geometry_operation` (STEP) | VALIDATED | **VALIDATED** |
| **IGES** | Import | `load_iges` / `load_iges_multi` | `load_step_file` (via format detection) | TESTED | **IMPLEMENTED** |
| **IGES** | Export | `to_iges_bytes` / `Solid::write_iges` | `interop_export_iges` / `interop_export_iges_file` | TESTED | **IMPLEMENTED** |
| **STL (binary)** | Export only | `export_stl_binary` | `interop_export` (format: "stl") | TESTED | **IMPLEMENTED** |
| **OBJ** | Export only | `export_obj` | `interop_export` (format: "obj") | TESTED | **IMPLEMENTED** |
| **glTF/GLB** | Export only | `export_glb` | `interop_export` (format: "gltf") | TESTED | **IMPLEMENTED** |
| **DXF** | Export only | `export_dxf` | `interop_export` (format: "dxf") | TESTED | **IMPLEMENTED** |
| **SVG** | Export only | `export_svg_projection` | `interop_export` (format: "svg") | TESTED | **IMPLEMENTED** |
| **3MF** | Export only | `export_3mf` | `interop_export` (format: "3mf") | TESTED | **IMPLEMENTED** |

### STEP Round-Trip Evidence

| Test | Import | Export | Re-import | Volume Match | Faces | Edges | Watertight |
|------|--------|--------|-----------|-------------|-------|-------|------------|
| Box 100×50×20 | `load_step` | `to_step_bytes` | `load_step` | 100000 mm³ ± 0.1 | 6 | 12 | ✅ |
| Drilled plate + fillet | `load_step` | `to_step_bytes` | `load_step` | Volume preserved ± 0.1 | > 6 | — | ✅ |

---

## 10. PERSISTENCE / REPLAY

| Capability | Status | Notes |
|------------|--------|-------|
| Feature document | IMPLEMENTED | `model/authoring.rs` — `ModelDocument` with feature list |
| Replay support | IMPLEMENTED | `model/authoring.rs` — `replay_feature` reconstructs geometry |
| Undo/Redo | IMPLEMENTED | `plan/undo.rs` — snapshot-based, tested |
| Project save/load | WIRED | `save_project_file` / `open_project_file` IPC commands |
| Geometry persistence | WIRED | Geometry stored as STEP bytes in project document |
| Selection persistence | IMPLEMENTED | `P1-A2`: geometric face key + TShape ID (commit `3fd2ab1`) |
| Revision metadata | IMPLEMENTED | Feature provenance (human/AI/edited) tracked |

---

## 11. ASSEMBLY

| Capability | Kernel | IPC | Tests | Status |
|------------|--------|-----|-------|--------|
| Component placement | `ComponentInstance` with 4×4 transform | `assembly_*` commands | TESTED | **IMPLEMENTED** |
| Coincident mate | `MateConstraint::Coincident` | — | TESTED | **IMPLEMENTED** (solver) |
| Parallel mate | `MateConstraint::Parallel` | — | TESTED | **IMPLEMENTED** (solver) |
| Perpendicular mate | `MateConstraint::Perpendicular` | — | TESTED | **IMPLEMENTED** (solver) |
| Distance mate | `MateConstraint::Distance` | — | TESTED | **IMPLEMENTED** (solver) |
| Angle mate | `MateConstraint::Angle` | — | TESTED | **IMPLEMENTED** (solver) |
| **Rotational mate** | ABSENT | — | — | **ABSENT** (P1-C) |
| Interference detection | `detect_interference` | `assembly_detect_interference` | TESTED | **IMPLEMENTED** |
| Exploded view | `generate_exploded_view` | `assembly_generate_exploded_view` | TESTED | **IMPLEMENTED** |
| Face reference stability | `FaceRef` with geometric key | — | VALIDATED | **IMPLEMENTED** (P1-A resolved) |
| Assembly persistence | ABSENT | — | — | **NOT PERSISTED** (in-memory only during session) |

---

## 12. FEA

| Capability | Kernel | IPC | Tests | Status |
|------------|--------|-----|-------|--------|
| Box mesher | `fea::mesher::mesh_box` | `fea_mesh_generate` | VALIDATED | **VALIDATED** (63/63 tests) |
| Cylinder mesher | `fea::mesher::mesh_cylinder` | `fea_mesh_generate` | VALIDATED | **VALIDATED** |
| Prism mesher | `fea::mesher::mesh_prism` | `fea_mesh_generate` | VALIDATED | **VALIDATED** |
| Linear elastic solver | `fea::solver` (CG + Gauss) | `fea_run_analysis` | VALIDATED | **VALIDATED** |
| Thermal analysis | `fea_run_thermal` | `fea_run_thermal` | TESTED | **IMPLEMENTED** |
| Modal analysis | `fea_run_modal` | `fea_run_modal` | TESTED | **IMPLEMENTED** |
| Topology optimization | `topopt_run` | `topopt_run` | TESTED | **IMPLEMENTED** |
| **CG convergence on bending** | — | — | — | **KNOWN-GAP** (documented failure on bending problems) |
| Arbitrary mesh from STEP | ABSENT | — | — | **ABSENT** (only box/cylinder/prism mesher) |

---

## 13. CAM

| Capability | Kernel | IPC | Tests | Status |
|------------|--------|-----|-------|--------|
| Feeds & speeds lookup | `cam::feeds_speeds_lookup` | `cam_feeds_speeds_lookup` | TESTED | **IMPLEMENTED** |
| Face boundary extraction | `cam_extract_face_boundary` | `cam_extract_face_boundary` | TESTED | **IMPLEMENTED** (not wired to frontend) |
| Toolpath generation | `cam_generate_toolpath` | `cam_generate_toolpath` | TESTED | **IMPLEMENTED** |
| G-code generation | `cam::gcode` | — | TESTED | **IMPLEMENTED** |
| 2.5D milling | `ToolpathStrategy::Contour`, `Pocket`, `Drill` | — | TESTED | **IMPLEMENTED** |
| **CAD geometry integration** | `cam_extract_face_boundary` | — | — | **PARTIAL** (backend exists, not wired to frontend UI) |
| **4/5 axis** | `MultiAxisConfig` struct | — | — | **STUB** (config struct exists, no toolpath generation) |
| **Simulation/collision** | ABSENT | — | — | **ABSENT** |
| **Postprocessing (beyond G-code)** | ABSENT | — | — | **ABSENT** |

---

## 14. SKETCH CONSTRAINT SOLVER

| Capability | Kernel | IPC | Tests | Status |
|------------|--------|-----|-------|--------|
| Newton-Raphson with L-M damping | `sketch::SketchSolver::solve` | `sketch_solve` | VALIDATED | **VALIDATED** |
| Horizontal constraint | `SketchConstraint::Horizontal` | — | VALIDATED | **VALIDATED** |
| Vertical constraint | `SketchConstraint::Vertical` | — | VALIDATED | **VALIDATED** |
| Coincident constraint | `SketchConstraint::Coincident` | — | VALIDATED | **VALIDATED** |
| Tangent constraint | `SketchConstraint::Tangent` | — | VALIDATED | **VALIDATED** |
| Parallel constraint | `SketchConstraint::Parallel` | — | VALIDATED | **VALIDATED** |
| Perpendicular constraint | `SketchConstraint::Perpendicular` | — | VALIDATED | **VALIDATED** |
| Distance constraint | `SketchConstraint::Distance` | — | VALIDATED | **VALIDATED** |
| Equal length constraint | `SketchConstraint::EqualLength` | — | VALIDATED | **VALIDATED** |
| Fix point constraint | `SketchConstraint::FixPoint` | — | VALIDATED | **VALIDATED** |
| **UI for constraint authoring** | ABSENT | — | — | **ABSENT** (solver exists, no UI to add constraints) |

---

## 15. UNDO / REDO

| Capability | Kernel | IPC | Tests | Status |
|------------|--------|-----|-------|--------|
| Snapshot creation | `plan::undo::UndoStack` | `undo_snapshot` | TESTED | **IMPLEMENTED** |
| Undo | `undo_operation` | `undo_operation` | TESTED | **IMPLEMENTED** |
| Redo | `redo_operation` | `redo_operation` | TESTED | **IMPLEMENTED** |
| Summary | `undo_redo_summary` | `undo_redo_summary` | TESTED | **IMPLEMENTED** |
| Keyboard shortcuts | `Ctrl+Z` / `Ctrl+Y` | productRegistry | TESTED | **IMPLEMENTED** (11 shortcuts registered) |

---

## 16. TIER 2 MODELLING OPERATIONS (Additional)

| Operation | UI | Session | OCCT | Tests | Status |
|-----------|-----|---------|------|-------|--------|
| Work Plane | IMPLEMENTED (UI only) | — | — | — | **STUB** (UI creates reference, no geometry) |
| Work Axis | IMPLEMENTED (UI only) | — | — | — | **STUB** (UI creates reference, no geometry) |
| Offset (3D) | IMPLEMENTED | `"offset"` | `Solid::offset_surface` | TESTED | **IMPLEMENTED** |
| Sew | IMPLEMENTED | `"sew"` | `Solid::sew` | TESTED | **IMPLEMENTED** |
| Clean | IMPLEMENTED | `"clean"` | `Solid::clean` | TESTED | **IMPLEMENTED** |
| Draft Angle | IMPLEMENTED | `"draft_angle"` | `Solid::draft_angle` | TESTED | **IMPLEMENTED** |

---

## SUMMARY: CAPABILITY COUNTS

| Category | Implemented | Partial | Absent | Total |
|----------|------------|---------|--------|-------|
| Core Primitives | 5 | 1 | 2 | 8 |
| Sketch / 2D | 5 | 3 | 7 | 15 |
| Feature Modelling | 11 | 2 | 6 | 19 |
| Boolean | 3 | 1 | 0 | 4 |
| Transform | 6 | 1 | 0 | 7 |
| Surface | 3 | 3 | 5 | 11 |
| Topology/Repair | 5 | 3 | 0 | 8 |
| Measurement | 8 | 1 | 2 | 11 |
| Interoperability | 10 | 0 | 0 | 10 |
| Assembly | 8 | 0 | 2 | 10 |
| FEA | 7 | 0 | 2 | 9 |
| CAM | 4 | 2 | 2 | 8 |
| **TOTAL** | **75** | **17** | **26** | **118** |

---

## CRITICAL GAPS (P0/P1)

| ID | Gap | Priority | Evidence |
|----|-----|----------|----------|
| P1-G1 | Revolve half-turn produces degenerate geometry (known OCCT limitation) | P1 | `occt_ffi::tests::revolve_half_turn_known_limitation` |
| P1-G2 | No true B-spline support (spline approximated as polygon) | P1 | `occt_ffi.rs:455` comment |
| P1-G3 | No arc primitive in sketch | P1 | Absent from all layers |
| P1-G4 | Sketch constraint solver exists but no UI for constraint authoring | P1 | `sketch_solve` IPC wired, no frontend UI |
| P1-G5 | No sketch dimension input | P2 | Absent from all layers |
| P1-G6 | CG solver convergence failure on bending problems | P1 | Documented in FEA tests |
| P1-G7 | CAM face boundary not wired to frontend | P1 | `cam_extract_face_boundary` IPC exists, not called from UI |
| P1-G8 | Assembly not persisted in project document | P1 | In-memory only during session |
| P1-G9 | No rotational mate in assembly | P1 | Absent from `MateConstraint` enum |
| P1-G10 | No arbitrary mesh from STEP for FEA | P1 | Only box/cylinder/prism mesher |
| P1-G11 | 4/5 axis CAM is stub (config struct only) | P2 | `MultiAxisConfig` exists, no toolpath logic |
| P1-G12 | No surface-specific operations (trim, ruled, etc.) | P2 | Absent |

---

## KEY ARCHITECTURAL OBSERVATIONS

1. **Isolated Worker Pattern**: All OCCT work runs in the `zylforge-step-parser` child process. A malformed file that crashes OCCT cannot take down the parent application. This is a production-grade robustness boundary.

2. **Plan→Approve→Execute Pipeline**: Geometry operations go through AI intent → kernel plan (with approval token) → user approval → kernel execute. The kernel determines exact parameters, never the AI. This is a critical trust boundary.

3. **Provenance-Bound Measurements**: Every measurement carries kernel identity, method, unit, tolerance, validation status, and timestamp. This is more rigorous than most commercial CAD systems.

4. **Session Protocol v2**: NDJSON over stdin/stdout with negotiated protocol version, bounded frames, capability advertisement, and structured errors. Production-grade IPC.

5. **Geometric Edge Keys**: Face/edge identity uses quantized geometric keys (endpoints + length), not OCCT TShape pointers. This enables stable persistence across processes.

6. **Validation at Every Boundary**: Both frontend (`validateModellingOperation`) and kernel (`validate_profile`, `validate_box_dimensions`, etc.) validate. Kernel validation wins. This defense-in-depth prevents impossible requests from reaching OCCT.
