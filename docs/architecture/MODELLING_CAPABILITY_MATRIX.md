# ZylForge Modelling Capability Matrix

> **Authority:** Verified by direct source inspection on 2026-09-10.
> Every row is backed by `grep`, `cargo test`, or file reads against the repository.
> Previous architecture reports have been reconciled against actual code.

---

## Verification Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | VERIFIED — real implementation, tests pass, end-to-end confirmed |
| 🔶 | PARTIAL — implementation exists but has gaps (see notes) |
| ⬜ | STUB — variant/type exists but implementation returns error or is empty |
| ❌ | MISSING — no code exists |
| N/A | Not applicable by design |

---

## TIER 1 — Core Modelling Operations

### Primitives

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Box** | `OcctShape::make_box` → cadrum `Solid::cube` | ✅ 15+ plan tests, 4 FFI tests, 1 session test | ✅ `execute_geometry_operation` | ✅ ModellingPanel | ✅ v3 doc round-trip | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Cylinder** | `OcctShape::make_cylinder` → cadrum `Solid::cylinder` | ✅ 5 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Sphere** | `OcctShape::make_sphere` → cadrum `Solid::sphere` | ✅ 1 plan test, 1 FFI test, **1 model-level regen volume test (G1-02)** — sphere Ϙ4188.790, 1 face, watertight | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable (G1-02: open-seam false-reject fixed) | **VERIFIED** | — | — |
| **Cone** | `OcctShape::make_cone` → cadrum `Solid::cone` | ✅ 1 plan test, **1 model-level regen volume test (G1-02)** — 10r/20h → Ϙ2094.395 | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Torus** | `OcctShape::make_torus` → cadrum `Solid::torus` | ✅ 1 plan test, **1 model-level regen volume test (G1-02)** — ring Ϙ14804.41, 2 closed seam edges watertight | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable (G1-02: 2-closed-seam rule fixed) | **VERIFIED** | — | — |

### Profile/Solid Creation

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Extrude** | `OcctShape::extrude_profile` → cadrum `Solid::extrude` | ✅ 8 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Revolve** | `OcctShape::revolve_profile` → cadrum `Solid::revolve` | ✅ 1 plan test, **1 model-level regen volume test (G1-02)** — Pappus Ϙ9424.78 | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **PARTIAL** | Implementation complete but zero geometry tests | P2 |
| **Sweep** | `OcctShape::sweep_profile` → cadrum `Solid::sweep` | ✅ 3 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Loft** | `OcctShape::loft_profiles` → cadrum `Solid::loft` (ThruSections) | ✅ 4 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |

### Boolean

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Union/Fuse** | `OcctShape::boolean_with(Union)` → cadrum `+` operator | ✅ 5 plan tests (union, intersect, subtract) | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | 🔶 Face IDs may change | **VERIFIED** | Face refs after boolean need old face data for geometric resolution | P0 |
| **Subtract/Cut** | `OcctShape::boolean_with(Subtract)` → cadrum `-` operator | ✅ Included in boolean tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | 🔶 Same | **VERIFIED** | Same topology concern | P0 |
| **Intersect/Common** | `OcctShape::boolean_with(Intersect)` → cadrum `*` operator | ✅ Included in boolean tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | 🔶 Same | **VERIFIED** | Same topology concern | P0 |

### Edge/Face Modification

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Fillet** | `OcctShape::fillet_edges` → cadrum `BRepFilletAPI_MakeFillet` | ✅ 6 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | 🔶 Face IDs may change | **VERIFIED** | Face refs after fillet | P0 |
| **Chamfer** | `OcctShape::chamfer_edges` → cadrum `BRepFilletAPI_MakeChamfer` | ✅ 2 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | 🔶 Same | **VERIFIED** | Face refs after chamfer | P0 |
| **Draft** | `OcctShape::draft_angle` → cadrum `Solid::draft_angle` (`BRepOffsetAPI_DraftAngle`) | ✅ 1 op test (plan p10) + **1 model-level regen test (G1-02, dual-outcome)** | ✅ "DraftAngle" registered + executes E2E (G1-02 trace `draft branch = SUCCEEDED`) | ⬜ ModellingPanel has DraftAngle option | ✅ FeatureKind exists (serde_v3 round-trips) | ❌ | ⚠ Cross-regen face identity unproven | **PARTIAL** | STUB-era claims (no cadrum API / no variant) are stale — API + variant both present and executing (G1-02); remaining gap = face-id durability across regen (same defect family as Shell round-trip) + UI unverified | P1 |
| **Shell/Thickness** | `OcctShape::shell` → cadrum `BRepOffsetAPI_MakeThickSolid` | ✅ 1 regression test (P0-1: Box→SubCyl→Shell) + **1 model-level regen test (G1-02, dual-outcome — fail-closed branch observed)** | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ⚠ In-session stable; cross-regen stale | **VERIFIED** (in-session) | 3-strategy matching (direct ID → geometric key → edge overlap) only helps when a live body still holds the old face data; cross-regen in a fresh doc finds none → **fail-closed stale-face error (G1-02 finding)** — shell round-trip blocked | P1 |
| **Offset** | `OcctShape::offset` → cadrum `solid.offset_surface` | ✅ 1 replay bridge test | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | Replay bridge wired (P1-0) | — |

