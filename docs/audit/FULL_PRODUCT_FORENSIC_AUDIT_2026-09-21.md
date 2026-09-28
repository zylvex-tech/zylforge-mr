# ZylForge Engineering OS — Complete Product Forensic Audit

**Date:** 21 September 2026  
**Auditor:** ZylForge Forensic Audit System  
**Repository HEAD:** `49c5abebee5f5b58988e8c998eeb3cf60d507783`  
**Branch:** `main`  
**Dirty state:** 1 modified file (Cargo.toml — cosmetic CRLF), untracked website + media files. All pre-existing; no uncommitted production changes.

---

## A. REPOSITORY STATE

```
HEAD:       49c5abe (feat(learn): ZylForge Learn architecture + Mechanical Design Foundations)
Branch:     main
Ahead of:   origin/main by 2 commits (3fd2ab1 + 49c5abe — NOT pushed)
Modified:   apps/desktop/src-tauri/Cargo.toml (cosmetic CRLF diff)
Untracked:  apps/web/ (website components), media/REAL_PRODUCT/ (empty capture log)
```

**Audit baseline:** HEAD `49c5abe`.

---

## B. APPLICATION ARCHITECTURE OVERVIEW

ZylForge Engineering OS is a Tauri 2.0 desktop application (Rust backend + React/Vite frontend) with an optional browser preview mode.

### Tech Stack
- **Shell:** Tauri 2.0 (Rust + WebView2 on Windows)
- **Frontend:** React 18, TypeScript, Vite, react-router-dom (HashRouter)
- **Backend crates:** `kernel` (OCCT 8.0.0 via cadrum 0.8.16), `step-parser`, `fea`, `sync`
- **State management:** Zustand stores (commandBus, chatStore, notifications, providerConfig, workspace, experience, theme)
- **Persistence:** localStorage (frontend), Tauri IPC → native file system (backend)

### Provider Stack (outermost → innermost)
```
ThemeProvider → AuthenticationProvider → IntentProvider → WorkspaceProvider
→ ExperienceProvider → CapabilityProvider → RoleProvider → GuestDataProvider
→ InstitutionalContextProvider → Routes
```

### Boot Flow
1. Desktop: Cold-boot → `DesktopBootRedirect` → `/app/engineering/workbench`
2. Browser: `/` → redirect to `/app/engineering/workbench`

---

## C. COMPLETE ROUTE INVENTORY

### Total Routes: 73

| Category | Route Count | Notes |
|----------|-------------|-------|
| Auth | 5 | signin, signup, forgot-password, sso, verify-email |
| Onboarding | 1 | /welcome |
| Help | 18 + 12 topic = 30 | Landing + topic sub-routes |
| Engineering | 16 | Command center, workbench, evaluation, decisions, etc. |
| AI | 4 | /ai, /ai/assistant, /ai/agents, /ai/models |
| Education | 6 + dynamic | 6 explicit + dynamic registry routes |
| Learn | 3 | New ZylForge Learn architecture |
| Domain | 12 | Workspace, projects, collaboration, XR, integrations, admin, settings |
| Fallback | 1 | NotFoundPage |
| **Total** | **~73** | |

### Route Graph

