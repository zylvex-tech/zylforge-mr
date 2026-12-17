# ZylForge Production Status

The capability-by-capability production matrix is maintained in
[`docs/audit/PRODUCTION_COMPLETION_MATRIX.md`](audit/PRODUCTION_COMPLETION_MATRIX.md).

## Capability Update (2026-09-08) — brand system, engineering package, expanded materials, universal MCP, university deck

- **Brand system** — canonical [`docs/brand/BRAND.md`](brand/BRAND.md) defines the
  ZylForge identity as a product under Zylvex Technologies. Reconciled to the
  **live parent palette** extracted from `C:\Projects\zylvex-website`
  (Zinc-950 `#09090B` base, teal `#00D4C8` accent, Inter + JetBrains Mono,
  framer-motion, glass nav). Flags the parent's own teal mismatch
  (`#00D4C8` live vs `#00B4D8` brand docs) for the brand owner to reconcile.
- **Engineering package (idea → manufacture)** — new kernel module
  `crates/kernel/src/engdoc/` produces the shop-floor outputs:
  - **Technical drawings** — true orthographic projections (front/top/right) plus
    isometric, title block, and overall dimensions, generated from the loaded
    solid's measured edge polylines. Rendered as SVG in-app.
  - **Bill of materials** — mass = volume × density (never guessed), material
    rollup, per-line and total mass.
  - **Cut list** — stock grouped by form/profile/material with kerf-corrected
    purchase lengths.
  - **Assembly instructions** — ordered, numbered build steps.
  - IPC: `engdoc_generate_drawing/bom/cut_list/assembly`; frontend
    `domain/engdoc.ts` + `EngineeringPackagePanel` at `/app/engineering/package`.
  - 12 kernel tests + 4 frontend helper tests, all green.
- **Expanded materials database** — grown from 24 to **68 materials across 13
  groups** (added stainless steels, nickel superalloys, cast irons, cemented
  carbide as first-class groups; more aluminum/titanium/copper/tool-steel/plastic/
  composite grades). Every entry carries ASTM/ISO/SAE/MIL designations and passes
  physical sanity-range checks.
- **Universal MCP** - a real Model Context Protocol server at
  `mcp/zylforge-mcp/` (57 tools: 43 propose-only - 42 modelling plus release
  issuance - and 14 read/executable) exposing modelling,
  assembly diagnostics, FEA, CAM, materials, measurement, and release. Preserves the governance
  invariant structurally: MCP clients can only PROPOSE — mutating tools return an
  `approval_required` envelope with a provenance hash; execution and Ed25519
  signing stay in-app behind human approval. Provenance hashing is a byte-exact
  port of the kernel's `canonical_bytes`. Typechecks, builds, and passes a live
  MCP handshake + selftest. Spec: [`docs/mcp/UNIVERSAL_MCP.md`](mcp/UNIVERSAL_MCP.md).
  Live results come from the bundled local daemon (`127.0.0.1:8787`, auto-started
  by the desktop app); the mock bridge is only a labelled fallback.
- **Nigeria university deck** — `build-university-deck.js` generates
  `ZylForge_Nigeria_University_Deck.pptx` (18 slides, brand-correct, targeting
  FUTs / flagship federals / NUC-TETFund / private engineering schools). Built
  and structurally validated. **Visual acceptance pending** — no renderer
  (LibreOffice) in the build environment to produce page images for the visual gate.
- **Bug fixed** — the CAM `MaterialFamily`/`ToolMaterial` enums serialized as
  PascalCase but the IPC layer and frontend used lowercase wire values; added
  serde renames (`kebab-case` / explicit) so `cam_generate_toolpath` round-trips.
  This was latent (unit tests construct enums directly); caught by a full
  `tsc && vite build`.

Baselines after this update: **kernel 441 tests green**, **frontend 542 tests
green**, `tsc --noEmit` clean, `npm run build` clean, `cargo check --workspace`
clean.

Known gaps still open (next up): Tier 2 modelling ops (sphere/cone/torus/rotate/
scale/offset/sew/clean — cadrum has the FFI, not yet wrapped); photorealistic
rendering; FEA cylinder/prism meshing + sparse solver; CAM profile-from-geometry;
sketch constraints; workshop capability graph; immersive in-app UI shell overhaul;
website deployment.

