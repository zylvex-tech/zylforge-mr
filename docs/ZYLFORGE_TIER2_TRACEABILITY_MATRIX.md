# ZylForge Tier 2 — Traceability Matrix

**Created:** 2026-09-15 from source/test audit at HEAD `f9175d6`
**Baseline:** Tier 1 green — 691 workspace tests, 593 release kernel tests, 574 frontend tests, fmt/clippy/tsc/build clean.

## Status Vocabulary

| Term | Meaning |
|---|---|
| VERIFIED | Code exists, tests pass, runtime evidence available |
| IMPLEMENTED | Code exists, tests thin or absent |
| PARTIAL | Core exists but gaps remain (e.g. solver exists but no validation) |
| STUB | Placeholder or enum-only, no real execution |
| MOCK | Test infrastructure only |
| ABSENT | No code at all |
| BLOCKED | Required but external dependency prevents implementation |

---

## 1. CAD — Primitives

| Primitive | Kernel (`occt_ffi.rs`) | IPC | Domain | UI | Tests | Volume Validation | Status |
|---|---|---|---|---|---|---|---|
| Box | `make_box` (L525) | `geometry_create_box` | modelling.ts | ModellingPanel | 15+ tests | V = dx×dy×dz (analytical) | VERIFIED |
| Cylinder | `make_cylinder` (L544) | `geometry_create_cylinder` | modelling.ts | ModellingPanel | 4 tests | V = πr²h (analytical) | VERIFIED |
| Sphere | `make_sphere` (L1150) | `geometry_create_sphere` | modelling.ts | ModellingPanel | 1 test | V = 4/3πr³ (analytical) | VERIFIED |
| Cone | `make_cone` (L1164) | `geometry_create_cone` | modelling.ts | ModellingPanel | 1 test | V = π/3·h(r1²+r1r2+r2²) (analytical) | VERIFIED |
| Torus | `make_torus` (L1177) | `geometry_create_torus` | modelling.ts | ModellingPanel | 1 test | V = 2π²Rr² (analytical) | VERIFIED |

## 2. CAD — Feature Operations

| Feature | Kernel | Plan/IPC | AI Tool | Tests | Status |
|---|---|---|---|---|---|
| Extrude Boss | `extrude_profile` (L586) | `ExtrudeProfile` | `extrude_profile` | 6+ tests (volume, round-trip) | VERIFIED |
| Extrude Cut | via boolean subtract | `BooleanActive` | `boolean_active` | 2+ tests | VERIFIED |
| Revolve Boss | `revolve_profile` (L862) | `RevolveActive` | `revolve_active` | 2 tests | IMPLEMENTED |
| Revolve Cut | via boolean subtract | `BooleanActive` | `boolean_active` | — | IMPLEMENTED |
| Sweep Boss | `sweep_profile` (L768) | `SweepActive` | `sweep_active` | 2 tests | VERIFIED |
| Sweep Cut | via boolean subtract | — | — | — | IMPLEMENTED |
| Loft Boss | `loft_profiles` (L676) | `LoftActive` | `loft_active` | 2 tests (ruled + smooth) | VERIFIED |
| Loft Cut | via boolean subtract | — | — | — | IMPLEMENTED |
| Coil/Helical | — | — | — | — | ABSENT |
| Boundary Boss/Cut | — | — | — | — | ABSENT |

## 3. CAD — Detail Features

| Feature | Kernel | Plan/IPC | Tests | Status |
|---|---|---|---|---|
| Hole (boolean subtract cylinder) | `HoleActive` plan | `HoleActive` | replay bridge tests | IMPLEMENTED |
| Fillet (uniform radius) | `fillet_edges` (L978) | `FilletActive` | 4 tests (edge selection, round-trip) | VERIFIED |
| Fillet (variable radius) | — | — | — | ABSENT |
| Chamfer | `chamfer_edges` (L994) | `ChamferActive` | 1 test | VERIFIED |
| Shell | `shell_active` (L1014) | `ShellActive` | 2 tests (face resolution) | VERIFIED |
| Draft Angle | `draft_angle` (L1250) | `DraftAngle` | 1 test (replay bridge) | VERIFIED |
| Rib | — | — | — | ABSENT |
| Web | — | — | — | ABSENT |
| Thread | — | — | — | ABSENT |

## 4. CAD — Patterns

