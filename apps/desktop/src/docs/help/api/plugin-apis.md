# Plugin APIs

This document covers plugin development APIs: MCP server implementation, tool
registration, and configuration.

## Overview

ZylForge plugins are MCP servers that provide custom tools. They communicate with
ZylForge over stdio or HTTP.

## MCP Server Setup

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "my-plugin",
  version: "1.0.0",
});
```

## Tool Registration

```typescript
server.tool(
  "my_tool",
  "Description of what the tool does",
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

## Transport

### stdio

```typescript
const transport = new StdioServerTransport();
await server.connect(transport);
```

### HTTP

```typescript
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

const transport = new SSEServerTransport("/messages", response);
await server.connect(transport);
```

## Configuration

Plugins are configured in `zylforge.toml`:

```toml
[plugins.my-plugin]
enabled = true
auto_start = true
timeout_ms = 30000
api_key = "sk-..."
```

Read configuration in the plugin:

```typescript
const config = process.env.ZYLFORGE_PLUGIN_CONFIG;
const settings = JSON.parse(config);
```

## Error Handling

```typescript
server.tool("my_tool", "Description", {}, async () => {
  try {
    const result = doSomething();
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  } catch (error) {
    return {
      content: [{ type: "text", text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});
```

## Security

- Plugins run in sandboxed processes.
- Tool calls require user approval.
- Network access is restricted by configuration.

## Related Articles

- [MCP Interfaces](/help/api/mcp-interfaces)
- [Plugin Development](/help/documentation/plugin)
- [ZylForge API](/help/api/zylforge-api)

## Media Placeholders

- `plugin-api-setup.png` — Plugin setup
- `plugin-api-tools.png` — Tool registration
- `plugin-api-config.png` — Configuration
