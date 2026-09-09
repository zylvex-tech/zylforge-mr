# ZYLForge — STRICT READ-ONLY FORENSIC TECHNOLOGY + CAD CAPABILITY AUDIT

**Audit date:** 2026-09-08
**Repository:** `C:\Projects\zylforge-mr`
**Method:** Read-only file and codebase search. No files modified, no builds executed.
**Auditor:** ZCode autonomous agent

---

# PART A — COMPLETE TECHNOLOGY STACK

## A1. Application Runtime & Windowing

| Technology | Version | Actual Usage | Evidence |
|---|---|---|---|
| Tauri | 2.0.0-beta.24 | Desktop shell, IPC, window management | `apps/desktop/src-tauri/Cargo.toml:13` |
| Tauri build | 2.0.0-beta.19 | Build-time code generation | `apps/desktop/src-tauri/Cargo.toml:9` |
| Tauri dialog plugin | 2.x | Native file open/save dialogs | `apps/desktop/src-tauri/Cargo.toml:14` |
| WebView | System (OS-native) | Frontend rendering surface | Tauri default; no custom WebView config |
| CSP | Strict | `default-src 'self'`, `frame-ancestors 'none'` | `apps/desktop/src-tauri/tauri.conf.json:23-24` |
| Window | 1400×900, centered, resizable | Single window, custom controls | `apps/desktop/src-tauri/tauri.conf.json:13-20` |
| Sidecar | `zylforge-step-parser` binary | OCCT geometry worker, bundled as Tauri sidecar | `tauri.conf.json:30`, `crates/step-parser/` |
| IPC mechanism | Tauri `invoke()` / `#[tauri::command]` | 77 registered commands | `apps/desktop/src-tauri/src/main.rs` (77 `#[tauri::command]` functions) |
| Platform | Windows (primary), cross-platform via Tauri | `windows-sys` dependency for credential store | `src-tauri/Cargo.toml:26-27` |

## A2. Async / System Runtime — Tokio

**Verdict: Tokio is NOT present in the kernel or desktop app.**

| Question | Answer | Evidence |
|---|---|---|
| Is Tokio declared as a dependency? | **NO** — not in `crates/kernel/Cargo.toml`, not in `apps/desktop/src-tauri/Cargo.toml` | Searched both Cargo.toml files |
| Is `#[tokio::main]` used? | **NO** — zero occurrences across all 55 kernel .rs files | grep across `crates/kernel/src/` |
| Is `#[tokio::test]` used? | **NO** — all 454 kernel tests are synchronous `#[test]` | grep across `crates/kernel/src/` |
| Is `tokio::spawn` used? | **NO** — zero occurrences | grep across `crates/kernel/src/` |
| Is `Runtime::new` used? | **NO** | grep across `crates/kernel/src/` |
| What async runtime IS used? | **None.** The kernel is fully synchronous. | Architecture: `std::thread::spawn` for AI streaming, `std::process::Command` for workers |
| Is blocking reqwest used? | **YES** — behind `cloud-http` feature flag | `crates/kernel/Cargo.toml:36-37` |

**The kernel uses `std::thread::spawn` for background work and blocking `reqwest` for HTTP. There is zero async runtime dependency.**

## A3. CAD Kernel & Geometry

| Technology | Version | Integration | Evidence |
|---|---|---|---|
| OCCT (OpenCASCADE) | 8.0.0 | Static linking via cadrum | `vendor/occt-8.0.0/` |
| cadrum (Rust OCCT wrapper) | 0.8.16 | Vendored, patched into workspace | `vendor/cadrum-0.8.16/`, `Cargo.toml:28-29` |
| CXX (C++ FFI) | 1.x | Used by cadrum for OCCT bridge | `vendor/cadrum-0.8.16/Cargo.toml` |
| OCCT modules linked | 20+ static libs | TKernel, TKBRep, TKTopAlgo, TKPrim, TKBO, TKBool, TKShHealing, TKMesh, TKFillet, TKOffset, TKDESTEP, etc. | `vendor/cadrum-0.8.16/build.rs` |
| Worker architecture | Child process (crash containment) | `zylforge-step-parser` spawned via `std::process::Command` | `geometry/session.rs:640`, `geometry/isolated_parser.rs:276` |
| Geometry serialization | STEP AP214 | Import and export via OCCT's STEP processor | `occt_ffi.rs` (`to_step_bytes`, `load_step`) |
| Mesh generation | OCCT tessellation | Triangulated mesh with face IDs, edge polylines | `occt_ffi.rs` (`mesh_data`) |
| Topology representation | B-Rep (boundary representation) | OCCT native B-Rep with quantized stable descriptors | `geometry/mod.rs:71-100` |
| Process isolation | Full (child process) | OCCT runs in separate process; crash → structured `KernelError` | `geometry/session.rs`, `geometry/isolated_parser.rs` |
| Protocol | v2 NDJSON over stdin/stdout | Fail-closed negotiation, 16 MB frame limit | `geometry/protocol.rs` |

**OCCT static libraries linked (from cadrum build.rs):**
`TKernel`, `TKMath`, `TKBRep`, `TKTopAlgo`, `TKPrim`, `TKBO`, `TKBool`, `TKShHealing`, `TKMesh`, `TKGeomBase`, `TKGeomAlgo`, `TKG3d`, `TKG2d`, `TKBin`, `TKXSBase`, `TKDE`, `TKDECascade`, `TKOffset`, `TKFillet`, `TKDESTEP`, `TKLCAF`, `TKXCAF`, `TKCAF`, `TKCDF`

## A4. UI / Viewport

