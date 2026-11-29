# ZylForge — Production Priority Backlog (21 September 2026)

## P0: Security / Data Loss / Unsafe Engineering / Credential Exposure / Build Blocker

**Count: 0**

No P0 issues identified in this audit.

---

## P1: Required Production / Broken Core / Misleading / Major AI Defect / Material Documentation Mislead

**Count: 5**

### P1-1: Cut/Copy/Paste Commands Registered as LIVE But Have No Handler
- **File:** `productRegistry.ts` lines 38-40
- **Problem:** Menu shows Cut (Ctrl+X), Copy (Ctrl+C), Paste (Ctrl+V) as available commands with LIVE status. No component mounts a handler for `edit:cut`, `edit:copy`, or `edit:paste`. Commands silently no-op.
- **Impact:** Users expect clipboard operations to work. Menu欺骗 is worse than a missing menu item.
- **Fix:** Either implement handlers or change status to "PLANNED" / "BLOCKED" and disable menu items.

### P1-2: AI Context Sidebar Provides Only Route Name, Not Engineering Context
- **File:** `AIContextSidebar.tsx` line 131
- **Problem:** The "Current context" section always shows:
  - Workspace: "Local engineering workspace" (hard-coded)
  - Selection: "None selected" (hard-coded)
  - Validation: "Awaiting model" (state-dependent but not geometry-aware)
- **Impact:** Users reasonably expect the AI to know their current geometry, selection, and project state. The sidebar appears to show context but is lying.
- **Fix:** Wire loadedShapeStore, ViewportSelection, and project state into the sidebar context. At minimum, remove the hard-coded "None selected" and show actual selection state.

### P1-3: Keyboard Shortcuts Help Page Shows Incorrect Shortcuts
- **File:** `KeyboardShortcuts.tsx`
- **Problem:** Redo is listed as Ctrl+Shift+Z but the actual binding is Ctrl+Y. Several shortcuts (F, F11, Ctrl+D, Delete, F2) are listed as PLANNED but are not in the command registry at all.
- **Impact:** Users following the help page will press wrong keys.
- **Fix:** Update help page to match actual productRegistry bindings. Remove entries that don't exist.

### P1-4: Help Tutorial Media is 100% Placeholder
- **File:** `docs/help/tutorials/first-project.md` and 20+ other articles
- **Problem:** 34+ image references across help articles, zero images exist. First-project tutorial references 8+ screenshots that are completely absent.
- **Impact:** Users following tutorials see broken image references. The most important tutorial (first project) is severely degraded.
- **Fix:** Either capture real screenshots from the desktop app or remove the MEDIA PLACEHOLDER lines that expose internal development state.

### P1-5: Ctrl+A Blocked in Help/Tutorial Text Context
- **File:** `ApplicationShell.tsx` lines 97-113
- **Problem:** Shell keyboard handler intercepts ALL Ctrl+key events globally. Ctrl+A triggers `selection:select-all` (viewport command) instead of browser's native select-all. In Help articles, no viewport handler is mounted, so Ctrl+A does nothing — and native text selection is blocked.
- **Impact:** Users cannot select all text in Help articles. Copy/paste workflow is broken for documentation.
- **Fix:** Check if a viewport handler is mounted before calling `e.preventDefault()`. Or handle Ctrl+A contextually: viewport when mounted, native when not.

---

## P2: Reliability / UX / Accessibility / Integration / Performance / Maintainability

**Count: 8**

### P2-1: Duplicate Engineering Routes
- `/app/engineering/cad`, `/app/engineering/geometry`, `/app/engineering/validation` all render the same `EngineeringCommandCenter` as `/app/engineering`. Confusing navigation.

### P2-2: Duplicate AI Routes
- `/app/ai/assistant`, `/app/ai/agents`, `/app/ai/models` all render identical `AiEngineerRoute`. No differentiated content.

### P2-3: About Page Shows "Kernel Version: NOT TESTED"
- Should query `get_kernel_status` and display the actual kernel version.

### P2-4: Collaboration Screen Has No Configurable Backend
- Shows "not connected" with no way to configure a signaling server.

### P2-5: XR Screen Content Unknown
- Route exists but screen content/functionality is unclear.

### P2-6: No Test Coverage for Critical UI Paths
- ApplicationShell keyboard handling, Settings persistence, Learn content rendering have no dedicated tests.

### P2-7: Voice Section Always Shows "Unavailable"
- Should be hidden when no speech provider is configured, or show configuration path.

### P2-8: No "Save As" Workflow
- Standard engineering operation not implemented despite being expected.

---

## P3: Polish

**Count: 5**

### P3-1: ExperienceModeSwitcher Uses Emoji Icons
- 🌱⚙️🚀 inconsistent with engineering UI design language.

### P3-2: StatusBar Shows "Tauri 2.0" Hard-Coded
- Should show actual Tauri version from runtime.

### P3-3: Brand Mark SVG Has Empty Alt Text
- `alt=""` on the ZylForge mark — should have descriptive alt text.

