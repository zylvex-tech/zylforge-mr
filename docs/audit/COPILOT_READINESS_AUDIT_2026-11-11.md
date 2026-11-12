# ZylForge Advanced Engineering Copilot — Architecture & Readiness Audit

**Audit date:** 2026-11-11
**Mode:** READ-ONLY. No source file was modified, no commit created, no dependency added. The only artifact created by this audit is this report file.
**HEAD:** `a36cf31` — `fix(voice): probe /audio/transcriptions before verifying STT [audit H5]`
**Branch:** `main`
**Uncommitted working tree (pre-existing, left untouched):** `M apps/desktop/src/components/screens/SettingsScreen.tsx`, `M apps/desktop/src/domain/ai/stt.ts`, `?? apps/desktop/src/domain/ai/stt.test.ts.new`, `?? crates/kernel/examples/gen_gateway_key.rs`, `?? production/w4/*.passport.json`, `?? production/w5/demo/`, `?? _audit_tmp/`.
**Method:** three parallel read-only investigation passes (AI/Copilot layer; kernel/MCP/daemon layer; documentation/registry layer) plus a live baseline build/test run. Every claim below carries its file:line or command evidence. Claims without reproducible evidence are marked UNVERIFIED.

> **Status (2026-11-11, same day):** the authorized P0 drift + documentation + G-2 fixes have been applied and verified — see **§15**, which also corrects two audit counting errors (kernel operations are **39**, not 38, and both the daemon gate and MCP mirror were missing `cut_extrude`). Sections 1-12 preserve the pre-fix findings; §15 is the current state.

---

## 0. Baseline (Phase 0 truth freeze)

| Gate | Result | Evidence |
|---|---|---|
| `git status --short` | dirty (pre-existing, see header) | run 2026-11-11 |
| `npm run build` (apps/desktop) | **PASS**, 3 m 24 s, main chunk **2,002.63 kB** (gzip 541.46 kB), warning `>500 kB` | build log |
| `cargo check --workspace` | **FAIL** — exit 101, `tauri-build` panic: `Os { code: 5, kind: PermissionDenied }` on `binaries\zylforge-step-parser-x86_64-pc-windows-msvc.exe` | build log |
| `cargo test --workspace` | **FAIL** — same build-script failure | build log |
| `cargo test -p zylforge-kernel` | *running at time of writing — see §13 addendum* | — |

**Root cause of the Rust gate failure is environmental, not code:** a production instance is live right now — `zylforge-desktop.exe` PID 17188, `zylforge-daemon.exe` PID 45900, `zylforge-step-parser.exe` PID 16492. The running app locks the staged sidecar binaries that `tauri-build` rewrites. This is itself runtime evidence for the daemon-sidecar integration (see §3.4). `docs/audit/AUDIT_2026-11-03.md:24-25` recorded the same class of failure ("`cargo test --workspace` does not compile") at HEAD `e7f2c74`; the current failure is a lock, not E0004.

**Security check:** `.git/config` scanned for token/pat/credential patterns — clean. (Note: `docs/audit/AUDIT_2026-11-03.md:206` flagged a plaintext bearer token in gitignored root `config.toml` — H4, still open, untested today.)

---

## 1. Current Copilot architecture assessment (Deliverable 1)

## COMPONENT: AI Copilot (chat pipeline)
**Status:** PARTIAL — real, multi-provider, approval-gated, but with three structural gaps that block the target architecture.
**Evidence:** files cited below; vitest suites listed in §8.

### 1.1 What exists and is sound (preserve it)

| Layer | Location | Evidence |
|---|---|---|
| Provider trait + registry + failover | `crates/kernel/src/ai/provider.rs:150-171` (`trait AiProvider`), `registry.rs:41-44,168-308` (`ProviderRegistry::resolve` with `SelectionTrace`) | honesty policy documented at `registry.rs:1-13`: template is default only when no real provider configured; configured-but-unready ⇒ `AI_PROVIDER_UNAVAILABLE`, never silent fallback; tested at registry.rs:348-534 |
| Provider kinds | OpenAI-compatible (DeepSeek rides this), Anthropic, local Ollama, offline template | `provider.rs:17-29`; `provider.rs:20` "OpenAI-compatible cloud chat API (OpenAI, DeepSeek, Together, Groq, …)"; concrete impls `providers/cloud.rs:149,335`, `providers/local.rs`, `providers/template.rs` |
| Transport | `transport.rs:60-131` `ReqwestTransport` (blocking reqwest + rustls, `cloud-http` feature); endpoint validation: HTTPS required, loopback-only HTTP, SSRF guards | `ai/mod.rs:536-650` tests; AUDIT-2026-11-03 M1 records the remaining SSRF gap in the IPC layer |
| Chat streaming | `ai_chat_stream_start` (`apps/desktop/src-tauri/src/commands/ai.rs:601-675`) → kernel `chat_stream_start` (`ai/chat.rs:689-709`) → Tauri events `ai://stream`, `ai://stream-tool-call`, `ai://stream-done`, `ai://stream-error` | renderer subscribes at `chatStore.ts:1174-1186`; backstop timeout 660 s > kernel worst case (D-20, tested chatStore.test.ts:404) |
| System prompt | two prompts: renderer `apps/desktop/src/domain/ai/systemPrompt.ts:83-132` (~5.9 KB template with live placeholders + tool catalog appended via `formatToolList`); kernel intent prompt `crates/kernel/src/ai/prompts/engineering_system.md` (versioned `VERSION: 1.0.0`, `include_str!` at `intent.rs:22`) | systemPrompt.test.ts:9-90 asserts every placeholder resolves honestly |
| Tool calls | 28 `AiToolDefinition`s advertised (`chatStore.ts:113-703`, array `ENGINEERING_TOOLS` 672-703); parsed kernel-side `parse_openai_tool_calls` (`chat.rs:470-493`); malformed → empty vec → falls back to text parsing | |
| Approval chain | `plan_*` → `OperationPlan` + HMAC-SHA256 `ApprovalToken` (`crates/kernel/src/approval.rs:24-31,219-240`; process-local CSPRNG key, TTL 15 min/24 h max) → `execute_*` re-verifies both hashes fail-closed (`plan/mod.rs:3197-3243`; `main.rs:1571-1592` `parse_approved_operation` fails closed without token; renderer refuses to execute without signature `ipcGeometryService.ts:49-52`) | tamper/expiry/binding tests `plan/mod.rs:4449-4990` ("a 0.1 mm change to the profile must invalidate the approval"); cross-language canonical-hash pin `plan/mod.rs:6207-6214` |
| Provenance/telemetry | provenance string on every plan (`plan/mod.rs:1490,1685`); telemetry flushed to `.evidence/telemetry.jsonl` (`telemetry.rs:137-186`); hash-chained decision log `decision/log.rs:35-206` | |

