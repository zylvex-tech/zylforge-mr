# Plugin Development

This document covers developing plugins for ZylForge: MCP protocol, plugin lifecycle,
configuration, and distribution.

## Overview

ZylForge plugins are MCP servers that provide custom tools. They run as separate
processes and communicate with ZylForge over stdio or HTTP.

## MCP Protocol

MCP (Model Context Protocol) is an open protocol for tool communication:

### Server Registration

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const server = new McpServer({
  name: "my-plugin",
  version: "1.0.0",
});
```

### Tool Registration

```typescript
server.tool(
  "my_tool",
  "Description of the tool",
  {
    param1: { type: "string", description: "Parameter description" },
    param2: { type: "number", description: "Parameter description" },
  },
  async ({ param1, param2 }) => {
    const result = doSomething(param1, param2);
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
    };
  }
);
```

### Transport

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const transport = new StdioServerTransport();
await server.connect(transport);
```

## Plugin Lifecycle

```text
Installed → Configured → Starting → Running → Stopping → Stopped
```

## Configuration

Plugins are configured in `zylforge.toml`:

```toml
[plugins.my-plugin]
enabled = true
auto_start = true
log_level = "info"
timeout_ms = 30000
```

## Distribution

### Plugin Registry

Submit plugins to the ZylForge registry for community use.

### Local Installation

Install plugins from local files.

## Security

- Sandboxed execution.
- Tool call approval.
- Network restrictions.
- Signature verification.

## Related Articles

- [MCP Documentation](/help/documentation/mcp)
- [Plugins Tutorial](/help/tutorials/plugins)
- [API Reference](/help/api/zylforge-api)

## Media Placeholders

- `plugin-architecture.png` — Plugin architecture
- `plugin-lifecycle.png` — Plugin lifecycle
- `plugin-registry.png` — Plugin registry