## Capability Update (2026-09-07) — FEA engine, CAM toolpath, education upgrades

Following the modelling operations milestone, the following shipped:

- **FEA (Finite Element Analysis)** — linear elastic tetrahedral solver for box
  geometries. The kernel generates a structured tet mesh (Freudenthal subdivision),
  assembles element stiffness matrices (B-matrix, C-matrix), applies boundary
  conditions via penalty method, solves K·u = F with Gauss elimination, and
  computes per-element von Mises stress and safety factor. Tauri IPC commands:
  `fea_supported_check`, `fea_mesh_generate`, `fea_run_analysis`. Frontend
  `FeaPanel` at `/app/engineering/analysis`. Material library: 5 standard
  materials (A36, 6061-T6, 7075-T6, 304 Stainless, Ti-6Al-4V). Validated
  against hand-calculated simple tension (σ = F/A) and safety factor (SF = yield/σ).
  Kernel 429 tests passing.
- **CAM toolpath generation** — 2.5D milling operations: contour (outline trace
  at depth increments), pocket (zigzag fill within boundary), and drill (peck
  drilling with dwell). G-code generator produces LinuxCNC/GRBL-compatible output
  (G0/G1, M3/M5, F/S, T M6 tool change). Feeds & speeds computed from the
  existing material/tool lookup table (SFM → RPM → feed rate). Tauri IPC
  commands: `cam_feeds_speeds_lookup`, `cam_generate_toolpath`. Frontend
  `CamPanel` at `/app/engineering/manufacturing`. Kernel 429 tests passing
  (including 13 new FEA + CAM tests).
- **Education screen upgrades** — EDU-006 Portfolio → live, EDU-010 Institution
  Setup → live, EDU-011 User Management → live, EDU-016 FEA & Validation → live
  (kernel FEA now real); EDU-005 Assignments, EDU-008 Course Management,
  EDU-009 Lesson Creation, EDU-012 Licensing → coming-online. Screens live: 12/16.
  Frontend 538 tests passing.

Known gaps: FEA supports box geometry only (cylinder/prism v2); CAM supports
2.5D milling (no 3+2 or simultaneous 5-axis); no sparse solver (dense Gauss
for <1000 elements); no mesh visualization in viewport yet.

## Capability Update (2026-09-07) — loft, sweep, AI tools, native dialogs

Since the packaging verification below, the following shipped and are covered by
the kernel/verifier/frontend test suites (kernel 385, step-parser 12,
verifier 17, desktop 48 serial, frontend 538):

- **Parametric modelling** — extrude (polygon/circle profiles), boolean
  union/subtract/intersect, fillet, chamfer, loft (smooth/ruled blending
  between 2+ polygon cross-sections at different Z heights), sweep (polygon
  profile along an open polyline spine), on OCCT 8.0.0 via an isolated
  worker; 11 advertised session capabilities; parts survive save → reopen →
  re-plan with identical fingerprints and approval hashes. Loft and sweep
  validated with end-to-end geometry tests (truncated pyramid volume, L-path
  sweep volume). Known limitation: circle profiles in loft/sweep produce
  degenerate results because `SketchProfile::Circle` lacks a center position
  field — use polygon sections instead.
- **N3 academic provenance** — kernel-witnessed per-feature origin, four
  instructor assist tiers, HMAC submission attestations. The UI cannot express
  "human authored" for assistant-proposed parameters (contradictory origin
  requests are refused by the kernel).
- **N1 release certificates** — Ed25519-signed, offline-verifiable via the
  `zylforge-verify` crate (exit codes 0/10–14/2). Shop-floor verifiers hold
  only the public key.
- **Navigation** — Modelling, Submission Review, and Release panels are
  registered in the product registry, menus, and command centre; the education
  registry was pruned to the live surface (the 53 `coming-online` route stubs
  were removed and will be re-added as they become real).
