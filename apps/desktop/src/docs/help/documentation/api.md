# API Documentation

This document provides an overview of ZylForge's API: IPC commands, REST interfaces,
and SDK.

## IPC Commands

ZylForge uses Tauri's IPC mechanism for communication between the frontend and
backend.

### Model Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `model_create_feature`         | Create a new feature                     |
| `model_delete_feature`         | Delete a feature                         |
| `model_edit_parameters`        | Edit feature parameters                  |
| `model_validate`               | Run validation                           |
| `model_available_operations`   | Get available operations                 |
| `model_get_engineering_facts`  | Get engineering facts                    |
| `model_get_topology_digest`    | Get topology digest                      |

### Export Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `export_step`                  | Export as STEP                           |
| `export_stl`                   | Export as STL                            |
| `export_release_certificate`   | Create release certificate               |

### Import Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `import_step`                  | Import a STEP file                       |

### AI Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `ai_send_message`              | Send message to AI                       |
| `ai_get_history`               | Get conversation history                 |

### Education Commands

| Command                        | Description                              |
|--------------------------------|------------------------------------------|
| `education_create_assignment`  | Create an assignment                     |
| `education_submit_assignment`  | Submit an assignment                     |
| `education_grade_submission`   | Grade a submission                       |

## MCP Interface

ZylForge exposes an MCP server for programmatic access. See [MCP Documentation](/help/documentation/mcp).

## SDK

The ZylForge SDK provides a TypeScript/JavaScript interface:

```typescript
import { ZylForgeClient } from "@zylforge/sdk";

const client = new ZylForgeClient();

// Create a box
await client.createBox({ width: 100, height: 50, depth: 25 });

// Validate
const report = await client.validate({ watertight: true });

// Export
await client.exportStep("output.stp");
```

## Related Articles

- [MCP Documentation](/help/documentation/mcp)
- [Plugin Development](/help/documentation/plugin)
- [Developer Guide](/help/documentation/developer)

## Media Placeholders

- `api-overview.png` — API overview diagram
- `api-ipc.png` — IPC command reference
- `api-sdk.png` — SDK usage examples
