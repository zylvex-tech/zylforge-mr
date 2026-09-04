# Geometry-Derived Facts

Geometry-derived facts are engineering facts obtained by **measuring the real
OCCT shape** — they are not estimates and not AI guesses. When a STEP model is
loaded, the kernel measures it and the fact feed turns those measurements into
typed facts that constraints can be evaluated against.

## Facts derived from the shape

For a loaded, measured shape the following facts are produced from actual
geometry:

| Fact | Source | Meaning |
|---|---|---|
| `Volume` | `occt:volume_mm3` | The enclosed volume of the solid in mm³ |
| `SurfaceArea` | `occt:area_mm2` | The total surface area of the solid in mm² |
| `Length` | `occt:bbox.dx` | Axis-aligned bounding-box extent in X (mm) |
| `Width` | `occt:bbox.dy` | Axis-aligned bounding-box extent in Y (mm) |
| `Height` | `occt:bbox.dz` | Axis-aligned bounding-box extent in Z (mm) |
| `Diameter` | `occt:bbox.circular_extent` | Diameter (mm), **only** when the footprint is circular |

## Diameter: only for genuinely circular footprints

`Diameter` is deliberately **not** inferred for an arbitrary shape. The kernel
checks the bounding-box footprint: when the X and Y extents are within a small
tolerance of each other (a cylinder standing on its circular base), a diameter
fact is produced. A rectangular box gets **no** diameter fact — so a `diameter`
constraint on a box correctly evaluates to `UNKNOWN` rather than receiving a
fabricated diameter.

## Provenance

Every geometry fact records its source so you can trace the number to the actual
measurement:

- Volume comes from the shape's measured volume.
- Surface area comes from the shape's measured surface area.
- Length / Width / Height come from the axis-aligned bounding box.
- Diameter comes from the circular-extent measurement of the footprint.

This means the documented values are reproducible: load the same STEP file and
the same shape measurement yields the same facts.

## UNKNOWN behaviour

A constraint on a geometry quantity evaluates to `UNKNOWN` when:

- No shape is loaded / no fact was produced for that quantity.
- The footprint is not circular and a `Diameter` was requested.
- The shape measurement itself is unavailable.

The interface does not present these as successes. If the fact is absent the
constraint honestly reports that it could not be established.

## Limitations

- Geometry facts describe the **measured geometry**, not the engineering intent.
  They change when the shape changes.
- Distance and angle measurements exist in the measurement subsystem for
  geometry inspection, but they are entity-scoped and are **not yet typed
  constraint quantities**.
- Facts are only as good as the loaded model: a malformed or rejected STEP file
  produces no usable shape, and therefore no geometry facts.

## Related

- [Engineering facts](/help/concepts/engineering-facts)
- [Material facts](/help/concepts/material-facts)
- [Derived mass](/help/concepts/derived-mass)
- [Canonical units and unit normalisation](/help/concepts/canonical-units)
- [Geometry basics](/help/concepts/geometry-basics)

MEDIA PLACEHOLDER — SCREENSHOT:
A future engineering workbench with a part selected and a measurement readout
showing volume, surface area, and bounding-box dimensions feeding the
constraint evaluation.

MEDIA: NOT REQUIRED for the fact table — text/reference content.
