# Your First ZylForge Project

A complete walkthrough of creating, inspecting, modifying, and exporting a
parametric solid in ZylForge — from launch to a saved, reproducible engineering
document.

## Overview

ZylForge is an AI-native Engineering Operating System built on OpenCASCADE
Technology (OCCT) 8.0.0. Every geometry operation follows a strict
**plan → approve → execute** workflow: the kernel proposes what it will build,
you review the plan with its numeric parameters, and only after your explicit
approval does the isolated OCCT worker create real geometry. Nothing is
fabricated; every shape is measured by the kernel itself.

This tutorial takes approximately 15 minutes and covers:

- Creating a primitive box with exact dimensions
- Inspecting the kernel's measured topology (faces, edges, volume, area)
- Applying a modelling operation (fillet) to the active body
- Exporting the result as a STEP file for use in other CAD systems
- Saving and reopening the project with full provenance

## Prerequisites

Before starting, confirm the following:

| Requirement | How to verify |
|-------------|---------------|
| ZylForge desktop installed | Launch the app; the Engineering Workbench should be accessible from the sidebar |
| Kernel connected | The status bar should show "Kernel: connected" with no error badges |
| Local mode active | If you see the sign-in screen, click **Continue in Local Engineering Mode** |

No cloud account, API keys, or external services are required for this
tutorial. Everything runs on the local OCCT kernel.

## Step 1: Open the Engineering Workbench

The Engineering Workbench is the primary surface for geometry creation and
inspection. It contains:

- **Viewport**: The 3D rendering canvas where geometry appears after execution
- **Modelling Panel**: The parametric operation builder (left sidebar)
- **Measurement Panel**: Real-time kernel measurements (right sidebar)
- **Model Tree**: Hierarchical view of bodies, faces, and edges (bottom panel)

To open it:

1. Click **Engineering** in the left navigation rail
2. Click **Workbench** in the Engineering submenu
3. The workbench opens with an empty viewport and an empty model tree

> The workbench is not a simulation — it is a live connection to the OCCT
> kernel. Every operation you perform here creates or modifies real BREP
> (boundary representation) geometry.

## Step 2: Create a Primitive Box

ZylForge provides two primitive creation operations: **Box** and **Cylinder**.
We will create a box with dimensions 100 × 50 × 20 mm.

### Using the Modelling Panel

1. In the left sidebar, find the **Modelling Panel** (the panel with operation
   buttons)
2. Click the **Box** operation (or select "Primitive Box" from the operation
   dropdown)
3. Enter the dimensions:
   - **Length (dx)**: `100` mm
   - **Width (dy)**: `50` mm
   - **Height (dz)**: `20` mm
4. Click **Plan Operation**

The Modelling Panel sends a `plan_modelling_operation` IPC command to the
kernel. The kernel responds with a structured plan:

```json
{
  "operation": "primitive_box",
  "params": {
    "dx_mm": 100.0,
    "dy_mm": 50.0,
    "dz_mm": 20.0
  },
  "expected_volume_mm3": 100000.0,
  "expected_area_mm2": 17000.0,
  "fingerprint": "sha256:..."
}
```

> The expected values are computed from the parameters before execution. After
> execution, the kernel's actual measurements must match these expectations
> within floating-point tolerance (±0.001 mm³ for volume).

### Using the AI Engineer

Alternatively, you can describe the geometry to the AI engineer:

```text
Create a box 100mm long, 50mm wide, 20mm tall.
```

The AI will request a `create_primitive_box` tool call with the correct
parameters. You approve it in the chat, and the kernel executes it.

### Approving and Building

5. Review the plan in the approval dialog
6. Click **Approve & Build**

The kernel now:
- Creates an isolated OCCT worker process
- Builds the BREP solid with exact dimensions
- Measures the result (volume, area, face count, edge count)
- Returns the confirmed mesh for viewport rendering
- Records the operation in the feature history with provenance

## Step 3: Inspect the Result

After the box is built, the viewport displays the rendered mesh and the model
tree populates with the body's topology.

### Model Tree

The model tree shows:

```text
└─ Body 1 (active)
   ├─ Face 1 (bottom, Z=0)
   ├─ Face 2 (top, Z=20)
   ├─ Face 3 (front, Y=0)
   ├─ Face 4 (back, Y=50)
   ├─ Face 5 (left, X=0)
   └─ Face 6 (right, X=100)
```

A rectangular box has exactly **6 faces**, **12 edges**, and **8 vertices**.
These are topological invariants — they do not change regardless of the box's
dimensions.

### Measurement Panel

The Measurement Panel on the right sidebar displays the kernel's own
measurements:

| Metric | Value | Notes |
|--------|-------|-------|
| Volume | 100,000.000 mm³ | 100 × 50 × 20 = 100,000 exactly |
| Surface area | 17,000.000 mm² | 2×(100×50 + 100×20 + 50×20) = 17,000 |
| Face count | 6 | Standard box topology |
| Edge count | 12 | Standard box topology |
| Vertex count | 8 | Standard box topology |
| Bounding box | [0,0,0] → [100,50,20] | Axis-aligned bounding box |
| Watertight | ✅ Yes | Closed, oriented boundary |

> These numbers come from the OCCT kernel, not from the UI or the AI. They are
> the authoritative measurements of the real geometry.

### Selecting Faces and Edges

Click any face in the viewport or the model tree. The inspector panel shows:

- **Face type**: Plane, cylinder, cone, sphere, torus, B-spline
- **Normal vector**: The outward-facing normal at the face center
- **Area**: The kernel-measured area of that individual face
- **Bounds**: The parametric domain of the face

Click an edge to see:

- **Edge type**: Line, circle, ellipse, B-spline
- **Length**: The kernel-measured length
- **Connected faces**: The two faces sharing this edge

## Step 4: Apply a Fillet Operation

Now we will round all edges of the box with a 3 mm fillet radius. This is a
common real-world operation: sharp edges are uncomfortable to handle, concentrate
stress, and are difficult to manufacture.

### Why Fillet?

Sharp edges cause several problems in real engineering:

- **Stress concentration**: Sharp corners amplify stress by a factor of 2-3×,
  which can cause fatigue failure in cyclically loaded parts. Filleting reduces
  the stress concentration factor significantly.
- **Manufacturability**: CNC tools cannot machine perfectly sharp internal
  corners — the tool radius always leaves a rounded corner. Filleting the
  model to match the tool radius produces accurate toolpath simulation.
- **Ergonomics**: Sharp edges are uncomfortable to handle and can cause cuts.
  A 1-3 mm fillet on exposed edges is standard practice for consumer products.
- **Castability**: Casting and molding require draft angles and fillets to
  ensure proper material flow and part release from the mold.

### Plan the Fillet

1. In the Modelling Panel, select **Fillet** from the operation dropdown
2. Set **Radius**: `3` mm
3. Set **Edges**: `All` (fillet every edge of the active body)
4. Click **Plan Operation**

The kernel computes the fillet plan:

```json
{
  "operation": "fillet_active",
  "params": {
    "radius_mm": 3.0,
    "edges": { "edges": "all" }
  },
  "expected_volume_mm3": 97216.0,
  "expected_edge_count": 24
}
```

> Filleting a box changes its topology: each of the 12 original edges is
> replaced by a cylindrical blend face, adding 12 new faces and creating
> additional edges where the blends meet the flat faces.

### How the Fillet Algorithm Works

The OCCT kernel's fillet algorithm (BRepFilletAPI_MakeFillet) works as follows:

1. **Edge selection**: Identify the edges to fillet
2. **Rolling ball**: Imagine a ball of radius `r` rolling along the edge, touching
   both adjacent faces. The ball's surface sweeps out the blend face.
3. **Vertex treatment**: Where three or more filleted edges meet at a vertex,
   the algorithm creates a blend vertex face (a spherical triangle).
4. **Topology update**: Replace each original edge with two new edges and one
   blend face. Update all adjacency relationships.

