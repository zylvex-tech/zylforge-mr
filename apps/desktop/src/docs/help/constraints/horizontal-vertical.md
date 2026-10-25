# Horizontal and Vertical

**Horizontal** pins a line's two endpoints to the same y; **Vertical** pins them to
the same x. Both also apply to the sketch origin relationships of a single point when
used with a construction reference.

## When to use them

- The first two constraints of almost every mechanical sketch: square up the base
  line, then the side.
- Keeping pattern axes aligned to the sketch axes.
- Combined with Distance-from-origin to fully place a rectangle in two rows.

## What the solver does

Each removes **one degree of freedom** (the y-spread for horizontal, the x-spread for
vertical). A rectangle needs two horizontals and two verticals to be axis-aligned;
its position and size then come from dimensions.

## The pinned-rectangle contract

The D1.3 solver guarantees a rectangle with its four axis relations and two
dimensions reports **FullyConstrained** — the freeze-absorption boundary protects
this contract, so if your axis-aligned rectangle shows residual DOF, look for a
missing relation rather than solver behaviour.

## Conflicts to avoid

- Horizontal on a line whose endpoints are already coincident with points fixed at
  different heights is a conflict — the status panel names the rows.
- Horizontal + explicit equal-y distance dimensions on the same line: the dimension
  is redundant; delete it.
