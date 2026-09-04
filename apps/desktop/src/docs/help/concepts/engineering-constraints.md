# Engineering Constraints

Engineering constraints are the typed, machine-checkable limits ZylForge applies
to an engineering proposal. A constraint states a **requirement with a numeric
bound** — for example "the part must weigh less than 500 g" — and the kernel
decides, deterministically, whether the available engineering facts satisfy it.

## What a constraint is

A constraint is not a free-text note. ZylForge stores it as a typed expression
with three parts:

1. **A quantity** — what is being bounded (`volume`, `surface_area`, `mass`,
   `length`, `width`, `height`, `diameter`, `density`, `yield`).
2. **An operator** — how the fact is compared to the bound (`<`, `<=`, `>`,
   `>=`, `=`).
3. **A numeric bound with a unit** — the limit itself, e.g. `500g` or `100000 mm3`.

Example expressions the kernel understands:

```text
mass < 500g
volume <= 100000 mm3
surface_area <= 1000 mm2
length <= 100 mm
yield >= 200 MPa
density <= 2700 kg/m3
```

## Why typed constraints

ZylForge deliberately keeps constraints **typed and deterministic** instead of
letting an AI model judge them ad hoc:

- **The AI proposes; the kernel decides.** A model may suggest a constraint from
  a conversation, but the typed evaluator is what decides whether it holds.
- **No silent guessing.** If the required fact is missing, or the units cannot be
  reconciled, the result is `UNKNOWN` — never a made-up `SATISFIED`.
- **Evidence is recorded.** Every evaluation carries the fact, the bound, and
  the source of the fact, so a decision can be traced and audited.

## Constraint evaluation states

Each constraint evaluates to exactly one of three states:

| State | Meaning |
|---|---|
| `SATISFIED` | A fact exists, its unit is compatible, and the comparison holds. |
| `VIOLATED` | A fact exists, its unit is compatible, and the comparison does **not** hold. |
| `UNKNOWN` | No fact exists, the bound cannot be parsed, the quantity is not evaluable, or the fact/bound units are incompatible. |

When several constraints are evaluated together, the set result is the strictest:
a single `VIOLATED` dominates, then `UNKNOWN`, then `SATISFIED`.

## Quantities and units

Every evaluable quantity has a **canonical unit**. Facts and bounds are compared
only after being normalised to that canonical unit:

| Quantity | Canonical unit |
|---|---|
| Volume | mm³ |
| Surface area | mm² |
| Length / Width / Height / Diameter | mm |
| Mass | g |
| Density | kg/m³ |
| Yield strength | MPa |

`Load`, `Feature`, and `Cost` are typed quantities but have **no measurable unit
system** in the current evaluator — a constraint on them cannot be compared and
resolves to `UNKNOWN` unless a future phase adds a fact source and units.

## The evaluation lifecycle

1. **A proposal carries constraints.** The engineering gate or planner receives
   a proposal whose requirements include typed constraint expressions.
2. **Facts are gathered.** The real fact feed derives facts from the OCCT
   geometry and the material catalog (volume, surface area, bounding-box
   dimensions, circular diameter, density, yield strength, and derived mass).
3. **The evaluator runs.** Each constraint is parsed into a typed bound, matched
   to a fact, normalised to canonical units, and compared.
4. **The gate/plan uses the verdict.** A `VIOLATED` constraint blocks or flags
   the proposal; `UNKNOWN` is surfaced rather than assumed away.

## Examples

**Part of 6061-T6 with volume 6000 mm³ (≈ 16.2 g):**

| Constraint | Result | Why |
|---|---|---|
| `mass < 500g` | `SATISFIED` | 16.2 g < 500 g |
| `mass < 5g` | `VIOLATED` | 16.2 g is not < 5 g |
| `yield >= 200 MPa` (if fact 276 MPa) | `SATISFIED` | 276 ≥ 200 |
| `load < 100` | `UNKNOWN` | No load fact source / no unit system |

**A loaded solid measured at 2400 mm² surface area (`occt:area_mm2`):**

| Constraint | Result | Why |
|---|---|---|
| `surface_area <= 1000 mm2` | `VIOLATED` | 2400 mm² is not ≤ 1000 mm² |
| `surface_area <= 2500 mm2` | `SATISFIED` | 2400 ≤ 2500 |
| `surface_area <= 0.0025 m2` | `SATISFIED` | 0.0025 m² normalises to 2500 mm² |
| `surface_area <= 10 cm2` | `VIOLATED` | 10 cm² normalises to 1000 mm² |
| `surface_area <= 2500 cm2` | `SATISFIED` | 2500 cm² normalises to 250000 mm² |

## Errors and failure behaviour

- **Unparseable expression** — a constraint whose text cannot be turned into a
  typed bound is `UNKNOWN`, with the reason recorded.
- **Unknown quantity keyword** — `UNKNOWN` (never coerced to a guess).
- **Missing fact** — `UNKNOWN` with evidence explaining which quantity was needed.
- **Incompatible units** — if the fact's unit is not a known unit of the
  quantity's canonical system, the result is `UNKNOWN`. ZylForge never compares
  magnitudes across incompatible units.

## Troubleshooting

- **A constraint shows `UNKNOWN` although I supplied a value.** Check the
  quantity keyword and the unit: e.g. mass facts are canonical in grams, so
  `mass < 500g` is the natural form. Verify the fact exists for exactly that
  quantity.
- **A tight mass bound looks wrong.** Confirm you are reading grams. A 6061-T6
  part with 6000 mm³ volume has mass ≈ 16.2 g, not 0.0162 of any mass unit that
  is not kilograms — and the evaluator normalises kg and g to the canonical gram
  before comparing.

## Related features

- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Engineering facts](/help/concepts/engineering-facts)
- [Geometry-derived facts](/help/concepts/geometry-derived-facts)
- [Material facts](/help/concepts/material-facts)
- [Derived mass](/help/concepts/derived-mass)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Engineering constraints manual](/help/manuals/engineering-constraints)

## Terminology

- **Typed constraint** — a constraint parsed into quantity + operator + bound.
- **Engineering fact** — a measured/derived value for a quantity, with a unit
  and a source.
- **Canonical unit** — the single unit the evaluator compares a quantity in.
- **Fail-closed** — when information is insufficient, return `UNKNOWN` rather
  than assume success.

MEDIA PLACEHOLDER — DIAGRAM:
A constraint evaluation flow diagram showing: Proposal with typed constraints →
real fact feed (geometry + material) → canonical-unit normalisation →
ConstraintEvaluator → SATISFIED / VIOLATED / UNKNOWN → gate/plan decision.

MEDIA: NOT REQUIRED for the terminology table — text/reference content.
