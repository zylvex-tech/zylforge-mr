# Geometry

This guide covers understanding geometry in ZylForge: solids, surfaces, edges,
topology, watertightness, and boundary representation.

## Overview

ZylForge uses Boundary Representation (B-Rep) powered by OpenCASCADE Technology
(OCCT) 8.0.0. Understanding B-Rep helps you interpret the viewport, diagnose issues,
and create better geometry.

## B-Rep Concepts

### Solids

A solid is a bounded region of 3D space. It is defined by its boundary — the
surfaces that enclose it.

### Shells

A shell is a closed collection of faces. A solid has:

- **Outer shell**: The outer boundary (exactly one).
- **Inner shells**: Voids or cavities (zero or more).

### Faces

A face is a surface trimmed by boundary loops. Each face has:

- A surface equation (plane, cylinder, cone, sphere, torus, BSpline).
- One or more boundary loops (outer loop + optional inner loops for holes).
- A normal vector pointing outward.

### Loops

A loop is an ordered list of co-edges that bound a face:

- **Outer loop**: The main boundary of the face.
- **Inner loops**: Holes in the face.

### Edges

An edge is a curve bounded by vertices. Each edge has:

- A curve equation (line, circle, ellipse, BSpline).
- Two vertices (start and end, which may coincide for closed edges).
- A geometric key (a hash of the curve geometry).

### Vertices

A vertex is a point in 3D space. Each vertex has:

- Coordinates (x, y, z) in millimeters.
- A tolerance (the maximum distance from the vertex to the adjacent edges/faces).

## Topology

Topology describes the connectivity structure without regard to exact geometry.

### Face-Edge Counts

Each face has a set of bounding edges. A rectangle face has 4 edges. A filleted
rectangle has more edges (the fillet arcs add edges).

### Edge Connectivity

Each edge is shared by exactly 2 faces in a manifold body. An edge shared by only
1 face is a free edge (indicates a gap). An edge shared by more than 2 faces is
non-manifold.

### Vertex Connectivity

Each vertex is connected to at least 2 edges.

## Watertightness

A body is watertight if its boundary forms a closed surface with no gaps.

### Checking Watertightness

ZylForge checks watertightness automatically after every modelling operation. The
result appears in the Modelling Panel and status bar.

### Free Edges

A free edge belongs to only one face. It indicates a gap. Use **Tools → Inspect →
Free Edges** to find them.

### Common Causes

- Import errors (STEP files with gaps).
- Boolean failures (non-manifold geometry).
- Degenerate geometry (collapsed faces/edges).

## Geometry Types

### Planar Faces

A face whose surface is a plane. The simplest face type.

### Cylindrical Faces

A face whose surface is a cylinder. Created by extruding a circle or by boolean
operations on cylinders.

### Conical Faces

A face whose surface is a cone. Created by revolve operations.

### Spherical Faces

A face whose surface is a sphere. Created by revolve operations.

### Toroidal Faces

A face whose surface is a torus. Created by revolve operations.

### BSpline Faces

A face whose surface is a BSpline (non-uniform rational B-spline). Created by loft
and sweep operations.

## Measurements

### Volume

The enclosed space in cubic millimeters. Computed by OCCT's mass properties algorithm.

### Surface Area

The total area of all faces in square millimeters.

### Edge Length

The length of a specific edge in millimeters.

### Bounding Box

The smallest axis-aligned box that contains the geometry.

## Topology Digest

A SHA-256 hash that uniquely identifies the topological structure. Two bodies with
the same digest have the same face-edge counts and connectivity.

## Degenerate Geometry

Degenerate geometry has zero area or length:

- **Degenerate edges**: Edges with zero length (collapsed by fillet/chamfer).
- **Tiny faces**: Faces with very small area (< 1e-3 mm²).

Usually harmless but can cause issues with some operations.

## Import Geometry

ZylForge imports STEP files (AP214 and AP203). The imported geometry becomes an
ImportStep feature in the feature history.

## Related Articles

- [CAD Operations](/help/user-guide/cad)
- [Validation](/help/user-guide/validation)
- [Inspecting Geometry](/help/tutorials/inspecting-geometry)

## Media Placeholders

- `geometry-brep-diagram.png` — B-Rep hierarchy diagram
- `geometry-faces.png` — Face types
- `geometry-edges.png` — Edge types
- `geometry-watertight.png` — Watertight vs non-watertight comparison
- `geometry-topology-digest.png` — Topology digest display
