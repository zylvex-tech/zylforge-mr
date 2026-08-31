# ZylForge-MR Forensic Diagnostic Report

Audit date: 2026-08-24  
Repository: `C:\Projects\zylforge-mr`  
Branch: `codex/zylforge-engineering-core`  
HEAD: `3bee30b` (`chore: snapshot before Phase 0 reconciliation pass`)

## Scope And Evidence Rule

This is a read-only source, configuration, build, test, and architecture audit. No production source or configuration was changed. Existing dirty-worktree changes were preserved.

Status labels mean:

- `IMPLEMENTED`: source and a complete verified path exist.
- `PARTIAL`: a bounded slice exists, but the intended workflow is incomplete or runtime evidence is missing.
- `MISSING`: no production implementation was found.
- `UNVERIFIED`: the source suggests a capability, but the required runtime/deployment evidence was not obtained.
- `SCAFFOLD/ASPIRATIONAL`: UI, route, documentation, or registry text exists without the underlying capability.

## Executive Truth

ZylForge today is a Tauri desktop application with one substantive engineering vertical: isolated STEP ingestion, OCCT-derived measurements/topology/mesh, topology-aware selection, deterministic box planning, explicit approval, project persistence, and STEP export. The Rust AI layer is a provider-neutral intent adapter with honest provenance, not an agent platform.

It is not yet an AI-native Engineering Operating System. There is no FEA or material/standards solver, no CAM or machine-output path, no CNC/HIL safety layer, no external-application connector bus, no MCP runtime, no plugin/tool registry, no Socratic verification gate, no bundled local model, no trusted hosted identity, and no CI/release pipeline. The application can build and test locally, but current-source installer and installed-runtime evidence remain unverified.

The most important safety issue is architectural: untrusted renderer-supplied `PlannedOperation` values can reach in-process OCCT primitive creation/export. Only finite/positive dimensions are checked; there is no plan capability token, maximum size/complexity budget, job isolation, or crash supervisor.

## Verification Ledger

| Command | Result | Evidence |
|---|---|---|
| `cargo check --workspace` | Exit 0 | Two warnings: unused `atomic_create_project`; unused `CredentialStatus::Unavailable`. |
| `cargo test --workspace --locked --offline` | Exit 0 | 28 desktop tests, 87 kernel tests, parser/doc tests; 115 tests passed, 0 failed. |
| `npm.cmd run build` from `apps/desktop` | Exit 0 | `tsc && vite build`; Vite transformed 129 modules and emitted `dist`. |
| `npm.cmd test` from `apps/desktop` | Exit 0 | 39 test files, 189 tests passed; duration 84.01 s. Deprecation warnings for Vite/esbuild options. |
| `cargo clippy --workspace --all-targets --all-features -- -D warnings` | Exit 1 | `manual_pattern_char_comparison` in `cloud.rs:49`; `large_enum_variant` in `isolated_parser.rs:66`. |
| `cargo fmt --all -- --check` | Exit 1 | Existing formatting diffs across credential, AI, parser, geometry, and plan files. |
| `npm.cmd audit --omit=dev` | Exit 1 | Two moderate React Router advisories (CVE-2025-68470 and GHSA-337j-9hxr-rhxg). |
| `npm.cmd ls react-router-dom react-router esbuild --depth=2` | Exit 1 | Installed `esbuild@0.21.5` is invalid for nested Vitest/Vite peer range `^0.27.0 || ^0.28.0`. |
| `cargo audit --json` | Exit 1 | `cargo-audit` is not installed; native dependency advisory status is unverified. |
| CI directory inspection | No `.github` directory | No repository CI workflow was found. |

Prior runtime evidence in the audit ledger shows the native Tauri shell rendering real OCCT geometry (6 faces, 12 edges, 6,000 mm3 volume, watertight sample). A native sign-in attempt honestly reported: `Hosted identity is not configured. Use Local Engineering Mode for offline CAD.` This is runtime evidence for the bounded desktop slice, not evidence for the missing product subsystems.