```
/ ──────────────────→ /app/engineering/workbench (redirect)

/auth/signin
/auth/signup
/auth/forgot-password
/auth/sso
/auth/verify-email

/welcome

/help ───────────────→ Tutorials (index)
  /help/tutorials ────→ Tutorials
  /help/learning ─────→ LearningCenter
  /help/learning/:topic → LearningPathPage
  /help/user-guide ───→ UserGuide
  /help/manuals ──────→ EngineeringManuals
  /help/documentation → Documentation
  /help/api ──────────→ ApiDocs
  /help/shortcuts ────→ KeyboardShortcuts
  /help/commands ─────→ CommandReference
  /help/ai-guide ─────→ AiGuide
  /help/concepts ─────→ EngineeringConcepts
  /help/education ────→ EducationGuide
  /help/whats-new ────→ WhatsNew
  /help/release-notes → ReleaseNotes
  /help/troubleshooting → Troubleshooting
  /help/diagnostics ──→ Diagnostics
  /help/report ───────→ ReportProblem
  /help/about ────────→ About
  + 12 topic sub-routes (HelpArticlePage)

/app ────────────────→ Redirect to /app/workspace
  /app/workspace ─────→ WorkspaceScreen
  /app/projects ──────→ ProjectsScreen
  /app/engineering ───→ EngineeringCommandCenter
  /app/engineering/workbench → StepViewer (autoLoadSample)
  /app/engineering/evaluation → ConstraintEvaluationScreen
  /app/engineering/decisions → DecisionWorkspaceScreen
  /app/engineering/modelling → ModellingScreen
  /app/engineering/sketch → SketchScreen
  /app/engineering/release → ReleaseCertificateScreen
  /app/engineering/cad → EngineeringCommandCenter (alias)
  /app/engineering/geometry → EngineeringCommandCenter (alias)
  /app/engineering/validation → EngineeringCommandCenter (alias)
  /app/engineering/analysis → FeaScreen
  /app/engineering/manufacturing → CamScreen
  /app/engineering/production → ManufacturingScreen
  /app/engineering/package → EngineeringPackageScreen
  /app/engineering/materials → MaterialsScreen
  /app/engineering/machines → MachinesScreen
  /app/engineering/standards → StandardsScreen
  /app/engineering/assembly → AssemblyScreen
  /app/engineering/viewport → ViewportScreen
  /app/ai ─────────────→ AiEngineerRoute
  /app/ai/assistant ───→ AiEngineerRoute (alias)
  /app/ai/agents ──────→ AiEngineerRoute (alias)
  /app/ai/models ──────→ AiEngineerRoute (alias)
  /app/education ──────→ LearningExperience
  /app/education/modules → ModuleLibrary
  /app/education/modules/:moduleId → ModulePlayer
  /app/education/engineering → EducationScreen
  /app/education/student → EducationScreen
  /app/education/lecturer → EducationScreen
  /app/education/lecturer/submission-review → SubmissionReviewScreen
  /app/learn ──────────→ LearnHome
  /app/learn/path/:pathSlug → LearnPathView
  /app/learn/lesson/:lessonId → LearnLessonView
  + dynamic education routes (EDUCATION_SCREENS registry)
  + dynamic institution routes
  /app/institution ────→ InstitutionScreen
  /app/collaboration ──→ CollaborationScreen
  /app/collaboration/teams → CollaborationScreen (alias)
  /app/xr ─────────────→ XrScreen
  /app/integrations ───→ IntegrationsScreen
  /app/integrations/mcp → IntegrationsScreen (alias)
  /app/admin ──────────→ AdministrationScreen
  /app/settings ───────→ SettingsScreen

* ────────────────────→ NotFoundPage
```

### Dead/Duplicate Routes
- `/app/engineering/cad`, `/app/engineering/geometry`, `/app/engineering/validation` → all alias to `EngineeringCommandCenter` (same as `/app/engineering`). Not dead but confusing — three routes with identical content.
- `/app/ai/assistant`, `/app/ai/agents`, `/app/ai/models` → all alias to `AiEngineerRoute`. No differentiated content.
- `/app/collaboration/teams` → alias to `CollaborationScreen`. No differentiated content.
- `/app/integrations/mcp` → alias to `IntegrationsScreen`. No differentiated content.

---

## D. TOTAL CONTROLS COUNT

### Top-Level Shell Controls: 14
1. ZylForge brand link (→ /app/engineering)
2. ProjectSwitcher (workspace dropdown)
3. MainNavigation (primary nav links)
4. Undo button
5. Redo button
6. ThemeSelector (6-theme dropdown)
7. ExperienceModeSwitcher (guided/professional/expert)
8. Notifications bell
9. Sign in / Sign out button
10. ApplicationMenu (File/Edit/Selection/View/Go/Run/Tools/Window/Help)
11. Context chips (Kernel, Units, Workspace)
12. Window controls group (Minimize, Maximize, Close)
13. AI Context Sidebar toggle
14. Status Bar

### Application Menu Items: 57
- File: 6 (New, Open, Save, Import, Export, Exit)
- Edit: 5 (Undo, Redo, Cut, Copy, Paste)
- Selection: 3 (Select All, Clear, Inspect)
- View: 6 (Reset Camera, Zoom Fit, Toggle Grid, 3D Viewport, AI Sidebar, Status Bar)
- Go: 16 (Command Palette + 15 navigation destinations)
- Run: 4 (Plan, Approve, Discard, Export STEP)
- Tools: 8 (Materials, Machines, Standards, Measure, Modelling, Sketch, Release, Production)
- Window: 3 (Minimize, Maximize, Close)
- Help: 17 (Tutorials, Learning, User Guide, etc.)
- **Total menu items: 68** (but 11 are the primary nav items)

### Command Palette Entries: ~31 navigate-type commands

### Engineering Workbench (StepViewer) Controls: 40+
- Load STEP, Sample, Save Project, Open Project
- Parse, Upload, Voice, Live buttons
- Create geometry prompt input + Create button
- Plan/Approve/Discard operation buttons
- Export STEP/IGES buttons
- Recovery banner (recover/dismiss)
- Changed project banner (load/dismiss)
- Geometry/Intent badges, log, confidence meter