| Pattern | Kernel | Tests | Status |
|---|---|---|---|
| Linear (rectangular) | `rect_pattern` (L1064) | 1 test (shared-face limitation noted) | IMPLEMENTED |
| Circular | `circ_pattern` (L1118) | 1 test | IMPLEMENTED |
| Mirror | `mirror_active` (L1043) | 1 test (volume preserved) | VERIFIED |
| Curve | — | — | ABSENT |
| Table/Sketch | — | — | ABSENT |
| Fill | — | — | ABSENT |

## 5. CAD — Body Operations

| Operation | Kernel | Tests | Status |
|---|---|---|---|
| Boolean union | `boolean_with(Union)` (L952) | 1 test | VERIFIED |
| Boolean subtract | `boolean_with(Subtract)` | 2 tests | VERIFIED |
| Boolean intersect | `boolean_with(Intersect)` | 1 test | VERIFIED |
| Scale | `scale_by` (L1189) | 1 test | VERIFIED |
| Rotate | `rotate_around` (L1201) | 1 test | VERIFIED |
| Translate | `translate_by` (L570) | 2 tests | VERIFIED |
| Offset surface | `offset_active` (L1222) | 1 test | VERIFIED |
| Sew | `sew_active` | 1 test | VERIFIED |
| Clean/Heal | `clean_active` | 1 test | VERIFIED |
| Split Body | — | — | ABSENT |
| Delete/Heal Face | — | — | ABSENT |
| Thicken | — | — | ABSENT |
| Direct Edit/Move Face | — | — | ABSENT |

## 6. Sketch

| Capability | Implementation | Tests | Status |
|---|---|---|---|
| Line (SketchEdge) | `sketch/mod.rs:30` | 4 tests | VERIFIED |
| Arc | — | — | ABSENT |
| Circle (SketchCircle) | `sketch/mod.rs:38` | 2 tests | VERIFIED |
| Spline | `SketchProfile::Spline` in occt_ffi (polygon approximation) | 0 | STUB |
| Rectangle | 4 edges + H/V constraints | 1 test | IMPLEMENTED |
| Polygon | `SketchProfile::Polygon` | 0 | IMPLEMENTED |
| Dimensions | — | — | ABSENT |
| Constraints: Coincident, Perpendicular, Parallel, Tangent, Equal, Angle, Radius, Diameter | All 8 defined and evaluated (`sketch/mod.rs:47-76`) | 8 tests | VERIFIED |
| Construction geometry | — | — | ABSENT |
| Trim / Extend / Offset | — | — | ABSENT |
| Projection (3D→2D) | — | — | ABSENT |
| Constraint diagnostics (DOF) | Solver returns converged/residual only | — | ABSENT |
| `solveSketch` bridge | IPC `commands/sketch.rs` | FeaPanel test uses it | VERIFIED |

## 7. Assembly

| Capability | Implementation | Tests | Status |
|---|---|---|---|
| ComponentInstance + 4×4 transform | `assembly/mod.rs:37` | 3 tests | IMPLEMENTED |
| MateConstraint: Coincident | Defined + solver moves components | 1 test | VERIFIED |
| MateConstraint: Distance | Defined + solver moves components | 1 test | VERIFIED |
| MateConstraint: Parallel | Defined but **solver skips it** (orientation-only) | 0 convergence tests | STUB |
| MateConstraint: Perpendicular | Defined but **solver skips it** | 1 test (converges trivially) | STUB |
| MateConstraint: Angle | Defined but **solver skips it** | 0 tests | STUB |
| Solver (Gauss-Seidel positional) | `assembly/mod.rs:131` | 5 tests | PARTIAL |
| Interference detection (AABB only) | `assembly/mod.rs:254` | 1 test | IMPLEMENTED |
| Mass properties | occt_ffi has single-body `mass_properties()` | — | ABSENT (assembly-level) |
| Material propagation | — | — | ABSENT |
| BOM association | Standalone `BomPart` in engdoc, no assembly link | — | ABSENT |
| Save/Open (STEP round-trip) | — | — | ABSENT |
| Undo/Redo | — | — | ABSENT |
| Exploded view | `generate_exploded_view()` (L286) | 1 test | IMPLEMENTED |

## 8. Interoperability

