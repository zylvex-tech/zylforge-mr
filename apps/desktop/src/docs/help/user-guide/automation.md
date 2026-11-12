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

ZylForge exposes an MCP server (stdio subprocess, 53 tools) for programmatic access:

```typescript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["dist/index.js"],
  cwd: "mcp/zylforge-mcp",
});
const client = new Client({ name: "my-automation", version: "0.1.0" });
await client.connect(transport);

// Propose tools return an approval_required envelope — approve in-app
const result = await client.callTool({
  name: "zylforge_model_create_box",
  arguments: { dx_mm: 100, dy_mm: 50, dz_mm: 25 },
});
```

## Command-Line Interface

The only shipped CLI binary is `zylforge-verify` (offline release verification):

```bash
# Verify a released STEP file against its release certificate
zylforge-verify --key release.pub --certificate cert.json --step part.step
# exit 0 = authentic · anything else = DO NOT MACHINE
```

## CI/CD Integration

### GitHub Actions

```yaml
- name: Build verifier
  run: cargo build --release -p zylforge-verify
- name: Verify release
  run: ./target/release/zylforge-verify --key release.pub --certificate cert.zfc --step part.step
```

### Exit Codes

- `0`: authentic — safe to machine.
- `10`/`11`/`12`/`13`/`14`: untrusted signer / signature invalid / wrong STEP file / unsupported version / malformed.
- `2`: usage error (nothing was verified).

## Pre-Commit Hook

```bash
#!/bin/bash
for step in $(find . -name "*.step" -o -name "*.stp"); do
  cert="${step%.*}.zfc"
  [ -f "$cert" ] || continue
  ./target/release/zylforge-verify --key release.pub --certificate "$cert" --step "$step" || exit 1
done
```

## Plugin Development

Create custom tools as MCP servers. See [Plugins Tutorial](/help/tutorials/plugins).

## Related Articles

- [Automation Tutorial](/help/tutorials/automation)
- [MCP Documentation](/help/documentation/mcp)
- [API Overview](/help/api/zylforge-api)
