# Solids and Surfaces

A ZylForge solid is a closed volume bounded by **faces**, where each face is a
bounded region of a surface. This page explains the relationship between solids,
faces, and surfaces in the OCCT B-Rep model.

## Solids

A **solid** is a closed volume. It is bounded by one or more **shells** — the
outer boundary is one shell, and internal voids are additional shells. A
well-formed solid encloses a finite volume that the kernel measures.

## Surfaces and faces

- A **surface** is the underlying mathematical form (plane, cylinder, sphere,
  cone, torus, or free-form).
- A **face** is a *bounded portion* of a surface, delimited by a wire of edges.

So a cylinder's lateral wall is one underlying cylindrical surface, but it may
be represented by a single face bounded by its top and bottom circular edges.

## Face properties measured by the kernel

For each face the kernel can report measured properties from the actual B-Rep:

- geometric classification (planar, cylindrical, …),
- orientation and normal direction,
- area,
- the face identifier used by the topology identity chain.

## Selecting a face

When you pick a face in the viewport you are picking a real topological entity.
The kernel maps the pick to a stable face identifier so that the inspector and
the validation evidence refer to the same geometric element you selected.

## See also

- [Geometry basics](/help/concepts/geometry-basics)
- [Topology](/help/concepts/topology)
- [Curves and edges](/help/concepts/curves)
- [Measurement manual](/help/manuals/measurement)

MEDIA PLACEHOLDER — SCREENSHOT:
A solid in the viewport with one face highlighted and the face's measured area
shown in the inspector.

MEDIA: NOT REQUIRED for the surface/face definitions — text/reference content.
