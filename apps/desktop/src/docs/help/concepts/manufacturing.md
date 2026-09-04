# Manufacturing Constraints

Manufacturing constraints are typed engineering constraints that express limits
a part must satisfy to be manufacturable by the intended process. ZylForge
treats them with the same deterministic, typed machinery as any other
engineering constraint.

## What a manufacturing constraint looks like

A manufacturing constraint is a typed expression over a measurable quantity,
typically a process limit such as a mass or dimensional ceiling:

```text
mass < 500g
volume <= 100000 mm3
```

These are evaluated by the same typed evaluator: a real fact (measured geometry
or derived mass) is compared, in canonical units, against the typed bound, and
the verdict is `SATISFIED`, `VIOLATED`, or `UNKNOWN`.

## Example

A part of 6061-T6 aluminum with a measured volume of 6000 mm³ has a derived mass
of ≈ 16.2 g:

| Constraint | Verdict | Reason |
|---|---|---|
| `mass < 500g` | `SATISFIED` | 16.2 g < 500 g |
| `mass < 5g` | `VIOLATED` | 16.2 g is not < 5 g |
| `mass < 5g` with no material (no mass fact) | `UNKNOWN` | no fact to compare |

## What the kernel will not do

- It will not guess a mass when no material/volume fact exists.
- It will not compare grams against kilograms without normalising to the
  canonical gram.
- It will not report a constraint as satisfied just because the intent "sounds
  feasible".

## Current scope and limits

The typed manufacturing path today covers the measurable quantities the real
fact feed can supply (volume, surface area, dimensions, mass, density, yield). Process-level
limits that depend on a machine or a tool (spindle limits, fixture envelopes,
finish capabilities) are not yet expressed as typed facts, so constraints of
that kind have no fact source and evaluate to `UNKNOWN`.

## See also

- [Engineering constraints](/help/concepts/engineering-constraints)
- [Typed constraint evaluation](/help/concepts/constraint-evaluation)
- [Derived mass](/help/concepts/derived-mass)
- [Engineering facts](/help/concepts/engineering-facts)

MEDIA PLACEHOLDER — SCREENSHOT:
A future engineering command center showing a part proposal with a
`mass < 500g` manufacturing constraint and its SATISFIED verdict with evidence.

MEDIA: NOT REQUIRED for the example table — text/reference content.
