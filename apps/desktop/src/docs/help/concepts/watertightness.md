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
- **CAM toolpath generation**: CNC software needs closed boundaries for containment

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

## How ZylForge Checks Watertightness

After every geometry operation, ZylForge runs a **shell validation** that
checks:

| Check | What it verifies | Pass condition |
|-------|-----------------|----------------|
| Closed shell | All faces form a complete boundary | Zero boundary edges |
| Boundary edges | Each edge is shared by exactly 2 faces | No edges with incidence 1 (except seams) |
| Non-manifold | No edge is shared by 3+ faces | No edges with incidence ≥ 3 |
| Orientation | Face normals point outward | Consistent winding |
| Self-intersection | No faces overlap | No geometric overlap |

The validation runs automatically after every operation — you don't need to
trigger it manually. The results appear in the model tree and in the
measurement panel.

### The Boundary Edge Check

The most important check is the **boundary edge check**: an edge is a
boundary edge if it is shared by fewer than 2 faces. On a closed solid,
every edge should be shared by exactly 2 faces.

```text
Example: Box (watertight)

    Edge A: shared by Face 1 (bottom) and Face 3 (front) → incidence 2 ✓
    Edge B: shared by Face 1 (bottom) and Face 5 (left)  → incidence 2 ✓
    ... all 12 edges have incidence 2 → watertight ✓

Example: Open box (missing top face, NOT watertight)

    Edge C (top front): shared by Face 3 (front) only → incidence 1 ✗
    Edge D (top back):  shared by Face 4 (back) only  → incidence 1 ✗
    ... 4 boundary edges detected → NOT watertight ✗
```

### Seam vs. Boundary Edge

A cylinder has edges with incidence 1 (the seam where the lateral surface
wraps around). These are **not** boundary edges — they are topological
artifacts of how the cylinder surface is parameterized. ZylForge
distinguishes seams from genuine boundary edges by checking whether the
edge is on a closed shell.

```text
Cylinder:
    Seam edge: incidence 1, but on a closed shell → NOT a boundary edge ✓
    Circular edge (top): incidence 2 (shared by top face and lateral) → ✓
    Circular edge (bottom): incidence 2 (shared by bottom face and lateral) → ✓
    → Watertight ✓

Open cylinder (missing top cap):
    Top circular edge: incidence 1 (shared by lateral face only) → boundary edge ✗
    → NOT watertight ✗
```

## Why Watertightness Matters

### Volume Measurement

The kernel computes volume using the divergence theorem:

```text
V = (1/3) ∮_S  r · n  dA
```

This integral only makes sense over a **closed** surface `S`. If the shell
is open, the integral is undefined — the kernel cannot determine what is
"inside" and what is "outside." The kernel returns 0 for open shells.

### Boolean Operations

Boolean operations (union, subtract, intersect) require both input solids
to be watertight. The algorithm determines which points are inside or
outside each solid by checking whether a ray from the point crosses the
shell boundary an odd number of times. This test only works on closed
shells.

```text
Point-in-solid test (ray casting):

    Point P outside: ray crosses shell 0 times (even) → outside
    Point P inside:  ray crosses shell 1 time  (odd)  → inside

    This only works if the shell is closed. An open shell gives
    ambiguous results — the ray might cross 0 times for a point
    that is geometrically "inside" the gap.
```

### FEA Meshing

The finite element mesher generates a volumetric tetrahedral mesh from the
boundary surface mesh. It needs a closed boundary to determine where to
place interior nodes. An open shell produces a mesh with exposed interior
faces — the analysis results would be meaningless.

### STEP Export

The STEP (ISO 10303) standard requires closed shells for solid
representations. Other CAD systems (SolidWorks, Fusion 360, CATIA) will
reject or warn on STEP files with open shells. If you export non-watertight
geometry, the receiving system may:

- Refuse to import the file
- Import it as a surface body (not a solid)
- Silently convert it to a mesh approximation

### 3D Printing

Slicers (Cura, PrusaSlicer, etc.) require watertight meshes to determine
the interior volume for infill generation. A non-watertight mesh causes:

- Missing or incorrect infill
- Gaps in the printed part
- Slicer errors or warnings

## Common Causes of Non-Watertight Geometry

### 1. Imported Geometry with Gaps

STEP files from other CAD systems may have tiny gaps between faces due to:

- Different tolerance settings between the exporting and importing kernels
- Floating-point rounding during unit conversion
- Translation between different B-Rep kernels (e.g., Parasolid to OCCT)

**Fix**: Use the **Sew** operation with a tolerance slightly larger than the
gap size. Sew merges coincident edges and closes small gaps automatically.

### 2. Open Profiles Extruded

If you extrude a sketch profile that is not fully closed (has a gap at one
corner), the resulting solid will have an open edge along that gap.

**Fix**: Check the sketch for closure before extruding. ZylForge highlights
open profiles in the sketch editor.

### 3. Boolean Operations on Non-Watertight Inputs

If either input to a Boolean operation is non-watertight, the result is
also non-watertight (or the operation fails entirely).

**Fix**: Validate both inputs before performing Boolean operations.

### 4. Fillet/Chamfer Failures

Fillet and chamfer can create non-watertight geometry when:

- The fillet radius is too large for the edge geometry
- Adjacent fillets interfere with each other
- The edge is degenerate (zero length) or has complex curvature

**Fix**: Reduce the fillet radius, or fillet edges in smaller groups to
identify which edge causes the failure.

### 5. Imported Meshes (STL/OBJ)