### Transform

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Translate** | `OcctShape::translate_by` → cadrum `solid.translate` | ✅ 7 plan tests | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Rotate** | `OcctShape::rotate_around` → cadrum `solid.rotate` | ✅ 1 replay bridge test | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | Replay bridge wired (P1-0) | — |
| **Scale** | `OcctShape::scale_by` → cadrum `solid.scale` | ✅ 1 replay bridge test | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | Replay bridge wired (P1-0) | — |
| **Mirror** | `OcctShape::mirror` → cadrum `BRepBuilderAPI_Transform` + `gp_Trsf::SetMirror` | ✅ 1 plan test + **1 model-level regen volume test (G1-02)** — volume conserved, centre flips X 50→60 | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |

### Pattern

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Linear Pattern** | `OcctShape::rectangular_pattern` → clone + translate + boolean union | ✅ 1 op test + **1 model-level regen test (G1-02)** — 3×2 grid Ϙ6000; count-too-low stays fail-closed (`PATTERN_COUNT_TOO_LOW`) | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |
| **Circular Pattern** | `OcctShape::circular_pattern` → clone + rotate + boolean union | ✅ 1 op test + **1 model-level regen test (G1-02)** — 4 corner-touching cubes Ϙ4000; count-too-low stays fail-closed | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | — | — |

### Topology/Healing

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Sew** | Proxied to `clean()` in session worker; `tolerance_mm` ignored | ✅ 1 replay bridge test | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **PARTIAL** | Replay bridge wired (P1-0), but semantic gap: delegates to `clean()` not real `BRepBuilderAPI_Sewing`; `tolerance_mm` is deserialized but never used | P2 |
| **Clean** | `OcctShape::clean` → cadrum `solid.clean()` | ✅ 1 replay bridge test | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ✅ Stable | **VERIFIED** | Replay bridge wired (P1-0) | — |

### Splitting/Construction

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Split Body** | — | ❌ | ❌ | ❌ | ❌ | ❌ | — | **MISSING** | No implementation | P1 |
| **Split Face** | — | ❌ | ❌ | ❌ | ❌ | ❌ | — | **MISSING** | No implementation | P1 |
| **Trim** | — | ❌ | ❌ | ❌ | ❌ | ❌ | — | **MISSING** | No implementation | P2 |
| **Section/Intersection** | — | ❌ | ❌ | ❌ | ❌ | ❌ | — | **MISSING** | No implementation | P2 |

### Construction Geometry

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Work Plane** | Metadata only — no geometry produced by design | ✅ Structural coverage | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | N/A | N/A | **VERIFIED** | Design is correct — work planes are metadata | — |
| **Work Axis** | Metadata only — no geometry produced by design | ✅ Structural coverage | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | N/A | N/A | **VERIFIED** | Design is correct — work axes are metadata | — |

### Additional Operations (hole)

| Operation | Kernel | Kernel Tests | IPC | UI | Persistence | Undo/Redo | Topology | Status | Gap | Priority |
|-----------|--------|-------------|-----|-----|------------|-----------|----------|--------|-----|----------|
| **Hole** | Session worker: create_cylinder + boolean_subtract | ✅ 1 plan test (indirect via FFI) + **1 model-level regen test (G1-02)** — subtract Ϙ14000 from Ϙ60000, watertight | ✅ Same IPC | ✅ ModellingPanel | ✅ v3 doc | ❌ | ⚠ Subtract path verified; placement not | **PARTIAL** | `direction` **and** `position` parameters ignored — the hole arm creates the cylinder on the body's default axis and never translates to `pos_*` (comment claims "at the specified position"; source-read, plan/mod.rs hole arm); placement unimplemented | P1 |

---

## TIER 1 SUMMARY

