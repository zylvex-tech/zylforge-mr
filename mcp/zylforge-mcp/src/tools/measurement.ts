/**
 * Measurement tools — deterministic, provenance-bound engineering measurements.
 *
 * All three tools are READ-ONLY. Each `MeasurementResult` carries not just a value
 * but its kind, entities, unit, method, kernel, and validation flag. They mirror the
 * `measure_loaded_solid`, `measure_point_distance`, and `measure_edge_angle` Tauri
 * commands.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { Vec3Schema } from "../schemas.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import { registerReadTool } from "./toolkit.js";

export function registerMeasurementTools(server: McpServer, bridge: KernelBridge): void {
  registerReadTool(
    server,
    "zylforge_measure_loaded_solid",
    {
      title: "Measure loaded solid",
      description:
        "Measure the currently loaded solid (volume, surface area, bounding dimensions, etc.) with full " +
        "provenance. Read-only. Errors if no solid is loaded.",
      inputSchema: {},
    },
    async () => {
      const result = await bridge.measureLoadedSolid();
      return { data: result, structured: result as unknown as Record<string, unknown> };
    }
  );

  registerReadTool(
    server,
    "zylforge_measure_point_distance",
    {
      title: "Measure point-to-point distance",
      description:
        "Compute the deterministic Euclidean distance (mm) between two model-space points a and b. Read-only.",
      inputSchema: {
        a: Vec3Schema.describe("First point [x, y, z] in mm."),
        b: Vec3Schema.describe("Second point [x, y, z] in mm."),
      },
    },
    async (args) => {
      const result = await bridge.measurePointDistance(args.a, args.b);
      return { data: result, structured: result as unknown as Record<string, unknown> };
    }
  );

  registerReadTool(
    server,
    "zylforge_measure_edge_angle",
    {
      title: "Measure edge angle",
      description:
        "Compute the undirected angle (degrees) between two loaded straight edges by id. Read-only. A " +
        "curved/closed edge yields a typed error rather than a meaningless number.",
      inputSchema: {
        edge_a: z.string().min(1).describe("First edge id."),
        edge_b: z.string().min(1).describe("Second edge id."),
      },
    },
    async (args) => {
      const result = await bridge.measureEdgeAngle(args.edge_a, args.edge_b);
      return { data: result, structured: result as unknown as Record<string, unknown> };
    }
  );
}
