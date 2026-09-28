# Importing CAD Files

A comprehensive guide to importing STEP files into ZylForge — the isolated
parsing pipeline, topology validation, unit handling, error recovery, and
best practices for reliable geometry exchange.

## Overview

ZylForge imports geometry through STEP files (ISO 10303-21), the
vendor-neutral standard for exchanging boundary representation (BREP) solids
between CAD systems. The import pipeline runs in an **isolated process** —
the STEP parser executes in a child process separate from the main
application, so a malformed, enormous, or hostile file cannot crash the app
or corrupt open documents.

This guide covers:

- Supported file formats and their characteristics
- The isolated parsing pipeline and why isolation matters
- Unit detection and tolerance handling
- Topology validation and watertightness checking
- Common import errors and how to resolve them
- Performance considerations for large files
- Best practices for reliable STEP exchange

## Prerequisites

| Requirement | Details |
|-------------|---------|
| A STEP file to import | `.step` or `.stp` extension, conforming to ISO 10303-21 |
| Engineering Workbench open | Navigate to Engineering → Workbench |
| Kernel connected | The status bar should show "Kernel: connected" |

No cloud account or API keys are required. Import runs entirely on the local
OCCT kernel.

## Supported Formats

### STEP (ISO 10303-21)

STEP is the primary and only supported import format. It is a text-based,
well-documented standard that carries:

- **BREP solids**: Exact geometry with faces, edges, and vertices
- **Topology**: Adjacency relationships between geometric entities
- **Units**: Declared unit system (millimeters, inches, microns)
- **Tolerances**: Geometric tolerances embedded in the data
- **Metadata**: Product structure, configuration control data

STEP files use two major application protocols:

| Protocol | Name | Use case |
|----------|------|----------|
| AP203 | Configuration controlled 3D design | Mechanical parts, general engineering |
| AP214 | Automotive design | Automotive parts, styling surfaces |

ZylForge supports both protocols. The parser reads the header to determine
which protocol the file uses and validates accordingly.

### Unsupported Formats

The following formats are **not** supported:

| Format | Why not |
|--------|---------|
| IGES | Deprecated; BREP quality varies wildly between exporters |
| STL | Mesh-only; no BREP geometry to inspect or modify |
| OBJ | Mesh-only; no engineering metadata |
| FBX | Mesh/animation format; no BREP support |
| 3MF | 3D printing format; mesh-based |
| Parasolid (.x_t) | Proprietary format; vendor-locked |
| ACIS (.sat) | Proprietary format; vendor-locked |

> If you have a file in an unsupported format, use the original CAD system to
> export it as STEP. Most CAD systems (SolidWorks, CATIA, NX, Fusion 360,
> Inventor, FreeCAD) export STEP natively.

## The Isolated Parsing Pipeline

### Why Isolation Matters

STEP parsing is a risky operation:

- **Malformed files**: Corrupt or truncated files can crash parsers
- **Hostile structures**: Crafted files can exploit parser vulnerabilities
- **Enormous files**: A multi-GB file can exhaust memory
- **Runaway geometry**: A file with millions of entities can take hours to parse

Running the parser in the main application process means any of these failures
takes down the entire app — including open documents, unsaved work, and the
UI. The isolated parser contains these failures to a child process.

### How Isolation Works

```text
┌─────────────────────────────────────────────────────────────┐
│ Main Application Process                                     │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │ Viewport  │    │ Modelling│    │ AI Chat  │              │
│  └──────────┘    └──────────┘    └──────────┘              │
│        │                                                      │
│        ▼                                                      │
│  ┌─────────────────────────────────────────────────┐           │
│  │ IPC: load_step_file({ path: "/path/to/file" }) │           │
│  └─────────────────────────────────────────────────┘           │
│        │                                                      │
└────────┼─────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│ Isolated Parser Process (child process)                       │
│                                                              │
│  1. Read file (bounded: max size enforced)                   │
│  2. Parse STEP header (protocol, units, tolerances)          │
│  3. Parse geometry entities (bounded: max entity count)      │
│  4. Build BREP topology                                      │
│  5. Compute measurements (volume, area, bounding box)        │
│  6. Generate render mesh (tessellation)                      │
│  7. Return plain-data ShapeResult                            │
│                                                              │
│  If ANY step fails → return error, never crash               │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│ Main Application Process                                     │
│                                                              │
│  Receive ShapeResult → validate → publish to viewport        │
└─────────────────────────────────────────────────────────────┘
```

