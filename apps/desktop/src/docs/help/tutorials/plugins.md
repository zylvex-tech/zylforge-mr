# Plugins Tutorial

This tutorial covers using and configuring plugins in ZylForge through the Model
Context Protocol (MCP). Plugins extend ZylForge with custom tools, data sources, and
integrations that go beyond the built-in capabilities.

## Overview

ZylForge uses the Model Context Protocol (MCP) as its plugin architecture. MCP is an
open protocol that allows AI assistants to interact with external tools and data
sources through a standardised interface. In ZylForge, plugins can:

- Add new engineering tools (for example, a custom FEA solver).
- Connect to external data sources (for example, a material database).
- Integrate with version control systems (for example, Git, SVN).
- Provide custom validation rules.
- Export to additional formats (for example, IGES, STL, 3MF).
- Connect to manufacturing equipment (for example, CNC controllers, 3D printers).

Plugins run as separate processes that communicate with ZylForge over stdio or HTTP.
This design means:

- Plugins cannot crash the main application.
- Plugins can be written in any language that supports MCP.
- Plugins can be developed and tested independently.
- Plugins can be shared and distributed through the ZylForge plugin registry.

## Prerequisites

Before working with plugins, ensure you have:

- ZylForge Desktop installed and running.
- Basic understanding of the MCP protocol (see [MCP Documentation](/help/documentation/mcp)).
- A plugin you want to install, or the ability to write one.

## Installing Plugins

To install a plugin:

1. Go to **Settings → Plugins**.
2. Click **Install Plugin**.
3. Choose one of:
   - **From Registry**: Browse the ZylForge plugin registry and click Install.
   - **From File**: Select a local plugin package (`.zfplugin` file).
   - **From URL**: Enter the URL of a remote plugin package.
4. ZylForge downloads and installs the plugin.
5. The plugin appears in the plugin list with its status (Active, Inactive, Error).

After installation, the plugin's tools become available in the AI assistant and in
the Modelling Panel (if the plugin provides engineering tools).

## Plugin Configuration

Each plugin has its own configuration. To configure a plugin:

1. Go to **Settings → Plugins**.
2. Click the plugin name.
3. The configuration panel shows the plugin's settings.
4. Edit the settings as needed.
5. Click **Save**.

Common configuration options include:

| Option        | Description                                    | Example              |
|---------------|------------------------------------------------|----------------------|
| `enabled`     | Whether the plugin is active                   | `true`               |
| `auto_start`  | Start the plugin when ZylForge launches        | `true`               |
| `log_level`   | Logging verbosity                              | `info`               |
| `timeout_ms`  | Maximum time for a tool call to complete       | `30000`              |
| `api_key`     | API key for external services                  | `sk-...`             |
| `base_url`    | Base URL for remote services                   | `https://api.example.com` |

Plugin configuration is stored in the project's `zylforge.toml` file under the
`[plugins]` section.

## Using Plugin Tools

Once a plugin is active, its tools are available in two places:

### In the AI Assistant

The AI assistant automatically discovers plugin tools and can invoke them during
conversations. For example, if you have a material database plugin, you can ask:

```text
What's the yield strength of AISI 304 stainless steel?
```

The AI assistant will invoke the material database plugin's `lookup_material` tool
and return the result.

Plugin tools follow the same approval workflow as built-in tools. The AI proposes a
tool call, you review it, and approve or reject it.

### In the Modelling Panel

If a plugin provides engineering tools (new geometry operations), they appear in the
Modelling Panel's operation dropdown alongside the built-in operations (extrude,
boolean, fillet, etc.).

For example, a "Sheet Metal" plugin might add:

- **Bend**: Bend a flat pattern along a line.
- **Unfold**: Unfold a 3D sheet metal part into a flat pattern.
- **Tab**: Add a tab for joining sheet metal parts.

These operations follow the same plan → approve → execute workflow as built-in
operations.