## Pillar 1: Architecture And IPC Boundaries

### Current State

| Boundary | Status | Evidence |
|---|---|---|
| React frontend | `IMPLEMENTED` | `apps/desktop/index.html:11` -> `src/main.tsx` -> `src/App.tsx`. |
| Tauri host | `IMPLEMENTED` | `apps/desktop/src-tauri/src/main.rs`; shared `AppState` owns geometry, AI, and last shape. |
| Rust kernel | `IMPLEMENTED/PARTIAL` | Workspace crates are `kernel`, `step-parser`, and `desktop`; kernel contains OCCT, EIM, planning, sync, and AI adapters. |
| STEP ingestion | `IMPLEMENTED` for containment | `isolated_parser.rs:123-140` validates regular files and 512 MiB input; child stdout/stderr are bounded; timeout/kill and malformed protocol are mapped to `KernelError` (`:156-271`). |
| STEP child boundary | `IMPLEMENTED` | `step-parser/src/main.rs:57-98` performs OCCT parsing/topology checks; parent receives plain `ShapeData`, never an OCCT handle (`geometry/mod.rs:124-166`). |
| Primitive creation/export | `PARTIAL` and unsafe for production scale | `main.rs:943-979` and `occt_ffi.rs:44-78` run OCCT in the Tauri process. |
| AI IPC | `PARTIAL` | `main.rs:905-909` holds `AiRuntime` mutex during synchronous provider work; `transport.rs:74-129` uses blocking reqwest. |

All Tauri commands are synchronous. No `async fn`, `spawn_blocking`, geometry worker pool, job queue, cancellation token, watchdog, or supervisor exists. `load_and_serialize` holds the geometry mutex while waiting for the parser child (`main.rs:61-70`). A slow provider holds the AI mutex. The isolated parser protects the parent from parser crashes, but does not isolate generated geometry or export.

Typed `KernelError` propagation exists and parser abnormal exits are contained. There is no `catch_unwind`, global panic hook, native C++ exception bridge, crash reporter, restart policy, Windows Job Object, memory/CPU quota, restricted token, or signed sidecar verification. Startup failure exits the process (`main.rs:1229-1274`), and `kernel::init` uses unconditional logger initialization (`lib.rs:13-17`).

### Missing Gaps

- Move every OCCT operation, including primitive creation and export, behind a bounded worker process or equivalent native supervisor.
- Add a versioned IPC contract with job IDs, cancellation, deadlines, resource budgets, and structured error codes.
- Add a server-issued plan capability/approval token; do not accept a renderer-deserialized operation as authority.
- Restrict file paths to native picker grants or approved workspace roots. `save_project_file`, `open_project_file`, and STEP export currently accept caller-supplied paths; extension/schema checks are not authorization.
- Add crash telemetry, restart/quarantine behavior, and sidecar integrity verification.

## Pillar 2: Deterministic Engine And Safety Constraints

### Current State

- Real OCCT values are measured for volume, area, bounds, faces, edges, mesh, and topology (`geometry/mod.rs:92-121,153-166`).
- STEP child validation rejects non-watertight/open/non-manifold results (`step-parser/src/main.rs:62-82`). Orientation consistency is explicitly `not_evaluated` (`geometry/mod.rs:65-88,120`).
- The deterministic planner recognizes one operation, an axis-aligned box (`plan/mod.rs:14-20,70-129`). It parses dimensions from request text and rejects unsupported/under-specified requests.
- AI provider output is schema-normalized, kernel-stamped, and forced to `validated: false` with `TrustLevel::AiSuggestion` (`ai/intent.rs:182-295`).
- `EngineeringIntent::validate` only checks for missing requirements and unvalidated constraints (`eim/mod.rs:66-80`). It is not a physics or units solver.

### Critical Safety Gaps