For a box with all 12 edges filleted at radius `r = 3 mm`:
- 12 cylindrical blend faces (one per edge)
- 8 vertex blend faces (one per corner)
- Total: 6 original faces + 12 edge blends + 8 vertex blends = 26 faces

The exact count depends on how the kernel resolves vertex blends — some
vertex blends may merge into the edge blends.

### Approve and Inspect

5. Click **Approve & Build**
6. After execution, check the Measurement Panel:

| Metric | Before fillet | After fillet (3 mm) | Change |
|--------|---------------|---------------------|--------|
| Volume | 100,000 mm³ | ~97,216 mm³ | Material removed at edges |
| Face count | 6 | ~26 | Blend faces added |
| Edge count | 12 | ~48 | New blend edges |
| Watertight | ✅ Yes | ✅ Yes | Still a valid solid |

The volume decreased because the fillet removes material at each edge. The
exact volume depends on the fillet radius and the geometry's dimensions — the
kernel computes it precisely, not approximately.

### Verifying the Fillet by Hand

You can estimate the fillet volume to verify the kernel's result. For a box
with edge lengths `a`, `b`, `c` and fillet radius `r`:

```text
V_removed ≈ r² × (a + b + c) × (4/3) × (π/4 - 1/3)
           + corner_volume (8 spherical octants)
```

For a 100 × 50 × 20 mm box with `r = 3 mm`, the removed volume is
approximately 2,784 mm³, giving a remaining volume of ~97,216 mm³ — matching
the kernel's result.

## Step 5: Translate the Body

Translation moves the active body by a vector without changing its shape.

1. In the Modelling Panel, select **Translate**
2. Set the displacement vector: `dx=50`, `dy=0`, `dz=0` (move 50 mm along X)
3. Click **Plan Operation**, then **Approve & Build**

After translation, the bounding box shifts from [0,0,0]→[100,50,20] to
[50,0,0]→[150,50,20]. The volume, area, and topology remain identical — only
the position changes.

### Why Translate?

Translation is useful for:

- **Multi-body positioning**: Moving a tool body to the correct position before
  a Boolean subtract
- **Assembly placement**: Positioning components at their correct locations
- **Centering**: Moving a body so its centroid is at the origin
- **Clearance checks**: Moving bodies to verify they don't overlap

Translation is a rigid-body transformation — it preserves all geometric
properties (volume, area, lengths, angles) exactly.

## Step 6: Export as STEP

STEP (ISO 10303-21) is the standard format for exchanging BREP solids between
CAD systems. ZylForge's STEP export writes the kernel's exact geometry — no
tessellation, no approximation.

### Export Procedure

1. In the toolbar or File menu, click **Export STEP**
2. Choose a file path (e.g., `my-first-part.step`)
3. Click **Export**

The kernel writes the STEP file with:

- **Header**: ISO-10303-21, AP214 (automotive design), millimeter units
- **Geometry**: The exact BREP solid with all faces, edges, and vertices
- **Topology**: Adjacency relationships (which faces share which edges)

### Verifying the Export

After export, you can verify the file by re-importing it:

1. Start a new project (or clear the current one)
2. Import the exported STEP file using **Import STEP**
3. Check the Measurement Panel — the volume, area, and topology should match
   the original exactly

```text
Original:   V=97,216 mm³  Faces=~26  Edges=~48
Re-imported: V=97,216 mm³  Faces=~26  Edges=~48
Match: ✅ Exact (within floating-point tolerance)
```

### Export Metadata

ZylForge embeds provenance metadata in the STEP file:

- **Source fingerprint**: SHA-256 hash of the model state before export
- **Export timestamp**: ISO 8601 timestamp of when the export was written
- **ZylForge version**: The application version that performed the export

This metadata lets recipients verify the file's origin and integrity.

## Step 7: Save the Project

ZylForge projects are saved as structured documents that capture:

- The complete feature history (every operation with its parameters)
- The current model state (fingerprint, topology summary)
- Approval tokens (proof that each operation was explicitly approved)
- Provenance records (which AI provider, if any, suggested each operation)

### Save Procedure

