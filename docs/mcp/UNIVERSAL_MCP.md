# ZylForge Universal MCP — Design Spec

Status: draft / scaffold implemented
Audience: ZylForge engineering, integrators wiring MCP clients to ZylForge
Implementation: [`mcp/zylforge-mcp`](../../mcp/zylforge-mcp) (`@zylforge/mcp`)

---

## 1. Purpose

Expose the ZylForge engineering kernel (Rust + OCCT 8.0.0) as a
[Model Context Protocol](https://modelcontextprotocol.io) server so that any
MCP-capable AI client (Claude, ZCode, …) can drive ZylForge engineering operations
— **without ever being able to unilaterally change geometry or authorize
manufacture.**

The server is a thin, governed, MCP-native façade. It does not contain a geometry
kernel; it forwards to one through a `KernelBridge` and enforces the ZylForge
governance invariant at the protocol edge.

## 2. Governance invariant (the whole point)

> AI/MCP clients may only **PROPOSE and PLAN**. They may **never** directly execute a
> geometry change or sign a manufacturing release. Every mutating action returns an
> **approval-required** response carrying the plan + provenance hash for a **human to
> approve inside the ZylForge app.**

This mirrors the kernel's own pipeline (master directive §14–§15):

```
user request
   → AI intent            (PROPOSES, natural language)
   → plan                 (KERNEL DETERMINES exact parameters, deterministically)
   → user APPROVES        (human, in-app; native ApprovalAuthority signs a token)
   → kernel execute       (isolated OCCT worker; real, measured geometry)
   → release (optional)   (Ed25519-signed certificate, offline-verifiable)
```

The MCP server occupies the **PROPOSE** step only. It emits the exact
`PlannedOperation` JSON the kernel's **plan** step expects, but it holds no signing
key and exposes no execute path.

## 3. Architecture

```
┌────────────────────┐   MCP (stdio / JSON-RPC)   ┌───────────────────────────────┐
│  MCP client        │ ─────────────────────────▶ │  @zylforge/mcp (this server)  │
│  (Claude, ZCode)   │ ◀───────────────────────── │  • Zod-validated tools        │
└────────────────────┘   tool results / envelopes │  • governance envelope        │
                                                   │  • provenance hashing         │
                                                   └───────────────┬───────────────┘
                                                                   │ KernelBridge (interface)
                                        ┌──────────────────────────┴───────────────────────┐
                                        │                                                    │
                             ┌──────────▼───────────┐                        ┌───────────────▼──────────────┐
                             │ MockKernelBridge     │                        │ HttpDaemonKernelBridge        │
                             │ (default, offline)   │                        │ (roadmap; real HTTP client)   │
                             │ shaped data + real   │                        │ → future ZylForge local       │
                             │ provenance hashes    │                        │   daemon → Tauri IPC → kernel │
                             └──────────────────────┘                        └───────────────┬──────────────┘
                                                                                              │
                                                                             ┌────────────────▼────────────────┐
                                                                             │ ZylForge desktop app / kernel    │
                                                                             │ OCCT 8.0.0 · ApprovalAuthority · │
                                                                             │ Ed25519 release signing          │
                                                                             └──────────────────────────────────┘
```

- **Transport:** stdio (local, single-user). Streamable HTTP is a future option for a
  multi-tenant deployment; stdio is correct for a desktop engineering workstation.
- **Validation:** every tool input is a Zod schema. No input is ever concatenated into
  SQL or a shell string; values are validated numbers, enums, or structured objects.
- **Bridge selection:** `ZYLFORGE_BRIDGE` (`mock` | `http-daemon`), `ZYLFORGE_DAEMON_URL`.

## 4. The `KernelBridge` contract

`KernelBridge` is the single seam between MCP and the kernel. Mutating methods return
an `ApprovalRequired` envelope; read methods return typed results.

| Method | Kind | Returns |
|--------|------|---------|
| `proposeModellingOperation(op)` | mutating | `ApprovalRequired` (operation + `provenance_hash`) |
| `proposeReleaseCertificate(req)` | mutating | `ApprovalRequired` (release request) |
| `modelListOperations()` | read | `string[]` of kernel `op` tags |
| `modelGetDocument()` | read | `GeometryDocumentSummary` |
| `feaSupportedCheck(geometryType)` | read | `FeaSupportInfo` |
| `feaMeshGenerate(input)` | read | `FeaMesh` |
| `feaRunAnalysis(input)` | read | `FeaResults` |
| `camFeedsSpeeds(family, tool)` | read | `CutParams` |
| `camGenerateToolpath(setup)` | read | `CamResults` |
| `materialsList()` | read | `MaterialRecord[]` |
| `materialsGet(id)` | read | `MaterialRecord \| null` |
| `measureLoadedSolid()` | read | `MeasurementResult` |
| `measurePointDistance(a, b)` | read | `MeasurementResult` |
| `measureEdgeAngle(a, b)` | read | `MeasurementResult` |
| `releaseVerifyCertificate(cert, stepPath)` | read | `ReleaseVerifyResult` |

Contract rules:

1. **No execute method exists.** The interface cannot execute geometry — there is no
   method to call. Execution lives only in the kernel, behind human approval.
2. **Mutating methods return proposals, never confirmations.** Their return type is
   `ApprovalRequired`, not a result.
3. **Tokens never flow to the client.** The HTTP bridge reads only whitelisted proposal
   fields (`plan_id`, `summary`, `provenance`) from the daemon; any approval token in a
   daemon response is ignored and never forwarded.

### 4.1 Implementations

- **`MockKernelBridge` (default).** Offline, deterministic. Returns representative,
  correctly-shaped data. Uses **real arithmetic** wherever that is honest: provenance
  hashes (kernel parity), point-to-point distance, feeds & speeds table, RPM. Values
  that genuinely require live geometry (loaded-solid measurements, FEA stresses,
  toolpaths, signature verification) are shaped and flagged (`note` / `mock_unverified`)
  so they can never be mistaken for kernel output.
- **`HttpDaemonKernelBridge` (shipped).** A real `fetch`-based client against the
  ZylForge **local daemon** (`crates/daemon`, axum) that fronts the kernel. The daemon
  binds `127.0.0.1:8787`, is bundled as a Tauri sidecar and auto-started by the desktop
  app, and the bridge prefers it whenever it responds (mock is the labelled fallback).
  Endpoints: `POST /v1/model/plan`,
  `GET /v1/model/operations`, `GET /v1/model/document`, `GET /v1/fea/supported`,
  `POST /v1/fea/mesh`, `POST /v1/fea/analysis`, `GET /v1/cam/feeds-speeds`,
  `POST /v1/cam/toolpath`, `GET /v1/materials`, `GET|POST /v1/measure/*`,
  `POST /v1/assembly/diagnostics`, `POST /v1/release/verify`,
  `POST /v1/release/issue-proposal`.

## 5. Propose → approve → prove flow (modelling)

```
AI client                @zylforge/mcp                 ZylForge app / kernel
   │  tools/call             │                                  │
   │  create_box 100×50×20   │                                  │
   │────────────────────────▶│ Zod-validate args                │
   │                         │ build PlannedOperation           │
   │                         │ provenance_hash = SHA256(         │
   │                         │   canonical_bytes(op))            │
   │   approval_required  ◀──│ (operation + hash + next_step)   │
   │◀────────────────────────│  NOTHING EXECUTED                │
   │                         │                                  │
   │        (human carries the proposal into the app)           │
   │                         │        plan_modelling_operation ─▶│ re-validate params
   │                         │                                  │ mint approval token
   │                         │        approve in UI ───────────▶│ execute_geometry_operation
   │                         │                                  │ OCCT builds + measures
   │                         │        release_issue_certificate▶│ Ed25519 sign (vault key)
```

Key property: the `provenance_hash` the MCP returns is computed from a **byte-exact**
port of `PlannedOperation::canonical_bytes` (domain tag `zylforge.geometry.v1`, numeric
discriminants 1–17, length-prefixed fields, big-endian IEEE-754). It therefore equals
the kernel's `geometry_params_hash` for the same operation, so the human (or an audit
tool) can confirm the proposal in-app is byte-identical to what the AI proposed.

