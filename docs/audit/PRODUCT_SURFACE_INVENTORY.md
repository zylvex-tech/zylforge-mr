# Product Surface Inventory

The cross-system capability matrix is maintained in
[`PRODUCTION_COMPLETION_MATRIX.md`](PRODUCTION_COMPLETION_MATRIX.md).

## Execution Environment Diagnosis (2026-08-22)

The environment can execute ordinary Node/npm and Cargo work, but all tested
Tauri packaging entry points fail before process launch with the same helper
setup error. Installer/runtime status therefore remains `NOT VERIFIED`.

## Release Environment Recheck (2026-08-22)

Native dialog support remains `BLOCKED`: no local dialog dependency or existing
Windows picker service is present, and a direct COM picker would be a new
security-sensitive subsystem rather than an available verification mechanism.
Current-source packaging could not start because the command environment
failed before process launch.

## Release Verification Gate (2026-08-22)

The current-source NSIS command was blocked before execution by
`helper_unknown_error: setup refresh had errors`. Existing artifact hashes are
inventory evidence only and do not prove correspondence to current source.
Installed runtime verification remains unavailable.

**Audit date:** 2026-08-21  
**Branch baseline:** `codex/zylforge-engineering-core`  
**Scope:** Source-level inspection of exposed React/Tauri product surfaces. The
installed GUI verification was interrupted by Escape after launch; no
unobserved installed-runtime interaction is represented as verified here.

## Verdict

**Release-blocking product integration defect.** The application has a real
local engineering vertical, but much of its exposed product surface remains
incomplete. The prior global wildcard redirect that sent unknown paths to
Workspace has been replaced with an explicit diagnostic page; the remaining
unregistered Help destinations now fail visibly instead of masquerading as
successful navigation.

Status meanings:

- **LIVE**: an exposed user-to-result path has a real implementation.
- **PARTIAL**: a real path exists but is incomplete or not fully verified.
- **SCAFFOLD**: screen/route exists without its advertised domain service.
- **PLANNED**: intentionally unavailable, with no implementation.
- **ROUTED WRONG**: a visible destination resolves through the wildcard to
  Workspace instead of the requested content.
- **BLOCKED**: requires an external service or a new trusted boundary.

## Navigation And Routing

| Surface | Classification | Source evidence | Finding |
|---|---|---|---|
| Desktop cold boot | LIVE | `App.tsx`, `DesktopBootRedirect.tsx` | Desktop boot target is `/app/engineering/workbench`, the real OCCT workbench. |
| Logo/home | PARTIAL | `ApplicationShell.tsx` | Logo deterministically navigates to `/app/engineering`, the engineering command center, not Workspace. It does not yet enter the live workbench directly. |
| Global unknown route handling | PARTIAL | `App.tsx`, `NotFoundPage.tsx` | Unknown paths now show the requested route, its unavailable status, and recovery destinations. The application still needs a complete authoritative route registry. |
| Main navigation | PARTIAL | `MainNavigation.tsx`, `App.tsx` | Every main-nav destination resolves, but only Engineering is a real core workflow. Workspace, Projects, AI and all product domains vary from partial to scaffold. |
| Command palette | PARTIAL | `CommandPalette.tsx`, `domain/productRegistry.ts` | Search and navigation now derive from the authoritative registry. Disabled scaffold destinations are not advertised; the palette still covers only the implemented command subset. |
| Keyboard shortcuts | PARTIAL | `ApplicationShell.tsx`, `domain/productRegistry.ts` | Ctrl+K, Ctrl+O, and Ctrl+S resolve through the same command IDs/actions as the registry. The broader shortcut vocabulary is not implemented. |
| Browser/auth routes | PARTIAL / BLOCKED | `App.tsx`, authentication components | Routes render but hosted identity is not a trusted service. Local engineering correctly remains unauthenticated. |

## Menu System

| Menu area | Classification | Real behavior |
|---|---|---|
| File: Open Project, Save, Import, Export | PARTIAL | Registry-backed actions route to workbench query parameters. Native project/save/open/export implementations exist, but the full user journey and installed runtime are not yet verified. |
| File: New, Recent, Save As, Project Settings, Close, Exit | DISABLED | Removed from the visible menu until a real operation exists. |
| Edit and Selection menus | DISABLED | Removed from the visible menu until undo/redo, clipboard, deletion, history and filters have real handlers. |
| View menu | DISABLED | No duplicate shell-level camera/panel/fullscreen commands are exposed; workbench-local viewport controls remain inside Engineering. |
| Go menu | PARTIAL | Registry-backed navigation and command palette open. Scaffolded domains are explicitly unavailable rather than executable palette commands. |
| Run menu | BLOCKED / PLANNED | Commands are non-interactive and labelled not connected or planned. |
| Tools menu | PARTIAL | Registry-backed implemented destinations remain available; measurement, automation, plugins, MCP and developer tools are not exposed as executable commands. |
| Window menu | DISABLED | No shell-level window/layout operations are exposed without native handlers. |
| Help menu | SCAFFOLD / PARTIAL | Top-level help routes render. Many subarticles remain unregistered, but now arrive at an explicit unavailable-route diagnostic rather than Workspace. |