- No FEA, stress, strain, displacement, factor-of-safety, material-limit, fatigue, thermal, ISO, BS, ASME, ASTM, or engineering-standard implementation exists in the production crate graph.
- No deterministic unit dimensional-analysis engine, constraint solver, load-case model, proof artifact, or solver result provenance exists.
- `execute_geometry_operation` accepts a caller-supplied `PlannedOperation` directly (`main.rs:934-951`). There is no server-issued plan ID, signature, hash, expiry, replay protection, or persisted approval record. A renderer can bypass `plan_geometry_operation`.
- `OcctShape::make_box` checks only finite and positive dimensions (`occt_ffi.rs:54-68`). There are no upper dimension, volume, topology, tessellation, CPU, or memory limits. Very large finite values can reach in-process OCCT.
- `export_geometry_operation` rebuilds from caller-supplied dimensions (`main.rs:954-979`) and does not prove that the operation was produced by the planner or passed a safety gate.
- There is no manufacturing artifact path today, so no current G-code/CNC injection path was found. The absence of a machine output path is a missing capability, not a safety guarantee for future output.

### Classification

Geometry integrity: `PARTIAL/VERIFIED SLICE`. Engineering safety engine: `MISSING`. Deterministic approval boundary: `PARTIAL/BYPASSABLE`. Manufacturing readiness: `MISSING`.

## Pillar 3: Hardware-In-The-Loop And Machines

### Current State

No production implementation was found for G-code, DXF, CAM toolpaths, post-processors, Fangling, Fanuc, plasma/CNC controller interfaces, machine HIL protocols, kerf compensation, feed-rate validation, z-axis collision checks, rapid-motion checks, or machine-envelope validation. Targeted searches under `apps/desktop/src`, `src-tauri/src`, `crates/kernel/src`, and `crates/step-parser/src` returned only UI wording, test fixture text, or unrelated `collision-safe` temp-file naming.

The workbench has a STEP export path only. Its manufacturing tab explicitly says values are not estimated and displays exact geometry measurements, not a toolpath or machine program (`StepViewer.tsx:1389-1400`).

### Missing Gaps

- Machine profile schema: envelope, axes, limits, controller dialect, units, coordinate systems, tool library, and safe retract policy.
- Deterministic toolpath generation and post-processing with signed/versioned processor definitions.
- Static validators for stock bounds, bounding box, kerf offsets, tool diameter, rapid/feed limits, z-clearance, spindle/plasma constraints, collisions, and reachable machine state.
- Dry-run/simulation, controller-specific output tests, HIL test fixtures, dual approval, immutable artifact hashes, and a physical-machine interlock policy.

### Classification

HIL/CAM/machine output: `MISSING` (strategic P0 before any machine integration; current app has no direct machine-output route).

## Pillar 4: Extensibility And Connector Bus

### Current State

The only external process is the STEP parser sidecar. No production Fusion, Inventor, AutoCAD, Illustrator, Premiere, Blender, Unreal, Unity, FreeCAD, SolidWorks, KiCad, Rhino/Grasshopper, Siemens NX, CATIA, Abaqus, or MATLAB bridge was found. No gRPC, WebSocket, JSON-RPC, stdio MCP transport, plugin loader, adapter registry, capability registry, permission broker, lifecycle manager, version negotiation, health/reconnect state, or dynamic tool UI exists under the product source tree.

`DomainScreens.tsx:163-177` labels MCP Connections `coming-online`, Plugins `planned`, and Stitch/Playwright/GitHub `future`. `/app/integrations` and `/app/integrations/mcp` both render the same scaffold (`App.tsx:195-197`). `opencode.json` is agent-harness configuration, not a ZylForge connector runtime. Planning/research documents are not implementation evidence.

### Missing Gaps