Mesh files are inherently approximations and may have:

- T-junctions (vertices that don't align with edge midpoints)
- Gaps between triangles (non-manifold edges)
- Inverted normals (triangles facing inward)

**Fix**: Use mesh repair tools before importing, or use ZylForge's mesh
import with the "repair" option enabled.

## The Sew Operation

The **Sew** operation is the primary tool for fixing non-watertight geometry.
It:

1. Identifies edges that are within the tolerance distance of each other
2. Merges coincident edges into shared edges
3. Closes gaps smaller than the tolerance
4. Reports how many gaps were closed

```text
Before Sew:
    Face A ──gap── Face B
    (2 separate edges, each with incidence 1)

After Sew (tolerance > gap size):
    Face A ──shared edge── Face B
    (1 shared edge, incidence 2)
```

### Sew Tolerance

The default sew tolerance is **0.001 mm** (the topology tolerance). You can
specify a larger tolerance for geometry with bigger gaps:

| Gap size | Recommended tolerance |
|----------|----------------------|
| < 0.001 mm | 0.001 mm (default) |
| 0.001 – 0.01 mm | 0.01 mm |
| 0.01 – 0.1 mm | 0.1 mm |
| > 0.1 mm | Manual repair needed |

> **Warning**: A tolerance that is too large can merge edges that should be
> separate, creating non-manifold topology. Always use the smallest tolerance
> that closes the gaps.

## Validation Workflow

ZylForge provides a complete validation workflow:

### Step 1: Run Validation

After any modelling operation, check the validation status in the model tree.
Green checkmarks indicate passed checks; red X marks indicate failures.

### Step 2: Identify Boundary Edges

If the shell is not watertight, the kernel reports the number of boundary
edges. Use the **Select Boundary Edges** command to highlight them in the
viewport — they appear as red edges.

### Step 3: Determine the Cause

Boundary edges usually indicate:

- A missing face (add the face or use Sew)
- A misaligned face (reposition or re-create the face)
- A tiny gap (use Sew with appropriate tolerance)

### Step 4: Fix and Re-validate

Apply the fix (Sew, add face, re-model) and re-run validation. Repeat until
the shell is watertight.

## Mathematical Foundation: Shell Closure

A shell is formally **closed** if and only if its boundary is empty. The
boundary of a shell is the set of edges that belong to an odd number of
faces in the shell. For a well-formed B-Rep solid:

- Every edge belongs to exactly 2 faces → boundary is empty → shell is closed
- An edge belonging to 1 face is a boundary edge → shell is open
- An edge belonging to 3+ faces is non-manifold → shell is invalid

This is equivalent to the **mod-2 boundary condition** from algebraic
topology: ∂² = 0 (the boundary of a boundary is empty). For a solid, the
boundary is the shell, and the boundary of the shell (its boundary edges)
must be empty for the shell to be closed.

## Watertightness vs. Manifoldness

These are related but distinct properties:

| Property | Meaning | Required for |
|----------|---------|-------------|
| Watertight | Shell is closed (no boundary edges) | Volume, Boolean, FEA |
| Manifold | Every edge has incidence exactly 2 | All operations |
| Orientable | Face normals are consistent | Rendering, export |

A solid can be:

- **Watertight but non-manifold**: Closed shell, but some edges have incidence 3+
  (invalid for most operations)
- **Manifold but not watertight**: Every edge has incidence 2, but the shell has
  two disconnected components (rare, usually an error)
- **Both watertight and manifold**: The ideal state for a valid solid

ZylForge checks all three properties independently and reports each one
separately in the validation summary.

## Best Practices

1. **Validate after every operation**: Don't assume a Boolean or fillet
   produced watertight geometry — check it. Validation is fast and catches
   problems early.

2. **Fix non-watertight geometry immediately**: A non-watertight solid will
   cause cascading failures in downstream operations (FEA, CAM, export).
   Fix it before moving on.

3. **Use Sew conservatively**: Only increase the tolerance enough to close
   the actual gaps. A tolerance of 0.1 mm may close gaps but also merge
   edges that should be separate.

4. **Check imported geometry first**: Before performing any operations on
   imported STEP or mesh geometry, validate it. Non-watertight imports are
   the most common source of downstream failures.

5. **Understand your tolerance stack**: If you're designing for manufacturing,
   the tolerance stack determines how precisely parts must fit together.
   ZylForge's 0.001 mm topology tolerance is tighter than most manufacturing
   tolerances — don't confuse the kernel's internal tolerance with your
   design tolerances.

## Related Articles

- [Geometry Basics](/help/concepts/geometry-basics) — B-Rep fundamentals
- [Topology](/help/concepts/topology) — The topological hierarchy
- [Validation Basics](/help/concepts/validation-basics) — How geometry is validated
- [FEA Meshing](/help/concepts/fea-meshing) — Why watertightness matters for analysis
- [Importing CAD](/help/tutorials/importing-cad) — Handling imported geometry
- [Troubleshooting Geometry](/help/troubleshooting/geometry) — Common geometry problems

## Media Placeholders

- `watertight-vs-open.png` — Comparison of watertight and open shells
- `watertight-boundary-edges.png` — Boundary edges highlighted on an open box
- `watertight-seam-vs-boundary.png` — Seam edge (cylinder) vs. genuine boundary edge
- `watertight-sew-before-after.png` — Sew operation closing gaps
- `watertight-ray-cast.png` — Point-in-solid test via ray casting
- `watertight-validation-panel.png` — ZylForge validation summary UI