### 1.2 Structural gaps (block the target architecture)

| # | Gap | Evidence |
|---|---|---|
| G-1 | **Tool-call results are never fed back to the model.** `StreamEvent::ToolCall`'s contract says "the consumer is expected to run them and feed the results back as a follow-up turn" (`chat.rs:172-175`), but the renderer converts calls into a `notice` + `ToolCallCard` (`chatStore.ts:1413-1472`) with no follow-up-turn wiring. The Copilot cannot do multi-step reasoning over its own actions. | grep: no follow-up turn code |
| G-2 | **Tool calls only surface on the streaming path.** The non-streaming provider `chat()` request builders omit `tools` (`cloud.rs:304-328,475-506`); only the streaming worker attaches them (`chat.rs:808-821`). Any fallback to `ai_chat_send` (`chatStore.ts:1371-1399`) silently loses tool capability. | |
| G-3 | **Auto-mode is dead code.** `shouldAutoExecute` (`autoMode.ts:71-90`) has zero call sites; every tool call goes through the manual card regardless of autonomy level (`chatStore.ts:1320-1321` stores the setting; SettingsScreen imports only labels). | grep over `apps/desktop/src` |
| G-4 | **"Streaming" is nominal.** The provider request sets `"stream": false` (`chat.rs:789-794`); the whole body arrives as one JSON blob emitted as a single Delta. Incremental SSE/JSONL parsers exist and are tested (`chat.rs:403-510`) but are not on the live path. |
| G-5 | **No capability knowledge layer.** The prompt's tool catalog is the 28 hardcoded wire tools only (`systemPrompt.ts:75-79`); nothing in the AI layer knows about the 354-row production capability registry, the 38 kernel operations, or what is NOT implemented. Grep for the registry CSV in `apps/desktop/src`: 0 matches. |
| G-6 | **Renderer prompt is an unversioned hardcoded string** (`systemPrompt.ts:83-132`), unlike the kernel intent prompt which is a versioned reviewed file. |
| G-7 | **parse failure of tool-call arguments degrades to a raw-dump notice** (`chatStore.ts:1413-1472`), and `ToolCallCard` renders nothing for unsupported tools (`ToolCallCard.tsx:236`). |
| G-8 | Stale doc: `apps/desktop/src/docs/help/documentation/api.md:9` claims 103 commands; `generate_handler!` at `main.rs:2896-3026` registers **129**. |

---

## 2. Capability registry reconciliation (Deliverable 2)

### 2.1 The three registries and the claimed registry

Four inventories exist; they disagree:

| Registry | Location | Count (counted 2026-11-11) | Mechanism |
|---|---|---|---|
| Production capability registry | `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` (17 fields, 28 domains) | **354 rows** (`Import-Csv` count; 353 match `^[A-Z]+-\d+,`, 1 = `T4-001`) | documentation CSV; **not loaded by any code** |
| Kernel `PlannedOperation` | `crates/kernel/src/plan/mod.rs:36-297` | **39 op variants** (38 braced + `CleanActive` unit variant — corrected in §15.1) | Rust enum, the true machine authority |
| Isolated OCCT worker capabilities | `crates/kernel/src/geometry/protocol.rs:50-80` `supported_capabilities()` vs `geometry/session.rs:126+` `execute()` match | **31 advertised / 32 executable** pre-fix (`sweep_helix` ran at session.rs:221 but was not advertised); **32/32 after §15** | NDJSON protocol, real OCCT execution |
| MCP tool registration | `mcp/zylforge-mcp/src/tools/*.ts` | **49 tools pre-fix** = 35 propose-only modelling + 2 modelling read-only (`model_list_operations`, `model_get_document`) + 2 CAM + 3 FEA + 2 materials + 3 measurement + 2 release; **53 tools after §15** (39 propose modelling) | Zod-validated stdio server, `index.ts:44-53` |
| Desktop chat wire tools | `chatStore.ts:672-703` | **28** `AiToolDefinition`s | injected into the chat request |

### 2.2 Registry status distribution — actual vs claimed

Counted with `Import-Csv … Group-Object CURRENT_STATUS`:

| Status | Master plan claim (2026-10-24, lines 15-26) | CSV actual (2026-11-11) | Δ |
|---|---:|---:|---:|
| RUNTIME_VERIFIED | 20 | 20 | 0 |
| TESTED | 21 | **36** | +15 |
| ACCEPTED | 8 | 8 | 0 |
| EVIDENCE_RECORDED | 10 | 10 | 0 |
| IMPLEMENTED | 6 | **7** | +1 |
| UI_WIRED | 83 | **84** | +1 |
| PARTIAL | 22 | **23** | +1 |
| NOT_IMPLEMENTED | 178 | **166** | −12 |
| **Total** | **348** | **354** | **+6** |

The deltas come from post-plan registry growth (GOV 12→17, DATA 12→13, plus T4-001). Verdict: **the master plan is stale, the CSV is newer (2026-11-04 vs 2026-10-24), and neither is authoritative — code is.**

Additional internal doc errors found: master plan §2.17 header "63 tools" vs own sub-lists summing to 83; §9 prose names 34 propose tools while claiming 33; README lines 121/170/173 say 46/48/46 tools in the same file; README lines 190-192 cite a taxonomy in `PRODUCTION_COMPLETION_MATRIX.md` that does not exist in that file (it uses LIVE 2 / PARTIAL 15 / BLOCKED 3 / SCAFFOLD 5 / PLANNED 2 over 27 rows, dated 2026-09-06).

