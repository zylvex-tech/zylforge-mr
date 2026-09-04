# Engineering Constraints Manual

This manual explains the constrained engineering flow that joins engineering
intent to a deterministic verdict: intent is turned into requirements and typed
constraints, real facts are gathered, the typed evaluator decides, and the
engineering gate or plan consumes the result.

## The overall flow

```text
Engineering intent
      ↓  structured, typed
Requirements / constraints
      ↓  measured + catalog
Engineering facts
      ↓  canonical-unit normalisation
Constraint evaluation (SATISFIED / VIOLATED / UNKNOWN)
      ↓
Gate / plan decision
```

## Inputs

- **An intent or proposal** — e.g. "make a part of 6061-T6 that weighs less than
  500 g".
- **Typed constraints** — machine-checkable expressions such as `mass < 500g`
  and `yield >= 200 MPa` (see [Engineering constraints](/help/concepts/engineering-constraints)).
- **A real shape** — the geometry that will be measured (volume, surface area,
  bounding box, footprint).
- **A material** — resolved against the embedded catalog for density and yield.

## What happens

1. The proposal's constraints are parsed into typed bounds.
2. The real fact feed derives facts: volume, surface area, and dimensions from
   the OCCT shape, density and yield strength from the material catalog, and
   mass from density × volume (in canonical grams).
3. The typed evaluator normalises units and compares every constraint against
   its matching fact.
4. Each constraint yields `SATISFIED`, `VIOLATED`, or `UNKNOWN` with evidence.
   The set's overall state is the strictest member: `VIOLATED` dominates
   `UNKNOWN` dominates `SATISFIED`.
5. The gate/plan surfaces the verdict. A violated constraint cannot be reported
   as satisfied; an unknown one is not assumed away.

## Outputs

- A **gate result** containing the overall decision and the typed evaluation
  set.
- Per-constraint **evidence** — the fact value, the bound, and the fact source —
  so each verdict is auditable.
- A clear distinction between **verified** (a fact existed and matched),
  **violated** (a fact existed and contradicted), and **unestablished**
  (missing fact or incompatible unit).

## What the system can and cannot conclude

The system **can** conclude, deterministically, whether available typed facts
satisfy typed constraints, and it records why.

The system **cannot**:

- invent a fact that was not measured or catalogued;
- evaluate constraints on quantities with no fact source (`Load`, `Feature`,
  `Cost` today);
- compare magnitudes across incompatible units;
- claim a UI presentation exists when only the kernel/service capability is
  implemented.

## Deferred / unimplemented areas

- Surface-area constraints are typed and evaluable; distance and angle
  measurements remain inspection-only (entity-scoped quantities are a deferred
  candidate).
- Load, feature, and cost constraints have no real fact source yet.
- The engineer-facing evaluation set is surfaced by the Constraint Evaluation
  workspace and Decision workspace (see [Constraint Evaluation workspace](/help/concepts/evaluation-workspace)); the kernel services and frontend bridge
  (`measureConstraints`) remain the deterministic authority behind them.

## Related

- [Engineering constraints](/help/concepts/engineering-constraints)
- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Engineering facts](/help/concepts/engineering-facts)
- [Derived mass](/help/concepts/derived-mass)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)

MEDIA PLACEHOLDER — DIAGRAM:
The full constrained engineering flow: Intent → Requirements/Constraints →
Engineering Facts → Constraint Evaluation → Gate/Plan decision, with the three
verdict states shown.

MEDIA: NOT REQUIRED for the inputs/outputs list — text/reference content.
