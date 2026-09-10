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

### Inspecting Geometry

| Operation | Input | Output |
|-----------|-------|--------|
| Measure | Body | Volume, area, bounding box, topology |
| Validate | Body | Shell checks, edge incidence, orientation |
| Select | Click in viewport | Face/edge ID, type, measurements |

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

## Troubleshooting

### "Volume is zero"

A solid with zero volume is either:

- A degenerate shape (all dimensions are zero)
- An open shell (not a closed volume)
- A surface (not a solid)

### "Face count is unexpected"

After an operation, the face count may differ from expectations:

- Fillet adds blend faces (1 per filleted edge)
- Boolean subtract adds faces where the tool intersects the base
- Loft creates faces between section profiles

### "Edge count is unexpected"

Edge counts change with operations:

- Fillet replaces edges with blend faces + new edges
- Chamfer replaces edges with bevel faces + new edges
- Boolean adds edges at intersection curves

## Related Articles

- [Topology](/help/concepts/topology) — The full topological model
- [Solids and Surfaces](/help/concepts/solids-surfaces) — Deeper B-Rep dive
- [Watertightness](/help/concepts/watertightness) — Shell closure checks
- [Validation Basics](/help/concepts/validation-basics) — How geometry is validated
- [CAD Operations](/help/user-guide/cad) — All modelling operations
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Inspection workflow

## Media Placeholders

- `geometry-brep-diagram.png` — B-Rep solid with labeled faces, edges, vertices
- `geometry-box-topology.png` — Box with 6 faces, 12 edges, 8 vertices
- `geometry-cylinder-topology.png` — Cylinder with 3 faces, seam edge
- `geometry-face-normals.png` — Face normal vectors pointing outward
- `geometry-brep-vs-mesh.png` — Comparison of B-Rep and mesh representations
- `geometry-edge-incidence.png` — Edge incidence examples (2, 1, 3+ faces)
