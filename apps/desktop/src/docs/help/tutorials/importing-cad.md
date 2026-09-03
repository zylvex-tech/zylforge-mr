# Importing CAD

ZylForge imports **STEP** files through an isolated parser so a malformed or
crashed model never takes down the application.

## Supported format

- **STEP** (`.step`, `.stp`) — the primary interchange format.

## How import works

1. Choose a STEP file from the workbench.
2. The **isolated parser** reads it in a child process and returns a plain-data
   shape: volume, area, center, bounding box, faces, edges, and a render mesh.
3. The kernel runs topology checks — closed shell, boundary edges, non-manifold
   edges — and reports the evidence honestly.
4. The confirmed shape is published to the viewport with its provenance
   (`source_file` recorded).

## What to expect

- Valid, watertight solids show **Closed shell** and pass validation.
- Open or non-manifold models are reported with their actual evidence; the
  interface does not label them valid.

## Limits

- The parser enforces a size limit on incoming files and runs with bounded
  output to contain runaway geometry.

## Next steps

- Inspect faces and edges after import.
- Use [validation basics](/help/concepts/validation-basics) to interpret
  topology evidence.