## 6. Full tool catalog

57 tools. **R** = read-only (returns results). **P** = propose-only (returns
`approval_required`).

### Modelling (`zylforge_model_*`)
`create_box` (P), `create_cylinder` (P), `create_sphere` (P), `create_cone` (P),
`create_torus` (P), `create_wedge` (P), `translate` (P), `rotate_active` (P),
`scale_active` (P), `offset_active` (P), `sew_active` (P), `clean_active` (P),
`draft_angle` (P), `extrude_profile` (P), `cut_extrude` (P), `boolean` (P),
`fillet` (P), `chamfer` (P), `loft` (P), `sweep` (P), `sweep_spline` (P),
`offset_face` (P), `bspline_solid` (P), `revolve` (P), `revolve_cut` (P),
`sweep_cut` (P), `loft_cut` (P), `rib_active` (P), `web_active` (P),
`helical_thread` (P), `hole` (P), `shell` (P), `rect_pattern` (P),
`circ_pattern` (P), `mirror` (P), `path_pattern` (P), `split_body` (P),
`work_plane` (P), `work_axis` (P), `list_operations` (R), `get_document` (R).

### Assembly (`zylforge_assembly_*`)
`diagnostics` (R - one read-only report: six-state solve verdict, conflict set,
interference, mass properties, mate graph; the solve runs on a clone so the
posted document is never mutated).

