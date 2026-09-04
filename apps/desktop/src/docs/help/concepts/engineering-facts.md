# Engineering Facts

Engineering facts are the **measured and derived values** the kernel uses to
evaluate constraints. A fact is a typed value: a **quantity**, a **numeric
value**, a **unit**, and a **source**. Facts come from the real engineering
feed — geometry measurement and the material catalog — never from an LLM's guess.

## The fact pipeline

```text
Real geometry (OCCT shape)
        ↓  measured
Geometry values (volume, surface area, bounding box, footprint)
        ↓  + material catalog
Engineering facts (typed: quantity + value + unit + source)
        ↓  canonical-unit normalisation
Typed constraint evaluator
        ↓
SATISFIED / VIOLATED / UNKNOWN
        ↓
Engineering gate / plan decision
```

## What a fact looks like

Each fact carries:

- **quantity** — `Volume`, `SurfaceArea`, `Length`, `Width`, `Height`,
  `Diameter`, `Mass`, `Density`, or `YieldStrength`.
- **value** — the numeric magnitude in the fact's unit.
- **unit** — the unit the value is expressed in.
- **source** — where the value came from, e.g. `occt:volume_mm3`,
  `material:6061-T6 aluminum`, or `derived:material.6061-T6 aluminum`.

## Fact sources implemented today

| Source | Kind | Example |
|---|---|---|
| OCCT geometry measurement | measured | `Volume` from `shape.volume_mm3`; `SurfaceArea` from `shape.area_mm2` |
| OCCT bounding box | measured | `Length` / `Width` / `Height` from the axis-aligned bounding box |
| OCCT footprint geometry | measured | `Diameter` only when the footprint is circular (a cylinder base) |
| Material catalog | looked up | `Density` and `YieldStrength` for a known material |
| Derived (geometry × material) | derived | `Mass` = density × volume |

## Facts and constraints

A constraint is evaluated against the fact whose **quantity matches**. If no
fact exists for the required quantity the constraint is `UNKNOWN` — the kernel
does not invent a number.

## Provenance and trust

Because every fact records its source, you can always ask *"where did this
number come from?"* A volume fact is traced to the actual shape measurement, a
yield-strength fact to the embedded material catalog, and a mass fact to the
derivation `density × volume`. Nothing is labelled as a measurement that was not
measured, and nothing is labelled as model reasoning that was not model
reasoning.

## Current limits

- `Load`, `Feature`, and `Cost` have **no fact source** in the current evaluator
  (no measured or catalog value is produced for them), so constraints on those
  quantities resolve to `UNKNOWN`.
- `Diameter` is only derived when the shape's footprint is genuinely circular;
  a rectangular footprint gets no diameter fact.

## Related

- [Engineering constraints](/help/concepts/engineering-constraints)
- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Geometry-derived facts](/help/concepts/geometry-derived-facts)
- [Material facts](/help/concepts/material-facts)
- [Derived mass](/help/concepts/derived-mass)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)

MEDIA PLACEHOLDER — DIAGRAM:
The fact pipeline: STEP geometry → OCCT measurement → engineering facts
(geometry + material) → canonical-unit normalisation → typed constraint
evaluator → SATISFIED / VIOLATED / UNKNOWN → gate/plan decision.

MEDIA: NOT REQUIRED for the fact-source table — text/reference content.
