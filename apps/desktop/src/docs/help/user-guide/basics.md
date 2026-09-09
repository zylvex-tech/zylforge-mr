# User Guide: Basics

A comprehensive orientation to the ZylForge desktop application — navigation,
layout, core workflows, and the local-first architecture that underpins
everything.

## Overview

ZylForge is an AI-native Engineering Operating System. It is not a CAD
viewer, a simulation tool, or a cloud platform — it is a local-first
application that combines:

- **Real B-Rep geometry** powered by OCCT 8.0.0
- **AI-assisted design** with approval-gated tool calls
- **Parametric modelling** with a full feature history tree
- **Education platform** with interactive learning modules
- **Provenance tracking** for every operation and export

This guide orients you to the application's layout, navigation, and core
workflows.

## The Application Shell

### Top Bar

The top bar contains:

- **Brand**: ZylForge logo and application name
- **Workspace switcher**: Switch between local workspaces
- **Main navigation**: The primary navigation rail (left side)

### Main Navigation Rail

The left navigation rail provides access to all major sections:

| Section | Route | Icon | Description |
|---------|-------|------|-------------|
| Workspace | `/app/workspace` | 🏠 | Local-first project hub |
| Engineering | `/app/engineering` | ⚙️ | Workbench, modelling, measurements |
| AI Engineer | `/app/ai` | 🤖 | AI chat assistant |
| Education | `/app/education` | 🎓 | Learning modules and progress |
| Institution | `/app/institution` | 🏛️ | Governance and RBAC |
| Settings | `/app/settings` | ⚙️ | App, workspace, provider settings |
| Help | `/help` | 📖 | Documentation and learning paths |

### Menu Bar

The menu bar provides standard application menus:

| Menu | Contents |
|------|----------|
| File | New, Open, Save, Save As, Export, Recent Projects |
| Edit | Undo, Redo, Cut, Copy, Paste, Select All |
| Selection | Select Face, Select Edge, Select All, Clear Selection |
| View | Wireframe, Solid, Fit View, Reset Camera, Toggle Panels |
| Go | Navigate to Engineering, AI, Education, etc. |
| Run | Execute pending operations, Run validation |
| Tools | Command palette, Developer tools, Diagnostics |
| Window | Minimize, Maximize, Close |
| Help | Documentation, Learning paths, About |

### Status Bar

The bottom status bar shows:

- **Kernel version**: `ZylForge Kernel v0.x.x`
- **Unit context**: `Units: mm` (always millimetres)
- **Connection status**: Kernel connected/disconnected
- **AI provider**: Current AI provider (or "offline")

## Local-First Architecture

ZylForge is **local-first** by design:

- **Projects live on your machine**: No cloud dependency is required
- **Settings are local**: Stored in the app's local storage
- **AI keys are local**: Stored in the credential vault, never sent to ZylForge
- **Education progress is local**: Saved via the education_store IPC commands
- **No telemetry**: ZylForge does not phone home

### What "Local-First" Means

- You can use ZylForge without an internet connection
- Your data never leaves your machine unless you explicitly export it
- No account is required for full functionality
- The AI engineer works with your own API keys (direct to provider, not through ZylForge)

### Recovery

ZylForge automatically creates recovery snapshots:

- After every significant operation (geometry creation, modification)
- Before closing the application
- Recovery snapshots are stored locally and can be restored if the app crashes

## Sign-In and Local Mode

ZylForge offers two modes:

### Local Engineering Mode (Default)

- No account required
- Full access to all features
- Data stays on your machine
- Enter by clicking **Continue in Local Engineering Mode** on the sign-in screen

### Hosted Mode (Planned)

- Requires a ZylForge account
- Enables cloud sync, collaboration, institutional features
- Currently disabled — the sign-in form exists but authentication is not implemented

> Your choice is persisted in localStorage. Once you enter local mode, you
> won't see the sign-in screen again unless you clear your browser data.

## Workspace & Projects

### The Workspace

The workspace is your local project hub:

- **Recent projects**: Projects you've opened, sorted by last modified
- **New project**: Start a fresh project from scratch
- **Import**: Import a STEP file as a new project
- **Recovery**: Recover projects from automatic snapshots

### Project Files

ZylForge projects are saved as `.zylforge` documents containing:

```text
project.zylforge
├── metadata.json          — project name, timestamps
├── feature_history.json   — ordered list of all operations
├── model_state.json       — fingerprint, topology summary
├── approvals/             — HMAC-bound approval tokens
└── provenance/            — per-feature origin records
```

### Save / Save As

- **Save** (`Ctrl+S`): Writes the current project to its existing path
- **Save As**: Writes to a new path (planned — requires native file dialogs)

The save operation writes a schema-versioned document with a fingerprint. The
fingerprint is a SHA-256 hash of the model state — if two saves produce
different fingerprints, the geometry has changed.

## Engineering Workbench

The primary surface for geometry creation and inspection:

### Layout

```text
┌──────────────────────────────────────────────────────────────┐
│  Top Bar                                                       │
├──────────┬───────────────────────────────────┬───────────────┤
│          │                                   │               │
│ Modelling│         Viewport (3D)             │ Measurement   │
│  Panel   │                                   │    Panel      │
│  (left)  │                                   │   (right)     │
│          │                                   │               │
│          │                                   │               │
├──────────┴───────────────────────────────────┴───────────────┤
│  Model Tree (bottom)                                          │
├──────────────────────────────────────────────────────────────┤
│  Status Bar                                                    │
└──────────────────────────────────────────────────────────────┘
```

