# Geometry Basics

ZylForge uses **boundary-representation (B-Rep)** geometry through the Open
CASCADE Technology (OCCT) kernel. Every shape is a real solid, not a visual
approximation.

## Solids

A solid is a closed volume bounded by faces. The kernel reports:

- **Volume** — the enclosed volume in mm³, measured from the B-Rep.
- **Surface area** — the total area of all bounding faces.
- **Bounding box** — the axis-aligned extents.
- **Center** — the centroid of the solid.

## Faces and edges

- A **face** is a bounded region of a surface.
- An **edge** is a curve bounded by two vertices (or closed as a loop).
- **Edge incidence** — well-formed solids have each edge incident to exactly
  two faces. An edge with only one incident face is a boundary edge (open
  shell) or a seam (closed shell, e.g. a cylinder's lateral seam).

## Shell validation

The kernel checks every shape for:

| Check | Meaning |
|---|---|
| Closed shell | Every boundary edge has two incident faces |
| Watertight | No open edges or gaps |
| Non-manifold | No edge with three or more incident faces |

## Next steps

- [Solids and surfaces](/help/concepts/solids-surfaces) — deeper dive into
  B-Rep structure.
- [Topology](/help/concepts/topology) — the full topological model.