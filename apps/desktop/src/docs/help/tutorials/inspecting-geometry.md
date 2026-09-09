# Inspecting Geometry

This tutorial covers how to inspect geometry in ZylForge: measuring dimensions,
examining topology, selecting edges and faces, and understanding the boundary
representation that underpins every solid model.

## Overview

Geometry inspection is the process of examining a solid model to understand its
physical properties, topological structure, and geometric quality. In ZylForge,
inspection tools are built into the viewport, the status bar, and the Properties
Panel. You can measure volumes, surface areas, edge lengths, and face areas. You can
examine the topology of any body — how many faces it has, how many edges each face
has, and whether the body is watertight.

Inspection is essential at every stage of the engineering workflow:

- **After creation**: Verify that a new feature produced the expected geometry.
- **After modification**: Confirm that a parameter edit changed the geometry as intended.
- **Before validation**: Understand the geometry before running constraint checks.
- **Before export**: Ensure the geometry is ready for manufacturing.
- **During review**: Provide evidence for design reviews and approvals.

## Prerequisites

Before following this tutorial, you should:

- Have ZylForge installed and running.
- Know how to create a project and add geometry (see [Workspace Tutorial](/help/tutorials/workspace)).
- Understand basic 3D geometry concepts (vertices, edges, faces, solids).

## Measurement Tools

ZylForge provides several measurement tools accessible from the **Tools** menu or
the keyboard shortcuts.

### Volume Measurement

The volume of a solid body is the total enclosed space in cubic millimeters. To
measure volume:

1. Select the body in the viewport or the feature panel.
2. Press `Ctrl+M` or go to **Tools → Measure → Volume**.
3. The volume appears in the status bar and in the Measurement Panel.

For a simple box with dimensions 100 × 50 × 25 mm:

```text
Volume: 125,000.000 mm³
```

For more complex shapes, the volume is computed by OCCT's mass properties algorithm,
which integrates over the B-Rep boundary. The result is accurate to within the
kernel's floating-point precision (typically 1e-6 mm³ for shapes under 1 m³).

### Surface Area Measurement

The surface area is the total area of all faces in square millimeters. To measure
surface area:

1. Select the body.
2. Go to **Tools → Measure → Surface Area**.
3. The result appears in the status bar.

For the same 100 × 50 × 25 mm box:

```text
Surface Area: 12,500.000 mm²
```

This is the sum of all six faces: 2 × (100×50 + 100×25 + 50×25) = 12,500 mm².

### Edge Length Measurement

To measure the length of a specific edge:

1. Click an edge in the viewport to select it.
2. The edge length appears in the status bar.

To measure the total edge length of a body:

1. Select the body.
2. Go to **Tools → Measure → Total Edge Length**.
3. The result appears in the status bar.

### Face Area Measurement

To measure the area of a specific face:

1. Click a face in the viewport to select it.
2. The face area appears in the status bar.

### Bounding Box

The bounding box is the smallest axis-aligned box that contains the entire geometry.
To view the bounding box:

1. Select the body.
2. Go to **Tools → Measure → Bounding Box**.
3. The bounding box appears as a wireframe in the viewport.
4. The dimensions appear in the status bar: `X: min..max, Y: min..max, Z: min..max`.

## Topology Inspection

Topology describes the connectivity structure of a solid body — how vertices, edges,
and faces are connected, without regard to their exact shapes or positions.

### Face-Edge Counts

Each face in a B-Rep body is bounded by a set of edges. To inspect the face-edge
counts:

1. Select the body.
2. Go to **Tools → Inspect → Topology Summary**.
3. The Topology Panel appears, showing a table of faces and their edge counts.

For a simple box, the topology summary shows:

```text
Face 0: 4 edges (rectangle)
Face 1: 4 edges (rectangle)
Face 2: 4 edges (rectangle)
Face 3: 4 edges (rectangle)
Face 4: 4 edges (rectangle)
Face 5: 4 edges (rectangle)
Total: 6 faces, 24 edge references, 12 unique edges
```

For a more complex shape (for example, a box with a filleted corner), some faces
will have more edges:

```text
Face 0: 4 edges (rectangle)
Face 1: 5 edges (rectangle + 1 fillet arc)
Face 2: 4 edges (rectangle)
...
```

### Edge Closure

An edge in a B-Rep body has two vertices: a start and an end. A **closed edge** is
one where the start and end vertices coincide (for example, a full circle). An
**open edge** has distinct start and end vertices.

To inspect edge closure:

1. Select the body.
2. Go to **Tools → Inspect → Edge Details**.
3. The Edge Panel shows each edge with its type, length, and closure status.

```text
Edge 0: Line, length 100.000 mm, open
Edge 1: Line, length 50.000 mm, open
Edge 2: Line, length 100.000 mm, open
Edge 3: Line, length 50.000 mm, open
...
```

### Vertex Positions

To inspect vertex positions:

1. Click a vertex in the viewport (or click an edge and look at its endpoints).
2. The vertex coordinates appear in the status bar: `(x, y, z)` in millimeters.

## Edge and Face Selection

ZylForge provides interactive selection of edges and faces in the viewport.

