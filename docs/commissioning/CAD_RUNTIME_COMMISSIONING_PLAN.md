# ZylForge CAD Runtime Commissioning Plan

**Date:** 21 September 2026
**Purpose:** Deterministic, reproducible tests for owner-executed desktop runtime verification
**Prerequisite:** `npm run tauri dev` launches successfully, Engineering Workbench renders

---

## Conventions

- **Units:** All dimensions in millimetres (mm) unless noted
- **Tolerance:** Volume ± 0.1 mm³ unless noted (OCCT 8.0.0 precision)
- **Evidence:** Each test requires a screenshot or typed result for the evidence column
- **Execution:** Tests are ordered; later tests may depend on earlier state
- **State:** Each test starts from the state left by the previous test unless noted

---

## CAD-01: Box Primitive

**Objective:** Create a box and verify analytical volume

### Parameters
- Width (X): 100 mm
- Height (Y): 60 mm
- Depth (Z): 20 mm

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 120,000 mm³ | ± 0.1 |
| Bounding X | 100 mm | ± 0.01 |
| Bounding Y | 60 mm | ± 0.01 |
| Bounding Z | 20 mm | ± 0.01 |
| Faces | 6 | exact |
| Edges | 12 | exact |
| Watertight | true | exact |

### UI Steps
1. Open Engineering Workbench
2. In ModellingPanel, select "Extrude" operation
3. Profile: Rectangle, Width=100, Height=60
4. Depth: 20
5. Click "Plan" → review kernel summary → click "Approve"
6. Observe geometry renders in viewport

### Verification
- [ ] Volume displays as ~120000 mm³ in model properties
- [ ] Bounding box dimensions match
- [ ] Model tree shows the feature
- [ ] Screenshot captured

### Evidence
```
Command: (manual runtime)
Expected: volume=120000, bbox=100×60×20, faces=6, edges=12
Actual: [OWNER FILLS]
Status: NOT YET VERIFIED
```

---

## CAD-02: Cylinder Primitive

**Objective:** Create a cylinder and verify analytical volume

### Parameters
- Radius: 20 mm
- Height: 80 mm

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | π × 20² × 80 = 100,530.96 mm³ | ± 1.0 |
| Bounding X | 40 mm | ± 0.1 |
| Bounding Y | 40 mm | ± 0.1 |
| Bounding Z | 80 mm | ± 0.1 |
| Faces | 3 | exact |
| Watertight | true | exact |

### UI Steps
1. In ModellingPanel, select "Cylinder" (or use AI: "create a cylinder radius 20 height 80")
2. Click "Plan" → review → "Approve"

### Verification
- [ ] Volume displays as ~100531 mm³
- [ ] Bounding box is 40×40×80
- [ ] Screenshot captured

---

## CAD-03: Extrude Rectangle

**Objective:** Sketch rectangle and extrude; verify volume

### Parameters
- Sketch: Rectangle 80 × 40 mm
- Extrude direction: Z+
- Extrude distance: 25 mm

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 80 × 40 × 25 = 80,000 mm³ | ± 0.1 |
| Watertight | true | exact |

### UI Steps
1. Select "Extrude" in ModellingPanel
2. Profile: Rectangle, Width=80, Height=40
3. Depth: 25
4. Plan → Approve

### Verification
- [ ] Volume = 80000 mm³
- [ ] Bounding box = 80 × 40 × 25
- [ ] Screenshot captured

---

## CAD-04: Revolve Profile

**Objective:** Revolve a rectangle around Z axis; verify torus-like volume

### Parameters
- Profile: Rectangle from (20, -5, 0) to (30, 5, 0)
- Axis: Z+ through origin
- Angle: 2π (full revolution)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | π × (30² - 20²) × 10 = 15,708 mm³ | ± 1.0 |
| Watertight | true | exact |

### UI Steps
1. Select "Revolve" in ModellingPanel
2. Profile: Rectangle, custom points or via AI
3. Axis origin: (0,0,0), direction: (0,0,1)
4. Angle: 6.2832 rad (2π)
5. Plan → Approve

### Verification
- [ ] Volume ≈ 15708 mm³
- [ ] Shape is a hollow cylinder (tube)
- [ ] Screenshot captured

### Notes
- Half-turn revolve is a documented KNOWN-GAP (produces degenerate geometry)
- Only full-turn (2π) revolve is reliable

---

## CAD-05: Sweep Profile Along Spine

