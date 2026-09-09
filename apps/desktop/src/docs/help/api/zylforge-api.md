# ZylForge API

This document provides an overview of ZylForge's API: IPC commands, REST interfaces,
and SDK.

## Overview

ZylForge exposes its functionality through several API layers:

- **IPC Commands**: Tauri's invoke mechanism for frontend-backend communication.
- **MCP Server**: Model Context Protocol for plugin communication.
- **CLI**: Command-line interface for scripting and CI/CD.
- **SDK**: TypeScript/JavaScript SDK for programmatic access.

## IPC Commands

### Model Commands

| Command                        | Parameters                           | Returns          |
|--------------------------------|--------------------------------------|------------------|
| `model_create_feature`         | `{ kind, parameters }`              | Feature result   |
| `model_delete_feature`         | `{ index }`                         | Success          |
| `model_edit_parameters`        | `{ index, parameters }`             | Feature result   |
| `model_validate`               | `{ constraints }`                   | Validation report|
| `model_available_operations`   | `{}`                                | String[]         |
| `model_get_engineering_facts`  | `{}`                                | Facts object     |
| `model_get_topology_digest`    | `{}`                                | String           |

### Export Commands

| Command                        | Parameters                           | Returns          |
|--------------------------------|--------------------------------------|------------------|
| `export_step`                  | `{ path }`                          | Success          |
| `export_stl`                   | `{ path, quality }`                 | Success          |
| `export_release_certificate`   | `{ path, metadata }`                | Success          |

### Import Commands

| Command                        | Parameters                           | Returns          |
|--------------------------------|--------------------------------------|------------------|
| `import_step`                  | `{ path }`                          | Feature result   |

### AI Commands

| Command                        | Parameters                           | Returns          |
|--------------------------------|--------------------------------------|------------------|
| `ai_send_message`              | `{ message }`                       | AI response      |
| `ai_get_history`               | `{}`                                | Messages[]       |

### Education Commands

| Command                        | Parameters                           | Returns          |
|--------------------------------|--------------------------------------|------------------|
| `education_create_assignment`  | `{ title, description, ... }`       | Assignment       |
| `education_submit_assignment`  | `{ assignmentId }`                  | Submission       |
| `education_grade_submission`   | `{ submissionId, grades }`          | Grade            |

## MCP Server

ZylForge exposes an MCP server for plugin communication:

```bash
zylforge --mcp-server
```

See [MCP Interfaces](/help/api/mcp-interfaces) for details.

## CLI

```bash
# Validate
zylforge-verify --document part.zfdoc --constraints constraints.toml

# Export
zylforge export --document part.zfdoc --format step --output part.stp
```

## SDK

```typescript
import { ZylForgeClient } from "@zylforge/sdk";

const client = new ZylForgeClient();
await client.createBox({ width: 100, height: 50, depth: 25 });
```

See [SDK](/help/api/sdk) for details.

## Related Articles

- [Kernel Interfaces](/help/api/kernel-interfaces)
- [Frontend APIs](/help/api/frontend-apis)
- [Plugin APIs](/help/api/plugin-apis)

## Media Placeholders

- `api-overview.png` — API overview diagram
- `api-layers.png` — API layers
