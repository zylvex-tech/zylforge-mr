# Validation Basics

Validation is the deterministic kernel process of checking a shape against
topological and integrity rules, and reporting the **evidence** — never a bare
pass/fail without explanation.

## What the kernel checks

| Check | Meaning |
|---|---|
| Closed shell | Every boundary edge has two incident faces |
| Watertight | No open edges or gaps |
| Non-manifold | No edge with three or more incident faces |

The checks run on the topological B-Rep structure, not on rendered triangles.

## Result states

Validation reports each check with its actual evidence. The application shows
the verdict honestly:

- **PASS** — the check succeeded and the evidence supports it.
- **WARNING / FAIL** — the evidence shows a problem (open shell, boundary edges,
  non-manifold edges).
- **UNAVAILABLE** — the check could not run (for example no shape is loaded).

ZylForge never labels an open or non-manifold model as valid, and never reports a
check as passed when it did not run.

## Relating validation to facts

Validation evidence and engineering facts are different but related:

- **Facts** answer "how big / how heavy" (volume, dimensions, mass).
- **Validation** answers "is the shape well-formed".

Both come from the kernel and both are typed and traceable. A rejected or open
model may still measure, but its validity state tells you whether to trust it as
an engineering solid.

## Troubleshooting

- **"Open shell" / boundary edges** — the shape has an edge with one incident
  face; the source model is not watertight.
- **Non-manifold edges** — an edge has three or more incident faces
  (self-intersecting or duplicated geometry).
- **A cylinder shows a seam** — the lateral seam edge is internal to the closed
  shell and is valid, not an opening.

## See also

- [Geometry basics](/help/concepts/geometry-basics)
- [Watertightness](/help/concepts/watertightness)
- [Troubleshooting: geometry](/help/troubleshooting/geometry)
- [Geometry-derived facts](/help/concepts/geometry-derived-facts)

MEDIA PLACEHOLDER — SCREENSHOT:
A future validation panel showing PASS / WARNING / FAIL evidence for a loaded
model with the reason for each result.

MEDIA: NOT REQUIRED for the check table — text/reference content.
