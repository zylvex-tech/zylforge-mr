# Concentric, Collinear, Midpoint, Symmetric

The four relation constraints added in Wave D1.2, each removing degrees of freedom by
tying geometry to geometry rather than to a number.

## Concentric

Two circles or arcs share a centre. Removes **two** DOF per pair. The canonical use:
a bolt-hole circle concentric with a bore — when the bore moves, the pattern follows.

## Collinear

Two lines lie on one infinite line. Removes **two** DOF (both the angle and the
offset difference). Use for aligned rails and shared construction axes.

## Midpoint

A point sits at another line's midpoint. Removes **one** DOF along the line. The
classic use: centring a slot — the slot's centre point at the midpoint of the plate's
vertical axis.

## Symmetric

Two points mirror across a line (or across the sketch axis). Removes **two** DOF per
pair. Use for symmetric housings: one half dimensioned, the other mirrored —
dimension count halves and stays consistent.

## Conflict patterns

- Symmetric across a line + individual position dimensions on both points: one of the
  dimensions is redundant.
- Concentric + Distance between the two centres is a direct contradiction — the
  distance is fixed at zero by concentricity.
- Midpoint + coincident-with-endpoint on the same point cannot both hold unless the
  line has zero length.
