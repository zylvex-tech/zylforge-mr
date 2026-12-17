/**
 * Assembly tools - read-only diagnostics.
 *
 * GOVERNANCE: this tool never mutates an assembly and never executes geometry.
 * The assembly document travels to the kernel (via the daemon) exactly as the
 * desktop persists it; the KERNEL is the authority on its schema and refuses
 * what it does not know. The MCP validates only the envelope.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { errorResult } from "../result.js";
import { Vec3Schema } from "../schemas.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import type { AssemblyDiagnosticsRequest, AssemblyDocument } from "../types.js";

/** The document envelope the kernel requires (`components` + `constraints`).
 * Everything else passes through: re-implementing every mate variant here
 * would be a second schema that silently drifts from the kernel's. */
const AssemblySchema: z.ZodType<AssemblyDocument> = z
  .object({
    components: z
      .array(
        z
          .object({
            id: z.string().min(1).describe("Component id."),
            name: z.string().describe("Display name."),
            feature_id: z.string().describe("Feature supplying the component geometry."),
            transform: z
              .array(z.array(z.number().finite()))
              .length(4)
              .describe("Row-major 4x4 placement matrix."),
            fixed: z.boolean().describe("Anchored in the solver."),
          })
          .passthrough()
      )
      .describe("Placed component instances."),
    constraints: z
      .array(z.record(z.string(), z.unknown()))
      .describe("Mates, externally tagged exactly as the kernel serializes them."),
    sub_assemblies: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .passthrough();

export function registerAssemblyTools(server: McpServer, bridge: KernelBridge): void {
  server.registerTool(
    "zylforge_assembly_diagnostics",
    {
      title: "Assembly diagnostics",
      description:
        "One READ-ONLY diagnostic report for an assembly document: the six-state solve verdict " +
        "(FullyConstrained / UnderConstrained / OverConstrained / Conflicting / NonConverged / " +
        "Indeterminate), the first-order conflict set (mate indices whose removal lets the rest " +
        "solve), interference, mass properties and the mate graph. The solve runs on a clone - " +
        "the posted document is never mutated - and interference reports an explicit " +
        "'could not run' reason instead of a fake pass when STEP bodies are unavailable. " +
        "Indeterminate is a real verdict, never a success claim.",
      inputSchema: {
        assembly: AssemblySchema.describe(
          "The assembly document, as the desktop persists it (AssemblyModel JSON)."
        ),
        volumes: z
          .record(z.string(), z.tuple([z.number().finite(), Vec3Schema]))
          .optional()
          .describe(
            "Measured component volumes: component id -> [volume_mm3, local centroid]. " +
              "Components without an entry are NAMED in the mass report, never assigned a guessed volume."
          ),
        max_iterations: z.number().int().min(1).max(10_000).optional().describe("Solver iteration cap (default 200)."),
        tolerance_mm: z.number().finite().positive().optional().describe("Solver tolerance in mm (default 0.01)."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (args): Promise<CallToolResult> => {
      try {
        const input: AssemblyDiagnosticsRequest = {
          assembly: args.assembly,
          ...(args.volumes ? { volumes: args.volumes } : {}),
          ...(args.max_iterations !== undefined ? { max_iterations: args.max_iterations } : {}),
          ...(args.tolerance_mm !== undefined ? { tolerance_mm: args.tolerance_mm } : {}),
        };
        const report = await bridge.assemblyDiagnose(input);
        return {
          content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
          structuredContent: report as unknown as Record<string, unknown>,
        };
      } catch (error) {
        return errorResult(error);
      }
    }
  );
}
