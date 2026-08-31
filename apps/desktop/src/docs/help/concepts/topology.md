# Topology

OCCT represents shapes as a topological hierarchy: **Shape → Solid → Shell →
Face → Edge → Vertex**.

## The hierarchy

| Level | Example | Notes |
|---|---|---|
| Solid | A closed volume | Composed of one or more shells |
| Shell | The outer boundary | A closed set of faces |
| Face | A region of a surface | Bounded by wire(s) of edges |
| Edge | A curve segment or loop | Bounded by two vertices, or closed |
| Vertex | A point | Bounds an edge |

## Why topology matters

- **Identity**: face and edge ids let the kernel and the interface agree on
  *which* geometric element you selected — the identity chain
  `ray → face_id → feature_id`.
- **Validation**: shell checks (closed, watertight, manifold) run on the
  topological structure, not on rendered triangles.
- **Operations**: boolean, fillet, chamfer, and sweep operate on topology.

## Seams

A closed surface like a cylinder has a lateral **seam** — the single edge where
the surface meets itself. ZylForge distinguishes a seam (incidence-1 but
internal, on a closed shell) from a genuine boundary edge (incidence-1 on an
open shell), so cylinders validate as watertight while open boxes are reported
as open.

## Next steps

- [Validation basics](/help/concepts/validation-basics)
- [Watertightness](/help/concepts/watertightness)