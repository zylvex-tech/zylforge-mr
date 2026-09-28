# ZylForge — Command Wiring Matrix (21 September 2026)

## Command Bus Architecture

```
UI Trigger (Menu/Shortcut/Palette)
  → commandByShortcut() / commandsForMenu()
  → dispatchCommand(event)
  → CommandBus.emit(event)
  → Registered listener(s) fire
  → [Optional] Tauri IPC invoke()
  → [Optional] UI state update
```

## Complete Command Kind Wiring

| Command Kind | Registered Handler Location | Tauri IPC | UI Effect | Test |
|-------------|---------------------------|-----------|-----------|------|
| viewport:reset-camera | EngineeringViewport.tsx (workbench) | — | Camera reset | StepViewer.test |
| viewport:zoom-fit | EngineeringViewport.tsx (workbench) | — | Camera fit | StepViewer.test |
| viewport:toggle-grid | EngineeringViewport.tsx (workbench) | — | Grid toggle | StepViewer.test |
| viewport:inspect-selection | EngineeringViewport.tsx (workbench) | — | Selection panel | StepViewer.test |
| selection:select-all | EngineeringViewport.tsx (workbench) | — | Select all faces | StepViewer.test |
| selection:clear | EngineeringViewport.tsx (workbench) | — | Clear selection | StepViewer.test |
| edit:undo | StepViewer.tsx (workbench) | undo | Undo last op | StepViewer.test |
| edit:redo | StepViewer.tsx (workbench) | redo | Redo last op | StepViewer.test |
| edit:cut | **NONE** | — | **NO EFFECT** | **NO TEST** |
| edit:copy | **NONE** | — | **NO EFFECT** | **NO TEST** |
| edit:paste | **NONE** | — | **NO EFFECT** | **NO TEST** |
| project:new | StepViewer.tsx (via query param) | — | Navigate + new | StepViewer.test |
| project:open | StepViewer.tsx (via query param) | open_project_dialog | File dialog | StepViewer.test |
| project:save | StepViewer.tsx (via query param) | save_project | Save to disk | StepViewer.test |
| project:import-step | StepViewer.tsx (via query param) | load_step_file | Load STEP | StepViewer.test |
| project:export-step | StepViewer.tsx (workbench) | export_step | Export STEP | StepViewer.test |
| geometry:plan | StepViewer.tsx (workbench) | plan_geometry_operation | Plan display | StepViewer.test |
| geometry:approve | StepViewer.tsx (workbench) | approve_geometry_operation | Execute plan | StepViewer.test |
| geometry:discard | StepViewer.tsx (workbench) | — | Clear plan | StepViewer.test |
| geometry:execute | StepViewer.tsx (workbench) | execute_geometry_operation | Execute | StepViewer.test |
| ui:toggle-ai-sidebar | ApplicationShell.tsx:82 | — | Sidebar toggle | — |
| ui:toggle-status-bar | ApplicationShell.tsx:83 | — | Status bar toggle | — |
| ui:toggle-notifications | ApplicationShell.tsx:84 | — | Notifications toggle | — |
| ui:toggle-command-palette | ApplicationShell.tsx:85 | — | Palette toggle | CommandPalette.test |
| window:minimize | ApplicationShell.tsx:86 | window_control | Minimize | — |
| window:maximize-toggle | ApplicationShell.tsx:87 | window_control | Maximize/restore | — |
| window:close | ApplicationShell.tsx:88 | window_control | Close window | — |

## Handler Registration Map

| Component | Commands Honored | Mount/Unmount |
|-----------|-----------------|---------------|
| ApplicationShell | ui:toggle-*, window:* | useEffect mount/unmount |
| StepViewer | edit:undo/redo, project:*, geometry:*, selection:*, viewport:* | useEffect in DOMContentLoaded-like pattern |
| EngineeringViewport | viewport:*, selection:* | useEffect |

## Wiring Issues

1. **edit:cut, edit:copy, edit:paste** — Registered in productRegistry as LIVE, dispatched through commandBus, but NO component mounts a handler. Menu items show as available. **MISLEADING.**

2. **geometry:execute** — Registered in commandBus but not in productRegistry menu items. Backend IPC exists. **ORPHANED from UI menus.**

3. **Project lifecycle** — New/Open/Save/Import all work through query parameter navigation (`?zf_action=save-project`) rather than direct command dispatch. This is a URL-based state machine, not command-driven. Works but fragile.

4. **Viewport commands** — Only active when StepViewer/EngineeringViewport is mounted. Menu correctly disables these when no handler is present (via handlerCounts).
