# ZylForge Current Production Truth

See [`PRODUCTION_COMPLETION_MATRIX.md`](PRODUCTION_COMPLETION_MATRIX.md) for
the reconciled capability, evidence, dependency, and next-action matrix.

## Packaging Execution Blocker RESOLVED (2026-08-26)

The `helper_unknown_error: setup refresh had errors` blocker documented below
is **resolved**. Root cause was environmental: the execution sandbox denies
child-process creation with piped stdio (EPERM), and the Tauri CLI's native
binary requires piped-stdio helpers to run `beforeBuildCommand` during setup.
Rerunning the packaging command in a mode that permits child-process pipes
completed the full pipeline.

Produced: `target/release/bundle/nsis/ZylForge Desktop_0.1.0_x64-setup.exe`
(17.71 MB, SHA256 `99CE4A32...AF889`). Clean silent install unpacked the app
and the installed sibling `zylforge-step-parser.exe`, byte-identical to the
staged release parser (SHA256 `323DD93E...D9685`). The installed app launched
(window "ZylForge Engineering OS | Phase 1", process responding) and
terminated cleanly. Reproducible via `scripts/build-nsis.ps1`.

## Execution Environment Diagnosis (2026-08-22)

Node/npm build, Cargo tests, static inspection, and diff checks execute.
Tauri packaging does not reach Tauri: default helper, `cmd.exe`, and direct
Node invocation of the installed Tauri CLI all fail before child-process
launch with `helper_unknown_error: setup refresh had errors`. This remains an
environment execution blocker, not an application packaging result.

## Release Environment Recheck (2026-08-22)

Local dependency inspection found no `tauri-plugin-dialog`, `rfd`, or existing
Windows picker service in the project or lockfile. The current Windows crate
usage is limited to file-system APIs. Current-source packaging retries through
the default helper and `cmd.exe` both failed before process launch with
`helper_unknown_error: setup refresh had errors`.

## Release Verification Gate (2026-08-22)

Current-source NSIS packaging did not start because the execution environment
returned `helper_unknown_error: setup refresh had errors` before Tauri ran.
Existing installer, release executable, and staged parser sidecar hashes were
recorded for inventory only; clean install, launch, and GUI checks remain
`NOT VERIFIED`.

**Audit date:** 2026-08-22  
**Baseline:** `codex/zylforge-engineering-core` checkpoint `3bee30b`  
**Status vocabulary:** LIVE, PARTIAL, SCAFFOLD, MOCK, PLANNED, BLOCKED

This is an implementation record, not a marketing claim. A capability is LIVE only when its real user-to-result path is implemented and verified.

## Persisted State Contract

| State | Persisted | Restored | Validated | Authoritative owner | Classification |
|---|---|---|---|---|---|
| Project identity | Schema-2 document | Yes after verified open | Native schema/type checks | Rust project service | PERSISTED / RESTORED |
| Source reference and SHA-256 fingerprint | Yes | Source reloaded only after verification | Native path, extension, existence, fingerprint | Rust/project service | PERSISTED / RESTORED |
| Viewport camera | Yes when present | Yes when finite and structurally valid | Strict renderer parser | React viewport state, persisted through Rust | PERSISTED / RESTORED |
| Face/edge selection | One selection when present | Native topology lookup; missing IDs become explicit unresolved errors | Native `select_entity` | Rust/kernel topology | PERSISTED / RESTORED or UNRESOLVED |
| Measurements | Structured definitions with references, units, kernel fingerprint/evidence, and validity; no fabricated values | Domain restoration marks `STALE` on fingerprint change and `UNRESOLVED` when entity IDs are absent; UI measurement workflow is not yet exposed | Kernel authority | Rust/kernel | PERSISTED contract / PARTIAL workflow |
| Validation evidence | Structured rule, entity references, result, severity, evidence, timestamp, version, and source fingerprint | Domain restoration marks `STALE` or `UNRESOLVED`; UI validation workflow is not yet exposed | Kernel authority | Rust/kernel | PERSISTED contract / PARTIAL workflow |
| History | Bounded meaningful activity entries, not React transitions | Loaded as project activity metadata; no undo/redo replay claim | Project document | Rust/project service | PERSISTED / DERIVED |
| Approved operations | Structured historical approval records; reopening never executes them | Loaded as historical state only | Project document plus kernel on explicit execution | Rust/project service | PERSISTED / SESSION EXECUTION |
| Projection, presets, selection sets, active tool, visibility, annotations, preferences, export state | No | No | N/A | React/session or none | SESSION-ONLY / TRANSIENT / PLANNED |

Opening a new sample, upload, or independent STEP source clears the prior project
identity and viewport state. Explicit project-open metadata is staged until source
confirmation and successful reload complete, preventing one project from inheriting
geometry-dependent state from another.

