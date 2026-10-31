# Drawing → DXF: Exporting 2D Drawings Every CAD System Reads

How to turn ZylForge's kernel-measured multi-view technical drawing into a
DXF R12 file with per-view layers and a title block — and why DWG is
honestly absent.

## Overview

ZylForge's Engineering Package generates a multi-view technical drawing
(FRONT, TOP, RIGHT and ISO views plus section indicators) directly from
the kernel-measured geometry of the loaded solid — the edges come from the
OCCT kernel, never from the 3D renderer. The drawing → DXF exporter
serializes that same drawing to **DXF R12 ASCII**, the AutoCAD Release 12
interchange format.

R12 is the right target for interchange: it is the most widely supported
DXF dialect on earth. Every serious 2D CAD package — AutoCAD, DraftSight,
LibreCAD, QCAD, BricsCAD, NanoCAD — reads it. It is plain text, fully
documented, and free of the licensing walls around DWG.

## Where to find it

Engineering Workbench → **Format Conversion & Drawing DXF** → **Drawing →
DXF (2D)**. A solid must be loaded (the same requirement as generating a
drawing in the Engineering Package panel).

## Worked example: exporting a bracket drawing

With a bracket loaded (say a 120 × 80 × 15 mm plate):

1. Enter the output path, e.g. `C:/drawings/bracket.dxf`.
2. Enter the part name for the title block, e.g. `Bracket PL-120`.
3. Click **Export DXF drawing**.

The status line confirms:

```
Wrote 18,455 bytes of DXF (R12, 4 views) to C:/drawings/bracket.dxf
```

The byte count is honest: it is the length of the file actually written.
The view count tells you the drawing had all four standard views.

### What is inside the file

Open the DXF in any text editor and you will find a clean R12 structure:

- A **HEADER** section (the minimal R12 header).
- An **ENTITIES** section where every entity carries a layer name:

| Layer | Contents |
|-------|----------|
| `FRONT` | The front view's edge lines |
| `TOP` | The top view's edge lines |
| `RIGHT` | The right view's edge lines |
| `ISO` | The isometric view's edge lines |
| `SECTIONS` | Section cut indicators |
| (layer 0) | The title text (part name, "ZYLFORGE") |

Layer-per-view means a draughtsman can switch views on and off
independently, dimension against the exact projected edges, or delete the
ISO view for a pure 2D release — without ever touching the other views.

- Coordinates are written with **four decimal places**, enough for
  micrometre fidelity on mm-scale drawings, and the exporter round-trips
  them exactly (the kernel test parses the file back and compares every
  coordinate).

### Verifying the export

1. Open the DXF in your 2D CAD of choice.
2. Check the layer list — you should see the five layers above.
3. Measure the front view's overall width: on the 120 × 80 × 15 plate it
   must read exactly `120.0` mm in drawing units. The projection is a
   true orthographic projection of kernel-measured edges, so the numbers
   in the drawing are the numbers of the solid.

## The DWG question

The panel states it plainly: **DWG is not offered**. DWG is a proprietary,
closed format; legal read/write support requires an Open Design Alliance
membership license. Rather than shipping a fake or a stub, ZylForge ships
the open path and documents the absence.

Practically, this costs you nothing:

- Any workflow that receives DWG can receive DXF (every DWG reader
  imports DXF).
- For 3D exchange, STEP (which ZylForge fully supports, both directions)
  has replaced DWG in every modern workflow.

## How the drawing is generated (and why it can be trusted)

The chain of custody for every line in the DXF:

1. **Load** — the solid is parsed by the isolated OCCT worker and
   measured (volume, area, faces, edges). An open shell is refused here.
2. **Project** — `generate_drawing` projects the kernel's edge polylines
   into the four standard views. Nothing is sampled from the screen.
3. **Serialize** — `drawing_to_dxf` writes the R12 group-code stream,
   layer by layer, with the title text on the last entities.

This is the same chain the Engineering Package panel uses when it
displays the drawing — the DXF exporter and the on-screen drawing are two
renderings of one kernel-measured artifact, so they cannot disagree.

## Error reference

| Error | Meaning | What to do |
|-------|---------|------------|
| `no STEP shape is loaded to draw` | No solid is loaded | Load a model in the workbench first |
| `loaded shape has no edges to draw` | The loaded shape has no edge polylines | Re-load the model; check the topology line in the metrics |
| `DXF_EMPTY_DRAWING` (kernel) | A drawing with no views was somehow produced | This is a guarded internal invariant — report it if ever seen |
| `a file already exists at that path; overwrite is disabled` | Target exists | Pick a new filename — no clobbering, ever |

## Related pages

- [Format conversion (3D)](/help/tutorials/format-conversion)
- [Engineering package](/help/user-guide/cad)
- [Inspecting geometry](/help/tutorials/inspecting-geometry)