### 2.3 What is genuinely executable today (code truth, not registry claims)

**Kernel op authority (39 `PlannedOperation` variants, corrected in §15):** 32 execute in the OCCT session worker (32 advertised after the §15 fix). Kernel-side deterministic parsers, meshers, solvers also exist with tests: `fea/{mesher,solver}.rs`, `cam/{toolpath,gcode}.rs`, `manufacturing.rs`, `assembly/mod.rs` (interference + exploded view), `measurement/mod.rs`, `engdoc/{drawing,dxf,mod}.rs`, `topopt.rs`, sketch solver, interop (STEP/IGES import; STEP/IGES/STL/OBJ/GLTF/3MF/DXF/SVG export).

**Registry cross-check of the executable-in-principle areas (UI/runtime maturity):** from the CSV:
- STEP import: **RUNTIME_VERIFIED** (DATA-001); STEP export UI_WIRED (DATA-002); STEP multi-body TESTED (DATA-003); DXF export TESTED (DATA-007).
- CAM toolpath core + G-code generation: **TESTED** (CAM-001, CAM-002); simulation/collision NOT_IMPLEMENTED (CAM-013); 9 CAM rows NOT_IMPLEMENTED.
- CAE: 6 NOT_IMPLEMENTED, 3 PARTIAL, 1 TESTED, 2 UI_WIRED — FEA is kernel-tested, not runtime-verified.
- BOM: ASM-014 UI_WIRED ("totals match masses"); CSV/JSON/BOM export PARTIAL (DATA-011).
- Job pack composition: **NOT_IMPLEMENTED** (DELIVERY-003); controlled export bundle NOT_IMPLEMENTED (DELIVERY-002); release certificates **RUNTIME_VERIFIED** (DELIVERY-004); Fabrication Passport TESTED (GOV-020).
- Drawings: base/projected/section views + title block UI_WIRED; dimensions PARTIAL (DRAW-006); GD&T NOT_IMPLEMENTED (DRAW-012); hole callouts NOT_IMPLEMENTED (DRAW-008).
- Sheet metal: 11/11 NOT_IMPLEMENTED. Weldments: 5/7 NOT_IMPLEMENTED. Motion: 8/8 NOT_IMPLEMENTED. QA/inspection: 4/4 NOT_IMPLEMENTED. AM: 6/6 NOT_IMPLEMENTED. CALC: 12/13 NOT_IMPLEMENTED.
- Measurement: distance/angle/radius UI_WIRED (REF-006/007/008) — and the daemon serves `/v1/measure/*` live.

### 2.4 Reconciliation verdict

1. The "348 capabilities" number is **wrong today** (354 rows) and, more importantly, the registry is **documentation-only** — no runtime component can read it, so any Copilot built today would either hardcode stale numbers or hallucinate.
2. The kernel operation universe (38) is the only machine-authoritative capability list, and even it is triple-mirrored (daemon gate 38 = ✓ sync via test `known_ops_list_is_complete` daemon/main.rs:806-830; MCP 35 = ✗ missing 3; worker advertised 31 = ✗ missing sweep_helix; desktop chat 28 = a curated subset).
3. No capability ID (`SKETCH-001`) is referenced anywhere in code — there is no join key between "what we plan" and "what runs".

---

## 3. Tool-dispatch architecture (Deliverable 3, textual)

### 3.1 Chat tool dispatch (desktop, today)

```
User message
  └─ AiEngineer.tsx (chat UI)
       └─ chatStore.sendStreaming (chatStore.ts:1131)
            ├─ buildChatRequest (:759) — prepends buildSystemPrompt(live, ENGINEERING_TOOLS=28)
            ├─ runtime.invokeCommand → [IPC] ai_chat_stream_start (commands/ai.rs:601)
            │    └─ kernel AiRuntime::chat_stream_start (ai/chat.rs:689)
            │         ├─ validate_chat_request (:191)
            │         ├─ resolve_chat_provider (:561) → ProviderRegistry::resolve (failover, honesty policy)
            │         └─ run_provider_stream (:1042) — POST /chat/completions, stream:false
            │              ├─ 2xx + tool_calls (OpenAI-compatible only) → StreamEvent::ToolCall → [Tauri event] ai://stream-tool-call
            │              ├─ 2xx text → StreamEvent::Delta (whole reply, ONE delta) → ai://stream
            │              └─ error taxonomy → ai://stream-error
            └─ handleToolCall (chatStore.ts:1413) — JSON.parse args → message kind:"notice" + ToolCallCard
                 └─ ToolCallCard "Build in 3D viewport" (ToolCallCard.tsx:239)
                      └─ useAiViewportBridge → ipcGeometryService
                           ├─ planGeometry / planModellingOperation → [IPC] plan_geometry_operation (geometry.rs:82)
                           │    └─ kernel plan_from_request / OperationPlan::for_operation + authorize_plan → HMAC ApprovalToken
                           ├─ executeApprovedGeometry — REFUSES without token signature (ipcGeometryService.ts:49-52)
                           │    └─ [IPC] execute_geometry_operation (main.rs:535)
                           │         └─ parse_approved_operation (fail closed) → kernel verify_approval (re-hash) → execute_with_document → OCCT sidecar (NDJSON session)
                           └─ result → loaded shape / document; telemetry → .evidence/telemetry.jsonl
```

**Dead ends:** tool results are NOT returned to the model (G-1); non-streaming fallback has no tools (G-2); autonomy setting is inert (G-3).

### 3.2 MCP dispatch (external AI clients, today)

```
AI client (Claude/other MCP host)
  └─ mcp/zylforge-mcp (stdio, @modelcontextprotocol/sdk, 49 tools, Zod schemas)
       ├─ auto bridge: probe 127.0.0.1:8787 → HttpDaemonKernelBridge (fetch /v1/*)
       │    ├─ daemon (crates/daemon, axum, 16 /v1 routes, optional Bearer key, 200 rps/IP)
       │    │    └─ own OCCT SessionClient → real geometry/measurement/FEA-mesh/CAM-plan values
       │    │    └─ propose-only: returns SHA-256 provenance hash, NEVER an approval token (main.rs:1-7,333-353)
       │    └─ fallback: MockKernelBridge (labelled mock; HttpDaemonKernelBridge reads ONLY whitelisted fields so daemon approval tokens are ignored — kernelBridge.ts:434-435)
       └─ governance: "This process never executes geometry and never signs a certificate" (index.ts:9-12)
```