### Total Estimated Interactive Controls: ~150+

---

## E. COMMAND AND BUTTON TRACE

### Command Bus Architecture
- **CommandBus:** Central Zustand store, tracks handler counts per command kind
- **32 command kinds** defined in `CommandEvent` type
- **Handler registration:** Components mount/unmount handlers via `onCommand()`
- **Menu gating:** ApplicationMenu checks `handlerCounts` to disable unavailable commands
- **Dispatch returns boolean:** Callers know if a handler was found

### Command Flow (example: Ctrl+K)
```
KeyboardEvent → shortcutFromKeyboardEvent() → commandByShortcut("Ctrl+K")
→ command { id: "go.command-palette", action: { kind: "openCommandPalette" } }
→ ApplicationShell sets paletteOpen = true → CommandPalette renders
```

### Command Flow (example: Ctrl+S)
```
KeyboardEvent → shortcutFromKeyboardEvent() → commandByShortcut("Ctrl+S")
→ command { id: "file.save", action: { kind: "navigate", to: "/app/engineering/workbench?zf_action=save-project" } }
→ navigate("/app/engineering/workbench?zf_action=save-project")
→ StepViewer reads query param, triggers save_project Tauri IPC
```

### Identified Dead/No-Op Commands
1. **Cut/Copy/Paste (Ctrl+X/C/V):** Registered in productRegistry with status LIVE, dispatched via commandBus, but NO handler mounts for `edit:cut`, `edit:copy`, `edit:paste` in the workbench. The menu items show these as available but they silently no-op. **Status: MISLEADING.**
2. **Select All (Ctrl+A):** Dispatches `selection:select-all` — only the workbench viewport handler captures this. In Help/tutorial context, Ctrl+A is swallowed by the shell keyboard handler and does nothing (WebView text selection blocked). **Status: BROKEN in non-viewport contexts.**
3. **Voice button (StepViewer):** Disabled when not Tauri runtime. When Tauri, depends on speech recognition provider availability.
4. **Live button (StepViewer):** Disabled in preview; purpose unclear from code alone.
5. **AI sidebar actions "Inspect selection" / "Generate report" / "Plan workflow":** All three `<button disabled>` with title "Tool authorization is not connected". **Status: STUB.**

### Buttons with No Handler
- The Help page `KeyboardShortcuts.tsx` shows Redo as `Ctrl+Shift+Z` but productRegistry defines it as `Ctrl+Y`. **Documentation/code mismatch.**

---

## F. AI CONTEXT FORENSIC AUDIT

### AI Architecture
- **AIContextSidebar:** Rendered on every `/app/*` route (via ApplicationShell)
- **AiEngineerRoute:** Dedicated `/app/ai` screen with full provider management, chat, gate
- **Shared chat store:** Both sidebar and AI Engineer screen use `useChatStore`
- **Provider pipeline:** Settings → providerConfig → ai_capabilities (native) → ai_register_provider → chatStore → ai_chat_stream_start

### AI Context by Route

