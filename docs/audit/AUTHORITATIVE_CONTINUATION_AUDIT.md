# ZylForge MR — Authoritative Continuation Audit

**Date:** 2026-08-17  
**Repository:** `C:\Projects\zylforge-mr`  
**Protected repository:** `C:\Projects\zylforge` — not modified by this audit  
**Mode:** Read-only product audit; audit document added as requested  
**Evidence basis:** direct source inspection, fresh Git inspection, fresh build/test commands, local dev-server startup, TestSprite CLI preflight

## Direct verdict

The project has one confirmed working product foundation: the Rust/OCCT geometry path with isolated STEP ingestion. The React/Tauri shell migration is implemented in the current working tree and its production build passes. The rest of the product is a mixture of navigable UI scaffolding, local-only demo state, explicit mock behavior, and future design.

The project is **not production-ready** for authentication, authorization, cloud persistence, AI inference, education operations, collaboration, MCP integrations, or frontend quality assurance.

## Repository identity

| Item | Evidence | Status |
|---|---|---|
| Branch | `git status --short --branch` | VERIFIED: `master` |
| HEAD | `git rev-parse HEAD` | VERIFIED: `9fdd060` |
| Last committed feature | `git log` | VERIFIED: real OCCT geometry + isolated STEP ingestion |
| Workspace | root `Cargo.toml` | VERIFIED: Rust workspace with kernel, parser, Tauri backend |
| Frontend | `apps/desktop/package.json`, `src/main.tsx` | VERIFIED: React 19 + Vite + Tauri |
| Unreal | source/config search | VERIFIED: no Unreal implementation |
| Protected repository | `C:\Projects\zylforge` status checked only | VERIFIED: not modified by this audit |

## Git state

| State | Result |
|---|---|
| Modified tracked files | 7 |
| Untracked paths | 21 Git status entries, including directories |
| Current changes committed? | NO |
| Untracked generated executable | `usb-demo/zylforge-desktop.exe`, approximately 10 MB |
| Untracked project-local skills | `.cline/skills/` |
| Untracked audit/design work | `docs/audit/`, `docs/design/`, `docs/architecture/`, `docs/roadmap/` |

The working tree contains user work. No reset, checkout, delete, commit, or push was performed.

## Frontend authority

Current active path:

```text
apps/desktop/index.html
  -> apps/desktop/src/main.tsx
  -> apps/desktop/src/App.tsx
  -> HashRouter
  -> ApplicationShell
  -> routed screen
```

`index.html` now mounts `#root` and loads `src/main.tsx`. `App.tsx` contains 50 `<Route>` declarations. The current source tree contains 47 TSX files and 2 TypeScript files.

### Duplicate runtime finding

`apps/desktop/src/main.ts` remains a complete 425-line vanilla implementation of the previous workbench while `src/main.tsx` is the active entrypoint. This is source-level duplication and a future drift risk. The React migration is active, but `main.ts` is not yet formally retired.

## Backend architecture

```text
Tauri command
  -> GeometryEngine
  -> isolated_parser
  -> zylforge-step-parser child process
  -> OCCT/cadrum
  -> plain-data JSON
  -> Tauri response
  -> React workbench
```

### Component status

| Component | Status | Evidence |
|---|---|---|
| OCCT geometry | CONFIRMED WORKING | `crates/kernel/src/geometry/*`; 20 workspace tests pass |
| STEP child-process isolation | CONFIRMED WORKING | timeout, crash/exit, malformed input tests |
| Tauri geometry IPC | PARTIALLY VERIFIED | backend compiles; live GUI IPC not exercised |
| AI inference | MOCK ONLY | `crates/kernel/src/ai/mod.rs`, hardcoded template/confidence |
| EIM | PARTIAL | data model exists; no real planner/model/execution chain |
| Automerge sync | PARTIAL | in-memory `AutoCommit`; no persistence or transport |
| MCP registration | MOCK ONLY | `register_mcp_tools()` logs a mock registration |
| Cloud persistence | NOT IMPLEMENTED | no backend/store in this repository |