### 3.3 Desktop autonomous commands (non-Copilot, today)

129 registered IPC commands (`main.rs:2896-3026`, guarded by a registry-truth meta-test `main.rs:3213-3425`) include full non-AI engineering surfaces: `fea_run_analysis/thermal/modal`, `topopt_run`, `cam_generate_toolpath`, `manufacturing_fabrication_plan`, `engdoc_generate_bom/drawing`, `measure_*`, `sketch_solve`, undo/redo, sync, passport/proof/badge issuance, decision log, institution authorization.

### 3.4 Daemon-sidecar integration — reconciled

The user's observation is **verified**: the daemon is real and currently running (PID 45900). Code: `crates/daemon/src/main.rs` (axum 0.7, binds `127.0.0.1:8787`, `main.rs:737-796`); the desktop app auto-spawns it (`main.rs:2882-2893`, `spawn_daemon_sidecar` `main.rs:3047-3126`, detached, killed on app exit `main.rs:3029-3044`); bundled via `tauri.conf.json:30` `externalBin`. **Doc conflict confirmed:** `mcp/zylforge-mcp/README.md:21-24,163-166` and `docs/mcp/UNIVERSAL_MCP.md:117-118` still call the daemon "future / does not exist yet / mock is default", which the code contradicts (bridge auto-probes and prefers the daemon, `kernelBridge.ts:531-533`). `docs/audit/AUDIT_2026-11-03.md:39` already recorded the daemon live on 8787. The MCP README must be updated before any Copilot dispatch design is written against it.

---

## 4. Target architecture (Deliverable 4)

**Design principle: no new parallel registries.** The target system reads capability truth from the sources that already exist and are test-pinned, adds one derived, machine-readable catalog, and makes discovery prompt-side dynamic.

```
┌────────────────────────────────────────────────────────────────────────────┐
│                    ZYLFORGE COPILOT ORCHESTRATION (target)                 │
│                                                                            │
│  A. Engineering System Prompt (versioned file, kernel-side, like           │
│     engineering_system.md v1.0.0) — identity, authority ladder, honesty    │
│     rules, workflow doctrine. NO tool schemas inside.                      │
│                                                                            │
│  B. Capability Intelligence Registry — NEW: one derived JSON/TS catalog     │
│     built FROM code (PlannedOperation enum + supported_capabilities +       │
│     IPC command list + provider capabilities), ANNOTATED by the CSV         │
│     (IDs, domains, evidence). Generated, not hand-written.                 │
│                                                                            │
│  C. Dynamic Discovery — ai_capability_catalog IPC command returns the      │
│     catalog (optionally domain-filtered); buildChatRequest injects only    │
│     the EXECUTABLE slice into the wire `tools` array and the prompt's      │
│     catalog section; unimplemented capabilities appear only as a compact   │
│     "known but unavailable" index (ID + purpose + status), never as        │
│     callable tools.                                                        │
│                                                                            │
│  D. Engineering Task Planner — model-driven plan over the catalog;         │
│     planner output validated against the registry (planner may only        │
│     reference IDs that exist; may only schedule steps whose status is      │
│     executable).                                                           │
│                                                                            │
│  E. Execution Orchestrator — closes G-1: a ToolCall result loop.           │
│     ToolCall → approval gate (unchanged HMAC chain) → execute → typed      │
│     result → returned to the model as a follow-up turn (bounded depth).    │
│     Reuses ai_chat_stream events; adds ai://tool-result channel.           │
│                                                                            │
│  F. Approval & Permission Manager — existing ApprovalAuthority +           │
│     decision-role commands; adds tool classification metadata              │
│     (read-only / deterministic / mutating-proposal / approved-execution /  │
│     controlled-release / external / unavailable) to the catalog so the     │
│     model can reason about authority levels it can never grant itself.     │
│                                                                            │
│  G. Evidence & Validation Manager — existing telemetry.jsonl + hash-chained│
│     decision log + passports; orchestrator attaches per-step evidence      │
│     pointers to the final report; every claim of completion must carry     │
│     an evidence path, else it is phrased as "proposed, not verified".      │
│                                                                            │
│  H. Domain knowledge — CSV annotations (domain, dependencies,              │
│     acceptance test, wave) feed planner hints; NOT_IMPLEMENTED rows give   │
│     the Copilot honest language for what it cannot do.                     │
│                                                                            │
│  I. Multi-provider abstraction — unchanged (ProviderRegistry already       │
│     implements it; DeepSeek rides openai-compatible; provider-independence │
│     is already enforced: intent prompt is a kernel constant, chat prompt   │
│     is built from live state, failover never falls back to template).      │
└────────────────────────────────────────────────────────────────────────────┘
```

**What is NOT in the design, deliberately:** no second tool registry (the kernel enum + `supported_capabilities()` + `generate_handler!` meta-test remain the only sources of executable truth); no static mega-prompt (C injects schemas per request); no new mock bridges; no daemon changes; no auto-approval of mutating tools (F keeps `ALWAYS_REQUIRE_APPROVAL` semantics; auto-mode stays inert until explicitly designed and reviewed).

---

## 5. Exact proposed file changes (Deliverable 5)

Order = dependency order. All paths relative to repo root. Nothing here touches the approval chain or the OCCT kernel execution path.

