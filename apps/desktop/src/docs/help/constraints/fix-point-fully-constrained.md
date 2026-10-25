# Fix Point and the Fully Constrained Sketch

**Fix point** pins a sketch point to its current coordinates — the strongest anchor
in the sketcher. It removes **two** degrees of freedom.

## When to use it

- Anchoring the first geometry of a sketch (usually one rectangle corner at the
  origin or at a datum).
- Freezing a construction point everything else references.
- Stabilising a sketch whose remaining DOF you intend to keep free.

## The road to FullyConstrained

The solver reports six statuses; the one to aim for in production sketches is
**FullyConstrained** (dof = 0). A fully constrained sketch:

- regenerates identically after every save/reopen (no drift),
- never surprises you with a different solution after an unrelated edit,
- is the precondition for trustworthy parametric families.

Count as you go: each point carries 2 DOF, each line 4, each circle 3. Every
relation and dimension removes a specific count (coincident 2, tangent 1, parallel 1,
distance 1, fix 2, …). The status panel does this arithmetic for you.

## Fix vs dimension

Fixing is stronger and less self-documenting: a dimension records intent ("this face
is 30 mm from the datum"), a fix records only position. Prefer dimensions for
engineering-facing geometry; use Fix for anchors you will never restate.

## If the sketch will not close

- Read the DOF count, not the canvas: the panel is the truth.
- **Conflicting** rows are listed by name — delete or soften one.
- **OverConstrained** lists redundant rows — usually a dimension duplicating a
  relation you added later.
- Large parameter jumps can settle on an unintended root (documented solver
  behaviour): undo, move the geometry near the intended solution, re-apply.