## First-interaction and adaptive UX

`apps/desktop/src/components/IntentDiscovery.tsx` implements a four-step flow:

1. Intent
2. Experience level
3. Role/context
4. Workspace type

The intent list includes learning, studying, teaching, building, analysis, organization management, and exploration. The three experience modes are `guided`, `professional`, and `expert`.

### Status

| Capability | Status | Evidence |
|---|---|---|
| First interaction exists | VERIFIED | `IntentDiscovery.tsx` |
| Intent categories exist | VERIFIED | `INTENTS` constant |
| Experience modes exist | VERIFIED | `EXPERIENCE_LEVELS` constant |
| Role selection exists | VERIFIED | `ROLES` constant |
| Workspace selection exists | VERIFIED | `WORKSPACES` constant |
| Experience adaptation is applied across screens | PARTIAL | context exists, most screens do not consume it |
| Selected role updates RoleContext | NOT IMPLEMENTED | discovery writes localStorage only |
| Selected workspace updates WorkspaceContext | NOT IMPLEMENTED | discovery writes localStorage only |
| Discovery updates live ExperienceContext state | PARTIAL/BROKEN | writes localStorage but does not call context setters |

### Concrete defects

- `IntentDiscovery.tsx:39` contains a replacement-character icon (`�️`) for the administrator role.
- `IntentDiscovery.tsx:61-64` writes discovery results directly to local storage instead of updating the already-mounted contexts.
- `IntentDiscovery.tsx:66-90` navigates to screens but does not establish the selected role or workspace in the corresponding context.
- The selected experience mode may not affect the current session until a reload because the provider state is not updated directly.

## Authentication and authorization

| Area | Status | Evidence |
|---|---|---|
| Sign-in UI | SCAFFOLD | `SignIn.tsx` simulates success and writes localStorage |
| Sign-up UI | SCAFFOLD | `SignUp.tsx` simulates registration |
| Password reset | SCAFFOLD | simulation only |
| Email verification | SCAFFOLD | simulation only |
| SSO | SCAFFOLD | no provider/backend |
| Authentication context | DEMO STATE | localStorage-backed simulated user |
| Guest mode | PARTIAL | local demo persistence exists |
| Guest migration | NOT IMPLEMENTED | `migrateToUser()` only waits and marks completed |
| Roles | DEMO STATE | local context/localStorage |
| Capabilities | DEMO STATE | local context/localStorage |
| Server-side enforcement | NOT PRESENT | no server authorization boundary in this repository |
| Encryption at rest | NOT IMPLEMENTED | browser localStorage used directly |
| Audit logging | NOT IMPLEMENTED | no security audit trail |

`SignIn.tsx` and `SignUp.tsx` write `zylforge-auth` directly instead of using `AuthenticationContext`. This creates two authentication state authorities and inconsistent stored records.

## Menu and Help

### Top-level menus

`ApplicationMenu.tsx` contains all required top-level menus:

```text
File, Edit, Selection, View, Go, Run, Tools, Window, Help
```

### Menu status

- Navigation items use React Router links and are structurally present.
- Many operational commands are intentionally marked `PLANNED` or `BACKEND_REQUIRED`.
- The Command Palette is implemented as an overlay, but its search input does not filter commands.
- Browser/runtime click verification was not completed because Chrome remote debugging required interactive approval.

### Help

`App.tsx` imports and routes 17 Help components:

```text
Tutorials
Learning Center
User Guide
Engineering Manuals
Documentation
API Documentation
Keyboard Shortcuts
Command Reference
AI Assistant Guide
Engineering Concepts
Education Guide
What's New
Release Notes
Troubleshooting
Diagnostics
Report Problem
About
```

These are scaffolded/navigable source routes, not fully connected documentation systems.

`SignUp.tsx:154` links to `/help/terms` and `/help/privacy`, but those routes are not declared in `App.tsx`.

## Education and institution

The education registry source contains 61 `EDU`/`STU`/related screen definitions in `apps/desktop/src/screens/education/educationScreens.ts`.

