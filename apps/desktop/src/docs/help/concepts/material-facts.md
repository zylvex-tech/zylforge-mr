# Material Facts

Material facts are engineering facts looked up from the **embedded material
catalog**, not invented by the AI. When a material is identified for a part, the
kernel supplies the catalog's properties as typed facts that constraints can be
evaluated against.

## What the catalog provides

For a material in the catalog, the fact feed returns:

| Fact | Unit | Meaning |
|---|---|---|
| `Density` | kg/m³ | Mass per unit volume |
| `YieldStrength` | MPa | Tensile yield strength |

## How a material is looked up

A material is referenced by name. The kernel resolves the name against its
embedded catalog (for example `6061-T6 aluminum`) and returns the catalog's
density and yield strength as facts, each with source `material:<name>`.

If the name does **not** resolve to a known material, no material facts are
produced. The caller then has no density/yield fact, and any constraint on those
quantities evaluates to `UNKNOWN` — it is never satisfied by a guessed value.

## How material facts participate in evaluation

Material facts join geometry facts in the same typed fact set. For example, a
proposal constrained by `yield >= 200 MPa` is evaluated against the
`YieldStrength` fact from the material catalog:

- 6061-T6 aluminum (276 MPa) → `SATISFIED` for `yield >= 200 MPa`.
- A softer catalog material below the bound → `VIOLATED`.
- An **unknown** material (no fact) → `UNKNOWN`.

Material density is also the basis of the derived **mass** fact (see
[Derived mass](/help/concepts/derived-mass)).

## What happens when material information is unavailable

- The material name does not resolve → no density/yield fact → `UNKNOWN` for
  material constraints.
- The shape has no associated material → no material or derived-mass facts.

This is intentional: the kernel never substitutes a default or guessed material.

## Provenance and trust

Material facts are only as authoritative as the catalog that produced them. The
source string (`material:<name>`) tells you exactly which catalog entry the
value came from, and the catalog itself is embedded in the kernel. The kernel
does not claim a material property was *measured* when it was actually *looked
up*.

## Current limits

- The catalog is a fixed embedded set of common engineering materials. A
  material outside the catalog is treated as unknown until a future phase adds
  broader material data.
- Catalog values are reference values; the kernel does not fabricate test
  certificates or lot-specific data.

## Related

- [Engineering facts](/help/concepts/engineering-facts)
- [Geometry-derived facts](/help/concepts/geometry-derived-facts)
- [Derived mass](/help/concepts/derived-mass)
- [Engineering constraints](/help/concepts/engineering-constraints)

MEDIA PLACEHOLDER — SCREENSHOT:
A future material selector showing the catalog entry (density, yield strength)
and the facts it contributes to constraint evaluation.

MEDIA: NOT REQUIRED for the table — text/reference content.