| Technology | Version | Actual Usage | Evidence |
|---|---|---|---|
| React | 19.0.0 (desktop), 18.3.1 (web) | UI framework | `apps/desktop/package.json:22`, `apps/web/package.json` |
| TypeScript | 5.2.2+ | Type system | `apps/desktop/package.json:38` |
| Vite | 5.x | Build tool + dev server | `apps/desktop/package.json:40` |
| Three.js | 0.169.0 | 3D viewport rendering | `apps/desktop/package.json:27` |
| Zustand | 4.5.0 | State management (13 stores) | `apps/desktop/package.json:28` |
| react-router-dom | 6.22.0 | Client-side routing (HashRouter) | `apps/desktop/package.json:24` |
| react-markdown | 10.1.0 | AI message rendering | `apps/desktop/package.json:23` |
| react-hook-form | 7.50.0 | Form handling | `apps/desktop/package.json:22` |
| WebGL | Via Three.js | 3D rendering surface | `hooks/useThreeViewport.ts` |
| PBR materials | Custom | ACES tone mapping, procedural IBL, studio light rig, 7 material families | `viewport/pbrMaterials.ts` |
| Viewport type | **REAL** — not a placeholder | Renders actual OCCT tessellation, face/edge raycasting to kernel entity IDs | `hooks/useThreeViewport.ts:1-12` |

**The 3D viewport is a real Three.js renderer with PBR materials, procedural IBL, shadow-catching ground plane, face/edge raycasting back to OCCT entity IDs, and provenance overlay. It renders only kernel-measured tessellation — no synthetic geometry.**

## A5. Agent / Extensibility Protocols

| Protocol | Status | Evidence |
|---|---|---|
| MCP server | **EXISTS** — real `@modelcontextprotocol/sdk` implementation | `mcp/zylforge-mcp/` (42 tools across 6 domains) |
| MCP transport | StdioServerTransport | `mcp/zylforge-mcp/src/index.ts:26` |
| MCP governance | Mutating tools return `approval_required` envelopes | `mcp/zylforge-mcp/src/tools/modelling.ts` |
| MCP bridge | Mock bridge (offline); HTTP daemon bridge written but daemon doesn't exist | `mcp/zylforge-mcp/src/transport/kernelBridge.ts` |
| MCP → Desktop integration | **NOT CONNECTED** — MCP server is standalone npm package, zero references in main.rs | grep for "MCP" in `main.rs` returns zero |
| AI tool calling | 27 tools defined in `chatStore.ts`, routed through `plan_modelling_operation` | `domain/ai/chatStore.ts` |
| Command registry | 59 commands across 8 menu placements | `domain/productRegistry.ts` |
| Command bus | Zustand-based, 20 event kinds, reactive handler counting | `domain/commandBus.ts` |

## A6. DFM / Analysis

| Capability | Status | Evidence |
|---|---|---|
| FEA solver | **CONFIRMED** — real linear elastic direct stiffness method | `fea/solver.rs` (717 lines), Gauss elimination, von Mises stress |
| FEA mesher | **CONFIRMED** — structured tetrahedral (Freudenthal subdivision), box only | `fea/mesher.rs` (232 lines) |
| FEA element type | 4-node linear tetrahedron only | `fea/mod.rs:62-70` |
| FEA materials | 5 alloys (A36, 6061-T6, 7075-T6, 304 SS, Ti-6Al-4V) | `fea/mod.rs:199` |
| FEA solver type | **Dense** matrix, O(n³) — not sparse | `fea/solver.rs:46-47` |
| CAM G-code | **CONFIRMED** — LinuxCNC/GRBL compatible | `cam/gcode.rs` (213 lines) |
| CAM toolpaths | 3 strategies: contour, pocket (zigzag), drill (peck) | `cam/toolpath.rs:41-64` |
| CAM feeds/speeds | Lookup table for 6 material/tool combos + RPM/feed formulas | `cam/mod.rs:207-277` |
| CAM post-processors | **NONE** — generic G-code only | No machine-specific dialects found |
| DFM checks | **ABSENT** — no manufacturability analysis | No DFM module found |
| Cost estimation | **ABSENT** | No cost module found |

## A7. Unity / MR / XR

**Verdict: ABSENT. Zero XR implementation.**

