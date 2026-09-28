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

Renderer code calls registered IPC commands through the app's wrapper:

```javascript
import { invokeCommand } from "../domain/ai/runtime";

// `interop_export` is registered with this real argument shape, but no UI
// caller invokes it yet (backend-only; see ZylForge API's dead-IPC note).
const result = await invokeCommand("interop_export", {
  format: "stl",
  name: "bracket",
});
```

The full command catalog is in [ZylForge API](/help/api/zylforge-api). External
tools integrate over [MCP](/help/api/mcp-interfaces) or the local daemon's HTTP
API — there is no published SDK.

## Command-Line Interface

The only CLI binary is `zylforge-verify` (offline release verification):

```bash
# Verify a released part ("may I machine this?")
zylforge-verify --key release.pub --certificate cert.json --step part.stp
```

Exit codes: `0` authentic · `10` untrusted key · `11` signature invalid ·
`12` wrong STEP file · `13` unsupported version · `14` malformed input ·
`2` usage error. Non-zero means **do not machine**.

## External Tool Connections

### CNC Integration

Export STEP files for CNC software.

### 3D Printing

Export STL files for slicers.

### PLM Integration

Not implemented — no PLM API exists yet. For now, exchange STEP files manually.

## Related Articles

- [Plugins Tutorial](/help/tutorials/plugins)
- [API Overview](/help/api/zylforge-api)
- [Automation](/help/user-guide/automation)
