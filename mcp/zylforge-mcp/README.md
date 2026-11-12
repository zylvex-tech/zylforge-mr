# ZylForge Universal MCP (`@zylforge/mcp`)

A [Model Context Protocol](https://modelcontextprotocol.io) server that exposes the
**ZylForge engineering kernel** (Rust + OCCT 8.0.0) as MCP tools, so any MCP-capable
client — Claude, ZCode, and others — can drive ZylForge modelling, FEA, CAM,
measurement, materials, and release operations.

> **Governance in one sentence:** AI clients may **propose and plan**; a **human
> approves in the ZylForge app**. This server never executes geometry and never signs
> a certificate.

---

## What it is

ZylForge is a Rust + Tauri + React engineering OS. Its kernel operations are today
reachable through Tauri IPC inside the desktop app. This MCP server puts a clean,
governed, MCP-native surface in front of that kernel via a `KernelBridge` abstraction
(see [`docs/mcp/UNIVERSAL_MCP.md`](../../docs/mcp/UNIVERSAL_MCP.md)):

- **Auto bridge (default):** probes the ZylForge local daemon at
  `127.0.0.1:8787`; when it is running, live geometry/measurement/FEA/CAM values
  come from the real kernel. The desktop app starts that daemon automatically as
  a bundled sidecar.
- **Mock bridge (fallback):** returns representative, correctly-shaped data and
  computes **real provenance hashes**, clearly labelled so mock values can never
  be mistaken for kernel output. Used only when the daemon is unreachable.

## Governance model — propose → approve → prove

The kernel's invariant is preserved end-to-end:

1. **PROPOSE (AI/MCP):** a mutating tool builds a `PlannedOperation` (byte-identical to
   the kernel's serde shape) and returns an `approval_required` envelope containing the
   operation JSON and a `provenance_hash`. **Nothing executes.**
2. **APPROVE (human, in-app):** the operator reviews the proposal in the ZylForge
   desktop app. The kernel re-validates the parameters and the native
   `ApprovalAuthority` mints an HMAC/Ed25519-backed approval token.
3. **PROVE (kernel):** only the approved, token-bearing operation executes in the
   isolated OCCT worker; results are measured, and manufacturing releases are Ed25519
   signed and independently verifiable offline.

Read-only tools (measurements, material lookup, feeds/speeds, FEA over a supplied mesh,
certificate verification) return results directly.

The `provenance_hash` is a **byte-exact** re-implementation of the kernel's
`PlannedOperation::canonical_bytes` (`zylforge.geometry.v1`), so the hash the AI
proposes equals the `geometry_params_hash` the kernel computes at approval time — a
human can confirm the thing approved is exactly the thing proposed.

## Tool catalog

53 tools: 40 propose-only tools (39 modelling — every kernel-executable planned
operation — plus approval-gated release issuance) and 13 read/executable tools.
**Read** = safe, returns results directly.
**Propose** = mutating, returns an `approval_required` envelope (human
approves in-app).

| Tool | Mode | Kernel operation / IPC |
|------|------|------------------------|
| `zylforge_model_create_box` | Propose | `create_box` |
| `zylforge_model_create_cylinder` | Propose | `create_cylinder` |
| `zylforge_model_create_sphere` | Propose | `create_sphere` |
| `zylforge_model_create_cone` | Propose | `create_cone` |
| `zylforge_model_create_torus` | Propose | `create_torus` |
| `zylforge_model_create_wedge` | Propose | `create_wedge` |
| `zylforge_model_translate` | Propose | `translate_active` |
| `zylforge_model_rotate_active` | Propose | `rotate_active` |
| `zylforge_model_scale_active` | Propose | `scale_active` |
| `zylforge_model_offset_active` | Propose | `offset_active` |
| `zylforge_model_sew_active` | Propose | `sew_active` |
| `zylforge_model_clean_active` | Propose | `clean_active` |
| `zylforge_model_draft_angle` | Propose | `draft_angle` |
| `zylforge_model_extrude_profile` | Propose | `extrude_profile` |
| `zylforge_model_cut_extrude` | Propose | `cut_extrude` (profile + vector bound to the token) |
| `zylforge_model_boolean` | Propose | `boolean_active` (union/subtract/intersect) |
| `zylforge_model_fillet` | Propose | `fillet_active` |
| `zylforge_model_chamfer` | Propose | `chamfer_active` |
| `zylforge_model_loft` | Propose | `loft_active` |
| `zylforge_model_sweep` | Propose | `sweep_active` |
| `zylforge_model_sweep_spline` | Propose | `sweep_spline` (exact B-spline spine) |
| `zylforge_model_offset_face` | Propose | `offset_face` (planar push/pull) |
| `zylforge_model_bspline_solid` | Propose | `bspline_solid` (u×v point grid) |
| `zylforge_model_revolve` | Propose | `revolve_active` |
| `zylforge_model_revolve_cut` | Propose | `revolve_cut` |
| `zylforge_model_sweep_cut` | Propose | `sweep_cut` |
| `zylforge_model_loft_cut` | Propose | `loft_cut` |
| `zylforge_model_rib_active` | Propose | `rib_active` |
| `zylforge_model_web_active` | Propose | `web_active` |
| `zylforge_model_helical_thread` | Propose | `helical_thread` (ridge representation) |
| `zylforge_model_hole` | Propose | `hole_active` (through-all capable) |
| `zylforge_model_shell` | Propose | `shell_active` |
| `zylforge_model_rect_pattern` | Propose | `rect_pattern_active` |
| `zylforge_model_circ_pattern` | Propose | `circ_pattern_active` |
| `zylforge_model_mirror` | Propose | `mirror_active` |
| `zylforge_model_work_plane` | Propose | `create_work_plane` |
| `zylforge_model_work_axis` | Propose | `create_work_axis` |
| `zylforge_release_issue_certificate` | Propose | `release_issue_certificate` (Ed25519) |
| `zylforge_model_list_operations` | Read | `/v1/model/operations` (39 op tags) |
| `zylforge_model_get_document` | Read | `get_geometry_document` |
| `zylforge_fea_supported_check` | Read | `fea_supported_check` |
| `zylforge_fea_mesh_generate` | Read | `fea_mesh_generate` |
| `zylforge_fea_run_analysis` | Read | `fea_run_analysis` (von Mises, safety factor) |
| `zylforge_cam_feeds_speeds_lookup` | Read | `cam_feeds_speeds_lookup` |
| `zylforge_cam_generate_toolpath` | Read | `cam_generate_toolpath` (G-code) |
| `zylforge_materials_list` | Read | FEA `standard_material` library |
| `zylforge_materials_get` | Read | FEA `standard_material` by id |
| `zylforge_measure_loaded_solid` | Read | `measure_loaded_solid` |
| `zylforge_measure_point_distance` | Read | `measure_point_distance` |
| `zylforge_measure_edge_angle` | Read | `measure_edge_angle` |
| `zylforge_release_verify_certificate` | Read | `release_verify_certificate` (Ed25519) |

Proposal provenance hashes are **cross-language pinned**: the
kernel test `plan::tests::mcp_canonical_hash_vectors_match` recomputes the
Rust `geometry_params_hash` for the same operations and asserts it equals the
TypeScript encoder's output — the two encoders can no longer drift apart
silently. Operation-registry parity (kernel enum ↔ daemon gate ↔ MCP tags ↔
worker advertisement) is enforced by `scripts/capability_drift_check.py` in CI.

Materials in the library: `a36`, `6061-t6`, `7075-t6`, `304-stainless`, `ti-6al-4v`
(each with E in Pa, ν, ρ in kg/m³, and yield in Pa).

## Install & build

```bash
cd mcp/zylforge-mcp
npm install
npm run build        # tsc → dist/
npm run typecheck    # tsc --noEmit (0 errors)
npm run selftest     # offline smoke test (no app/daemon needed)
```

## Run

```bash
# stdio transport, auto bridge (daemon if running, else labelled mock)
node dist/index.js

# force the local daemon bridge
ZYLFORGE_BRIDGE=http-daemon ZYLFORGE_DAEMON_URL=http://127.0.0.1:8787 node dist/index.js

zylforge-mcp --help
zylforge-mcp --selftest
```

### Register with an MCP client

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

Inspect interactively with `npx @modelcontextprotocol/inspector node dist/index.js`.

## What's real vs. roadmap

**Real now**
- A compiling, type-checked (`tsc --noEmit` → 0 errors), runnable MCP server over stdio.
- All 53 tools registered with Zod-validated inputs and MCP annotations.
- Governance enforced: mutating tools return `approval_required`; they cannot execute.
- Provenance hashing that is a byte-exact port of the kernel's canonical encoding.
- A real daemon bridge: the desktop app auto-starts `zylforge-daemon` on
  `127.0.0.1:8787`, and the bridge prefers it when it responds (mock only as a
  labelled fallback).
- The mock bridge returns correctly-shaped data; real arithmetic where it is honest
  (provenance hashes, point-to-point distance, feeds & speeds, RPM).

**Roadmap**
- A cross-language known-answer test extending the pinned vectors to every new
  operation as the catalogue grows (the existing KAT pins the current set).

## Layout

```
mcp/zylforge-mcp/
├── package.json          # @zylforge/mcp, bin: zylforge-mcp
├── tsconfig.json         # strict, Node16 ESM
├── README.md
└── src/
    ├── index.ts          # stdio bootstrap + --selftest
    ├── constants.ts
    ├── types.ts          # TS mirrors of kernel serde shapes
    ├── provenance.ts     # canonical bytes + SHA-256 (kernel parity)
    ├── result.ts         # CallToolResult helpers (json / approval / error)
    ├── schemas.ts        # shared Zod fragments (Vec3, Profile, EdgeSet, ...)
    ├── transport/
    │   └── kernelBridge.ts   # KernelBridge interface + Mock + HttpDaemon + factory
    └── tools/
        ├── toolkit.ts    # registerReadTool helper
        ├── modelling.ts  # 39 propose-only ops + 2 read tools
        ├── fea.ts
        ├── cam.ts
        ├── materials.ts
        ├── measurement.ts
        └── release.ts
```
