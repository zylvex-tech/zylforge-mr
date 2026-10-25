# The Coincident Constraint

**Coincident** makes two points occupy the same location: an endpoint on another
entity's endpoint, an endpoint on a line, or a point at a circle's centre.

## When to use it

- Closing a profile: the last line's endpoint coincides with the first line's start.
- Anchoring a circle to a corner: the circle's centre point coincides with the
  rectangle's corner point.
- Joining separate sketch pieces into one loop so `extrude_profile` accepts them.

## What the solver does

Coincident removes **two degrees of freedom per pair** (x and y). It is the strongest
geometric glue in the sketcher: coincident points move together in every later edit.

## Conflicts to avoid

- Coincident plus explicit x/y distance constraints on the same point over-constrains
  the sketch — the status panel will report **OverConstrained** and the redundant rows.
- Coinciding two centres that are also driven by separate dimension constraints is a
  conflict, not a coincidence: delete one of the dimensions.

## In the workbench

Sketch → select two points → Coincident. The status panel shows the remaining DOF
count; a fully constrained sketch reports **FullyConstrained**.