The current UI includes registry-driven routes and screens for:

- Education home
- Student surfaces
- Lecturer surfaces
- Engineering education
- Institution administration
- Courses
- Labs
- Assignments
- Assessments
- Progress/grades
- Curriculum and institutional functions

### Status

| Area | Status |
|---|---|
| Education route/screen registry | VERIFIED |
| Education navigation scaffolding | VERIFIED |
| Real education backend | NOT IMPLEMENTED |
| Course persistence | NOT IMPLEMENTED |
| Student records | NOT IMPLEMENTED |
| Lecturer/instructor operations | NOT IMPLEMENTED |
| Assignment submission | NOT IMPLEMENTED |
| Assessment/grading | NOT IMPLEMENTED |
| Licensing/seat management | NOT IMPLEMENTED |
| Institution registration | NOT IMPLEMENTED |
| Education-to-real-kernel workbench link | PARTIAL; live workbench route exists |

The UI uses explicit lifecycle labels such as `COMING ONLINE`, `PLANNED`, and `FUTURE`, which is appropriate. The screens must not be interpreted as operational education functionality.

## XR and immersive direction

XR routes and capability cards exist. No XR runtime, spatial renderer, MR client, Unreal project, or hardware integration was found.

Status: **FUTURE / NOT IMPLEMENTED**.

The current architecture does not require Unreal and does not currently contain Unreal code.

## Design system

The current CSS defines the intended dark engineering visual language, including:

- `#0b0e14` background
- `#00b4d8` accent
- `#ffffff` primary text
- `#94a3b8` secondary text
- Inter/Segoe/system UI stack
- JetBrains/Cascadia/Consolas monospace stack

The design system skill requires semantic tokens, but the implementation still contains many hard-coded values and duplicated styles across `styles.css` and `shell.css`. Theme switching exists for dark/light mode.

Status: **PARTIAL**.

## Skills inventory

### Project-local `.cline/skills/`

The current directory contains 15 skill files:

```text
zylforge-ai
zylforge-audit
zylforge-collaboration
zylforge-core
zylforge-design-system
zylforge-education
zylforge-engineering
zylforge-figma
zylforge-institutional
zylforge-mcp
zylforge-qa
zylforge-security
zylforge-stitch
zylforge-uiux
zylforge-xr
```

These are **AVAILABLE** as files. Their presence does not prove an external integration is connected.

Notable discrepancies with the older `docs/audit/SKILL_INVENTORY.md`:

- The document names 16 requested core skills, but only 15 current `.cline` skills are present.
- Several names in the document do not match current filenames, including `zylforge-architecture`, `zylforge-screen-scaffolding`, `zylforge-level-aware-ux`, `zylforge-authentication`, and `zylforge-release-validation`.
- The current filenames use different names such as `zylforge-collaboration`, `zylforge-figma`, and `zylforge-stitch`.

The older inventory is therefore stale and should not be treated as the authoritative skill list.

## MCP inventory

| Capability | Status | Evidence |
|---|---|---|
| Hermes built-in filesystem/terminal/web capabilities | AVAILABLE in this session | tools used during audit |
| TestSprite CLI | AUTHENTICATED, NO PROJECT | `testsprite --version`, `auth status`, `project list` |
| TestSprite environment key | SET | presence checked by name only; value not read |
| TestSprite project | NOT CONFIGURED | project list returned zero projects |
| Stitch | BLOCKED | no Stitch config; `STITCH_API_KEY` unset |
| Figma | BLOCKED | no Figma config; `FIGMA_TOKEN` unset |
| Playwright executable | NOT INSTALLED/NOT FOUND | `command -v playwright` returned not found |
| GitHub MCP | BLOCKED | no repo config; `GITHUB_TOKEN` unset |
| FreeCAD | NOT FOUND/UNVERIFIED | no configured MCP or executable evidence |
| Fusion 360 | NOT FOUND/UNVERIFIED | no configured MCP or executable evidence |
| Azure MCP | NOT REQUIRED | no Azure architecture adopted |