| Capability | Status | Evidence | Backend | Persistence | Security | Tests | User journey | Remaining work |
|---|---|---|---|---|---|---|---|---|
| STEP import and isolated parse | PARTIAL | Tauri `load_step_file`/`load_step_bytes`, protocol-v1 isolated parser, OCCT fixtures | Rust/OCCT | Source/project files | 512 MiB input cap, bounded child output, timeout/crash containment, production sibling-only parser discovery | 102 Rust/native tests | Native path and direct release parser verified; installed GUI import interrupted | Rebuild after source changes; installed GUI import, topology/resource ceilings, large-model performance, broader fixtures |
| Bundled sample | PARTIAL | Embedded `box_10x20x30.step`, `load_sample_model` | Rust/OCCT | Staged temp file | Same parser boundary as user files | Native sample regression test | Native sample path and direct parser smoke verified; installed GUI load interrupted | Rebuild after source changes and complete installed desktop verification |
| Geometry viewport | PARTIAL | WebGL tessellation, orbit/zoom, face/edge picking, inspector | Kernel mesh + browser renderer | None | Geometry contract validated before render | Viewport math/selection tests | Render, navigate, pick entities | Error boundary component, highlight depth quality, large meshes, complete camera set |
| Geometry measurement/validation | PARTIAL | Volume, area, bounds, topology incidence, watertight evidence | OCCT | Project snapshot metadata | Kernel authoritative | Rust geometry tests | Inspect measured properties and topology | Interactive distance/angle tools, DFM rules, evidence report |
| Geometry planning/export | LIVE | Deterministic plan, explicit approval, OCCT execution, STEP export | Rust planner/OCCT | Real STEP output | No silent default; no overwrite | Rust + TS domain tests | Describe box, approve, build, export | More operation families |
| Project save/open/recovery | PARTIAL | Versioned `.zylforge.json` schema 2 with project identity, timestamps, viewport/selection/measurement/validation/history metadata; schema 1 compatibility; native SHA-256 fingerprint verification; atomic create and overwrite writes with sibling `.bak`; open returns the validated full document; native failures use structured error codes mapped by the renderer; recent metadata is bounded and atomically replaced; schema-1 native recovery snapshots are bounded, fingerprinted, atomically written, enumerated, restorable/discardable, corruption tolerant, and cleared after authoritative save; malformed or legacy viewport state is treated as unavailable rather than silently reused | Tauri application service | Native project reference, recent metadata, and app-data recovery directory; recovery never overwrites the authoritative project | Path/schema/size validation; strict recovery IDs; native source validation/fingerprint; corrupt recovery is reported rather than restored | 25 native tests and 168 frontend tests; stable serialized frontend suite passes in full | Save reference, reopen, detect changed source, list/open/remove/clear recent metadata, detect/restore/discard unsaved native recovery, restore validated camera/selection state when present | Save As, native dialogs, explicit close state, stale-version semantics, and lossless restoration of measurements, validation evidence, history, and remaining workbench state |
| Local Engineering Mode | LIVE | Desktop/root route enters engineering workbench without account | React/Tauri | Local project files | No fake auth gate on CAD | Boot routing tests | Launch and use CAD offline | Make local mode visually explicit throughout shell |
| Hosted authentication | BLOCKED | Account UI remains but local session minting is disabled | No identity service | None | No localStorage auth authority | Sign-in failure test | Account sign-in reports identity unavailable | Select/deploy identity service, native session boundary, reset/verification/OIDC |
| Workspaces | MOCK | Renderer context can create/switch in-memory/local state | React context only | Browser storage/state | No authoritative permission boundary | UI/context tests only | Switch local presentation context | Native persistence, members, roles, authorization, isolation |
| AI intent provider router | PARTIAL | Offline template, Ollama/OpenAI-compatible/Anthropic adapters, typed provider statuses, native credential service, credential-backed cloud connection test, bounded Ollama test, rustls HTTPS transport, and Settings-side status parser | Rust AI runtime plus native Tauri commands and typed renderer read model | Native runtime configuration and OS credential store; renderer receives status only | Secrets remain native; provider response bodies and headers are sanitized; rustls certificate/hostname verification enabled; redirects disabled for authenticated transport | 28 desktop tests; 84 kernel tests with `cloud-http`; provider contract tests; bounded rustls transport/error tests; production frontend build passed | Source cloud dispatch and sanitized result path verified; successful authenticated HTTPS/certificate-matrix integration blocked by missing local test-server fixture; no live cloud endpoint or installed UI journey verified | Deterministic local HTTPS fixture, authorized live provider tests, installed runtime, conversation cancellation/streaming |
| Engineering Copilot tools/chat | SCAFFOLD | Context sidebar with disabled tool actions and local-only composer | None | None | Does not transmit/fabricate | UI tests | View context and unavailable states | Conversation service, authorized tools, attachments, history |
| Voice/live audio | BLOCKED | Capability registry and truthful disabled controls | No STT/TTS/realtime provider | None | No fake microphone pipeline | Native capability tests | User sees explicit unavailable reason | Implement device/audio/provider pipeline |
| Settings and credentials | PARTIAL | Local Settings route plus native Windows Credential Manager boundary and metadata-only credential IPC | React local preferences + native credential service | Non-sensitive preferences in browser storage; secrets in Windows Credential Manager only | Renderer never receives raw credentials; non-Windows has explicit unavailable status; no plaintext fallback | 28 desktop tests; 84 kernel tests; production frontend build passed; focused Vitest blocked before startup | Source credential lifecycle and IPC metadata contract verified; live OS credential integration and installed Settings flow not verified | Installed runtime verification, cross-platform OS stores, credential audit, native settings scopes |
| Save As application contract | PARTIAL | `projectSaveAs.ts` validates destination extension, schema-2 document, explicit overwrite, and cancellation semantics without mutating active state | Pure TypeScript boundary; no filesystem authority | None | Rejects invalid paths/documents and requires explicit overwrite | Focused test added; command runner blocked before execution | Contract is prepared but not wired to UI/IPC | Connect to native dialog service and atomic native save |
| Native file dialogs / Save As UI | BLOCKED | Official Tauri dialog integration could not be retained because Rust dependency resolution could not reach crates.io and approval escalation returned HTTP 503 | None retained | None | Renderer filesystem authority was not expanded | Native dialog tests unavailable | No native picker or installed Save As claim | Restore official plugin when dependency network/approval is available, then implement cancellation/overwrite/Save As semantics |
| Help/Learning Center | PARTIAL | Router-backed Learning Center topic links, dedicated topic pages, explicit Not Found diagnostic | React content | Static bundled content | No external trust boundary | Route tests, 151 frontend tests | Source route flow verified; installed GUI flow not yet verified | Replace remaining dead subtopic links with substantive content and verify in a rebuilt installer |
| Product command registry | PARTIAL | Typed registry shared by menu, primary navigation, command palette, and keyboard handlers; unavailable commands have no action | React route/action definitions | None | No additional trust boundary; native operations remain authoritative | Registry, menu, navigation, palette, and 153 frontend tests | Source-level command identity, route catalog, and shortcut consistency verified | Expand only as real handlers become available; verify in rebuilt installed application |
| Education | SCAFFOLD | Routed registry/screens with lifecycle labels | None | None | No roles/tenant boundary | Registry/render tests | Browse clearly labelled surfaces | One complete learner-instructor workflow |
| Institution | SCAFFOLD | Routed administration surfaces | None | None | No tenant isolation or authorization | Registry/render tests | Browse clearly labelled surfaces | Institutional domain, persistence, isolation, authorization |
| Collaboration | SCAFFOLD | Routed honest placeholder | Existing kernel sync module is not a product collaboration service | None | No membership/permissions | Kernel sync unit tests only | View unavailable surface | Membership, comments, audit, shared persistence |
| MCP/integrations | SCAFFOLD | Routed honest placeholder | None | None | No credential/permission boundary | None | View unavailable surface | Registry, lifecycle, capability discovery, authorized invocation |
| XR | PLANNED | Routed future surface | None | None | No hardware claim | None | View future status | XR-ready model contract then runtime integration |
| Windows executable and parser sidecar | PARTIAL | NSIS installer was built, silently installed, and launched; installed sibling parser hash matched the staged release parser | Tauri/Rust/WebView2/OCCT | Clean test installation directory | Restrictive CSP, no Tauri devtools feature, least-privilege main-window capability, production parser ignores executable override | 102 Rust tests, 147 frontend tests, frontend/release builds, direct release-parser fixture smoke | Installer, files, and launch verified; GUI interaction was interrupted by Escape | Rebuild: the installed artifact predates the upload-collision and navigation fixes. Then complete installed GUI, failure-path, and clean-machine verification. |

