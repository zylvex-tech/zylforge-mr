# Automation Tutorial

This tutorial covers automating repetitive tasks in ZylForge: MCP interfaces, batch
operations, scripting integration, CI/CD pipelines, and plugin development.

## Overview

ZylForge supports automation at multiple levels:

- **Batch operations**: Apply the same operation to multiple bodies or documents.
- **MCP interfaces**: Use the Model Context Protocol to interact with ZylForge
  programmatically.
- **Scripting**: Write scripts that drive ZylForge through its IPC interface.
- **CI/CD pipelines**: Integrate validation and export into your build process.
- **Plugin development**: Create custom tools that extend ZylForge's capabilities.

Automation is essential for:

- Repetitive tasks (for example, validating 100 parts).
- CI/CD integration (for example, running validation on every commit).
- Custom workflows (for example, exporting to a specific format).
- Integration with external tools (for example, sending geometry to a CNC machine).

## Prerequisites

- ZylForge installed and running.
- Basic understanding of ZylForge's modelling operations.
- Familiarity with command-line tools and scripting.

## MCP Interfaces

The Model Context Protocol (MCP) is ZylForge's primary automation interface. MCP
allows external tools to interact with ZylForge through a standardised protocol.

### What is MCP?

MCP is an open protocol that defines how AI assistants and tools communicate. In
ZylForge, MCP is used for:

- **Tool discovery**: External tools can discover ZylForge's engineering tools.
- **Tool invocation**: External tools can invoke ZylForge's engineering tools.
- **Data exchange**: External tools can read and write geometry data.

### Using MCP with ZylForge

The ZylForge MCP server runs as a **stdio subprocess** — it has no listening port.
Start it with `npm start` in `mcp/zylforge-mcp/` (or `node dist/index.js` after
`npm run build`), then connect over stdio:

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

// List available tools (31 total)
const tools = await client.listTools();
console.log(tools);

// Invoke a read-only tool
const result = await client.callTool({
  name: "zylforge_model_list_operations",
  arguments: {},
});
console.log(result);
```

Geometry-modifying tools return a **proposed `OperationPlan`** — review and approve
it inside the ZylForge app; the MCP server does not execute geometry itself.

### Available MCP Tools

The server exposes **53 tools** across two categories (full schemas:
[MCP Interfaces](/help/api/mcp-interfaces)):

| Category | Count | Examples |
|----------|-------|----------|
| Propose (return an `approval_required` envelope) | 43 | `zylforge_model_create_box`, `zylforge_model_boolean`, `zylforge_model_fillet`, `zylforge_model_cut_extrude`, `zylforge_model_offset_face`, `zylforge_release_issue_certificate` |
| Read (return results directly) | 14 | `zylforge_model_list_operations`, `zylforge_model_get_document`, `zylforge_assembly_diagnostics`, `zylforge_measure_loaded_solid`, `zylforge_cam_generate_toolpath`, `zylforge_release_verify_certificate` |

There is **no MCP export tool** — exports are produced by the app's Export Center.

## Batch Operations

Batch operations apply the same operation to multiple bodies or documents.

### Validating Multiple Bodies

To validate all bodies in a document:

1. Go to **Tools → Validate All** or press `Ctrl+Shift+Alt+V`.
2. The Validation Panel shows results for each body.

### Exporting Multiple Bodies

To export all bodies:

1. Go to **File → Export All** or press `Ctrl+Shift+E`.
2. Choose an output directory.
3. ZylForge exports each body as a separate STEP file.

### Batch Parameter Changes

To change a parameter across multiple features:

1. Go to **Tools → Batch Edit**.
2. Select the features to edit.
3. Enter the new parameter value.
4. Click **Apply**.

ZylForge replays each affected feature with the new parameter.

## Scripting Integration

Scripts run **inside the app's webview** (or the MCP server / daemon HTTP API) —
Tauri IPC cannot be invoked from arbitrary external processes.

### Tauri IPC (in-webview only)

ZylForge's desktop app uses Tauri 2.0. Code running in the webview drives geometry
through the plan → approve → execute flow:

```javascript
import { invoke } from "@tauri-apps/api/core";

// 1. The KERNEL parses the request deterministically and returns a plan
const plan = JSON.parse(await invoke("plan_geometry_operation", {
  prompt: "create a box 100 x 50 x 25 mm",
}));
// plan = { plan_id, operation, summary, provenance, request,
//          source_intent_hash, geometry_params_hash, approval_token }

// 2. A human approves the plan (in-app gate), then:
const result = JSON.parse(await invoke("execute_geometry_operation", {
  approved: {
    plan_id: plan.plan_id,
    request: plan.request,
    operation: plan.operation,
    approval_token: plan.approval_token,
  },
}));