The repository's `opencode.json` configures TestSprite using environment-variable references only; it does not configure Stitch, Figma, Playwright, GitHub, FreeCAD, or Fusion 360.

No TestSprite test was run because the account has no project configured and this local app has no deployed target URL. The project is therefore **unverified by TestSprite**.

## Verification evidence

Fresh commands run for this audit:

```text
cargo test --workspace
npm run build
cargo tree --workspace --depth 2
git diff --check
testsprite --version
testsprite auth status
testsprite project list --output json
npm run dev -- --host 127.0.0.1
```

Results:

- Rust: 20 passed, 0 failed.
- Frontend: TypeScript + Vite build passed; 89 modules transformed.
- Dev server: started at `http://127.0.0.1:1420/`.
- Browser automation: NOT VERIFIED because Chrome requested interactive remote-debugging approval.
- TestSprite: authenticated CLI, zero projects, no run performed.

## Critical findings

1. **Authentication and authorization are demo-only.** Local storage is not a security boundary.
2. **First-interaction selections do not update live context state.** Intent, role, and workspace choices are persisted/navigated but not fully applied to providers.
3. **Two frontend runtimes remain in source.** React is active, but the old vanilla `main.ts` remains as a complete duplicate.
4. **Frontend behavior has no committed automated tests.** Build success is not product behavior proof.
5. **TestSprite has credentials but no project or target URL.** It cannot verify this local change yet.
6. **Skill inventory documentation is stale.** Current skill filenames and documented names/counts disagree.
7. **MCP design/QA integrations are not connected.** Stitch, Figma, Playwright, GitHub, FreeCAD, and Fusion 360 are not usable from repository evidence.
8. **Tauri CSP is disabled and devtools are enabled.** This is unsuitable as an unreviewed production security posture.

## Recommended next execution batch

1. Make React the only frontend source of truth and retire the duplicate vanilla runtime.
2. Wire `IntentDiscovery` to Experience, Role, and Workspace context setters; correct the broken administrator icon.
3. Route all authentication UI through one authentication service/context; keep demo mode explicitly labeled.
4. Add committed frontend route/component smoke tests before adding more screens.
5. Add missing Terms and Privacy routes or replace them with verified documents.
6. Reconcile `SKILL_INVENTORY.md`, `MCP_CAPABILITY_MATRIX.md`, `SCREEN_REGISTRY_CURRENT_AUDIT.md`, and stale historical reports.
7. Configure a real local/browser test path before claiming UI verification. TestSprite requires a project and deployed/reachable target; Playwright requires installation/configuration.
8. Review Tauri CSP, devtools, IPC permissions, local-storage handling, and release configuration before production packaging.

## Not yet verified

- Live Tauri GUI launch
- React route clicks in a browser
- Native file drag/drop
- React-to-Tauri IPC from the running GUI
- Frontend accessibility and keyboard behavior
- Production installer execution
- Real authentication
- Real authorization
- Real AI inference
- Real education/institution operations
- Real MCP integrations
- Visual regression or browser smoke tests

## Phase 2I implementation update

The first-interaction context slice is now partially implemented:

- `src/domain/institutionalContext.ts` defines institutional contexts, organisation types, workspace requirements, and discovery-role mapping.
- `src/contexts/InstitutionalContext.tsx` owns and persists institutional context independently of role and authentication.
- `WorkspaceContext` now persists the selected workspace requirement separately from an actual workspace ID.
- `RoleContext` no longer owns institutional context; legacy role loading ignores the removed field.
- `IntentDiscovery` now updates live Experience, Role, Institutional Context, and Workspace contexts before navigation.
- First-interaction options now include research, government, and defence/aerospace contexts without creating a separate product.
- `src/domain/institutionalContext.test.tsx` contains 13 focused tests, including provider update/reload persistence and role/context separation.

Phase 2I is **CONFIRMED PARTIAL**. Full route-level interaction coverage and duplicate vanilla-runtime retirement remain deferred to Phase 2J.
