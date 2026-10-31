# Quick Parts: One-Click Parametric Recipes

How to use Quick Parts — six ready-made parametric parts built through
the real kernel pipeline — and what makes them different from templates.

## Overview

Quick Parts are one-click recipes for common engineering primitives: a
plate with holes, a bracket, a shaft collar and friends. They are not
imported meshes or templates: each Quick Part **authors a sequence of real
model features** (a base profile extrude, cuts, booleans) through the
same approved-operation pipeline you would drive by hand, then
regenerates the model and reports kernel-measured volumes.

Because they go through the real pipeline, Quick Parts leave behind real
feature history: every recipe step appears in the feature tree, can be
suppressed, edited, and re-approved like any other operation.

## Where to find them

Engineering Workbench → **Quick Parts — one-click models** section.

## The six recipes

Each recipe produces a fully parameterized part with a closed-form
expected volume the kernel verifies on real OCCT geometry:

| Part | Construction | Verification anchor |
|------|--------------|---------------------|
| Mounting plate | Extruded rectangle + hole pattern | Exact plate volume minus hole cylinders |
| Spacer block | Extruded square + through bore | Block − bore, both closed-form |
| Shaft collar | Revolved/cylindrical body + bore + slit | Closed-form ring volume |
| Angle bracket | Two legs + fillet + holes | Leg volumes summed minus holes |
| End cap | Extruded profile + shell cavity | Shell with verified cavity |
| L-bracket | Two extrudes + boolean union | Sum of legs, boolean-verified |

The exporter that validates these recipes runs on real OCCT and compares
against exact closed-form volumes — the same numbers the workbench
reports after you run a recipe. If a recipe ever produced a volume that
missed its closed form, the pipeline refuses it; nothing is shipped on
"looks about right".

## Worked example: mounting plate

1. Open the Quick Parts section and pick **Mounting plate**.
2. The recipe authors its features — each gets a **per-run identifier**.
3. The workbench metrics report the measured volume; compare it to
   plate − holes arithmetic (e.g. a 100 × 60 × 8 plate with two Ø8
   through holes: 100·60·8 − 2·π·4²·8 = 48,000 − 804.25 ≈ **47,195.75
   mm³**).
4. Open the feature history panel: the plate's extrude and each hole are
   there, editable like hand-built features.

### Per-run identifiers: why your part is never confused

Recipe-local names ("the plate", "the hole") would collide between two
runs of the same recipe. ZylForge rewrites recipe-local references to
per-run ids before executing, so two Quick Parts in one document never
cross-reference each other's features. A regression test guards this
rewriting — it exists because of a real owner-found failure, and it will
not regress silently.

## The active-body rule (worth understanding)

Chained recipes that cut after joining respect the **active-body rule**:
a hole drills the *active* body, so a bore is executed **after** the
union that merges the base material — otherwise the drill would target
the wrong body and be refused (fail-closed) instead of guessing. This is
the same base/tool discipline as booleans, applied by the recipes for
you.

## Profiles are real coordinates

Recipe profiles are explicit `[x, y, z]` polygon coordinates in model
millimetres. ZylForge extrudes an XY polygon along +Y — a recipe that
tried to extrude a degenerate (zero-area) profile is refused. This is
why the closed-form volume checks are possible: the geometry is exact
input, not sampled.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Recipe button does nothing | A planning gate refused the op (check the AI/status line) | The refusal names the missing precondition (e.g. no active body) |
| Volume far from the closed form | You edited recipe features afterwards — expected | The recipe's numbers describe its fresh output |
| Feature history shows unfamiliar ids | Per-run ids (`qp-…-plate`) are the collision guard | Rename features for display any time |

## Related pages

- [Modelling operations](/help/user-guide/modelling-operations)
- [Split body and path pattern](/help/tutorials/split-body-and-path-pattern)
- [First project walkthrough](/help/tutorials/first-project)