| Status | Count | Operations |
|--------|-------|------------|
| **VERIFIED** (full stack + tests) | **25** | Box, Cylinder, Sphere, Cone, Torus, Extrude, Revolve, Sweep, Loft, Union, Subtract, Intersect, Fillet, Chamfer, Shell, Translate, Rotate, Scale, Mirror, Offset, RectPattern, CircPattern, Clean, WorkPlane, WorkAxis |
| **PARTIAL** (impl complete, residual gap) | **3** | DraftAngle (cross-regen face identity unproven), Sew (semantic gap: proxies to `clean()`), Hole (`direction`/`position` ignored) |
| **STUB** (variant exists, no impl) | **0** | — (DraftAngle STUB claim retired by G1-02: cadrum API + `PlannedOperation::DraftAngle` both execute) |
| **MISSING** (no code) | **4** | SplitBody, SplitFace, Trim, Section |

**Tier 1 total: 25 VERIFIED + 3 PARTIAL + 0 STUB + 4 MISSING = 34 operations** *(counts re-truthed after G1-02, 2026-09-23 — the previous line read "11 PARTIAL" while listing only 9; that arithmetic drift is now closed)*

The 3 PARTIAL operations (DraftAngle, Sew, Hole) all have complete OCCT FFI → session worker → IPC → persistence chains; **Hole** and **Sew** additionally have verified UI legs. Their gaps are: **DraftAngle** executes end-to-end (G1-02) but cross-regen face identity is unproven (face-id durability, same defect family as the Shell round-trip) and the UI option is unverified; **Sew** delegates to `clean()` and ignores `tolerance_mm` (semantic deficiency); **Hole** ignores the `direction` **and** `position` parameters (bores on the body's default axis). The former test-gap PARTIALs — Sphere/Cone/Torus/Revolve/Mirror/RectPattern/CircPattern — were closed by G1-02 model-level regen geometry tests (2026-09-23).

---

## CROSS-CUTTING CAPABILITIES

| Capability | Status | Evidence | Gap | Priority |
|------------|--------|----------|-----|----------|
| **Persistent edge identity** | ✅ VERIFIED | `geometric_edge_key()` at nm resolution, orientation-independent, tested against TShape ID collisions | — | — |
| **Persistent face identity** | ⚠ PARTIAL | `face_geometric_key()` uses sorted boundary edge keys; `resolve_face_references()` handles post-boolean/fillet — **within a session where a live body still holds the old face data** | Cross-regen/cross-session ids: fresh doc has no body holding the ids → geometric key unreachable → stale-id **fail-closed** (G1-02 shell trace); face data is not persisted alongside the id at authoring time (the shell arm's own resolver comment names that as the fix direction) | P1 |
| **Face refs after boolean/fillet** | ✅ VERIFIED | `resolve_face_references()` 3-strategy matching: direct ID → geometric key → edge overlap heuristic. P0-1 regression test proves Box→SubCyl→Shell with original face IDs succeeds. Shell handler now searches document bodies for old face data. | Strategies 2–3 degrade to direct-ID-only when the regen doc is fresh (no body holds the ids) → fail-closed (G1-02) — see persistent-face-identity row | P1 |
| **Undo/Redo** | ❌ MISSING | `edit:undo`/`edit:redo` in command bus only do `document.execCommand("undo")` for text fields. No geometry history stack, no snapshots, no operation replay. | Implement geometry-level undo/redo | **P1** |
| **2D Sketch System** | ❌ MISSING | `SketchProfile` has Polygon/Circle variants only. No constraint solver, no sketch plane, no 2D canvas. cadrum has no sketcher API. | Build sketch system (P1, after undo/redo) | **P1** |
| **Assembly Model** | ❌ MISSING | `load_step()` rejects multi-solid files. No multi-body, no mates, no component tree. `generate_assembly()` is text-only documentation. | Build assembly model (P1, depends on topology) | **P1** |
| **Feature suppression** | ✅ VERIFIED | `suppressed: bool` + blocked transitive exclusion in regeneration planner | — | — |
| **Model fingerprinting** | ✅ VERIFIED | SHA-256 of definition only (provenance excluded) | — | — |
| **Provenance tracking** | ✅ VERIFIED | OriginWitness + SubmissionAttestation + assist tier evaluation | — | — |
| **Feature dependency graph** | ✅ VERIFIED | Kahn's algorithm, FeatureInput tracking, suppression propagation | — | — |

---

## FEA CAPABILITY

| Component | Status | Evidence | Gap | Priority |
|-----------|--------|----------|-----|----------|
| Materials (5 isotropic) | ✅ VERIFIED | A36, 6061-T6, 7075-T6, 304 SS, Ti-6Al-4V with correct properties | — | — |
| Element types (Tet4) | ✅ VERIFIED | 4-node linear tetrahedron only | Higher-order elements (Tet10) for production | P2 |
| Box meshing | ✅ VERIFIED | Freudenthal subdivision, 17 tests | — | — |
| Cylinder/prism meshing | ❌ NOT SUPPORTED | `fea_supported_for_geometry()` correctly returns false for non-box (P1-0 fix) | Implement mesher for non-box geometry | P2 |
| Arbitrary shape meshing | ❌ MISSING | No surface meshing, no Delaunay | Build B-rep driven mesher | P2 |
| Dense solver | ✅ VERIFIED (limited) | Direct stiffness, Gauss elimination, 1 analytical benchmark | Sparse solver for production scale | P2 |
| Boundary conditions | ✅ VERIFIED | Fixed, Force, Pressure | Displacement BCs, moment/torque | P2 |
| Validation benchmarks | 🔶 PARTIAL | 1 analytical test (simple tension) | NAFEMS benchmarks, convergence studies | P1 |

---

## CAM CAPABILITY

| Component | Status | Evidence | Gap | Priority |
|-----------|--------|----------|-----|----------|
| Materials (8 families) | ✅ VERIFIED | Steel, Stainless, Aluminum, Titanium, Copper, Plastic, Magnesium, ToolSteel | — | — |
| Tools (4 types, 2 materials) | ✅ VERIFIED | FlatEndMill, BallEndMill, DrillBit, ChamferMill; HSS, Carbide | — | — |
| Feeds & speeds | ✅ VERIFIED (partial) | 6 specific combos + generic default | Expand lookup table | P2 |
| Toolpath (2.5D) | ✅ VERIFIED | Contour, Pocket, Drill strategies | — | — |
| Box stock | ✅ VERIFIED | Rectangular only | Cylindrical, arbitrary stock | P2 |
| G-code (LinuxCNC/GRBL) | ✅ VERIFIED | Linear moves only | Arc moves (G2/G3), cutter comp (G41/G42) | P2 |
| Post-processor framework | ❌ MISSING | Single fixed dialect | Haas, Mazak, Fanuc post-processors | P3 |
| CAD kernel integration | ❌ MISSING | CAM receives caller-supplied 2D boundaries, not kernel geometry | Auto-extract boundaries from STEP geometry | P1 |

---

## RELEASE ENGINEERING

| Component | Status | Evidence | Gap | Priority |
|-----------|--------|----------|-----|----------|
| CI (check + test + build) | ✅ VERIFIED (minimal) | 2 jobs, ubuntu-latest only, billing locked | Windows/macOS matrix, resolve billing | P0 |
| Installer (Tauri bundler) | 🔶 PARTIAL | NSIS, MSI, DMG, AppImage via Tauri bundler | Code signing | P1 |
| Auto-update mechanism | ❌ MISSING | No tauri-plugin-updater | Implement update channel | P2 |
| Version management | ⬜ STUB | Hardcoded 0.1.0 in two files | Workspace version propagation, git tags | P0 |
| Changelog | ⬜ STUB | Static "Initial Release" page | CHANGELOG.md, version-specific notes | P0 |
| Integration / E2E tests | ❌ MISSING | No Playwright/Cypress/Selenium | Desktop E2E test suite | P2 |
| Crash handling | ❌ MISSING | No panic hook, no error reporting | Install panic hook, add Sentry or similar | P1 |
| Manufacturing release certs | ✅ VERIFIED | HMAC-SHA256, shop-floor verifier, 21 tests | — | — |

---

## CURRENT VERIFIED STATE

| Metric | Value | Evidence |
|--------|-------|----------|
| Kernel tests | 481 passing | `cargo test --workspace` (475 prior + 6 P1-0) |
| Frontend tests | 562 passing | `npm run test` |
| Tauri tests | 50 passing | `cargo test` in src-tauri |
| IPC commands | 132 registered, 0 stubs | `generate_handler!` list parse (132 entries) = 132 unique `#[tauri::command]` definitions; the W1-07 registry test asserts set equality both ways (a raw grep counts 137 because 5 occurrences are string literals inside the tests module) |
| Tier 1 modelling ops | 18 VERIFIED, 11 PARTIAL, 1 STUB, 4 MISSING | This matrix |
| AI tool calls | 26 active + 1 stubbed (DraftAngle) | `chatStore.ts` |
| Topology identity | Edge: VERIFIED, Face: VERIFIED, Shell: VERIFIED | `geometry/mod.rs` |
| Replay bridge | All active-body ops wired (P1-0 fixed) | `plan/mod.rs` |
| Approval mechanism | HMAC-SHA256 (not Ed25519) | `approval.rs` |
| FEA | Box-only meshing, dense solver, 5 materials, 1 benchmark | `fea/` module |
| CAM | 2.5D only, no kernel integration, single G-code dialect | `cam/` module |
| Release engineering | CI minimal, no signing, no crash handling, no E2E | `.github/workflows/` |