### FEA (`zylforge_fea_*`)
`supported_check` (R), `mesh_generate` (R), `run_analysis` (R — von Mises, safety factor).

### CAM (`zylforge_cam_*`)
`feeds_speeds_lookup` (R), `generate_toolpath` (R — G-code).

### Materials (`zylforge_materials_*`)
`list` (R), `get` (R). Library: `a36`, `6061-t6`, `7075-t6`, `304-stainless`,
`ti-6al-4v` (E, ν, ρ, yield).

### Measurement (`zylforge_measure_*`)
`loaded_solid` (R), `point_distance` (R), `edge_angle` (R).

### Release (`zylforge_release_*`)
`verify_certificate` (R — Ed25519), `issue_certificate` (P — signing requires the
vault key + human sign-off).

## 7. Security notes

- **No direct execution.** The MCP process contains no OCCT and no execute path. The
  `KernelBridge` interface has no execute method. A compromised or over-eager client can
  at most generate proposals; it cannot change geometry or authorize manufacture.
- **Provenance hashes.** Every modelling proposal carries a `provenance_hash` that is
  byte-identical to the kernel's `geometry_params_hash`. Approval is bound to that hash
  by the native `ApprovalAuthority`; a proposal cannot be silently mutated between
  propose and approve without changing the hash.
- **Release signing stays server-side.** `issue_certificate` is propose-only. The
  Ed25519 private key lives only in the workstation credential vault, and the STEP
  digest is read from disk at signing time — never supplied by the AI. Verification is
  read-only and compares against the verifier's own trusted key (a self-signed forgery
  carrying its own public key is rejected before the signature is even checked).
- **Input validation.** All inputs are Zod-validated (finite numbers, bounded arrays,
  enums, discriminated unions). Nothing is interpolated into SQL or shell strings.
- **Token confinement.** Approval tokens are never returned to the AI client. The HTTP
  bridge reads only whitelisted proposal fields from the daemon.
- **Air-gap compatibility.** stdio transport, a loopback-only (`127.0.0.1`) daemon, no
  outbound network in the labelled mock fallback, and offline-verifiable Ed25519 release
  certificates make the server suitable for air-gapped or classified engineering
  environments. The daemon is never an internet dependency.

## 8. Roadmap

1. **Resources & prompts.** Expose the material library and available operations as MCP
   resources; add prompt templates for common engineering workflows.
2. **Streamable HTTP transport.** For multi-tenant or remote deployments, behind auth.
3. **Broader KAT coverage.** Extend the cross-language provenance known-answer vectors to
   every new operation as the catalogue grows (the existing KAT pins the current set).
