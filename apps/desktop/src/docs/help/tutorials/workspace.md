# ZylForge Workspace Tutorial

Welcome to the ZylForge workspace. This tutorial walks you through every aspect of
setting up, navigating, and customizing your engineering workspace so you can design,
validate, and release mechanical parts with confidence.

## Overview

The ZylForge workspace is the central hub where all engineering work happens. It
combines a 3D viewport, a feature history panel, an AI assistant, and a suite of
validation and export tools into a single integrated environment. Unlike traditional
CAD applications that separate modeling from analysis, ZylForge keeps everything in
one place so you never lose context.

The workspace is organized around a **project**. Each project contains one or more
**documents**, and each document contains a **feature history** — an ordered list of
operations that define the geometry. You can think of a project as a folder, a document
as a part, and the feature history as the recipe that builds that part.

When you first launch ZylForge, you see the **Home** screen. From here you can create
a new project, open an existing one, or import a STEP file. The Home screen also shows
recent projects and any pending assignments if you are in an education context.

## Creating Your First Project

To create a new project:

1. Click **File → New Project** or press `Ctrl+N`.
2. Enter a project name. ZylForge uses lowercase-kebab-case by default (for example,
   `bracket-assembly-v2`).
3. Choose a save location. ZylForge projects are stored as folders on disk, not in a
   proprietary database.
4. Click **Create**.

ZylForge creates the project folder with the following structure:

```text
my-project/
├── zylforge.toml          # project manifest
├── documents/
│   └── main.zfdoc         # default document
├── exports/
│   └── (exported STEP files go here)
└── media/
    └── (screenshots, renders, attachments)
```

The `zylforge.toml` file stores project-level metadata: name, description, author,
creation date, and any custom tags. You can edit it directly or through the project
settings panel.

## Navigating the Interface

The workspace has four main regions:

| Region          | Location      | Purpose                                      |
|-----------------|---------------|----------------------------------------------|
| Viewport        | Center        | 3D view of the active document's geometry     |
| Feature Panel   | Left sidebar  | Ordered list of features in the active document |
| Properties Panel| Right sidebar | Parameters of the selected feature or operation |
| Status Bar      | Bottom        | Kernel status, measurement readout, notifications |

### The 3D Viewport

The viewport renders the current geometry using a mesh derived from the OCCT B-Rep
kernel. You can orbit, pan, and zoom:

- **Orbit**: Left-click and drag on empty space.
- **Pan**: Middle-click and drag (or `Shift` + left-click drag).
- **Zoom**: Scroll wheel.
- **Fit All**: Press `F` to frame all geometry in the viewport.
- **Select Edge**: Click an edge to highlight it. The edge's geometric key and length
  appear in the status bar.
- **Select Face**: Click a face to highlight it. The face's edge count and area appear
  in the status bar.

The viewport also shows:

- A **grid** on the XY plane (toggle with `G`).
- **Axes** at the origin (red = X, green = Y, blue = Z).
- **Measurement overlays** when you run a measurement tool.
- **Provenance badges** on features that were AI-assisted (small robot icon) or
  AI-authored (outlined robot icon).

### The Feature Panel

The feature panel on the left shows every feature in the active document, in
historical order. Each feature entry shows:

- An icon indicating the feature kind (box, cylinder, extrude, boolean, fillet,
  chamfer, loft, sweep, revolve, translate, import).
- The feature label (auto-generated from parameters, for example "Extrude rectangle
  100×60 along Z 25 mm").
- A provenance badge if the feature was AI-assisted.

Click a feature to select it. The Properties Panel on the right updates to show that
feature's parameters. You can edit parameters directly — ZylForge replays the feature
history from that point forward.

Right-click a feature to access:

- **Edit Parameters**: Opens the parameter editor.
- **Insert After**: Adds a new feature after the selected one.
- **Delete**: Removes the feature and replays history.
- **View Provenance**: Shows the origin witness and assist tier (N3 feature).
- **View Topology Digest**: Shows the SHA-256 hash of the feature's topology (N5
  feature).

### The Properties Panel

The Properties Panel on the right shows the parameters of the currently selected
feature or the currently selected operation in the Modelling Panel. For example, if
you select an extrude feature, you see:

- **Profile**: Rectangle or circle, with dimensions.
- **Direction**: The extrusion vector (dx, dy, dz).
- **Distance**: The extrusion distance in millimeters.