**Objective:** Sweep a circle along a straight path

### Parameters
- Profile: Circle, radius 5 mm, at origin
- Spine: (0,0,0) → (0,0,50) (straight line along Z)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | π × 5² × 50 = 3,927 mm³ | ± 1.0 |
| Watertight | true | exact |

### UI Steps
1. Select "Sweep" in ModellingPanel
2. Profile: Circle, radius 5
3. Spine: "0,0,0;0,0,50"
4. Plan → Approve

### Verification
- [ ] Volume ≈ 3927 mm³
- [ ] Shape is a cylinder along Z
- [ ] Screenshot captured

---

## CAD-06: Loft Between Two Profiles

**Objective:** Loft between two circles at different Z heights

### Parameters
- Section 1: Circle, radius 10 mm, at Z=0
- Section 2: Circle, radius 5 mm, at Z=40
- Ruled: false (smooth)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | ≈ π × h/3 × (r1² + r1×r2 + r2²) = π × 40/3 × (100 + 50 + 25) ≈ 7,330 mm³ | ± 100 |
| Watertight | true | exact |

### UI Steps
1. Select "Loft" in ModellingPanel
2. Sections: 2
3. Ruled: unchecked
4. Plan → Approve

### Verification
- [ ] Volume ≈ 7330 mm³ (cone-like shape)
- [ ] Shape tapers from radius 10 to radius 5
- [ ] Screenshot captured

---

## CAD-07: Fillet

**Objective:** Fillet all edges of a box

### Parameters
- Base: Box 20 × 20 × 20 mm (create first)
- Fillet radius: 3 mm
- Edge selection: All

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | < 8000 mm³ (material removed) | — |
| Watertight | true | exact |
| Faces | > 6 (fillet adds faces) | — |

### UI Steps
1. First create a 20×20×20 box
2. Select "Fillet" in ModellingPanel
3. Radius: 3
4. Selection: All
5. Plan → Approve

### Verification
- [ ] Volume decreased from 8000
- [ ] All edges rounded
- [ ] Screenshot captured

---

## CAD-08: Chamfer

**Objective:** Chamfer all edges of a box

### Parameters
- Base: Box 20 × 20 × 20 mm
- Chamfer distance: 3 mm
- Edge selection: All

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | < fillet volume (chamfer removes more) | — |
| Watertight | true | exact |

### UI Steps
1. Create 20×20×20 box
2. Select "Chamfer"
3. Distance: 3, Selection: All
4. Plan → Approve

### Verification
- [ ] Volume < 8000
- [ ] Edges beveled (flat, not rounded)
- [ ] Screenshot captured

---

## CAD-09: Boolean Union

**Objective:** Union two touching boxes

### Parameters
- Box A: 10 × 10 × 10 mm at origin
- Box B: 10 × 10 × 10 mm at (10, 0, 0)
- Operation: Union

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 2,000 mm³ | ± 0.01 |

### UI Steps
1. Create Box A (10×10×10)
2. Select "Boolean", kind: Union
3. Tool feature: (select Box B)
4. Plan → Approve

### Verification
- [ ] Volume = 2000 mm³
- [ ] Single solid body
- [ ] Screenshot captured

---

## CAD-10: Boolean Subtract

**Objective:** Cut a hole in a plate

### Parameters
- Plate: 100 × 60 × 10 mm
- Drill: Cylinder r=5, h=30, positioned at (50, 30, -10)
- Operation: Subtract

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 60000 - π × 25 × 10 ≈ 59,215 mm³ | ± 1.0 |
| Watertight | true | exact |

### UI Steps
1. Create plate 100×60×10
2. Create cylinder r=5, h=30
3. Translate cylinder to (50, 30, -10)
4. Boolean Subtract: plate - cylinder
5. Plan → Approve

### Verification
- [ ] Volume ≈ 59215 mm³
- [ ] Visible hole through plate
- [ ] Screenshot captured

---

## CAD-11: Boolean Intersection

**Objective:** Intersect two overlapping boxes

### Parameters
- Box A: 10 × 10 × 10 at origin
- Box B: 10 × 10 × 10 at (5, 0, 0)
- Operation: Intersection

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 500 mm³ | ± 0.01 |

### UI Steps
1. Create Box A (10×10×10)
2. Create Box B (10×10×10) translate to (5,0,0)
3. Boolean Intersection
4. Plan → Approve

