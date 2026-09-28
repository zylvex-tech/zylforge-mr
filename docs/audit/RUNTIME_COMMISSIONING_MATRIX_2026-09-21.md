# ZylForge — Runtime Commissioning Matrix (21 September 2026)

## Environment
- **Audit environment:** Headless (no desktop app runtime available)
- **Runtime verification:** NOT YET VERIFIED for all items (requires Tauri desktop app launch)
- **Browser preview:** Available for UI rendering; kernel/IPC unavailable

## Commissioning Matrix

| Workflow | Code Status | IPC Registered | UI Wired | Tests | Runtime | Notes |
|----------|------------|----------------|----------|-------|---------|-------|
| **Application startup** | IMPLEMENTED | get_kernel_status | DesktopBootRedirect | DesktopBootRedirect.test | NOT VERIFIED | Cold boot → workbench |
| **New Project** | IMPLEMENTED | — | Navigate + query param | StepViewer.test | NOT VERIFIED | /app/projects?zf_action=new |
| **Open Project** | IMPLEMENTED | open_project_dialog | Query param handler | StepViewer.test | NOT VERIFIED | File dialog → load |
| **Save** | IMPLEMENTED | save_project | Query param handler | StepViewer.test | NOT VERIFIED | Save to disk |
| **Save As** | NOT IMPLEMENTED | — | — | — | NOT VERIFIED | No Save As workflow |
| **STEP import** | LIVE | load_step_file | #load-btn | StepViewer.test | NOT VERIFIED | Real OCCT parsing |
| **STEP export** | LIVE | export_step | #export-op-btn | StepViewer.test | NOT VERIFIED | Real OCCT export |
| **IGES import** | PARTIAL | — | Upload only | — | NOT VERIFIED | No IGES import IPC |
| **IGES export** | LIVE | export_iges | #export-iges-btn | StepViewer.test | NOT VERIFIED | Real OCCT export |
| **Native geometry creation** | LIVE | create_geometry | #create-prompt | StepViewer.test | NOT VERIFIED | Plan → approve → execute |
| **Selection** | LIVE | — | ViewportSelection | geometry-contract.test | NOT VERIFIED | Face/edge/body selection |
| **Selection persistence** | LIVE | — | save_project | geometry-contract.test | NOT VERIFIED | TShape + geometric key |
| **Measurements** | LIVE | get_measurements | MeasurementPanel | MeasurementPanel.test | NOT VERIFIED | Distance/area/volume |
| **Fillet** | LIVE | create_geometry | ModellingPanel | ModellingPanel.test | NOT VERIFIED | Real OCCT fillet |
| **Boolean** | LIVE | create_geometry | ModellingPanel | ModellingPanel.test | NOT VERIFIED | Union/subtract/intersect |
| **Chamfer** | LIVE | create_geometry | ModellingPanel | ModellingPanel.test | NOT VERIFIED | Real OCCT chamfer |
| **Loft** | LIVE | create_geometry | ModellingPanel | — | NOT VERIFIED | Real OCCT loft |
| **Sweep** | LIVE | create_geometry | ModellingPanel | — | NOT VERIFIED | Real OCCT sweep |
| **Revolve** | LIVE | create_geometry | ModellingPanel | — | NOT VERIFIED | Real OCCT revolve |
| **Undo/Redo** | LIVE | undo/redo | Shell buttons | StepViewer.test | NOT VERIFIED | Tauri IPC undo stack |
| **FEA** | PARTIAL | fea_mesh | FeaPanel | FeaPanel.test | NOT VERIFIED | CG solver has bending failures |
| **CAM** | PARTIAL | cam_* | CamPanel | CamPanel.test | NOT VERIFIED | ProfileFromGeometry implemented |
| **Assembly** | PARTIAL | assembly_* | AssemblyScreen | — | NOT VERIFIED | Basic constraints only |
| **AI chat** | PARTIAL | ai_chat_stream_start | AIContextSidebar | AIContextSidebar.test | NOT VERIFIED | Route-only context |
| **AI page context** | PARTIAL | — | AIContextSidebar | — | NOT VERIFIED | Route name only |
| **AI geometry proposal** | IMPLEMENTED | plan_geometry_operation | StepViewer | StepViewer.test | NOT VERIFIED | Plan → approve pipeline |
| **AI approval** | LIVE | approve_geometry_operation | StepViewer | StepViewer.test | NOT VERIFIED | Geometry gate |
| **Learn** | IMPLEMENTED | — | LearnHome/LessonView | — | NOT VERIFIED | 3 routes, content present |
| **Help** | IMPLEMENTED | — | MarkdownHelpPanel | HelpArticlePage.test | NOT VERIFIED | ~100 articles, media absent |
| **Collaboration** | STUB | — | CollaborationPanel | — | NOT VERIFIED | WebRTC, no signaling |
| **Settings** | LIVE | — | SettingsScreen | — | NOT VERIFIED | Full form controls |
| **Themes** | LIVE | — | ThemeSelector | theme.test.tsx | NOT VERIFIED | 6 themes, all functional |
| **Guided/Professional** | FUNCTIONAL | — | ExperienceModeSwitcher | — | NOT VERIFIED | Presentation only |
| **Window controls** | LIVE | window_control | Shell buttons | — | NOT VERIFIED | Tauri IPC |
| **Keyboard shortcuts** | PARTIAL | — | ApplicationShell | CommandPalette.test | NOT VERIFIED | Core work; doc mismatch |
| **Notifications** | LIVE | — | Notifications.tsx | — | NOT VERIFIED | localStorage persistence |
| **Command palette** | LIVE | — | CommandPalette.tsx | CommandPalette.test | NOT VERIFIED | Search + keyboard nav |
| **Project recovery** | IMPLEMENTED | write/read_recovery_snapshot | StepViewer | — | NOT VERIFIED | Native recovery snapshots |
| **File drag-drop** | IMPLEMENTED | — | StepViewer drop zone | — | NOT VERIFIED | STEP file drop |

## Summary

| Status | Count |
|--------|-------|
| LIVE (code + IPC + UI) | 18 |
| IMPLEMENTED (code present) | 8 |
| PARTIAL (partially working) | 6 |
| STUB (placeholder) | 1 |
| NOT IMPLEMENTED | 1 |
| NOT YET VERIFIED (runtime) | **ALL** |

**Critical note:** No item can be marked RUNTIME-VERIFIED without desktop app launch evidence. All status claims above are based on code analysis only.
