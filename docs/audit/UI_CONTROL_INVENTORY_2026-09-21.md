# ZylForge — UI Control Inventory (21 September 2026)

## Shell Controls (ApplicationShell.tsx)

| ID | Label | Icon | Route | Source | Handler | Backend IPC | Status |
|----|-------|------|-------|--------|---------|-------------|--------|
| S01 | ZylForge brand | SVG mark | /app/engineering | ApplicationShell.tsx:121 | Link navigation | None | LIVE |
| S02 | ProjectSwitcher | workspace icon + ▼ | — | ProjectSwitcher.tsx | Opens WorkspaceSwitcher modal | None | LIVE |
| S03 | MainNavigation | text links | various | MainNavigation.tsx | NavLink routing | None | LIVE |
| S04 | Undo | ↶ | — | ApplicationShell.tsx:131 | dispatchCommand(edit:undo) | edit_undo (Tauri) | LIVE |
| S05 | Redo | ↷ | — | ApplicationShell.tsx:139 | dispatchCommand(edit:redo) | edit_redo (Tauri) | LIVE |
| S06 | ThemeSelector | swatch + label | — | ThemeSelector.tsx | useTheme().setTheme | None (localStorage) | LIVE |
| S07 | ExperienceModeSwitcher | 🌱⚙️🚀 | — | ExperienceModeSwitcher.tsx | useExperience().setExperienceMode | None (localStorage) | LIVE |
| S08 | Notifications | 🔔 | — | Notifications.tsx | useNotifications().setOpen | None (localStorage) | LIVE |
| S09 | Sign in/out | text | /auth/signin | ApplicationShell.tsx:152 | authentication.signOut | None | PARTIAL |
| S10 | ApplicationMenu | File/Edit/... | — | ApplicationMenu.tsx | Command dispatch | Various | LIVE |
| S11 | Context chips | text | — | ApplicationShell.tsx:166-169 | None (display only) | get_kernel_status | LIVE |
| S12 | Window minimize | — | — | ApplicationShell.tsx:172 | windowControl("minimize") | window_control (Tauri) | LIVE |
| S13 | Window maximize | □ | — | ApplicationShell.tsx:173 | windowControl("maximize-toggle") | window_control (Tauri) | LIVE |
| S14 | Window close | ✕ | — | ApplicationShell.tsx:174 | windowControl("close") | window_control (Tauri) | LIVE |
| S15 | AI sidebar toggle | AI / › | — | AIContextSidebar.tsx:87,126 | setAiSidebarCollapsed | None | LIVE |
| S16 | Status bar | text | — | StatusBar.tsx | None (display only) | useAppVersion | LIVE |

## Application Menu Items

