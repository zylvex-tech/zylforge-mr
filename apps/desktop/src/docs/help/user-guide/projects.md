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

ZylForge creates:

```text
my-project/
├── zylforge.toml          # project manifest
├── documents/
│   └── main.zfdoc         # default document
├── exports/
└── media/
```

## Project Manifest

The `zylforge.toml` file stores project metadata:

```toml
[project]
name = "my-project"
description = "A mounting bracket for a 50mm motor"
author = "Jane Doe"
created = "2026-09-06T14:30:00Z"
tags = ["bracket", "motor", "v2"]

[validation]
constraints = [
  { name = "watertight", expr = "watertight = true" },
  { name = "volume_min", expr = "volume_mm3 >= 50000" },
]
```

## Opening a Project

1. Click **File → Open Project** or press `Ctrl+O`.
2. Navigate to the project folder.
3. Select the `zylforge.toml` file or the project folder.
4. Click **Open**.

ZylForge loads all documents in the project and opens the last active document.

## Recent Projects

The Home screen shows your recent projects. Click a project to open it. Pin a project
to keep it at the top of the list.

## Project Structure

Each project contains:

| Folder/File      | Purpose                                      |
|------------------|----------------------------------------------|
| `zylforge.toml`  | Project manifest and metadata                |
| `documents/`     | Engineering documents (`.zfdoc` files)       |
| `exports/`       | Exported STEP, STL, and other files          |
| `media/`         | Screenshots, renders, and attachments        |

## Importing Projects

### From STEP File

1. Click **File → Import STEP** or press `Ctrl+I`.
2. Select a `.stp` or `.step` file.
3. ZylForge creates a new project with the imported geometry.

### From Folder

1. Click **File → Open Project**.
2. Select a folder containing `zylforge.toml`.
3. ZylForge opens the project.

## Exporting Projects

### Export All Documents

1. Click **File → Export All**.
2. Choose an output directory.
3. ZylForge exports each document as a separate STEP file.

### Export as ZIP

1. Click **File → Export Project as ZIP**.
2. Choose a filename.
3. ZylForge creates a ZIP archive of the entire project.

## Duplicating Projects

1. Click **File → Duplicate Project**.
2. Enter a new name.
3. Click **Duplicate**.

ZylForge copies the entire project folder with a new name.

## Deleting Projects

1. Close the project.
2. Delete the project folder from disk.

ZylForge does not have a built-in delete function to prevent accidental data loss.

## Project Settings

Access project settings through **File → Project Settings**:

- **Name**: The project name.
- **Description**: A brief description.
- **Author**: The project author.
- **Tags**: Free-form tags for organisation.
- **Validation constraints**: Project-wide validation rules.
- **AI settings**: Project-specific AI configuration.

## Version Control

ZylForge projects work naturally with version control:

```bash
cd my-project
git init
git add .
git commit -m "Initial project"
```

The feature history is stored as JSON in `.zfdoc` files, so diffs are human-readable.

## Related Articles

- [Workspace](/help/user-guide/workspace)
- [CAD Operations](/help/user-guide/cad)
- [Settings](/help/user-guide/settings)
- [Collaboration](/help/user-guide/collaboration)

## Media Placeholders

- `projects-new.png` — New project dialog
- `projects-structure.png` — Project folder structure
- `projects-manifest.png` — Project manifest editor
- `projects-recent.png` — Recent projects list