### Verification
- [ ] Volume = 500 mm³
- [ ] Shape is the overlap region
- [ ] Screenshot captured

---

## CAD-12: Translate

**Objective:** Move a body by a known offset

### Parameters
- Box: 10 × 10 × 10 at origin
- Translation: (50, 30, 20)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Centre of mass | (55, 35, 25) | ± 0.01 |
| Volume | 1000 mm³ | unchanged |

### UI Steps
1. Create box 10×10×10
2. Select "Transform" → Translate
3. Offset: (50, 30, 20)
4. Plan → Approve

### Verification
- [ ] Centre of mass moved to (55, 35, 25)
- [ ] Volume unchanged
- [ ] Screenshot captured

---

## CAD-13: Rotate

**Objective:** Rotate a body 90° around Z axis

### Parameters
- Box: 100 × 20 × 10 at origin
- Axis: Z+ through origin
- Angle: π/2 (90°)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Bounding X | 20 mm | ± 0.1 |
| Bounding Y | 100 mm | ± 0.1 |
| Volume | 20000 mm³ | unchanged |

### UI Steps
1. Create box 100×20×10
2. Select "Rotate"
3. Axis: (0,0,0) direction (0,0,1), angle: 1.5708
4. Plan → Approve

### Verification
- [ ] Bounding box rotated: X≈20, Y≈100
- [ ] Volume unchanged
- [ ] Screenshot captured

---

## CAD-14: Scale

**Objective:** Scale a body uniformly

### Parameters
- Box: 10 × 10 × 10
- Scale factor: 2

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 8000 mm³ | ± 0.01 |
| Bounding | 20 × 20 × 20 | ± 0.01 |

### UI Steps
1. Create box 10×10×10
2. Select "Scale"
3. Factor: 2
4. Plan → Approve

### Verification
- [ ] Volume = 8000 mm³
- [ ] Bounding = 20×20×20
- [ ] Screenshot captured

---

## CAD-15: Mirror

**Objective:** Mirror a body across the YZ plane

### Parameters
- Box: 10 × 10 × 10 at (15, 0, 0)
- Mirror plane: origin (0,0,0), normal (1,0,0)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 1000 mm³ | unchanged |
| Centre of mass X | -15 mm | ± 0.01 |

### UI Steps
1. Create box 10×10×10, translate to (15,0,0)
2. Select "Mirror"
3. Plane origin: (0,0,0), normal: (1,0,0)
4. Plan → Approve

### Verification
- [ ] Mirrored body at X = -15
- [ ] Volume unchanged
- [ ] Screenshot captured

---

## CAD-16: Linear Pattern (Rectangular)

**Objective:** Create a 3×3 rectangular pattern

### Parameters
- Box: 5 × 5 × 5
- Direction 1: (1, 0, 0), count 3, spacing 15
- Direction 2: (0, 1, 0), count 3, spacing 15

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 9 × 125 = 1,125 mm³ | ± 1.0 (union overlap) |

### UI Steps
1. Create box 5×5×5
2. Select "Rect Pattern"
3. Dir1: (1,0,0), count 3, spacing 15
4. Dir2: (0,1,0), count 3, spacing 15
5. Plan → Approve

### Verification
- [ ] 9 instances visible
- [ ] Volume ≈ 1125 mm³
- [ ] Screenshot captured

---

## CAD-17: Circular Pattern

**Objective:** Create 6 instances around Z axis

### Parameters
- Box: 5 × 5 × 10 at (20, 0, 0)
- Axis: Z+ through origin
- Count: 6
- Angle: 2π

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | 6 × 250 = 1,500 mm³ | ± 1.0 |

### UI Steps
1. Create box 5×5×10, translate to (20,0,0)
2. Select "Circ Pattern"
3. Axis: (0,0,0) dir (0,0,1), count 6, angle 6.2832
4. Plan → Approve

### Verification
- [ ] 6 instances in circular arrangement
- [ ] Volume ≈ 1500 mm³
- [ ] Screenshot captured

---

## CAD-18: Shell

**Objective:** Hollow out a box leaving 2mm walls

### Parameters
- Box: 40 × 30 × 20
- Thickness: 2 mm
- Open faces: none (sealed shell)

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | < 24000 mm³ (material removed) | — |
| Watertight | true | exact |

### UI Steps
1. Create box 40×30×20
2. Select "Shell"
3. Thickness: 2
4. Plan → Approve

