# Watertightness

Understanding watertightness — the fundamental property that makes a solid a
solid — and how ZylForge validates, reports, and uses shell closure to ensure
geometry integrity.

## Overview

A **watertight** solid is one whose boundary is completely closed — there are no
gaps or open edges through which the interior would be exposed. Watertightness
is one of the core shell-validation checks ZylForge runs on every shape, and
it is a prerequisite for:

- **Volume measurement**: A watertight solid encloses a definite volume
- **Boolean operations**: Union, subtract, and intersect require closed shells
- **FEA meshing**: Finite element analysis needs a closed boundary to generate a mesh
- **STEP export**: Other CAD systems expect watertight geometry
- **3D printing**: Slicers require watertight meshes

This guide explains what watertightness means, how it is checked, why it
matters, and how to fix non-watertight geometry.

## What Watertight Means

A solid is watertight when:

1. **Every boundary edge is shared by exactly two faces** (incidence-2)
2. **There are no open edges or gaps** in the shell
3. **Face normals point outward** consistently

```text
Watertight (closed shell):

    ┌─────────────────┐
    │                 │    Every edge is shared by 2 faces.
    │    Solid        │    No boundary edges.
    │    interior     │    Normals point outward.
    │                 │
    └─────────────────┘

Non-watertight (open shell):

    ┌─────────────────┐
    │                 │    Top edge has only 1 face.
    │    Solid        │    Gap at the top.
    │    interior     │    Volume is not enclosed.
    │                 │
    └────────────────
         ↑ gap (boundary edge)
```

### Formal Definition

In topological terms, a shell is closed (watertight) when:

- Every edge in the shell has **edge incidence 2** (shared by exactly 2 faces)
- The shell has **no boundary edges** (edges with incidence 1)
- The shell is **orientable** (face normals can be consistently outward)

The kernel checks these conditions by iterating over every edge and counting
how many faces share it.

## How the Kernel Checks Watertightness

The kernel performs these checks on every imported or created solid:

### 1. Edge Incidence Check

For every edge in the shell, count how many faces share it:

| Incidence | Meaning | Result |
|-----------|---------|--------|
| 0 | Orphan edge (not connected to any face) | ❌ FAIL |
| 1 | Boundary edge (open shell) or seam | ⚠️ Check if seam |
| 2 | Normal (shared by 2 faces) | ✅ PASS |
| 3+ | Non-manifold edge | ❌ FAIL |

### 2. Seam Detection

A closed surface like a cylinder has a **seam** — the single edge where the
surface meets itself. The seam has incidence 1, but it is internal to the
closed shell, not a boundary edge.

```text
Cylinder topology:

Top face (circle)
├── Wire: 1 circular edge
Lateral face (cylinder surface)
├── Wire 1: top circular edge (shared with top face)
├── Wire 2: bottom circular edge (shared with bottom face)
└── Seam: vertical edge (incidence 1, but internal)
Bottom face (circle)
├── Wire: 1 circular edge
```

The kernel distinguishes a seam from a genuine boundary edge by checking
whether the edge is on a closed shell. If the shell is closed except for
seam edges, it is watertight.

### 3. Orientation Check

Face normals must point **outward** — away from the solid's interior. The
kernel checks that adjacent faces have consistent normals (the shared edge
has opposite orientation in each face).

### 4. Self-Intersection Check

The kernel checks whether any faces overlap or intersect each other. A
self-intersecting shell is not watertight even if every edge has incidence 2.

## Validation Results

ZylForge reports watertightness honestly:

| Result | Meaning |
|--------|---------|
| ✅ PASS | Shell is closed, watertight, manifold |
| ⚠️ WARNING | Shell has seam edges (normal for cylinders) |
| ❌ FAIL | Shell has boundary edges (open) or non-manifold edges |
| ⚠️ UNAVAILABLE | Could not run the check (e.g., missing data) |

The validation panel shows:

```text
┌─────────────────────────────────────────────────────┐
│ Shell Validation                                      │
│                                                       │
│ Closed shell:     ✅ PASS                            │
│ Boundary edges:   0                                   │
│ Non-manifold:     0                                   │
│ Orientation:      ✅ PASS                            │
│ Self-intersection: ✅ PASS                           │
│                                                       │
│ Watertight: Yes                                       │
└─────────────────────────────────────────────────────┘
```

## Why Watertightness Matters

### Volume Measurement

A watertight solid encloses a definite volume. The kernel measures this volume
from the B-Rep, not from an approximation:

```text
Watertight box (100×50×20 mm):
  Volume = 100,000 mm³ (exact, from B-Rep)

Open box (missing top face):
  Volume = undefined (not a closed solid)
  The kernel reports: "Open shell — volume may be unreliable"
```

### Boolean Operations

Boolean operations (union, subtract, intersect) require both operands to be
watertight:

```text
Watertight base + Watertight tool → Boolean works
Open base + Watertight tool → Boolean fails (open shell)
Watertight base + Open tool → Boolean fails (open shell)
```

### FEA Meshing

Finite element analysis requires a closed boundary to generate a mesh:

```text
Watertight solid → Mesh generation succeeds
Open shell → Mesh generation fails (gap in boundary)
```

### STEP Export

Other CAD systems expect watertight geometry. Exporting an open shell may:

- Produce a file that other systems reject
- Cause the other system to report errors
- Result in geometry that looks correct but has hidden gaps

### 3D Printing

Slicers (software that prepares models for 3D printing) require watertight
meshes:

```text
Watertight mesh → Slicer generates toolpath
Open mesh → Slicer reports errors or produces failed prints
```

## Common Causes of Non-Watertight Geometry

### Missing Faces

The most common cause: a face is missing from the shell, leaving a gap.

```text
Box with missing top face:

    ┌─────────────────┐
    │                 │    Top face is missing.
    │    Solid        │    Top edges are boundary edges.
    │    interior     │    Shell is open.
    │                 │
    └────────────────
```

**Fix**: Add the missing face in the source CAD system, or use ZylForge's
repair tools (if available).

### Misaligned Edges

Faces don't share edges properly — there's a tiny gap between them.

```text
Two faces with misaligned edges:

    ┌──────────┐
    │  Face 1  │
    └──────────┘
         ┌──────────┐
         │  Face 2  │    Gap between Face 1 and Face 2
         └──────────┘    Edge not shared
```

**Fix**: Increase the topology tolerance in settings, or fix alignment in
the source CAD system.

### Non-Manifold Edges

An edge shared by 3 or more faces:

```text
Non-manifold edge:

    ┌──────────┐
    │  Face 1  │
    └────┬─────┘
         │ Edge shared by 3 faces
    ┌────┴─────┐
    │  Face 2  │
    └────┬─────┘
         │
    ┌────┴─────┐
    │  Face 3  │
    └──────────┘
```

**Fix**: Remove the extra face or boolean-union the bodies.

### Self-Intersecting Faces

Faces that overlap or pass through each other:

```text
Self-intersection:

    ┌──────────┐
    │  Face 1  │
    │    ┌─────┼─────┐
    │    │     │     │    Face 2 passes through Face 1
    └────┼─────┘     │
         │  Face 2   │
         └───────────┘
```

**Fix**: Fix the geometry in the source CAD system.

## Seams Are Not Openings

A cylinder has a lateral **seam** — the single edge where its surface meets
itself. The seam has incidence 1, but it is internal to the closed shell, not
a boundary edge.

```text
Cylinder with seam:

    ┌─────────────┐
    │  Top face   │
    ├─────────────┤
    │             │
    │  Lateral    │  ← Seam edge (vertical, incidence 1)
    │  face       │     But the shell is still closed
    │             │
    ├─────────────┤
    │ Bottom face │
    └─────────────┘
```

The kernel distinguishes a seam from a genuine boundary edge:

- **Seam**: Incidence 1, but the shell is closed → ✅ Watertight
- **Boundary edge**: Incidence 1, shell is open → ❌ Not watertight

This is why cylinders, cones, and spheres validate as watertight despite
having seam edges.

## Relating to Facts

Watertightness does not directly produce an engineering fact used by typed
constraints. It is part of the **validation evidence** that tells you whether
the measured geometry (volume, dimensions) is trustworthy as a solid.

If a model is not watertight:

- Volume measurements may be unreliable
- Boolean operations will fail
- FEA meshing will fail
- The geometry should not be used for engineering decisions

## Troubleshooting

### "Open shell: boundary edges found"

The model has gaps. Check:

1. Look for edges with incidence 1 (boundary edges)
2. These indicate missing faces or misaligned edges
3. Fix in the source CAD system and re-import

### "Non-manifold edges detected"

An edge is shared by 3+ faces:

1. Check for overlapping bodies that should be boolean-unioned
2. Check for faces that pass through other faces
3. Fix in the source CAD system

### "Volume may be unreliable"

The kernel detected an open shell:

1. The volume measurement is computed but may be incorrect
2. Fix the watertightness issue before using the volume for engineering

### Cylinder shows "boundary edges"

This is likely the seam, not a genuine boundary edge:

1. Check the validation panel — does it say "seam" or "boundary"?
2. If it says "seam" → ✅ The cylinder is watertight
3. If it says "boundary" → ❌ The cylinder has a gap

## Related Articles

- [Validation Basics](/help/concepts/validation-basics) — How geometry is validated
- [Geometry Basics](/help/concepts/geometry-basics) — B-Rep fundamentals
- [Topology](/help/concepts/topology) — The full topological model
- [Troubleshooting Geometry](/help/troubleshooting/geometry) — Common geometry issues
- [STEP Import](/help/tutorials/importing-cad) — Importing STEP files

## Media Placeholders

- `watertight-closed-shell.png` — A watertight solid with validation panel
- `watertight-open-shell.png` — An open shell with boundary edges highlighted
- `watertight-seam.png` — A cylinder showing the seam edge
- `watertight-missing-face.png` — A box with a missing top face
- `watertight-non-manifold.png` — A non-manifold edge example
- `watertight-self-intersection.png` — Self-intersecting faces
- `watertight-validation-panel.png` — The validation panel showing all checks
