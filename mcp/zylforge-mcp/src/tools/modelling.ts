/**
 * Modelling tools — the OCCT geometry operations.
 *
 * GOVERNANCE: every modelling operation is MUTATING and therefore PROPOSE-ONLY.
 * Each tool builds a `PlannedOperation` (byte-identical to the kernel's serde shape)
 * and returns an `approval_required` envelope with the operation JSON and a
 * provenance hash. Nothing is executed here; a human approves in the ZylForge app,
 * where the kernel re-validates and the native authority signs the plan.
 *
 * Two read-only tools (`list_operations`, `get_document`) are also registered.
 */

import type { McpServer, ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { approvalResult, errorResult } from "../result.js";
import { BooleanKindSchema, EdgeSetSchema, ProfileSchema, Vec3Schema } from "../schemas.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import type { PlannedOperation } from "../types.js";

/** Register one PROPOSE-ONLY modelling tool from a spec. */
function registerModellingTool<S extends z.ZodRawShape>(
  server: McpServer,
  bridge: KernelBridge,
  spec: {
    name: string;
    title: string;
    description: string;
    inputSchema: S;
    build: (args: z.infer<z.ZodObject<S>>) => PlannedOperation;
  }
): void {
  const handler = async (args: unknown): Promise<CallToolResult> => {
    try {
      const parsed = z.object(spec.inputSchema).parse(args);
      const operation = spec.build(parsed);
      const envelope = await bridge.proposeModellingOperation(operation);
      return approvalResult(envelope);
    } catch (error) {
      return errorResult(error);
    }
  };
  server.registerTool(
    spec.name,
    {
      title: spec.title,
      description: spec.description,
      inputSchema: spec.inputSchema,
      // Mutating: proposes a plan. Not "destructive" in the MCP sense because it
      // cannot execute — approval and execution happen out-of-band, in-app.
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    handler as ToolCallback<S>
  );
}

const PROPOSE_ONLY_NOTE =
  "PROPOSE-ONLY: returns an approval_required envelope; a human approves in the ZylForge app before execution.";

const positiveMm = (what: string) => z.number().finite().positive().describe(`${what} in mm (> 0).`);
const finiteMm = (what: string) => z.number().finite().describe(`${what} in mm.`);
const posInt = (what: string) => z.number().int().min(1).describe(`${what} (integer >= 1).`);

export function registerModellingTools(server: McpServer, bridge: KernelBridge): void {
  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_box",
    title: "Propose: create box",
    description: `Propose an axis-aligned box from the origin to (dx, dy, dz) mm. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { dx_mm: positiveMm("Length X"), dy_mm: positiveMm("Length Y"), dz_mm: positiveMm("Length Z") },
    build: (a) => ({ op: "create_box", dx_mm: a.dx_mm, dy_mm: a.dy_mm, dz_mm: a.dz_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_cylinder",
    title: "Propose: create cylinder",
    description: `Propose a cylinder of radius r_mm and height h_mm on the Z axis. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { r_mm: positiveMm("Radius"), h_mm: positiveMm("Height") },
    build: (a) => ({ op: "create_cylinder", r_mm: a.r_mm, h_mm: a.h_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_translate",
    title: "Propose: translate active body",
    description: `Propose a rigid translation of the active body by (dx, dy, dz) mm. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { dx_mm: finiteMm("Delta X"), dy_mm: finiteMm("Delta Y"), dz_mm: finiteMm("Delta Z") },
    build: (a) => ({ op: "translate_active", dx_mm: a.dx_mm, dy_mm: a.dy_mm, dz_mm: a.dz_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_extrude_profile",
    title: "Propose: extrude profile",
    description: `Propose extruding a closed planar profile along a vector (mm). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { profile: ProfileSchema, vector_mm: Vec3Schema.describe("Extrusion vector in mm.") },
    build: (a) => ({ op: "extrude_profile", profile: a.profile, vector_mm: a.vector_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_boolean",
    title: "Propose: boolean",
    description: `Propose a boolean of the active body against the body from a named feature. kind = union | subtract | intersect. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      kind: BooleanKindSchema,
      tool_feature: z.string().min(1).describe("Feature id/name whose body is the boolean tool."),
    },
    build: (a) => ({ op: "boolean_active", kind: a.kind, tool_feature: a.tool_feature }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_fillet",
    title: "Propose: fillet",
    description: `Propose rounding selected edges of the active body with a radius (mm). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { radius_mm: positiveMm("Fillet radius"), edges: EdgeSetSchema },
    build: (a) => ({ op: "fillet_active", radius_mm: a.radius_mm, edges: a.edges }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_chamfer",
    title: "Propose: chamfer",
    description: `Propose beveling selected edges of the active body by a distance (mm). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { distance_mm: positiveMm("Chamfer distance"), edges: EdgeSetSchema },
    build: (a) => ({ op: "chamfer_active", distance_mm: a.distance_mm, edges: a.edges }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_loft",
    title: "Propose: loft",
    description: `Propose lofting between 2+ cross-section profiles. ruled = straight blends, else smooth. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      sections: z.array(ProfileSchema).min(2, "a loft needs at least 2 cross-sections"),
      ruled: z.boolean().default(false).describe("Ruled (straight) vs smooth blending."),
    },
    build: (a) => ({ op: "loft_active", sections: a.sections, ruled: a.ruled }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_sweep",
    title: "Propose: sweep",
    description: `Propose sweeping a profile along a 2+ point spine polyline (mm). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      profile: ProfileSchema,
      spine_points_mm: z.array(Vec3Schema).min(2, "a sweep needs at least 2 spine points"),
    },
    build: (a) => ({ op: "sweep_active", profile: a.profile, spine_points_mm: a.spine_points_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_revolve",
    title: "Propose: revolve",
    description: `Propose revolving a profile about an axis by angle_rad radians (> 0). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      profile: ProfileSchema,
      axis_origin: Vec3Schema.describe("Axis origin in mm."),
      axis_direction: Vec3Schema.describe("Axis direction (non-zero)."),
      angle_rad: z.number().finite().positive().describe("Revolve angle in radians (> 0)."),
    },
    build: (a) => ({
      op: "revolve_active",
      profile: a.profile,
      axis_origin: a.axis_origin,
      axis_direction: a.axis_direction,
      angle_rad: a.angle_rad,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_revolve_cut",
    title: "Propose: revolve cut",
    description: `Propose revolving a profile about an axis and subtracting the tool from one NAMED target body. The target must exist in the model; the kernel rejects a cut that removes all material or splits the target into multiple solids. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the target body to cut."),
      profile: ProfileSchema,
      axis_origin: Vec3Schema.describe("Axis origin in mm."),
      axis_direction: Vec3Schema.describe("Axis direction (non-zero)."),
      angle_rad: z.number().finite().positive().describe("Revolve angle in radians (> 0)."),
    },
    build: (a) => ({
      op: "revolve_cut",
      target_feature: a.target_feature,
      profile: a.profile,
      axis_origin: a.axis_origin,
      axis_direction: a.axis_direction,
      angle_rad: a.angle_rad,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_hole",
    title: "Propose: hole",
    description: `Propose drilling a cylindrical hole (radius/depth mm) at a position along a direction, subtracted from the active body. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      position: Vec3Schema.describe("Hole start position in mm."),
      direction: Vec3Schema.describe("Hole axis direction."),
      radius_mm: positiveMm("Hole radius"),
      depth_mm: positiveMm("Hole depth (ignored when through_all)"),
      through_all: z
        .boolean()
        .default(false)
        .describe("Derive the tool depth from the target body so the hole exits the far side."),
    },
    build: (a) => ({
      op: "hole_active",
      position: a.position,
      direction: a.direction,
      radius_mm: a.radius_mm,
      depth_mm: a.depth_mm,
      through_all: a.through_all,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_shell",
    title: "Propose: shell",
    description: `Propose hollowing the active body to a uniform wall thickness (mm), optionally opening faces by id. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      thickness_mm: positiveMm("Wall thickness"),
      open_face_ids: z
        .array(z.number().int().nonnegative())
        .default([])
        .describe("Face ids to leave open (default: none)."),
    },
    build: (a) => ({ op: "shell_active", thickness_mm: a.thickness_mm, open_face_ids: a.open_face_ids }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_rect_pattern",
    title: "Propose: rectangular pattern",
    description: `Propose a 1D or 2D rectangular pattern of the active body. Provide direction_2/count_2/spacing_2_mm for a second axis. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      direction_1: Vec3Schema.describe("First pattern direction."),
      count_1: posInt("Instances along direction 1"),
      spacing_1_mm: positiveMm("Spacing along direction 1"),
      direction_2: Vec3Schema.optional().describe("Optional second direction."),
      count_2: z.number().int().min(1).optional().describe("Optional instances along direction 2."),
      spacing_2_mm: z.number().finite().positive().optional().describe("Optional spacing along direction 2 (mm)."),
    },
    build: (a) => ({
      op: "rect_pattern_active",
      direction_1: a.direction_1,
      count_1: a.count_1,
      spacing_1_mm: a.spacing_1_mm,
      direction_2: a.direction_2 ?? null,
      count_2: a.count_2 ?? null,
      spacing_2_mm: a.spacing_2_mm ?? null,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_circ_pattern",
    title: "Propose: circular pattern",
    description: `Propose a circular pattern of the active body about an axis. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      axis_origin: Vec3Schema.describe("Pattern axis origin in mm."),
      axis_direction: Vec3Schema.describe("Pattern axis direction (non-zero)."),
      count: posInt("Instance count"),
      angle_rad: z.number().finite().positive().describe("Total sweep angle in radians (> 0)."),
    },
    build: (a) => ({
      op: "circ_pattern_active",
      axis_origin: a.axis_origin,
      axis_direction: a.axis_direction,
      count: a.count,
      angle_rad: a.angle_rad,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_mirror",
    title: "Propose: mirror",
    description: `Propose mirroring the active body across a plane (origin + non-zero normal). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      plane_origin: Vec3Schema.describe("Mirror plane origin in mm."),
      plane_normal: Vec3Schema.describe("Mirror plane normal (non-zero)."),
      plane_feature: z
        .string()
        .optional()
        .describe("Feature id of an existing work plane to mirror across (CAD-013 binding)."),
    },
    build: (a) => ({
      op: "mirror_active",
      plane_origin: a.plane_origin,
      plane_normal: a.plane_normal,
      ...(a.plane_feature ? { plane_feature: a.plane_feature } : {}),
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_work_plane",
    title: "Propose: work plane",
    description: `Propose a reference work plane (origin + non-zero normal). Metadata only — produces no geometry. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      origin: Vec3Schema.describe("Work plane origin in mm."),
      normal: Vec3Schema.describe("Work plane normal (non-zero)."),
    },
    build: (a) => ({ op: "create_work_plane", origin: a.origin, normal: a.normal }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_work_axis",
    title: "Propose: work axis",
    description: `Propose a reference work axis (origin + non-zero direction). Metadata only — produces no geometry. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      origin: Vec3Schema.describe("Work axis origin in mm."),
      direction: Vec3Schema.describe("Work axis direction (non-zero)."),
    },
    build: (a) => ({ op: "create_work_axis", origin: a.origin, direction: a.direction }),
  });

  // -- Read-only modelling tools -----------------------------------------

  server.registerTool(
    "zylforge_model_list_operations",
    {
      title: "List kernel-executable modelling operations",
      description:
        "List the operation `op` tags the ZylForge kernel can execute. Read-only. Returns a string array; each tag corresponds to a zylforge_model_* proposal tool.",
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (): Promise<CallToolResult> => {
      try {
        const ops = await bridge.modelListOperations();
        return { content: [{ type: "text", text: JSON.stringify(ops, null, 2) }], structuredContent: { count: ops.length, operations: ops } };
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "zylforge_model_get_document",
    {
      title: "Get geometry document summary",
      description:
        "Return the current stateful geometry document: its bodies (id, label, feature link, topology digest) and the active body id. Read-only.",
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (): Promise<CallToolResult> => {
      try {
        const doc = await bridge.modelGetDocument();
        return {
          content: [{ type: "text", text: JSON.stringify(doc, null, 2) }],
          structuredContent: doc as unknown as Record<string, unknown>,
        };
      } catch (error) {
        return errorResult(error);
      }
    }
  );
}