## Help And Learning Center

| Surface | Classification | Evidence |
|---|---|---|
| Learning Center landing | PARTIAL | `/help/learning` renders a router-backed topic index and truthfully identifies the Engineering Workbench as the primary current path. |
| Learning Center known topics | PARTIAL | `/help/learning/getting-started`, `engineering`, `ai`, `education`, and `advanced` render dedicated content with status, previous/next navigation, and a workbench deep link. |
| Getting Started deep link | PARTIAL | Dedicated route and content exist in source; a regression test proves the known topic renders. Installed GUI verification must use a rebuilt package. |
| Tutorials, User Guide, Manuals, Documentation, API, Concepts, Education Guide | SCAFFOLD | Top-level components render short content/indexes, not a substantive knowledge system. |
| AI Guide, API Docs, Command Reference and other Help sublinks | SCAFFOLD / PARTIAL | Components use visible `/help/.../subtopic` anchors, but `App.tsx` defines only their top-level paths. They now reach the explicit unavailable-route diagnostic; substantive articles remain missing. |
| Troubleshooting, diagnostics, shortcuts, about | SCAFFOLD | Top-level pages exist but do not constitute the required complete, source-backed documentation set. |
| Terms, privacy and SSO help links | PARTIAL | Auth surfaces reference `/help/terms`, `/help/privacy`, and `/help/sso`; none are registered, and the explicit unavailable-route diagnostic now exposes that defect. |

## Engineering And File Workflows

| Capability | Classification | Evidence |
|---|---|---|
| STEP import, isolated parser and OCCT geometry | LIVE (source/test) | Tauri commands and kernel tests execute real parsing; release parser and sidecar were installed and their hashes matched. |
| Workbench viewport and topology selection | PARTIAL | `StepViewer.tsx` implements renderer/picks/inspector paths. Installed GUI interaction was interrupted before this could be verified. |
| Measurements/validation | PARTIAL | Kernel returns real geometry and topology evidence. Interactive measurement tooling and full validation semantics remain incomplete. |
| STEP/AP242 export | PARTIAL | Native export writes real STEP bytes atomically and refuses overwrite. Installed UI flow remains unverified. |
| Project save/open/recovery | PARTIAL | Native JSON schema 2 carries project identity, timestamps, viewport/selection/measurement/validation/history metadata and remains backward-compatible with schema 1. Native fingerprinting, atomic overwrite, sibling `.bak`, structured errors, recent-project UI, and bounded schema-1 native recovery with restore/discard/corruption handling are real. Lossless restoration, stale recovery semantics, Save As and native dialogs remain. |
| External user STEP import | PARTIAL | Native file and byte ingestion paths exist. Installed UI flow remains unverified. |
| Sidecar failure | PARTIAL | Parent reports missing, timeout, protocol, UTF-8, exit and output-limit errors. Installed UI presentation of those errors remains unverified. |

## Product Domains

| Surface | Classification | Finding |
|---|---|---|
| Workspace | PARTIAL | Routed screen with local presentation/session state; it is not a durable workspace domain. |
| Projects | PARTIAL | Routed screen plus native project reference open/save paths and a workbench recent-project list with open, metadata-only removal, clear, empty, and error states; no full project identity/history lifecycle. |
| Save As application contract | PARTIAL | `domain/projectSaveAs.ts` validates `.zylforge.json` destinations, schema-2 documents, explicit overwrite, and non-error cancellation semantics. It is not wired to production UI or filesystem IPC. |
| Native dialogs / Save As UI | BLOCKED | Official Tauri dialog dependency could not be resolved because crates.io was unavailable and escalation approval returned HTTP 503. No incomplete plugin or renderer filesystem workaround remains in the tree. |
| AI | PARTIAL | Native provider registry, Windows Credential Manager boundary, credential-backed OpenAI/Anthropic/Ollama connection-test command, rustls HTTPS transport, and truthful Settings status display exist. Renderer receives metadata only. Live cloud/Ollama connectivity, deterministic HTTPS matrix, conversation, tool execution, streaming, persistence, and installed runtime remain unverified or incomplete. |
| Education | SCAFFOLD | Registry generates numerous course/student/lecturer screens. No persisted learner-instructor workflow, assignments, submissions or feedback exists. |
| Institution | SCAFFOLD | Routes/screens exist, but no trusted identity, tenancy, role or authorization boundary exists. |
| Collaboration | SCAFFOLD | Route exists; kernel sync unit types are not a collaboration product. |
| XR | PLANNED | Explicit future route only; no XR runtime. |
| Integrations/MCP | SCAFFOLD | Routes exist; the ZylForge application has no connection lifecycle, credentials or invocation boundary. |
| Administration | SCAFFOLD | Route exists without a secure administrative backend. |
| Settings | PARTIAL | `/app/settings` is registered and renders local preferences plus native credential/provider status controls. Credentials, hosted identity, and provider secrets remain outside renderer storage; current-source installer rebuild is blocked before Tauri launch, so installed Settings persistence and credential/provider workflow are not verified. |