## Immediate Build Order

1. Produce the NSIS artifact and verify installed sibling sidecar discovery,
   startup, STEP import, viewport, selection, measurements, project reopen, and
   export on an installation that does not depend on the repository tree.
2. Complete Phase 1 filesystem controls: normalized/scoped paths, overwrite
   policy, safe temporary storage, parser topology/resource ceilings, and
   release regression checks for CSP/capabilities/sidecar configuration.
3. Complete project persistence/history as the next engineering vertical slice; schema 2, atomic overwrite, backup, and full-document open are now accepted natively, but the lifecycle remains partial.
4. Build native Settings plus OS credential storage before enabling cloud AI.
5. Add engineering measurements/validation reports with kernel provenance.
6. Begin hosted identity only when its deployment boundary is chosen.
# Persistence Closure Verification Update (2026-08-22)

The project lifecycle state machine (`projectLifecycle.ts`) and typed file
dialog service boundary (`projectFileDialog.ts`) now exist at source level.
The only available adapter explicitly reports `NATIVE_DIALOGS_UNAVAILABLE`.
Neither is wired to production UI/IPC, so Save As remains `PARTIAL`, native
dialogs remain `BLOCKED`, and installed Save As remains `NOT VERIFIED`.

Verification evidence: production TypeScript/Vite build passed; offline Cargo
workspace passed with 25 desktop tests, 84 kernel tests, parser tests, and doc
tests; `git diff --check` passed. Focused Vitest could not start because the
execution environment returned `helper_unknown_error: setup refresh had
errors`. `cargo fmt --check` reports existing formatting drift in the dirty
worktree and was not applied to unrelated files.