- A versioned adapter contract with typed capabilities, health, lifecycle, permissions, and audit events.
- A policy broker between renderer/AI and external tools; no arbitrary scripts, paths, or controller commands should be directly exposed.
- Connector process isolation, credential ownership, consent, cancellation, retries, rate limits, and artifact provenance.
- MCP host/client lifecycle: protocol initialization, capability discovery, transport/authentication, reconnect, tool/resource/prompt schemas, and invocation audit.

### Classification

Connector bus: `MISSING`. Product integration routes: `SCAFFOLD/ASPIRATIONAL`. External integrations: `MISSING`.

## Pillar 5: Socratic Gatekeeper And Educational Guards

### Current State

The AI runtime is a bounded intent stack: deterministic template, OpenAI-compatible, Anthropic, and local Ollama adapters; provider selection/failover; schema parsing; provenance; and explicit unavailable states (`crates/kernel/src/ai`). It is not a conversational agent runtime.

The frontend is explicit about the gap. `AIContextSidebar.tsx:42-49` says prompts are kept local and not sent; `:64-78` disables inspect/report/workflow actions and voice. There is no agent graph, tool-calling loop, context/memory service, approval broker, or durable conversation state. `test_ai_provider_connection` performs a one-shot probe and does not update the live `AppState.ai` registry.

No Socratic challenge layer, step-by-step physics proof, student parameter verification, misconception detection, rubric, instructor review, or AI-to-FEA-to-CAM approval chain exists. The current explicit approval is only a generic box-operation confirmation in `StepViewer.tsx:680-780`, not an educational safety gate.

Credential handling is safer than renderer storage: Windows Credential Manager is used (`credential.rs:34-106`). However runtime configuration remains environment-loaded at startup (`ai/config.rs:77-135`); saving a credential in Settings does not reconfigure the existing `AiRuntime`.

### Classification

Provider-backed intent: `PARTIAL`. Conversation/tool/agent execution: `MISSING`. Socratic/educational gate: `MISSING`. Trusted authorization: `MISSING`.

## Pillar 6: Air-Gapped And Deployment Readiness

### Current State

- Offline geometry is real: the STEP sidecar is bundled/prepared by `scripts/prepare-sidecar.mjs:11-55`, and Tauri declares only that external binary (`tauri.conf.json:27-30`).
- `assets/models` contains four STEP fixtures only; no GGUF, ONNX, safetensors, llama.cpp runtime, or local model weights were found.
- Ollama is an external localhost service. Its provider explicitly does not auto-pull models (`ai/providers/local.rs:9-15`), so model-backed offline AI requires separately installed software and model data.
- The Tauri CSP is restrictive and the default capability grants only core events plus an internal-devtools denial (`tauri.conf.json:23-25`, `capabilities/default.json:1-9`). This is a positive baseline, not a complete deployment security model.
- No `.github` CI workflow, release automation, Docker/IaC, or deployment manifest exists. `apps/web` has no package/config entrypoint; `apps/mobile` and `apps/mr` are absent despite README target structure.
- Tauri packaging and clean-install startup are unverified; historical release records document helper/process-launch failures before Tauri starts.

### Test And Build Health

The local source build and tests are currently reproducible enough for the Rust workspace and frontend build, but quality gates are not clean: strict Clippy fails, `cargo fmt --check` fails, two production npm advisories remain, and `npm ls` reports an invalid esbuild/Vitest dependency relationship. Native advisory scanning is `UNVERIFIED` because `cargo-audit` is not installed. Full Vitest is green when run from the correct `apps/desktop` working directory; an invocation from the repository root without the project config produced `document is not defined`, demonstrating command-context fragility.

### Classification

Air-gapped geometry: `IMPLEMENTED/PARTIAL`. Air-gapped model inference: `MISSING`. Packaging: `PARTIAL/UNVERIFIED`. CI/CD: `MISSING`. Clean deployment: `UNVERIFIED/BLOCKED`.

## Technical Debt And Critical Vulnerability Matrix