If you select a boolean feature, you see:

- **Kind**: Subtract, union, or intersect.
- **Tool Feature**: The index or label of the tool body.

You can edit any parameter value and press `Enter` to apply. ZylForge replays the
entire feature history from the edited feature forward, producing new geometry.

### The Status Bar

The status bar at the bottom shows:

- **Kernel Status**: Idle, Planning, Building, or Error.
- **Measurement Readout**: When you use a measurement tool, the result appears here
  (for example, "Volume: 150,000 mm³ | Watertight: Yes").
- **Topology Digest**: The first 16 characters of the SHA-256 topology digest of the
  active body.
- **Notifications**: Validation warnings, export completion, AI assistant messages.

## Using the Modelling Panel

The Modelling Panel is where you create new geometry. Open it from the left sidebar
or press `M`. The panel has three phases:

1. **Authoring**: You choose an operation kind and fill in parameters.
2. **Planned**: The kernel returns a plan with a summary and approval token. You
   review the plan and approve or reject it.
3. **Built**: The geometry has been created. The panel shows volume and watertightness.

### Available Operations

The Modelling Panel offers these operations:

| Operation   | Description                                  | Precondition           |
|-------------|----------------------------------------------|------------------------|
| Extrude     | Push a closed profile along a direction      | None                   |
| Boolean     | Cut, join, or intersect with another body    | ≥ 2 bodies             |
| Fillet      | Round selected edges                         | ≥ 1 body               |
| Chamfer     | Bevel selected edges                         | ≥ 1 body               |
| Loft        | Blend between cross-section profiles         | None                   |
| Sweep       | Sweep a profile along a path                 | None                   |
| Revolve     | Rotate a profile around an axis              | None                   |

The panel filters operations based on the current model state. If you have no bodies
yet, only Extrude, Loft, Sweep, and Revolve are available. Once you have at least one
body, Fillet and Chamfer become available. Once you have at least two bodies, Boolean
becomes available.

### The Approval Workflow

Every modelling operation follows a strict approval workflow:

1. You fill in parameters and click **Plan**.
2. The kernel computes a plan: a summary of what will happen, the engineering facts
   (volume, watertightness), and an HMAC approval token.
3. You review the plan summary. If it looks correct, click **Approve**.
4. The kernel executes the operation, producing new geometry.
5. The panel shows the result: volume, watertightness, and topology digest.

This workflow exists because ZylForge is designed for regulated environments. Every
geometry change must be intentional, reviewed, and recorded. The approval token is
bound to the specific parameters and model state — you cannot approve a plan that
was computed on different data.

## Importing STEP Files

To import an existing STEP file:

1. Click **File → Import STEP** or press `Ctrl+I`.
2. Select a `.stp` or `.step` file.
3. ZylForge parses the file using OCCT and creates an ImportStep feature.
4. The geometry appears in the viewport.
5. The feature panel shows the new ImportStep feature with the source filename.

You can then apply modelling operations to the imported geometry just like any other
body. For example, you can fillet edges, apply booleans, or extrude new profiles.

## Exporting Geometry

To export the current geometry as a STEP file:

1. Click **File → Export STEP** or press `Ctrl+E`.
2. Choose a filename and location.
3. ZylForge writes an AP214-compliant STEP file.

The exported file includes all geometry from the active body. If you have multiple
bodies, you can choose which one to export or export all of them.

For release-ready exports, use the **Release Certificate** feature (N1). This creates
a signed STEP file with an Ed25519 signature and a QR code containing the release
metadata. See the [Release Certificate](/help/tutorials/exporting) tutorial for
details.

## Customizing the Workspace

You can customize the workspace layout:

- **Resize panels**: Drag the borders between the viewport and the sidebars.
- **Collapse sidebars**: Click the collapse button on the sidebar border.
- **Toggle grid**: Press `G` to toggle the viewport grid.
- **Toggle axes**: Press `A` to toggle the origin axes.
- **Dark/Light theme**: Go to **Settings → Appearance**.
- **Keyboard shortcuts**: Go to **Settings → Keyboard** to remap shortcuts.

ZylForge remembers your layout between sessions. The layout is stored in the project's
`zylforge.toml` file, so different projects can have different layouts.

## Working with Multiple Documents

