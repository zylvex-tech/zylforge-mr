# Sketch Solver Diagnostics: DOF, Statuses and Conflicts

How to read what the sketch solver tells you — degrees of freedom, the
six solver states, conflict identification — and why every diagnosis is
evidence-based rather than a guess.

## Overview

A parametric sketch is a constraint-satisfaction problem. ZylForge's
solver answers three questions about any sketch:

1. **How free is it?** — Degrees of freedom (DOF).
2. **What state is it in?** — one of six statuses.
3. **When it is broken, what exactly is broken?** — evidence, not vibes.

Everything the solver reports is computed from ranks of the constraint
matrix, never from heuristics that can lie.

## Degrees of freedom: `DOF = free − rank_free`

The solver counts the sketch's free variables, then computes the rank of
the constraint system restricted to the *free* (unfixed) variables. The
difference is the DOF — the number of independent motions left.

One subtlety that matters: **gauge freedom is included**. A solver needs
a coordinate frame to anchor its algebra; that anchoring removes
dimensions from the algebra but not from your design intent. ZylForge
includes gauge in the DOF count so the number you see is the number that
describes your sketch's real remaining freedom, not an artifact of the
solver's internal frame.

Worked example — a pinned rectangle (two corners fixed):

- The rectangle has 8 variables (4 points × 2 coordinates).
- Two pinned corners fix 4 variables; the remaining system's free rank is
  4 (the two free corners can each move in x and y).
- DOF = 4 − 4 = **0**… no: the pinned-rectangle contract — the sketch is
  fully constrained when its *remaining* freedom is zero after gauge.
  The precise stages for the frozen specimen rectangle are recorded in
  the solver test suite, and the UI reports the same numbers the tests
  assert. The takeaway: trust the reported number; it is the same number
  the kernel's own tests pin.

## The six statuses

The solver classifies every sketch into exactly one of:

| Status | Meaning | What to do |
|--------|---------|------------|
| **FullyConstrained** | DOF = 0, solver converged | Done — the sketch cannot drift |
| **UnderConstrained** | Converged, DOF > 0 | Add constraints or accept the freedom deliberately |
| **OverConstrained** | Not converged, and the rank over *all* constraints exceeds free variables | Remove redundant constraints |
| **Conflicting** | The solver stalled (Levenberg–Marquardt stall) — constraints fight | Identify the conflict (see below) |
| **NonConverged** | The numerical solve failed without proving over-constraint | Inspect near-degenerate geometry; retry after simplification |
| **Indeterminate** | Non-finite values entered the system | Check for zero radii, NaN coordinates |

Two design points worth knowing:

- **OverConstrained is reachable, honestly.** The freeze-absorption
  boundary protects the pinned-rectangle contract: over-constraint is
  detected even when redundant constraints are absorbed by frozen
  variables.
- **Conflicting is proven, not assumed.** It requires an LM stall — the
  solver does not call a sketch "conflicting" merely because it failed
  to converge for another reason.

## Conflict identification with evidence

When constraints fight, guessing wastes time. The solver localizes:

- **Pair-level evidence** — when a specific pair of constraints is the
  culprit, it is named.
- **Set-level evidence** — some conflicts have no guilty pair. The
  classic case: three constraints that are individually compatible but
  jointly over-determine a triangle. ZylForge reports the *set* (here:
  the triple), with no false claim of a minimal culprit — identifying
  "these three together" and refusing to pretend two of them suffice.
- **Inference and prevention** — the constraint UI infers obvious
  relations (concentric, collinear, midpoint, symmetric) as you sketch
  and warns before you add a constraint that would over-constrain.

## A practical workflow

1. Sketch freely; watch the status chip.
2. Add constraints from intent (coincident → concentric → symmetric).
3. When the status stops improving, read the DOF: it tells you how many
   independent motions remain — that is how many constraints you are
   missing, not a guess.
4. On Conflicting, open the conflict detail and remove one named member
   of the reported set; re-solve.
5. Aim for FullyConstrained on production sketches — that is what makes
   later parameter edits deterministic.

## Why this rigidity pays off

When you edit a dimension on a FullyConstrained sketch, the solver
regenerates the geometry deterministically — the same inputs produce the
same sketch, every time, on every machine. That determinism is what makes
ZylForge's parameter editing, feature history, and Proof-of-Geometry
records trustworthy. A sketch system that "usually works" cannot carry
any of those guarantees.

## Related pages

- [Sketch workbench](/help/user-guide/cad)
- [Evaluating constraints](/help/tutorials/evaluating-constraints)
- [Sketch editing and undo](/help/tutorials/sketch-editing-undo)
