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

ZylForge exposes an MCP server that external tools can connect to. The server
listens on a configurable port (default: 3000).

To connect to ZylForge's MCP server:

```typescript
import { McpClient } from "@modelcontextprotocol/sdk/client/mcp.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "zylforge",
  args: ["--mcp-server"],
});

const client = new McpClient();
await client.connect(transport);

// List available tools
const tools = await client.listTools();
console.log(tools);

// Invoke a tool
const result = await client.callTool({
  name: "create_primitive_box",
  arguments: { width: 100, height: 50, depth: 25 },
});
console.log(result);
```

### Available MCP Tools

ZylForge exposes the following tools through MCP:

| Tool                        | Description                               |
|-----------------------------|-------------------------------------------|
| `create_primitive_box`      | Create a box                              |
| `create_primitive_cylinder` | Create a cylinder                         |
| `translate_geometry`        | Move a body                               |
| `extrude_profile`           | Extrude a profile                         |
| `boolean_active`            | Boolean operation                         |
| `fillet_active`             | Fillet edges                              |
| `chamfer_active`            | Chamfer edges                             |
| `loft_active`               | Loft between sections                     |
| `sweep_active`              | Sweep along a path                        |
| `revolve_active`            | Revolve around an axis                    |
| `export_step`               | Export as STEP                            |
| `validate_geometry`         | Run validation                            |
| `get_topology_digest`       | Get topology digest                       |
| `get_engineering_facts`     | Get volume, watertightness, etc.          |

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

ZylForge can be driven by external scripts through its IPC interface.

### Tauri IPC

ZylForge's desktop app uses Tauri 2.0, which provides an IPC interface. External
scripts can invoke Tauri commands through the Tauri API.

```javascript
// Using the Tauri API from a web page
const { invoke } = window.__TAURI__.core;

// Create a box
const result = await invoke("model_create_feature", {
  kind: "PrimitiveBox",
  parameters: { width_mm: 100, height_mm: 50, depth_mm: 25 },
});

// Validate
const report = await invoke("model_validate", {
  constraints: { watertight: true, volume_min: 1000 },
});

// Export
await invoke("export_step", {
  path: "/path/to/output.stp",
});
```

### Command-Line Interface

ZylForge provides a command-line interface for scripting:

```bash
# Create a box
zylforge model create-box --width 100 --height 50 --depth 25

# Validate
zylforge model validate --constraints watertight,volume_min=1000

# Export
zylforge model export --format step --output part.stp
```

### Python Scripting

You can use Python to drive ZylForge through the MCP interface:

```python
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    server_params = StdioServerParameters(
        command="zylforge",
        args=["--mcp-server"],
    )
    
    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            
            # Create a box
            result = await session.call_tool(
                "create_primitive_box",
                arguments={"width": 100, "height": 50, "depth": 25},
            )
            print(result)

asyncio.run(main())
```

## CI/CD Pipeline

ZylForge integrates into CI/CD pipelines for automated validation and export.

### GitHub Actions

```yaml
name: Validate Geometry
on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install ZylForge
        run: |
          curl -fsSL https://zylforge.dev/install.sh | sh
      - name: Validate
        run: |
          zylforge-verify --document part.zfdoc --constraints constraints.toml --output report.json
      - name: Upload Report
        uses: actions/upload-artifact@v4
        with:
          name: validation-report
          path: report.json
```

### GitLab CI

```yaml
validate:
  image: zylforge:latest
  script:
    - zylforge-verify --document part.zfdoc --constraints constraints.toml --output report.json
  artifacts:
    paths:
      - report.json
```

### Exit Codes

The `zylforge-verify` tool uses exit codes for CI integration:

- `0`: All constraints passed.
- `1`: One or more constraints failed.
- `2`: Verification error (invalid document, missing constraints).

## Automated Validation

Automated validation runs validation on every commit or pull request.

### Pre-Commit Hook

```bash
#!/bin/bash
# .git/hooks/pre-commit
for zfdoc in $(find . -name "*.zfdoc"); do
  zylforge-verify --document "$zfdoc" --constraints constraints.toml
  if [ $? -ne 0 ]; then
    echo "Validation failed for $zfdoc"
    exit 1
  fi
done
```

### Pull Request Validation

Configure your CI system to run validation on pull requests and post the results
as a comment.

## Automated Export

Automated export generates STEP files as part of the build process.

### Build Script

```bash
#!/bin/bash
# build.sh
for zfdoc in $(find . -name "*.zfdoc"); do
  name=$(basename "$zfdoc" .zfdoc)
  zylforge export --document "$zfdoc" --format step --output "exports/${name}.stp"
done
```

### Release Script

```bash
#!/bin/bash
# release.sh
zylforge release --document part.zfdoc \
  --part-number "BRACKET-001" \
  --revision "A" \
  --author "Jane Doe" \
  --approver "John Smith" \
  --output "releases/"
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

### Example: Automated Part Generation

```typescript
async function generatePart(params) {
  // Create base shape
  await callTool("create_primitive_box", {
    width: params.width,
    height: params.height,
    depth: params.depth,
  });
  
  // Add features
  for (const hole of params.holes) {
    await callTool("create_primitive_cylinder", {
      radius: hole.radius,
      height: params.depth,
    });
    await callTool("boolean_active", { kind: "subtract" });
  }
  
  // Validate
  const report = await callTool("validate_geometry", {});
  
  // Export
  await callTool("export_step", { path: params.output });
  
  return report;
}
```

## Scheduled Tasks

ZylForge supports scheduled tasks through the operating system's scheduler.

### Cron Job (Linux/macOS)

```bash
# Validate all projects every night at midnight
0 0 * * * /usr/local/bin/zylforge-verify --all-projects --report /var/log/zylforge/validation.log
```

### Task Scheduler (Windows)

Create a scheduled task that runs:

```powershell
zylforge-verify --all-projects --report C:\Logs\zylforge\validation.log
```

## External Integration

ZylForge can integrate with external tools through MCP and IPC.

### CNC Integration

```typescript
// Send geometry to CNC controller
const step = await callTool("export_step", {});
await sendToCNCController(step);
```

### 3D Printer Integration

```typescript
// Export STL and send to printer
const stl = await callTool("export_stl", { quality: "fine" });
await sendTo3DPrinter(stl);
```

### PLM Integration

```typescript
// Upload to PLM system
const step = await callTool("export_step", {});
const cert = await callTool("get_release_certificate", {});
await uploadToPLM(step, cert);
```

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

## Media Placeholders

- `automation-mcp-connection.png` — MCP connection diagram
- `automation-batch-operations.png` — Batch operation dialog
- `automation-ci-pipeline.png` — CI/CD pipeline flowchart
- `automation-script-example.png` — Script example in editor
- `automation-plugin-dev.png` — Plugin development interface
- `automation-scheduled-tasks.png` — Scheduled task configuration
