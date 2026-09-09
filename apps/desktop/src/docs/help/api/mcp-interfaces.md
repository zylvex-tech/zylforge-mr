# MCP Interfaces

This document covers MCP (Model Context Protocol) interfaces: architecture, tool
definitions, and communication protocol.

## Architecture

```text
┌─────────────┐     stdio/HTTP     ┌─────────────┐
│  ZylForge   │ ←───────────────→ │  MCP Plugin  │
│  (Client)   │                    │  (Server)    │
└─────────────┘                    └─────────────┘
```

## Communication

### stdio

Plugin runs as a subprocess. Communication via stdin/stdout.

### HTTP

Plugin runs as a web server. Communication via HTTP.

## Tool Definitions

```typescript
{
  name: "tool_name",
  description: "What the tool does",
  inputSchema: {
    type: "object",
    properties: {
      param1: { type: "string", description: "..." },
      param2: { type: "number", description: "..." },
    },
    required: ["param1"],
  },
}
```

## ZylForge's Exposed Tools

ZylForge exposes these tools via MCP:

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

## Connecting to ZylForge's MCP Server

```typescript
const client = new McpClient();
await client.connect(new StdioClientTransport({
  command: "zylforge",
  args: ["--mcp-server"],
}));

const tools = await client.listTools();
const result = await client.callTool({
  name: "create_primitive_box",
  arguments: { width: 100, height: 50, depth: 25 },
});
```

## Related Articles

- [Plugin APIs](/help/api/plugin-apis)
- [MCP Documentation](/help/documentation/mcp)
- [ZylForge API](/help/api/zylforge-api)

## Media Placeholders

- `mcp-architecture.png` — MCP architecture
- `mcp-tools.png` — Tool definitions
- `mcp-communication.png` — Communication protocol