## Help Routing Increment (2026-08-22)

The previously documented Learning Center wildcard defect is closed at source
level. The Learning Center exposes dedicated pages for Getting Started,
Engineering Workbench, Projects, STEP Import, Viewport, Selection,
Measurements, Validation, Saving Projects, Recovery, AI, Settings, Education,
and Advanced topics. Unknown learning topics now render the explicit
`Destination unavailable` diagnostic rather than silently falling back.

This is not installed GUI verification. Focused Help tests were blocked before
Vitest startup by `helper_unknown_error: setup refresh had errors`; the
production frontend build passed.

Visible Help sublinks without substantive articles now resolve to an explicit
unavailable-documentation component. This is honest routing behavior, not a
claim that those articles are implemented.

## Engineering Viewport Selection Increment (2026-08-22)

Source inspection found the former picker used 2D projected triangle/segment
tests with average projected depth, so it was not depth-aware. The picker now
constructs a camera ray, intersects tessellated triangles in normalized model
space, evaluates edge candidates by ray-to-segment distance with viewport
tolerance, and chooses the nearest deterministic candidate before calling the
Rust `select_entity` validator. New viewport math tests cover overlapping
triangles, empty-space rejection, centered rays, and edge tolerance.

This improves source-level and automated geometry authority but does not prove
installed GUI behavior. Focused Vitest was blocked before startup by
`helper_unknown_error: setup refresh had errors`; production build passed.
Viewport status remains `PARTIAL`.

## Engineering Selection Gate (2026-08-22)

Native verification completed successfully: 25 desktop tests and 84 kernel
tests passed under `cargo test --workspace --locked --offline`, including
native release-smoke model import/topology selection coverage. The production
frontend build passed. Focused frontend selection tests did not start because
of the environment helper error above. Installed runtime selection, inspector
behavior, camera transforms, model replacement, failed-load clearing, and
high-DPI behavior remain `NOT VERIFIED`.

## Reconciliation — 2026-11-29

The matrix above is a 2026-08 snapshot. A source-level re-check on 2026-11-29
found the following rows out of date. These remain **source-level** claims;
the current v0.1.1 installer has not repeated the installed-GUI journeys.

| Capability | Was | Now (source) | Evidence / remaining gap |
|------------|-----|--------------|--------------------------|
| Save As application contract | PARTIAL | LIVE (source) | `projectSave.ts` is the single authoritative save with a `saveAs` mode; `StepViewer.tsx` registers the native-dialog implementation; `projectSaveAs.test.ts` and `ApplicationMenu.test.tsx` cover the contract. Installed-GUI Save As is not re-verified. |
| Native file dialogs / Save As UI | BLOCKED | PARTIAL | `StepViewer.tsx` calls the native `dialog.saveProjectAs()` path when a project surface is mounted and refuses with an explicit `SAVE_UNAVAILABLE` error otherwise. A rebuilt installer still needs to exercise the picker. |
| Collaboration | SCAFFOLD | SCAFFOLD (honest local) | The screen now provides local team spaces and `.zylforge.json` bundle export; it does not claim a network service. No membership/authorization or realtime sync exists. |
| XR | PLANNED | PARTIAL | `XrScreen` renders the loaded OCCT shape in a fullscreen WebGL viewport and states plainly that there is no VR/AR hardware integration. |
| Help/Learning Center media | placeholder media | text-only | No `MEDIA PLACEHOLDER` marker or article image reference remains under `apps/desktop/src/docs/help/`. |
| Product command registry | PARTIAL | PARTIAL | The registry now includes the assembly route/command and duplicate engineering/AI aliases redirect to canonical screens. `productRegistry.test.ts` passes. |