### P3-4: No Loading States for Help Article Content
- MarkdownHelpPanel loads articles async but shows no loading indicator.

### P3-5: Notification Popover Has No Animation
- Opens/closes abruptly without transition.

---

## P4: Optional / Future

**Count: 3**

### P4-1: Searchable Shortcut Overlay
- Currently a static help page. Could be a searchable overlay accessible from any screen.

### P4-2: Generate Shortcut Reference from Command Registry
- Currently two separate sources: productRegistry and KeyboardShortcuts.tsx. Could be single-source.

### P4-3: Canonical Media Architecture
- Shared documentation/media source for desktop Help, docs.zylforge.com, Learn, and website.

---

## Implementation Order (Dependency + Impact)

| Order | Item | Dependency | Impact |
|-------|------|-----------|--------|
| 1 | P1-1: Fix Cut/Copy/Paste status | None | High (menu integrity) |
| 2 | P1-3: Fix shortcuts help page | None | High (documentation accuracy) |
| 3 | P1-5: Fix Ctrl+A in help context | None | High (text selection) |
| 4 | P1-2: Wire AI context | loadedShapeStore integration | High (AI trust) |
| 5 | P1-4: Remove/capture help media | Desktop runtime needed | High (tutorial usability) |
| 6 | P2-3: Fix About kernel version | get_kernel_status IPC | Medium |
| 7 | P2-8: Implement Save As | Project lifecycle extension | Medium |
| 8 | P2-6: Add missing tests | None | Medium |
| 9 | P2-1/P2-2: Clean duplicate routes | None | Low |
| 10 | P3-*: Polish items | None | Low |

---

## Reconciliation — 2026-11-29

Every P1/P2 finding was re-checked against the tree. The audit is a dated
snapshot; this section records what the code does now. "Resolved" means the
finding's stated defect is no longer present at source level and a targeted
test or direct inspection covers it. Installed-GUI verification is called out
separately where it is still outstanding.

| Item | Status | Evidence |
|------|--------|----------|
| P1-1 Cut/Copy/Paste LIVE with no handler | Resolved | `productRegistry.ts` now marks `edit.cut`/`edit.copy`/`edit.paste` as `PLANNED`; `ApplicationShell.tsx` only calls `preventDefault()` when `shouldInterceptAction()` finds a mounted handler, so the platform clipboard keeps working. |
| P1-2 AI context hard-coded | Resolved | `AIContextSidebar.tsx` reads the workspace provider, the shared `useViewportStore` selection, and the loaded shape's measured validity/watertightness. `AIContextSidebar.test.tsx` guards the old strings and the live rows. |
| P1-3 Shortcuts help page drift | Resolved | `KeyboardShortcuts.tsx` derives application rows from `PRODUCT_COMMANDS`; only the non-registry text-size and viewport controls are listed separately. `KeyboardShortcuts.test.tsx` covers the derivation. |
| P1-4 Help tutorial media placeholders | Resolved | No `MEDIA PLACEHOLDER` marker or article image reference remains under `apps/desktop/src/docs/help/`. |
| P1-5 Ctrl+A blocked in help text | Resolved | The shell's `shouldInterceptAction()` guard leaves the native Ctrl+A/C/X/V behaviour when no viewport handler is mounted. |
| P2-1 Duplicate engineering routes | Resolved | `App.tsx` redirects `engineering/cad`, `engineering/geometry` and `engineering/validation` to `/app/engineering` instead of rendering a second Command Center. |
| P2-2 Duplicate AI routes | Resolved | `App.tsx` redirects `ai/assistant`, `ai/agents` and `ai/models` to `/app/ai`. |
| P2-3 About kernel "NOT TESTED" | Resolved | `About.tsx` calls `get_kernel_status` and renders the returned status; the browser build states that no kernel exists rather than "NOT TESTED". |
| P2-4 Collaboration has no backend path | Superseded | `CollaborationScreen` is now an honest local surface (team spaces + `.zylforge.json` bundle export) and no longer claims a network backend. A real signaling service remains future work and is not advertised. |
| P2-5 XR content unknown | Resolved | `XrScreen` renders the loaded OCCT shape in a fullscreen WebGL viewport and states that there is no VR/AR hardware integration. |
| P2-6 Critical UI tests missing | Resolved | Settings (`domain/settings.test.ts`), help rendering (`LearningCenter`, `LearningPathPage`, `HelpArticlePage`), menus/registry, and now `ApplicationShell.test.tsx` (palette toggle, Ctrl+S save, route shortcuts, and the Ctrl+A handler guard) are covered. |
| P2-7 Voice always "Unavailable" | Resolved | `AIContextSidebar` renders the Voice section only when the capability report says speech-to-text is available; otherwise the dead block is hidden. |
| P2-8 No Save As workflow | Resolved | `projectSave.ts` exposes one authoritative save with a `saveAs` mode; `StepViewer` registers the native-dialog implementation; File → Save As and the toolbar button both call it. `projectSaveAs.test.ts` and `ApplicationMenu.test.tsx` cover the contract. Installed-GUI Save As is still not re-verified in a rebuilt installer. |
