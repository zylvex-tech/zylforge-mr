# Parallel and Perpendicular

**Parallel** forces two lines to the same direction; **Perpendicular** forces two
lines to meet at 90 degrees.

## When to use parallel

- Keeping opposite sides of a housing aligned while one side moves.
- Standardising mounting rails and slot axes.
- Pairing with Distance to make a driven, dimensioned offset.

## When to use perpendicular

- Squaring up a bracket's legs to its base.
- Aligning a bore axis to a face normal inside the sketch.

## What the solver does

Each relation removes **one degree of freedom** (the angle between the two lines).
Parallel and perpendicular are mutual: if A is parallel to B, B is parallel to A — the
solver stores one row; applying the reverse duplicate is refused as redundant.

## Conflicts to avoid

- Parallel + Perpendicular + a fixed angle between the same two lines cannot all hold.
- A chain of parallel constraints that closes on itself (A∥B, B∥C, C∦A by one degree)
  reports **Conflicting**; the conflict panel names the triangle of rows.
