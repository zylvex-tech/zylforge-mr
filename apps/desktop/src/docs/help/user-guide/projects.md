# Projects

This guide covers project management in ZylForge: creating, organising, importing,
and exporting projects.

## Overview

A ZylForge project is a container for one or more engineering documents. Each project
is stored as a folder on disk with a standard structure. Projects are portable — you
can copy, move, or share them like any folder.

## Creating a Project

1. Click **File → New Project** or press `Ctrl+N`.
2. Enter a project name (lowercase-kebab-case recommended).
3. Choose a save location.
4. Click **Create**.

ZylForge creates a single project file:

```text
my-project.zylforge.json     # the project document (schema_version 2)
```

## Project Document

The `.zylforge.json` file is the project — an atomic, backup-guarded JSON
envelope:

```json
{
  "schema_version": 2,
  "project_id": "…",
  "project_name": "my-project",
  "application": "ZylForge Desktop",
  "application_version": "0.1.0",
  "created_at": "2026-09-06T14:30:00.000Z",
  "modified_at": "2026-09-06T14:30:00.000Z",
  "native_model": { },
  "model_fingerprint": "…",
  "viewport": { "camera": "isometric", "zoom": 1 },
  "history": [],
  "measurements": [],
  "validation": []
}
```

Writes are atomic (`.tmp` + rename) with a `.bak` fallback; recovery copies land
in a `recovery/` directory as `<project_id>.recovery.json`.

## Opening a Project

1. Click **File → Open Project** or press `Ctrl+O`.
2. Navigate to the project file (`*.zylforge.json`).
3. Click **Open**.

ZylForge loads the project document and restores the model, viewport, history,
measurements, and validation records.

## Recent Projects

The Home screen shows your recent projects. Click a project to open it. Pin a project
to keep it at the top of the list.

## Project Structure

Each project is one file:

| File                      | Purpose                                     |
|---------------------------|---------------------------------------------|
| `*.zylforge.json`         | The project document (model + state)        |
| `recovery/*.recovery.json`| Automatic recovery copies                   |
| `recent-projects.json`    | Home-screen list of recently opened projects|

Exports (STEP, STL, …) are written where you choose in the Export Center.

## Importing Projects

### From STEP File

1. Click **File → Import STEP** or press `Ctrl+I`.
2. Select a `.stp` or `.step` file.
3. ZylForge creates a new project with the imported geometry.

### From Folder

1. Click **File → Open Project**.
2. Select a `*.zylforge.json` project file.
3. ZylForge opens the project.

## Exporting Projects

### Export All

1. Click **File → Export All**.
2. Choose an output directory.
3. ZylForge exports the project's geometry to STEP.

### Export as ZIP

1. Click **File → Export Project as ZIP**.
2. Choose a filename.
3. ZylForge creates a ZIP archive of the entire project.

## Duplicating Projects

1. Click **File → Duplicate Project**.
2. Enter a new name.
3. Click **Duplicate**.

ZylForge copies the project file with a new name.

## Deleting Projects

1. Close the project.
2. Delete the `.zylforge.json` file from disk.

ZylForge does not have a built-in delete function to prevent accidental data loss.

## Project Settings

Access project settings through **File → Project Settings**:

- **Name**: The project name (`project_name` in the project document).

Projects have no separate description/author/tags fields or project-wide
constraint file — authored validation constraints are composed in-app and
persisted as a constraint set bound to the geometry fingerprint (see
[Validation](/help/user-guide/validation)).

## Version Control

ZylForge projects work naturally with version control:

```bash
cd my-project
git init
git add .
git commit -m "Initial project"
```

The feature history is stored as JSON in the project file, so diffs are
human-readable.

## Related Articles

- [Workspace](/help/user-guide/workspace)
- [CAD Operations](/help/user-guide/cad)
- [Settings](/help/user-guide/settings)
- [Collaboration](/help/user-guide/collaboration)