| ID | Severity | Finding | Evidence | Consequence |
|---|---|---|---|---|
| F-01 | P1; P0 before machine enablement | Renderer can submit arbitrary finite positive box dimensions directly to in-process OCCT; no complexity/resource budget. | `main.rs:934-951`; `occt_ffi.rs:54-68` | Native crash, OOM, UI starvation, or denial of service. |
| F-02 | P1 | Geometry/export commands are synchronous and mutex-held; no cancellable job boundary. | `main.rs:61-70,905-909`; `transport.rs:74-129` | Long operations block command threads and serialize work. |
| F-03 | P1 | No panic/native exception supervisor or restart/quarantine path. | `main.rs:1229-1274`; no `catch_unwind`/watchdog/supervisor in source. | A native fault can terminate the desktop process; recovery is not durable. |
| F-04 | P1 | File commands accept renderer-supplied paths without picker grants or workspace confinement. | `main.rs:740-776,954-979` | Renderer compromise can write accessible project/STEP destinations. |
| F-05 | P1 | No FEA/material/standards/physics validation or manufacturing safety gate. | Kernel modules and targeted source searches. | AI/geometry cannot establish engineering fitness or safe manufacture. |
| F-06 | P1 | No HIL/CAM/machine-output subsystem. | No production matches for G-code, DXF, controllers, or post-processors. | Intended physical-creation workflow cannot be executed. |
| F-07 | P1 | No connector/MCP/plugin/tool bus or permission broker. | No production MCP/JSON-RPC/registry/lifecycle implementation. | 1,000+ tools and external applications have no durable architecture. |
| F-08 | P1 | No trusted identity, session, tenant, or authorization backend. | `AuthenticationContext.tsx:36-46`; `RequireAuthentication` is not mounted in `App.tsx`. | Hosted collaboration/institution/integration claims cannot be trusted. |
| F-09 | P1 | No CI/release pipeline; installer/clean-machine evidence absent. | No `.github`; `PRODUCTION_STATUS.md`; package config. | Regressions and deployment failures are not gated. |
| F-10 | P2 | AI sidebar is non-executing; no Socratic/proof/student verification gate. | `AIContextSidebar.tsx:42-78`; no orchestration modules. | AI cannot safely drive engineering or education workflows. |
| F-11 | P2 | No bundled local model; Ollama/model installation is external. | `assets/models` inventory; `local.rs:9-15`. | Air-gapped model inference is unavailable by default. |
| F-12 | P2 | Known npm advisories and invalid esbuild dependency tree. | `npm audit --omit=dev`; `npm ls`. | Supply-chain and reproducibility risk. |
| F-13 | P2 | Strict Clippy and formatting gates fail. | `cargo clippy ... -D warnings`; `cargo fmt --check`. | Quality gates cannot be made mandatory in CI yet. |
| F-14 | P3 | Stale duplicate frontend entrypoint and README target drift. | `apps/desktop/src/main.ts` vs `main.tsx`; absent `apps/mobile`/`apps/mr`. | Architecture ownership and user/agent assumptions can diverge. |

## Immediate Remediation Order

