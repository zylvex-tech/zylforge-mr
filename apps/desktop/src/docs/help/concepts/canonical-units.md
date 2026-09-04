# Canonical Units and Unit Normalisation

ZylForge requires engineering quantities to carry **units**, and it compares
values only in a **canonical unit** per quantity. This page explains why, and
how unit normalisation keeps deterministic evaluation honest.

## Why engineering quantities require units

A bare number has no engineering meaning. "The mass is 16.2" could be 16.2
grams, 16.2 kilograms, or 16.2 tonnes. Every engineering fact and every
constraint bound therefore carries a unit, and every evaluable quantity has a
**canonical unit** that all comparisons happen in:

| Quantity | Canonical unit |
|---|---|
| Volume | mm³ |
| Surface area | mm² |
| Length / Width / Height / Diameter | mm |
| Mass | g |
| Density | kg/m³ |
| Yield strength | MPa |

## What normalisation does

Before the evaluator compares a fact with a bound, it converts **both** to the
quantity's canonical unit:

```text
canonical_value = value × conversion_factor(unit)
```

| Quantity | Compatible units (→ factor) |
|---|---|
| Volume | mm³ (×1), cm³ (×1e3), m³ (×1e9), L (×1e6), mL (×1e3) |
| Surface area | mm² (×1), cm² (×1e2), m² (×1e6) |
| Length / Width / Height / Diameter | mm (×1), cm (×10), m (×1e3), in (×25.4), ft (×304.8) |
| Mass | g (×1), kg (×1e3), mg (×1e-3), t (×1e6) |
| Density | kg/m³ (×1), g/cm³ (×1e3) |
| Yield strength | MPa (×1), GPa (×1e3) |

### Example

A mass fact of `0.0162 kg` against a bound `mass < 5g`:

```text
fact:  0.0162 kg × 1000 = 16.2 g
bound: 5 g
compare: 16.2 < 5  →  VIOLATED
```

Without normalisation this would have compared `0.0162 < 5` and wrongly
returned `SATISFIED`.

## Incompatible units and fail-closed UNKNOWN

If a unit is **not** a known unit of the quantity's canonical system, the
evaluator **cannot** convert it. The result is `UNKNOWN` — the constraint is not
reported satisfied or violated, because doing so would require assuming a unit.

Example: a `Mass` fact carrying `N` (a force unit) against `mass < 500g`. `N` is
not a mass unit, so normalisation fails and the constraint is `UNKNOWN`.

## Why silent unit assumptions are unsafe

Engineering decisions based on a wrong unit are dangerous. If the kernel
silently treated grams and kilograms as equal:

- A 16.2 g part would appear to satisfy `mass < 5g`.
- A material density in g/cm³ could be confused with kg/m³ (a 1000× error).
- Constraints would report confident verdicts that are simply wrong.

ZylForge therefore treats an un-normalisable unit as missing information:
`UNKNOWN`, never a false `SATISFIED`. This is the **fail-closed** principle.

## Deterministic evaluation

Normalisation is a pure, deterministic conversion: the same value + unit always
produces the same canonical value. Combined with typed facts and typed bounds,
this makes evaluation reproducible and auditable.

## Related

- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Engineering constraints](/help/concepts/engineering-constraints)
- [Derived mass](/help/concepts/derived-mass)
- [Engineering facts](/help/concepts/engineering-facts)

MEDIA PLACEHOLDER — DIAGRAM:
A diagram showing a fact and a bound in different units converging on the
canonical unit before comparison, and an incompatible unit branching to UNKNOWN.

MEDIA: NOT REQUIRED for the conversion table — text/reference content.