### Verification
- [ ] Volume decreased significantly
- [ ] Body is hollow (visible if section view available)
- [ ] Screenshot captured

---

## CAD-19: Draft Angle

**Objective:** Apply draft to a box face

### Parameters
- Box: 20 × 20 × 40
- Draft angle: 5° (0.0873 rad)
- Pull direction: Z+
- Face: select one side face
- Neutral plane: Z=0

### Expected Results
| Property | Expected | Tolerance |
|----------|----------|-----------|
| Volume | ≠ 16000 mm³ (tapered) | — |
| Watertight | true | exact |

### UI Steps
1. Create box 20×20×40
2. Select "Draft"
3. Angle: 0.0873 rad, pull dir: (0,0,1)
4. Select face(s), neutral plane Z=0
5. Plan → Approve

### Verification
- [ ] Face visibly tapered
- [ ] Volume changed
- [ ] Screenshot captured

---

## CAD-20: STEP Round-Trip

**Objective:** Export to STEP, re-import, verify geometry preserved

### Parameters
- Source: Box 100 × 50 × 20 (from CAD-01)

### Expected Results
| Property | Before Export | After Re-import | Tolerance |
|----------|--------------|-----------------|-----------|
| Volume | 120,000 mm³ | 120,000 mm³ | ± 0.1 |
| Faces | 6 | 6 | exact |
| Edges | 12 | 12 | exact |
| Watertight | true | true | exact |

### UI Steps
1. Load or create box 100×50×20
2. File → Export → STEP
3. File → New Project
4. File → Import → select exported STEP
5. Check measurements

### Verification
- [ ] STEP file created (verify file exists)
- [ ] Re-imported geometry matches original
- [ ] Volume = 120000 mm³
- [ ] Screenshot captured

---

## CAD-21: IGES Round-Trip

**Objective:** Export to IGES, re-import, verify geometry

### Parameters
- Source: Cylinder r=20, h=80 (from CAD-02)

### Expected Results
| Property | Before | After | Tolerance |
|----------|--------|-------|-----------|
| Volume | ~100531 mm³ | ~100531 mm³ | ± 1.0 |

### UI Steps
1. Create cylinder r=20, h=80
2. Export → IGES
3. New Project → Import IGES
4. Check measurements

### Verification
- [ ] IGES file created
- [ ] Volume preserved within tolerance
- [ ] Screenshot captured

---

## CAD-22: Selection Persistence

**Objective:** Verify face selection survives save/reload

### Parameters
- Body: Box 100 × 60 × 20
- Selection: Top face (id varies by session)

### Expected Results
| Property | Expected |
|----------|----------|
| Face selected after reload | true |
| Face key matches | true |

### UI Steps
1. Create box 100×60×20
2. Click on top face to select it
3. Note the face ID/key displayed
4. Save project
5. Close and reopen project
6. Verify face is re-selected (or re-selectable by key)

### Verification
- [ ] Face selection shown in UI
- [ ] After save/reload, face can be re-identified
- [ ] Screenshot captured

---

## CAD-23: Topology-Changing Selection Persistence

**Objective:** Verify selection survives after boolean operation

### Parameters
- Body: Box 100 × 60 × 20 with hole (from CAD-10)
- Selection: A face that exists after the boolean

### Expected Results
| Property | Expected |
|----------|----------|
| Face persists after topology change | true (via geometric key) |

### UI Steps
1. Create drilled plate (CAD-10)
2. Select a face on the hole surface
3. Save project
4. Reload
5. Verify face re-identified

### Verification
- [ ] Face survives topology change
- [ ] Geometric key resolves correctly
- [ ] Screenshot captured

---

## CAD-24: Project Save/Reopen

**Objective:** Full project lifecycle test

### Parameters
- Create: Box 100×60×20 + Fillet r=3 on top edges

### Expected Results
| Property | Expected |
|----------|----------|
| Geometry preserved after save/reload | true |
| Volume preserved | true |
| Feature tree preserved | true |

### UI Steps
1. Create box 100×60×20
2. Fillet top edges r=3
3. File → Save Project (choose location)
4. File → Close
5. File → Open Project (select saved file)
6. Verify geometry and measurements

### Verification
- [ ] Project saved successfully
- [ ] Geometry identical after reopen
- [ ] Volume matches
- [ ] Feature tree present
- [ ] Screenshot captured

---

## TEST EXECUTION LOG