| Menu | Item | Shortcut | Action | Status |
|------|------|----------|--------|--------|
| File | New Project | Ctrl+N | Navigate to /app/projects?zf_action=new | LIVE |
| File | Open Project | Ctrl+O | Navigate to workbench?zf_action=open-project | LIVE |
| File | Save | Ctrl+S | Navigate to workbench?zf_action=save-project | LIVE |
| File | Import | — | Navigate to workbench?zf_action=import-step | LIVE |
| File | Export | — | Navigate to workbench?zf_action=export-step | LIVE |
| File | Exit ZylForge | — | window:close | LIVE |
| Edit | Undo | Ctrl+Z | edit:undo | LIVE |
| Edit | Redo | Ctrl+Y | edit:redo | LIVE |
| Edit | Cut | Ctrl+X | edit:cut | **NO HANDLER** |
| Edit | Copy | Ctrl+C | edit:copy | **NO HANDLER** |
| Edit | Paste | Ctrl+V | edit:paste | **NO HANDLER** |
| Selection | Select All | Ctrl+A | selection:select-all | WORKBENCH ONLY |
| Selection | Clear Selection | — | selection:clear | WORKBENCH ONLY |
| Selection | Inspect Selected | — | viewport:inspect-selection | WORKBENCH ONLY |
| View | Reset Camera | — | viewport:reset-camera | WORKBENCH ONLY |
| View | Zoom to Fit | — | viewport:zoom-fit | WORKBENCH ONLY |
| View | Toggle Grid | — | viewport:toggle-grid | WORKBENCH ONLY |
| View | 3D Viewport | — | Navigate to /app/engineering/viewport | LIVE |
| View | AI Engineer Sidebar | — | ui:toggle-ai-sidebar | LIVE |
| View | Status Bar | — | ui:toggle-status-bar | LIVE |
| Go | Command Palette | Ctrl+K | openCommandPalette | LIVE |
| Go | 15 navigation items | — | Navigate | LIVE |
| Run | Plan Operation | — | geometry:plan | WORKBENCH ONLY |
| Run | Approve & Build | — | geometry:approve | WORKBENCH ONLY |
| Run | Discard Plan | — | geometry:discard | WORKBENCH ONLY |
| Run | Export STEP | — | project:export-step | WORKBENCH ONLY |
| Tools | 8 items | — | Navigate or command | LIVE |
| Window | Minimize | — | window:minimize | LIVE |
| Window | Maximize/Restore | — | window:maximize-toggle | LIVE |
| Window | Close Window | — | window:close | LIVE |
| Help | 17 items | Ctrl+? (shortcuts) | Navigate to /help/* | LIVE |

## Command Palette

| Feature | Status |
|---------|--------|
| Open/Close | Ctrl+K / Escape |
| Search filtering | Case-insensitive substring |
| Keyboard navigation | ArrowUp/Down + Enter |
| Mouse selection | Click + hover highlight |
| Command count | ~31 navigate commands |
| Scope | Go + Help menu items only |

## Engineering Workbench (StepViewer) Controls

| ID | Label | Element | Handler | Backend IPC | Status |
|----|-------|---------|---------|-------------|--------|
| W01 | STEP path input | #step-path | — | — | DISPLAY |
| W02 | Load STEP | #load-btn | loadStep() | load_step_file | LIVE |
| W03 | Load Sample | #sample-btn | loadSample() | load_step_file | LIVE |
| W04 | Project path | #project-path | — | — | DISPLAY |
| W05 | Save Project | #save-project-btn | saveProject() | save_project | LIVE |
| W06 | Open Project | #open-project-btn | openProject() | open_project_dialog | LIVE |
| W07 | Parse | #parse-btn | parse STEP | load_step_file | LIVE |
| W08 | Upload | #upload-btn | file upload | — | LIVE |
| W09 | Create prompt | #create-prompt | — | — | INPUT |
| W10 | Create geometry | — | createGeometry() | create_geometry | LIVE |
| W11 | Plan operation | #plan-op-btn | planOp() | plan_geometry_operation | LIVE |
| W12 | Approve op | #approve-op-btn | approveOp() | approve_geometry_operation | LIVE |
| W13 | Discard op | #discard-op-btn | discardOp() | — | LIVE |
| W14 | Export STEP | #export-op-btn | exportStep() | export_step | LIVE |
| W15 | Export IGES | #export-iges-btn | exportIges() | export_iges | LIVE |
| W16 | Voice | #voice-btn | voiceInput() | — | CONDITIONAL |
| W17 | Live | #live-btn | liveSession() | — | DISABLED |
| W18 | Copy report | #copy-report-btn | copyReport() | — | LIVE |
| W19 | Recover | #recover-btn | recoverSnapshot() | — | LIVE |
| W20 | Dismiss recovery | #dismiss-recover-btn | — | — | LIVE |

## AI Context Sidebar Controls

| ID | Label | Handler | Status |
|----|-------|---------|--------|
| A01 | Toggle open/collapsed | onToggle | LIVE |
| A02 | Ask about this | focusComposer | LIVE |
| A03 | Inspect selection | — | **DISABLED (stub)** |
| A04 | Generate report | — | **DISABLED (stub)** |
| A05 | Plan workflow | — | **DISABLED (stub)** |
| A06 | Send message | submitPrompt → chat.sendStreaming | LIVE |
| A07 | Voice section | — | **DISABLED (unavailable)** |

## Learn Controls

| ID | Label | Route | Status |
|----|-------|-------|--------|
| L01 | Path cards | /app/learn/path/:slug | LIVE |
| L02 | Lesson renderer | /app/learn/lesson/:id | LIVE |
| L03 | Progress tracking | localStorage | LIVE |
| L04 | "Open in Engineering" | — | NOT WIRED (SLICE L3) |