A project can contain multiple documents. Each document has its own feature history
and geometry. To create a new document:

1. Click **File → New Document** or press `Ctrl+Shift+N`.
2. Enter a document name.
3. The new document appears in the document tabs at the top of the viewport.

Switch between documents by clicking their tabs. Each document's feature history is
independent — changes to one document do not affect another.

## Using the AI Assistant

The AI assistant is integrated into the workspace. Press `Ctrl+Space` or click the
AI icon in the bottom-right corner to open the chat panel. You can:

- Describe geometry in natural language: "Create a box 100×50×25 mm."
- Ask for modifications: "Fillet all edges with a 3 mm radius."
- Request validation: "Check if this geometry is watertight."
- Get explanations: "What does the boolean subtract operation do?"

The AI assistant uses tool calling to interact with the kernel. It proposes operations,
you review and approve them, and the kernel executes them. The AI never executes
operations without your explicit approval.

See the [AI Workflows](/help/tutorials/ai-workflows) tutorial for advanced AI usage.

## Keyboard Shortcuts Reference

| Shortcut          | Action                          |
|-------------------|---------------------------------|
| `Ctrl+N`          | New project                     |
| `Ctrl+Shift+N`    | New document                    |
| `Ctrl+O`          | Open project                    |
| `Ctrl+S`          | Save current document           |
| `Ctrl+I`          | Import STEP                     |
| `Ctrl+E`          | Export STEP                     |
| `Ctrl+Z`          | Undo last feature               |
| `Ctrl+Shift+Z`    | Redo                            |
| `Ctrl+Space`      | Toggle AI assistant             |
| `M`               | Open Modelling Panel            |
| `F`               | Fit all geometry in viewport    |
| `G`               | Toggle grid                     |
| `A`               | Toggle axes                     |
| `Delete`          | Delete selected feature         |
| `Escape`          | Cancel current operation        |

## Saving and Auto-Save

ZylForge auto-saves your work every 30 seconds. The auto-save indicator appears in
the status bar. You can also save manually with `Ctrl+S`.

Saved documents are stored as `.zfdoc` files in the project's `documents/` folder.
These files are JSON-serialised feature histories — they contain the parameters of
every feature, not the geometry itself. The geometry is always re-derived from the
feature history by replaying it through the kernel.

This design means:

- Documents are small (typically under 100 KB).
- Documents are diffable (you can use `git diff` to see what changed).
- Documents are portable (you can share them without sharing geometry files).
- Geometry is always reproducible (given the same kernel version).

## Troubleshooting Common Issues

**Viewport is black**: The geometry may be outside the camera frustum. Press `F` to
fit all geometry. If the viewport is still black, check that the kernel is running
(look at the status bar).

**Feature history shows an error**: A feature may have failed because its parameters
are invalid or its preconditions are not met. Click the error icon to see the error
message. Fix the parameters or reorder the features.

**Import fails**: The STEP file may be corrupt or in an unsupported format. ZylForge
supports AP214 and AP203 STEP files. If the import fails, try opening the file in
another CAD application to verify it is valid.

**Export is empty**: The active body may be empty. Check that the feature history
produces valid geometry by looking at the viewport. If the geometry is there but the
export is empty, try switching to a different body and back.

## Related Articles

- [Inspecting Geometry](/help/tutorials/inspecting-geometry)
- [Validation Tutorial](/help/tutorials/validation)
- [Exporting Tutorial](/help/tutorials/exporting)
- [AI Workflows](/help/tutorials/ai-workflows)
- [Parametric Design](/help/tutorials/parametric)
- [User Guide: Workspace](/help/user-guide/workspace)
- [User Guide: Projects](/help/user-guide/projects)

## Media Placeholders

- `workspace-overview.png` — Full workspace layout with annotations pointing to each region
- `workspace-create-project.png` — New project dialog
- `workspace-feature-panel.png` — Feature panel with annotated entries
- `workspace-viewport-controls.png` — Viewport with orbit/pan/zoom indicators
- `workspace-modelling-panel.png` — Modelling Panel in authoring phase
- `workspace-approval-dialog.png` — Plan approval dialog with summary and approve/reject buttons
- `workspace-import-step.png` — STEP import dialog
- `workspace-export-step.png` — STEP export dialog
- `workspace-keyboard-shortcuts.png` — Keyboard shortcuts overlay