### What Crosses the Process Boundary

The isolated parser returns a **plain-data ShapeResult** — no handles,
no shared memory, no file-system side effects:

```typescript
interface ShapeResult {
  volume_mm3: number;
  area_mm2: number;
  center_of_mass: [number, number, number];
  bounding_box_min: [number, number, number];
  bounding_box_max: [number, number, number];
  face_count: number;
  edge_count: number;
  vertex_count: number;
  is_closed: boolean;
  is_manifold: boolean;
  render_mesh: Float32Array;  // tessellated triangles for viewport
  topology_summary: TopologySummary;
}
```

> The render mesh is a tessellated approximation for display. The BREP
> geometry (exact faces, edges, vertices) is what the kernel works with for
> operations like boolean, fillet, and chamfer.

## Step-by-Step Import Guide

### Step 1: Open the Import Dialog

From the Engineering Workbench:

1. Click **File → Import STEP** in the menu bar
2. Or press the keyboard shortcut (if configured)
3. Or use the command palette: `Ctrl+K` → type "import" → select "Import STEP"

A file dialog appears, filtered to `.step` and `.stp` files.

### Step 2: Select the File

Navigate to your STEP file and select it. The file dialog shows:

- File name and size
- Last modified date
- File extension (.step or .stp)

> ZylForge enforces a file size limit (configurable in settings, default 500 MB)
> to prevent the parser from running out of memory on enormous files.

### Step 3: Parser Execution

After selecting the file, the isolated parser:

1. **Reads the header**: Extracts protocol version, unit system, tolerances
2. **Parses entities**: Builds the geometric and topological data structures
3. **Validates topology**: Checks for closed shells, boundary edges, non-manifold edges
4. **Computes measurements**: Volume, area, center of mass, bounding box
5. **Generates mesh**: Tessellates surfaces for viewport rendering
6. **Returns result**: The ShapeResult is sent back to the main process

The parser runs with bounded output:

- **Max file size**: 500 MB (configurable)
- **Max entity count**: 10 million (configurable)
- **Max parse time**: 120 seconds (configurable)
- **Max memory**: 2 GB (configurable)

If any bound is exceeded, the parser returns an error rather than consuming
unlimited resources.

### Step 4: Topology Validation

After the parser returns the ShapeResult, the kernel runs topology checks:

| Check | What it means | Result |
|-------|---------------|--------|
| Closed shell | All faces form a watertight boundary | ✅ PASS or ❌ FAIL |
| Boundary edges | Every edge is shared by exactly 2 faces | ✅ PASS or ❌ FAIL |
| Non-manifold edges | No edge is shared by 3+ faces | ✅ PASS or ⚠️ WARNING |
| Orientation | Face normals point outward consistently | ✅ PASS or ⚠️ WARNING |
| Self-intersection | No faces overlap or intersect | ✅ PASS or ❌ FAIL |

The validation results are displayed honestly:

- **PASS**: The check succeeded
- **WARNING**: The check found issues that may affect downstream operations
- **FAIL**: The check found critical issues
- **UNAVAILABLE**: The check could not be run (e.g., missing data)

> ZylForge never labels a failed check as "passed." If the topology is
> non-manifold, it is reported as non-manifold — never hidden from you.

### Step 5: Viewport Display

After validation, the imported geometry appears in the viewport:

- The render mesh is displayed as a solid (or wireframe, if toggled)
- The model tree populates with faces, edges, and vertices
- The Measurement Panel shows the kernel's measurements
- The status bar shows the import source file path

## Unit Detection and Handling

### How Units Work in STEP

STEP files declare their unit system in the header using unit entities:

```text
#100 = LENGTH_UNIT();
#101 = NAMED_UNIT(*);
#102 = SI_UNIT(.MILLI., .METRE.);
```

Common declarations:

| Declaration | Meaning |
|-------------|---------|
| `SI_UNIT(.MILLI., .METRE.)` | Millimeters |
| `SI_UNIT(*, .METRE.)` | Meters |
| `SI_UNIT(.CENTI., .METRE.)` | Centimeters |
| `CONVERSION_BASED_UNIT` + `SI_UNIT` | Inches, feet, or custom units |

### Unit Mismatch Detection

A common import error is **unit mismatch**: the STEP file declares one unit
system, but the importer assumes another. The classic symptom:

```text
Expected bounding box: 100 × 50 × 20 mm
Actual bounding box:   2540 × 1270 × 508 mm
Ratio: 25.4× (exactly the inch-to-mm conversion)
```

ZylForge detects this by reading the declared units from the STEP header. If
the declared units are not millimeters, the importer converts all measurements
to millimeters automatically.

### What If Units Are Not Declared?

Some older STEP exporters do not declare units. In this case:

1. ZylForge assumes millimeters (the engineering default)
2. The Measurement Panel shows a warning: "Units not declared in STEP header"
3. You should verify the bounding box dimensions against your expectations

## Common Import Errors

### Error: "File not found or inaccessible"

The file path is invalid or the file is locked.

**Resolution:**
- Verify the file exists at the specified path
- Check that no other application has the file locked
- Try copying the file to a different location

### Error: "File exceeds size limit"

The file is larger than the configured maximum (default 500 MB).

**Resolution:**
- Check the file size — a 500 MB STEP file is extremely large
- Increase the limit in Settings → Import → Max file size
- Consider simplifying the geometry in the source CAD system

### Error: "Parser timeout"

The parser took longer than the configured maximum (default 120 seconds).

**Resolution:**
- The file may have an extremely high entity count
- Increase the timeout in Settings → Import → Max parse time
- Consider simplifying the geometry in the source CAD system

### Error: "Invalid STEP format"

The file is not a valid STEP file.

**Resolution:**
- Verify the file is actually a STEP file (not renamed from another format)
- Open the file in a text editor — STEP files start with `ISO-10303-21;`
- Try re-exporting from the source CAD system

### Warning: "Non-manifold topology"

Some edges are shared by more than 2 faces.

**Resolution:**
- This is a geometry quality issue in the source model
- Non-manifold geometry may cause problems with boolean operations
- Try repairing the geometry in the source CAD system before re-importing

### Warning: "Open shell detected"

The model has gaps in its boundary — it is not watertight.

**Resolution:**
- Open shells cannot be used for volume-based operations (boolean, FEA)
- Check for missing faces or gaps in the source CAD model
- Some CAD systems can auto-repair open shells

## Performance Considerations

### File Size vs. Parse Time

| File size | Typical parse time | Memory usage |
|-----------|-------------------|--------------|
| < 1 MB | < 1 second | < 50 MB |
| 1-10 MB | 1-10 seconds | 50-200 MB |
| 10-100 MB | 10-60 seconds | 200 MB - 1 GB |
| 100-500 MB | 60-120 seconds | 1-2 GB |

These are approximate. Actual performance depends on:

- **Entity count**: More entities = longer parse time
- **Geometry complexity**: B-spline surfaces are slower than planes and cylinders
- **Topology complexity**: More faces and edges = more adjacency computation

### Reducing Parse Time

If import is slow:

1. **Simplify in the source system**: Remove unnecessary detail (small fillets, text engravings)
2. **Export only what you need**: Don't export the entire assembly if you only need one part
3. **Use AP203 instead of AP214**: AP203 is simpler and often parses faster
4. **Increase parser limits**: In Settings → Import, increase timeout and memory limits

## Best Practices

### For Exporters (Source CAD Systems)

1. **Always declare units**: Use `SI_UNIT(.MILLI., .METRE.)` for millimeters
2. **Use AP203 or AP214**: These are the most widely supported protocols
3. **Validate before export**: Run the source system's geometry checker
4. **Remove unnecessary data**: Product structure, layers, and colors increase file size without adding geometry
5. **Avoid proprietary extensions**: Some exporters add proprietary entities that other parsers ignore

