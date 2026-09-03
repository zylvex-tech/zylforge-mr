# Measurement Manual

This manual documents how ZylForge measures geometry and turns those
measurements into the engineering facts used for typed constraint evaluation.

## What is measured

When a STEP model is loaded through the isolated parser and measured by the OCCT
kernel, the shape carries real measurement data:

- **Volume** — the enclosed volume in mm³.
- **Surface area** — total area of the bounding faces.
- **Centre** — the centroid of the solid.
- **Bounding box** — axis-aligned extents.
- **Topology counts** — faces and edges.

These are measurements of the actual boundary representation (B-Rep), not
estimates from the rendered triangles.

## From measurement to facts

The fact feed converts a subset of measurements into typed engineering facts:

| Measured value | Engineering fact | Source |
|---|---|---|
| Volume | `Volume` (mm³) | `occt:volume_mm3` |
| Bounding box X extent | `Length` (mm) | `occt:bbox.dx` |
| Bounding box Y extent | `Width` (mm) | `occt:bbox.dy` |
| Bounding box Z extent | `Height` (mm) | `occt:bbox.dz` |
| Circular footprint extent | `Diameter` (mm) | `occt:bbox.circular_extent` |

Material properties are not measured — they are looked up from the catalog — and
mass is derived (see [Derived mass](/help/concepts/derived-mass)).

## Surface area, distance, angle

The measurement subsystem also reports surface area, and it supports
distance/angle-style measurement contracts for geometry inspection. However,
these are **not yet typed constraint quantities**: the typed evaluator has no
`SurfaceArea`, `Distance`, or `Angle` quantity today. They can be inspected as
measurements, but a constraint on them is outside the current evaluator scope.

## Units

ZylForge is millimetre-canonical for geometry. Measurement facts carry explicit
units (`mm`, `mm³`) and the evaluator normalises to the canonical unit before
comparison. If an imported part appears 25.4× too large, the source file was
likely authored in inches.

## Provenance and validation status

Every measurement fact records where it came from. Geometry facts are tied to
the loaded shape and its source file; the kernel reports shell validation
(closed shell, watertight, manifold) so an open or non-manifold model is never
silently treated as valid.

## Troubleshooting

- **No shape, no facts** — a failed import or rejected model yields no usable
  shape and therefore no geometry facts; constraints on geometry quantities
  report `UNKNOWN`.
- **Wrong units** — re-check the source model's native units; ZylForge is
  millimetre-canonical.
- **No diameter fact** — the footprint is not circular; diameter is only derived
  for a genuinely circular (cylinder-like) footprint.

## Related

- [Geometry-derived facts](/help/concepts/geometry-derived-facts)
- [Engineering facts](/help/concepts/engineering-facts)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Geometry basics](/help/concepts/geometry-basics)
- [Troubleshooting: geometry](/help/troubleshooting/geometry)

MEDIA PLACEHOLDER — SCREENSHOT:
A future measurement readout in the engineering workbench listing volume,
bounding-box dimensions, and validation evidence for the loaded part.

MEDIA: NOT REQUIRED for the conversion table — text/reference content.
