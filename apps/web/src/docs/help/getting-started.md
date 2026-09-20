# Getting Started with ZylForge

**Last verified:** 2026-09-20 | **Build:** `41ecd35` | **Platform:** Windows x64

---

## What is ZylForge?

ZylForge is an AI-native Engineering Operating System built on the OCCT 8.0.0 geometry kernel. It provides:

- **Parametric CAD** — 26+ geometry operations on real B-rep solids
- **FEA** — Linear elastic structural analysis with tetrahedral meshing
- **CAM** — 2.5D milling toolpath generation with G-code emission
- **Materials** — 68 engineering materials with fatigue S-N curves
- **Release Certificates** — Ed25519 cryptographic manufacturing authorization
- **ZylMind** — AI-assisted engineering intelligence

**Local-first. Air-gapped. No cloud required for core functionality.**

---

## Installation

### System Requirements
- **OS:** Windows 10/11 x64
- **RAM:** 4 GB minimum, 8 GB recommended
- **Disk:** 500 MB for application, additional space for projects
- **Display:** 1280×720 minimum, 1920×1080 recommended

### Install Steps
1. Download the ZylForge installer (`ZylForge_0.1.0_x64-setup.exe`)
2. Run the installer
3. Follow the installation wizard
4. Launch ZylForge from the Start Menu or desktop shortcut

---

## First Launch

When you first launch ZylForge, you'll see:

1. **Application Shell** — The main window with navigation
2. **Theme Selection** — Choose from 6 themes (Graphite, Forge Night, Cryogenic, Blueprint Lab, Titanium, Spectral)
3. **Welcome Screen** — Options to create a new project or open an existing one

---

## Creating a New Project

1. Click **File → New Project** (or press `Ctrl+N`)
2. Choose a project location and name
3. Click **Save**

Your project is now created and ready for geometry operations.

---

## Importing a STEP File

1. Click **File → Import STEP** (or drag-and-drop a `.step`/`.stp` file)
2. Select the file to import
3. The geometry will be loaded into the viewport

**Supported formats:**
- STEP AP214 (`.step`, `.stp`) — Full B-rep geometry
- IGES (`.igs`, `.iges`) — Full B-rep geometry (export only in current build)

---

## Basic Modelling Operations

### Creating Primitives
1. Open the **Modelling** panel
2. Select a primitive type (Box, Cylinder, Sphere, Cone, Torus)
3. Enter dimensions
4. Click **Create**

### Modifying Geometry
1. Select a face, edge, or body in the viewport
2. Use the modification tools (Translate, Rotate, Scale, Mirror)
3. Apply the transformation

### Boolean Operations
1. Select two bodies
2. Choose Union, Subtract, or Intersect
3. Apply the operation

---

## Assigning Materials

1. Open the **Materials** panel
2. Browse or search the 68-material database
3. Select a material
4. Click **Assign to Part**

Materials include mechanical properties (elastic modulus, yield strength, density), thermal properties, fatigue S-N curves, and cost data.

---

## Saving and Reopening

### Saving
1. Click **File → Save** (or press `Ctrl+S`)
2. Your project is saved with model fingerprinting and schema versioning

### Reopening
1. Click **File → Open Project**
2. Select your saved project
3. The project reopens with all geometry, materials, and settings intact

**Recovery:** ZylForge automatically creates recovery snapshots. If the application closes unexpectedly, you'll be prompted to recover your work on next launch.

---

## Exporting

### STEP Export (Recommended)
1. Click **File → Export STEP**
2. Choose a location and filename
3. Click **Save**

The exported STEP file is byte-reproducible and includes the full B-rep geometry.

### IGES Export
1. Click **File → Export IGES**
2. Choose a location and filename
3. Click **Save**

### Other Formats
ZylForge can also export to STL, OBJ, GLB, DXF, SVG, and 3MF via the interop export command.

---

## ZylMind (AI Assistant)

ZylMind provides AI-assisted engineering intelligence:

1. Open the **ZylMind** panel
2. Type a natural language description of what you want to create
3. ZylMind will parse your intent and propose an operation
4. Review the proposed operation
5. Click **Approve** to execute (requires HMAC approval token)

**Example prompts:**
- "Create a 100mm × 50mm × 20mm aluminum bracket"
- "Add a fillet with 5mm radius to the selected edges"
- "Run FEA analysis on this part with a 1000N load"

**Important:** ZylMind proposes operations, but you must approve them. AI cannot execute without your approval.

---

## FEA (Finite Element Analysis)

### Generating a Mesh
1. Select a body in the viewport
2. Open the **FEA** panel
3. Click **Generate Mesh**
4. Choose mesh density (Coarse, Medium, Fine)

### Running Analysis
1. Select a material from the database
2. Define boundary conditions (fixed faces, applied loads)
3. Click **Run Analysis**
4. View results: von Mises stress, displacement, strain

**Current limitations:**
- Meshing works for box, cylinder, and prism geometries
- Linear elastic analysis only
- CG solver may fail on bending-dominated problems (returns error, not wrong results)

---

## CAM (Computer-Aided Manufacturing)

### Generating Toolpaths
1. Open the **CAM** panel
2. Select an operation type (Contour, Pocket, Drill)
3. Define tool parameters (diameter, feed rate, spindle speed)
4. Click **Generate Toolpath**

### Exporting G-code
1. Review the generated toolpath
2. Click **Export G-code**
3. Choose a location and filename

**Current limitations:**
- CAM operates on defined stock geometry, not directly on loaded CAD model
- 2.5D operations only (no 5-axis)
- No toolpath simulation or collision detection

---

## Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| New Project | `Ctrl+N` |
| Open Project | `Ctrl+O` |
| Save | `Ctrl+S` |
| Undo | `Ctrl+Z` |
| Redo | `Ctrl+Y` |
| Zoom In | `Ctrl++` |
| Zoom Out | `Ctrl+-` |
| Reset Zoom | `Ctrl+0` |
| Toggle Theme | `Ctrl+T` |

---

## Troubleshooting

### Application won't launch
- Ensure Windows 10/11 x64
- Check that no antivirus is blocking the application
- Try running as administrator

### Geometry import fails
- Verify the STEP file is valid AP214
- Check file size (very large files may be slow)
- Try a different STEP file to isolate the issue

### FEA analysis fails
- Ensure the mesh was generated successfully
- Check that boundary conditions are defined
- Try a simpler geometry (box or cylinder)

### AI assistant not responding
- Check that a cloud provider is configured in Settings
- Verify your API key is valid
- Try the offline template mode

---

## Next Steps

- Explore the [Modelling Workflow](./modelling-workflow.md) tutorial
- Learn about [Materials](./materials-guide.md) and their properties
- Understand [FEA Analysis](./fea-guide.md) best practices
- Set up [CAM Operations](./cam-guide.md) for manufacturing

---

*This guide is based on verified product state as of 2026-09-20. Features marked as "current limitations" are actively being developed.*