### Selecting Edges

To select an edge:

1. Click on an edge in the viewport.
2. The edge highlights in the selection color (default: cyan).
3. The status bar shows:
   - Edge index
   - Edge type (Line, Circle, Ellipse, BSpline, etc.)
   - Edge length
   - Geometric key (a hash of the edge's geometry)

The geometric key is important for operations like fillet and chamfer, which need to
identify specific edges. The key is stable across model regenerations as long as the
edge's geometry does not change.

### Selecting Faces

To select a face:

1. Click on a face in the viewport (click in the interior, not on an edge).
2. The face highlights in the selection color (default: yellow).
3. The status bar shows:
   - Face index
   - Face type (Plane, Cylinder, Cone, Sphere, Torus, BSplineSurface, etc.)
   - Face area
   - Number of bounding edges

### Multi-Selection

To select multiple edges or faces:

1. Hold `Ctrl` and click each edge or face.
2. All selected elements highlight.
3. The status bar shows the count: "3 edges selected".

To select all edges at a specific Z height:

1. Go to **Tools → Select → Edges at Z**.
2. Enter the Z coordinate.
3. All edges whose midpoint is at that Z height are selected.

This is useful for fillet and chamfer operations where you want to round all edges
on a specific face.

## Understanding B-Rep

ZylForge uses Boundary Representation (B-Rep) as its internal geometry format,
powered by OpenCASCADE Technology (OCCT) 8.0.0. Understanding B-Rep helps you
interpret what you see in the viewport and diagnose geometry issues.

### What is B-Rep?

B-Rep represents a solid body by describing its boundary — the surfaces, curves,
and points that enclose the solid. A B-Rep body consists of:

- **Shells**: Closed collections of faces that bound a region of space.
- **Faces**: Individual surfaces trimmed by boundary loops.
- **Loops**: Ordered lists of co-edges that bound a face.
- **Co-edges**: References to edges with a direction (forward or reversed) indicating
  which side of the edge is inside the face.
- **Edges**: Curves bounded by vertices.
- **Vertices**: Points in 3D space.

A valid solid body has:

- Exactly one outer shell (the outer boundary).
- Zero or more inner shells (voids or cavities).
- Every face is part of a shell.
- Every edge is shared by exactly two faces (for a manifold body).
- The normals of all faces point outward.

### Watertightness

A body is **watertight** if its boundary forms a closed surface with no gaps. In
B-Rep terms, this means:

- Every edge is shared by exactly two faces.
- There are no free edges (edges belonging to only one face).
- There are no T-junctions (edges meeting at a point that is not a vertex).

Watertightness is essential for:

- Volume computation (the volume is undefined if the body is not closed).
- Boolean operations (OCCT requires watertight bodies for boolean operations).
- Manufacturing (most manufacturing processes require watertight models).

ZylForge checks watertightness automatically after every modelling operation. The
result appears in the Modelling Panel and in the status bar.

### Manifold vs. Non-Manifold

A **manifold** body is one where every point on the boundary has a neighbourhood
that is topologically equivalent to a disk (2D). In practical terms, this means:

- No self-intersecting faces.
- No edges shared by more than two faces.
- No isolated vertices or edges.

ZylForge's modelling operations always produce manifold bodies. Non-manifold geometry
can occur when importing STEP files from other CAD systems.

## Volume Verification

Volume verification is the process of checking that the volume of a body matches
the expected value. This is a basic sanity check that catches many common errors.

### Manual Verification

To manually verify a volume:

1. Compute the expected volume from the design parameters.
   - For a box: `V = length × width × height`.
   - For a cylinder: `V = π × r² × h`.
   - For a boolean subtract: `V = V_base - V_tool`.
2. Measure the actual volume using **Tools → Measure → Volume**.
3. Compare the two values. They should match within floating-point tolerance
   (typically 1e-3 mm³ for shapes under 1 m³).

### Example: Box Volume

Create a box with dimensions 100 × 50 × 25 mm:

```text
Expected: 100 × 50 × 25 = 125,000 mm³
Actual:   125,000.000 mm³
Match:    ✓
```

### Example: Boolean Subtract Volume

Create a box 100 × 50 × 25 mm, then subtract a cylinder with radius 10 mm and
height 25 mm:

```text
Expected: 125,000 - π × 10² × 25 = 125,000 - 7,853.982 = 117,146.018 mm³
Actual:   117,146.018 mm³
Match:    ✓
```

### Automated Verification

The validation engine can automatically verify volumes against expected values.
See the [Validation Tutorial](/help/tutorials/validation) for details.

## Surface Area Analysis

Surface area analysis helps you understand the material requirements for a part
(for example, paint or coating coverage) and verify geometry correctness.

### Manual Analysis

To measure surface area:

1. Select the body.
2. Go to **Tools → Measure → Surface Area**.
3. The total surface area appears in the status bar.

### Per-Face Analysis

To see the area of each face:

1. Select the body.
2. Go to **Tools → Inspect → Face Details**.
3. The Face Panel shows each face with its area and type.

This is useful for identifying which faces are planar, cylindrical, or more complex.

## Topology Digests

A topology digest is a SHA-256 hash that uniquely identifies the topological
structure of a body. Two bodies with the same topology digest have the same
number of faces, the same number of edges per face, and the same edge connectivity.

Topology digests are useful for:

- **Detecting changes**: If the topology digest changes after a parameter edit, the
  topology has changed (not just the dimensions).
- **Comparing bodies**: Two bodies with the same topology are "topologically equivalent"
  even if their dimensions differ.
- **Reproducibility**: If you replay a feature history and get the same topology
  digest, the topology is identical.

To view the topology digest:

1. Select the body or feature.
2. The topology digest appears in the status bar (first 16 characters).
3. For the full digest, right-click the feature and select **View Topology Digest**.

The digest is computed from:

- Face count and each face's edge count.
- Edge quantized endpoints, closure status, and length.

The digest does NOT include exact vertex positions or face surface equations — only
the topological structure. This means two bodies with different dimensions but the
same connectivity will have the same digest.

## Watertightness Checks

Watertightness is automatically checked after every modelling operation. To manually
check watertightness:

1. Select the body.
2. Go to **Tools → Inspect → Watertightness**.
3. The result appears in the status bar: `Watertight: Yes` or `Watertight: No`.

If the body is not watertight, the inspection shows the **free edges** — edges that
belong to only one face. These are the gaps in the boundary.

### Common Causes of Non-Watertight Geometry

- **Import errors**: STEP files from other CAD systems may have gaps or self-intersections.
- **Boolean failures**: A boolean operation may produce non-manifold geometry if the
  tool body only partially intersects the base body.
- **Degenerate geometry**: Very small faces or edges (below the kernel's tolerance)
  may be collapsed, creating gaps.

### Fixing Non-Watertight Geometry

If a body is not watertight:

1. Identify the free edges using **Tools → Inspect → Free Edges**.
2. If the gaps are small, try re-importing the STEP file with a different tolerance.
3. If the gaps are in a boolean result, try adjusting the tool body's position or
   size to ensure a clean intersection.
4. As a last resort, use the **Repair** tool (**Tools → Repair → Close Gaps**) to
   automatically fill small gaps.

## Common Geometry Issues

### Degenerate Edges

A degenerate edge is an edge with zero length. These occur when:

- A fillet radius is too large, collapsing a short edge to a point.
- A chamfer distance is too large, collapsing a short edge.
- A boolean operation creates a very small face that OCCT collapses.

Degenerate edges are usually harmless but can cause issues with some operations. If
you see degenerate edges, try adjusting the fillet/chamfer parameters.

### Self-Intersecting Faces

A self-intersecting face is one where the face surface crosses itself. This can
happen with:

- BSpline surfaces with too many control points.
- Surfaces created by sweeping a profile that crosses itself.

Self-intersecting faces are invalid and will cause boolean operations to fail. If you
encounter a self-intersecting face, try simplifying the geometry.

### Tiny Faces

A tiny face is a face with a very small area (below 1e-3 mm²). These occur when:

- A fillet or chamfer creates a very small blend face.
- A boolean operation creates a sliver face.

Tiny faces are usually harmless but can slow down operations. If you see many tiny
faces, try adjusting the fillet/chamfer parameters or using a larger tolerance.

## Advanced Inspection

### Cross-Sections

To view a cross-section of the geometry:

1. Go to **Tools → Inspect → Cross-Section**.
2. Define the cutting plane (normal direction and offset).
3. The viewport shows the cross-section as a wireframe.
4. The cross-section area and perimeter appear in the status bar.

### Curvature Analysis

To view the curvature of the geometry:

1. Go to **Tools → Inspect → Curvature**.
2. The viewport shows a colour map of the surface curvature.
3. Red indicates high curvature (tight bends), blue indicates low curvature (flat
   regions).

### Thickness Analysis

To view the wall thickness of the geometry:

1. Go to **Tools → Inspect → Thickness**.
2. The viewport shows a colour map of the wall thickness.
3. Red indicates thin walls, blue indicates thick walls.

This is useful for identifying areas that may be too thin for manufacturing.

## Related Articles

- [Workspace Tutorial](/help/tutorials/workspace)
- [Validation Tutorial](/help/tutorials/validation)
- [Geometry Validation Deep Dive](/help/tutorials/geometry-validation)
- [Exporting Tutorial](/help/tutorials/exporting)
- [User Guide: Geometry](/help/user-guide/geometry)
- [User Guide: CAD](/help/user-guide/cad)

## Media Placeholders

- `inspect-viewport-select.png` — Viewport with selected edge and status bar showing edge info
- `inspect-topology-summary.png` — Topology summary panel with face-edge counts
- `inspect-edge-details.png` — Edge details panel
- `inspect-face-details.png` — Face details panel
- `inspect-bounding-box.png` — Viewport showing bounding box wireframe
- `inspect-cross-section.png` — Cross-section view
- `inspect-curvature.png` — Curvature analysis colour map
- `inspect-thickness.png` — Thickness analysis colour map
- `inspect-watertight.png` — Watertightness check result
- `inspect-topology-digest.png` — Topology digest display in status bar