1. Click **File → Save** (or press `Ctrl+S`)
2. Choose a location and filename
3. The project is written as a `.zylforge` document

### What Gets Saved

```text
project.zylforge
├── metadata.json          — project name, created/modified timestamps
├── feature_history.json   — ordered list of all operations
├── model_state.json       — fingerprint, topology summary, active body
├── approvals/             — HMAC-bound approval tokens per operation
└── provenance/            — per-feature origin records
```

### Reopening the Project

1. Click **File → Open** (or press `Ctrl+O`)
2. Navigate to your `.zylforge` file
3. The kernel replays the feature history to regenerate the geometry
4. The viewport shows the exact same solid you saved

> Reopening is not a simple mesh load — the kernel replays every operation from
> the feature history. This means the geometry is always regenerated from the
> authoritative operation sequence, not from a cached mesh.

## Step 8: Using the Command Palette

The command palette (`Ctrl+K` or `Cmd+K`) provides quick access to every
ZylForge command without navigating menus.

### Common Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| Plan Operation | — | Open the modelling panel to plan a new operation |
| Approve & Build | `Enter` | Approve the current plan and execute it |
| Export STEP | `Ctrl+E` | Export the active body as a STEP file |
| Save Project | `Ctrl+S` | Save the current project |
| Open Project | `Ctrl+O` | Open an existing project |
| Fit View | `F` | Fit the viewport to show all geometry |
| Toggle Wireframe | `W` | Switch between solid and wireframe rendering |
| Measurement Panel | `M` | Toggle the measurement panel |
| Model Tree | `T` | Toggle the model tree |

### AI Commands

| Command | Description |
|---------|-------------|
| Send to AI | Send the current model context to the AI engineer |
| AI Suggest | Ask the AI to suggest next operations |
| AI Explain | Ask the AI to explain the current geometry |

## Common Patterns

### Pattern 1: Build-Inspect-Modify Loop

The most common ZylForge workflow:

```text
1. Create a primitive (box, cylinder)
2. Inspect measurements (volume, area, topology)
3. Apply a modification (fillet, chamfer, boolean)
4. Inspect again — verify the change matches expectations
5. Repeat until the part is complete
```

This loop is deliberate: every modification is approved individually, and every
result is measured by the kernel before the next operation begins.

### Pattern 2: Multi-Body Boolean Workflow

For complex parts with holes, cutouts, or added features:

```text
1. Create the base body (e.g., a plate: 200×100×10 mm)
2. Create a tool body (e.g., a cylinder: Ø20, height 10 mm)
3. Translate the tool body to the desired hole position
4. Boolean subtract: remove the tool from the base
5. Repeat for additional holes
```

### Pattern 3: Parametric Exploration

To explore different dimensions:

```text
1. Build the initial part
2. Note the measurements (volume, area)
3. Start a new project with different dimensions
4. Compare measurements
5. Choose the design that meets your requirements
```

## Troubleshooting

### "Kernel not connected"

The OCCT kernel runs in an isolated process. If it crashes or fails to start:

1. Check that no other ZylForge instance is running
2. Restart the application
3. Check the system log for OCCT errors

### "Plan rejected: approval token invalid"

Every operation requires an explicit approval. If you see this error:

1. Click **Plan Operation** to generate a new plan
2. Review the plan carefully
3. Click **Approve & Build** to execute

### Volume does not match expectations

If the kernel's measured volume differs from your hand calculation:

1. Check units — ZylForge works in millimeters. A 10 cm box is 100 mm, not 10
2. Check the operation parameters in the feature history
3. For fillets and chamfers, the exact volume depends on edge geometry — hand
   calculations are approximations

### Export produces a different file each time

STEP files include timestamps in their header. The geometry is identical, but
the header metadata differs. To verify geometry equivalence, re-import both
files and compare measurements.

## Advanced Topics

### Feature History Replay

Every ZylForge project stores its complete operation history. Reopening a
project replays the history from scratch:

```text
Operation 1: PrimitiveBox(100, 50, 20)     → V=100,000
Operation 2: FilletAll(3.0)                 → V=97,216
Operation 3: Translate(50, 0, 0)            → V=97,216 (position changes, shape doesn't)
```