## Immediate Remediation Order

1. Replace the global Workspace fallback with an intentional Not Found diagnostic
   page that shows the requested route and safe next actions.
2. Build a single authoritative route/command source, then test every visible
   destination against it.
3. Make Help a route-backed knowledge system: remove dead anchors or add
   truthful articles, beginning with Getting Started and core engineering
   workflows.
4. Keep unavailable menu commands disabled and explicit; do not present them as
   actionable operations. Align visible shortcuts to actual handlers.
5. Verify the installed engineering workflow manually after these repairs,
   including sample/import, selection, project save/open, export and sidecar
   failure display.
6. Complete durable local project persistence before expanding AI, Education,
   Institution, Collaboration, XR or integrations. Schema compatibility,
   overwrite backups, and recent-project metadata/UI are in place; Save As,
   native dialogs, close/recovery lifecycle, and lossless restoration remain.

## A1 Source Slice

The command registry is now authoritative for the current executable command
subset. `ApplicationMenu.tsx`, `MainNavigation.tsx`, `CommandPalette.tsx`, and
the shell keyboard handlers consume the same command IDs/actions. Disabled or
blocked commands have no executable action and are not presented as successful
operations.

Source verification after this slice: 30 frontend test files, 153 tests, and a
successful TypeScript/Vite production build. Installed GUI behavior remains
blocked/interrupted and has not been inferred from these source checks.

## Known Verification Limits

- The NSIS artifact installed successfully to
  `C:\\Projects\\zylforge-mr\\.runtime-verification\\ZylForge-0.1.0`.
- The installed app launched, and its installed parser sidecar exactly matched
  the staged release parser hash.
- Computer Use was stopped by a physical Escape key before any GUI test could
  be observed. Those runtime checks are **BLOCKED/INTERRUPTED**, not passed.
- The installer, desktop executable and parser are currently unsigned. This is
  a production distribution risk.
# Persistence Closure Verification Update (2026-08-22)

The source surface now includes an explicit project lifecycle transition
contract and a typed native file-dialog boundary. The unavailable dialog
implementation returns `NATIVE_DIALOGS_UNAVAILABLE` and performs no fake
filesystem operation. This is contract-level progress only: native dialogs,
production Save As UI/IPC, and installed Save As behavior remain blocked or
unverified. Build/native evidence passed; focused Vitest startup was blocked
by `helper_unknown_error: setup refresh had errors`.

The Help/Learning Center surface now has dedicated source routes/content for
the core engineering topics and an explicit not-found state for unknown topic
IDs. This closes the silent wildcard fallback at source level. Installed Help
navigation remains unverified, and the focused Vitest runner remains blocked by
the environment startup error noted above.

Help sublinks that lack substantive content now resolve through dedicated
unavailable-documentation routes with recovery links. They are classified as
UNAVAILABLE/PARTIAL rather than silently falling through or being presented as
complete documentation.

Viewport selection source behavior is now ray-based for both faces and edges:
screen coordinates become a camera ray, nearest tessellated triangle/segment
hits are selected, and the candidate ID is validated through the native
`select_entity` command. This is still `PARTIAL`: installed GUI interaction,
high-DPI runtime behavior, visual highlighting under all camera transforms,
and large-model performance remain unverified.

Selection gate evidence now includes a passing full offline Rust/native suite
(25 desktop, 84 kernel, parser/doc tests) and a passing production frontend
build. The frontend selection/math suite was blocked before Vitest startup by
`helper_unknown_error: setup refresh had errors`; no installed GUI selection
claim is made.
