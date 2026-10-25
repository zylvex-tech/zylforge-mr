# Sketch Constraints — Overview

Constraints are the mathematical contract that turns loose geometry into a
**parametric** sketch: instead of coordinates that happen to look right, the solver
holds the relations and dimensions you declare, and every edit re-solves the sketch
honestly.

## The constraint families

| Family | Constraints | Typical DOF removed |
|---|---|---|
| Orientation | Horizontal, Vertical, Parallel, Perpendicular | 1 per row |
| Position | Coincident, Concentric, Collinear, Midpoint, Symmetric | 1–2 per row |
| Contact | Tangent (external/internal) | 1 per pair |
| Size | Distance, Angle, Radius, Diameter, Equal length | 1 per row |
| Anchor | Fix point | 2 per point |

## How to read the solver

The status panel reports the rank-evidenced DOF (`dof = free − rank_free`) and one of
six statuses: **FullyConstrained**, **UnderConstrained**, **OverConstrained**,
**Conflicting**, **NonConverged**, **Indeterminate**. OverConstrained and Conflicting
name the offending rows — the solver identifies the conflict, it does not just fail.

## Articles in this section

- [Coincident](/help/constraints/coincident)
- [Tangent](/help/constraints/tangent)
- [Parallel and Perpendicular](/help/constraints/parallel-perpendicular)
- [Horizontal and Vertical](/help/constraints/horizontal-vertical)
- [Distance and Angle](/help/constraints/distance-angle)
- [Radius, Diameter and Equal Length](/help/constraints/radius-diameter-equal)
- [Concentric, Collinear, Midpoint, Symmetric](/help/constraints/relation-constraints)
- [Fix Point and the Fully Constrained Sketch](/help/constraints/fix-point-fully-constrained)

## Where to practise

The Learning Studio lesson **Two Concentric Circles** validates a real sketch against
exact solver state (entity count, concentricity, diameter tolerance) — open it from
Learn → Lessons, or start from [the tutorial](/help/tutorials/evaluating-constraints).
