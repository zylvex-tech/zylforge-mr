# Troubleshooting: Geometry

A comprehensive guide to diagnosing and resolving common geometry problems in
ZylForge — from open shells and non-manifold edges to unit mismatches and
import failures.

## Overview

Geometry problems are the most common issues in ZylForge. They fall into
these categories:

- **Shell validation**: Open shells, non-manifold edges, orientation issues
- **Import failures**: Parser errors, size limits, format issues
- **Unit mismatches**: Wrong scale due to unit declaration problems
- **Operation failures**: Boolean, fillet, chamfer failures due to geometry issues
- **Display issues**: Nothing renders, wrong appearance, artifacts

This guide covers each category with symptoms, causes, and resolutions.

## Shell Validation Issues

### "Closed shell" but the shape looks odd

**Symptom**: The shell check passed — every boundary edge has two incident
faces — but the shape looks wrong in the viewport.

**Possible causes**:

1. **Seam edges**: A cylinder has a lateral seam edge that is valid. The
   validation panel should say "seam" not "boundary edge."

2. **Self-intersecting faces**: Faces that pass through each other. The shell
   is technically closed, but the geometry is invalid.

3. **Tiny faces**: Extremely small faces that are hard to see in the viewport.
   Check the model tree for faces with very small areas.

**Resolution**:

- Inspect faces and edges in the model tree
- Check the validation panel for all checks, not just "closed shell"
- If self-intersecting, fix in the source CAD system

### "Open shell" or boundary edges reported

**Symptom**: The validation panel reports "Open shell" or shows boundary edges.

**Possible causes**:

1. **Missing face**: A face is missing from the shell, leaving a gap
2. **Misaligned edges**: Faces don't share edges properly — tiny gap
3. **Import error**: The STEP file had geometry that didn't translate correctly
4. **Source CAD issue**: The original model had gaps

**Resolution**:

1. Look for edges with incidence 1 (boundary edges) in the model tree
2. These indicate where the gap is
3. Check if a face is missing at that location
4. Fix in the source CAD system and re-import
5. If the gap is tiny, try increasing the topology tolerance

**Example**:

```text
Box with missing top face:

    ┌─────────────────┐
    │                 │    Top face is missing.
    │    Solid        │    Top edges are boundary edges (incidence 1).
    │    interior     │    Shell is open.
    │                 │
    └────────────────

Validation panel:
  Closed shell:     ❌ FAIL
  Boundary edges:   4  (the top four edges)
  Watertight:       No
```

### Non-manifold edges

**Symptom**: The validation panel reports non-manifold edges.

**Possible causes**:

1. **Overlapping bodies**: Two bodies share an edge without being boolean-unioned
2. **Duplicated geometry**: The same face or edge exists multiple times
3. **Source CAD issue**: The original model had non-manifold topology

**Resolution**:

1. Check for overlapping bodies in the model tree
2. Boolean-union overlapping bodies
3. If duplicated, remove the duplicate in the source CAD system
4. Re-export and re-import

**Example**:

```text
Non-manifold edge:

    ┌──────────┐
    │  Body 1  │
    └────┬─────┘
         │ Edge shared by 3 faces
    ┌────┴─────┐
    │  Body 2  │
    └──────────┘

Solution: Boolean union Body 1 and Body 2
```

### Orientation issues

**Symptom**: Face normals point inward instead of outward.

**Possible causes**:

1. **Source CAD issue**: The original model had inconsistent normals
2. **Import error**: The STEP translator reversed some normals

**Resolution**:

- Check face normals in the model tree (select a face, look at the normal vector)
- If normals are inconsistent, fix in the source CAD system
- Re-export and re-import

## Import Failures

### "File not found or inaccessible"

**Symptom**: Import fails with "File not found or inaccessible."

**Possible causes**:

1. The file path is invalid
2. The file is locked by another application
3. The file was moved or deleted

**Resolution**:

- Verify the file exists at the specified path
- Check that no other application has the file locked
- Try copying the file to a different location

### "File exceeds size limit"

**Symptom**: Import fails with "File exceeds size limit."

**Possible causes**:

The file is larger than the configured maximum (default 500 MB).

**Resolution**:

- Check the file size
- Increase the limit in Settings → Import → Max file size
- Consider simplifying the geometry in the source CAD system

### "Parser timeout"

**Symptom**: Import fails with "Parser timeout."

**Possible causes**:

The parser took longer than the configured maximum (default 120 seconds).

**Resolution**:

- The file may have an extremely high entity count
- Increase the timeout in Settings → Import → Max parse time
- Consider simplifying the geometry in the source CAD system

### "Invalid STEP format"

**Symptom**: Import fails with "Invalid STEP format."

**Possible causes**:

1. The file is not actually a STEP file
2. The file is corrupted
3. The file uses an unsupported STEP protocol

**Resolution**:

- Verify the file is actually a STEP file (open in text editor — should start
  with `ISO-10303-21;`)
- Try re-exporting from the source CAD system
- Check that the file extension is `.step` or `.stp`

### Nothing renders after import

**Symptom**: Import succeeds but nothing appears in the viewport.

**Possible causes**:

1. **Empty file**: The STEP file has no geometry
2. **Wrong units**: The geometry is so small it's invisible
3. **Display issue**: The viewport camera is not pointed at the geometry
4. **Parser rejection**: The model was rejected but the error wasn't shown

**Resolution**:

1. Check the status panel for import errors
2. Try "Fit View" (`F`) to fit the viewport to the geometry
3. Check the Measurement Panel — does it show any faces/edges?
4. Check the model tree — does it list any bodies?

## Unit Mismatches

### Part appears 25.4× too large

**Symptom**: Every dimension is 25.4× larger than expected.

**Cause**: The STEP file was authored in inches but ZylForge interpreted it
as millimetres. 25.4 is exactly the inch-to-mm conversion factor.

**Resolution**:

1. Check the STEP file header for unit declarations
2. If units are not declared, ZylForge assumes millimetres
3. In the source CAD system, ensure units are declared in the STEP export
4. Or manually scale the geometry: `Scale = 1/25.4`

**Example**:

```text
Expected bounding box: 100 × 50 × 20 mm
Actual bounding box:   2540 × 1270 × 508 mm
Ratio: 25.4× (exactly the inch-to-mm conversion)

Fix: Re-export from source with units declared, or scale by 1/25.4
```

### Part appears 1000× too large

**Symptom**: Every dimension is 1000× larger than expected.

**Cause**: The STEP file was authored in metres but ZylForge interpreted it
as millimetres.

**Resolution**:

1. Check the STEP file header for unit declarations
2. Re-export from source with millimetre units
3. Or scale by 0.001

### Part appears too small

**Symptom**: The geometry is extremely small or invisible.

**Possible causes**:

1. The STEP file was authored in millimetres but ZylForge interpreted it as
   metres
2. The geometry is actually very small

**Resolution**:

1. Check the bounding box in the Measurement Panel
2. If dimensions are 0.001× expected, the units are wrong
3. Re-export from source with correct unit declarations

## Operation Failures

### Boolean fails: "Open shell"

**Symptom**: Boolean operation fails with "Open shell" error.

**Cause**: One or both operands are not watertight.

**Resolution**:

1. Check both bodies for watertightness
2. Fix the open shell in the source CAD system
3. Re-import and try again

### Boolean fails: "No intersection"

**Symptom**: Boolean subtract/intersect fails with "No intersection."

**Cause**: The tool body doesn't intersect the base body.

**Resolution**:

1. Check that the tool body actually overlaps the base body
2. Check the positions — the tool may be in the wrong location
3. Translate the tool body to the correct position

### Fillet fails: "Radius too large"

**Symptom**: Fillet fails with "Radius too large."

**Cause**: The fillet radius is larger than the geometry can accommodate.

**Resolution**:

1. Reduce the fillet radius
2. Check the geometry — very small features can't have large fillets
3. Try filleting individual edges instead of all edges

### Chamfer fails: "Distance too large"

**Symptom**: Chamfer fails with "Distance too large."

**Cause**: The chamfer distance is larger than the geometry can accommodate.

**Resolution**:

1. Reduce the chamfer distance
2. Check the geometry — very small features can't have large chamfers
3. Try chamfering individual edges instead of all edges

## Display Issues

### Viewport is black

**Symptom**: The viewport shows nothing (black background).

**Possible causes**:

1. WebGL is not available
2. The camera is pointing away from the geometry
3. The geometry is too small or too large

**Resolution**:

1. Check that your GPU drivers are up to date
2. Try "Fit View" (`F`) to reset the camera
3. Check the console for WebGL errors

### Geometry appears transparent

**Symptom**: The geometry appears transparent or ghosted.

**Possible causes**:

1. The render mode is set to wireframe
2. The geometry has very thin features

**Resolution**:

1. Press `W` to toggle wireframe mode
2. Check the render settings in View menu

### Artifacts in the viewport

**Symptom**: The viewport shows visual artifacts (z-fighting, flickering).

**Possible causes**:

1. **Z-fighting**: Two faces are at the same depth
2. **Tessellation**: The render mesh has issues
3. **GPU issue**: The GPU is struggling with the geometry

**Resolution**:

1. Check for overlapping faces in the model tree
2. Try increasing the tessellation tolerance
3. Update GPU drivers

## Diagnostic Commands

### Check Shell Validation

```typescript
invokeCommand("get_topology_summary", {})
// Returns: TopologySummary with face_count, edge_count, is_closed, etc.
```

### Check Volume

```typescript
invokeCommand("measure_shape", {})
// Returns: ShapeResult with volume_mm3, area_mm2, etc.
```

### Check Import Status

```typescript
invokeCommand("import_step_status", {})
// Returns: ImportStatus with success, warnings, errors
```

## Related Articles

- [Geometry Basics](/help/concepts/geometry-basics) — B-Rep fundamentals
- [Watertightness](/help/concepts/watertightness) — Shell closure checks
- [Validation Basics](/help/concepts/validation-basics) — How geometry is validated
- [Topology](/help/concepts/topology) — The full topological model
- [STEP Import](/help/tutorials/importing-cad) — Importing STEP files
- [Performance](/help/troubleshooting/performance) — Performance troubleshooting

## Media Placeholders

- `troubleshoot-open-shell.png` — Open shell with boundary edges highlighted
- `troubleshoot-non-manifold.png` — Non-manifold edge example
- `troubleshoot-unit-mismatch.png` — Unit mismatch (25.4× too large)
- `troubleshoot-missing-face.png` — Box with missing face
- `troubleshoot-boolean-fail.png` — Boolean operation failure
- `troubleshoot-fillet-fail.png` — Fillet operation failure
- `troubleshoot-viewport-black.png` — Black viewport
- `troubleshoot-validation-panel.png` — Validation panel with all checks