1. **Freeze machine-facing claims and preserve the audit baseline.** Treat STEP/OCCT as the only verified engineering slice; do not expose future CAM/controller routes as executable capabilities.
2. **Close the native safety boundary.** Introduce a bounded native job supervisor for all OCCT work, enforce dimension/volume/mesh budgets, cancellation and deadlines, and return structured job results. Add crash telemetry and restart/quarantine behavior.
3. **Make approval authoritative.** Replace renderer-supplied operation authority with a server-issued plan ID containing canonical serialized operation, request hash, policy version, expiry, and one-time approval token. Revalidate before execute and export.
4. **Constrain filesystem authority.** Use official native picker grants or approved workspace roots; reject arbitrary renderer paths and define per-command read/write capabilities.
5. **Define the deterministic engineering contract.** Add unit dimensional analysis, material/limit models, load cases, constraint solving, standards versioning, proof/evidence records, and explicit `UNVERIFIED`/`BLOCKED` states. No manufacturing artifact should be emitted without this state machine.
6. **Build CAM/HIL safety before controller integrations.** Define machine profiles, stock/tool models, toolpath/postprocessor contracts, static collision/clearance/feed/kerf/envelope validators, simulation, artifact hashes, and dual approval. Keep G-code/DXF disabled until these validators have deterministic fixtures.
7. **Define one connector/MCP/plugin contract.** Add manifest/schema/version/capability/permission/lifecycle/health models and isolated connector processes. Implement the broker before adding any vendor-specific adapter.
8. **Add the Socratic gate on top of the same contract.** AI may propose; the gate must request missing parameters, generate explainable checks/proofs, require learner/instructor confirmation where appropriate, and pass only verified artifacts to downstream tools.
9. **Choose an air-gapped model strategy.** Decide whether ZylForge ships signed local weights/runtime or treats Ollama as an explicit external dependency. Record model hashes, licensing, resource budgets, update policy, and offline test fixtures.
10. **Restore release discipline.** Add CI for format, Clippy, locked/offline tests, TypeScript/build, npm/Rust advisories, sidecar hash verification, packaging, and clean-install smoke tests. Resolve React Router advisories and the esbuild/Vitest tree mismatch deliberately, not with forced upgrades.
11. **Only after the above, implement one end-to-end vertical slice per target domain.** Start with local engineering plus verified artifact export; then education, collaboration, connectors, XR, and vendor integrations. Every slice must demonstrate user action -> system response -> independently verified result.

Dependency graph:

`native supervisor + IPC authority` -> `deterministic engineering gate` -> `CAM/HIL validators` -> `connector/MCP permission broker` -> `AI/Socratic orchestration` -> `offline model packaging` -> `vendor/XR/education/collaboration expansion` -> `release certification`

## Scorecard

Scores reflect the implemented and evidenced state, not the vision:

| Area | Score / 10 | Basis |
|---|---:|---|
| Desktop architecture/IPC | 4.0 | Real Tauri/Rust/React split and isolated STEP parser; generated OCCT remains in-process and synchronous. |
| Deterministic engineering safety | 2.0 | Real geometry evidence and one box planner; no physics/standards/FEA gate. |
| HIL/CAM/machines | 0.0 | No production subsystem. |
| Connectors/MCP/plugins | 0.0 | Route scaffolds only. |
| AI/Socratic gate | 1.0 | Typed intent/provenance; no conversation, tools, proofs, or educational gate. |
| Air-gapped/deployment | 3.0 | Offline geometry and sidecar; no bundled model, CI, or clean install evidence. |
| **Six-pillar mean** | **1.7** | Arithmetic mean of the six scores. |

## Five Direct Answers

1. **What exactly is ZylForge today?** A locally runnable Tauri engineering workbench centered on real OCCT STEP ingestion/inspection plus deterministic box creation/export, with a partial provider-backed intent layer.
2. **What was assumed but is not present?** The intended FEA/standards engine, manufacturing/HIL pipeline, MCP/plugin ecosystem, external application bridges, agent/tool orchestration, Socratic education layer, bundled local inference, and enterprise identity/deployment platform.
3. **What is broken or unsafe now?** The native execution boundary is synchronous and partly in-process; operation authority is bypassable; dimensions are unbounded; panic/restart supervision is absent; file authority is broader than a picker-grant model; quality gates and dependency hygiene are not clean.
4. **What is missing?** The entire machine, connector, MCP, plugin, physics-safety, Socratic, trusted-auth, CI/release, and bundled-model subsystems.
5. **What must be fixed first?** Close the native job/IPC authority and deterministic validation boundary before adding machine output, connectors, or AI tool execution.

## Stop Condition

This audit is complete and production code remains unchanged. Do not treat route presence, tests, documentation, or the existing STEP export as evidence that the missing product subsystems are implemented.