### For Importers (ZylForge Users)

1. **Check the bounding box**: After import, verify the bounding box matches your expectations
2. **Check the unit declaration**: Look for the "Units" field in the import summary
3. **Run validation**: Use the validation panel to check topology integrity
4. **Save immediately**: After a successful import, save the project to preserve the geometry
5. **Keep the original STEP file**: Don't delete the source file — you may need to re-import

## Advanced Topics

### Custom Parser Settings

In Settings → Import, you can configure:

| Setting | Default | Description |
|---------|---------|-------------|
| Max file size | 500 MB | Maximum file size the parser will accept |
| Max entity count | 10,000,000 | Maximum number of STEP entities to parse |
| Max parse time | 120 s | Maximum time before the parser is killed |
| Max memory | 2 GB | Maximum memory the parser process can use |
| Default units | mm | Assumed units when not declared in the file |
| Tessellation tolerance | 0.1 mm | Controls render mesh density |

### Tessellation Tolerance

The tessellation tolerance controls how finely curved surfaces are approximated
for viewport rendering:

| Tolerance | Triangle count | Visual quality |
|-----------|---------------|----------------|
| 1.0 mm | Low | Faceted curves |
| 0.1 mm | Medium | Smooth curves |
| 0.01 mm | High | Very smooth, larger mesh |

> Tessellation only affects the render mesh. The BREP geometry used for
> operations (boolean, fillet, etc.) is always exact.

### Import Provenance

Every import records provenance data:

- **Source file path**: The path of the imported STEP file
- **File fingerprint**: SHA-256 hash of the file contents
- **Import timestamp**: When the import was performed
- **Parser version**: The version of the isolated parser
- **Unit declaration**: What units the file declared

This provenance is saved with the project and can be used to verify the
geometry's origin.

## API Reference

### load_step_file

Imports a STEP file as the active body in the session. The path must exist and be
a STEP file; the isolated parser enforces size and entity-count bounds with strict
parsing — an invalid file returns an error string, never a partial shape.

```typescript
// IPC command
invokeCommand("load_step_file", {
  path: "/path/to/file.step"
})

// Response — serialized ShapeResult (components/engineering/geometry-contract.ts)
interface ShapeResult {
  source_file: string;
  volume_mm3: number;
  area_mm2: number;
  center_mm: [number, number, number];
  bounding_box_mm: [number, number, number, number, number, number];
  is_valid: boolean;
  is_watertight: boolean;
  face_count: number;
  edge_count: number;
  faces: FaceData[];
  edges: EdgeData[];
  mesh: MeshData;
  topology: TopologyEvidence;
}
```

Siblings: `load_step_multi_file({ path })` — every solid in the file becomes a
separate document body; `load_step_bytes` — import from raw bytes.

### Topology validation on import

There is no separate validation-only IPC command. Validation evidence arrives with
every import, inside `ShapeResult.topology`:

```typescript
interface TopologyEvidence {
  edge_incidence_checked: boolean;
  boundary_edge_count: number;
  non_manifold_edge_count: number;
  invalid_reference_count: number;
  closed_shell: boolean;
  orientation_consistency: string;
}
```

- `is_valid` / `is_watertight` summarize the check; the `topology` object carries
  the underlying counts (`components/engineering/geometry-contract.ts`).
- Constraint- and gate-level validation runs afterwards via `constraint_evaluate`,
  `gate_evaluate`, and `measure_constraints` (see
  [Validation](/help/user-guide/validation)).
- A persisted, comparable topology digest comes from the kernel function
  `geometry::topology_summary` (see
  [Kernel Interfaces](/help/api/kernel-interfaces)) — it is a kernel API, not an
  IPC command.

## Related Articles

- [STEP Import & Inspection](/help/education/step-import-inspection) — Learning module for STEP import
- [Geometry](/help/user-guide/geometry) — Understanding BREP solids
- [Validation](/help/user-guide/validation) — Topology validation in detail
- [Exporting](/help/tutorials/exporting) — Exporting STEP and STL files
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Post-import inspection workflow
- [Troubleshooting Geometry](/help/troubleshooting/geometry) — Common geometry issues
