# Troubleshooting Geometry

Common geometry problems in ZylForge — why they happen, how to diagnose them,
and how to fix them. This guide covers import errors, Boolean failures,
fillet/chamfer issues, topology problems, and measurement discrepancies.

## Overview

Geometry problems fall into two categories:

1. **Input problems**: The geometry you're working with is invalid or unsuitable
   for the operation you're trying to perform
2. **Operation problems**: The operation itself failed due to parameter issues,
   kernel limitations, or geometric impossibility

This guide helps you diagnose which category your problem falls into and
provides specific solutions for each case.

## Import Problems

### "Import failed: file not found"

**Cause**: The file path is incorrect or the file doesn't exist.

**Solution**:
- Verify the file exists at the specified path
- Check for typos in the path (especially on Windows: `\` vs `/`)
- Try copying the file to a simpler path (e.g., `C:\temp\part.step`)
- Ensure no other application has the file locked

### "Import failed: unsupported format"

**Cause**: The file is not a STEP file.

**Solution**:
- ZylForge only imports STEP files (`.step` or `.stp`)
- Convert your file to STEP using the originating CAD system
- Check the file header in a text editor — STEP files start with
  `ISO-10303-21;`
- If the file has a `.step` extension but is actually another format, you'll
  need to re-export from the source CAD system

### "Import failed: invalid STEP format"

**Cause**: The file is corrupted or uses an unsupported STEP protocol.

**Solution**:
- Open the file in a text editor and verify it starts with `ISO-10303-21;`
- Check that the file ends with `END-ISO-10303-21;`
- Look for the `FILE_SCHEMA` line — ZylForge supports AP203 and AP214
- Try re-exporting from the source CAD system
- If the file is very large (>100 MB), try simplifying the geometry first

### "Import failed: file exceeds size limit"

**Cause**: The file is larger than the configured maximum (default 500 MB).

**Solution**:
- Check the file size — a 500 MB STEP file is extremely large
- Increase the limit in Settings → Import → Max file size
- Simplify the geometry in the source CAD system
- Export only the parts you need, not the entire assembly

### "Import failed: parser timeout"

**Cause**: The parser took longer than the configured maximum (default 120
seconds).

**Solution**:
- The file may have an extremely high entity count
- Increase the timeout in Settings → Import → Max parse time
- Simplify the geometry in the source CAD system
- Try importing on a machine with more RAM

### "Shell not closed after import"

**Cause**: The imported geometry is a surface model, not a solid.

**Solution**:
- Open shells cannot be used for volume-based operations (Boolean, FEA)
- Check for missing faces or gaps in the source CAD model
- Some CAD systems can auto-repair open shells before export
- In ZylForge, you can try to close the shell by creating faces to fill gaps
  and sewing them together

### Volume doesn't match expectations after import

**Cause**: Unit mismatch between the STEP file and your expectations.

**Solution**:
- Check the file header for unit declarations:
  - `SI_UNIT(.MILLI., .METRE.)` = millimeters
  - `SI_UNIT(*, .METRE.)` = meters
  - `CONVERSION_BASED_UNIT` = inches or custom units
- If the file uses meters, the volume will be 10⁹ times too small
- If the file uses inches, the volume will be 16,387 times too small
  (25.4³ = 16,387)
- ZylForge converts automatically if the units are declared; if not declared,
  it assumes millimeters

## Boolean Operation Problems

### "Boolean failed: bodies do not intersect"

**Cause**: The two bodies don't overlap, so there's nothing to subtract or
intersect.

**Solution**:
- Check that the tool body actually overlaps the target body
- Use the Measurement Panel to verify both bodies' bounding boxes
- Move the tool body closer to the target body using Translate
- Verify you're using the correct operation (subtract vs union vs intersect)

### "Boolean failed: non-manifold result"

**Cause**: The Boolean operation would create non-manifold geometry (edges
shared by 3+ faces).

**Solution**:
- This usually happens when the tool body is tangent to the target body
  (touching at a single point or along an edge)
- Move the tool body slightly so it clearly overlaps or is clearly separated
- If you're trying to create a tangent Boolean, consider using a small overlap
  instead

### "Boolean failed: invalid input geometry"

**Cause**: One or both input bodies are not valid solids.

**Solution**:
- Check that both bodies are watertight (closed shells)
- Check that both bodies are manifold (no edges shared by 3+ faces)
- Repair any topology issues before attempting the Boolean
- Try importing the problematic body again

### Boolean result has unexpected topology

**Cause**: The Boolean operation succeeded, but the result has more or fewer
faces than expected.

**Explanation**: Boolean operations can create complex topology. When a
cylinder intersects a flat face, the result includes:
- The original flat face (trimmed)
- The cylindrical face (trimmed)
- The circular edge where they meet

This is correct, even if it looks different from what you expected.

## Fillet and Chamfer Problems

### "Fillet failed: radius too large"

**Cause**: The fillet radius is larger than the geometry can accommodate.

**Solution**:
- Reduce the fillet radius
- Check the shortest edge in the geometry — the fillet radius must be less
  than half the shortest edge length
- For internal corners, the fillet radius must be less than the corner's
  inscribed circle radius

### "Fillet failed: topology not supported"

**Cause**: The fillet algorithm cannot handle the requested topology.

**Solution**:
- Try filleting fewer edges at once (select specific edges instead of "all")
- Avoid filleting edges that meet at complex vertices (where 4+ edges meet)
- Try a smaller radius first, then increase gradually

### "Chamfer failed: distance too large"

**Cause**: The chamfer distance is larger than the geometry can accommodate.

**Solution**:
- Reduce the chamfer distance
- Check the shortest edge — the chamfer distance must be less than the edge
  length
- For internal corners, the chamfer distance must be less than the corner's
  minimum dimension

### Fillet creates unexpected faces

**Explanation**: Filleting an edge replaces it with a cylindrical blend face.
Filleting all edges of a box adds 12 cylindrical faces + 8 vertex blend faces.
This is correct — the fillet is working as expected.

## Topology Problems

### "Non-manifold topology detected"

**Cause**: Some edges are shared by more than 2 faces.

**Explanation**: In a valid solid, every edge is shared by exactly 2 faces
(incident-2). Non-manifold edges (shared by 3+ faces) indicate a topology
error.

**Solution**:
- This is usually a geometry quality issue from the source CAD system
- Try repairing the geometry in the source system before re-importing
- Some non-manifold topology is harmless for display but causes problems
  with Boolean operations

### "Boundary edges detected"

**Cause**: Some edges are shared by only 1 face (open edges).

**Explanation**: In a closed solid, every edge should be shared by exactly 2
faces. Boundary edges indicate gaps in the shell.

**Solution**:
- Check for missing faces in the model tree
- Try to identify where the gap is (look for edges with only 1 face)
- Create faces to fill the gaps and sew them together
- Re-import the geometry from the source CAD system

### "Self-intersection detected"

**Cause**: Some faces overlap or intersect each other.

**Explanation**: Self-intersections create ambiguous geometry — the kernel
can't determine which side of the face is "inside" and which is "outside."

**Solution**:
- This is usually a geometry quality issue from the source CAD system
- Try repairing the geometry in the source system
- Simplify the geometry to remove the self-intersection

## Measurement Problems

### Volume is 0

**Cause**: The geometry is not a solid (it's a surface or wireframe).

**Solution**:
- Check that you have a closed shell (watertight)
- Check that the geometry is a solid, not a surface model
- Try creating a new solid from the geometry using Boolean operations

### Volume is negative

**Cause**: The shell orientation is inverted (normals point inward).

**Solution**:
- This is rare but can happen with imported geometry
- The kernel should auto-correct orientation, but if it doesn't, try
  re-importing the geometry
- Check the face normals in the Model Tree

### Volume doesn't match hand calculation

**Cause**: Usually a unit mismatch or arithmetic error.

**Solution**:
- Check units: ZylForge uses millimeters. A 10 cm box is 100 mm, not 10.
- Check your arithmetic: V = L × W × H for a box, V = π × r² × h for a
  cylinder
- Check for fillets and chamfers: they remove material, reducing volume
- If the discrepancy is very small (<0.1%), it may be floating-point precision

### Face count doesn't match expectations

**Cause**: The topology is different from what you expected.

**Explanation**: A box has 6 faces, but a box with a fillet on all 12 edges
has 6 + 12 + 8 = 26 faces (original + edge blends + vertex blends). A box
with 4 holes has 6 + 4 cylindrical faces = 10 faces.

**Solution**:
- Count carefully, accounting for all features
- Use the Model Tree to inspect each face
- Remember that fillets, chamfers, and holes add faces

### Edge count doesn't match expectations

**Cause**: The topology is different from what you expected.

**Explanation**: A box has 12 edges. Filleting all edges replaces each edge
with 2 new edges + the blend face's edges. The exact count depends on the
fillet algorithm's vertex treatment.

**Solution**:
- Use the Model Tree to inspect each edge
- Count edges per face and sum them (shared edges are counted once)
- Remember that Euler's formula relates faces, edges, and vertices:
  V - E + F = 2 (for a genus-0 solid)

## Display Problems

### Viewport is blank

**Cause**: No geometry is loaded, or the camera is pointed in the wrong
direction.

**Solution**:
- Check that the kernel is connected (status bar)
- Check that you have created or imported geometry
- Press `F` to fit the viewport to all geometry
- Check that the viewport is not in wireframe mode with no wireframe visible

### Geometry appears transparent

**Cause**: The material's opacity is set to less than 1.

**Solution**:
- Check the material settings in the viewport controls
- Ensure the geometry is a solid, not a surface model
- Try toggling wireframe mode (`W`) to see if the geometry is there

### Geometry has black faces

**Cause**: Some faces have inverted normals (pointing inward instead of
outward).

**Solution**:
- This is usually a display issue, not a geometry issue
- Try rotating the view to see if the faces appear correct from another angle
- If the geometry is imported, re-import it — the source CAD system may have
  exported inverted normals

### Geometry is very small or very large

**Cause**: Unit mismatch during import, or the geometry was created with wrong
dimensions.

**Solution**:
- Press `F` to fit the viewport — if the geometry is very small or very large,
  you'll see the bounding box
- Check the Measurement Panel for the bounding box dimensions
- If the dimensions are wrong, check the import units or the operation
  parameters

## Operation Problems

### "Operation failed: no active body"

**Cause**: You're trying to apply an operation but no body is active.

**Solution**:
- Create a body first (Box, Cylinder, or Import)
- Or activate an existing body by clicking it in the viewport or Model Tree

### "Operation failed: kernel not connected"

**Cause**: The OCCT kernel process is not running.

**Solution**:
- Close and reopen ZylForge
- Check that no other ZylForge instance is running
- Check the system log for kernel errors
- Verify your system meets the minimum requirements

### "Operation failed: invalid parameters"

**Cause**: The operation parameters are invalid.

**Solution**:
- Check that all dimensions are positive
- Check that angles are in the correct range (0-360° or 0-2π)
- Check that fillet/chamfer radii are less than half the shortest edge
- Read the error message for specific guidance

## AI-Related Problems

### "AI provider not configured"

**Cause**: No AI provider API key is set.

**Solution**:
- Go to Settings → AI
- Enter your API key for at least one provider
- Click "Test Connection" to verify the key works

### "AI tool call failed"

**Cause**: The AI requested a tool call that the kernel rejected.

**Solution**:
- Read the error message — it usually explains why the tool call failed
- Common causes: invalid parameters, no active body, kernel not connected
- Try rephrasing your request to the AI

### AI's numbers don't match the kernel

**Cause**: The AI's text estimates are approximate; the kernel's measurements
are exact.

**Solution**:
- Always trust the kernel's measurements over the AI's text
- The AI may round or estimate; the kernel computes exactly
- If you need exact numbers, ask the AI to request a measurement tool call

## Getting Help

If you can't resolve a geometry problem:

1. **Check the error message**: It usually contains specific guidance
2. **Check this guide**: Your problem may be covered above
3. **Ask the AI**: The AI assistant can help diagnose geometry issues
4. **Check the kernel log**: The kernel logs detailed error information
5. **Simplify**: Try simplifying the geometry to isolate the problem
6. **Re-import**: If the geometry was imported, try re-importing it

## Related Articles

- [Geometry Basics](/help/concepts/geometry-basics) — Understanding BREP solids
- [Topology](/help/concepts/topology) — The topological hierarchy
- [Watertightness](/help/concepts/watertightness) — Shell closure validation
- [Importing CAD](/help/tutorials/importing-cad) — STEP import in detail
- [AI Assistant Tutorial](/help/tutorials/ai-assistant) — Using the AI engineer
