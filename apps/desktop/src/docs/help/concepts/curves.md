# Curves and Edges

Edges are the one-dimensional boundary elements of a solid, and each edge lies
on an underlying **curve**. This page explains edges and curves in ZylForge's
B-Rep model.

## Curves

A **curve** is the underlying mathematical form of an edge — a straight line, a
circle, an arc, or a free-form spline. An edge is a bounded piece of a curve.

## Edges

An **edge** is a curve segment (or a closed loop) bounded by two vertices, or
closed on itself (for example a full circle edge). Each edge belongs to one or
more faces.

Well-formed solids satisfy **edge incidence**: every edge is incident to exactly
two faces. Exceptions the kernel understands:

- A **boundary edge** has one incident face — it marks an open shell.
- A **seam** (for example a cylinder's lateral seam) has one face but is
  internal to a closed shell, so the cylinder is still watertight.

## Measuring edges

Selecting an edge reports measured properties from the real B-Rep:

- the curve type,
- length,
- the edge identifier in the topology identity chain.

Edge evidence is part of shell validation: the kernel reports whether edges are
properly shared (incidence-2), boundary (incidence-1, open), or non-manifold
(incidence ≥ 3).

## See also

- [Geometry basics](/help/concepts/geometry-basics)
- [Topology](/help/concepts/topology)
- [Solids and surfaces](/help/concepts/solids-surfaces)

MEDIA PLACEHOLDER — SCREENSHOT:
A viewport with an edge selected and its measured length shown in the inspector.

MEDIA: NOT REQUIRED for the edge/curve definitions — text/reference content.
