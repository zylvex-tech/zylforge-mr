# Geometry Basics

Understanding ZylForge's boundary-representation (B-Rep) geometry model —
how solids, faces, edges, and vertices are represented, measured, and validated
by the OCCT kernel.

## Overview

ZylForge uses **boundary-representation (B-Rep)** geometry through the Open
CASCADE Technology (OCCT) 8.0.0 kernel. Every shape in ZylForge is a real
solid defined by its boundary — the set of faces, edges, and vertices that
enclose a volume. This is fundamentally different from mesh-based systems
that approximate surfaces with triangles.

Key characteristics of B-Rep geometry:

- **Exact geometry**: Faces are mathematical surfaces (planes, cylinders, B-splines), not triangle approximations
- **Topological structure**: Faces connect through shared edges and vertices
- **Kernel authority**: All measurements come from the OCCT kernel, not from the UI
- **Operations**: Boolean, fillet, chamfer, and other operations work on B-Rep solids directly

## Solids

A solid is a closed volume bounded by faces. The kernel reports these
measurements for every solid:

| Measurement | Unit | Description |
|-------------|------|-------------|
| Volume | mm³ | The enclosed volume, measured from the B-Rep |
| Surface area | mm² | The total area of all bounding faces |
| Bounding box | mm | The axis-aligned minimum and maximum coordinates |
| Center of mass | mm | The centroid of the solid (x, y, z) |
| Face count | — | Number of faces in the boundary |
| Edge count | — | Number of edges in the boundary |
| Vertex count | — | Number of vertices in the boundary |

### Example: A Box

A 100 × 50 × 20 mm box:

```text
Volume:      100,000.000 mm³  (= 100 × 50 × 20)
Surface area: 17,000.000 mm²  (= 2 × (100×50 + 100×20 + 50×20))
Bounding box: [0,0,0] → [100,50,20]
Center:       [50, 25, 10]
Faces:        6
Edges:        12
Vertices:     8
```

### Example: A Cylinder

A cylinder with radius 25 mm and height 100 mm:

```text
Volume:       196,349.540 mm³  (= π × 25² × 100)
Surface area:  19,634.954 mm²  (= 2 × π × 25 × 100 + 2 × π × 25²)
Bounding box: [-25,-25,0] → [25,25,100]
Center:        [0, 0, 50]
Faces:         3  (top circle, bottom circle, lateral cylinder)
Edges:         3  (top circle edge, bottom circle edge, seam)
Vertices:      0  (circles have no vertices)
```

> A cylinder has 3 faces, not 2 — the lateral surface is a separate face from
> the top and bottom circles. The seam edge (where the cylinder surface wraps
> around) is a topological artifact, not a geometric gap.

## Faces

A face is a bounded region of a geometric surface. The surface type determines
the face's shape:

### Surface Types

| Type | Description | Parameters | Example |
|------|-------------|------------|---------|
| Plane | Flat surface | Normal vector, point | Box faces |
| Cylinder | Curved surface | Axis, radius | Cylinder lateral face |
| Cone | Tapered surface | Axis, half-angle, radius | Cone lateral face |
| Sphere | Spherical surface | Center, radius | Sphere faces |
| Torus | Donut surface | Axis, major radius, minor radius | Torus faces |
| B-Spline | Freeform surface | Control points, knots, degrees | Lofted/swept surfaces |

### Face Properties

Every face has:

- **Normal vector**: The outward-facing direction at any point on the face
- **Area**: The kernel-measured area in mm²
- **Bounds**: The parametric domain (UV coordinates)
- **Wires**: Closed loops of edges that bound the face
- **Surface type**: The underlying geometric surface

### Face Orientation

Face normals point **outward** — away from the solid's interior. This is
consistent across the entire boundary:

```text
Box (viewed from above):

    Face 2 (top, normal = [0,0,1])
    ┌─────────────────┐
    │                 │
    │    Solid        │
    │    interior     │
    │                 │
    └─────────────────┘
    Face 1 (bottom, normal = [0,0,-1))
```

Face orientation matters for:

- **Boolean operations**: The kernel uses normals to determine interior/exterior
- **Mesh generation**: Normals determine which side of a face is "outside"
- **Validation**: Inconsistent normals indicate a topology problem

## Edges

