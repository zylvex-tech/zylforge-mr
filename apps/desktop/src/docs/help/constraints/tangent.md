# The Tangent Constraint

**Tangent** makes two curves touch with matching direction at the contact point: a
line tangent to a circle, two circles tangent to each other, a line tangent to an arc.

## When to use it

- Slots and stadiums: lines tangent to the two end arcs (the slot tool applies four
  tangent rows automatically).
- Fillet-like corners in a sketch: a small arc tangent to both joining lines.
- Cam profiles and rollers: circles tangent to a rail line.

## Internal vs external tangency

Two circles can be tangent **externally** (touching outside, distance = r1 + r2) or
**internally** (one inside the other, distance = |r1 − r2|). The solver reaches
whichever solution is nearest the current geometry — drag the circles close to the
configuration you want before constraining (the "teleporting root" behaviour is
documented in the registry: the solver has no root-continuity guarantee across large
jumps).

## What the solver does

Tangency removes **one degree of freedom** per pair (the contact-direction mismatch).

## Conflicts to avoid

- Tangent + concentric on the same two circles over-constrains them (concentric plus
  one radius already fixes the distance).
- Three mutually tangent circles with all three radii dimensioned is solvable, but
  adding a position dimension as well is not — watch the DOF readout.