| Route | Context Provided | Status |
|-------|-----------------|--------|
| /app/engineering/workbench | Route name only ("engineering / workbench") | PARTIAL |
| /app/engineering/* | Route name only | PARTIAL |
| /app/ai | Full AI Engineer UI with provider management | IMPLEMENTED |
| /app/education | Route name only | PARTIAL |
| /app/learn | Route name only | PARTIAL |
| /app/workspace | Route name only | PARTIAL |
| /app/settings | Route name only | PARTIAL |
| /app/collaboration | Route name only | PARTIAL |
| /app/institution | Route name only | PARTIAL |
| /help/* | Not rendered (AI sidebar only on /app/*) | N/A |

### AI Context Quality: ROUTE-ONLY
The AI sidebar always shows:
- **Workspace:** "Local engineering workspace" (hard-coded string)
- **View:** Route path parsed from URL
- **Selection:** "None selected" (hard-coded)
- **Validation:** "Awaiting model" / "Responding…"

**No actual workspace state, geometry data, selection state, project data, or FEA/CAM context is provided to the AI.** The context section is static/informational, not live.

### AI Provider Error Handling
- Settings screen shows `credentialStatusLabel()` and `testResult.message`
- AI sidebar shows `chat.lastSendError` in alert role
- Provider errors surface through the chat message system (notice/error kind)
- No raw API key ever appears in the UI (password input type, native credential store)
- **VERIFIED:** Secrets never rendered in DOM. `setCredentialSecret` passes through native store only.

### AI Provider Registry
- 4 providers: template-offline, openai-compatible, anthropic, local-ollama
- Config persistence: localStorage (`zylforge-ai-providers`)
- Credential persistence: OS native credential store (via Tauri IPC)
- Connection test: `test_ai_provider_connection` native command
- Health: `ai_capabilities` native command returns live registry state

---

## G. GUIDED / PROFESSIONAL / EXPERT MODES

### Implementation: FUNCTIONAL (presentation-only)
- **State:** `ExperienceContext` with `mode: 'guided' | 'professional' | 'expert'`
- **Persistence:** localStorage (`zylforge-experience-mode`)
- **Effects:**
  - `shouldShowAdvancedOptions()`: true only for expert
  - `shouldShowGuidance()`: true only for guided
  - `shouldShowTooltips()`: true for guided and professional
  - `getTerminology(term)`: maps engineering terms to simpler/standard/abbreviated forms
  - `TERMINOLOGY_MAP`: 22 terms mapped across 3 levels
- **UI:** ExperienceModeSwitcher shows 3 buttons in shell header
- **Engineering Command Center:** `featuresVisibleFor()` and `levelsVisibleFor()` filter hierarchy display

**NOT FUNCTIONAL FOR:**
- Authorization (any mode can access any feature)
- Command availability (menu items same in all modes)
- AI behavior (same model/pipeline in all modes)
- Help content (same articles in all modes)

**Classification:** FUNCTIONAL for presentation layer. Does NOT change application behavior, command availability, or authorization.

---

## H. THEME / "ALLOY" / VISUAL MODE AUDIT

### Theme System: FULLY FUNCTIONAL
- **6 themes:** Forge, Precision Light, Blueprint, Alloy, Field, Aurora
- **Token system:** 73 required CSS custom properties per theme
- **Persistence:** ThemeContext + localStorage
- **Application:** CSS custom properties applied to `document.documentElement`
- **Preview cards:** Mini preview in ThemeSelector showing surface, accent, status colors

### Theme Token Coverage
All 73 tokens defined for each theme including:
- Surface tokens (app, panel, raised, sunken, overlay, input, glass)
- Text tokens (primary, secondary, muted, disabled, inverse)
- Border tokens (subtle, default, strong, focus)
- Accent tokens (base, hover, active, muted, contrast)
- Status tokens (success, warning, error, info, neutral)
- Engineering status tokens (valid, invalid, warning, unverified, live, coming-online, planned, future)
- Glass, glow, motion tokens
- Focus ring shadow

### Light/Dark Support
- **Precision Light** is the only true light theme
- All others are dark themes with varying color temperatures
- Light mode handling: CSS custom properties handle contrast automatically

### Classification: FUNCTIONAL — all 6 themes fully implemented with real token values.

---

## I. WINDOW CHROME AUDIT

### Window Controls
**Location:** `ApplicationShell.tsx` lines 171-175
```tsx
<div className="shell-window-controls">
  <button onClick={() => windowControl("minimize")}>—</button>
  <button onClick={() => windowControl("maximize-toggle")}>□</button>
  <button onClick={() => windowControl("close")}>✕</button>
</div>
```

### Native Integration
- `windowControl()` calls Tauri IPC `window_control` command
- Graceful fallback: if command not registered, shows notification error
- Browser preview: function returns early (no-op)

### Duplicate Controls
- **One set of custom controls** in the application shell (Row 2 of header)
- **No duplicate controls observed** — the prior session noted apparent duplicates but current code shows only one group
- Tauri may also show native title bar controls depending on `decorations` config

### Classification: FUNCTIONAL — single set of custom controls, properly wired to native Tauri commands.

---

## J. SETTINGS FORENSIC AUDIT

### Settings Inventory

| Setting | UI Control | Persistence | Backend Effect | Default |
|---------|-----------|-------------|----------------|---------|
| Color environment | Select (6 options) | localStorage (ThemeContext) | CSS custom properties | forge |
| Reduce motion | Checkbox | localStorage | `data-reduced-motion` attribute | false |
| Display units | Select (mm/in) | localStorage | Affects display labels | millimetres |
| Startup route | Select (workbench/last-route) | localStorage | Redirect on boot | workbench |
| AI Provider | Select (4 options) | localStorage | Provider registry | openai-compatible |
| AI Endpoint | Text input | localStorage (via saveConfig) | Provider registry | varies by provider |
| AI Model | Text input | localStorage (via saveConfig) | Provider registry | empty |
| AI API Key | Password input | Native credential store | Provider registry | empty |
| AI Auto-Mode | Select (levels) | Zustand (chatStore) | Chat pipeline behavior | level 0 |
| Reset preferences | Button | Clears localStorage | Resets to defaults | N/A |

### Settings That Do Something Real
- ✅ Color environment → changes entire UI appearance
- ✅ Reduce motion → adds data attribute for CSS prefers-reduced-motion
- ✅ Display units → affects context chip and engineering display
- ✅ Startup route → DesktopBootRedirect reads this
- ✅ AI Provider/Endpoint/Model → drives chat pipeline
- ✅ AI API Key → native credential store, tested via connection test
- ✅ AI Auto-Mode → controls chat auto-execution level
- ✅ Reset preferences → restores all defaults

### Settings That Are Cosmetic/Non-functional
- None identified — all settings have real effects.

### Classification: ALL FUNCTIONAL.

---

## K. HELP / DOCUMENTATION FORENSIC AUDIT

### Help Content Inventory
- **Total .md articles:** ~100 files across `src/docs/help/`
- **Categories:** tutorials (14), user-guide (14), concepts (17), ai-guide (8), api (7), education (11), troubleshooting (6), commands (6), documentation (8), manuals (2), report (3)
- **Help component pages:** 18 top-level + 12 topic routes = 30 routes

### MEDIA PLACEHOLDERS
Found 20+ explicit "MEDIA PLACEHOLDERS" in help markdown files:
- `tutorials/first-project.md`: 8+ screenshot references (workbench, box, measurements, fillet, model tree, export, save, boolean, command palette)
- `concepts/*.md`: 10+ diagram/screenshot placeholders
- `manuals/*.md`: 2 diagram placeholders
- `tutorials/evaluating-constraints.md`: screenshot placeholder

### Media References vs Reality
- **None of the referenced .png files exist** in the source tree
- All are explicit placeholders marked "MEDIA PLACEHOLDER — SCREENSHOT:" or "MEDIA PLACEHOLDER — DIAGRAM:"
- **Status: ALL PLACEHOLDER — no real screenshots or diagrams exist**

### Help Content vs Actual Capability
| Help Article | Claims | Actual Status |
|-------------|--------|---------------|
| first-project.md | Detailed tutorial with screenshots | Content exists; screenshots absent |
| ai-assistant.md | Describes AI engineering assistant | AI sidebar exists; limited context |
| importing-cad.md | STEP import tutorial | STEP import is LIVE |
| evaluating-constraints.md | Constraint evaluation tutorial | Screen exists; content LIVE |
| geometry-validation.md | Validation tutorial | Screen exists |
| exporting.md | Export tutorial with QR code | Export exists; QR code absent |
| parametric.md | Parametric engineering tutorial | Modelling panel exists |
| plugins.md | Plugin system tutorial | Integrations screen exists |
| troubleshooting/*.md | Troubleshooting guides | Content exists |

### Classification: CONTENT IMPLEMENTED but MEDIA ALL PLACEHOLDER.

---

## L. KEYBOARD SHORTCUT FORENSIC AUDIT

### Shortcuts Defined in productRegistry.ts

| Shortcut | Command ID | Action | Status |
|----------|-----------|--------|--------|
| Ctrl+N | file.new-project | Navigate to /app/projects?zf_action=new | WORKBENCH |
| Ctrl+O | file.open-project | Navigate to workbench?zf_action=open-project | WORKBENCH |
| Ctrl+S | file.save | Navigate to workbench?zf_action=save-project | WORKBENCH |
| Ctrl+Z | edit.undo | dispatch edit:undo | LIVE (workbench) |
| Ctrl+Y | edit.redo | dispatch edit:redo | LIVE (workbench) |
| Ctrl+X | edit.cut | dispatch edit:cut | NO HANDLER |
| Ctrl+C | edit.copy | dispatch edit:copy | NO HANDLER |
| Ctrl+V | edit.paste | dispatch edit:paste | NO HANDLER |
| Ctrl+A | selection.select-all | dispatch selection:select-all | WORKBENCH ONLY |
| Ctrl+K | go.command-palette | openCommandPalette | LIVE |
| Ctrl+? | help.shortcuts | Navigate to /help/shortcuts | LIVE |

### Keyboard Shortcuts Help Page vs Reality
The `KeyboardShortcuts.tsx` help page shows:

| Help Page Says | Reality |
|---------------|---------|
| Ctrl+Shift+Z = Redo | Actual: Ctrl+Y |
| F = Fit View | Not registered in productRegistry |
| F11 = Full Screen | Not registered in productRegistry |
| Ctrl+X/C/V = Cut/Copy/Paste | Registered but NO HANDLER |
| Ctrl+D = Duplicate | Not registered |
| Delete = Delete | Not registered |
| F2 = Rename | Not registered |

**MISMATCH:** The help page shortcuts documentation does not match the actual command registry.

### Ctrl+A Issue
- ProductRegistry defines Ctrl+A → `selection:select-all`
- ApplicationShell keyboard handler intercepts all Ctrl+key events
- In viewport: workbench handler captures `selection:select-all` → works
- In Help text content: shell handler fires first, finds matching command, calls `e.preventDefault()` → browser's native select-all is blocked
- **Result:** Ctrl+A does not select text in Help articles. **Status: BROKEN for text selection contexts.**

### Shortcut Discovery
- `shortcutFromKeyboardEvent()`: Only detects Ctrl/Meta + key combos
- Does NOT detect: F-keys, Delete, Enter without modifier, Escape
- `commandByShortcut()`: Linear scan of PRODUCT_COMMANDS array

### Classification: PARTIAL — core shortcuts work in viewport; documentation mismatches; some shortcuts non-functional.

---

## M. MEDIA / RICHNESS / EMPTY-STATE AUDIT

### Screens with Real Content
- ✅ Engineering Workbench (StepViewer): Live OCCT viewport, geometry badges, measurement panel
- ✅ Settings: Full functional form controls
- ✅ AI Engineer: Chat interface, provider management
- ✅ Education: Module library with progress tracking
- ✅ Learn: Course cards, lesson renderer
- ✅ ThemeSelector: Mini preview cards for each theme

### Screens with Placeholder/Empty Content
- ⚠️ WorkspaceScreen: Shows workspace details but limited interactivity
- ⚠️ ProjectsScreen: Lists projects but limited CRUD
- ⚠️ CollaborationScreen: WebRTC panel present but "not connected"
- ⚠️ XrScreen: Immersive screen exists but content unknown
- ⚠️ IntegrationsScreen: Shows integration options
- ⚠️ AdministrationScreen: Admin panel
- ⚠️ InstitutionScreen: Institution management

### Screens with No Real Backend
- ⚠️ All education screens beyond module library: COMING ONLINE / PLANNED
- ⚠️ Institution screens: RBAC, user management — label only
- ⚠️ Collaboration: WebRTC signaling may work but no server

### Missing Media (from help content)
- No screenshots anywhere in the product
- No engineering diagrams
- No animations
- No video content
- No interactive examples
- All MEDIA PLACEHOLDERS are empty

---

## N. CLAIM / LABEL AUDIT

### Claims Found in User-Facing Strings

| Claim | Location | Evidence | Status |
|-------|----------|----------|--------|
| "AI-Native Engineering Operating System" | About page, StatusBar | Partially implemented — AI context is route-only, not geometry-aware | PARTIAL |
| "Local-first · no cloud dependency" | StatusBar | True for geometry/CAD; false for AI (requires cloud provider) | PARTIAL |
| "Production" | Build label in About | Build is "Development" | NOT VERIFIED |
| "Professional" | ExperienceModeSwitcher | Changes terminology and advanced options visibility | FUNCTIONAL |
| "Guided" | ExperienceModeSwitcher | Shows guidance and simplified terms | FUNCTIONAL |
| "Expert" | ExperienceModeSwitcher | Shows advanced options | FUNCTIONAL |
| "LIVE" | Education screens | Some capabilities genuinely work (module library, progress) | VERIFIED for subset |
| "COMING ONLINE" | Education screens | Honest label for unbuilt features | HONEST |
| "PLANNED" | Education screens | Honest label | HONEST |
| "NOT CONNECTED" | Education/Collaboration | Honest label for missing backends | HONEST |
| "Real OCCT geometry" | StepViewer comments | True — kernel loads real STEP files | VERIFIED |
| "Six precision environments" | ThemeSelector | 6 themes exist with full tokens | VERIFIED |
| "No provider connected" | AI sidebar | Honest when no provider configured | HONEST |
| "Tool authorization is not connected" | AI sidebar actions | Honest — tools disabled | HONEST |
| "Preview mode — kernel offline" | StepViewer | Honest in browser mode | HONEST |

---

## O. TEST FORENSIC AUDIT

### Test Files: 32 .test.tsx files

| Test File | What It Tests | Quality |
|-----------|--------------|---------|
| CommandPalette.test.tsx | Command filtering, keyboard navigation | REAL |
| ApplicationMenu.test.tsx | Menu rendering, item invocation | REAL |
| AIContextSidebar.test.tsx | Sidebar rendering, provider status | REAL (mocked) |
| StepViewer.test.tsx | Core workbench | REAL |
| MainNavigation.test.tsx | Nav rendering | REAL |
| ProjectSwitcher.test.tsx | Workspace switching | REAL |
| EngineeringCommandCenter.test.tsx | Command center rendering | REAL |
| ModellingPanel.test.tsx | Modelling operations | REAL |
| MeasurementPanel.test.tsx | Measurements | REAL |
| FeaPanel.test.tsx | FEA panel | REAL |
| CamPanel.test.tsx | CAM panel | REAL |
| theme.test.tsx | Theme token completeness | REAL |
| LearningCenter.test.tsx | Help learning center | REAL |
| HelpArticlePage.test.tsx | Help article rendering | REAL |
| DomainScreens.test.tsx | Domain screen rendering | REAL |
| SubmissionReview.test.tsx | Education submission review | REAL (mocked IPC) |
| WorkspaceContext.test.tsx | Workspace state | REAL |
| IntentContext.test.tsx | Intent context | REAL |
| DesktopBootRedirect.test.tsx | Boot redirect logic | REAL |
| useThreeViewport.test.tsx | Three.js viewport hook | REAL |
| RequireAuthentication.test.tsx | Auth guard | REAL |
| WorkspaceSwitcher.test.tsx | Workspace switcher dialog | REAL |
| SignIn.test.tsx | Sign-in form | REAL |
| NotFoundPage.test.tsx | 404 page | REAL |
| RecentProjects.test.tsx | Recent projects list | REAL |
| institutionalContext.test.tsx | Institutional context | REAL |
| ConstraintEvaluationScreen.test.tsx | Constraint evaluation | REAL |
| DecisionWorkspaceScreen.test.tsx | Decision workspace | REAL |
| ManufacturingScreen.test.tsx | Manufacturing screen | REAL |
| ReleaseCertificatePanel.test.tsx | Release certificates | REAL |
| HelpUnavailablePage.test.tsx | Unavailable help page | REAL |
| LearningPathPage.test.tsx | Learning path page | REAL |

### Test Coverage Gaps
- ❌ No tests for ApplicationShell keyboard shortcut handling
- ❌ No tests for ExperienceModeSwitcher behavior effects
- ❌ No tests for Settings screen persistence
- ❌ No tests for notification store persistence
- ❌ No tests for window controls
- ❌ No tests for the Learn lesson renderer content rendering
- ❌ No E2E/integration tests

### Previous Session Finding
- History mentions "New Project tests may have asserted navigation into Open Project" — test quality concern not re-verified in this audit.

---

## P. RUNTIME COMMISSIONING MATRIX

| Workflow | Status | Evidence |
|----------|--------|----------|
| Application startup | IMPLEMENTED | DesktopBootRedirect → workbench |
| New Project | IMPLEMENTED | Navigate to /app/projects?zf_action=new |
| Open Project | IMPLEMENTED | navigate to workbench?zf_action=open-project |
| Save | IMPLEMENTED | Navigate to workbench?zf_action=save-project |
| Save As | NOT WIREDF | No Save As command in productRegistry |
| STEP import | LIVE | load_step_file Tauri IPC, real OCCT |
| STEP export | LIVE | project:export-step command |
| IGES import/export | IMPLEMENTED | Export IGES button in StepViewer |
| Native geometry creation | LIVE | create_geometry → plan → approve pipeline |
| Selection | LIVE | ViewportSelection with faceKey persistence |
| Measurements | LIVE | MeasurementPanel with Tauri IPC |
| Fillet | LIVE | ModellingPanel with Tauri IPC |
| Boolean | LIVE | ModellingPanel with Tauri IPC |
| Undo/Redo | LIVE | useUndoRedo hook, Tauri IPC |
| FEA | PARTIAL | FeaScreen exists, CG solver has known failures |
| CAM | PARTIAL | CamScreen exists, ProfileFromGeometry implemented |
| Assembly | PARTIAL | AssemblyScreen exists, basic constraints |
| AI chat | PARTIAL | Chat works; context is route-only |
| AI page context | PARTIAL | Route name only; no geometry/selection context |
| AI geometry proposal | PARTIAL | Plan → approve pipeline exists |
| AI approval | LIVE | Geometry gate with approval UI |
| Learn | IMPLEMENTED | 3 routes, domain model, content |
| Help | IMPLEMENTED | 100+ articles, media all placeholder |
| Collaboration | STUB | WebRTC panel, no signaling server |
| Settings | LIVE | Full functional settings |
| Themes | LIVE | 6 themes, all functional |
| Guided/Professional | FUNCTIONAL | Presentation-level only |
| Window controls | LIVE | Tauri IPC integration |
| Keyboard shortcuts | PARTIAL | Core work viewport works; documentation mismatch |

---

## Q. PRIORITY CLASSIFICATION

### P0: Security / Data Loss / Unsafe Engineering / Credential Exposure / Build Blocker
**Count: 0**

No P0 issues identified. Credentials are stored natively, never rendered. No data loss paths identified. No unsafe engineering output without user approval gate.

### P1: Required Production / Broken Core / Misleading / Major AI Defect / Material Documentation Mislead
**Count: 5**

1. **P1-1: Cut/Copy/Paste commands registered as LIVE but have no handler.** Menu shows them available; they silently no-op. Misleading. *(productRegistry.ts lines 38-40)*
2. **P1-2: AI context sidebar provides only route name, not actual engineering context.** The "Current context" section shows hard-coded "Local engineering workspace" and "None selected" regardless of actual state. Users reasonably expect the AI to know their geometry. *(AIContextSidebar.tsx line 131)*
3. **P1-3: Keyboard shortcuts help page shows incorrect shortcuts.** Redo listed as Ctrl+Shift+Z (actual: Ctrl+Y). F, F11, Ctrl+D, Delete, F2 listed as PLANNED but not in command registry. *(KeyboardShortcuts.tsx)*
4. **P1-4: Help tutorial media is 100% placeholder.** Every referenced screenshot/diagram in help articles does not exist. First-project tutorial references 8+ images that are absent. Users following tutorials will see broken image references. *(docs/help/tutorials/first-project.md)*
5. **P1-5: Ctrl+A blocked in Help/tutorial text context.** Shell keyboard handler intercepts Ctrl+A globally, preventing native text selection in help articles. *(ApplicationShell.tsx lines 97-113)*

### P2: Reliability / UX / Accessibility / Integration / Performance / Maintainability
**Count: 8**

1. **P2-1:** Three engineering routes (`/cad`, `/geometry`, `/validation`) alias to same component as `/engineering` — confusing navigation.
2. **P2-2:** Four AI routes (`/ai`, `/ai/assistant`, `/ai/agents`, `/ai/models`) render identical content.
3. **P2-3:** About page shows "Kernel Version: NOT TESTED" — should show actual kernel version.
4. **P2-4:** Collaboration screen shows "not connected" with no way to configure signaling.
5. **P2-5:** XR screen exists but content/functionality unknown.
6. **P2-6:** No test coverage for ApplicationShell keyboard handling, Settings persistence, or Learn content rendering.
7. **P2-7:** Voice section in AI sidebar always shows "Unavailable" — should be hidden or configurable.
8. **P2-8:** "Save As" workflow not implemented despite being a standard engineering operation.

### P3: Polish
**Count: 5**

1. **P3-1:** ExperienceModeSwitcher uses emoji icons (🌱⚙️🚀) — inconsistent with engineering UI.
2. **P3-2:** StatusBar shows "Tauri 2.0" hard-coded — should show actual Tauri version.
3. **P3-3:** Brand mark SVG imported but Alt text is empty string.
4. **P3-4:** No loading states for Help article content (markdown async load).
5. **P3-5:** Notification popover doesn't animate open/close.

### P4: Optional/Future
**Count: 3**

1. **P4-1:** Searchable shortcut overlay (currently just a static help page).
2. **P4-2:** Generate shortcut reference from command registry.
3. **P4-3:** Canonical media architecture for shared docs between desktop, web, Learn.

---

## R. SUMMARY STATISTICS

| Metric | Count |
|--------|-------|
| Total routes | ~73 |
| Total screens | ~35 unique components |
| Total controls | ~150+ interactive elements |
| Total commands | 32 command kinds, 57+ menu items |
| Total shortcuts | 11 registered in productRegistry |
| Total help pages | 30 routes, ~100 .md articles |
| Total settings | 10 configurable settings |
| Total AI context surfaces | 1 (route-only sidebar on all /app/* routes) |
| Total test files | 32 .test.tsx |
| Total themes | 6 (all functional) |
| Total education screens | 16 (EDU-001 through EDU-016) |
| Total learn routes | 3 |

### Status Counts

| Status | Count |
|--------|-------|
| VERIFIED | 8 (themes, settings, window controls, command palette, STEP import, selection, measurements, undo/redo) |
| IMPLEMENTED | 12 (route structure, navigation, help content, education screens, learn architecture, notifications) |
| WIRED | 10 (command bus, keyboard shortcuts, AI provider pipeline, theme application) |
| TESTED | 32 test files covering core components |
| RUNTIME-VERIFIED | 0 (headless environment, no desktop app runtime) |
| PARTIAL | 6 (AI context, FEA, CAM, assembly, collaboration, voice) |
| PLACEHOLDER | 20+ (all help media) |
| STUB | 3 (AI sidebar actions, collaboration signaling, XR content) |
| BROKEN | 1 (Ctrl+A in text contexts) |
| MISLEADING | 2 (Cut/Copy/Paste as LIVE, keyboard shortcuts doc) |
| NOT VERIFIED | ~15 (all runtime commissioning items — no desktop runtime available) |

### Priority Counts

| Priority | Count |
|----------|-------|
| P0 | 0 |
| P1 | 5 |
| P2 | 8 |
| P3 | 5 |
| P4 | 3 |
| **Total** | **21** |
