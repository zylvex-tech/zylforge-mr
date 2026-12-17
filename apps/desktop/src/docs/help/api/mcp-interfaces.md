# MCP Interfaces

This document covers the real MCP (Model Context Protocol) surface: architecture,
tool definitions, and how to connect. Source of truth: `mcp/zylforge-mcp/README.md`.

## Architecture

ZylForge's MCP server is a Node package (`@zylforge/mcp`, built to `dist/`) that an
MCP client spawns as a subprocess. It speaks MCP over **stdio** and reaches the
kernel through a `KernelBridge` abstraction:

```text
┌─────────────┐     MCP (stdio)     ┌──────────────────┐    bridge     ┌─────────────────┐
│  MCP client │ ←─────────────────→ │ zylforge-mcp      │ ────────────→ │ ZylForge kernel │
│  (Claude,   │  stdin / stdout      │ node dist/index.js│  mock (def.)  │ (app / daemon)  │
│   ZCode, …) │                      └──────────────────┘  or http-daemon└─────────────────┘
└─────────────┘
```

- **Mock bridge (default):** representative, correctly-shaped data with **real
  provenance hashes** — the server builds and smoke-tests with no app or daemon.
- **HTTP daemon bridge:** `ZYLFORGE_BRIDGE=http-daemon` targets the local daemon at
  `ZYLFORGE_DAEMON_URL` (default `http://127.0.0.1:8787`).

**Governance — propose → approve → prove:** mutating MCP tools build a
`PlannedOperation` and return an `approval_required` envelope with a
`provenance_hash`. Nothing executes and nothing is signed from MCP — a human
approves in the desktop app, and only token-approved operations run in the isolated
OCCT worker. Read-only tools return results directly.

## Communication

### stdio

The client spawns the server as a subprocess; communication is over stdin/stdout.
This is the only transport the ZylForge MCP server implements.

```bash
node dist/index.js            # stdio, auto bridge (daemon if running)
zylforge-mcp --help           # CLI entry (after npm install)
zylforge-mcp --selftest       # offline smoke test
```

### Daemon HTTP (bridge)

Not an MCP transport — it is how the bridge reaches the local daemon:

```bash
ZYLFORGE_BRIDGE=http-daemon ZYLFORGE_DAEMON_URL=http://127.0.0.1:8787 node dist/index.js
```

## Tool Definitions

Tools follow the standard MCP shape:

```typescript
{
  name: "zylforge_model_create_box",
  description: "What the tool does",
  inputSchema: {
    type: "object",
    properties: {
      param1: { type: "string", description: "..." },
      param2: { type: "number", description: "..." },
    },
    required: ["param1"],
  },
}
```

Inputs are Zod-validated server-side; mutating tools carry MCP annotations and
always return `approval_required` envelopes.

## ZylForge's Exposed Tools

**57 tools.** **Read** = safe, returns results directly. **Propose** = mutating,
returns `approval_required` (human approves in-app).

| Tool | Mode |
|------|------|
| `zylforge_model_create_box` | Propose |
| `zylforge_model_create_cylinder` | Propose |
| `zylforge_model_create_sphere` | Propose |
| `zylforge_model_create_cone` | Propose |
| `zylforge_model_create_torus` | Propose |
| `zylforge_model_create_wedge` | Propose |
| `zylforge_model_translate` | Propose |
| `zylforge_model_rotate_active` | Propose |
| `zylforge_model_scale_active` | Propose |
| `zylforge_model_offset_active` | Propose |
| `zylforge_model_sew_active` | Propose |
| `zylforge_model_clean_active` | Propose |
| `zylforge_model_draft_angle` | Propose |
| `zylforge_model_extrude_profile` | Propose |
| `zylforge_model_cut_extrude` | Propose |
| `zylforge_model_boolean` | Propose |
| `zylforge_model_fillet` | Propose |
| `zylforge_model_chamfer` | Propose |
| `zylforge_model_loft` | Propose |
| `zylforge_model_sweep` | Propose |
| `zylforge_model_sweep_spline` | Propose |
| `zylforge_model_offset_face` | Propose |
| `zylforge_model_bspline_solid` | Propose |
| `zylforge_model_revolve` | Propose |
| `zylforge_model_revolve_cut` | Propose |
| `zylforge_model_sweep_cut` | Propose |
| `zylforge_model_loft_cut` | Propose |
| `zylforge_model_rib_active` | Propose |
| `zylforge_model_web_active` | Propose |
| `zylforge_model_helical_thread` | Propose |
| `zylforge_model_hole` | Propose |
| `zylforge_model_shell` | Propose |
| `zylforge_model_rect_pattern` | Propose |
| `zylforge_model_circ_pattern` | Propose |
| `zylforge_model_mirror` | Propose |
| `zylforge_model_path_pattern` | Propose |
| `zylforge_model_split_body` | Propose |
| `zylforge_model_work_plane` | Propose |
| `zylforge_model_work_axis` | Propose |
| `zylforge_model_list_operations` | Read |
| `zylforge_model_get_document` | Read |
| `zylforge_assembly_diagnostics` | Read |
| `zylforge_fea_supported_check` | Read |
| `zylforge_fea_mesh_generate` | Read |
| `zylforge_fea_run_analysis` | Read |
| `zylforge_cam_feeds_speeds_lookup` | Read |
| `zylforge_cam_generate_toolpath` | Read |
| `zylforge_materials_list` | Read |
| `zylforge_materials_get` | Read |
| `zylforge_measure_loaded_solid` | Read |
| `zylforge_measure_point_distance` | Read |
| `zylforge_measure_edge_angle` | Read |
| `zylforge_release_verify_certificate` | Read |
| `zylforge_release_issue_certificate` | Propose |

The MCP server has **no export tool** — STEP/IGES/mesh export happens in the
desktop app, which is also where approvals happen.

## Connecting to ZylForge's MCP Server

Build once, then register the server with any MCP client:

```bash
cd mcp/zylforge-mcp
npm install
npm run build        # tsc → dist/
npm run selftest     # offline smoke test (no app/daemon needed)
```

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

Then, over the MCP session, list and call tools (protocol shape):

```typescript
const tools = await client.listTools();
const result = await client.callTool({
  name: "zylforge_model_list_operations",
  arguments: {},
});
```

Inspect interactively with:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Related Articles

- [Plugin APIs](/help/api/plugin-apis)
- [MCP Documentation](/help/documentation/mcp)
- [ZylForge API](/help/api/zylforge-api)
