# API Documentation

This document provides an overview of ZylForge's API: IPC commands, the local
daemon HTTP API, the MCP server, and the CLI. No SDK package is published.

## IPC Commands

ZylForge uses Tauri's IPC mechanism for communication between the frontend and
backend. **132 commands** are registered in the single `generate_handler!` list in
`apps/desktop/src-tauri/src/main.rs`; renderer code calls them through
`invokeCommand` (`apps/desktop/src/domain/ai/runtime.ts`).

### Model Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `author_model_feature`         | Author a model feature                   |
| `plan_modelling_operation`     | Plan a frontend modelling operation (proposal only — no authorization) |
| `plan_geometry_operation`      | Plan a kernel geometry operation (proposal only — no authorization) |
| `approve_operation_plan`       | Record the human APPROVAL of a pending plan; returns the plan with its execution authorization |
| `reject_operation_plan`        | Record the human REJECTION of a pending plan (terminal) |
| `operation_plan_status`        | Native lifecycle state of a plan (pending / approved / rejected / consumed) |
| `execute_geometry_operation`   | Execute an approved geometry operation   |
| `model_available_operations`   | Get available operations                 |
| `get_session_model_fingerprint`| Session model fingerprint                |
| `regenerate_native_model`      | Rebuild the native model state           |
| `reset_engineering_session`    | Reset session engineering state          |
| `constraint_evaluate`          | Evaluate constraint rules                |
| `gate_evaluate`                | Gate verdict against requirements        |
| `measure_constraints`          | Measure body against constraints         |

### Export Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `export_geometry_operation`    | Write an approved operation to a STEP file (token-gated, atomic, no overwrite) |
| `interop_export`               | Mesh export — stl / obj / gltf / dxf / svg / 3mf (base64) — registered, no UI caller yet |
| `interop_export_iges_file`     | Write the active body to an IGES file    |
| `release_issue_certificate`    | Issue an Ed25519 release certificate     |
| `release_verify_certificate`   | Verify a release certificate             |
| `release_public_key`           | Export the signing public key            |

### Import Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `load_step_file`               | Import one STEP file                     |
| `load_step_multi_file`         | Import several STEP files (one body each)|
| `load_step_bytes`              | Import STEP from raw bytes               |
| `load_sample_model`            | Load the bundled sample model            |

### AI Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `ai_chat_send`                 | Send a message (non-streaming)           |
| `ai_chat_stream_start`         | Start a streamed reply (`ai://stream*` events) |
| `ai_transcribe_audio`          | Transcribe voice input                   |
| `ai_capabilities`              | Report provider capabilities             |
| `ai_register_provider`         | Register an AI provider                  |
| `test_ai_provider_connection`  | Test provider connectivity               |
| `credential_status` / `credential_set` / `credential_delete` | Manage the stored provider credential |

Conversation history lives in the renderer chat store; there is no history IPC.

### Education and Submission Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `education_store_save` / `education_store_load` | Persist / load education workspace data |
| `learn_store_save` / `learn_store_load`         | Persist / load Learn progress            |
| `workspace_store_save` / `workspace_store_load` | Persist / load workspace data            |
| `submission_evaluate`          | Evaluate a submission                    |
| `submission_verify`            | Verify a submission                      |
| `submission_model_document`    | Model evidence document for a submission |

The full catalog — projects/recovery, FEA, CAM, materials, manufacturing,
assembly, engineering documents, decisions, institutions, sync, and the 8
registered-but-uncalled commands — is listed in
[ZylForge API](/help/api/zylforge-api).

## HTTP API (local daemon)

The `zylforge-daemon` crate serves 17 `/v1/*` routes on `127.0.0.1:8787`
(`cargo run -p zylforge-daemon`): GET `/v1/health`, `/v1/model/operations`,
`/v1/model/document`, `/v1/materials`, `/v1/fea/supported`, `/v1/cam/feeds-speeds`,
`/v1/measure/solid`; POST `/v1/model/plan`, `/v1/release/issue-proposal`,
`/v1/release/verify`, `/v1/fea/mesh`, `/v1/fea/analysis`, `/v1/cam/toolpath`,
`/v1/cam/gcode`, `/v1/measure/point-distance`, `/v1/measure/edge-angle`,
`/v1/assembly/diagnostics`.
Mutating endpoints return propose-only envelopes — approval tokens are issued by the
desktop app only.

## MCP Interface

ZylForge exposes an MCP server with **57 `zylforge_*` tools** (Node package in
`mcp/zylforge-mcp`, run with `node dist/index.js`). See
[MCP Documentation](/help/documentation/mcp).

## CLI

The only shipped CLI binary is `zylforge-verify`:

```bash
zylforge-verify --key <64-hex|file> --certificate <cert.json|qr.txt> --step <part.step>
```

Exit codes: `0` authentic · `10` untrusted signer · `11` signature invalid ·
`12` wrong STEP file · `13` unsupported version · `14` malformed input ·
`2` usage error. Non-zero means **do not machine**.

## SDK

No SDK package is published. Programmatic access is:

- **Renderer**: `invokeCommand<T>(cmd, args)` from `apps/desktop/src/domain/ai/runtime.ts`.
- **External**: the [MCP Interface](#mcp-interface) tools or the
  [HTTP API](#http-api-local-daemon).
- **Verification**: the `zylforge-verify` binary.

## Related Articles

- [MCP Documentation](/help/documentation/mcp)
- [Plugin Development](/help/documentation/plugin)
- [Developer Guide](/help/documentation/developer)
