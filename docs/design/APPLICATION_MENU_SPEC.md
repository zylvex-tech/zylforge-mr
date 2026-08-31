# ZylForge Application Menu Specification

**Date:** 2026-08-16
**Version:** 1.0
**Status:** SCAFFOLDED

---

## Overview

This document specifies the ZylForge application menu architecture, including all top-level menus, commands, routes, keyboard shortcuts, command IDs, permissions, implementation status, and backend dependencies.

## Menu Architecture

ZylForge uses a three-layer navigation system:

1. **Application Menu** — Global commands (File, Edit, Selection, View, Go, Run, Tools, Window, Help)
2. **Product Navigation** — Where you are (Workspace, Projects, Engineering, AI, Education, Collaboration, Immersive, Integrations, Administration)
3. **Contextual Navigation** — What you're doing (Engineering → Project → Model → Geometry → Face → Validation)

## Top-Level Menus

### File Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| file.new-project | New Project | Ctrl+N | /app/projects/new | authenticated | PLANNED | Project Manager |
| file.open-project | Open Project | Ctrl+O | /app/projects/open | authenticated | PLANNED | Project Manager |
| file.open-recent | Open Recent | - | /app/projects/recent | authenticated | PLANNED | Project Manager |
| file.save | Save | Ctrl+S | - | authenticated | PLANNED | Project Manager |
| file.save-as | Save As | Ctrl+Shift+S | - | authenticated | PLANNED | Project Manager |
| file.import | Import | - | /app/files/import | authenticated | PLANNED | File Manager |
| file.export | Export | - | /app/files/export | authenticated | PLANNED | File Manager |
| file.project-settings | Project Settings | - | /app/projects/settings | authenticated | PLANNED | Project Manager |
| file.close-project | Close Project | - | /app/projects/close | authenticated | PLANNED | Project Manager |
| file.close-window | Close Window | Ctrl+W | - | authenticated | PLANNED | Window Manager |
| file.exit | Exit | Ctrl+Q | - | authenticated | PLANNED | Application |

### Edit Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| edit.undo | Undo | Ctrl+Z | - | authenticated | PLANNED | History System |
| edit.redo | Redo | Ctrl+Shift+Z | - | authenticated | PLANNED | History System |
| edit.cut | Cut | Ctrl+X | - | authenticated | PLANNED | Clipboard |
| edit.copy | Copy | Ctrl+C | - | authenticated | PLANNED | Clipboard |
| edit.paste | Paste | Ctrl+V | - | authenticated | PLANNED | Clipboard |
| edit.duplicate | Duplicate | Ctrl+D | - | authenticated | PLANNED | Clipboard |
| edit.delete | Delete | Delete | - | authenticated | PLANNED | Selection System |
| edit.rename | Rename | F2 | - | authenticated | PLANNED | Selection System |
| edit.select-all | Select All | Ctrl+A | - | authenticated | PLANNED | Selection System |
| edit.preferences | Preferences | Ctrl+, | /app/settings | authenticated | PLANNED | Settings |

### Selection Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| selection.select-all | Select All | Ctrl+A | - | authenticated | PLANNED | Selection System |
| selection.select-none | Select None | Ctrl+Shift+A | - | authenticated | PLANNED | Selection System |
| selection.invert | Invert Selection | - | - | authenticated | PLANNED | Selection System |
| selection.similar | Select Similar | - | - | authenticated | PLANNED | Selection System |
| selection.by-type | Select by Type | - | - | authenticated | PLANNED | Selection System |
| selection.by-property | Select by Property | - | - | authenticated | PLANNED | Selection System |
| selection.filters | Selection Filters | - | - | authenticated | PLANNED | Selection System |
| selection.history | Selection History | - | - | authenticated | PLANNED | Selection System |

