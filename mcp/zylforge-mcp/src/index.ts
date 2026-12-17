#!/usr/bin/env node
/**
 * ZylForge Universal MCP server — entry point.
 *
 * Exposes the ZylForge engineering kernel (OCCT 8.0.0 modelling, FEA, CAM,
 * measurement, materials, Ed25519 release) as Model Context Protocol tools over a
 * stdio transport, so any MCP-capable client (Claude, ZCode, …) can drive ZylForge.
 *
 * GOVERNANCE: read-only tools return results directly; every mutating tool (all
 * geometry operations + release issuance) returns an `approval_required` envelope
 * for a human to approve in the ZylForge app. This process never executes geometry
 * and never signs a certificate.
 *
 * BRIDGE SELECTION: by default (ZYLFORGE_BRIDGE=auto), the server probes the local
 * daemon's health endpoint and uses it if reachable; otherwise it falls back to the
 * offline mock bridge. Set ZYLFORGE_BRIDGE=mock or ZYLFORGE_BRIDGE=http-daemon to
 * override.
 *
 * Usage:
 *   zylforge-mcp              start the MCP server on stdio
 *   zylforge-mcp --selftest   run an offline smoke test and exit
 *   zylforge-mcp --help       print help
 *   zylforge-mcp --version    print version
 *
 * Environment:
 *   ZYLFORGE_BRIDGE     "auto" (default) | "mock" | "http-daemon"
 *   ZYLFORGE_DAEMON_URL base URL for the local daemon (default http://127.0.0.1:8787)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { SERVER_NAME, SERVER_VERSION } from "./constants.js";
import { registerAssemblyTools } from "./tools/assembly.js";
import { registerCamTools } from "./tools/cam.js";
import { registerFeaTools } from "./tools/fea.js";
import { registerMaterialsTools } from "./tools/materials.js";
import { registerMeasurementTools } from "./tools/measurement.js";
import { registerModellingTools } from "./tools/modelling.js";
import { registerReleaseTools } from "./tools/release.js";
import { createKernelBridge, MockKernelBridge } from "./transport/kernelBridge.js";
import type { KernelBridge } from "./transport/kernelBridge.js";

/** Build a server with every ZylForge tool group registered against `bridge`. */
export function buildServer(bridge: KernelBridge): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  registerModellingTools(server, bridge);
  registerAssemblyTools(server, bridge);
  registerFeaTools(server, bridge);
  registerCamTools(server, bridge);
  registerMaterialsTools(server, bridge);
  registerMeasurementTools(server, bridge);
  registerReleaseTools(server, bridge);
  return server;
}

const HELP = `${SERVER_NAME} v${SERVER_VERSION}

ZylForge Universal MCP — drive the ZylForge engineering kernel (OCCT 8.0.0) from any
MCP client. Read-only tools return results; mutating tools (geometry + release
issuance) return an approval_required envelope for a human to approve in-app.

Usage:
  zylforge-mcp              start the MCP server on stdio
  zylforge-mcp --selftest   run an offline smoke test and exit
  zylforge-mcp --help       print this help
  zylforge-mcp --version    print version

Environment:
  ZYLFORGE_BRIDGE      auto (default) | mock | http-daemon
  ZYLFORGE_DAEMON_URL  base URL for the local daemon (default http://127.0.0.1:8787)
`;

/** An offline smoke test that exercises the mock bridge + provenance hashing. */
async function selftest(): Promise<void> {
  const bridge = new MockKernelBridge();
  const checks: string[] = [];

  const box = await bridge.proposeModellingOperation({ op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 });
  if (box.status !== "approval_required") {
    throw new Error("expected approval_required for a modelling proposal");
  }
  if (!box.provenance_hash || box.provenance_hash.length !== 64) {
    throw new Error(`expected a 64-hex provenance hash, got ${String(box.provenance_hash)}`);
  }
  checks.push(`modelling propose → ${box.status}, hash ${box.provenance_hash.slice(0, 12)}…`);

  const ops = await bridge.modelListOperations();
  // Do not pin the count: the tag list grows with every kernel operation and
  // a hardcoded number here silently goes stale (it said 39 while the list
  // was already 60). The real invariants are non-emptiness and a known tag.
  if (ops.length === 0 || !ops.includes("create_box")) {
    throw new Error(`expected a non-empty kernel operation list containing create_box, got ${ops.length}`);
  }
  checks.push(`list_operations → ${ops.length} ops`);

  const fea = await bridge.feaSupportedCheck("box");
  if (!fea.supported) {
    throw new Error("expected box to be FEA-supported");
  }
  checks.push(`fea_supported(box) → ${fea.supported}, materials ${fea.available_materials.length}`);

  const mats = await bridge.materialsList();
  if (mats.length !== 5) {
    throw new Error(`expected 5 materials, got ${mats.length}`);
  }
  checks.push(`materials → ${mats.map((m) => m.id).join(", ")}`);

  const dist = await bridge.measurePointDistance([0, 0, 0], [3, 4, 0]);
  if (dist.value.shape !== "scalar" || dist.value.value !== 5) {
    throw new Error("expected point distance 5");
  }
  checks.push(`measure distance (3,4,0) → ${dist.value.value} mm`);

  const feeds = await bridge.camFeedsSpeeds("Aluminum", "Carbide");
  checks.push(`feeds/speeds Aluminum+Carbide → SFM ${feeds.sfm}`);

  const rel = await bridge.proposeReleaseCertificate({
    certificate_id: "cert-1",
    project_id: "proj-1",
    model_fingerprint: "fp",
    step_path: "/tmp/part.step",
    approver_user_id: "u1",
    approver_role: "lead-engineer",
    constraints: [],
  });
  if (rel.status !== "approval_required") {
    throw new Error("expected approval_required for release issuance");
  }
  checks.push(`release issue → ${rel.status}`);

  // Confirm the server builds and registers tools without throwing.
  buildServer(bridge);
  checks.push("buildServer() registered all tool groups");

  process.stdout.write(`SELFTEST OK\n${checks.map((c) => `  - ${c}`).join("\n")}\n`);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(HELP);
    return;
  }
  if (argv.includes("--version") || argv.includes("-v")) {
    process.stdout.write(`${SERVER_VERSION}\n`);
    return;
  }
  if (argv.includes("--selftest")) {
    await selftest();
    return;
  }

  const bridge = await createKernelBridge();
  const server = buildServer(bridge);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // stdout is the protocol channel; diagnostics go to stderr.
  process.stderr.write(`${SERVER_NAME} v${SERVER_VERSION} running on stdio (bridge: ${bridge.kind})\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Fatal: ${message}\n`);
  process.exit(1);
});
