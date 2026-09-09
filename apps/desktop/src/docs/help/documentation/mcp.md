# MCP Documentation

This document covers the Model Context Protocol (MCP) in ZylForge: architecture,
interfaces, and tool definitions.

## What is MCP?

MCP is an open protocol that allows AI assistants to interact with external tools
and data sources through a standardised interface.

## Architecture

```text
┌─────────────┐     stdio/HTTP     ┌─────────────┐
│  ZylForge   │ ←───────────────→ │  MCP Plugin  │
│  (Client)   │                    │  (Server)    │
└─────────────┘                    └─────────────┘
```

### Communication

- **stdio**: Plugin runs as a subprocess, communicates via stdin/stdout.
- **HTTP**: Plugin runs as a web server, communicates via HTTP.

## Tool Definitions

Each tool has:

- **Name**: Unique identifier.
- **Description**: What the tool does.
- **Parameters**: JSON Schema defining the input.
- **Handler**: Async function that executes the tool.

## ZylForge's MCP Server

ZylForge exposes its own MCP server for external tools:

```bash
zylforge --mcp-server
```

### Exposed Tools

- `create_primitive_box`
- `create_primitive_cylinder`
- `translate_geometry`
- `extrude_profile`
- `boolean_active`
- `fillet_active`
- `chamfer_active`
- `loft_active`
- `sweep_active`
- `revolve_active`
- `export_step`
- `validate_geometry`
- `get_topology_digest`
- `get_engineering_facts`

## Plugin Registration

Plugins register with ZylForge through:

1. File-based: Plugin manifest in the project.
2. Registry-based: Plugin from the ZylForge registry.

## Security

- Tool calls require approval.
- Plugins run in sandboxed processes.
- Network access is restricted.

## Related Articles

- [Plugin Development](/help/documentation/plugin)
- [API Reference](/help/api/zylforge-api)
- [Automation](/help/user-guide/automation)

## Media Placeholders

- `mcp-architecture.png` — MCP architecture diagram
- `mcp-tools.png` — Tool definitions
- `mcp-security.png` — Security model