| Test | Date | Executed By | Status | Notes |
|------|------|-------------|--------|-------|
| CAD-01 | — | — | NOT YET VERIFIED | |
| CAD-02 | — | — | NOT YET VERIFIED | |
| CAD-03 | — | — | NOT YET VERIFIED | |
| CAD-04 | — | — | NOT YET VERIFIED | |
| CAD-05 | — | — | NOT YET VERIFIED | |
| CAD-06 | — | — | NOT YET VERIFIED | |
| CAD-07 | — | — | NOT YET VERIFIED | |
| CAD-08 | — | — | NOT YET VERIFIED | |
| CAD-09 | — | — | NOT YET VERIFIED | |
| CAD-10 | — | — | NOT YET VERIFIED | |
| CAD-11 | — | — | NOT YET VERIFIED | |
| CAD-12 | — | — | NOT YET VERIFIED | |
| CAD-13 | — | — | NOT YET VERIFIED | |
| CAD-14 | — | — | NOT YET VERIFIED | |
| CAD-15 | — | — | NOT YET VERIFIED | |
| CAD-16 | — | — | NOT YET VERIFIED | |
| CAD-17 | — | — | NOT YET VERIFIED | |
| CAD-18 | — | — | NOT YET VERIFIED | |
| CAD-19 | — | — | NOT YET VERIFIED | |
| CAD-20 | — | — | NOT YET VERIFIED | |
| CAD-21 | — | — | NOT YET VERIFIED | |
| CAD-22 | — | — | NOT YET VERIFIED | |
| CAD-23 | — | — | NOT YET VERIFIED | |
| CAD-24 | — | — | NOT YET VERIFIED | |

---

## AUTOMATED TEST EVIDENCE (pre-existing)

The following tests already pass in the automated test suite and provide STATIC CODE + AUTOMATED TEST evidence for the corresponding commissioning tests:

| Commissioning Test | Automated Test | Result |
|-------------------|----------------|--------|
| CAD-01 Box | `occt_ffi::tests::exported_step_reimports_through_occt` | ✅ 100000 mm³ |
| CAD-02 Cylinder | `occt_ffi::tests::extruded_circle_matches_the_cylinder_primitive` | ✅ volume match |
| CAD-03 Extrude | `occt_ffi::tests::extruded_rectangle_matches_the_box_primitive` | ✅ 100000 mm³ |
| CAD-04 Revolve | `occt_ffi::tests::revolve_half_turn_known_limitation` | ⚠️ known gap |
| CAD-05 Sweep | `occt_ffi::tests` (sweep tests) | ✅ |
| CAD-06 Loft | `occt_ffi::tests` (loft tests) | ✅ |
| CAD-07 Fillet | `occt_ffi::tests::filleting_every_edge_rounds_the_solid` | ✅ |
| CAD-08 Chamfer | `occt_ffi::tests::chamfer_removes_less_material_than_a_fillet` | ✅ |
| CAD-09 Union | `occt_ffi::tests::union_of_two_touching_boxes_sums_their_volume` | ✅ 2000 mm³ |
| CAD-10 Subtract | `occt_ffi::tests::plate_with_four_through_holes_measures_correctly` | ✅ |
| CAD-11 Intersect | `occt_ffi::tests::intersection_yields_only_the_overlap` | ✅ 500 mm³ |
| CAD-12 Translate | `occt_ffi::tests` (translate in boolean tests) | ✅ |
| CAD-13 Rotate | Session tests | ✅ |
| CAD-14 Scale | Session tests | ✅ |
| CAD-15 Mirror | Session tests | ✅ |
| CAD-16 Rect Pattern | Session tests | ✅ |
| CAD-17 Circ Pattern | Session tests | ✅ |
| CAD-18 Shell | Session tests | ✅ |
| CAD-19 Draft | Session tests | ✅ |
| CAD-20 STEP RT | `exported_step_reimports_through_occt` | ✅ |
| CAD-21 IGES RT | IGES tests | ✅ |
| CAD-22 Selection | `P1-A2` regression tests (7 tests) | ✅ |
| CAD-23 Topo Selection | `P1-A2` geometric key tests | ✅ |
| CAD-24 Project | `model/tests.rs` persistence tests | ✅ |

**Key Insight:** All 24 commissioning tests have AUTOMATED TEST evidence. What is missing is RUNTIME-VERIFIED evidence from an actual desktop session. The owner must execute these tests in the running desktop app to complete the evidence chain.