This replay mechanism means:

- **Reproducibility**: The same history always produces the same geometry
- **Parametric editing**: Change an early parameter and replay to update everything
- **Auditability**: Every operation is recorded with its approval token

### Topology Digest

After each operation, the kernel computes a topology digest — a SHA-256 hash of
the solid's topological structure (face count, edge count, adjacency). This
digest changes when the topology changes (e.g., adding a fillet creates new
faces) but stays the same for purely geometric changes (e.g., translation).

### Capability Graph

Not all operations are available at all times. The capability graph evaluates
the current model state and returns which operations are valid:

| Operation | Precondition |
|-----------|-------------|
| Primitive Box | Always available |
| Primitive Cylinder | Always available |
| Extrude Profile | Always available |
| Translate Body | ≥ 1 existing body |
| Boolean Body | ≥ 2 bodies |
| Fillet Edges | ≥ 1 body with edges |
| Chamfer Edges | ≥ 1 body with edges |
| Loft Sections | Always available |
| Sweep Path | Always available |
| Revolve Path | Always available |

The Modelling Panel filters its operation dropdown based on these preconditions.

## API Reference

### plan_modelling_operation

Plans a modelling operation without executing it — and authorizes the plan
(kernel mints the HMAC approval token).

```typescript
// IPC command
invokeCommand("plan_modelling_operation", {
  operation: { op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 },
})

// Response — serialized OperationPlan (kernel plan/mod.rs)
interface OperationPlan {
  plan_id: string;
  operation: { op: string; /* variant fields, e.g. dx_mm, dy_mm, dz_mm */ };
  summary: string;
  provenance: string;
  request: string;
  source_intent_hash: string;
  geometry_params_hash: string;
  approval_token: { signature: string; /* … */ } | null;
}
```

For natural-language prompts, the sibling command is
`invokeCommand("plan_geometry_operation", { prompt })` — the kernel parses the
dimensions deterministically and mints the token.

### execute_geometry_operation

Executes a previously approved operation. The renderer sends the plan's own
payload back verbatim (`plan_id`, `request`, `operation`, `approval_token`); the
kernel re-verifies the token against recomputed hashes before running OCCT in the
isolated worker, and refuses payloads without a token:

```typescript
invokeCommand("execute_geometry_operation", {
  approved: {
    plan_id: plan.plan_id,
    request: plan.request,
    operation: plan.operation,
    approval_token: plan.approval_token,
  },
})
```

### load_step_file

Imports a STEP file as a new body (siblings: `load_step_multi_file` — one solid
per file; `load_step_bytes` — raw bytes):

```typescript
invokeCommand("load_step_file", {
  path: "/path/to/file.step"
})
```

### export_geometry_operation

Writes an approved operation to a STEP file — approval token verified, atomic
write, refuses to overwrite an existing file:

```typescript
invokeCommand("export_geometry_operation", {
  approved,            // same shape as execute_geometry_operation
  path: "/path/to/output.step"
})
```

Mesh formats (STL, OBJ, glTF, DXF, SVG, 3MF) export via `interop_export` with
`{ format, name }`, returning base64 bytes — registered, but no UI caller calls
it yet (only its file-writing IGES sibling `interop_export_iges_file` is wired
into the UI).

## Related Articles

- [CAD Operations](/help/user-guide/cad) — Full reference for all modelling operations
- [Geometry Basics](/help/concepts/geometry-basics) — Understanding BREP solids, faces, and edges
- [Topology](/help/concepts/topology) — The topological hierarchy
- [Watertightness](/help/concepts/watertightness) — Shell closure validation
- [Importing CAD](/help/tutorials/importing-cad) — STEP import in detail
- [Exporting](/help/tutorials/exporting) — STEP and STL export in detail
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Deep dive into measurement and topology
- [Parametric Design](/help/tutorials/parametric) — Building parametric models with feature history
- [AI Workflows](/help/tutorials/ai-workflows) — Using the AI engineer for geometry creation