| Format | Import | Export | Geometry Fidelity | Round-trip | Tests | Status |
|---|---|---|---|---|---|---|
| STEP (AP214) | VERIFIED | VERIFIED | Full B-rep | VERIFIED (volume/face/edge/watertight match) | 15+ tests | VERIFIED |
| IGES | ABSENT | ABSENT | — | — | — | BLOCKED (no TKDEIGES lib) |
| STL | ABSENT | IMPLEMENTED | Triangulated mesh only | ABSENT | 2 tests | PARTIAL (export only) |
| OBJ | ABSENT | IMPLEMENTED | Triangulated mesh + normals | ABSENT | 1 test | PARTIAL (export only) |
| glTF/GLB | ABSENT | IMPLEMENTED | Triangulated mesh + normals | ABSENT | 1 test | PARTIAL (export only) |
| DXF | ABSENT | IMPLEMENTED | 3DFACE entities (mesh only) | ABSENT | 1 test | PARTIAL (export only) |
| SVG | ABSENT | IMPLEMENTED | 2D edge projection | ABSENT | 1 test | PARTIAL (export only) |
| 3MF | ABSENT | IMPLEMENTED | Triangulated mesh (ZIP/XML) | ABSENT | 2 tests | PARTIAL (export only) |
| G-code | N/A | VERIFIED | 2.5D toolpath with arcs | N/A | 5 tests | VERIFIED (output only) |
| PDF | ABSENT | ABSENT | — | — | — | ABSENT (data model only) |
| CSV | ABSENT | ABSENT | — | — | — | ABSENT |
| BREP standalone | ABSENT | ABSENT | Internal only via STEP | — | — | ABSENT |

**Proprietary formats (DWG, SolidWorks, CATIA, Inventor, Creo):** zero references anywhere in the codebase. ABSENT.

## 9. FEA / CAE

| Analysis Type | Solver | IPC | UI | Solver-Level Validation | Status |
|---|---|---|---|---|---|
| Linear static | VERIFIED (`solver.rs:214`) | `fea_run_analysis` | FeaPanel | **Analytical:** axial bar σ=F/A, δ=FL/AE, SF=σy/σvm | VERIFIED |
| Thermal steady-state | IMPLEMENTED (`solver.rs:572`) | `fea_run_thermal` | FeaPanel | **None.** Zero solver-level tests. No 1D wall comparison | PARTIAL |
| Transient thermal | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Modal | IMPLEMENTED (`solver.rs:892`) | `fea_run_modal` | FeaPanel | **None.** Zero solver-level tests. No analytical frequency comparison | PARTIAL |
| Dynamic | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Nonlinear geometric | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Nonlinear material | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Contact | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Coupled thermal-structural | ABSENT | ABSENT | ABSENT | — | ABSENT |
| Topology optimization (SIMP) | IMPLEMENTED (`topopt.rs`) | `topopt_run` | FeaPanel | **Convergence only.** No reference topology comparison | PARTIAL |

**FEA element:** 4-node tetrahedron (Tet4) only. No higher-order elements.
**FEA mesher:** Structured hex-to-tet for box/cylinder/prism. No adaptive refinement. No free-mesh.

### FEA Validation Gap (required for ZylForge 1.0)

| Required Case | Status |
|---|---|
| Axial bar (σ=F/A, δ=FL/AE) | **VERIFIED** (`solver.rs:1504`) |
| Cantilever beam (δ=PL³/3EI) | **MISSING** (topopt uses cantilever geometry but only checks convergence, not tip deflection) |
| Plate/bending reference | **MISSING** |
| Steady thermal (1D wall q=kΔT/L) | **MISSING** (solver exists, zero tests) |
| Transient thermal reference | **MISSING** (solver does not exist) |
| Known modal frequency (rod/beam) | **MISSING** (solver exists, zero tests) |
| Nonlinear reference | **MISSING** (solver does not exist) |
| Contact benchmark | **MISSING** (solver does not exist) |

## 10. CAM

| Capability | Code | Tests | Status |
|---|---|---|---|
| 2.5D contour | `toolpath.rs:127` | 3 tests | VERIFIED |
| 2.5D pocket | `toolpath.rs:294` | 1 test | VERIFIED |
| 3-axis finish | `toolpath.rs:547` | 1 test | VERIFIED |
| Arc moves (G2/G3) | `gcode.rs` + `toolpath.rs:681` | 1 test | VERIFIED |
| Ramping / helical entry | `toolpath.rs:813` | 1 test | VERIFIED |
| Cutter compensation (G41/G42) | `gcode.rs:82-96` | 0 dedicated | PARTIAL |
| WCS G54-G59 | `gcode.rs` emit | 0 dedicated | PARTIAL |
| Tool-length comp (G43) | `gcode.rs` emit | 0 dedicated | PARTIAL |
| Indexed 4-axis | `MultiAxisConfig` static A/B angle, `gcode.rs:121` | 0 | STUB (no kinematics) |
| Continuous 4-axis | — | — | ABSENT |
| Indexed 5-axis | `MultiAxisConfig` static A/B angle | 0 | STUB (no kinematics) |
| Continuous 5-axis | — | — | ABSENT |
| Postprocessors | — | — | ABSENT |
| Machine definitions | `machining.ts` static table (5 machines) | 0 | PARTIAL |
| Simulation / collision | — | — | ABSENT |