- No Unity project files (`.unity`, `.csproj`, C# scripts)
- No OpenXR, AR Foundation, MRTK, Meta XR references
- No `navigator.xr`, `XRSession`, `WebXR`, `immersive-vr`, `immersive-ar` in frontend
- The "Immersive / XR" screen is a fullscreen WebGL view of existing Three.js geometry, not an XR experience
- Honest label in `DomainScreens.tsx:641-727`: "This is a real WebGL render, honestly local-only: there is no VR/AR hardware integration in this build."

## A8. Other Runtime Infrastructure

| Technology | Status | Evidence |
|---|---|---|
| Thread pools | `std::thread::spawn` (manual) | AI streaming, parser I/O |
| Rayon | **NOT PRESENT** | Not in any Cargo.toml |
| SQLite | **NOT PRESENT** | No SQLite dependency |
| Local storage | localStorage (browser), `.zylforge.json` files (filesystem) | `domain/projectDocument.ts` |
| CRDT sync | Automerge 0.5 | `sync/mod.rs`, `Cargo.toml:22` |
| Logging | `env_logger` + `log` crate | `lib.rs:40` |
| Tracing | **NOT PRESENT** | No `tracing` dependency |
| Telemetry | **NOT PRESENT** | No telemetry code |
| Background jobs | **NOT PRESENT** | No job queue |
| Credential store | Windows Credential Manager (via `windows-sys`) | `main.rs` (`credential_set`/`credential_status`/`credential_delete`) |

## A9. Technology Stack Summary

```
ZylForge
├── Desktop Runtime
│   ├── Tauri 2.0.0-beta.24 (Rust backend + system WebView)
│   ├── 77 IPC commands (#[tauri::command])
│   └── Sidecar: zylforge-step-parser (OCCT worker)
├── Frontend
│   ├── React 19 + TypeScript 5 + Vite 5
│   ├── Three.js 0.169 (real PBR viewport)
│   ├── Zustand 4.5 (13 stores)
│   ├── react-router-dom 6 (HashRouter)
│   └── 255 source files, 76 test files
├── IPC
│   └── Tauri invoke() → #[tauri::command] (synchronous)
├── AI
│   ├── 4 providers: template-offline, OpenAI-compat, Anthropic, Ollama
│   ├── 27 engineering tool definitions
│   ├── Streaming via std::thread::spawn + mpsc
│   └── Socratic gatekeeper (5 verdicts)
├── Geometry Kernel (zylforge-kernel)
│   ├── OCCT 8.0.0 (statically linked via cadrum 0.8.16)
│   ├── 26 PlannedOperation variants
│   ├── 27 FeatureKind variants
│   ├── HMAC-SHA256 approval tokens
│   ├── Ed25519 release certificates (ring 0.17.14)
│   ├── 454 synchronous tests (zero async)
│   └── Fully synchronous (no Tokio)
├── Geometry Worker (zylforge-step-parser)
│   ├── v1 CLI (one-shot operations)
│   ├── v2 NDJSON session (bidirectional, fail-closed)
│   └── Crash containment (child process isolation)
├── Engineering Modules
│   ├── FEA: linear elastic solver (dense), tetrahedral mesher (box only)
│   ├── CAM: 3 toolpath strategies, G-code generation, feeds/speeds
│   ├── EngDoc: BOM, cut-list, assembly, orthographic drawings
│   ├── Measurement: 7 kinds, provenance-bound
│   ├── Decision: 6-state lifecycle, hash-bound snapshots
│   ├── Gate: Socratic gatekeeper (5 verdicts)
│   ├── Constraint: typed evaluation (Satisfied/Violated/Unknown)
│   ├── Institution: RBAC (3 roles), HMAC-keyed audit chain
│   └── Release: Ed25519 certificates, QR payloads, 5-step verification
├── Persistence
│   ├── .zylforge.json (project files, schema v2)
│   ├── localStorage (settings, AI chat, workspace, education, governance)
│   ├── Automerge CRDT (offline-first sync)
│   └── STEP AP214 (geometry import/export)
├── Security
│   ├── HMAC-SHA256 approval tokens (per-process CSPRNG key)
│   ├── Ed25519 release certificates (ring crate)
│   ├── SHA-256 topology digests
│   ├── CSP (strict, Tauri-enforced)
│   └── Windows Credential Manager (OS-level secret storage)
├── Build/Packaging
│   ├── Cargo workspace (4 members)
│   ├── Vite + tsc (frontend)
│   ├── Tauri bundler (NSIS installer)
│   └── GitHub Actions CI (cargo check/test + npm ci/lint/test/build)
├── MCP (standalone)
│   ├── @modelcontextprotocol/sdk 1.18
│   ├── 42 tools (modelling, FEA, CAM, materials, measurement, release)
│   ├── StdioServerTransport
│   └── Mock bridge (offline); HTTP daemon bridge (written, daemon absent)
└── External/Optional Services
    ├── reqwest 0.13.4 (blocking, behind cloud-http feature)
    └── No required cloud dependency
```

---

# PART B — PROFESSIONAL CAD CAPABILITY AUDIT

## B1. Solid Part Modeling / Parametric Features

| Tool | Verdict | ZylForge Integration | OCCT Support | Missing Pieces |
|---|---|---|---|---|
| Extrude | **CONFIRMED** | Full pipeline: profile → plan → HMAC → session → OCCT extrude | Yes | — |
| Revolve | **CONFIRMED** | Full pipeline: profile + axis + angle → plan → session → OCCT revolve | Yes | — |
| Sweep | **CONFIRMED** | Full pipeline: profile + spine → plan → session → OCCT sweep | Yes | — |
| Loft | **CONFIRMED** | Full pipeline: sections → plan → session → OCCT loft | Yes | — |
| Coil | **UNVERIFIABLE** | No implementation found after repo-wide search | Partial (custom algo needed) | OCCT has no native coil; requires helix sweep |
| Rib | **UNVERIFIABLE** | No implementation found | Partial | Requires thin-wall extrusion + boolean |
| Web | **UNVERIFIABLE** | No implementation found | Partial | Similar to rib |
| Hole | **CONFIRMED** | Compound: create cylinder + boolean subtract | Yes | — |
| Fillet | **CONFIRMED** | Full pipeline with edge selection (all, at_z, ids) | Yes | — |
| Chamfer | **CONFIRMED** | Full pipeline with edge selection | Yes | — |
| Shell | **CONFIRMED** | Full pipeline with open face selection | Yes | — |
| Thread | **UNVERIFIABLE** | No implementation found | Partial | OCCT has no native thread; requires helix + sweep |
| Draft | **PARTIALLY CONFIRMED** | `FeatureKind::DraftAngle` exists but `session_op()` returns `None`; stubbed with clear error | Yes (BRepOffsetAPI_DraftAngle) | cadrum 0.8.16 doesn't wrap it; needs C++ extension |
| Split | **UNVERIFIABLE** | No implementation found | Yes (boolean intersect) | Would need split-face logic |
| Boolean Union | **CONFIRMED** | Full pipeline: kind + tool_feature → plan → session → OCCT boolean | Yes | — |
| Boolean Cut/Subtract | **CONFIRMED** | Same pipeline as union | Yes | — |
| Boolean Intersect | **CONFIRMED** | Same pipeline as union | Yes | — |
| Thicken | **UNVERIFIABLE** | No implementation found (offset exists but is face-offset, not shell-thicken) | Yes (BRepOffsetAPI_MakeThickSolid) | cadrum wraps `offset_surface` |
| Offset | **CONFIRMED** | `OffsetActive` → `Solid::offset_surface` | Yes | — |

**Additional Tier 2 operations (just shipped):**

| Tool | Verdict | Evidence |
|---|---|---|
| Sphere | **CONFIRMED** | `CreateSphere` → `Solid::sphere`, full pipeline |
| Cone | **CONFIRMED** | `CreateCone` → `Solid::cone`, full pipeline |
| Torus | **CONFIRMED** | `CreateTorus` → `Solid::torus`, full pipeline |
| Scale | **CONFIRMED** | `ScaleActive` → `Solid::scale`, full pipeline |
| Rotate | **CONFIRMED** | `RotateActive` → `Solid::rotate`, full pipeline |
| Sew | **PARTIALLY CONFIRMED** | `SewActive` maps to `Solid::clean` (proxy); true `Solid::sew` requires face iteration |
| Clean | **CONFIRMED** | `CleanActive` → `Solid::clean` |

## B2. Freeform / Organic / T-Spline-Like Modeling

**Verdict: ABSENT.**

- No T-Spline, subdivision surface, or polygon mesh editing system exists
- No push/pull, vertex/edge/face editing, subdivide, insert edge, bridge, weld
- The viewport renders B-Rep tessellation only
- OCCT itself has no T-Spline support
- **Different representation required** — T-Splines/subdivision surfaces are a fundamentally different geometry representation from B-Rep

## B3. Direct Modeling

**Verdict: PARTIALLY CONFIRMED (basic transforms only).**

- Translate: **CONFIRMED** (rigid move via `TranslateActive`)
- Scale: **CONFIRMED** (uniform via `ScaleActive`)
- Rotate: **CONFIRMED** (around axis via `RotateActive`)
- Move Face: **UNVERIFIABLE** — no implementation found
- Delete Face: **UNVERIFIABLE** — no implementation found
- Replace Face: **UNVERIFIABLE** — no implementation found
- **Missing:** face-level operations require topology-aware face selection and OCCT's BRepTools or ShapeFix APIs, which are not wrapped

## B4. Surface Modeling

**Verdict: ABSENT (all surface-specific operations).**

- No extrude surface, revolve surface, sweep surface, loft surface
- No boundary patch, stitch, unstitch, sculpt, trim surface, extend surface
- OCCT has surface APIs but ZylForge wraps none of them
- The current architecture is solid-only (B-Rep solids, not surface models)

## B5. Sheet Metal

**Verdict: ABSENT.**

- No sheet metal operations (base face/tab, flange, contour flange, hem, bend, cut, corner relief, punch, rip, flat pattern)
- No sheet thickness, bend radius, K-factor, bend allowance, bend tables
- OCCT has no native sheet metal module
- **Custom geometry required** — sheet metal requires a dedicated state machine (bend/unfold) that OCCT doesn't provide

## B6. Assembly Modeling

**Verdict: ABSENT.**

- No component definitions, instances, occurrence trees
- No assembly constraints (mate, flush, angle, tangent, insert)
- No DOF/constraint solver
- No subassembly support
- The document model is body-centric (`GeometryDocument` with `bodies` + `active_body_id`), not assembly-aware
- **Different representation required** — assemblies need a component/instance/occurrence tree with constraint graph

## B7. Weldments

**Verdict: ABSENT.**

- No weld preparations, cosmetic weld, fillet weld, groove weld, post-weld machining
- No weld-specific geometry or metadata

## B8. Tube / Pipe / Cable / Harness Routing

**Verdict: ABSENT.**

- No route graph, route nodes, route segments, bend radius, fittings, connectors
- No clearance checking, clash detection, length calculation
- **Different representation required** — routing needs a graph data structure with spatial constraints

## B9. Category-Level OCCT Feasibility

| Category | OCCT Foundation | ZylForge Wrapper | Gap |
|---|---|---|---|
| Solid Part Modeling | **NATIVE SUPPORT** — OCCT has full B-Rep solid modeling | **STRONG** — 26 ops wrapped | Coil, rib, web, thread, split, draft (cadrum gap) |
| Freeform/T-Spline | **DIFFERENT REPRESENTATION** — OCCT has no T-Spline | **ABSENT** | Would need subdivision surface library (e.g., OpenSubdiv) |
| Direct Modeling | **NATIVE SUPPORT** — OCCT has BRepTools face operations | **BASIC** — only translate/scale/rotate | Move/delete/replace face not wrapped |
| Surface Modeling | **NATIVE SUPPORT** — OCCT has full surface API | **ABSENT** | All surface ops unwrapped |
| Sheet Metal | **CUSTOM GEOMETRY REQUIRED** — OCCT has no sheet metal | **ABSENT** | Needs dedicated state machine |
| Assembly | **DIFFERENT REPRESENTATION** — OCCT has XDE/XCAF for assemblies | **ABSENT** | Needs component/instance tree + constraint solver |
| Weldments | **CUSTOM GEOMETRY REQUIRED** | **ABSENT** | Needs weld-specific geometry + metadata |
| Routing | **DIFFERENT REPRESENTATION** — needs graph + spatial | **ABSENT** | Needs routing graph library |

---

# PART C — DOCUMENT / PARAMETRIC ARCHITECTURE

## Current Document Model

```
GeometryDocument (plan/mod.rs:798-833)
├── bodies: Vec<DocumentBody>
│   ├── id: String (sequential: body_1, body_2, ...)
│   ├── label: String
│   ├── step_bytes: Vec<u8>
│   ├── topology_digest: String
│   ├── shape: ShapeData
│   └── feature_id: Option<String>
└── active_body_id: Option<String>
```

**This is a body-centric flat registry, NOT a feature tree.**

### What EXISTS:
- **Feature IDs:** Each `DocumentBody` can carry an optional `feature_id` linking it to a model feature
- **Topology digest:** SHA-256 of quantized topology descriptors (face edge lengths, edge endpoints)
- **Feature history:** The `Model` struct (`model/mod.rs`) tracks features with `FeatureKind`, `FeatureId`, `authored_index`, `state`, `suppressed`, `provenance`, `parameters`
- **Regeneration:** `regenerate.rs` implements `feature_intent()` — rebuilds a `PlannedOperation` from a feature's stored parameters
- **Canonical bytes:** Deterministic binary encoding of every operation for HMAC binding
- **Provenance:** `FeatureOrigin` (HumanAuthored, AiProposedAccepted, AiProposedEdited, Imported)

### What does NOT exist:
- **Sketch system:** No 2D sketch entity (sketches are inline profile parameters, not first-class objects)
- **Dependency graph:** `model/graph.rs` exists but is minimal — no parent/child feature dependencies
- **Parametric parameters:** `ParameterValue` supports literal, profile, edge_set, boolean, feature_ref — but no expression evaluation (e.g., `width/2`)
- **Configurations:** No configuration/variant system
- **Undo/redo:** No transaction system (operations are stateless replays)
- **Rollback:** No feature rollback (can't insert a feature before an existing one)
- **Derived parts:** No derived/part-copy mechanism
- **Assembly instances:** No component instance tree

### Topology / Persistent Reference Audit

**How ZylForge identifies topology:**
- **Faces:** Identified by `FaceData { id: u64, edge_ids: Vec<u64> }` — the `id` is OCCT's transient TShape pointer
- **Edges:** Identified by `EdgeData { id: u64, start_mm, end_mm, is_closed, length_mm, polyline_mm }`
- **Bodies:** Identified by sequential string IDs (`body_1`, `body_2`, ...)

**The OCCT edge-identity defect (documented in memory):**
> TShape ids collide on extruded/located geometry (12 edges → 8 ids). Never key topology on edge.id(); use the geometric key.

This means OCCT's raw topology IDs are NOT stable across operations. The kernel's quantized topology descriptors (`geometry/mod.rs:71-100`) provide process-independent comparison, but they are digests, not references.

**Persistent naming:** **ABSENT.** There is no mechanism to say "the edge that was Edge7 before the fillet is now Edge12." OCCT itself does not provide persistent naming (it's a known OCCT limitation). Commercial CAD systems (CATIA, NX, Creo) implement their own persistent naming layers on top of OCCT.

---

# PART D — AI ENGINEERING ARCHITECTURE

## End-to-End Pipeline Trace

```
User types "Create a 100x50x20 box"
  ↓
AiEngineer.tsx → ai_chat_send / ai_chat_stream_start (Tauri IPC)
  ↓
main.rs → kernel ai::chat::chat_stream_start()
  ↓
Kernel spawns std::thread::spawn for streaming
  ↓
Provider (OpenAI/Anthropic/Ollama/Template) returns tool_call
  ↓
Kernel parses tool_call → StreamEvent::ToolCall { name, arguments }
  ↓
Frontend receives tool call → checks MODELLING_TOOL_NAMES set
  ↓
plan_modelling_operation (Tauri IPC) with typed PlannedOperation JSON
  ↓
Kernel: serde_json::from_value → PlannedOperation enum
  ↓
Kernel: validate_modelling_operation() — parameter bounds
  ↓
Kernel: OperationPlan::for_operation() — creates plan
  ↓
Kernel: authorize_plan() → ApprovalAuthority::issue() — HMAC-SHA256 token
  ↓
Returns OperationPlan { plan_id, operation, summary, approval_token, ... }
  ↓
UI shows summary → user clicks "Approve and build"
  ↓
execute_geometry_operation (Tauri IPC) with ApprovedOperation
  ↓
Kernel: verify_approved_payload() — recomputes hashes, verifies HMAC
  ↓
Kernel: execute_with_document() → replays on session worker
  ↓
Session worker: OcctShape::make_box() → Solid::cube() → OCCT
  ↓
Returns ShapeData (mesh, topology, measurements)
  ↓
DocumentBody registered → topology_digest computed
  ↓
author_model_feature — stamps provenance
  ↓
Viewport renders mesh + provenance overlay
```

**Every stage is evidenced and wired.** The HMAC gate is real and tight.

## AI Provider Architecture

| Provider | Kind | Transport | Evidence |
|---|---|---|---|
| Template | Offline deterministic | None (always available) | `ai/providers/template.rs` |
| OpenAI-compatible | REST API | Blocking reqwest (cloud-http feature) | `ai/providers/cloud.rs` |
| Anthropic | REST API | Blocking reqwest (cloud-http feature) | `ai/providers/cloud.rs` |
| Ollama | REST API | Blocking reqwest (always available) | `ai/providers/local.rs` |

**Honesty contract:** Template is the default ONLY when no real provider is configured. If real providers are registered but none are ready, returns `AI_PROVIDER_UNAVAILABLE` — never template fallback.

## AI Tool Extensibility

Adding a new CAD tool requires changes in:
1. `chatStore.ts` — new `AiToolDefinition` constant + add to `ENGINEERING_TOOLS`
2. `AiEngineer.tsx` — add name to `MODELLING_TOOL_NAMES` set
3. `modelling.ts` — new `ModellingOperation` union variant + validation
4. `main.rs` — validation case in `validate_modelling_operation`

The kernel side (PlannedOperation, FeatureKind, canonical_bytes, session dispatch, etc.) is the heavier lift — typically 8 files across the kernel.

---

# PART E — COMPUTER-USE / CURRENT CAPABILITY READINESS

## E1. Current Computer-Use Infrastructure

| Capability | Status | Evidence |
|---|---|---|
| Computer use | **ABSENT** | No computer-use API integration |
| Browser automation | **ABSENT** | No Playwright/Selenium/WebDriver in app code |
| Screenshots | **ABSENT** | No screen capture in app |
| OCR | **ABSENT** | No OCR integration |
| Mouse/keyboard automation | **ABSENT** | No OS automation |
| Image input | **ABSENT** | No image upload to AI |
| Multimodal agent interfaces | **ABSENT** | No multimodal input |

## E2. Async Hosting Readiness

**The kernel is fully synchronous.** This means:
- AI streaming runs on `std::thread::spawn` (one thread per stream)
- Worker processes are spawned with `std::process::Command` (blocking)
- No event loop, no async executor, no task scheduling

**Can it host an independent agent engine?** YES — because the kernel doesn't use Tokio or any async runtime, there is no contention. An agent engine could run on its own thread or process. The Tauri IPC layer is synchronous (blocking), so each command blocks its thread until complete.

## E3. Semantic Computer-Use Interface

ZylForge ALREADY HAS a semantic command interface through:
- **IPC commands:** `plan_geometry_operation`, `plan_modelling_operation`, `execute_geometry_operation`, `select_entity`, `measure_point_distance`, `measure_edge_angle`, etc.
- **AI tools:** 27 engineering tool definitions with typed parameters
- **Command registry:** 59 registered commands with keyboard shortcuts
- **MCP server:** 42 tools (standalone, not connected to desktop)

**The semantic interface exists and is substantial.** A computer-use agent could drive ZylForge through:
1. MCP tools (if connected to the kernel)
2. AI tool calls (through the existing chat pipeline)
3. Direct IPC invocations (if given Tauri command access)

---

# PART F — CLAIMED VS ACTUAL AUDIT

| Claimed Capability | Claim Location | Verdict | Explanation |
|---|---|---|---|
| AI-native Engineering OS | README | **CONFIRMED** | Real AI pipeline with 27 tools, 4 providers, HMAC approval |
| Offline-first | README | **CONFIRMED** | No required cloud dependency; template provider is offline |
| OCCT 8.0.0 kernel | README | **CONFIRMED** | Vendored at `vendor/occt-8.0.0/` |
| Parametric modelling (19 ops) | README, PRODUCTION_STATUS | **CONFIRMED** | All 19 ops have full plan→approve→execute pipeline |
| FEA structural analysis | README says "not yet built" | **CONTRADICTED** (README is stale) | FEA solver now exists (1192 lines across 3 files) |
| CAM / G-code | README says "not yet built" | **CONTRADICTED** (README is stale) | CAM now exists (1081 lines across 3 files) |
| Ed25519 release certificates | README | **CONFIRMED** | Real ring crate Ed25519, round-trip verified |
| HMAC approval | README | **CONFIRMED** | Per-process CSPRNG key, SHA-256 canonical bytes |
| Document loop (fingerprint + hash survive) | README | **CONFIRMED** | `.zylforge.json` preserves fingerprint and approval hash |
| Academic integrity (N3) | README | **CONFIRMED** | authoring.rs with 4 assist tiers + HMAC attestation |
| 380 kernel tests | README line 129 | **PARTIALLY CONFIRMED** (stale) | Actual count: 454 |
| 538 frontend tests | README line 142 | **PARTIALLY CONFIRMED** (stale) | Actual count: 542 |
| 11 session capabilities | README line 22 | **PARTIALLY CONFIRMED** (stale) | Actual: 26 capabilities (Tier 1 + Tier 2) |
| 9 AI tool calls | README line 22 | **PARTIALLY CONFIRMED** (stale) | Actual: 27 tools |
| MCP server | PRODUCTION_STATUS | **PARTIALLY CONFIRMED** | Code exists (42 tools) but NOT connected to desktop app |
| Collaboration | UI screen exists | **CONTRADICTED** (if claimed as real-time) | localStorage team roster + file path copy only |
| XR / Immersive | UI screen exists | **CONTRADICTED** (if claimed as XR) | Fullscreen WebGL only, zero XR implementation |
| Authentication | UI routes exist | **CONTRADICTED** (if claimed as functional) | signIn() always throws; HOSTED_IDENTITY_CONFIGURED = false |
| Education platform | 16 screens | **PARTIALLY CONFIRMED** | 12 live, 4 coming-online; content is real, platform is scaffolded |
| Manufacturing capability graph | PRODUCTION_STATUS | **ABSENT** | Zero implementation found |
| Workshop dataset (Nigeria) | Pitch deck | **ABSENT** | Zero implementation found |
| ISO 3834 welding | Pitch deck | **ABSENT** | Zero implementation found |
| AP242 STEP export | Gap register | **CONTRADICTED** | Export is AP214, not AP242 |
| Capability graph | Gap register A1 | **ABSENT** | Zero implementation found |

---

# PART G — ARCHITECTURAL WALL ANALYSIS

## G1. First Architectural Wall

**The first wall ZylForge will hit is the lack of a parametric feature dependency graph.**

Currently, each operation is independent: plan → approve → execute → measure. There is no mechanism to:
- Change an earlier feature and have later features automatically update
- Insert a feature between existing features
- Suppress a feature and have downstream features handle the missing geometry
- Track which features depend on which

This is fine for the current "one-shot operation" model but will block:
- Parametric design (change a dimension, everything updates)
- Feature rollback (undo a fillet without undoing the hole that came after)
- Configurations (same model with different parameters)

## G2. Document Model Sufficiency

| Requirement | Current Model | Gap |
|---|---|---|
| Assemblies | Body-centric flat registry | **MAJOR** — needs component/instance/occurrence tree |
| Feature dependencies | No dependency graph | **MAJOR** — needs parent/child tracking |
| Direct modeling | Translate/scale/rotate only | **MODERATE** — needs face-level operations |
| Sheet metal | Absent | **MAJOR** — needs dedicated state machine |
| Routing | Absent | **MAJOR** — needs graph data structure |
| Freeform | Absent | **MAJOR** — needs different geometry representation |
| Configurations | Absent | **MODERATE** — needs parameter variants |

## G3. Geometry Representation

**B-Rep is sufficient** for solid part modeling, direct modeling, and surface modeling. OCCT's B-Rep is industry-standard.

**B-Rep is NOT sufficient** for:
- T-Splines / subdivision surfaces (need mesh-based representation)
- Sheet metal (need bend state machine)
- Routing (need graph representation)
- Assemblies (need component tree, not flat body list)

## G4. Topology/Reference System

**INSUFFICIENT for professional CAD.** The current system:
- Uses OCCT's transient TShape IDs (known to collide on extruded geometry)
- Has quantized topology descriptors for comparison, but NOT for persistent references
- Has no mechanism to track "Edge7 before fillet → Edge12 after fillet"

Commercial CAD systems implement persistent naming layers on top of OCCT. This is a significant engineering effort.

## G5. Worker Architecture

**SUFFICIENT for current scale.** The child-process crash containment is architecturally sound. The v2 NDJSON session protocol is well-designed (fail-closed, bounded frames, capability negotiation).

**Will become a bottleneck** for:
- Very large assemblies (thousands of bodies)
- Real-time collaborative editing (round-trip latency)
- Complex multi-step regeneration (each step requires a worker round-trip)

## G6. IPC Abstraction

**SUFFICIENT.** Tauri's `invoke()` / `#[tauri::command]` is synchronous and well-structured. 77 commands is manageable.

**Potential issue:** `main.rs` is 5,336 lines and growing. Should be refactored into modules before reaching ~100 commands.

## G7. AI Tool Architecture

**SUFFICIENT for hundreds of tools.** The current pattern (define tool → add to array → add to routing set → add validation) scales linearly. The system prompt will need to be compressed/summarized as tool count grows, but this is a prompt engineering problem, not an architectural one.

## G8. What MUST Change

1. **Feature dependency graph** — Without this, ZylForge cannot do parametric design. This is the single most critical architectural gap.
2. **Persistent topology naming** — Without this, references break on regeneration. OCCT doesn't provide this; it must be built.
3. **Sketch system** — First-class 2D sketch entities with constraints, not inline profile parameters.
4. **Assembly model** — Component/instance/occurrence tree with constraint solver.
5. **main.rs decomposition** — 5,336 lines is unsustainable. Split into domain modules.

---

# PART H — FEATURE EXPANSION MATRIX

| Category | Feature | Verdict | Existing Code | Kernel | Document | UI | AI Tool | Governance | Main Gap |
|---|---|---|---|---|---|---|---|---|---|
| Solid Modeling | Extrude | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Revolve | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Sweep | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Loft | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Boolean (3) | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Fillet | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Chamfer | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Shell | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Hole | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Draft | STUB | ✓ | stub | ✓ | ✓ | ✓ | ✓ | cadrum C++ extension |
| Solid Modeling | Patterns (2) | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Mirror | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Sphere/Cone/Torus | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Scale/Rotate | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Offset/Clean | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Solid Modeling | Coil/Rib/Web/Thread | ABSENT | — | — | — | — | — | — | Custom algorithms needed |
| Solid Modeling | Split | ABSENT | — | — | — | — | — | — | Split-face logic needed |
| Freeform | T-Spline/Subdivision | ABSENT | — | — | — | — | — | — | Different representation |
| Direct Modeling | Move/Delete/Replace Face | ABSENT | — | — | — | — | — | — | OCCT face ops not wrapped |
| Surface | All surface ops | ABSENT | — | — | — | — | — | — | OCCT surface APIs not wrapped |
| Sheet Metal | All SM ops | ABSENT | — | — | — | — | — | — | Needs dedicated state machine |
| Assembly | All assembly ops | ABSENT | — | — | — | — | — | — | Needs component tree + solver |
| Weldments | All weld ops | ABSENT | — | — | — | — | — | — | Needs weld-specific geometry |
| Routing | All routing ops | ABSENT | — | — | — | — | — | — | Needs graph data structure |
| Analysis | FEA | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Dense solver, box mesher only |
| Analysis | CAM | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Generic G-code, no post-procs |
| Analysis | DFM | ABSENT | — | — | — | — | — | — | No manufacturability checks |
| Documentation | BOM | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Documentation | Cut List | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Documentation | Assembly Steps | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Documentation | Orthographic Drawing | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Governance | HMAC Approval | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Governance | Ed25519 Release | CONFIRMED | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Governance | RBAC | CONFIRMED | ✓ | ✓ | ✓ | ✓ | — | ✓ | — |
| Governance | Audit Chain | CONFIRMED | ✓ | ✓ | ✓ | — | — | ✓ | — |

---

# PART I — TECHNOLOGY / DEPENDENCY RISK

## Strong Foundation (retain)

| Technology | Why |
|---|---|
| OCCT 8.0.0 | Industry-standard B-Rep kernel, statically linked, well-isolated |
| cadrum 0.8.16 | Clean Rust FFI wrapper, MIT licensed, vendored |
| Tauri 2.0 | Modern desktop framework, good IPC, cross-platform |
| HMAC-SHA256 approval | Real cryptographic gate, well-implemented |
| Ed25519 release certificates | Asymmetric by design, shop-floor verifiable |
| Worker crash containment | Sound architecture, fail-closed protocol |
| Zustand | Lightweight, good DX, scales well |

## Underutilized

| Technology | Why |
|---|---|
| Automerge CRDT | Present but only used for basic metadata sync; could power real collaboration |
| OCCT surface APIs | Present in OCCT but ZylForge wraps none of them |
| OCCT XDE/XCAF | Present in OCCT (linked) but not used for assemblies |
| `ring` crate | Only used for Ed25519; could also provide AES-GCM for encrypted storage |

## Architectural Risk

| Technology | Risk |
|---|---|
| `main.rs` (5,336 lines) | Growing monolith; will become unmaintainable at ~100 commands |
| Dense FEA solver | O(n³) limits practical problem size to ~1000 DOF |
| No persistent topology naming | References break on regeneration; fundamental blocker for parametric design |
| Body-centric document model | Cannot support assemblies, configurations, or feature dependencies |
| Synchronous-only kernel | Fine for now but limits real-time collaboration and concurrent operations |

## Missing (required for requested capability set)

| Technology | Required For |
|---|---|
| Feature dependency graph | Parametric design, rollback, configurations |
| Persistent topology naming | Stable references across regeneration |
| Sketch system with constraints | First-class 2D design intent |
| Assembly constraint solver | Assembly modeling |
| Sparse FEA solver | Production-grade analysis |
| Sheet metal state machine | Sheet metal |
| Routing graph library | Tube/pipe/cable routing |
| Subdivision surface library | Freeform/T-Spline modeling |

## Premature

| Technology | Why |
|---|---|
| Tokio async runtime | Current synchronous architecture works; adding Tokio now would add complexity without benefit |
| WebSocket/real-time sync | No collaboration backend exists; premature until the collaboration model is designed |
| WASM compilation | cadrum supports WASM in theory but the desktop app has no WASM target |
| Unity/Unreal integration | No XR hardware integration exists; premature until XR is prioritized |

---

# PART J — FINAL VERDICT

## J1. Current Technology Stack

```
Language:        Rust (kernel, desktop backend), TypeScript (frontend, MCP)
Runtime:         Synchronous std::thread (NO Tokio, NO async runtime)
Desktop:         Tauri 2.0.0-beta.24 (system WebView)
Frontend:        React 19 + TypeScript 5 + Vite 5 + Zustand 4
3D:              Three.js 0.169 (real PBR viewport, procedural IBL)
Geometry:        OCCT 8.0.0 via cadrum 0.8.16 (static, child-process isolated)
Async:           NONE (fully synchronous kernel)
IPC:             Tauri invoke() → #[tauri::command] (77 commands)
AI:              4 providers, 27 tools, HMAC-gated, streaming via std::thread
Persistence:     .zylforge.json + localStorage + Automerge CRDT
Security:        HMAC-SHA256 approval, Ed25519 release, SHA-256 topology digests
Workers:         zylforge-step-parser (child process, v2 NDJSON session)
Build:           Cargo workspace + Vite + Tauri bundler
Packaging:       NSIS installer (Windows)
MR/XR:           ABSENT (fullscreen WebGL only)
MCP:             EXISTS (standalone, not connected to desktop)
DFM:             ABSENT
```

## J2. Current CAD Capability

**Based on source evidence, ZylForge can currently:**
- Create, import, and export STEP AP214 geometry via OCCT 8.0.0
- Perform 26 parametric modelling operations (primitives, extrude, boolean, fillet, chamfer, loft, sweep, revolve, hole, shell, patterns, mirror, scale, rotate, offset, clean) with full HMAC approval pipeline
- Render real PBR-shaded 3D geometry with face/edge selection and provenance overlay
- Run linear elastic FEA on box geometries (tetrahedral mesh, dense solver)
- Generate 2.5D CAM toolpaths (contour, pocket, drill) with G-code output
- Generate engineering documentation (BOM, cut list, assembly steps, orthographic drawings)
- Issue and verify Ed25519-signed manufacturing release certificates
- Evaluate typed engineering constraints (mass, dimension, stress)
- Manage engineering decisions through a 6-state lifecycle
- Enforce RBAC (3 roles) with HMAC-keyed audit chain
- Run AI-assisted design with 4 providers and 27 engineering tools

**Based on source evidence, ZylForge currently cannot demonstrate:**
- Parametric feature dependencies (changing one feature updates others)
- Persistent topology references across regeneration
- Assembly modeling (components, instances, constraints)
- Sheet metal design
- Freeform/T-Spline modeling
- Surface modeling
- Tube/pipe/cable routing
- Weldments
- Real-time collaboration
- XR/immersive experiences
- Hosted authentication
- Manufacturing capability intelligence
- DFM analysis
- AP242 STEP export
- Machine-specific CAM post-processors

## J3. Inventor-Parity Gap

| Category | ZylForge Status | Inventor-Class Requirement | Gap |
|---|---|---|---|
| Solid Part Modeling | 26 ops, strong | 50+ ops, parametric history | MODERATE (missing coil, rib, web, thread, split, parametric deps) |
| Freeform | ABSENT | T-Spline/subdivision | MAJOR (different representation entirely) |
| Direct Modeling | 3 transforms only | Full face/edge manipulation | MAJOR |
| Surface Modeling | ABSENT | Full surface toolkit | MAJOR |
| Sheet Metal | ABSENT | Complete SM workflow | MAJOR (needs state machine) |
| Assembly | ABSENT | Multi-component with constraints | MAJOR (needs component tree + solver) |
| Weldments | ABSENT | Weld preparations + metadata | MAJOR |
| Routing | ABSENT | Graph-based routing | MAJOR (needs routing graph) |

## J4. Architectural Verdict

### FOUNDATION REQUIRES TARGETED REFACTOR

The architecture is viable but specific foundational components must change before major expansion. The evidence:

**What's sound:**
- OCCT integration via child-process isolation is industry-grade
- HMAC approval pipeline is cryptographically correct
- The AI tool architecture scales
- The viewport is real and functional
- The engineering modules (FEA, CAM, engdoc, release) are genuine

**What must change:**
1. **Feature dependency graph** — the body-centric flat registry cannot support parametric design
2. **Persistent topology naming** — OCCT TShape IDs are transient; references break on regeneration
3. **Sketch system** — inline profile parameters are not a sketch
4. **main.rs decomposition** — 5,336 lines is unsustainable
5. **Sparse FEA solver** — dense O(n³) limits analysis to toy problems

These are targeted refactors, not a rewrite. The OCCT integration, worker architecture, approval pipeline, and AI system can all be retained.

## J5. Tokio Verdict

> Is Tokio present? **NO.**
> Where? **Nowhere in the kernel or desktop app.**
> What version? **N/A.**
> Is it actually initialized? **N/A.**
> Is `tokio::spawn` or equivalent actually used? **NO.**
> Is Tokio part of the production application runtime? **NO — it is not even a dependency.**

The kernel is fully synchronous. All async work uses `std::thread::spawn`. All process management uses `std::process::Command`. All HTTP uses blocking `reqwest`. There are zero `#[tokio::test]` attributes across 454 tests.

## J6. Computer-Use Verdict

> Does ZylForge currently contain computer-use infrastructure? **NO.**
> Does it contain OS/browser automation? **NO.**
> Does it contain screen capture? **NO.**
> Does it contain semantic agent tooling? **YES — 27 AI tools, 42 MCP tools, 59 command registry entries, 77 IPC commands.**
> What is the shortest verified integration path? **Model B — Agent calls semantic ZylForge commands directly.**

The semantic interface already exists and is substantial. A computer-use agent would not need to drive the UI pixel-by-pixel; it could call `plan_modelling_operation` with typed parameters, exactly as the AI tools do today. The MCP server provides an even higher-level interface with governance enforcement.

---

# FINAL HONEST SUMMARY

ZylForge's modelling engine can genuinely create, import, transform, and export B-Rep solid geometry through 26 parametric operations backed by OCCT 8.0.0, with HMAC-SHA256 approval gating, Ed25519 release certificates, linear elastic FEA on box geometries, 2.5D CAM toolpath generation with G-code output, orthographic technical drawings, BOM/cut-list/assembly documentation, and an AI-assisted design pipeline with 27 engineering tools across 4 providers. The engineering core — geometry kernel, approval pipeline, worker isolation, viewport rendering, engineering modules — is real, tested (454 kernel tests, 542 frontend tests), and architecturally sound. The gap between this capability and professional CAD (Inventor-class) is dominated by five missing foundations: a feature dependency graph for parametric design, persistent topology naming for stable references, a first-class sketch system with constraints, an assembly model with component instances and constraint solvers, and surface/sheet-metal/freeform toolkits that require either wrapping additional OCCT modules or integrating entirely different geometry representations. These are targeted architectural additions, not a rewrite — the OCCT integration, worker architecture, HMAC approval, and AI system can all be retained as the foundation expands.