- **AI modelling tool schema** — the AI Engineer can now propose all9 modelling
  operations as tool calls: create box, create cylinder, translate, extrude
  profile, boolean (union/subtract/intersect), fillet, chamfer, loft, and
  sweep. Each tool call routes through `plan_modelling_operation` → HMAC
  approval → isolated OCCT worker. The system prompt teaches the model when
  and how to use each tool, including loft's multi-section blending and
  sweep's profile-along-path semantics. Previously only7 were exposed.
- **Multi-step AI design** — the system prompt now supports sequential tool
  calls: the AI can propose a multi-step plan (e.g. "create plate → fillet
  edges → subtract holes"), issuing one tool call per turn. Each step is
  individually approved and executed.
- **Native file dialogs** — `tauri-plugin-dialog` added; Open Project now
  opens a native OS file picker (Windows Explorer) instead of requiring manual
  path entry. Save As dialog available when no project path is set.

## Runtime Walkthrough (2026-09-07) — end-to-end N1 round trip confirmed

A full runtime walkthrough of the installed Tauri desktop app confirmed:

- **STEP export path resolution** — relative paths now resolve against the
  application's working directory; parent directories are auto-created. Export
  to `C:\exports\box.step` succeeds without manual directory setup.
- **Model fingerprint auto-population** — `get_session_model_fingerprint` IPC
  command returns the active session model's fingerprint, auto-filling the
  Release Certificate panel.
- **N1 sign/verify round trip** — geometry creation → STEP export → Ed25519
  signing → JSON certificate → standalone verification → "Authentic" verdict.
  The verify IPC correctly uses camelCase (`stepPath`) for Tauri v2.
- **Theme switching** — all 6 themes (Forge Night, Cryogenic, Blueprint Lab,
  Titanium, Spectral, Light) now visually switch `--ind-*` tokens alongside
  `--zf-*` tokens. Previously, `--ind-*` variables in `industrial.css` were
  hardcoded to the "core" palette.
- **Font scaling** — Ctrl+Plus/Minus/0 keyboard shortcuts adjust font scale
  (0.8×–1.6×), persisted in localStorage.
- **Governance form styling** — inputs, labels, and blocks use consistent
  spacing, focus rings, and theme-aware tokens.

Known gaps, stated plainly: no workshop capability
graph, no sketch constraints (profiles are numeric), AP242 export (ships
AP214), cross-platform clients. Test-infrastructure note: the desktop Rust
suite must run with `--test-threads=1` (OCCT worker startup contends under
parallelism).

## Release Packaging Blocker RESOLVED (2026-08-26)

The `helper_unknown_error: setup refresh had errors` blocker that prevented any
current-source Tauri packaging is **resolved**. Root cause was environmental:
the execution sandbox denied child-process creation with piped stdio (EPERM),
which the Tauri CLI's native binary requires to run its `beforeBuildCommand`
helpers during setup. Running the packaging command with the wider execution
mode that permits child-process pipes completed the full pipeline.

Produced and verified:

- Installer: `target/release/bundle/nsis/ZylForge Desktop_0.1.0_x64-setup.exe`
  (17.71 MB, SHA256 `99CE4A32CA4C8C0E519B37343F0A75D61F2B7EFE87222BBAE4B4952FB94AF889`).
- Clean silent install unpacked `zylforge-desktop.exe` plus the installed
  sibling `zylforge-step-parser.exe`, whose SHA256
  (`323DD93EEE0EE53280BCC6B54DE7B48BABBB5C1C5BD728BB554ACB8A724D9685`) exactly
  matches the staged release parser, satisfying production sibling-only sidecar
  discovery.
- Installed app launched successfully (window "ZylForge Engineering OS | Phase
  1", process responding) and terminated cleanly.

Reproducible via `scripts/build-nsis.ps1` (optionally `-Verify`). This closes
the packaging gate for the current source tree; broader installed GUI workflow
verification remains outstanding.

## Execution Environment Diagnosis (2026-08-22)

Ordinary `node`, `npm.cmd run build`, Cargo tests, repository inspection, and
static checks execute successfully. Tauri packaging fails before the child
process starts through the default helper, `cmd.exe`, and direct
`node .../@tauri-apps/cli/tauri.js` invocation with the same
`helper_unknown_error: setup refresh had errors`. This is classified as an
execution-layer environment blocker, not a Tauri build failure.

## Release Environment Recheck (2026-08-22)

No local native dialog implementation is available: project manifests and
Cargo.lock contain no `tauri-plugin-dialog`, `rfd`, or Windows picker service;
the current Windows dependency is file-system-only. Current-source NSIS
packaging was retried through the default helper and `cmd.exe`, and both were
blocked before process launch by `helper_unknown_error: setup refresh had errors`.

## Release Verification Gate (2026-08-22)

The requested current-source NSIS rebuild could not start: the command
environment returned `helper_unknown_error: setup refresh had errors` before
invoking Tauri. Existing release artifacts were inspected and hashed only as
files; they are not treated as current-source runtime evidence. No clean
installation or installed GUI verification was performed.

## Release Verification Gate — update (2026-09-23)

The current-source NSIS rebuild **now starts and completes**: `npx tauri build
--bundles nsis` (found-state Tauri CLI + win32 native binary, no installs) ran the
full pipeline — `beforeBuildCommand` (sidecar prep, `tsc` 0 errors, vite build ✓),
release profile (7m 43s) — and produced
`target/release/bundle/nsis/ZylForge Desktop_0.1.0_x64-setup.exe`: **21,399,870 bytes,
SHA256 `AA1B6530833421E538C8D9AB2CA8B4C7B62A879E9C1E8A86F583027BEA9F50DB`** (app exe
53,527,552 bytes, SHA256 `44EEE877EBA47BB35AC0786BA72B72609A359A21E19B26A889D152E41C6E6145`).
The 2026-08-22 `helper_unknown_error: setup refresh had errors` did not recur.

Scope of this evidence: **file/build level only** — no installation, no installed-app
launch, and no GUI verification were performed (runtime legs are outside this session's
evidence rules; this is not runtime evidence). The bundle is **unsigned** — code signing
is formally descoped pending certificate procurement (`docs/architecture/ROADMAP.md`
descope, 2026-09-23), so Windows SmartScreen will warn. The separate release-build
"159×27 stub window" defect remains **OPEN** (source forensics complete, runtime repro
required — see `docs/audit/WAVE1_EXECUTION_BOARD.md` PH-08). The 2026-08-22 gate record
above stands as written for its date.

## Persistence Closure Verification (2026-08-22)

The bounded persistence increment adds a source-level project lifecycle state
machine and a typed project file-dialog boundary. The unavailable adapter
returns the explicit `NATIVE_DIALOGS_UNAVAILABLE` error; it does not invent a
path or claim native picker support.

Status remains `PERSISTENCE STATUS: PARTIAL`. Native Windows dialogs, the
production Save As UI/IPC journey, and installed Save As verification remain
blocked and are not claimed as LIVE. The production frontend build passed and
the offline Cargo workspace passed (25 desktop tests, 84 kernel tests, parser
and doc tests). Focused Vitest execution was blocked before runner startup by
the environment error `helper_unknown_error: setup refresh had errors`.

## Help Routing Increment (2026-08-22)

The Learning Center routing defect is fixed at source level. Registered
learning topics now have dedicated substantive content, and unknown
`/help/learning/:topic` paths render the explicit navigation diagnostic instead
of silently falling back to Getting Started. Production build passed. Focused
Help Vitest execution remains environment-blocked before runner startup.

Visible Help article links without substantive content now resolve to an
explicit unavailable-documentation page with useful next steps. They no longer
depend on the global wildcard diagnostic or risk appearing to succeed through
an unrelated route.

## Local Settings Increment (2026-08-22)

The source-level Settings slice is implemented at `/app/settings`. It validates
and persists only non-sensitive local preferences (theme through the existing
theme context, reduced motion, engineering units, and startup route) under the
`zf-local-settings` browser-storage key. Renderer settings do not own credentials,
hosted identity, authorization, or provider secrets. The production frontend
build passed; installed restart persistence and native credential/keychain
configuration remain `NOT VERIFIED`/`PLANNED`, and focused Vitest startup remains
blocked by the execution-helper environment error.

## Settings → AI Provider Boundary Increment (2026-08-22)

The existing native AI architecture was extended rather than duplicated. The
kernel already contains typed configuration resolution, Ollama probing and
inference, OpenAI-compatible and Anthropic adapters, provider selection, and a
stable error taxonomy. Settings now has a typed provider configuration/status
read model and reads the native `ai_capabilities` result, showing states such as
`READY`, `NOT_CONFIGURED`, `UNREACHABLE`, and `DISABLED` with user-facing reasons.

No raw credential is returned to the renderer, no `getApiKey` command was added,
and no cloud connectivity is fabricated. The current desktop build's HTTP
transport intentionally supports local plaintext Ollama only; HTTPS cloud
transport and OS credential/keychain storage remain incomplete. Kernel AI tests
passed (84 total kernel tests), and the production frontend build passed. The
focused Vitest runner remains blocked before startup by
`helper_unknown_error: setup refresh had errors`.

Status remains: Settings `PARTIAL`; provider configuration `PARTIAL`; Ollama
source path `PARTIAL` (runtime may honestly report `UNREACHABLE`); credential
storage `BLOCKED/PLANNED`; Copilot conversation `PARTIAL` and not connected to
this new Settings read model.

## Native Credential Boundary + Provider Test Increment (2026-08-22)

The desktop native layer now owns a typed credential service backed by Windows
Credential Manager on Windows. Credentials are namespaced as
`zylforge/<provider>/<profile>`; the renderer receives only provider/profile
metadata and `NOT_CONFIGURED`, `CONFIGURED`, `UNAVAILABLE`, or `ERROR` status.
No raw secret, authorization header, secret-bearing URL, or credential value is
returned by IPC or included in diagnostics. Non-Windows builds report the
credential backend as unavailable rather than falling back to plaintext.

Settings now exposes native credential status, transient set/remove controls,
and a native Ollama connection-test action. The test uses the existing kernel
Ollama provider and bounded HTTP probing; it reports `READY`, `NOT_CONFIGURED`,
`UNREACHABLE`, or an explicit transport/configuration result. OpenAI-compatible
and Anthropic-compatible tests remain transport-unavailable while the current
build lacks HTTPS/TLS support.

Native desktop tests passed (28 tests), kernel AI tests passed (84 tests), and
the production frontend build passed. Vitest remains `TEST EXECUTION BLOCKED`
before startup by `helper_unknown_error: setup refresh had errors`. No live
Ollama service was detected in the current environment, so Ollama runtime state
is `NOT VERIFIED` rather than being called READY.

## Native HTTPS/TLS Transport Increment (2026-08-22)

The existing reqwest transport now enables its already locked `rustls` feature,
including platform certificate verification, and disables automatic redirects
for authenticated provider requests. No invalid-certificate or hostname
verification bypass was added. The existing OpenAI-compatible and Anthropic
adapters therefore have a compiled HTTPS-capable transport path; Ollama remains
on the same provider transport and continues to support local HTTP.

The TLS-enabled kernel feature compiled and passed all 84 kernel tests. Desktop
native tests passed (28), and the production frontend build passed. This is
source/compile verified, not live cloud verified: no authorized cloud
credential or endpoint was available, no live Ollama service was detected, and
installed runtime verification was not performed. Vitest remains blocked before
startup by `helper_unknown_error: setup refresh had errors`.

Status: TLS transport `PARTIAL`; OpenAI-compatible `PARTIAL`; Anthropic
`PARTIAL`; Ollama `PARTIAL/NOT VERIFIED`; credential service `PARTIAL`;
Settings `PARTIAL`; Copilot `PARTIAL`.

## Native Credential-Backed Cloud Connection Tests (2026-08-22)

The existing `test_ai_provider_connection` command now supports the existing
OpenAI-compatible and Anthropic adapters in addition to Ollama. For cloud
providers it retrieves the credential only inside the native process, builds
the provider-specific authenticated request through the existing adapter and
rustls transport, and returns only a sanitized status/model/reason result.
Missing credentials return `NOT_CONFIGURED`; authentication maps to
`AUTH_REQUIRED`; transport/timeout maps to `UNREACHABLE`; provider bodies,
headers, URLs containing secrets, and credential values are not returned.

The provider error mapper was tightened to omit response-body snippets from
diagnostics. Native desktop tests passed (28), kernel AI tests passed (84 with
`cloud-http`), and the production frontend build passed. Deterministic local
HTTPS provider integration tests and live authorized cloud tests remain
unimplemented/not verified. Vitest remains blocked before startup by
`helper_unknown_error: setup refresh had errors`.

## Installed Settings / Credential / Provider Verification Gate (2026-08-22)

The required current-source NSIS rebuild was attempted from
`apps/desktop` with `npm.cmd run tauri build -- --bundles nsis`. The command
was rejected before child-process launch with
`helper_unknown_error: setup refresh had errors`. Because the current source
could not produce a new installer, the previously generated installer was not
substituted and no clean installation, installed Settings workflow, credential
lifecycle, or installed provider test was performed.

This gate is `BLOCKED` at packaging/execution setup. Existing source/native
evidence remains separate from packaged-runtime evidence; production statuses
are unchanged.

The available dependency cache contains reqwest/rustls but no deterministic
HTTPS test-server/certificate generator. Safe transport-level integration
checks now exercise the real rustls client against bounded unreachable HTTPS
endpoints and verify no secret-bearing diagnostics; successful authenticated
HTTPS and certificate-matrix integration remains `BLOCKED` pending a local
test-server dependency or equivalent approved fixture.

## Engineering Viewport Selection Increment (2026-08-22)

The prior picker was projection-based: projected triangle containment and
screen-space segment proximity selected candidates, then average projected
depth was used for ordering. It was not depth-aware ray picking. The bounded
increment adds normalized screen-ray construction, world-space ray/triangle
intersection, and ray-to-edge-segment tolerance with nearest-hit ordering.
Candidates still pass through the Rust `select_entity` authority boundary.
Production build passed. Focused Vitest startup remains environment-blocked;
installed GUI selection remains not verified.

## Engineering Selection Gate (2026-08-22)

Full offline Cargo workspace verification passed: 25 desktop/native tests,
84 kernel tests, parser tests, and doc tests. Production frontend build passed
after the ray-picker change. The focused frontend selection/math Vitest command
did not start because the environment returned
`helper_unknown_error: setup refresh had errors`. No installed application or
GUI selection evidence was produced.

**As of:** 2026-08-21

This document is an executable-status record, not a roadmap claim.

## Verified real workflows

- Rust workspace tests: 100 passing (84 kernel, 16 desktop/native).
- STEP import through isolated parser and OCCT geometry engine.
- Real mesh payload, topology selection, measurements, watertight checks, and
  geometry validation.
- Project save/open with schema checks, source fingerprint verification, atomic
  overwrite replacement, and a sibling `.bak` backup of the prior document.
- Project open/save failures now cross the native boundary as structured
  machine-readable error codes and are mapped to actionable frontend messages;
  this does not yet provide native dialogs or complete lifecycle recovery.
- Native recent-project metadata is durable, bounded, corruption-tolerant,
  atomically replaced on Windows with a sibling backup, and updated after
  successful project save/open. The workbench lists recent projects, opens a
  selected entry through the validated project-open path, and supports
  metadata-only removal and clear-history actions with explicit empty/error
  states.
- Project documents now use schema 2 with project identity, creation/modification
  timestamps, viewport, selection, measurement, validation and history metadata;
  the native service accepts schema 1 and 2, rejects incomplete/future schemas,
  and reports the actual opened schema version.
- Deterministic natural-language geometry planning with explicit approval,
  kernel execution, and STEP export.
- Native AI provider registry with honest offline template, OpenAI-compatible,
  Anthropic, and local Ollama adapters. Provider selection and failover are
  tested; credentials stay in the native process.
- AI workbench now displays provider provenance and never presents the offline
  template as a language model.
- The application shell now includes a persistent right-side AI engineering
  context surface. It reports the current route and native provider state, and
  keeps conversation/tool/voice controls disabled until those services exist.
- File-menu Open Project, Save, Import, and Export entries now route to the
  corresponding live workbench controls and are labelled contextual rather
  than planned. They reuse the same validated file workflows as the workbench.
- The persistent AI sidebar now has a keyboard-accessible prompt composer. In
  browser preview or before conversation execution is connected, prompts stay
  local and the UI reports that they were not sent instead of fabricating a
  model response.
- Frontend verification is green: 33 Vitest files and 168 tests pass with a
  single worker and file parallelism disabled. Unrestricted file parallelism
  reproducibly starved jsdom workers and caused different 5-second timeouts;
  every affected test passed independently, so the stable command now encodes
  the proven Windows execution mode without weakening assertions or timeouts.
- STEP ingestion now rejects multi-solid files explicitly instead of silently
  dropping additional bodies. Closed-shell status uses exact face-to-edge
  incidence evidence; orientation consistency remains explicitly unevaluated.
- The isolated parser protocol is versioned. STEP input is capped at 512 MiB,
  parser stdout at 256 MiB, and retained stderr at 64 KiB. Parent-side pipe
  draining remains concurrent so a verbose child cannot deadlock the process.
- Development can select a parser with `ZYLFORGE_STEP_PARSER`; production
  discovery ignores that override and accepts only the installed sibling
  executable.
- Tauri now prepares a target-triple-named parser sidecar for debug/release and
  declares it through `bundle.externalBin`. The staged release binary exactly
  matches the compiled release parser and successfully parsed the box fixture
  through protocol v1 with real mesh, topology, and measurement output.
- The WebView now has a non-null restrictive CSP, the Tauri `devtools` feature
  is removed, and the main-window capability is reduced from `core:default` to
  the event permission plus an explicit internal-devtools denial. This
  configuration passes `cargo check -p zylforge-desktop`.

## Explicit limitations

- The current checked-in HTTP transport has no TLS backend. Local Ollama over
  HTTP can be real when available; HTTPS cloud providers remain unavailable in
  this build until a TLS-enabled transport is added and tested.
- Speech-to-text, microphone conversation, and realtime voice are correctly
  disabled because no native STT/realtime service is implemented.
- The AI sidebar is a context/control surface, not a functioning conversation
  service yet. Chat, tool execution, skill invocation, and workflow execution
  remain unavailable and are disabled in the UI.
- Education, institutional authorization, MCP integrations, collaboration,
  and XR are routed product surfaces but are not production backends.
- Authentication UI is present, but there is no trusted identity/session
  service. It must not be described as enterprise authentication.
- Project persistence is still partial: overwrite replacement and `.bak`
  preservation are native and tested, open returns the validated full document,
  structured errors cross the IPC boundary, recent-project UI is wired, and
  unsaved loaded-model state now has a bounded schema-1 native recovery snapshot
  with native SHA-256 source identity, atomic replacement, enumeration, restore,
  discard, corruption detection and cleanup after authoritative save. There is
  still no Save As/native-dialog flow. Recovery currently restores the model and
  identity/summary state and validated camera/selection state where present. Schema
  2 now also has strict structured contracts for measurement definitions, validation
  evidence, project activity history, and approved operations; stale or missing
  entity references are marked explicitly. The UI workflows for creating those
  records and complete installed-runtime restoration remain unverified.
- Native dialog integration is currently ENVIRONMENT BLOCKED. The official
  Tauri dialog packages were selected, but Cargo could not reach crates.io and
  the required network escalation failed because the approval service returned
  HTTP 503. The unverified dependency/configuration was removed; no renderer
  filesystem workaround was introduced.
- A Tauri NSIS bundle was not produced in this run because the command approval
  service failed before launching Tauri. Therefore installer contents,
  installed sidecar placement, clean-machine startup, and packaged drag/drop
  remain unverified.

## Release decision

**Not production ready.** The engineering core is a credible verified vertical
slice and the source-side release boundary is materially stronger. Release
readiness is still blocked on producing and testing the installer artifact,
then completing filesystem hardening, project durability, identity, cloud
transport, AI tools and attachments, voice, education/institutional services,
integrations, XR, and a real public website deployment.
