# MCP Documentation

This document covers the Model Context Protocol (MCP) in ZylForge: architecture,
interfaces, and tool definitions. Source of truth: `mcp/zylforge-mcp/README.md`.

## What is MCP?

MCP is an open protocol that allows AI assistants to interact with external tools
and data sources through a standardised interface.

## Architecture

```text
┌─────────────┐    MCP (stdio)    ┌──────────────────┐   bridge   ┌─────────────────┐
│  MCP client │ ←───────────────→ │ zylforge-mcp      │ ─────────→ │ ZylForge kernel │
│  (Claude,   │  stdin / stdout    │ node dist/index.js│  mock /    │ (app / daemon)  │
│   ZCode, …) │                    └──────────────────┘  http      └─────────────────┘
└─────────────┘
```

ZylForge runs a **server**, not a client: an MCP-capable client spawns
`mcp/zylforge-mcp` as a subprocess.

### Communication

- **stdio**: the server runs as a subprocess of the MCP client and communicates
  via stdin/stdout. This is the only MCP transport it implements.
- **Bridge (outbound HTTP)**: with `ZYLFORGE_BRIDGE=http-daemon`, the bridge calls
  the local daemon (`ZYLFORGE_DAEMON_URL`, default `http://127.0.0.1:8787`).

## Tool Definitions

Each tool has:

- **Name**: Unique identifier (`zylforge_*`).
- **Description**: What the tool does.
- **Parameters**: JSON Schema defining the input (Zod-validated server-side).
- **Handler**: Async function that executes the tool.

## ZylForge's MCP Server

Build and run the Node package directly:

```bash
cd mcp/zylforge-mcp
npm install
npm run build
node dist/index.js        # stdio transport, auto bridge (daemon if running)
```

Client registration (see [MCP Interfaces](/help/api/mcp-interfaces) for the full
catalog):

```json
{
  "mcpServers": {
    "zylforge": {
      "command": "node",
      "args": ["C:/Projects/zylforge-mr/mcp/zylforge-mcp/dist/index.js"],
      "env": { "ZYLFORGE_BRIDGE": "mock" }
    }
  }
}
```

### Exposed Tools

**57 tools**, all prefixed `zylforge_`:

- **Propose** (mutating; return `approval_required`, human approves in-app):
  `zylforge_model_create_box`, `zylforge_model_create_cylinder`,
  `zylforge_model_create_sphere`, `zylforge_model_create_cone`,
  `zylforge_model_create_torus`, `zylforge_model_create_wedge`,
  `zylforge_model_translate`, `zylforge_model_rotate_active`,
  `zylforge_model_scale_active`, `zylforge_model_offset_active`,
  `zylforge_model_sew_active`, `zylforge_model_clean_active`,
  `zylforge_model_draft_angle`, `zylforge_model_extrude_profile`,
  `zylforge_model_cut_extrude`, `zylforge_model_boolean`,
  `zylforge_model_fillet`, `zylforge_model_chamfer`, `zylforge_model_loft`,
  `zylforge_model_sweep`, `zylforge_model_sweep_spline`,
  `zylforge_model_offset_face`, `zylforge_model_bspline_solid`,
  `zylforge_model_revolve`, `zylforge_model_revolve_cut`,
  `zylforge_model_sweep_cut`, `zylforge_model_loft_cut`,
  `zylforge_model_rib_active`, `zylforge_model_web_active`,
  `zylforge_model_helical_thread`, `zylforge_model_hole`, `zylforge_model_shell`,
  `zylforge_model_rect_pattern`, `zylforge_model_circ_pattern`,
  `zylforge_model_mirror`, `zylforge_model_path_pattern`,
  `zylforge_model_split_body`, `zylforge_model_work_plane`,
  `zylforge_model_work_axis`, `zylforge_release_issue_certificate`.
- **Read** (safe; return results directly): `zylforge_model_list_operations`,
  `zylforge_model_get_document`, `zylforge_assembly_diagnostics`,
  `zylforge_fea_supported_check`,
  `zylforge_fea_mesh_generate`, `zylforge_fea_run_analysis`,
  `zylforge_cam_feeds_speeds_lookup`, `zylforge_cam_generate_toolpath`,
  `zylforge_materials_list`, `zylforge_materials_get`,
  `zylforge_measure_loaded_solid`, `zylforge_measure_point_distance`,
  `zylforge_measure_edge_angle`, `zylforge_release_verify_certificate`.

The desktop app's internal AI-assistant tool names (`create_primitive_box`,
`boolean_active`, …) are a different surface — they are renderer-side tool calls,
not MCP tools, and are documented with the AI assistant, not here.

## Plugin Registration

Plugins register with ZylForge through:

1. File-based: Plugin manifest in the project.
2. Registry-based: Plugin from the ZylForge registry.

## Security

- Mutating tool calls never execute directly — they propose, and a human approves
  in the desktop app (`approval_required` envelopes).
- The server is a plain child process of the MCP client; it holds no ZylForge
  credentials (the labelled mock fallback needs no network at all).
- Release signing is impossible from MCP: the server never holds the private key.

## Related Articles

- [Plugin Development](/help/documentation/plugin)
- [API Reference](/help/api/zylforge-api)
- [Automation](/help/user-guide/automation)
