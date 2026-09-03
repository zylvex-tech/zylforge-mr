# Derived Mass

Derived mass is the engineering fact ZylForge computes from two source values —
**geometry volume** and **material density** — rather than measuring directly.
It is a *derived* fact, distinct from the measured geometry facts and the
catalog material facts.

## The relationship

```text
Mass = Density × Volume
```

Concretely, for a shape with an associated material:

- `Volume` is measured from the OCCT shape (in mm³).
- `Density` is looked up from the material catalog (in kg/m³).
- `Mass` = density × volume, expressed in the canonical mass unit **grams**.

The conversion is exact: 1 kg/m³ × 1 mm³ = 1e-9 kg = 1e-6 g, so

```text
mass_g = density_kg_m3 × volume_mm3 × 1e-6
```

### Example

6061-T6 aluminum (density 2700 kg/m³) with a measured volume of 6000 mm³:

```text
2700 × 6000 × 1e-6 = 16.2 g
```

The fact is recorded as `Mass = 16.2 g` with source
`derived:material.6061-T6 aluminum`.

## Why unit correctness matters

The mass fact must be produced and compared in a **canonical unit**. ZylForge's
canonical mass unit is the **gram**, which matches the natural constraint
grammar (`mass < 500g`). The evaluator normalises any fact or bound (kg, mg, t,
g) to grams before comparing.

> **Historical note.** An earlier release computed the derived mass fact in
> kilograms while the constraint grammar used grams. Because the evaluator then
> compared raw magnitudes, a tight bound such as `mass < 5g` against a 16.2 g
> part (fact `0.0162` kg) wrongly reported `SATISFIED`. That defect was found in
> the release review and corrected: the fact is now emitted in canonical grams,
> and the evaluator performs canonical-unit normalisation with fail-closed
> `UNKNOWN` for incompatible units. The documentation and tests reflect the
> corrected behaviour.

## Source facts vs derived facts

| Kind | Examples | Where the value comes from |
|---|---|---|
| Source fact | `Volume`, `Length`, `Density`, `YieldStrength` | Direct measurement or catalog lookup |
| Derived fact | `Mass` | Computed from source facts (here: density × volume) |

The source string distinguishes them: geometry facts carry `occt:*`, material
facts carry `material:*`, and derived mass carries `derived:material.*`.

## UNKNOWN / error behaviour

`Mass` is only produced when **both** source values exist:

- No shape (no volume) → no mass fact.
- No resolvable material (no density) → no mass fact.
- A constraint on `Mass` with no mass fact → `UNKNOWN`.

The kernel never substitutes a default density to force a mass.

## Engineering significance

Mass is often a design limit (weight targets, shipping, handling). Because the
derived mass is reproducible and traceable — volume from the actual shape,
density from the catalog — a `mass` constraint verdict can be audited end to
end.

## Related

- [Engineering facts](/help/concepts/engineering-facts)
- [Material facts](/help/concepts/material-facts)
- [Geometry-derived facts](/help/concepts/geometry-derived-facts)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Typed constraint evaluation](/help/concepts/constraint-evaluation)

MEDIA PLACEHOLDER — DIAGRAM:
A diagram showing Volume (measured) × Density (catalog) → Mass (derived, grams)
→ constraint comparison `mass < bound`.

MEDIA: NOT REQUIRED for the worked example — text content.
