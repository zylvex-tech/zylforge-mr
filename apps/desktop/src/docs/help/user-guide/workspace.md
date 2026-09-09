# Workspace

This guide covers the ZylForge workspace layout: panels, viewport, sidebar, status
bar, and customisation options.

## Overview

The ZylForge workspace is the main interface where you create, inspect, and validate
geometry. It consists of four regions that you can resize and rearrange.

## Layout

| Region          | Location      | Purpose                                      |
|-----------------|---------------|----------------------------------------------|
| Viewport        | Center        | 3D view of geometry                          |
| Feature Panel   | Left sidebar  | Feature history list                         |
| Properties Panel| Right sidebar | Parameters of selected feature               |
| Status Bar      | Bottom        | Kernel status, measurements, notifications   |

## The 3D Viewport

The viewport renders the current geometry using a mesh derived from the OCCT kernel.

### Camera Controls

- **Orbit**: Left-click and drag on empty space.
- **Pan**: Middle-click and drag (or `Shift` + left-click drag).
- **Zoom**: Scroll wheel.
- **Fit All**: Press `F` to frame all geometry.
- **Top View**: Press `1` on the numpad.
- **Front View**: Press `3` on the numpad.
- **Right View**: Press `7` on the numpad.
- **Isometric View**: Press `5` on the numpad.

### Viewport Options

- **Grid**: Toggle with `G`. Shows a grid on the XY plane.
- **Axes**: Toggle with `A`. Shows the XYZ axes at the origin.
- **Wireframe**: Toggle with `W`. Shows geometry as wireframe.
- **Shaded**: Toggle with `S`. Shows geometry as shaded solid.
- **Edges**: Toggle with `E`. Shows edges in shaded mode.

## The Feature Panel

The feature panel on the left shows every feature in the active document:

- An icon for the feature kind.
- The auto-generated label.
- A provenance badge (if applicable).
- An error indicator (if the feature failed).

### Feature Actions

Right-click a feature for:

- **Edit Parameters**: Opens the Properties Panel.
- **Insert After**: Adds a new feature after this one.
- **Delete**: Removes the feature and replays history.
- **Rename**: Change the feature label.
- **View Provenance**: Shows origin witness and assist tier.
- **View Topology Digest**: Shows the SHA-256 hash.

## The Properties Panel

The Properties Panel on the right shows the parameters of the selected feature. Edit
parameters directly and press `Enter` to apply.

## The Status Bar

The status bar shows:

- **Kernel Status**: Idle, Planning, Building, or Error.
- **Measurement Readout**: Volume, watertightness, topology digest.
- **Notifications**: Validation warnings, export completion.

## Customisation

### Resize Panels

Drag the borders between panels to resize them.

### Collapse Sidebars

Click the collapse button on the sidebar border.

### Toggle Full Viewport

Press `Ctrl+Shift+F` to toggle full viewport mode (hides sidebars).

### Themes

Go to **Settings → Appearance** to choose:

- Dark theme (default).
- Light theme.
- System theme (follows OS setting).

### Keyboard Shortcuts

Go to **Settings → Keyboard** to customise shortcuts.

## Document Tabs

Multiple documents are shown as tabs at the top of the viewport. Click a tab to
switch documents. Right-click a tab for:

- **Close**: Close the document.
- **Close Others**: Close all other documents.
- **Close All**: Close all documents.
- **Duplicate**: Duplicate the document.

## Split View

You can split the viewport to view multiple documents side by side:

1. Right-click a document tab.
2. Select **Split Right** or **Split Down**.
3. The viewport splits into two panels.
4. Select a different document for each panel.

## Related Articles

- [Projects](/help/user-guide/projects)
- [CAD Operations](/help/user-guide/cad)
- [Settings](/help/user-guide/settings)

## Media Placeholders

- `workspace-overview.png` — Full workspace layout
- `workspace-viewport.png` — Viewport with camera controls
- `workspace-feature-panel.png` — Feature panel with actions
- `workspace-properties.png` — Properties panel
- `workspace-status-bar.png` — Status bar
- `workspace-split-view.png` — Split viewport
