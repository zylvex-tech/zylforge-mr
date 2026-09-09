# Integrations

This guide covers integrations in ZylForge: MCP plugins, API access, and external
tool connections.

## Overview

ZylForge integrates with external tools through MCP plugins, API interfaces, and
command-line tools.

## MCP Plugins

MCP (Model Context Protocol) plugins extend ZylForge with custom tools.

### Installing Plugins

1. Go to **Settings → Plugins**.
2. Click **Install Plugin**.
3. Choose from registry, file, or URL.

### Using Plugin Tools

Plugin tools appear in the AI assistant and Modelling Panel.

### Plugin Configuration

Configure plugins in **Settings → Plugins → [Plugin Name]**.

## API Access

ZylForge exposes IPC commands for programmatic access:

```javascript
const result = await invoke("model_create_feature", {
  kind: "PrimitiveBox",
  parameters: { width_mm: 100, height_mm: 50, depth_mm: 25 },
});
```

## Command-Line Interface

```bash
# Validate
zylforge-verify --document part.zfdoc --constraints constraints.toml

# Export
zylforge export --document part.zfdoc --format step --output part.stp
```

## External Tool Connections

### CNC Integration

Export STEP files for CNC software.

### 3D Printing

Export STL files for slicers.

### PLM Integration

Upload to PLM systems via API.

## Related Articles

- [Plugins Tutorial](/help/tutorials/plugins)
- [API Overview](/help/api/zylforge-api)
- [Automation](/help/user-guide/automation)

## Media Placeholders

- `integrations-plugins.png` — Plugin list
- `integrations-api.png` — API reference
- `integrations-external.png` — External tool connections