An edge is a curve segment bounded by two vertices (or closed, with no
vertices). The curve type determines the edge's shape:

### Curve Types

| Type | Description | Parameters | Example |
|------|-------------|------------|---------|
| Line | Straight segment | Start point, end point | Box edges |
| Circle | Circular arc | Center, radius, start/end angle | Cylinder top/bottom |
| Ellipse | Elliptic arc | Center, major/minor radius | Ellipse-based geometry |
| B-Spline | Freeform curve | Control points, knots, degrees | Lofted/swept edges |

### Edge Properties

Every edge has:

- **Length**: The kernel-measured length in mm
- **Connected faces**: The 1 or 2 faces sharing this edge
- **Vertices**: The start and end points (or none if closed)
- **Curve type**: The underlying geometric curve

### Edge Incidence

Edge incidence describes how many faces share an edge:

| Incidence | Meaning | Example |
|-----------|---------|---------|
| 2 | Normal: edge shared by 2 faces | Box edges |
| 1 | Boundary edge (open shell) or seam | Gap in geometry, or cylinder seam |
| 3+ | Non-manifold edge | Problem: 3 faces sharing 1 edge |

Well-formed solids have each edge incident to exactly two faces. An edge with
only one incident face is either:

- A **boundary edge**: Indicates a gap in the shell (open shell)
- A **seam**: A topological artifact on closed surfaces (e.g., cylinder lateral)

ZylForge distinguishes seams from boundary edges by checking whether the
edge is on a closed shell.

## Vertices

A vertex is a point in 3D space. It bounds an edge and has:

- **Coordinates**: (x, y, z) in world space
- **Connected edges**: All edges that meet at this vertex

Vertices are the simplest topological entity. They are the "corners" where
edges meet.

## B-Rep vs. Mesh

Understanding the difference between B-Rep and mesh representations:

| Property | B-Rep (ZylForge) | Mesh (STL, OBJ) |
|----------|------------------|-----------------|
| Geometry | Exact mathematical surfaces | Triangle approximations |
| Curves | Exact circles, B-splines | Polylines |
| Measurements | Exact from kernel | Approximate from triangles |
| Operations | Boolean, fillet, chamfer | Limited (mesh boolean) |
| File size | Compact | Large (many triangles) |
| Editability | Full parametric editing | Limited |

ZylForge uses B-Rep for all operations and exports STEP files with exact
geometry. The render mesh (displayed in the viewport) is a tessellated
approximation — but the underlying geometry is always exact.

## The Kernel Authority Principle

All geometry measurements come from the OCCT kernel, not from the UI, the
AI, or a cached value:

```text
┌─────────────────────────────────────────────────────────────┐
│ UI displays measurements                                    │
│                                                              │
│  Volume: 100,000.000 mm³  ← This comes from the kernel     │
│  Faces:  6                 ← This comes from the kernel     │
│  Edges:  12                ← This comes from the kernel     │
│                                                              │
│  The UI never computes these values itself.                  │
│  The AI never computes these values itself.                  │
│  Only the kernel computes and returns them.                  │
└─────────────────────────────────────────────────────────────┘
```

This principle ensures:

- **Accuracy**: The kernel uses exact B-Rep math, not approximations
- **Consistency**: Every surface shows the same numbers
- **Auditability**: Every measurement is traceable to the kernel

## Common Geometry Operations

### Creating Geometry

| Operation | Input | Output |
|-----------|-------|--------|
| Primitive Box | dx, dy, dz dimensions | Box solid |
| Primitive Cylinder | radius, height | Cylinder solid |
| Extrude Profile | Closed profile + direction + distance | Extruded solid |
| Loft Sections | 2+ cross-section profiles | Lofted solid |
| Sweep Path | Profile + spine path | Swept solid |
| Revolve | Profile + axis + angle | Revolved solid |

### Modifying Geometry

| Operation | Input | Output |
|-----------|-------|--------|
| Translate | Body + vector | Moved body (same shape) |
| Boolean Union | Base + tool | Combined solid |
| Boolean Subtract | Base + tool | Base with tool's volume removed |
| Boolean Intersect | Base + tool | Only the overlapping volume |
| Fillet | Body + radius + edges | Body with rounded edges |
| Chamfer | Body + distance + edges | Body with beveled edges |
| Sew | Body + tolerance | Body with topology gaps healed |
| Scale | Body + factor | Uniformly scaled body |
| Rotate | Body + axis + angle | Rotated body |
| Offset | Body + distance | Body with all faces offset (grow/shrink) |