| # | File | Change | Why |
|---|---|---|---|
| 1 | `crates/kernel/src/geometry/protocol.rs` | add `CAP_SWEEP_HELIX` to `supported_capabilities()` (and its test at session.rs:1056/1636/1753 coverage) | fixes advertised-vs-executable drift |
| 2 | `mcp/zylforge-mcp/src/types.ts:154-190` | add `sweep_spline`, `offset_face`, `bsplineSolid` to `PLANNED_OPERATION_TAGS` + 3 propose tools in `tools/modelling.ts` | MCP mirror lags kernel 38; the selftest expects 35 kernel ops (index.ts:73-132) — update both |
| 3 | **NEW** `crates/kernel/src/capability/mod.rs` | `CapabilityCatalog` builder: derives entries from `PlannedOperation` (via serde tags), `supported_capabilities()`, and a static `IPC_COMMANDS` list exported alongside `generate_handler!` (the meta-test already enumerates them); each entry: id, op tag, execution surface (kernel-op / ipc-command / mcp-tool / unavailable), schema ref, classification, evidence pointers | single code-derived catalog |
| 4 | **NEW** `apps/desktop/src-tauri/src/commands/ai.rs` | `ai_capability_catalog` command (read-only, registered in `generate_handler!`; the registry-truth meta-test enforces registration) | exposes C |
| 5 | **NEW** `apps/desktop/src/domain/ai/capabilityCatalog.ts` + test | TS mirror of the catalog wire type; loads via `ai_capability_catalog`; caches per session; exports `executableTools()`, `unavailableIndex()`, `byDomain()` | renderer-side discovery |
| 6 | `apps/desktop/src/domain/ai/chatStore.ts` | `buildChatRequest` (759-837): take `tools` from `capabilityCatalog.executableTools()` (seeded from today's 28 so behavior is unchanged on day one) | kills the hardcoded wire list |
| 7 | `apps/desktop/src/domain/ai/systemPrompt.ts` | replace hardcoded template with a versioned source file loaded into the build (or `include`-style import from a `.md`), keep placeholder machinery; catalog section now renders from the live catalog + unavailable index | kills G-6, implements A |
| 8 | `crates/kernel/src/ai/chat.rs` + `providers/cloud.rs` | attach `tools` in the non-streaming `chat()` request builders (mirror the streaming body at chat.rs:808-821) | fixes G-2 |
| 9 | `apps/desktop/src-tauri/src/commands/ai.rs` + `chatStore.ts` | tool-result follow-up loop: `ai://tool-result` event; after an approved tool executes, the orchestrator re-enters `sendStreaming` with a `tool` role message (bounded loop depth, config-capped, hard-off for mutating tools without approval) | fixes G-1, implements E |
| 10 | `mcp/zylforge-mcp/README.md`, `docs/mcp/UNIVERSAL_MCP.md`, `docs/PRODUCTION_STATUS.md`, `README.md`, `apps/desktop/src/docs/help/documentation/api.md` | reconcile daemon ("shipped, auto-started sidecar on :8787"), tool counts (49), command count (129), registry totals (354) | kills the doc conflicts in §2/§3.4 |
| 11 | **NEW** `scripts/capability_drift_check.py` (CI) | asserts: `PlannedOperation` tags == daemon `KNOWN_OPERATION_TAGS` == MCP `PLANNED_OPERATION_TAGS` ⊇ `supported_capabilities()`; CSV `SOURCE_PATHS`/`TEST_PATHS` resolve; no hard-coded counts in prompts | prevents recurrence; the daemon already proves this pattern works (`known_ops_list_is_complete`) |

---

## 6. Required new data structures and interfaces (Deliverable 6)

```rust
// crates/kernel/src/capability/mod.rs (new)
pub struct CapabilityEntry {
    pub id: String,                 // e.g. "SKETCH-001" when annotated, else "op:create_box"
    pub op_tag: Option<String>,     // PlannedOperation tag, if executable in the kernel
    pub domain: String,
    pub purpose: String,
    pub execution_surface: ExecutionSurface, // KernelOperation | IpcCommand | McpTool | Unavailable
    pub classification: ToolClass,  // ReadOnly | DeterministicCalc | MutatingProposal
                                    // | HumanApprovedExecution | ControlledRelease
                                    // | ExternalIntegration | Unavailable
    pub schema_ref: Option<String>, // pointer to the Zod/JSON-schema definition, not inlined
    pub dependencies: Vec<String>,
    pub status: RegistryStatus,     // code-derived (Executable/Tested) + CSV-annotated
    pub evidence: Vec<String>,      // test paths, telemetry, gate reports
    pub requires_human_approval: bool,
}
pub enum ExecutionSurface { KernelOperation, IpcCommand, McpTool, Unavailable }

pub struct CapabilityCatalog { entries: Vec<CapabilityEntry>, generated_at: String, source_hashes: ... }
pub fn build_capability_catalog() -> CapabilityCatalog;   // deterministic; unit-tested
```

```ts
// apps/desktop/src/domain/ai/capabilityCatalog.ts (new)
export interface AiCapabilityCatalog { entries: CapabilityEntry[]; generatedAt: string; }
export function executableTools(): AiToolDefinition[];        // subset of today's ENGINEERING_TOOLS shape
export function unavailableIndex(): { id: string; purpose: string; status: string }[]; // compact, for the prompt
export function catalogByDomain(): Map<string, CapabilityEntry[]>;
```

Wire addition (IPC): `ai_capability_catalog(domain?: string) -> AiCapabilityCatalog`.

Prompt contract (unchanged placeholders + one new): `{{CAPABILITY_INDEX}}` — bounded-size listing of unavailable capabilities rendered as "understands purpose, cannot execute", hard-capped at N entries to protect context.

Orchestrator loop state (chatStore): `orchestrationDepth`, `maxOrchestrationDepth` (config, default small), `pendingToolResults: ToolResult[]` mapped to OpenAI `role:"tool"` messages.

---

## 7. Security and approval analysis (Deliverable 7)

**Preserved invariants (verified, do not weaken):**
- HMAC-SHA256 approval tokens bind plan_id + source-intent hash + geometry-params hash; process-local CSPRNG key; TTL 15 min/24 h max (`approval.rs`). Tamper/expiry/binding tests pass (`plan/mod.rs:4449-4990`).
- Execution is fail-closed: no token ⇒ `UnauthorizedExecution`; export verifies before touching the path (`main.rs:1594-1631`).
- Renderer cannot self-approve (`ipcGeometryService.ts:49-52` refuses token-less execution).
- MCP daemon path is propose-only and strips approval tokens from responses (`kernelBridge.ts:434-435`; daemon never issues tokens, `main.rs:333-353`).
- Provider honesty: no silent template fallback (`registry.rs:1-13`, tested).
- MCP canonical hashes are byte-pinned to the kernel by a cross-language test (`plan/mod.rs:6207-6214`).

**New risks introduced by the target architecture, and their controls:**
| Risk | Control |
|---|---|
| Follow-up tool-result loop becomes an unbounded autonomous agent (G-1 fix creates this) | bounded loop depth; mutating tools always stop for the human card; loop disabled by default; every iteration emits telemetry |
| Catalog leaks internal paths to the model | catalog exposes IDs/purposes/status, not filesystem paths; paths stay in evidence pointers surfaced only to the user |
| Prompt injection via capability annotations (CSV is human-edited) | catalog is code-derived; CSV annotations are reviewed in PRs; the chat prompt already treats attachment text as DATA (`systemPrompt.ts:125-126`) — extend that rule to catalog text |
| SSRF via provider endpoints (existing M1) | unchanged by this work; loop only re-enters the existing validated chat path |
| Auto-mode enabling unapproved mutation | keep `shouldAutoExecute` dead until a reviewed design; `ALWAYS_REQUIRE_APPROVAL` list (`autoMode.ts:59-62`) must always override any autonomy setting |

**Authority ladder encoded in `ToolClass`:** Read-only (`measure_*`, `explain_model`) → Deterministic calculation (`engdoc_*`, `manufacturing_estimate*`) → Mutating proposal (all `plan_modelling_operation` ops; model may propose, kernel plans, human approves) → Human-approved execution (`execute_*`) → Controlled release (`release_*`, `submission_*`, institution commands; role-gated via `decision_role_*`) → Unavailable (everything in the catalog with `execution_surface: Unavailable`).

---

## 8. Test strategy (Deliverable 8)

Existing coverage to preserve (verified passing or pending kernel result): Rust `#[cfg(test)]` in 66 files incl. approval tampering, parser suites, failover honesty, MCP hash vectors, `generate_handler!` registry-truth meta-test (`main.rs:3213-3425`), step-parser session tests (11), daemon tests (6). Vitest suites for chat/prompt/gate/provider/attachments/geometryOperation.

New tests, mapped to components:
1. **Catalog determinism** (Rust): `build_capability_catalog()` twice → identical JSON; entry count equals `PlannedOperation` count + registered IPC commands; golden snapshot.
2. **Drift check** (CI script): mirrors asserted equal (extends the existing daemon test pattern to MCP + worker + catalog).
3. **Discovery injection** (vitest): `buildChatRequest` uses catalog tools; a deliberately-unavailable capability never appears in `tools`; unavailable index renders with status text and no schema.
4. **Follow-up loop** (vitest + Rust): after `Done` on a tool result, a follow-up turn is sent with `role:"tool"` content; loop stops at depth cap; mutating tool without approval never triggers a follow-up (card flow unchanged — extend `ModellingPanel.test.tsx:205-246` pattern).
5. **Prompt versioning** (vitest): version marker present; every placeholder resolves; no capability without a catalog entry appears in the prompt.
6. **Honesty regression** (vitest): "GD&T annotation" style prompts yield "planned, not executable" style responses — assert via the unavailable index contents, not model behavior.
7. **Non-streaming tools** (Rust): `chat()` request bodies now contain `tools` (mirror of the 2003-2076 body-shape tests).

---

## 9. Incremental implementation roadmap (Deliverable 9)

| Stage | Work | Priority | Depends on |
|---|---|---|---|
| 0 | Close registry drift: `sweep_helix` advertisement, MCP `PLANNED_OPERATION_TAGS` + 3 missing propose tools, doc count reconciliation (§5 items 1-2, 10-11) | **P0** | nothing |
| 1 | Code-derived `CapabilityCatalog` + `ai_capability_catalog` IPC + TS mirror + determinism tests | **P1** | 0 |
| 2 | Dynamic discovery: `buildChatRequest`/system prompt consume the catalog; prompt file versioned | **P1** | 1 |
| 3 | Tool-result follow-up loop (E) with bounded depth + non-streaming `tools` fix (G-2) | **P1** | 2 |
| 4 | Planner validation against catalog (D): planner may only schedule executable IDs | P2 | 2 |
| 5 | Evidence-attached reporting (G): job-pack-style completion reports citing telemetry/decision-log entries | P2 | 3-4 |
| 6 | Domain intelligence expansion + multi-agent coordination | P2 | 4-5 |
| 7 | Auto-mode re-evaluation (only after 4-5 are runtime-verified) | P3 | explicit design review |

Master-plan stages 1-6 map exactly; stage 1 of this roadmap IS master-plan stage 1 (audit — this report is its first pass; the CSV-to-code join in Stage 1 should be completed per-row before annotating).

---

## 10. Production acceptance criteria (Deliverable 10)

1. `cargo check --workspace`, `cargo test --workspace`, `npm run build`, `npm test` all green from a clean tree **without killing the running app** (the tauri-build lock issue must be resolved — e.g. staged-binary copy tolerance or dev-mode sidecar lookup — before CI can be trusted).
2. Drift-check script green in CI; adding a kernel op without registering it anywhere fails the build.
3. A chat request's `tools` array provably equals the catalog's executable subset (test 3 above).
4. Multi-step mounting-plate flow completes with the model receiving real execution results between steps; total turns bounded; every mutating step human-approved.
5. For any capability with `execution_surface: Unavailable`, asking the Copilot to perform it yields an explanation of purpose/dependencies plus "not implemented in this build" — verifiable from the prompt's unavailable index (static test).
6. No completion claim without an evidence pointer; final reports distinguish VERIFIED / TESTED / PROPOSED / UNAVAILABLE.
7. Approval-chain tests untouched and passing; no tool call in the loop executes without a valid token (re-run `plan/mod.rs` approval tests).
8. Provider independence: same flow passes with the offline template provider — asserting only that the *pipeline* behaves, with honest "template provider, not a real inference" provenance stamps.

---

## 11. Reference workflow: 200×120×10 mounting plate (Deliverable from mission §7)

Step-by-step against the code as it exists today:

| # | Step | State today | Evidence |
|---|---|---|---|
| 1 | Interpret specification | EXECUTABLE | chat pipeline + engineering intent prompt (`intent.rs`) |
| 2 | Identify missing tolerances/material | PARTIAL — the model can *ask*; no fits/tolerances capability exists | CALC-010 NOT_IMPLEMENTED; MAT families NOT_IMPLEMENTED (MAT-002) |
| 3 | Preliminary calculations | PARTIAL | CALC: 12/13 NOT_IMPLEMENTED; kernel has measurement + manufacturing cost stubs |
| 4 | Geometry proposal (box + 4 holes) | EXECUTABLE via approval chain | `plan_modelling_operation` (`create_box` + `hole_active`, through-all mode Wave B, `CANONICAL_TOOL_REGISTRY.md:13`) |
| 5 | Human approval | EXECUTABLE (mandatory) | HMAC chain; `ALWAYS_REQUIRE_APPROVAL` |
| 6 | OCCT execution | EXECUTABLE | session worker `create_box`/`hole`; STEP import RUNTIME_VERIFIED proves the chain live |
| 7 | Geometry/dimension validation | EXECUTABLE (measurements) | `measure_loaded_solid/point_distance/edge_angle`; daemon `/v1/measure/*` |
| 8 | BOM | PARTIAL | ASM-014 UI_WIRED; DATA-011 PARTIAL |
| 9 | Manufacturing planning | PARTIAL | `manufacturing_fabrication_plan` command + TESTED CAM toolpath/G-code core (CAM-001/002); no simulation |
| 10 | Inspection requirements | NOT EXECUTABLE | QA-001..004 all NOT_IMPLEMENTED |
| 11 | Engineering drawing | PARTIAL — views + title block UI_WIRED, DXF export TESTED; dimensions PARTIAL, callouts/GD&T NOT_IMPLEMENTED | DRAW-001..013, DATA-007 |
| 12 | Engineering report | PARTIAL | engdoc + telemetry/decision-log evidence exist; no composed report surface |
| 13 | Job pack | NOT EXECUTABLE | DELIVERY-003 NOT_IMPLEMENTED (release certificates DELIVERY-004 RUNTIME_VERIFIED are the available controlled-release piece) |
| 14 | Honest completion report | NOT EXECUTABLE yet — this is roadmap stage 5 | no orchestrator evidence loop exists (G-1) |

This table is exactly what the Copilot's unavailable-index and planner must encode.

---

## 12. Final classification

- **VERIFIED (this audit, reproducible):** baseline gate results (§0); registry counts (§2.2); MCP tool count 49; kernel op counts 38/32/31; daemon live on :8787 (running processes + code); doc conflicts (§2.2, §3.4); approval-chain structure and tests (§1.1, §7).
- **SOURCE-IMPLEMENTED:** provider registry/failover; chat streaming pipeline; 28 wire tools; planner/executor; telemetry/decision log; kernel FEA/CAM/engdoc/interop modules.
- **TESTED:** approval tamper/expiry suites; parsers; failover honesty; MCP hash vectors; CAM toolpath/G-code; DXF round-trip; FEA mesh/solver; step-parser session tests.
- **RUNTIME-VERIFIED:** STEP import; release certificates; Fabrication Passport issue/verify; daemon auto-start (observed live today, PIDs in §0).
- **PARTIAL:** Copilot orchestration (G-1/2/3/4); BOM; drawings; manufacturing planning; AI capabilities report.
- **NOT IMPLEMENTED:** capability catalog (code-derived); tool-result follow-up loop; planner validation; evidence-attached reporting; job packs; QA/inspection; sheet metal; weldments; motion; AM; CALC; GD&T; toolpath simulation.
- **PROPOSED (this report, §4-§9):** CapabilityCatalog + `ai_capability_catalog` + dynamic discovery + orchestrator loop + drift-check CI.

---

## 13. Addendum — kernel test baseline (pre-fix)

`cargo test -p zylforge-kernel --lib` **before** the fix work: **1025 tests, 1025 passed, 0 failed** (1183 s, debug). This is the pre-change baseline for the whole kernel lib, including the OCCT session tests. The PowerShell pipeline that captured it reported a nonzero process exit (a capture artifact); the definitive post-fix runs in §15 use an explicit `$LASTEXITCODE` capture.

---

## 15. Post-fix verification (2026-11-11, same day)

**Authorized scope:** P0 drift + documentation reconciliation + G-2 (non-streaming path drops tools). No P1 architecture (CapabilityCatalog, follow-up loop) was implemented; those remain PROPOSED per §9.

### 15.1 Two audit corrections found while fixing

1. The kernel `PlannedOperation` enum has **39** variants, not 38. `CleanActive` is a **unit variant** (`plan/mod.rs:249`), which both the audit and the daemon/MCP mirrors had missed in counting.
2. `cut_extrude` (`plan/mod.rs:73`) was **absent from BOTH the daemon gate (`KNOWN_OPERATION_TAGS`) and the MCP mirror** — a real production defect: the daemon would have rejected a legitimate `cut_extrude` proposal with 400, and no MCP tool existed for it. The daemon's own test only asserted its list length, so the drift was invisible. This was found by the new drift checker, not by human review.

**Corrected counts:** kernel planned operations = **39**; daemon gate = **39**; MCP `PLANNED_OPERATION_TAGS` = **39**; MCP tools = **53** (39 propose modelling + 1 propose release issuance + 13 read/executable); OCCT worker = **32** advertised and **32** executed (`sweep_helix` now advertised).

### 15.2 Changes applied

| File | Change |
|---|---|
| `crates/kernel/src/geometry/protocol.rs` | added `CAP_SWEEP_HELIX`; advertised in `supported_capabilities()` |
| `crates/kernel/src/geometry/session.rs` | `proto_08_supported_ops_consistent` now asserts `sweep_helix` |
| `crates/kernel/src/ai/chat.rs` | `ChatProviderReply.tool_calls` + additive defaulted `ChatReply.tool_calls`; `AiRuntime::chat` propagates them |
| `crates/kernel/src/ai/providers/cloud.rs` | OpenAI-compatible non-streaming `chat()` advertises `tools` exactly like the streaming worker; reply parser surfaces `tool_calls` with null `content`; 2 new tests |
| `crates/kernel/src/ai/providers/local.rs`, `template.rs` | explicit empty `tool_calls` (no fabricated tool calls) |
| `apps/desktop/src/domain/ai/chatStore.ts` | `AiChatResponse.tool_calls` parse; non-streaming tool calls surface as the same approval notice/card as streaming (both `sendMessage` and the streaming fallback) |
| `apps/desktop/src/domain/ai/chatStore.test.ts` | 3 new tests: tool-call notice, multi-call listing, malformed-shape honesty |
| `crates/daemon/src/main.rs` | `KNOWN_OPERATION_TAGS` 38→39 with `cut_extrude`; test updated + explicit assertion |
| `mcp/zylforge-mcp/src/types.ts` | +4 union variants; tags 38→39; exhaustive `summarizeOperation` cases |
| `mcp/zylforge-mcp/src/tools/modelling.ts` | +4 propose tools (`cut_extrude`, `sweep_spline`, `offset_face`, `bspline_solid`) |
| `mcp/zylforge-mcp/src/index.ts` | selftest expects 39 operations |
| `scripts/capability_drift_check.py` | **new** CI-enforced parity: kernel enum = daemon gate = MCP tags; worker advertisement = worker dispatch |
| `.github/workflows/ci.yml` | runs the drift check alongside `registry_check.py` |
| `README.md`, `mcp/zylforge-mcp/README.md`, `docs/mcp/UNIVERSAL_MCP.md`, `docs/PRODUCTION_STATUS.md`, `apps/desktop/src/docs/help/documentation/api.md` | counts/status reconciled (53 MCP tools, 129 IPC commands, daemon shipped + auto-started, 1025 kernel tests) |

### 15.3 Verification evidence

| Check | Result |
|---|---|
| `python scripts/capability_drift_check.py` | **OK** — kernel 39 = daemon 39 = MCP 39; worker advertised 32 = executed 32 |
| `cargo test -p zylforge-kernel --lib ai::` | **88 passed, 0 failed** |
| `cargo test -p zylforge-kernel --lib geometry::` | **162 passed, 0 failed** (real OCCT worker, 36 s) |
| `cargo test -p zylforge-daemon` | **6 passed, 0 failed** |
| `mcp` `npm run build` (tsc) | **0 errors** |
| `mcp` `npm run selftest` | **SELFTEST OK**, `list_operations → 39 ops` |
| `apps/desktop` `npm run lint` (tsc --noEmit) | **0 errors** |
| `chatStore.test.ts` (vitest) | **39 passed, 0 failed** |
| `cargo test -p zylforge-kernel --lib` (full) | §15.4 |
| `npm test` full frontend suite | §15.4 |
| `cargo test -p zylforge-desktop` | **BLOCKED (environmental):** the running installed app (PIDs 17188/45900/16492) locks the staged sidecar binaries, so `tauri-build` fails with `Access denied` before tests run. Not a code failure; no desktop command definitions were changed. |

### 15.4 Full-suite results

| Suite | Result |
|---|---|
| `cargo test -p zylforge-kernel --lib` (full, post-fix) | see §15.4a |
| `npm test` (full frontend, post-fix) | **143 files passed, 1261 passed + 1 skipped (1262), exit 0**, 776.8 s |
| `npm run build` (production bundle, post-fix) | **exit 0**, `✓ built in 35.45 s` (tsc + vite) |

Pre-fix reference: `cargo test -p zylforge-kernel --lib` = 1025 passed (§13); frontend last documented = 1229 passed / 1 failed flake / 1 skipped (`docs/audit/AUDIT_2026-11-03.md:241`). The frontend suite is now clean end-to-end (the previously flaky InteropPanel timeout did not recur).

#### 15.4a Kernel full suite

`cargo test -p zylforge-kernel --lib` (full, post-fix): **1027 tests, 1027 passed, 0 failed, exit 0**, 1412 s. That is the 1025-test pre-fix baseline plus the two new non-streaming tool-advertisement tests. The full suite includes every OCCT session/integration test and the MCP canonical-hash vectors.

### 15.5 Residual risks / not done

- P1/P2 architecture (CapabilityCatalog, dynamic discovery, tool-result follow-up loop, planner validation) remains **PROPOSED**, unimplemented by design of this authorization.
- `docs/governance/ZYLFORGE_FULL_BUILD_MASTER_PLAN_2026-10-24.md` and the dated release-history entries remain **historical snapshots** (348-row universe, 46-tool surface at that date). The live registry is the CSV (354 rows) and the live tool/op counts are enforced by the drift check.
- The MCP `clean_active` tool exists and is valid (kernel `CleanActive`), but it has no `PLANNED_OPERATION_TAGS` drift left to fix.
- No runtime GUI verification was performed for the non-streaming tool-call notice path; it is covered by unit tests only (`chatStore.test.ts`), so its status is TESTED, not RUNTIME_VERIFIED.
- `cargo test -p zylforge-desktop` and any `tauri-build`-dependent CI run remain blocked while a production instance is running; CI on a clean runner is unaffected.

---

## 14. Highest-priority implementation task

**Task:** close the registry drift and establish the machine-readable catalog seed — master-plan Stage 1's concrete residue. Exactly:

1. `crates/kernel/src/geometry/protocol.rs` — advertise `sweep_helix` (drift between `supported_capabilities()` and `session.rs:221`).
2. `mcp/zylforge-mcp/src/types.ts:154-190` + `mcp/zylforge-mcp/src/tools/modelling.ts` — add the 3 missing ops (`sweep_spline`, `offset_face`, `bspline_solid`) so the MCP surface matches the kernel's 38.
3. `scripts/capability_drift_check.py` (new, CI) — make this class of drift fail the build instead of waiting for an audit.

These are small, test-pinned, zero-risk-to-approval-chain changes that unblock the P1 catalog work. No Copilot architecture decision should be written against the stale MCP README (§3.4) until item 4 of §5 (doc reconciliation) lands alongside them.
