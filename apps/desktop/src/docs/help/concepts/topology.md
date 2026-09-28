# Topology

Understanding the topological hierarchy that underlies every ZylForge solid —
from the Shape container down to individual vertices — and why topology is the
foundation of geometry validation, selection, and operations.

## Overview

Topology is the mathematical study of shapes that are preserved under
continuous deformation — stretching, bending, but not tearing or gluing. In
CAD, topology describes **how geometric elements connect**: which faces share
which edges, which edges meet at which vertices, and how the boundary of a
solid is organized.

ZylForge's geometry kernel (OCCT 8.0.0) represents every solid as a
topological hierarchy:

```text
Shape
└── Solid (a closed volume)
    └── Shell (the outer boundary — a closed set of faces)
        ├── Face (a region of a surface, bounded by wires of edges)
        │   └── Wire (a closed loop of edges bounding a face)
        │       ├── Edge (a curve segment, bounded by vertices)
        │       │   └── Vertex (a point in 3D space)
        │       └── Edge
        │           └── Vertex
        └── Face
            └── Wire
                └── Edge
                    └── Vertex
```

This hierarchy is not just a data structure — it is the mathematical
foundation that makes Boolean operations, fillet, chamfer, and every other
modelling operation possible. Understanding it is the key to understanding
why some models fail and others succeed.

## The Hierarchy in Detail

### Shape

The top-level container. A Shape can be:

- **Solid**: A closed volume (the most common)
- **Shell**: An open or closed set of faces
- **Face**: A single surface region
- **Edge**: A single curve segment
- **Vertex**: A single point

In ZylForge, you almost always work with Solids — the kernel's operations
(boolean, fillet, chamfer) produce Solids from Solids.

### Solid

A Solid is a closed volume bounded by one or more Shells. Properties:

- **Volume**: The kernel measures the enclosed volume in mm³
- **Surface area**: The total area of all faces in mm²
- **Watertight**: All shells are closed with no gaps
- **Manifold**: Every edge is shared by exactly 2 faces

```text
Example: A 100×50×20 mm box

Solid
└── Shell (closed)
    ├── Face 1 (bottom, Z=0, plane)
    ├── Face 2 (top, Z=20, plane)
    ├── Face 3 (front, Y=0, plane)
    ├── Face 4 (back, Y=50, plane)
    ├── Face 5 (left, X=0, plane)
    └── Face 6 (right, X=100, plane)

Volume: 100,000 mm³
Faces: 6
Edges: 12
Vertices: 8
```

### Shell

A Shell is a connected set of Faces that form the boundary of a Solid. A
Solid can have multiple shells (e.g., a hollow part has an outer shell and an
inner shell), but ZylForge's current operations produce single-shell solids.

A Shell is **closed** when its faces form a watertight boundary with no gaps.
A Shell is **open** when it has boundary edges — edges shared by only one face.

#### Multi-Shell Solids

A hollow box (a box with a box-shaped cavity inside) has two shells:

```text
Hollow box:
Solid
├── Shell 1 (outer boundary, 6 faces)
└── Shell 2 (inner cavity, 6 faces, normals point inward toward the cavity)
```

The inner shell's normals point inward (toward the cavity) because the
solid material is between the two shells. The kernel handles this
automatically — you don't need to manually flip normals when creating
cavities via Boolean subtract.

### Face

A Face is a region of a geometric surface, bounded by one or more Wires. The
surface type determines the face's geometry:

| Surface type | Description | Example |
|--------------|-------------|---------|
| Plane | Flat surface | Box faces |
| Cylinder | Curved surface | Cylinder lateral face |
| Cone | Tapered surface | Cone lateral face |
| Sphere | Spherical surface | Sphere faces |
| Torus | Donut surface | Torus faces |
| B-Spline | Freeform surface | Lofted/swept surfaces |

Each face has:

- **Normal vector**: The outward-facing direction at any point on the face
- **Area**: The kernel-measured area in mm²
- **Bounds**: The parametric domain (UV coordinates)
- **Wires**: Closed loops of edges that bound the face

#### Face Parametric Domain

Every face exists in a 2D parametric space (U, V) that maps to 3D space.
For a plane, this is trivial: (U, V) maps directly to (x, y) in the
plane's local coordinate system. For a cylinder, U wraps around the
circumference (0 to 2π) and V runs along the axis (0 to height).

