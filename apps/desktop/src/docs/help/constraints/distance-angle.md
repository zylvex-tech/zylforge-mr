# Distance and Angle Dimensions

**Distance** drives the length between two points, a point and a line, or the radius
distance of a circle from a reference. **Angle** drives the angle between two lines.

## Dimensioning strategy

1. Constrain shape first (parallel, perpendicular, coincident, tangent).
2. Dimension position (distance from origin or datum).
3. Dimension size last (lengths, radii, angle).

This order means each dimension removes exactly the DOF you intend — dimensioning
before shape locking usually creates conflicts you then have to unwind.

## What the solver does

Distance removes **one** degree of freedom; angle removes **one**. A dimension is a
constraint like any other: it participates in conflict detection and shows in the
redundancy report.

## Reading the DOF panel

The status panel reports `dof = free − rank_free` after every solve:

- **FullyConstrained** — dof 0: the sketch is deterministic.
- **UnderConstrained** — dof > 0: add dimensions or relations.
- **OverConstrained** — more rows than the geometry can honour: the panel lists the
  redundant rows to delete.
- **Conflicting** — rows that cannot simultaneously hold; the panel names them.

## Conflicts to avoid

- Dimensioning the same quantity twice (distance A–B and the two point coordinates)
  over-constrains.
- An angle of exactly 0 or π between two lines is a parallel relation, not an angle —
  use Parallel instead so the redundancy checker sees the intent.