### Inspecting Geometry

| Operation | Input | Output |
|-----------|-------|--------|
| Measure | Body | Volume, area, bounding box, topology |
| Validate | Body | Shell checks, edge incidence, orientation |
| Select | Click in viewport | Face/edge ID, type, measurements |

## Mathematical Foundations

### Volume by Divergence Theorem

The kernel computes volume using the divergence theorem, which converts a
volume integral into a surface integral over the boundary:

```text
V = (1/3) ∮_S  r · n  dA

where:
  r = position vector (x, y, z)
  n = outward face normal
  dA = face area element
```

For a B-Rep solid, this means summing `(1/3) · r̄ · n̄ · A_f` over every face
`f`, where `r̄` is the centroid of the face, `n̄` is the face normal, and `A_f`
is the face area. The kernel evaluates this exactly for each surface type.

### Surface Area by Integration

Face area is computed by integrating over the parametric domain of the surface:

```text
A_f = ∫∫ |∂r/∂u × ∂r/∂v| du dv
```

For a plane, this reduces to the familiar cross-product of edge vectors.
For a cylinder of radius `r` and height `h`, the lateral area is `2πrh`
and each circular cap is `πr²`. The kernel evaluates these analytically
for standard surfaces and numerically for B-spline surfaces.

### Centroid

The centroid (center of mass for uniform density) is:

```text
C = (1/V) ∫∫∫ r dV
```

The kernel computes this via the boundary integral, avoiding a volume
mesh. For a box `[0,dx] × [0,dy] × [0,dz]`, the centroid is simply
`(dx/2, dy/2, dz/2)`.

### Bounding Box

The axis-aligned bounding box (AABB) is the smallest rectangular prism
aligned to the coordinate axes that contains the entire solid. The kernel
computes it by finding the min and max coordinates of all vertices and
edge extrema:

```text
AABB = [min(x,y,z)] → [max(x,y,z)]
```

For curved geometry, the kernel also evaluates extrema on curves and
surfaces (e.g., the top of a cylinder may extend beyond any vertex).

## Units

ZylForge uses **millimetres** as the canonical unit. All dimensions, whether
entered in the workbench, through the AI, or imported from STEP files, are
converted to millimetres:

| Input | Interpreted as |
|-------|----------------|
| `100` | 100 mm |
| `100 mm` | 100 mm |
| `10 cm` | 100 mm |
| `1 m` | 1000 mm |
| `1 inch` | 25.4 mm |

> STEP files may declare their own unit system. ZylForge reads the declared
> units and converts to millimetres automatically. If units are not declared,
> millimetres are assumed.

### Why Millimetres?

Engineering CAD overwhelmingly uses millimetres for manufactured parts.
Using a single canonical unit eliminates conversion errors that plague
multi-unit workflows. The kernel internally uses millimetres for all
geometric computations, tolerance checks, and measurements. If you
import a STEP file declared in inches, the kernel scales all coordinates
by 25.4 before processing.

## Tolerances

Geometric tolerances define the precision of the kernel's computations:

| Tolerance | Default | Description |
|-----------|---------|-------------|
| Linear tolerance | 0.001 mm | Precision for distance measurements |
| Angular tolerance | 0.01° | Precision for angle measurements |
| Topology tolerance | 0.001 mm | Precision for edge coincidence checks |

These tolerances affect:

- Whether two points are considered coincident
- Whether two edges are considered shared
- Whether a shell is considered closed

### Tolerance in Boolean Operations

When the kernel performs a Boolean union, subtract, or intersect, it must
decide whether two faces or edges are coincident (sharing the same geometric
location). The topology tolerance (0.001 mm) is the maximum distance at
which two elements are considered to be at the same location.

If two faces are 0.0005 mm apart, the kernel merges them. If they are
0.002 mm apart, they remain separate — even though they may look merged
in the viewport. This is why imported geometry from other CAD systems
sometimes shows unexpected face counts: the exporting system used a
different tolerance.

### Tolerance in Validation