The kernel uses this parametric domain for:

- **Point-in-face tests**: Is a UV coordinate inside the face's wire boundary?
- **Normal computation**: The normal at any UV point on the surface
- **Tessellation**: Generating render triangles by sampling the UV domain

### Wire

A Wire is a closed loop of Edges that bounds a Face. Most faces have one
wire (the outer boundary). Faces with holes have multiple wires:

```text
Face with a hole:
├── Wire 1 (outer boundary) — 4 edges forming a rectangle
└── Wire 2 (hole boundary) — 1 edge forming a circle
```

The outer wire runs **counter-clockwise** when viewed from the face's
normal direction. Inner wires (holes) run **clockwise**. This convention
lets the kernel determine which side of a wire is "inside" the face.

### Edge

An Edge is a curve segment bounded by two Vertices (or closed, with no
vertices). The curve type determines the edge's geometry:

| Curve type | Description | Example |
|------------|-------------|---------|
| Line | Straight segment | Box edges |
| Circle | Circular arc | Cylinder top/bottom edges |
| Ellipse | Elliptic arc | Ellipse-based geometry |
| B-Spline | Freeform curve | Lofted/swept edges |

Each edge has:

- **Length**: The kernel-measured length in mm
- **Connected faces**: The 1 or 2 faces sharing this edge
- **Vertices**: The start and end points (or none if closed)
- **Orientation**: The direction from start vertex to end vertex

#### Edge Orientation

Every edge has a direction — from its start vertex to its end vertex. When
an edge is part of a wire, the wire specifies whether the edge is used
**forward** (start→end) or **reversed** (end→start). This lets the kernel
trace a consistent loop around the face.

For a box's top face (viewed from above), the wire might be:

```text
Wire (counter-clockwise):
  Edge 1: forward  (left → right, along front)
  Edge 2: forward  (front → back, along right)
  Edge 3: reversed (right → left, along back)
  Edge 4: reversed (back → front, along left)
```

### Vertex

A Vertex is a point in 3D space. It bounds an Edge and has:

- **Coordinates**: (x, y, z) in world space
- **Connected edges**: All edges that meet at this vertex

Vertices are the simplest topological entity. They are the "corners" where
edges meet.

## Why Topology Matters

### Identity and Selection

When you click a face or edge in the viewport, ZylForge maps the click to a
topological entity using a ray-cast:

```text
Click → Ray cast → Hit face → face_id → feature_id → Model tree highlight
```

The face_id is a stable topological identifier — it persists across renders
and camera movements. This is how the kernel and the UI agree on *which*
geometric element you selected.

### Validation

Topology checks are the foundation of geometry validation:

| Check | What it tests | Topology level |
|-------|---------------|----------------|
| Closed shell | All faces form a watertight boundary | Shell |
| Boundary edges | Every edge is shared by exactly 2 faces | Edge |
| Non-manifold | No edge is shared by 3+ faces | Edge |
| Orientation | Face normals point outward consistently | Face |
| Self-intersection | No faces overlap or intersect | Face |

These checks run on the topological structure, not on rendered triangles.
A mesh that *looks* closed may have topological gaps that break downstream
operations.

### Orientation Consistency

ZylForge derives orientation consistency from topology evidence rather than
relying on a separate analysis pass. The heuristic:

- **Consistent**: The shell is closed, has zero boundary edges, zero non-manifold
  edges, and zero invalid references. This indicates a topologically valid shell
  where every edge is shared by exactly two faces. It does **not** directly verify
  that face normals are outward-pointing — that would require OCCT's
  `ShapeAnalysis_Shell`, which is not yet exposed through the kernel. The check
  is a necessary but not sufficient condition for correct orientation.
- **Inconsistent**: The shell has boundary edges or non-manifold edges, indicating
  gaps or overlaps in the face connectivity.
- **Not evaluated**: Topology data is insufficient to determine (e.g., empty solid).

This derivation runs automatically as part of the topology summary produced after
every operation.

### Operations

Every modelling operation operates on topology:

| Operation | Topology effect |
|-----------|----------------|
| Boolean | Combines two solids' shells into one |
| Fillet | Replaces edges with blend faces |
| Chamfer | Replaces edges with bevel faces |
| Loft | Creates new faces between section wires |
| Sweep | Creates new faces along a sweep path |
| Revolve | Creates new faces by revolving a profile |

