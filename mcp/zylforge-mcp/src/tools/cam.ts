/**
 * CAM tools — 2.5D milling feeds & speeds and toolpath/G-code generation.
 *
 * Both tools are READ-ONLY: they compute cutting data and a G-code program from
 * supplied inputs without mutating any geometry. They mirror the
 * `cam_feeds_speeds_lookup` and `cam_generate_toolpath` Tauri commands.
 *
 * Note on material spellings (faithful to the kernel's two APIs):
 *   - feeds/speeds lookup uses lower-case families ("steel", "aluminum", …) and
 *     tool material "HSS" | "carbide".
 *   - the CAM setup uses PascalCase `MaterialFamily` ("Steel", …) and tool material
 *     "HSS" | "Carbide".
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { Vec2Schema, Vec3Schema } from "../schemas.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import type { CamSetup, MaterialFamily, ToolMaterial } from "../types.js";
import { registerReadTool } from "./toolkit.js";

// -- feeds & speeds lookup (lower-case families, per the IPC command) --------
const FeedsFamilySchema = z.enum([
  "steel",
  "stainless",
  "aluminum",
  "titanium",
  "copper",
  "plastic",
  "magnesium",
  "tool-steel",
]);
const FeedsToolSchema = z.enum(["HSS", "carbide"]);

const FAMILY_MAP: Record<z.infer<typeof FeedsFamilySchema>, MaterialFamily> = {
  steel: "Steel",
  stainless: "Stainless",
  aluminum: "Aluminum",
  titanium: "Titanium",
  copper: "Copper",
  plastic: "Plastic",
  magnesium: "Magnesium",
  "tool-steel": "ToolSteel",
};

// -- CAM setup (PascalCase, per CamSetup serde) ------------------------------
const MaterialFamilySchema = z.enum([
  "Steel",
  "Stainless",
  "Aluminum",
  "Titanium",
  "Copper",
  "Plastic",
  "Magnesium",
  "ToolSteel",
]);
const ToolMaterialSchema = z.enum(["HSS", "Carbide"]);
const ToolTypeSchema = z.enum(["FlatEndMill", "BallEndMill", "DrillBit", "ChamferMill"]);

/** Externally-tagged toolpath strategy — matches the kernel's serde default. */
const StrategySchema = z.union([
  z.object({ Contour: z.object({ boundary: z.array(Vec2Schema).min(3) }) }),
  z.object({ Pocket: z.object({ boundary: z.array(Vec2Schema).min(3), step_over: z.number().finite().min(0).max(1) }) }),
  z.object({
    Drill: z.object({
      positions: z.array(Vec2Schema).min(1),
      peck_depth_mm: z.number().finite().nonnegative(),
      dwell_s: z.number().finite().nonnegative(),
    }),
  }),
]);

const StockSchema = z.object({
  width_mm: z.number().finite().positive(),
  height_mm: z.number().finite().positive(),
  depth_mm: z.number().finite().positive(),
  origin_offset_mm: Vec3Schema,
});

const ToolSchema = z.object({
  tool_number: z.number().int().nonnegative(),
  name: z.string().min(1),
  tool_type: ToolTypeSchema,
  diameter_mm: z.number().finite().positive(),
  cutting_length_mm: z.number().finite().positive(),
  flutes: z.number().int().min(1),
  tool_material: ToolMaterialSchema,
});

const OperationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  strategy: StrategySchema,
  target_depth_mm: z.number().finite().negative().describe("Target Z depth in mm (negative = below stock top)."),
  step_down_mm: z.number().finite().positive(),
  safe_height_mm: z.number().finite().positive(),
  feed_rate_mm_min: z.number().finite().positive(),
  spindle_speed_rpm: z.number().finite().positive(),
});

const CamSetupSchema = z.object({
  stock: StockSchema,
  tool: ToolSchema,
  material: MaterialFamilySchema,
  operations: z.array(OperationSchema).min(1, "at least one operation is required"),
});

export function registerCamTools(server: McpServer, bridge: KernelBridge): void {
  registerReadTool(
    server,
    "zylforge_cam_feeds_speeds_lookup",
    {
      title: "CAM feeds & speeds lookup",
      description:
        "Look up cutting parameters (SFM, feed/tooth, depth-of-cut and width-of-cut ranges) for a material " +
        "family and tool material. Read-only. material_family is lower-case; tool_material is HSS | carbide.",
      inputSchema: { material_family: FeedsFamilySchema, tool_material: FeedsToolSchema },
    },
    async (a) => {
      const family: MaterialFamily = FAMILY_MAP[a.material_family];
      const tool: ToolMaterial = a.tool_material === "HSS" ? "HSS" : "Carbide";
      const params = await bridge.camFeedsSpeeds(family, tool);
      return { data: params, structured: params as unknown as Record<string, unknown> };
    }
  );

  registerReadTool(
    server,
    "zylforge_cam_generate_toolpath",
    {
      title: "CAM generate toolpath / G-code",
      description:
        "Generate a toolpath and G-code program from a CAM setup (stock + tool + PascalCase material + operations). " +
        "Each operation has a strategy: {\"Contour\":{boundary}}, {\"Pocket\":{boundary,step_over}}, or " +
        "{\"Drill\":{positions,peck_depth_mm,dwell_s}}. target_depth_mm must be negative. Read-only.",
      inputSchema: { setup: CamSetupSchema },
    },
    async (a) => {
      const results = await bridge.camGenerateToolpath(a.setup as CamSetup);
      return {
        data: results,
        structured: {
          gcode_lines: results.gcode.length,
          toolpath_points: results.toolpath.length,
          estimated_time_s: results.estimated_time_s,
          total_distance_mm: results.total_distance_mm,
        },
      };
    }
  );
}
