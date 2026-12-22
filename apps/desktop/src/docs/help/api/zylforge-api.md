# ZylForge API

This document provides an overview of ZylForge's real API surfaces: IPC commands,
the local daemon HTTP API, the MCP server, and the CLI. There is no published SDK —
see [SDK](#sdk).

## Overview

- **IPC Commands**: Tauri `invoke` — **103 commands** registered in the single
  `generate_handler!` list in `apps/desktop/src-tauri/src/main.rs`. Renderer code
  calls them through the app's `invokeCommand` wrapper
  (`apps/desktop/src/domain/ai/runtime.ts`).
- **Local HTTP API**: the `zylforge-daemon` crate (axum) serves **17 `/v1/*` routes**
  on `127.0.0.1:8787` (`cargo run -p zylforge-daemon`; port override:
  `ZYLFORGE_DAEMON_PORT` or `--port`). Optional bearer auth via
  `ZYLFORGE_DAEMON_API_KEY`.
- **MCP Server**: **57 `zylforge_*` tools** for external MCP clients - see
  [MCP Interfaces](/help/api/mcp-interfaces).
- **CLI**: one shipped binary, `zylforge-verify` (shop-floor release verification).
- **SDK**: not published. In-app code uses `invokeCommand`; external automation uses
  MCP or the daemon HTTP API.

## IPC Commands

### Modelling and geometry

| Command | Purpose |
|---------|---------|
| `author_model_feature` | Author a model feature (AI-proposed or student-modified) |
| `plan_modelling_operation` | Turn a frontend modelling operation into a pending plan (no authorization issued) |
| `plan_geometry_operation` | Plan a kernel geometry operation (returns a pending plan JSON — no token) |
| `approve_operation_plan` | Human APPROVAL of a pending plan — args `{ planId }`; returns the exact plan with its execution authorization |
| `reject_operation_plan` | Human REJECTION of a pending plan — args `{ planId }`; terminal, the plan can never be executed |
| `operation_plan_status` | Native lifecycle state of a plan — args `{ planId }`; `pending` / `approved` / `rejected` / `consumed` / `null` |
| `execute_geometry_operation` | Execute an approved geometry operation (native ledger consumes the authorization first) |
| `model_available_operations` | Operations the current model supports (JSON string) |
| `get_session_model_fingerprint` | Session model fingerprint for evidence chains |
| `regenerate_native_model` | Rebuild the native model state |
| `reset_engineering_session` | Reset session engineering state |
| `select_entity` | Select a shape entity by id |
| `nl_to_intent` | Parse natural language into a modelling intent |
| `sketch_solve` | Solve a 2D sketch constraint system (JSON in/out) |
| `undo_snapshot` / `undo_operation` / `redo_operation` / `undo_redo_summary` | Undo/redo of the geometry document |

### Validation and measurement

| Command | Purpose |
|---------|---------|
| `constraint_evaluate` | Evaluate constraint rules against a payload |
| `gate_evaluate` | Gate verdict against registered requirements |
| `measure_constraints` | Measure the active body against gate constraints |
| `measure_loaded_solid` | Measurements (volume, area, …) of the loaded solid |
| `measure_point_distance` | Distance between two points |
| `measure_edge_angle` | Angle between edges |

### Import, export, and interchange

| Command | Purpose |
|---------|---------|
| `load_step_file` | Import one STEP file |
| `load_step_multi_file` | Import several STEP files — each file's solids become separate document bodies |
| `load_step_bytes` | Import STEP from raw bytes (validates on parse) |
| `load_sample_model` | Load the bundled sample STEP model |
| `export_geometry_operation` | Write an approved operation to a STEP file — args `{ approved, path }`; approval token verified, atomic write, refuses to overwrite |
| `interop_export` | Mesh interchange export — args `{ format, name, svg_width?, svg_height? }`; formats `stl`, `obj`, `gltf`/`glb`, `dxf`, `svg`, `3mf`; returns base64 |
| `interop_export_iges_file` | Write the active body's B-Rep to an IGES file — args `{ path }` |
| `release_public_key` | Export the release-signing public key |
| `release_issue_certificate` | Issue an Ed25519 release certificate for approved STEP bytes |
| `release_verify_certificate` | Verify a release certificate against STEP bytes |

### AI and credentials

| Command | Purpose |
|---------|---------|
| `ai_capabilities` | Report configured provider capabilities |
| `ai_register_provider` | Register an AI provider |
| `test_ai_provider_connection` | Test connectivity to a registered provider |
| `credential_status` / `credential_set` / `credential_delete` | Manage the stored provider credential |
| `ai_chat_send` | Non-streaming chat turn |
| `ai_chat_stream_start` | Start a streaming chat turn — returns `{ stream_id }`; deltas arrive on event `ai://stream`, completion on `ai://stream-done`, tool calls on `ai://stream-tool-call`, failures on `ai://stream-error` |
| `ai_transcribe_audio` | Transcribe voice input |

Conversation history is kept client-side by the chat store — there is no
history-retrieval IPC command.

### Projects, recovery, and session

| Command | Purpose |
|---------|---------|
| `save_project_file` / `open_project_file` | Save/open a project (`.zylforge.json`) |
| `list_recent_projects` / `remove_recent_project` / `clear_recent_projects` | Recent-projects list |
| `write_recovery_snapshot` / `list_recovery_snapshots` / `discard_recovery_snapshot` / `clear_recovery_snapshot` / `discard_corrupt_recovery_snapshots` | Crash-recovery snapshots |
| `get_kernel_status` | Kernel/engine status |
| `get_app_version` | Application version |
| `window_control` | Window chrome control (minimize/maximize/close) |

### Stores, submissions, institutions, and decisions

| Command | Purpose |
|---------|---------|
| `workspace_store_save` / `workspace_store_load` | Persist/load workspace data |
| `education_store_save` / `education_store_load` | Persist/load education workspace data |
| `learn_store_save` / `learn_store_load` | Persist/load Learn progress |
| `submission_evaluate` / `submission_verify` | Evaluate and verify a submission |
| `submission_model_document` | Model evidence document for a submission |
| `institution_authorize` | Authorize under an institution policy |
| `institution_store_save` / `institution_store_load` | Institution store persistence |
| `institution_audit_record` / `institution_audit_verify` | Institution audit log |
| `decision_role_set` / `decision_role_clear` / `decision_role_status` | Session decision role |
| `decision_session_status` | Decision context for the session |
| `decision_record` / `decision_transition` / `decision_list` / `decision_verify` | Decision provenance chain |

### Engineering analysis

| Command | Purpose |
|---------|---------|
| `fea_supported_check` / `fea_mesh_generate` / `fea_run_analysis` / `fea_run_thermal` / `fea_run_modal` | FEA: support check, meshing, structural/thermal/modal analysis |
| `topopt_run` | Topology optimization |
| `materials_all` | FEA standard-material library |
| `manufacturing_estimate_cost` / `manufacturing_fabrication_plan` | Cost estimate and fabrication plan |
| `assembly_detect_interference` / `assembly_generate_exploded_view` / `assembly_export_exploded_csv` | Assembly interference, exploded view and its sampled CSV animation |
| `assembly_export_step` | Export the assembly as a STEP AP242 product structure (names + placements; refuses by name a component with no unique body) |
| `assembly_preview_step` | Read-only inspect of an assembly STEP file: component names, placements and measured volumes |
| `assembly_insert_step` | Insert an assembly STEP file into the session: one body per component + one placed component per body (recorded in the assembly history) |
| `assembly_diagnostics` | One read-only assembly report: six-state solve verdict, conflict set, interference, mass properties, mate topology (the session is never mutated) |
| `cam_feeds_speeds_lookup` / `cam_generate_toolpath` | Feeds/speeds and toolpath (G-code) generation |
| `engdoc_generate_bom` / `engdoc_generate_cut_list` / `engdoc_generate_assembly` / `engdoc_generate_drawing` | Engineering documents |

### Sync (cross-device)

| Command | Purpose |
|---------|---------|
| `get_project_data_for_sync` / `sync_local_file_push` / `sync_local_file_pull` / `apply_sync_data` | Sync engine data exchange |

### Registered, no UI caller yet

These 7 commands are fully implemented and registered, but no renderer code invokes
them as of this writing. They are kept as backend capability surface — wire or remove
is a product decision, not a documentation claim:

`get_geometry_document`, `clear_geometry_document`,
`submission_attest`, `submission_model_evaluate`, `cam_extract_face_boundary`,
`interop_export`, `interop_export_iges`.

(For example, `interop_export_iges_file` is the file-writing sibling actually used by
the UI, while `interop_export` returns base64 and is the natural wire target for a
future "export mesh here" action.)

## HTTP API (local daemon)

`cargo run -p zylforge-daemon` serves on `127.0.0.1:8787`:

- **GET** `/v1/health`, `/v1/model/operations`, `/v1/model/document`, `/v1/materials`,
  `/v1/fea/supported`, `/v1/cam/feeds-speeds`, `/v1/measure/solid`
- **POST** `/v1/model/plan`, `/v1/release/issue-proposal`, `/v1/release/verify`,
  `/v1/fea/mesh`, `/v1/fea/analysis`, `/v1/cam/toolpath`, `/v1/cam/gcode`,
  `/v1/measure/point-distance`, `/v1/measure/edge-angle`,
  `/v1/assembly/diagnostics`

Mutating endpoints return propose-only envelopes (the desktop app issues approval
tokens; the daemon never does).

## MCP Server

The MCP server is a separate Node package with 57 tools. Build and run it with:

```bash
cd mcp/zylforge-mcp
npm install
npm run build
node dist/index.js        # stdio transport, auto bridge (daemon if running)
```

See [MCP Interfaces](/help/api/mcp-interfaces) for the tool catalog and client
registration.

## CLI

The only shipped CLI is `zylforge-verify` — offline release verification for the
shop floor (`crates/release-verifier`):

```bash
zylforge-verify --key <64-hex|file> --certificate <cert.json|qr.txt> --step <part.step>
```

Exit codes: `0` authentic · `10` untrusted signer · `11` signature invalid ·
`12` genuine certificate, wrong STEP file · `13` unsupported certificate version ·
`14` malformed certificate or key · `2` usage error. Any non-zero code means
**do not machine**.

## SDK

No SDK package is published. Programmatic access is:

- **In-app (renderer)**: `invokeCommand<T>(cmd, args)` from
  `apps/desktop/src/domain/ai/runtime.ts` (wraps Tauri `invoke`, fails honestly in
  browser previews).
- **External**: the [MCP Server](#mcp-server) tools, or the
  [HTTP API](#http-api-local-daemon) on `127.0.0.1:8787`.
- **Verification**: the `zylforge-verify` binary above.

## Related Articles

- [Kernel Interfaces](/help/api/kernel-interfaces)
- [Frontend APIs](/help/api/frontend-apis)
- [Plugin APIs](/help/api/plugin-apis)