The shell validation check (watertightness) uses the same topology
tolerance. An edge gap smaller than 0.001 mm is considered closed;
a gap larger than that is flagged as a boundary edge. This is why:

- Well-modeled geometry passes validation immediately
- Imported geometry with small gaps (from unit conversion, rounding, or
  translation between kernels) may need the **Sew** operation to close them
- Geometry created by scanning or 3D printing software often exceeds
  the tolerance and fails validation until cleaned

## Troubleshooting

### "Volume is zero"

A solid with zero volume is either:

- A degenerate shape (all dimensions are zero)
- An open shell (not a closed volume)
- A surface (not a solid)

Check the face and edge counts. A valid solid must have at least 4 faces
(tetrahedron), 6 edges, and 4 vertices. If the counts are lower, the
geometry is degenerate.

### "Face count is unexpected"

After an operation, the face count may differ from expectations:

- Fillet adds blend faces (1 per filleted edge)
- Boolean subtract adds faces where the tool intersects the base
- Loft creates faces between section profiles
- Chamfer replaces edges with bevel faces

To understand the face count, inspect the model tree. Each face is listed
with its surface type (plane, cylinder, B-spline) and its measured area.

### "Edge count is unexpected"

Edge counts change with operations:

- Fillet replaces edges with blend faces + new edges
- Chamfer replaces edges with bevel faces + new edges
- Boolean adds edges at intersection curves

The number of new edges depends on the geometry of the intersection. A
simple box-box Boolean adds 4 new edges; a cylinder-box intersection
adds a circular edge plus its bounding line edges.

### "Geometry validation failed"

If validation fails, the kernel reports which check failed and where:

- **Open shell**: Boundary edges detected — use Sew to close gaps
- **Inconsistent normals**: Some face normals point inward — use the
  orientation repair command
- **Non-manifold edges**: 3+ faces share an edge — indicates a topology
  error in the source geometry
- **Self-intersecting faces**: A face overlaps itself — usually caused by
  a degenerate B-spline or an invalid revolve angle

## Best Practices

1. **Start simple**: Begin with primitive boxes and cylinders before attempting
   complex lofts or sweeps. Simple geometry validates immediately and helps
   you understand how the kernel reports measurements.

2. **Check after every operation**: After each modelling step, verify the
   kernel's measurements match your expectations. A 100 × 50 × 20 mm box
   should report exactly 100,000 mm³ — if it doesn't, something went wrong.

3. **Use kernel measurements, not mental math**: The kernel's volume and area
   calculations are exact for standard surfaces. Trust them over your own
   calculations, especially for curved geometry where manual computation is
   error-prone.

4. **Understand your tolerances**: If you're designing for manufacturing,
   know the tolerance stack. ZylForge's default 0.001 mm tolerance is
   tighter than most CNC machines (±0.01 mm typical) and much tighter
   than 3D printing (±0.1 mm typical). Your design tolerances should
   reflect the manufacturing process, not the kernel's internal precision.

5. **Validate before export**: Always run geometry validation before exporting
   to STEP, STL, or any other format. Non-watertight geometry causes
   downstream problems in CAM software, slicers, and other CAD systems.

## Related Articles

- [Topology](/help/concepts/topology) — The full topological model
- [Watertightness](/help/concepts/watertightness) — Shell closure checks
- [CAD Operations](/help/user-guide/cad) — All modelling operations
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Inspection workflow
- [FEA Meshing](/help/concepts/fea-meshing) — How geometry becomes analysis mesh
- [Manufacturing Intelligence](/help/concepts/manufacturing-intelligence) — Geometry to toolpath

## Media Placeholders

- `geometry-brep-diagram.png` — B-Rep solid with labeled faces, edges, vertices
- `geometry-box-topology.png` — Box with 6 faces, 12 edges, 8 vertices
- `geometry-cylinder-topology.png` — Cylinder with 3 faces, seam edge
- `geometry-face-normals.png` — Face normal vectors pointing outward
- `geometry-brep-vs-mesh.png` — Comparison of B-Rep and mesh representations
- `geometry-edge-incidence.png` — Edge incidence examples (2, 1, 3+ faces)
- `geometry-volume-theorem.png` — Divergence theorem illustration for volume
- `geometry-surface-types.png` — Gallery of OCCT surface types (plane, cylinder, cone, sphere, torus, B-spline)
