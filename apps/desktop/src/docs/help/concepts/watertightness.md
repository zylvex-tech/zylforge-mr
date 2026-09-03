# Watertightness

A **watertight** solid is one whose boundary is completely closed — there are no
gaps or open edges through which the interior would be exposed. Watertightness
is one of the core shell-validation checks ZylForge runs on every shape.

## What watertight means

A solid is watertight when:

- every boundary edge is shared by exactly two faces (incidence-2), and
- there are no open edges or gaps in the shell.

A non-watertight ("open") model has boundary edges with only one incident face.

## Why it matters

- A watertight solid encloses a definite volume — the volume measurement is
  meaningful.
- Open shells can come from STEP data with missing faces, holes, or surfaces
  that do not meet.
- ZylForge reports the actual evidence; an open model is never presented as a
  valid solid.

## Seams are not openings

A cylinder has a lateral **seam** — the single edge where its surface meets
itself. The seam has one face but is internal to the closed shell. The kernel
distinguishes a seam from a genuine boundary edge, so cylinders validate as
watertight while a genuinely open box is reported as open.

## Relating to facts

Watertightness does not directly produce an engineering fact used by typed
constraints. It is part of the validation evidence that tells you whether the
measured geometry (volume, dimensions) is trustworthy as a solid.

## See also

- [Validation basics](/help/concepts/validation-basics)
- [Geometry basics](/help/concepts/geometry-basics)
- [Topology](/help/concepts/topology)
- [Troubleshooting: geometry](/help/troubleshooting/geometry)

MEDIA PLACEHOLDER — SCREENSHOT:
A viewport showing a watertight part with the validation panel reporting a
closed shell, next to an open model reported with boundary edges.

MEDIA: NOT REQUIRED for the seam explanation — text/reference content.