## Plugin Lifecycle

A plugin goes through these states:

```text
Installed → Configured → Starting → Running → Stopping → Stopped
                ↓                       ↓
            Uninstalled              Error → Restarting
```

- **Installed**: The plugin files are on disk but the plugin is not running.
- **Configured**: The plugin has been configured with any required settings.
- **Starting**: The plugin process is launching.
- **Running**: The plugin is active and accepting tool calls.
- **Stopping**: The plugin is shutting down gracefully.
- **Stopped**: The plugin process has exited.
- **Error**: The plugin encountered an error. ZylForge will attempt to restart it.

You can manually start, stop, or restart a plugin from **Settings → Plugins**.

## Writing a Custom Plugin

To write a custom plugin, you need to implement the MCP server protocol. Here is a
minimal example in TypeScript:

```typescript
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "my-zylforge-plugin",
  version: "1.0.0",
});

// Register a tool
server.tool(
  "lookup_material",
  "Look up material properties by name",
  {
    material_name: { type: "string", description: "Name of the material" },
  },
  async ({ material_name }) => {
    const properties = await lookUpMaterial(material_name);
    return {
      content: [{ type: "text", text: JSON.stringify(properties) }],
    };
  }
);

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
```

To register this plugin with ZylForge:

1. Save the code as `my-plugin.ts`.
2. Build it: `npx tsc my-plugin.ts`.
3. Go to **Settings → Plugins → Install Plugin → From File**.
4. Select the built JavaScript file.
5. Configure the plugin as needed.

## Plugin Security

ZylForge enforces several security measures for plugins:

- **Sandboxed execution**: Plugins run in separate processes with limited filesystem
  access.
- **Tool call approval**: All plugin tool calls go through the same approval workflow
  as built-in tools.
- **Network restrictions**: Plugins can only access networks that you explicitly allow
  in their configuration.
- **Signature verification**: Plugins from the registry are signed. ZylForge verifies
  the signature before installation.
- **Audit logging**: All plugin tool calls are logged in the audit trail.

Never install a plugin from an untrusted source without reviewing its code first.

## Plugin Registry

The ZylForge plugin registry is a curated collection of community-contributed plugins.
To browse the registry:

1. Go to **Settings → Plugins → Install Plugin → From Registry**.
2. Browse by category (Engineering, Data, Manufacturing, Validation, Export).
3. Click a plugin to see its description, version, author, and reviews.
4. Click **Install** to install it.

The registry verifies that each plugin:

- Passes automated security scans.
- Has a valid license.
- Includes documentation.
- Has been tested against the current ZylForge version.

## Troubleshooting Plugins

**Plugin fails to start**: Check the plugin's log output in **Settings → Plugins →
[Plugin Name] → Logs**. Common issues include missing dependencies, invalid
configuration, and port conflicts.

**Plugin tool calls fail**: Ensure the plugin is running (status should be "Active").
Check the plugin's timeout setting — complex operations may need a longer timeout.

**Plugin not visible in AI assistant**: Restart the AI assistant after installing a
plugin. The assistant discovers tools at startup.

**Plugin conflicts with another plugin**: Two plugins may register tools with the
same name. Rename one of the tools in the plugin's configuration.

## Related Articles

- [MCP Documentation](/help/documentation/mcp)
- [Plugin Development](/help/documentation/plugin)
- [API Overview](/help/api/zylforge-api)
- [AI Assistant](/help/ai-guide/assistant)
- [Automation Tutorial](/help/tutorials/automation)

## Media Placeholders

- `plugins-settings.png` — Plugin settings panel with installed plugins list
- `plugins-install-dialog.png` — Plugin installation dialog
- `plugins-configuration.png` — Plugin configuration panel
- `plugins-lifecycle.png` — Plugin lifecycle state diagram
- `plugins-registry.png` — Plugin registry browser
- `plugins-security.png` — Plugin security settings