Understanding topology helps you predict what an operation will do:

- **Fillet on a box edge**: Replaces 1 edge with 1 cylindrical blend face + 2 new edges
- **Boolean subtract**: Removes the tool's volume and creates new faces where the tool intersects the base
- **Loft between square and circle**: Creates 4+ blend faces transitioning from straight to curved edges

## Seams

A closed surface like a cylinder has a lateral **seam** — the single edge where
the surface meets itself. This is a topological artifact of how parametric
surfaces are defined, not a geometric gap.

```text
Cylinder topology:

Top face (circle)
├── Wire: 1 circular edge
Lateral face (cylinder surface)
├── Wire 1: top circular edge (shared with top face)
├── Wire 2: bottom circular edge (shared with bottom face)
└── Seam: vertical edge where the surface wraps
Bottom face (circle)
├── Wire: 1 circular edge
```

ZylForge distinguishes a seam (incidence-1 but internal, on a closed shell)
from a genuine boundary edge (incidence-1 on an open shell), so cylinders
validate as watertight while open boxes are reported as open.

### Why Seams Exist

OCCT represents a cylinder surface parametrically as:

```text
S(u, v) = (r·cos(u), r·sin(u), v)
where u ∈ [0, 2π], v ∈ [0, height]
```

At `u = 0` and `u = 2π`, the surface wraps around to the same 3D point.
The seam is the edge at `u = 0` (or `u = 2π`) that connects the surface
to itself. It has zero width and zero area — it is purely topological.

The seam exists because OCCT uses a rectangular parametric domain for
every surface. A sphere has two seams (at the poles), a torus has two
seams (inner and outer), and a cone has one seam. These are all
topological artifacts, not geometric defects.

## Topology Invariants

Certain topological properties are invariant for common shapes:

| Shape | Faces | Edges | Vertices | Euler characteristic |
|-------|-------|-------|----------|---------------------|
| Box | 6 | 12 | 8 | V - E + F = 2 |
| Cylinder | 3 | 3 | 0 | V - E + F = 2 |
| Sphere | 1 | 0 | 0 | V - E + F = 2 |
| Torus | 1 | 0 | 0 | V - E + F = 0 |

The **Euler characteristic** (V - E + F) is a topological invariant. For
closed, orientable surfaces:

- **Sphere-like**: χ = 2
- **Torus-like (one hole)**: χ = 0
- **Double torus (two holes)**: χ = -2

This invariant helps verify that topology is consistent after operations.

### Euler's Formula for Polyhedra

For any convex polyhedron (or more generally, any solid homeomorphic to a
sphere), Euler's formula states:

```text
V - E + F = 2

where:
  V = number of vertices
  E = number of edges
  F = number of faces
```

For a box: 8 - 12 + 6 = 2 ✓

This formula is a necessary (but not sufficient) check on topology
consistency. If a solid's Euler characteristic is not 2 (for a sphere-like
shape) or 0 (for a torus-like shape), something is wrong with its topology.

### Genus and Handles

The **genus** of a surface is the number of "handles" it has:

```text
Sphere: genus 0, χ = 2
Torus:  genus 1, χ = 0
Double torus: genus 2, χ = -2
```

The relationship is: χ = 2 - 2g (for closed orientable surfaces).

When you drill a hole through a box (Boolean subtract a cylinder), you
increase the genus from 0 to 1, and the Euler characteristic drops from 2
to 0. The kernel tracks this automatically.

## Topology Digest

After each operation, ZylForge computes a **topology digest** — a SHA-256 hash
of the solid's topological structure:

```typescript
interface TopologyDigest {
  face_count: number;
  edge_count: number;
  vertex_count: number;
  shell_count: number;
  is_closed: boolean;
  is_manifold: boolean;
  hash: string;  // SHA-256 of the topology
}
```

The digest changes when topology changes (e.g., adding a fillet creates new
faces) but stays the same for purely geometric changes (e.g., translation).

This is used for:

- **Provenance tracking**: Detecting when a model's topology has changed
- **Caching**: Skipping expensive re-computation when topology is unchanged
- **Audit**: Recording topology state at approval and execution time

## Common Patterns

### Pattern: Predicting Fillet Results

Before filleting, count the edges:

```text
Box: 12 edges
Fillet all edges with radius r:
  → 12 cylindrical blend faces added
  → Each original edge replaced by 2 new edges + 1 blend face
  → New face count: 6 + 12 = 18
  → New edge count: 12 + 24 = 36 (approximate)
```

The exact count depends on how edges connect at vertices. At each vertex
where 3 edges meet, the fillet creates a blend face (a spherical triangle)
that replaces the vertex. This adds faces and edges beyond the simple
per-edge count.

### Pattern: Boolean Topology Changes

Boolean subtract creates new faces where the tool intersects the base:

```text
Base: Box (6 faces)
Tool: Cylinder through the box (3 faces)
After subtract:
  → Base faces trimmed where tool intersects
  → New cylindrical face created (the hole wall)
  → Face count depends on how the tool intersects the base
```

A cylinder drilled through a box's top face creates:
- The original 6 box faces (trimmed)
- 1 new cylindrical face (the hole wall)
- 2 new circular edges (where the cylinder meets the top and bottom faces)
- Total: 7 faces, 14 edges, 8 vertices

### Pattern: Identifying Open Shells

If a model fails the "closed shell" check:

1. Look for edges with only 1 connected face (boundary edges)
2. These edges indicate gaps in the boundary
3. The gap may be a missing face, a misaligned edge, or a tiny crack

### Pattern: Loft Section Transitions

When lofting between two profiles with different vertex counts, the kernel
must create transition faces. A loft from a square (4 vertices) to a circle
(0 vertices, 1 edge) creates 4 blend faces, each transitioning from a
straight edge to a curved edge.

## Troubleshooting

### "Non-manifold edges detected"

An edge is shared by 3 or more faces. This happens when:

- Two bodies share an edge without being boolean-unioned
- A face overlaps another face at an edge
- The source CAD system exported non-manifold geometry

Fix: Boolean union the bodies, or remove the overlapping faces.

### "Open shell: boundary edges found"

The model has gaps. Check:

- Missing faces (the shell doesn't fully close)
- Misaligned edges (faces don't share edges properly)
- Tiny gaps below the tolerance (increase import tolerance)

Fix: Use the Sew operation to close gaps within the topology tolerance.

### Face count doesn't match expectations

After an operation, the face count may be higher or lower than expected:

- **Higher**: Fillet/chamfer adds blend faces
- **Lower**: Boolean union removes interior faces
- **Different from hand calculation**: The kernel counts actual topology, not approximations

### "Self-intersecting faces detected"

A face overlaps itself. This is rare in well-modelled geometry but common in:

- Imported STL/OBJ files with degenerate triangles
- Revolves with angle > 360°
- B-spline surfaces with bad control point placement

Fix: Clean the source geometry, or use the kernel's repair commands.

## API Reference

There is no dedicated topology-summary IPC command. Topology data the app shows
comes from two real sources:

### ShapeResult on import (renderer)

Every STEP import returns a serialized `ShapeResult` with the live counts of the
loaded body (see [Importing CAD](/help/tutorials/importing-cad)):

```typescript
shapeResult.face_count;   // number
shapeResult.edge_count;   // number
shapeResult.is_valid;     // boolean
shapeResult.is_watertight;// boolean
shapeResult.topology;     // TopologyEvidence
```

```typescript
interface TopologyEvidence {
  edge_incidence_checked: boolean;
  boundary_edge_count: number;
  non_manifold_edge_count: number;
  invalid_reference_count: number;
  closed_shell: boolean;
  orientation_consistency: string;
}
```

### Kernel topology digest (Rust)

For a persisted, machine-comparable digest, the kernel computes a summary over
stable topology descriptors (reproducible across processes and machines):

```rust
// crates/kernel/src/geometry/mod.rs
let summary = geometry::topology_summary(&shape_data); // DerivedTopologySummary
let digest: String = summary.topology_digest;           // hex digest
```

See [Kernel Interfaces](/help/api/kernel-interfaces).

## Related Articles

- [Geometry Basics](/help/concepts/geometry-basics) — B-Rep fundamentals
- [Watertightness](/help/concepts/watertightness) — Shell closure checks
- [Validation Basics](/help/concepts/validation-basics) — How topology is validated
- [CAD Operations](/help/user-guide/cad) — Operations that modify topology
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Topology inspection workflow
- [Assembly Model](/help/concepts/assembly) — Multi-body topology management
- [FEA Meshing](/help/concepts/fea-meshing) — Topology-to-mesh conversion
