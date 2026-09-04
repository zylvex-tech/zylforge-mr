# Typed Constraint Evaluation

Typed constraint evaluation is the deterministic kernel process that decides
whether an engineering proposal satisfies its typed constraints. It is the
engine behind the `SATISFIED` / `VIOLATED` / `UNKNOWN` verdicts.

## Typed facts and typed quantities

Evaluation never works on raw text. It works on two typed structures:

- **EngineeringFact** — a value for a specific **quantity**, expressed in a unit,
  with a **source** (for example `occt:volume_mm3`, `material:6061-T6 aluminum`,
  `derived:material.6061-T6 aluminum`).
- **ConstraintBound** — a constraint parsed into a **quantity**, a
  **comparison operator** (`<`, `<=`, `>`, `>=`, `=`), and a **numeric bound
  with its unit**.

A fact only ever matches a bound when their **quantities are identical**. A
volume fact is never used to answer a mass constraint.

## Canonical units

Every evaluable quantity has one canonical unit, and both the fact and the bound
are normalised to it **before** comparison:

| Quantity | Canonical unit | Compatible input units |
|---|---|---|
| Volume | mm³ | mm³, cm³, m³, L, mL |
| Surface area | mm² | mm², cm², m² |
| Length / Width / Height / Diameter | mm | mm, cm, m, in, ft |
| Mass | g | g, kg, mg, t |
| Density | kg/m³ | kg/m³, g/cm³ |
| Yield strength | MPa | MPa, GPa |

Normalisation is a pure conversion: `value × factor → canonical unit`. If a
bound or fact carries a unit that is **not** a known unit of that quantity's
system, the evaluator does not guess — the constraint is `UNKNOWN`.

## How a single constraint is evaluated

1. **Parse** the expression into a typed bound. An unparseable expression is
   `UNKNOWN`.
2. **Resolve the quantity.** A quantity with no measurable unit system (for
   example `Load`) is `UNKNOWN`.
3. **Find the fact.** The first fact whose quantity equals the bound's quantity
   is used. No fact → `UNKNOWN`, with the reason recorded.
4. **Normalise units.** Both values are converted to the canonical unit. A
   non-compatible unit on either side → `UNKNOWN` (fail-closed).
5. **Compare.** The operator is applied to the two canonical magnitudes, giving
   `SATISFIED` or `VIOLATED`.

### Worked example

A fact `Mass = 16.2 g` (from a 6061-T6 part of 6000 mm³) and a constraint
`mass < 500g`:

- Bound: quantity `Mass`, operator `<`, value `500`, unit `g`.
- Fact unit `g` is already canonical → `16.2`.
- Bound unit `g` is canonical → `500`.
- `16.2 < 500` holds → **`SATISFIED`**.

The same fact expressed as `0.0162 kg` against `mass < 5g`:

- Fact normalises to `0.0162 × 1000 = 16.2` g.
- Bound stays `5` g.
- `16.2 < 5` is false → **`VIOLATED`**. (Before canonical-unit normalisation,
  comparing `0.0162` against `5` would have returned a false `SATISFIED`. This
  defect was found in release review and corrected.)

An incompatible unit — a mass fact carrying `N` — normalises to `None`, and the
constraint is **`UNKNOWN`**, never `SATISFIED`.

### Surface-area worked example

A loaded part is measured with surface area `2400 mm²` (fact source
`occt:area_mm2`) and a constraint is authored as `surface_area <= 2500 mm2`:

- Bound: quantity `SurfaceArea`, operator `<=`, value `2500`, unit `mm²`.
- Fact unit `mm²` is already canonical → `2400`.
- Bound unit `mm²` is canonical → `2500`.
- `2400 <= 2500` holds → **`SATISFIED`**.

Authoring the same limit in a different unit, `surface_area <= 0.0025 m2`,
normalises the bound to `0.0025 × 1e6 = 2500` mm² before the same comparison →
**`SATISFIED`**. Authoring `surface_area <= 0.002 m2` normalises to
`2000` mm² → `2400 <= 2000` is false → **`VIOLATED`**.

## Evaluation sets

Constraints are usually evaluated as a **set**. The set's overall result is the
strictest member:

```
VIOLATED  >  UNKNOWN  >  SATISFIED
```

So one violated constraint makes the whole set `VIOLATED`; otherwise a single
`UNKNOWN` keeps the set from being reported as satisfied. This aggregation is
deterministic.

## Determinism

Given the same constraints and the same facts, the evaluator returns the same
verdict every time. There is no randomness, no model in the loop, and no
ordering that changes the result. Evaluation can therefore be tested
deterministically and replayed for audits.

## Validation boundaries

- Evaluation **cannot** invent a fact. If the real fact feed produced no fact
  for a quantity, the constraint is `UNKNOWN`.
- Evaluation **cannot** compare across quantities or across incompatible units.
- Evaluation reports **evidence** (the fact value, the bound, and the source)
  so a human can verify the verdict rather than trusting it.

## Related

- [Engineering constraints](/help/concepts/engineering-constraints)
- [Engineering facts](/help/concepts/engineering-facts)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Engineering constraints manual](/help/manuals/engineering-constraints)

MEDIA PLACEHOLDER — SCREENSHOT:
A future constraint-evaluation panel showing one SATISFIED, one VIOLATED, and
one UNKNOWN constraint with their evidence rows (fact value, bound, source).

MEDIA: NOT REQUIRED for the unit table — text/reference content.
