# Format Conversion: STEP, IGES, STL, OBJ, glTF, DXF, SVG and 3MF

How to convert any model file ZylForge can read into any format it can
write — with a kernel-verified report that proves the conversion preserved
your geometry.

## Overview

ZylForge's converter is not a byte copier. When you convert a file, the
geometry is loaded by the real OCCT kernel in an isolated worker process,
**re-measured**, and then re-serialized into the target format. The report
you get back carries the re-measured facts — volume, face count,
watertightness — so you can prove the conversion is faithful rather than
trusting it.

This design has three consequences worth understanding before you use it:

1. **A bad source file cannot crash the app.** Parsing happens in a
   throwaway child process (`zylforge-step-parser`). A malformed,
   truncated, or hostile STEP file is contained there and surfaces as a
   typed error, never an application crash. This is the same isolation
   discipline the workbench import uses.
2. **Open shells are refused.** The converter uses the kernel's single
   measurement path, which refuses non-manifold or open-shell geometry
   exactly like a workbench import. A conversion that would produce a
   meaningless result fails with a typed error instead.
3. **An existing target file is never overwritten.** The write is atomic
   (temp file + rename) and refuses to clobber. If the target exists, the
   conversion is refused and your file is untouched — this is the same
   no-clobber discipline every ZylForge serializer follows.

## Where to find it

Open the Engineering Workbench and expand the **Format Conversion &
Drawing DXF** section in the side panel.

## Prerequisites

| Requirement | Details |
|-------------|---------|
| A source file on disk | `.step` / `.stp` (STEP, ISO 10303-21) or `.iges` / `.igs` (IGES) |
| A target path on disk | Must not already exist — the converter never overwrites |
| Kernel connected | Status bar shows "Kernel: connected" |

## Worked example: STEP to IGES

Suppose a client sent `C:/parts/bracket.step` and your supplier's system
only accepts IGES.

1. In **Source file path**, enter `C:/parts/bracket.step`. The panel
   detects the format and shows `step` next to the field.
2. In **Target format**, choose **IGES (.iges)**. The target path
   auto-suggests `C:/parts/bracket.iges`.
3. Click **Convert**.

The report appears beneath the button:

```
Wrote 48,211 bytes to C:/parts/bracket.iges — volume 37,142.553 mm³,
34 faces, watertight.
```

That volume line is the point. The kernel measured the bracket **after
loading it** and **before writing the IGES**, so the number describes the
geometry that actually landed in the output file. If a converter upstream
had corrupted the solid, the measurement — not your hopes — would tell you.

### Verifying the round trip

For a rigorous check, convert the IGES back to STEP and compare volumes:

- `bracket.step` → `bracket.iges` → `bracket-roundtrip.step`
- Both volume reports should agree to within OCCT's geometric tolerance.
- B-Rep formats (STEP, IGES) carry exact topology, so the round trip is
  faithful; mesh formats (STL, OBJ, glTF, 3MF) tessellate, so their
  volumes are approximations of the true solid.

## Worked example: STEP to STL for 3D printing

1. Source: `C:/parts/bracket.step`.
2. Target: **STL binary (.stl)**, suggested path `C:/parts/bracket.stl`.
3. Convert. The STL is tessellated from the measured mesh; the binary STL
   header carries the real triangle count (file length is exactly
   `84 + 50 × triangles` bytes).

Print slicers accept this STL directly. The watertight flag in the report
is the one that matters for printing: a solid the kernel calls watertight
is a closed shell, which is what slicers require.

## Supported conversions

| Source | Targets |
|--------|---------|
| STEP (`.step`, `.stp`) | STEP, IGES, STL, OBJ, glTF/GLB, DXF mesh, SVG projection, 3MF |
| IGES (`.iges`, `.igs`) | STEP, IGES, STL, OBJ, glTF/GLB, DXF mesh, SVG projection, 3MF |

Target notes:

- **STEP / IGES** are B-Rep targets: exact faces, edges and vertices
  survive the conversion.
- **STL / OBJ / glTF / 3MF** are mesh targets: the solid is tessellated.
  Exact curvature becomes triangle approximation.
- **DXF (mesh)** is a 3D mesh polyline export — for 2D drawings with
  layers and a title block, use **Drawing → DXF** in the same panel
  instead (see the Drawing DXF tutorial).
- **SVG** is a projection of the mesh — useful for documentation, not for
  geometry exchange.

## What about DWG?

ZylForge does **not** offer DWG conversion, and the panel says so rather
than hiding it. DWG is Autodesk's proprietary format; reading or writing
it legally requires a membership license from the Open Design Alliance
(ODA). That is a business decision, not a technical one — the day that
license is secured, DWG slots into the converter as one more writer.

**DXF is the open path.** Every 2D CAD system that reads DWG also reads
DXF; for drawings, use the drawing exporter, and for 3D exchange STEP
removes the need for DWG entirely.

## Error reference

Every failure is a typed error from the kernel — the panel shows it
verbatim:

| Error | Meaning | What to do |
|-------|---------|------------|
| `CONVERT_SOURCE_MISSING` | No file at the source path | Check the path and drive letter |
| `CONVERT_SOURCE_UNSUPPORTED` | Source format is not step/iges | Only STEP and IGES are readers today |
| `CONVERT_TARGET_UNSUPPORTED` | Target format is not one of the 8 writers | Pick a supported target |
| `CONVERT_SOURCE_FAILED` / `OP_EXECUTION_FAILED` | The kernel refused the geometry (open shell, parse failure) | Re-export from the origin system with solids, not surfaces |
| `a file already exists at that path; overwrite is disabled` | The target exists | Choose a new target name — ZylForge never clobbers |
| `CONVERT_EMPTY` | The conversion produced no data (defensive check) | Retry; if it persists, report the file |

## Why re-measure instead of copying?

A converter that copies bytes transfers whatever corruption the source
carries. A converter that re-measures turns every conversion into an
inspection: the volume, area, face count and watertightness of the
**output** geometry are computed by the same kernel code path that
validates workbench imports. In a fabrication workflow this is the
difference between "the file says it is fine" and "the geometry is
provably a closed solid of this volume". That distinction is the core of
ZylForge's Proof-of-Geometry philosophy — the kernel is the root of
trust, and conversion reports are one of its witnesses.

## Related pages

- [Drawing → DXF (2D)](/help/tutorials/drawing-dxf-export)
- [Importing CAD files](/help/tutorials/importing-cad)
- [Exporting](/help/tutorials/exporting)