**4/5-axis honest assessment:** The code emits static `A{angle}` / `B{angle}` on every move. There is no machine kinematic model, no TCPM, no inverse kinematics, no singularity handling. Calling this "5-axis" would be misleading.

## 11. Generative Design

| Component | Status | Notes |
|---|---|---|
| SIMP algorithm | IMPLEMENTED | OC method, density filter, configurable penalization |
| Volume fraction constraint | IMPLEMENTED | UI slider in FeaPanel |
| Preserve region (fixed elements) | IMPLEMENTED | `fixed_elements: Vec<u32>` in config |
| Symmetry constraint (XZ midplane) | IMPLEMENTED | `symmetry_xz: bool` in config |
| Stress constraint | ABSENT | |
| Minimum member size | ABSENT (filter radius is a weak proxy) | |
| Manufacturing draw direction | ABSENT | |
| Overhang constraint | ABSENT | |
| Exclusion regions | ABSENT | |
| FEA verification of optimized result | IMPLEMENTED | Final solve + stress/displacement/safety factor |
| Design-space UI editor | PARTIAL | FeaPanel has volume-fraction slider only |
| Optimized mesh extraction | IMPLEMENTED | `build_optimized_mesh` (L832), density > 0.5 threshold |
| Reference topology validation | ABSENT | All tests check behavioral properties only |

## 12. AI Engineering Tools

26 AI tools registered in `chatStore.ts` — **all are geometry modelling operations.** Every tool calls a real kernel function via IPC. No FEA, CAM, analysis, material, or manufacturing tools are exposed to the AI.

| Tool | Kernel Function | Real/Stub |
|---|---|---|
| `create_primitive_box` → `create_primitive_torus` (5) | OCCT primitives | REAL |
| `extrude_profile` | OCCT MakePrism | REAL |
| `boolean_active` | OCCT boolean | REAL |
| `fillet_active` / `chamfer_active` | OCCT MakeFillet/MakeChamfer | REAL |
| `loft_active` / `sweep_active` / `revolve_active` | OCCT loft/sweep/revolve | REAL |
| `hole_active` / `shell_active` | Boolean subtract / MakeThickSolid | REAL |
| `rect_pattern_active` / `circ_pattern_active` / `mirror_active` | Transform copies | REAL |
| `scale_active` / `rotate_active` / `offset_active` / `sew_active` / `clean_active` / `draft_angle` | OCCT transforms/healing | REAL |
| `create_work_plane` / `create_work_axis` | Reference geometry | REAL |
| **FEA tools** | — | **ABSENT** |
| **CAM tools** | — | **ABSENT** |
| **Material tools** | — | **ABSENT** |
| **Manufacturing tools** | — | **ABSENT** |

---

## Tier 2 Priority Classification

| ID | Work Item | Priority | Blocker |
|---|---|---|---|
| T2.1 | Interoperability matrix + IGES dependency resolution | P1 (ZylForge 1.0) | OCCT build plan required first |
| T2.2 | Interactive sketch completeness (arc, spline, dims, construction, trim, DOF) | P1 | None |
| T2.3 | CAD missing ops tranche 1 (helical sweep, rib, web, thread) | P1 | Helical sweep needs cadrum C++ extension |
| T2.4 | Assembly production foundation (orientation solver, persistence, mass props) | P1 | None |
| T2.5 | FEA validation framework (cantilever, thermal, modal reference problems) | P1 | None |
| T2.6 | Advanced FEA vertical slices (transient thermal, nonlinear, contact) | P2 | Major new solver work |
| T2.7 | CAM validation framework (reference jobs, cutter comp tests) | P1 | None |
| T2.8 | 4/5-axis CAM vertical slices (kinematics, TCPM, postprocessors) | P2 | Major new subsystem |
| T2.9 | Generative design workflow (stress constraints, mfg constraints, UI) | P2 | None |
| T2.10 | Tier 2 engineering commissioning | P1 | All above |