### View Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| view.workspace | Workspace | - | /app/workspace | authenticated | PLANNED | Workspace |
| view.model-tree | Model Tree | - | - | authenticated | PLANNED | Workspace |
| view.inspector | Inspector | - | - | authenticated | PLANNED | Workspace |
| view.properties | Properties | - | - | authenticated | PLANNED | Workspace |
| view.validation | Validation | - | /app/validation | authenticated | PLANNED | Validation |
| view.ai-assistant | AI Assistant | - | /app/ai/assistant | authenticated | PLANNED | AI |
| view.project-files | Project Files | - | /app/files | authenticated | PLANNED | File Manager |
| view.console | Console / Logs | - | - | authenticated | PLANNED | Logging |
| view.status-bar | Status Bar | - | - | authenticated | PLANNED | UI |
| view.full-screen | Full Screen | F11 | - | authenticated | PLANNED | Window Manager |
| view.zoom-in | Zoom In | Ctrl++ | - | authenticated | PLANNED | Workspace |
| view.zoom-out | Zoom Out | Ctrl+- | - | authenticated | PLANNED | Workspace |
| view.fit-to-view | Fit to View | F | - | authenticated | PLANNED | Workspace |
| view.orientation | View Orientation | - | - | authenticated | PLANNED | Workspace |
| view.panels | Panels | - | - | authenticated | PLANNED | Workspace |

### Go Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| go.command-palette | Command Palette | Ctrl+K | - | authenticated | IMPLEMENTED | Command Palette |
| go.project | Go to Project | - | /app/projects | authenticated | PLANNED | Navigation |
| go.workspace | Go to Workspace | - | /app/workspace | authenticated | PLANNED | Navigation |
| go.engineering | Go to Engineering | - | /app/workspace | authenticated | PLANNED | Navigation |
| go.ai | Go to AI | - | /app/ai/assistant | authenticated | PLANNED | Navigation |
| go.education | Go to Education | - | /app/education | authenticated | PLANNED | Navigation |
| go.collaboration | Go to Collaboration | - | /app/collaboration/teams | authenticated | PLANNED | Navigation |
| go.immersive | Go to Immersive | - | /app/xr | authenticated | PLANNED | Navigation |
| go.integrations | Go to Integrations | - | /app/integrations/mcp | authenticated | PLANNED | Navigation |
| go.administration | Go to Administration | - | /app/institution | authenticated | PLANNED | Navigation |
| go.search | Search | Ctrl+Shift+F | - | authenticated | PLANNED | Search |

### Run Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| run.validate-model | Validate Model | - | /app/validation | authenticated | BACKEND_REQUIRED | Validation Engine |
| run.validate-project | Validate Project | - | /app/validation | authenticated | BACKEND_REQUIRED | Validation Engine |
| run.run-analysis | Run Analysis | - | /app/geometry/analysis | authenticated | BACKEND_REQUIRED | Analysis Engine |
| run.execute-action | Execute Selected Action | - | - | authenticated | BACKEND_REQUIRED | Action System |
| run.run-workflow | Run Workflow | - | - | authenticated | BACKEND_REQUIRED | Workflow Engine |
| run.run-tests | Run Tests | - | - | authenticated | BACKEND_REQUIRED | Test System |
| run.build | Build | - | - | authenticated | BACKEND_REQUIRED | Build System |
| run.refresh | Refresh | - | - | authenticated | PLANNED | UI |
| run.stop | Stop | Esc | - | authenticated | PLANNED | Process Manager |

### Tools Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| tools.ai-assistant | AI Assistant | - | /app/ai/assistant | authenticated | PLANNED | AI |
| tools.engineering | Engineering Tools | - | /app/tools | authenticated | PLANNED | Tools |
| tools.measurement | Measurement | - | /app/geometry/measurement | authenticated | PLANNED | Geometry Engine |
| tools.geometry | Geometry Tools | - | /app/geometry/viewer | authenticated | PLANNED | Geometry Engine |
| tools.validation | Validation Tools | - | /app/validation | authenticated | PLANNED | Validation Engine |
| tools.automation | Automation | - | - | authenticated | PLANNED | Automation |
| tools.plugins | Plugins | - | /app/plugins | authenticated | PLANNED | Plugin System |
| tools.mcp | MCP Connections | - | /app/integrations/mcp | authenticated | PLANNED | MCP |
| tools.integrations | Integrations | - | /app/integrations/mcp | authenticated | PLANNED | Integrations |
| tools.developer | Developer Tools | - | /app/integrations/developer-tools | authenticated | PLANNED | Developer Tools |

