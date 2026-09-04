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
| Surface area | `SurfaceArea` (mm²) | `occt:area_mm2` |
| Bounding box X extent | `Length` (mm) | `occt:bbox.dx` |
| Bounding box Y extent | `Width` (mm) | `occt:bbox.dy` |
| Bounding box Z extent | `Height` (mm) | `occt:bbox.dz` |
| Circular footprint extent | `Diameter` (mm) | `occt:bbox.circular_extent` |

Material properties are not measured — they are looked up from the catalog — and
mass is derived (see [Derived mass](/help/concepts/derived-mass)).

## Durable engineering records in a project (Phase 7)

When you save a project, the workbench persists the real, kernel-measured
values (volume, surface area, bounding dimensions, and per-edge lengths) plus
the watertightness validation record into the project document. The native save
layer stamps each record with the authoritative **SHA-256 fingerprint of the
source STEP file** — the renderer never supplies that fingerprint.

On reopening a project, the records are restored and honestly labelled:

- **VALID** — the record matches the current source revision and its referenced
  entities are present.
- **STALE** — the source STEP changed since the record was written; re-measure
  before relying on it.
- **UNRESOLVED** — a referenced entity id is no longer present in the reloaded
  topology.
- **INVALID** — only ever written when the kernel recorded an actual validation
  failure (never derived from staleness).

STALE, UNRESOLVED, and INVALID keep separate meanings: staleness is a source
question, resolution is an entity question, and invalidity is a kernel-recorded
failure.

## Surface area as a typed quantity

The measured surface area of a loaded solid becomes the typed engineering fact
`SurfaceArea` (canonical unit mm², source `occt:area_mm2`), so it can be bounded
by a constraint and evaluated deterministically like any other measured
quantity:

```text
surface_area <= 1000 mm2
```

The evaluator accepts mm², cm², and m² and normalises every bound and fact to
mm² before comparing (see [Canonical units](/help/concepts/canonical-units)).
`Distance` and `Angle` measurements exist for geometry inspection, but they are
entity-scoped and are **not yet typed constraint quantities**.

## Units

ZylForge is millimetre-canonical for geometry. Measurement facts carry explicit
units (`mm`, `mm²`, `mm³`) and the evaluator normalises to the canonical unit
before comparison. If an imported part appears 25.4× too large, the source file
was likely authored in inches.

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
surface area, bounding-box dimensions, and validation evidence for the loaded
part.

MEDIA: NOT REQUIRED for the conversion table — text/reference content.