// Export the executed shape to a real STEP file (same approved payload,
// plus an explicit output path; atomic, refuses to overwrite)
const path = await invoke("export_geometry_operation", {
  approved: {
    plan_id: plan.plan_id,
    request: plan.request,
    operation: plan.operation,
    approval_token: plan.approval_token,
  },
  path: "C:/exports/part.step",
});
```

For automation outside the webview, use the MCP server (stdio) or the daemon's
local HTTP API (`127.0.0.1:8787`, 16 `/v1/*` routes).

### Command-Line Interface

The only shipped CLI binary is `zylforge-verify` (offline release verification) —
there are no modelling/export subcommands:

```bash
# Verify a released part: certificate + the STEP file you are about to machine
zylforge-verify --key release.pub --certificate cert.json --step part.step
# exit 0 = authentic · anything else = DO NOT MACHINE
```

### Python Scripting

You can use Python to drive ZylForge through the MCP interface:

```python
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    server_params = StdioServerParameters(
        command="node",
        args=["dist/index.js"],
        cwd="mcp/zylforge-mcp",
    )

    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()

            # Propose a box (returns an approval_required envelope)
            result = await session.call_tool(
                "zylforge_model_create_box",
                arguments={"dx_mm": 100, "dy_mm": 50, "dz_mm": 25},
            )
            print(result)

asyncio.run(main())
```

## CI/CD Pipeline

ZylForge's one CLI binary, `zylforge-verify`, gates CI on **release authenticity**:
it checks that a STEP file matches an approved release certificate. Constraint
validation of working models runs inside the app (Validation workspace).

### GitHub Actions

```yaml
name: Verify Release
on: [push, pull_request]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build verifier
        run: cargo build --release -p zylforge-verify
      - name: Verify certificate + STEP
        run: |
          ./target/release/zylforge-verify \
            --key release.pub \
            --certificate certs/part.zfc \
            --step exports/part.step
```

### Pre-Commit / Pre-Build Gate

No prebuilt container image or install script ships today — build the verifier from
the workspace (it needs no network, no clock, no secret, only the team's public key).

### Exit Codes

`zylforge-verify` uses stable exit codes so CI can gate on them rather than parsing
text:

| code | meaning |
|------|---------|
| `0` | authentic — safe to machine |
| `10` | signed by an untrusted key |
| `11` | signature invalid (certificate altered) |
| `12` | certificate genuine, wrong STEP file |
| `13` | unsupported certificate version |
| `14` | malformed certificate or key |
| `2` | usage error (nothing was verified) |

Any code other than `0` means DO NOT MACHINE. There is deliberately no `--force`.

## Automated Validation

### Pre-Commit Hook

```bash
#!/bin/bash
# .git/hooks/pre-commit — refuse to commit a STEP file that its certificate doesn't cover
for step in $(find . -name "*.step" -o -name "*.stp"); do
  cert="${step%.*}.zfc"
  [ -f "$cert" ] || continue
  ./target/release/zylforge-verify --key release.pub --certificate "$cert" --step "$step"
  if [ $? -ne 0 ]; then
    echo "Release verification failed for $step"
    exit 1
  fi
done
```

### Pull Request Validation

Configure your CI system to run validation on pull requests and post the results
as a comment.

## Automated Exports

Exports are generated inside the app (Export Center). Automate the *verification* of
produced artifacts in the build process — there is one CLI package, `zylforge-verify`.

### Build Script

```bash
#!/bin/bash
# build.sh — gate the build on every released STEP file verifying against its certificate
for step in $(find ./exports -name "*.step" -o -name "*.stp"); do
  cert="${step%.*}.zfc"
  ./target/release/zylforge-verify --key release.pub --certificate "$cert" --step "$step" || exit 1
done
```

### Release Script

```bash
#!/bin/bash
# release.sh — verify a release certificate (.zfc) and its STEP payload
./target/release/zylforge-verify \
  --key release.pub \
  --certificate "releases/BRACKET-001_A.zfc" \
  --step "releases/BRACKET-001_A.step"
# exit 0 authentic · 10 untrusted signer · 11 signature invalid · 12 wrong file
# 13 unsupported version · 14 malformed · 2 usage error
```

## Plugin Development

Plugins extend ZylForge with custom tools. See the [Plugins Tutorial](/help/tutorials/plugins)
for installation and usage. This section covers development.

### Plugin Structure

A ZylForge plugin is an MCP server that implements one or more tools:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "my-plugin",
  version: "1.0.0",
});

// Define a tool
server.tool(
  "my_custom_tool",
  "Description of what the tool does",
  {
    param1: { type: "string", description: "Parameter description" },
    param2: { type: "number", description: "Parameter description" },
  },
  async ({ param1, param2 }) => {
    // Tool implementation
    const result = doSomething(param1, param2);
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
    };
  }
);

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
```

### Registering the Plugin

1. Build the plugin: `npx tsc my-plugin.ts`.
2. Go to **Settings → Plugins → Install Plugin → From File**.
3. Select the built JavaScript file.
4. Configure the plugin as needed.

## Custom Tools

Custom tools are plugins that provide new engineering operations.

### Example: Sheet Metal Bend

```typescript
server.tool(
  "sheet_metal_bend",
  "Bend a flat pattern along a line",
  {
    bend_line: { type: "array", description: "Start and end points of the bend line" },
    angle_deg: { type: "number", description: "Bend angle in degrees" },
    radius_mm: { type: "number", description: "Bend radius in mm" },
  },
  async ({ bend_line, angle_deg, radius_mm }) => {
    // Implementation using OCCT
    const result = bendSheetMetal(bend_line, angle_deg, radius_mm);
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
    };
  }
);
```

## Workflow Automation

Workflow automation chains multiple operations into a single workflow.

### Example: Automated Part Generation (MCP)

Geometry-modifying MCP tools are **Propose** tools: they return an
`approval_required` envelope, and a human approves execution inside the ZylForge
app. Read tools return results directly. There is no MCP export tool.

```typescript
// Through the zylforge MCP server (stdio)
const propose = await client.callTool("zylforge_model_create_box", {
  dx_mm: params.width, dy_mm: params.depth, dz_mm: params.height,
});
// => { approval_required: { plan_id, operation, summary, approval_token, ... } }
// Review the OperationPlan in the app; approve and execute there.

// Subtract holes (each returns its own approval envelope)
for (const hole of params.holes) {
  await client.callTool("zylforge_model_create_cylinder", {
    r_mm: hole.radius, h_mm: params.depth,
  });
}

// Read back facts directly (Read tools need no approval)
const doc = await client.callTool("zylforge_model_get_document", {});
const measured = await client.callTool("zylforge_measure_loaded_solid", {});

// Exports happen in the app's Export Center; verify the released artifacts
// with the CLI: zylforge-verify --key release.pub --certificate part.zfc --step part.step
```

See [MCP Interfaces](/help/api/mcp-interfaces) for the full 31-tool catalog.

## Scheduled Tasks

ZylForge supports scheduled tasks through the operating system's scheduler.

### Cron Job (Linux/macOS)

```bash
# Nightly: verify every released STEP file against its certificate
0 0 * * * cd /srv/zylforge && for s in releases/*.step; do \
  ./zylforge-verify --key /etc/zylforge/release.pub \
    --certificate "${s%.*}.zfc" --step "$s" || logger "ZylForge: DO NOT MACHINE $s"; \
done
```

### Task Scheduler (Windows)

Create a scheduled task that runs the same loop via PowerShell:

```powershell
Get-ChildItem C:\ZylForge\releases\*.step | ForEach-Object {
  $cert = $_.FullName -replace '\.step$', '.zfc'
  & C:\ZylForge\zylforge-verify --key C:\ZylForge\release.pub --certificate $cert --step $_.FullName
  if ($LASTEXITCODE -ne 0) { Write-EventLog -LogName Application -Source ZylForge -EventId 1 `
    -Message "DO NOT MACHINE: $($_.Name) (exit $LASTEXITCODE)" }
}
```

## External Integration

ZylForge can integrate with external tools through MCP (stdio) and the local daemon
HTTP API (`127.0.0.1:8787`, 16 `/v1/*` routes). Note: geometry-modifying MCP calls
return a plan that requires approval inside the app; exports are produced in the
Export Center, not over MCP.

### Reading Released Artifacts

```typescript
// Exports are files produced by the app's Export Center — consumers read them
import { readFile } from "node:fs/promises";
const step = await readFile("exports/part.step", "utf8");
await sendToCNCController(step);
```

### 3D Printer Integration

```typescript
// The Export Center writes STL/3MF alongside STEP; pick it up from disk
const stl = await readFile("exports/part.stl");
await sendTo3DPrinter(stl);
```

### Release / PLM Integration

```typescript
// The release certificate is issued in-app; verify + upload with real artifacts
import { execFileSync } from "node:child_process";
execFileSync("zylforge-verify", [
  "--key", "release.pub",
  "--certificate", "releases/part.zfc",
  "--step", "exports/part.step",
]); // exit 0 → authentic
const step = await readFile("exports/part.step", "utf8");
const cert = await readFile("releases/part.zfc", "utf8");
await uploadToPLM(step, cert);
```

There is no PLM connector in the product today — `uploadToPLM` is your side of the
integration.

## Best Practices

1. **Start small**: Automate one task at a time.
2. **Test thoroughly**: Run automated workflows on test data before production.
3. **Use version control**: Store automation scripts in version control.
4. **Monitor results**: Set up alerts for automation failures.
5. **Document workflows**: Document what each automation does and why.

## Related Articles

- [Plugins Tutorial](/help/tutorials/plugins)
- [MCP Documentation](/help/documentation/mcp)
- [API Overview](/help/api/zylforge-api)
- [CI/CD Pipeline](/help/documentation/developer)
- [AI Workflows](/help/tutorials/ai-workflows)
