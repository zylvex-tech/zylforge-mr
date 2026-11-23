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
    name: "zylforge_model_cut_extrude",
    title: "Propose: cut extrude",
    description: `Propose extruding a closed planar profile and SUBTRACTING the resulting tool from the body named by target_feature. Distinct from a generic boolean: both the cutting profile and the extrusion vector are bound to the approval token, and the target is named by FEATURE so the approved operation still denotes the same geometry after a restart. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body to cut."),
      profile: ProfileSchema,
      vector_mm: Vec3Schema.describe("Extrusion vector for the cutting tool, in mm."),
      plane_feature: z
        .string()
        .min(1)
        .optional()
        .describe("Optional named work plane the profile is defined on."),
    },
    build: (a) => ({
      op: "cut_extrude",
      target_feature: a.target_feature,
      profile: a.profile,
      vector_mm: a.vector_mm,
      ...(a.plane_feature ? { plane_feature: a.plane_feature } : {}),
    }),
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

  // Tier 2 primitives (kernel discriminants 18–20)
  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_sphere",
    title: "Propose: create sphere",
    description: `Propose a sphere of radius r_mm centred at the origin. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { r_mm: positiveMm("Sphere radius") },
    build: (a) => ({ op: "create_sphere", r_mm: a.r_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_cone",
    title: "Propose: create cone",
    description: `Propose a cone along +Z with base radius r1_mm, top radius r2_mm and height h_mm (frustum when r2 differs). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      r1_mm: positiveMm("Base radius"),
      r2_mm: z.number().finite().min(0).describe("Top radius in mm (0 = full cone)."),
      h_mm: positiveMm("Height"),
    },
    build: (a) => ({ op: "create_cone", r1_mm: a.r1_mm, r2_mm: a.r2_mm, h_mm: a.h_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_torus",
    title: "Propose: create torus",
    description: `Propose a torus centred at the origin (axis +Z) with major radius r_major_mm and minor (tube) radius r_minor_mm. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      r_major_mm: positiveMm("Major radius"),
      r_minor_mm: positiveMm("Minor (tube) radius"),
    },
    build: (a) => ({ op: "create_torus", r_major_mm: a.r_major_mm, r_minor_mm: a.r_minor_mm }),
  });

  // Tier 2 body transforms (21–23)
  registerModellingTool(server, bridge, {
    name: "zylforge_model_scale_active",
    title: "Propose: scale active body",
    description: `Propose scaling the active body uniformly by a factor (> 0). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { factor: z.number().finite().positive().describe("Uniform scale factor (> 0).") },
    build: (a) => ({ op: "scale_active", factor: a.factor }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_rotate_active",
    title: "Propose: rotate active body",
    description: `Propose rotating the active body by angle_rad around an axis (origin + non-zero direction). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      axis_origin: Vec3Schema.describe("Axis origin in mm."),
      axis_direction: Vec3Schema.describe("Axis direction (non-zero)."),
      angle_rad: z.number().finite().describe("Rotation angle in radians (non-zero to have effect)."),
    },
    build: (a) => ({
      op: "rotate_active",
      axis_origin: a.axis_origin,
      axis_direction: a.axis_direction,
      angle_rad: a.angle_rad,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_offset_active",
    title: "Propose: offset active body",
    description: `Propose offsetting every face of the active body by offset_mm (positive grows, negative shrinks). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      offset_mm: z
        .number()
        .finite()
        .refine((v) => v !== 0, "the offset must be non-zero")
        .describe("Offset distance in mm (sign = direction)."),
    },
    build: (a) => ({ op: "offset_active", offset_mm: a.offset_mm }),
  });

  // Topology repair (24–25)
  registerModellingTool(server, bridge, {
    name: "zylforge_model_sew_active",
    title: "Propose: sew active body",
    description: `Propose sewing/healing topology gaps in the active body within a tolerance (mm). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: { tolerance_mm: positiveMm("Sew tolerance") },
    build: (a) => ({ op: "sew_active", tolerance_mm: a.tolerance_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_clean_active",
    title: "Propose: clean active body",
    description: `Propose removing degenerate topology (zero-length edges, null faces) from the active body. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {},
    build: () => ({ op: "clean_active" }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_draft_angle",
    title: "Propose: draft angle",
    description: `Propose tapering the given faces of the active body by angle_rad for mold release, along a pull direction. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      face_ids: z.array(z.number().int().nonnegative()).min(1, "select at least one face").describe("Face ids to draft."),
      angle_rad: z.number().finite().positive().describe("Draft angle in radians (> 0)."),
      pull_direction: Vec3Schema.describe("Mold pull direction."),
    },
    build: (a) => ({ op: "draft_angle", face_ids: a.face_ids, angle_rad: a.angle_rad, pull_direction: a.pull_direction }),
  });

  // Wave D2 verticals (32–37)
  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_wedge",
    title: "Propose: create wedge",
    description: `Propose a right-triangle wedge: legs dx_mm (X) and dy_mm (Y) extruded dz_mm along Z. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      dx_mm: positiveMm("Leg along X"),
      dy_mm: positiveMm("Leg along Y"),
      dz_mm: positiveMm("Extrusion along Z"),
    },
    build: (a) => ({ op: "create_wedge", dx_mm: a.dx_mm, dy_mm: a.dy_mm, dz_mm: a.dz_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_naca_airfoil",
    title: "Propose: create NACA airfoil",
    description: `Propose a NACA four-digit airfoil section extruded along Z. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      thickness_pct: z.number().finite().positive().max(40).describe("Maximum thickness, percent of chord."),
      camber_pct: z.number().finite().min(0).max(9).describe("Maximum camber, percent of chord (0 = symmetric)."),
      camber_position_pct: z.number().finite().min(0).max(100).describe("Position of maximum camber, percent of chord (ignored when camber is 0)."),
      chord_mm: positiveMm("Chord"),
      span_mm: positiveMm("Span (Z extrusion)"),
      points_per_surface: z.number().int().min(8).max(400).describe("Chordwise sample points per surface."),
    },
    build: (a) => ({
      op: "create_naca_airfoil",
      thickness_pct: a.thickness_pct,
      camber_pct: a.camber_pct,
      camber_position_pct: a.camber_position_pct,
      chord_mm: a.chord_mm,
      span_mm: a.span_mm,
      points_per_surface: a.points_per_surface,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_naca5_digit_airfoil",
    title: "Propose: create NACA five-digit airfoil",
    description: `Propose a NACA five-digit standard-camber section extruded along Z. Only the published 5/10/15/20/25% camber stations are accepted; reflexed camber is refused. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      design_lift_coefficient: z.number().finite().positive().max(0.9).describe("Design lift coefficient (e.g. 0.3)."),
      camber_position_pct: z.enum(["5", "10", "15", "20", "25"]).transform(Number).describe("Published standard camber station, percent chord."),
      thickness_pct: z.number().finite().positive().max(40).describe("Maximum thickness, percent of chord."),
      chord_mm: positiveMm("Chord"),
      span_mm: positiveMm("Span (Z extrusion)"),
      points_per_surface: z.number().int().min(8).max(400).describe("Chordwise sample points per surface."),
    },
    build: (a) => ({
      op: "create_naca5_digit_airfoil",
      design_lift_coefficient: a.design_lift_coefficient,
      camber_position_pct: a.camber_position_pct,
      thickness_pct: a.thickness_pct,
      chord_mm: a.chord_mm,
      span_mm: a.span_mm,
      points_per_surface: a.points_per_surface,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_create_wing",
    title: "Propose: create two-station wing",
    description: `Propose a two-station wing: root and tip NACA four-digit sections lofted along Z. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      root_thickness_pct: z.number().finite().positive().max(40),
      root_camber_pct: z.number().finite().min(0).max(9),
      root_camber_position_pct: z.number().finite().min(0).max(100),
      root_chord_mm: positiveMm("Root chord"),
      tip_thickness_pct: z.number().finite().positive().max(40),
      tip_camber_pct: z.number().finite().min(0).max(9),
      tip_camber_position_pct: z.number().finite().min(0).max(100),
      tip_chord_mm: positiveMm("Tip chord"),
      span_mm: positiveMm("Span"),
      points_per_surface: z.number().int().min(8).max(400),
      ruled: z.boolean().describe("Ruled loft (true) or smooth loft (false)."),
    },
    build: (a) => ({ op: "create_wing", ...a }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_sweep_cut",
    title: "Propose: sweep cut",
    description: `Propose sweeping a profile along a 2+ point spine and subtracting the tool from one NAMED target body. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body to cut."),
      profile: ProfileSchema,
      spine_points_mm: z.array(Vec3Schema).min(2, "a sweep needs at least 2 spine points"),
    },
    build: (a) => ({
      op: "sweep_cut",
      target_feature: a.target_feature,
      profile: a.profile,
      spine_points_mm: a.spine_points_mm,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_loft_cut",
    title: "Propose: loft cut",
    description: `Propose lofting between 2+ cross-sections and subtracting the tool from one NAMED target body. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body to cut."),
      sections: z.array(ProfileSchema).min(2, "a loft needs at least 2 cross-sections"),
      ruled: z.boolean().default(false).describe("Ruled (straight) vs smooth blending."),
    },
    build: (a) => ({ op: "loft_cut", target_feature: a.target_feature, sections: a.sections, ruled: a.ruled }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_rib_active",
    title: "Propose: rib",
    description: `Propose a rib: extrude a closed profile by vector_mm and UNION the thin solid with one NAMED target body. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body the rib reinforces."),
      profile: ProfileSchema,
      vector_mm: Vec3Schema.describe("Rib extrusion vector in mm."),
    },
    build: (a) => ({ op: "rib_active", target_feature: a.target_feature, profile: a.profile, vector_mm: a.vector_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_web_active",
    title: "Propose: web",
    description: `Propose a web network: each of 1+ profiles is extruded by the shared vector and unioned with one NAMED target body in sequence. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body the web reinforces."),
      profiles: z.array(ProfileSchema).min(1, "a web needs at least one profile"),
      vector_mm: Vec3Schema.describe("Shared web extrusion vector in mm."),
    },
    build: (a) => ({ op: "web_active", target_feature: a.target_feature, profiles: a.profiles, vector_mm: a.vector_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_path_pattern",
    title: "Propose: path pattern",
    description: `Propose patterning one NAMED body along a 3D path: one instance per path point (the first point is the original position; later points add TRANSLATED copies unioned into one body). Copies must touch or overlap to yield a single solid — disjoint instances are refused by the worker. Orientation-following is not applied. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body to pattern."),
      path_points_mm: z
        .array(Vec3Schema)
        .min(2, "a path pattern needs at least 2 path points")
        .describe("Path points in mm; point 0 is the original position."),
    },
    build: (a) => ({
      op: "path_pattern_active",
      target_feature: a.target_feature,
      path_points_mm: a.path_points_mm,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_split_body",
    title: "Propose: split body",
    description: `Propose splitting one NAMED body into two pieces with a plane (origin + non-zero normal). The result is TWO bodies: piece_a on the positive-normal side, piece_b on the negative side, each addressable by body_key ("{split}:piece_a" / "{split}:piece_b"). The kernel verifies volume conservation before anything changes. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the body to split."),
      plane_origin: Vec3Schema.describe("A point on the split plane, in mm."),
      plane_normal: Vec3Schema.describe("Plane normal (non-zero); piece_a is the positive side."),
    },
    build: (a) => ({
      op: "split_body",
      target_feature: a.target_feature,
      plane_origin: a.plane_origin,
      plane_normal: a.plane_normal,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_helical_thread",
    title: "Propose: helical thread",
    description: `Propose a helical thread RIDGE on one NAMED body: a triangular profile swept along a 12-points-per-revolution helix polyline and unioned. A REPRESENTATION of a thread, not a manufactured thread profile. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      target_feature: z.string().min(1).describe("Feature id of the cylindrical body to thread."),
      radius_mm: positiveMm("Thread radius"),
      pitch_mm: positiveMm("Thread pitch"),
      height_mm: positiveMm("Threaded height"),
      ridge_depth_mm: positiveMm("Ridge depth"),
    },
    build: (a) => ({
      op: "helical_thread",
      target_feature: a.target_feature,
      radius_mm: a.radius_mm,
      pitch_mm: a.pitch_mm,
      height_mm: a.height_mm,
      ridge_depth_mm: a.ridge_depth_mm,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_sweep_spline",
    title: "Propose: spline sweep",
    description: `Propose sweeping a profile along a 3D B-spline spine interpolating the given points (NotAKnot end conditions). The spline is the kernel's exact curve — the approved operation replays on the same points. Collinear spines are refused by the worker (use zylforge_model_sweep for straight runs). ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      profile: ProfileSchema,
      spine_points_mm: z
        .array(Vec3Schema)
        .min(2, "a spline sweep needs at least 2 spine points")
        .describe("B-spline spine interpolation points in mm."),
    },
    build: (a) => ({ op: "sweep_spline", profile: a.profile, spine_points_mm: a.spine_points_mm }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_offset_face",
    title: "Propose: offset face",
    description: `Propose DIRECT-002 planar push/pull: move every planar face lying on the named plane (point + normal, geometric selection with tol_mm tolerance) along its outward normal by a signed distance. Positive distance grows the body on that side; negative shrinks it. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      plane_point_mm: Vec3Schema.describe("A point on the target plane, in mm."),
      plane_normal_mm: Vec3Schema.describe("Plane normal (non-zero), in mm."),
      tol_mm: z
        .number()
        .finite()
        .min(0)
        .describe("Plane-coincidence tolerance in mm (>= 0)."),
      distance_mm: z
        .number()
        .finite()
        .refine((d) => d !== 0, "distance must be non-zero")
        .describe("Signed offset distance in mm (non-zero)."),
    },
    build: (a) => ({
      op: "offset_face",
      plane_point_mm: a.plane_point_mm,
      plane_normal_mm: a.plane_normal_mm,
      tol_mm: a.tol_mm,
      distance_mm: a.distance_mm,
    }),
  });

  registerModellingTool(server, bridge, {
    name: "zylforge_model_bspline_solid",
    title: "Propose: B-spline solid",
    description: `Propose a watertight lofted tube through a u×v point grid (row-major, u points per row, v rows). Stateless — no existing body participates. u_periodic closes the tube around its cross-section. ${PROPOSE_ONLY_NOTE}`,
    inputSchema: {
      u: posInt("Points per cross-section row"),
      v: posInt("Number of rows"),
      u_periodic: z.boolean().describe("Close the cross-section loop (tube) or leave it open."),
      points_mm: z
        .array(Vec3Schema)
        .describe("Grid points in mm, row-major: u points per row, v rows."),
    },
    build: (a) => ({
      op: "bspline_solid",
      u: a.u,
      v: a.v,
      u_periodic: a.u_periodic,
      points_mm: a.points_mm,
    }),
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
