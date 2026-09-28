# ZylForge — Keyboard Shortcut Matrix (21 September 2026)

## Shortcut Detection System

**Location:** `ApplicationShell.tsx` lines 97-113  
**Detection:** `shortcutFromKeyboardEvent()` in `productRegistry.ts`  
**Dispatch:** `commandByShortcut()` → `dispatchCommand()`  
**Constraint:** Only detects Ctrl/Meta + key combinations. F-keys, Delete, Enter without modifier, Escape are NOT detected.

## Registered Shortcuts (productRegistry.ts)

| Shortcut | Command ID | Action | Handler Location | Status |
|----------|-----------|--------|-----------------|--------|
| Ctrl+N | file.new-project | Navigate /app/projects?zf_action=new | StepViewer (query param) | WORKBENCH |
| Ctrl+O | file.open-project | Navigate workbench?zf_action=open-project | StepViewer (query param) | WORKBENCH |
| Ctrl+S | file.save | Navigate workbench?zf_action=save-project | StepViewer (query param) | WORKBENCH |
| Ctrl+Z | edit.undo | dispatch edit:undo | StepViewer → Tauri IPC | LIVE |
| Ctrl+Y | edit.redo | dispatch edit:redo | StepViewer → Tauri IPC | LIVE |
| Ctrl+X | edit.cut | dispatch edit:cut | **NONE** | **NO HANDLER** |
| Ctrl+C | edit.copy | dispatch edit:copy | **NONE** | **NO HANDLER** |
| Ctrl+V | edit.paste | dispatch edit:paste | **NONE** | **NO HANDLER** |
| Ctrl+A | selection.select-all | dispatch selection:select-all | EngineeringViewport (workbench only) | WORKBENCH ONLY |
| Ctrl+K | go.command-palette | openCommandPalette | ApplicationShell | LIVE |
| Ctrl+? | help.shortcuts | Navigate /help/shortcuts | — | LIVE |

## Shortcuts in KeyboardShortcuts.tsx Help Page vs Reality

| Help Page Shows | Actual Command | Match? |
|----------------|---------------|--------|
| Ctrl+K → Command Palette | Ctrl+K → Command Palette | ✅ |
| Ctrl+S → Save | Ctrl+S → Save | ✅ |
| Ctrl+O → Open | Ctrl+O → Open | ✅ |
| Ctrl+Z → Undo | Ctrl+Z → Undo | ✅ |
| **Ctrl+Shift+Z → Redo** | **Ctrl+Y → Redo** | ❌ MISMATCH |
| F → Fit View | **Not registered** | ❌ NOT IN REGISTRY |
| F11 → Full Screen | **Not registered** | ❌ NOT IN REGISTRY |
| Ctrl+X → Cut | Registered, no handler | ⚠️ MISLEADING |
| Ctrl+C → Copy | Registered, no handler | ⚠️ MISLEADING |
| Ctrl+V → Paste | Registered, no handler | ⚠️ MISLEADING |
| Ctrl+D → Duplicate | **Not registered** | ❌ NOT IN REGISTRY |
| Delete → Delete | **Not registered** | ❌ NOT IN REGISTRY |
| F2 → Rename | **Not registered** | ❌ NOT IN REGISTRY |

## Ctrl+A Text Selection Issue

**Problem:** Ctrl+A does not select text in Help/tutorial articles.

**Root Cause:** ApplicationShell.tsx keyboard handler intercepts ALL Ctrl+key events at the window level (line 112). When Ctrl+A is pressed:
1. `shortcutFromKeyboardEvent()` produces "Ctrl+A"
2. `commandByShortcut("Ctrl+A")` finds the `selection:select-all` command
3. `e.preventDefault()` is called, blocking browser's native select-all
4. The `selection:select-all` command is dispatched
5. No viewport handler is mounted (we're on a Help page)
6. Result: nothing happens, text is not selected

**Impact:** Users cannot select all text in Help articles using Ctrl+A. Copy/paste workflow is broken for help content.

## Shortcut Detection Limitations

`shortcutFromKeyboardEvent()` only detects:
- `ctrlKey` or `metaKey` held
- Builds: "Ctrl" + optional "Shift" + optional "Alt" + key

**Not detected:**
- F-keys (F1-F12) without Ctrl/Meta
- Delete, Backspace without Ctrl/Meta
- Enter/Return without Ctrl/Meta
- Escape (handled separately in menus/palette)
- Arrow keys (handled in palette/menu)

## Recommendations

1. Fix Ctrl+Y as the documented Redo shortcut (or add Ctrl+Shift+Z as an alias)
2. Remove unimplemented shortcuts from KeyboardShortcuts.tsx (F, F11, Ctrl+D, Delete, F2)
3. Fix Ctrl+A to allow text selection in non-viewport contexts (check if viewport handler is mounted before calling preventDefault)
4. Add Ctrl+Shift+Z as a secondary Redo binding in productRegistry