### Window Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| window.new-window | New Window | Ctrl+Shift+N | - | authenticated | PLANNED | Window Manager |
| window.projects | Projects | - | /app/projects | authenticated | PLANNED | Navigation |
| window.workspace | Workspace | - | /app/workspace | authenticated | PLANNED | Navigation |
| window.minimize | Minimize | - | - | authenticated | PLANNED | Window Manager |
| window.maximize | Maximize | - | - | authenticated | PLANNED | Window Manager |
| window.reset-layout | Reset Layout | - | - | authenticated | PLANNED | Layout Manager |
| window.save-layout | Save Layout | - | - | authenticated | PLANNED | Layout Manager |
| window.manage-panels | Manage Panels | - | - | authenticated | PLANNED | Layout Manager |

### Help Menu

| Command ID | Label | Shortcut | Route | Permission | Status | Backend Dependency |
|------------|-------|----------|-------|------------|--------|-------------------|
| help.tutorials | Tutorials | - | /help/tutorials | public | SCAFFOLDED | Documentation |
| help.learning-center | Learning Center | - | /help/learning | public | SCAFFOLDED | Documentation |
| help.user-guide | User Guide | - | /help/user-guide | public | SCAFFOLDED | Documentation |
| help.engineering-manuals | Engineering Manuals | - | /help/engineering-manuals | public | SCAFFOLDED | Documentation |
| help.documentation | Documentation | - | /help/documentation | public | SCAFFOLDED | Documentation |
| help.api-docs | API Documentation | - | /help/api-docs | public | SCAFFOLDED | Documentation |
| help.shortcuts | Keyboard Shortcuts | Ctrl+? | /help/shortcuts | public | SCAFFOLDED | Documentation |
| help.commands | Command Reference | - | /help/commands | public | SCAFFOLDED | Documentation |
| help.ai-guide | AI Assistant Guide | - | /help/ai-guide | public | SCAFFOLDED | Documentation |
| help.concepts | Engineering Concepts | - | /help/concepts | public | SCAFFOLDED | Documentation |
| help.education | Education Guide | - | /help/education | public | SCAFFOLDED | Documentation |
| help.whats-new | What's New | - | /help/whats-new | public | SCAFFOLDED | Documentation |
| help.release-notes | Release Notes | - | /help/release-notes | public | SCAFFOLDED | Documentation |
| help.troubleshooting | Troubleshooting | - | /help/troubleshooting | public | SCAFFOLDED | Documentation |
| help.diagnostics | Diagnostics | - | /help/diagnostics | public | SCAFFOLDED | System Info |
| help.report | Report a Problem | - | /help/report | public | SCAFFOLDED | Support |
| help.check-updates | Check for Updates | - | - | public | PLANNED | Update System |
| help.community | Community / Support | - | - | public | PLANNED | External |
| help.about | About ZylForge | - | /help/about | public | SCAFFOLDED | System Info |

## Implementation Status Legend

- **IMPLEMENTED** - Command is fully functional
- **SCAFFOLDED** - UI exists, content is placeholder
- **PLANNED** - Command is planned but not implemented
- **BACKEND_REQUIRED** - Command requires backend connectivity
- **FUTURE** - Command is planned for future release

## Command Registry Architecture

Every command has the following properties:

```typescript
interface Command {
  commandId: string;
  label: string;
  menu: string;
  route?: string;
  shortcut?: string;
  icon?: string;
  permission: 'public' | 'authenticated' | 'admin';
  availability: 'always' | 'contextual';
  handler?: () => void;
  documentationLink?: string;
  status: 'IMPLEMENTED' | 'SCAFFOLDED' | 'PLANNED' | 'BACKEND_REQUIRED' | 'FUTURE';
}
```

This unified command registry allows:
- Menus
- Command Palette
- Keyboard Shortcuts
- AI
- Help
- Tutorials

to share the same command vocabulary.

## Next Steps

1. Implement command handlers for PLANNED commands
2. Connect BACKEND_REQUIRED commands to actual backend services
3. Add content to SCAFFOLDED Help pages
4. Implement keyboard shortcut system
5. Add contextual help integration
6. Implement command palette search
7. Add command history
8. Implement command favorites