### Modelling Panel (Left)

The parametric operation builder:

- **Operation dropdown**: Select from 26 operations (box, cylinder, sphere, cone, torus, extrude, boolean, fillet, chamfer, loft, sweep, revolve, translate, hole, shell, draft angle, patterns, mirror, scale, rotate, offset, sew, clean, work planes/axes)
- **Parameter inputs**: Enter dimensions, radii, angles, etc.
- **Plan Operation**: Send the plan to the kernel
- **Approve & Build**: Execute the approved plan

The operation dropdown is filtered by the **capability graph** — only
operations that are valid given the current model state are shown. For
example, "Boolean" requires at least 2 bodies and won't appear if you only
have 1.

### Viewport (Center)

The 3D rendering canvas:

- **Camera controls**: Orbit (left-drag), Pan (middle-drag), Zoom (scroll)
- **Fit view** (`F`): Fit all geometry in the viewport
- **Wireframe toggle** (`W`): Switch between solid and wireframe rendering
- **Selection**: Click faces or edges to select them

### Measurement Panel (Right)

Real-time kernel measurements:

- **Volume**: mm³
- **Surface area**: mm²
- **Bounding box**: Min/max coordinates
- **Face count**: Number of faces
- **Edge count**: Number of edges
- **Vertex count**: Number of vertices
- **Watertight**: Yes/No
- **Manifold**: Yes/No

### Model Tree (Bottom)

Hierarchical view of the model:

```text
└─ Body 1 (active)
   ├─ Face 1 (plane, Z=0)
   ├─ Face 2 (plane, Z=20)
   ├─ Face 3 (plane, Y=0)
   ├─ Face 4 (plane, Y=50)
   ├─ Face 5 (plane, X=0)
   └─ Face 6 (plane, X=100)
```

Click any node to select it in the viewport.

## AI Engineer

The AI chat assistant:

- **Chat panel**: Type messages and receive responses
- **Tool calls**: The AI requests geometry operations
- **Approval flow**: Review and approve/reject tool calls
- **Sessions**: Multiple chat sessions with persistence
- **Copy/Export**: Copy messages or export sessions

See [AI Assistant](/help/tutorials/ai-assistant) for details.

## Education

The learning platform:

- **Module library**: 9 interactive learning modules
- **Progress tracking**: Local-first persistence
- **Badges**: Earned from genuine achievement
- **Kernel-backed tasks**: Hands-on exercises verified by OCCT

See [Education](/help/education/student-start) for details.

## Keyboard Shortcuts

### Navigation

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` | Open command palette |
| `Ctrl+1` | Go to Workspace |
| `Ctrl+2` | Go to Engineering |
| `Ctrl+3` | Go to AI Engineer |
| `Ctrl+4` | Go to Education |

### File Operations

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | New project |
| `Ctrl+O` | Open project |
| `Ctrl+S` | Save project |
| `Ctrl+Shift+S` | Save As |
| `Ctrl+E` | Export STEP |

### Viewport

| Shortcut | Action |
|----------|--------|
| `F` | Fit view to geometry |
| `W` | Toggle wireframe |
| `R` | Reset camera |
| `1` | Front view |
| `2` | Top view |
| `3` | Right view |
| `7` | Isometric view |

### Modelling

| Shortcut | Action |
|----------|--------|
| `Enter` | Approve pending operation |
| `Escape` | Cancel current operation |
| `Delete` | Delete selected feature |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |

## Command Palette

The command palette (`Ctrl+K`) provides quick access to every ZylForge
command:

1. Press `Ctrl+K` (or `Cmd+K` on macOS)
2. Type to search commands
3. Select a command from the filtered list
4. Press `Enter` to execute

Common commands:

- `Plan Operation` — Open the modelling panel
- `Export STEP` — Export the active body
- `Fit View` — Fit the viewport
- `Toggle Wireframe` — Switch rendering mode
- `Open Settings` — Go to settings

## Troubleshooting

### "Kernel not connected"

The OCCT kernel failed to start:

1. Restart the application
2. Check that no other ZylForge instance is running
3. Check system logs for OCCT errors

### "Sign-in screen won't go away"

Click **Continue in Local Engineering Mode**. If it persists:

1. Open Developer Tools (`F12`)
2. Application → Local Storage
3. Delete `zylforge-local-mode`
4. Restart

### "Viewport is black"

WebGL may not be available:

1. Update GPU drivers
2. Check console for WebGL errors
3. Try a different browser (web preview)

## Related Articles

- [First Project Tutorial](/help/tutorials/first-project) — Step-by-step first project
- [CAD Operations](/help/user-guide/cad) — All modelling operations
- [AI Assistant](/help/tutorials/ai-assistant) — Using the AI engineer
- [Workspace](/help/tutorials/workspace) — Understanding the workspace
- [Troubleshooting](/help/user-guide/troubleshooting) — Common issues

## Media Placeholders

- `basics-shell.png` — The ZylForge application shell
- `basics-navigation.png` — The main navigation rail
- `basics-workbench-layout.png` — The Engineering Workbench layout
- `basics-modelling-panel.png` — The Modelling Panel
- `basics-measurement-panel.png` — The Measurement Panel
- `basics-model-tree.png` — The Model Tree
- `basics-command-palette.png` — The command palette
- `basics-signin.png` — The sign-in screen with Local Mode button
