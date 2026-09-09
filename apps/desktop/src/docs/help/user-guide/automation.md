# Automation

This guide covers automation features in ZylForge: batch operations, MCP interfaces,
scripting integration, and CI/CD pipelines.

## Overview

ZylForge supports automation through batch operations, MCP interfaces, scripting, and
CI/CD integration.

## Batch Operations

### Validate All

Validate all bodies in a document:

- **Tools → Validate All** or `Ctrl+Shift+Alt+V`.

### Export All

Export all bodies as STEP files:

- **File → Export All** or `Ctrl+Shift+E`.

### Batch Edit

Change a parameter across multiple features:

1. Go to **Tools → Batch Edit**.
2. Select features to edit.
3. Enter new parameter value.
4. Click **Apply**.

## MCP Interfaces

ZylForge exposes an MCP server for programmatic access:

```typescript
import { McpClient } from "@modelcontextprotocol/sdk/client/mcp.js";

const client = new McpClient();
await client.connect(transport);

const result = await client.callTool({
  name: "create_primitive_box",
  arguments: { width: 100, height: 50, depth: 25 },
});
```

## Command-Line Interface

```bash
# Create a box
zylforge model create-box --width 100 --height 50 --depth 25

# Validate
zylforge model validate --constraints watertight,volume_min=1000

# Export
zylforge model export --format step --output part.stp
```

## CI/CD Integration

### GitHub Actions

```yaml
- name: Validate
  run: zylforge-verify --document part.zfdoc --constraints constraints.toml
```

### Exit Codes

- `0`: All constraints passed.
- `1`: One or more constraints failed.
- `2`: Verification error.

## Pre-Commit Hook

```bash
#!/bin/bash
for zfdoc in $(find . -name "*.zfdoc"); do
  zylforge-verify --document "$zfdoc" --constraints constraints.toml || exit 1
done
```

## Plugin Development

Create custom tools as MCP servers. See [Plugins Tutorial](/help/tutorials/plugins).

## Related Articles

- [Automation Tutorial](/help/tutorials/automation)
- [MCP Documentation](/help/documentation/mcp)
- [API Overview](/help/api/zylforge-api)

## Media Placeholders

- `automation-batch.png` — Batch operations
- `automation-mcp.png` — MCP connection
- `automation-ci.png` — CI/CD pipeline
