# Getting Started with ZylForge OS

Your first guide to ZylForge — the AI-native Engineering Operating System
where human intent, AI reasoning, and deterministic B-Rep geometry converge.

## Overview

ZylForge OS is a spatial engineering environment. It is not a CAD viewer, a
simulation tool, or a cloud platform — it is a local-first operating system
for engineering that combines:

- **Real B-Rep geometry** powered by OpenCASCADE Technology (OCCT) 8.0.0
- **AI-assisted design** with approval-gated tool calls
- **Parametric modelling** with a full feature history tree
- **Education platform** with interactive learning modules
- **Provenance tracking** for every operation and export

This guide takes you from installation to your first saved project in
approximately 20 minutes.

## The Core Principle

> The interface may observe and propose. The engineering kernel decides what is
> true.

This is not a slogan — it is an architectural constraint. Every measurement,
every topology check, every validation result comes from the OCCT kernel, not
from the UI, the AI, or a cached value. When the AI says a box is 100mm, the
kernel's measurement of V=100,000 mm³ is what confirms it.

## First-Run Overview

When you launch ZylForge for the first time, you see four primary surfaces:

### 1. Workspace

Your local-first project hub. Projects live on your machine — no cloud
dependency is required. The workspace shows:

- **Recent projects**: Projects you've opened, sorted by last modified
- **New project**: Start a fresh project from scratch
- **Import**: Import a STEP file as a new project
- **Recovery**: Recover projects from automatic snapshots

### 2. Engineering Workbench

The geometry workspace where you create, inspect, and modify 3D models:

- **Viewport**: 3D rendering canvas with camera controls (orbit, pan, zoom)
- **Modelling Panel**: Parametric operation builder (left sidebar)
- **Measurement Panel**: Real-time kernel measurements (right sidebar)
- **Model Tree**: Hierarchical view of bodies, faces, and edges (bottom panel)

### 3. AI Engineer

The Socratic gatekeeper that turns natural-language engineering goals into
precise, approval-gated operations:

- Describe a goal in plain language
- The AI asks clarifying questions (one at a time)
- The AI proposes a tool call with concrete parameters
- You approve or reject
- The kernel executes approved operations in an isolated OCCT worker

### 4. Learning Center

Interactive engineering education with:

- **Learning modules**: CAD, STEP import, GD&T, materials, machining, FEA
- **Quizzes**: Self-check questions with answer keys
- **Kernel-backed tasks**: Hands-on exercises verified by the OCCT kernel
- **Competency badges**: Earned from genuine recorded achievement

## Sign-In and Local Mode

ZylForge offers two modes of operation:

### Local Engineering Mode (Recommended)

- No account required
- All data stays on your machine
- Full access to the kernel, AI (with your own API key), and education
- The default mode for new installations

To enter local mode:

1. Launch ZylForge
2. On the sign-in screen, click **Continue in Local Engineering Mode**
3. Your choice is persisted — you won't see the sign-in screen again

### Hosted Mode (Planned)

- Requires a ZylForge account
- Enables cloud sync, collaboration, and institutional features
- Currently disabled — the sign-in form exists but authentication throws

> If you accidentally enter the sign-in screen, click **Continue in Local
> Engineering Mode** to escape. The sign-in form's credential fields are
> disabled because hosted mode is not yet available.

## Units

ZylForge uses **millimetres** as the canonical unit. Dimensions entered in the
workbench or through the AI gate are interpreted in millimetres.

| Input | Interpreted as |
|-------|----------------|
| `100` | 100 mm |
| `100 mm` | 100 mm |
| `10 cm` | 100 mm (converted) |
| `1 m` | 1000 mm (converted) |
| `1 inch` | 25.4 mm (converted) |

> STEP files may declare their own unit system. ZylForge reads the declared
> units and converts to millimetres automatically. If units are not declared,
> millimetres are assumed.

## Your First Project

### Step 1: Open the Engineering Workbench

1. Click **Engineering** in the left navigation rail
2. Click **Workbench** in the submenu
3. The workbench opens with an empty viewport

### Step 2: Create a Box

1. In the Modelling Panel, select **Primitive Box**
2. Enter dimensions: `100` × `50` × `20` mm
3. Click **Plan Operation**
4. Review the plan (shows expected volume: 100,000 mm³)
5. Click **Approve & Build**

The kernel creates the box in an isolated OCCT worker and returns:

```text
Volume:      100,000.000 mm³
Surface area: 17,000.000 mm²
Faces:       6
Edges:       12
Vertices:    8
Watertight:  Yes
```

### Step 3: Inspect the Result

- The viewport shows the rendered box
- The model tree lists 6 faces and 12 edges
- Click any face or edge to see its type and measurements
- The Measurement Panel shows the kernel's authoritative measurements

### Step 4: Apply a Fillet

1. In the Modelling Panel, select **Fillet**
2. Set radius: `3` mm
3. Set edges: `All`
4. Click **Plan Operation**, then **Approve & Build**

The box now has rounded edges. Check the Measurement Panel:

```text
Volume:      ~97,216 mm³ (material removed at edges)
Faces:       18 (+12 blend faces)
Edges:       ~36
Watertight:  Yes
```

### Step 5: Export as STEP

1. Click **File → Export STEP**
2. Choose a file path
3. Click **Export**

The STEP file contains the exact B-Rep geometry — not a tessellated mesh.

### Step 6: Save the Project

1. Click **File → Save** (or `Ctrl+S`)
2. Choose a location and filename
3. The project is saved as a `.zylforge` document with:
   - Complete feature history
   - Approval tokens
   - Provenance records
   - Model fingerprint

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` | Open command palette |
| `Ctrl+S` | Save project |
| `Ctrl+O` | Open project |
| `Ctrl+E` | Export STEP |
| `F` | Fit viewport to geometry |
| `W` | Toggle wireframe mode |
| `M` | Toggle measurement panel |
| `T` | Toggle model tree |
| `Enter` | Approve pending operation |
| `Escape` | Cancel current operation |

## Navigation

ZylForge's navigation is organized by domain:

| Section | Route | Description |
|---------|-------|-------------|
| Engineering | `/app/engineering` | Workbench, modelling, measurements |
| AI | `/app/ai` | AI chat engineer |
| Education | `/app/education` | Learning modules and progress |
| Institution | `/app/institution` | Governance and RBAC (planned) |
| Settings | `/app/settings` | App, workspace, provider settings |
| Help | `/help` | Documentation and learning paths |

## What You Can Do Now

After getting started, explore these areas:

### Engineering

- [First Project Tutorial](/help/tutorials/first-project) — Complete walkthrough
- [CAD Operations](/help/user-guide/modelling-operations) — All 26 modelling operations
- [Importing CAD](/help/tutorials/importing-cad) — STEP import guide
- [Inspecting Geometry](/help/tutorials/inspecting-geometry) — Post-import inspection

### AI

- [AI Assistant](/help/tutorials/ai-assistant) — Using the AI engineer
- [AI Workflows](/help/tutorials/ai-workflows) — Advanced AI workflows
- [Provider Setup](/help/ai-guide/assistant) — Configure your AI provider

### Engineering

- [Modelling Operations](/help/user-guide/modelling-operations) — All 26 parametric operations
- [FEA Analysis](/help/user-guide/fea) — Finite element analysis
- [CAM Toolpaths](/help/user-guide/cam) — Toolpath generation and G-code
- [Release Certificates](/help/user-guide/release-certificates) — Ed25519 signed releases
- [Project Recovery](/help/user-guide/recovery) — Automatic snapshots and backup

### Education

- [Learning Modules](/help/education/student-start) — Start learning
- [Modelling Operations](/help/user-guide/modelling-operations) — All 26 parametric operations
- [CAD Fundamentals](/help/concepts/geometry-basics) — B-Rep, faces, edges, and topology
- [Themes & Appearance](/help/user-guide/themes) — 6 themes, glass panels, token system

### Concepts

- [Geometry Basics](/help/concepts/geometry-basics) — B-Rep, faces, edges
- [Validation Basics](/help/concepts/validation-basis) — How geometry is validated
- [Topology](/help/concepts/topology) — Understanding solid topology

## System Requirements

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| OS | Windows 10, macOS 12, Ubuntu 22 | Latest stable |
| RAM | 4 GB | 8 GB+ |
| Disk | 500 MB | 2 GB+ |
| Display | 1280×720 | 1920×1080+ |
| GPU | Any with WebGL 2.0 | Dedicated GPU |

## Troubleshooting First Run

### "Kernel not connected"

The OCCT kernel failed to start. Try:

1. Restart the application
2. Check that no other ZylForge instance is running
3. Check system logs for OCCT errors

### Sign-in screen won't go away

Click **Continue in Local Engineering Mode**. If it still appears on next
launch, clear localStorage:

1. Open Developer Tools (`F12`)
2. Go to Application → Local Storage
3. Delete the `zylforge-local-mode` key
4. Restart the app

### Viewport is black

The WebGL context may not be available:

1. Check that your GPU drivers are up to date
2. Try a different browser (if using the web preview)
3. Check the console for WebGL errors

## Related Articles

- [First Project Tutorial](/help/tutorials/first-project) — Step-by-step first project
- [Workspace](/help/tutorials/workspace) — Understanding the workspace
- [CAD Operations](/help/user-guide/cad) — All modelling operations
- [AI Assistant](/help/tutorials/ai-assistant) — Using the AI engineer
- [Education](/help/education/student-start) — Learning modules
- [Troubleshooting](/help/user-guide/troubleshooting) — Common issues

## Media Placeholders

- `getting-started-launch.png` — ZylForge launch screen
- `getting-started-signin.png` — Sign-in screen with Local Mode button
- `getting-started-workbench.png` — The Engineering Workbench
- `getting-started-first-box.png` — A box in the viewport
- `getting-started-measurements.png` — Measurement Panel with box data
- `getting-started-fillet.png` — Box after fillet operation
- `getting-started-export.png` — STEP export dialog
