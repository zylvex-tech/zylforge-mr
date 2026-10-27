// Chat store for the AI engineer: conversation thread, provider/model/temp
// selection, streaming replies, and session persistence.
//
// Send flow (both paths push the user message once, then finalize ONE assistant
// message — the fallback never duplicates the turn):
//   sendMessage   → `ai_chat_send` (non-streaming).
//   sendStreaming → `ai_chat_stream_start` + `ai://stream`/`-done`/`-error`
//                   events; falls back to `ai_chat_send` when the stream start
//                   is rejected (command not registered) or listeners fail.
//   browser preview → an honest notice message is appended; nothing is faked.
//
// Persistence: localStorage `zylforge-ai-chat`, bounded to the latest 200
// messages. Attachment contexts are NOT persisted (they can be 256 KiB each and
// would blow the quota); chips persist, context is rebuilt by re-attaching.

import { create } from "zustand";
import { imageSendVerdict, type AttachmentDescriptor } from "./attachments";
import { errorMessage, invokeCommand, isTauriRuntime, listenFor, newId } from "./runtime";
import {
  loadSessionMessages as loadSessionMsgs,
  persistSessionMessages as persistSessionMsgs,
  useSessionStore,
} from "./sessionStore";
import { buildProjectContext, formatProjectContext } from "./projectContext";
import type { AutoModeConfig, AutoModeLevel } from "./autoMode";
import { DEFAULT_AUTO_MODE } from "./autoMode";
import type { ProviderKind } from "./providerConfig";
import type { ChatImagePayload } from "../aiContract";

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export type ChatRole = "user" | "assistant" | "system";
export type ChatMessageKind = "normal" | "error" | "notice";

export type ChatProvenance = {
  provider_id: string;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  reason: string;
  usage_ms: number;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: number;
  kind?: ChatMessageKind;
  attachments?: AttachmentDescriptor[];
  provenance?: ChatProvenance;
  /** A tool call the model requested this turn (structured, so the UI can
   *  render an actionable card rather than only prose). Present only when the
   *  provider emitted a tool_call instead of a plain reply. */
  toolCall?: { name: string; arguments: string } | null;
};

export type AiChatRequestMessage = {
  role: ChatRole;
  content: string;
  /** Image parts on user turns — omitted entirely when there is nothing to send. */
  images?: ChatImagePayload[];
};

/// A function the model may call (kernel `ToolDefinition` wire shape).
export type AiToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type AiChatRequest = {
  provider: string | null;
  model: string | null;
  messages: AiChatRequestMessage[];
  temperature: number;
  tools?: AiToolDefinition[];
  /** Maximum output tokens (kernel default: 8192). */
  max_output_tokens?: number;
  /** Model context window in tokens — used for pre-send overflow validation. */
  context_window_tokens?: number;
};

/** Wire response of `ai_chat_send` — snake_case keys match the kernel. */
export type AiChatResponse = {
  reply: string;
  provider_id: string;
  model: string | null;
  derived_from_model: boolean;
  is_template: boolean;
  reason: string;
  usage_ms: number;
};

export type StreamStartResponse = { stream_id: string };
export type StreamDeltaEvent = { stream_id: string; delta: string };
export type StreamDoneEvent = { stream_id: string; provider_id: string; model: string | null };
export type StreamErrorEvent = { stream_id: string; error: string };
export type StreamToolCallEvent = {
  stream_id: string;
  tool_call: { id: string; name: string; arguments: string };
};

/** The single kernel-executable tool advertised to the model (Track 1 slice).
 *  `units` is accepted but the kernel currently builds mm boxes only; the model
 *  is told that so it does not claim otherwise. */
export const CREATE_PRIMITIVE_BOX_TOOL: AiToolDefinition = {
  name: "create_primitive_box",
  description:
    "Create an axis-aligned rectangular box in the current part with the given dimensions. Dimensions are in millimetres; only mm is supported in this build. Returns the created box dimensions.",
  parameters: {
    type: "object",
    properties: {
      dx_mm: { type: "number", description: "Length along X in mm (positive)", minimum: 0.1 },
      dy_mm: { type: "number", description: "Length along Y in mm (positive)", minimum: 0.1 },
      dz_mm: { type: "number", description: "Length along Z in mm (positive)", minimum: 0.1 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["dx_mm", "dy_mm", "dz_mm"],
    additionalProperties: false,
  },
};

/** Create a cylindrical solid, radius r_mm × height h_mm, on the Z axis. */
export const CREATE_PRIMITIVE_CYLINDER_TOOL: AiToolDefinition = {
  name: "create_primitive_cylinder",
  description:
    "Create a cylindrical solid body in the current part with the given radius and height. Dimensions are in millimetres; only mm is supported in this build. The cylinder spans the origin along +Z. Returns the created cylinder measurements.",
  parameters: {
    type: "object",
    properties: {
      r_mm: { type: "number", description: "Radius in mm (positive)", minimum: 0.1 },
      h_mm: { type: "number", description: "Height in mm along Z (positive)", minimum: 0.1 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["r_mm", "h_mm"],
    additionalProperties: false,
  },
};

/** Rigidly translate the currently active body by a vector (mm). */
export const TRANSLATE_GEOMETRY_TOOL: AiToolDefinition = {
  name: "translate_geometry",
  description:
    "Rigidly translate the currently active solid body by the given vector in millimetres. The body keeps its identity and measurements; only its position changes. Use after creating a body (box or cylinder) — there must be an active body to translate.",
  parameters: {
    type: "object",
    properties: {
      dx_mm: { type: "number", description: "Translation along X in mm (signed)", minimum: -1000000, maximum: 1000000 },
      dy_mm: { type: "number", description: "Translation along Y in mm (signed)", minimum: -1000000, maximum: 1000000 },
      dz_mm: { type: "number", description: "Translation along Z in mm (signed)", minimum: -1000000, maximum: 1000000 },
      units: { type: "string", enum: ["mm"], description: "Units; only mm is supported" },
    },
    required: ["dx_mm", "dy_mm", "dz_mm"],
    additionalProperties: false,
  },
};

/** Extrude a closed profile along a direction vector. */
export const EXTRUDE_PROFILE_TOOL: AiToolDefinition = {
  name: "extrude_profile",
  description:
    "Extrude a closed planar profile along a direction vector to create a solid body. Use after a body exists (the extrusion becomes the new active body). The profile is defined as a polygon (array of [x,y,z] points in mm) or a circle (radius + normal). The vector defines direction and distance in mm.",
  parameters: {
    type: "object",
    properties: {
      profile: {
        type: "object",
        description: "The closed planar profile to extrude",
        properties: {
          profile: { type: "string", enum: ["polygon", "circle"], description: "Profile type" },
          points_mm: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 }, description: "Polygon vertices as [x,y,z] in mm (for polygon profile)" },
          r_mm: { type: "number", description: "Circle radius in mm (for circle profile)", minimum: 0.01 },
          normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle plane normal [x,y,z] (for circle profile)" },
          center_mm: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle center position [x,y,z] in mm (for circle profile, defaults to origin)" },
        },
        required: ["profile"],
      },
      vector_mm: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Extrusion direction and distance [dx,dy,dz] in mm" },
    },
    required: ["profile", "vector_mm"],
    additionalProperties: false,
  },
};

/** Boolean operation between the active body and a named tool feature. */
export const BOOLEAN_ACTIVE_TOOL: AiToolDefinition = {
  name: "boolean_active",
  description:
    "Perform a boolean operation (union, subtract, or intersect) between the currently active body and another named feature's body. The tool_feature names the feature supplying the cutting/tool body.",
  parameters: {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["union", "subtract", "intersect"], description: "Boolean operation type" },
      tool_feature: { type: "string", description: "Name of the feature whose body is the tool operand" },
    },
    required: ["kind", "tool_feature"],
    additionalProperties: false,
  },
};

/** Fillet (round) selected edges of the active body. */
export const FILLET_ACTIVE_TOOL: AiToolDefinition = {
  name: "fillet_active",
  description:
    "Apply a fillet (rounded edge blend) to selected edges of the currently active body. Use edges='all' for all edges, or specify edges at a Z plane to fillet top/bottom edges. The body must already exist in the viewport.",
  parameters: {
    type: "object",
    properties: {
      radius_mm: { type: "number", description: "Fillet radius in mm (positive)", minimum: 0.01 },
      edges: {
        type: "object",
        description: "Which edges to fillet",
        properties: {
          edges: { type: "string", enum: ["all", "at_z"], description: "Selection mode: 'all' for every edge, 'at_z' for edges on a Z plane" },
          z_mm: { type: "number", description: "Z coordinate in mm (for at_z selection)" },
          tol_mm: { type: "number", description: "Tolerance in mm (for at_z selection, default 0.001)" },
        },
        required: ["edges"],
      },
    },
    required: ["radius_mm", "edges"],
    additionalProperties: false,
  },
};

/** Chamfer (bevel) selected edges of the active body. */
export const CHAMFER_ACTIVE_TOOL: AiToolDefinition = {
  name: "chamfer_active",
  description:
    "Apply a chamfer (bevel) to selected edges of the currently active body. Use edges='all' for all edges, or specify edges at a Z plane. The body must already exist in the viewport.",
  parameters: {
    type: "object",
    properties: {
      distance_mm: { type: "number", description: "Chamfer distance in mm (positive)", minimum: 0.01 },
      edges: {
        type: "object",
        description: "Which edges to chamfer",
        properties: {
          edges: { type: "string", enum: ["all", "at_z"], description: "Selection mode" },
          z_mm: { type: "number", description: "Z coordinate in mm (for at_z selection)" },
          tol_mm: { type: "number", description: "Tolerance in mm (for at_z selection)" },
        },
        required: ["edges"],
      },
    },
    required: ["distance_mm", "edges"],
    additionalProperties: false,
  },
};

/** Loft between multiple cross-section profiles. */
export const LOFT_ACTIVE_TOOL: AiToolDefinition = {
  name: "loft_active",
  description:
    "Create a solid body by lofting between two or more cross-section profiles. Each section is a closed profile (polygon or circle) at its3D position. Use 'ruled'=true for linear interpolation, false for smooth blending. Loft is stateless — no existing body needed.",
  parameters: {
    type: "object",
    properties: {
      sections: {
        type: "array",
        description: "Array of2+ closed cross-section profiles, each at its3D position",
        items: {
          type: "object",
          properties: {
            profile: { type: "string", enum: ["polygon", "circle"], description: "Profile type" },
            points_mm: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 }, description: "Polygon vertices as [x,y,z] in mm" },
            r_mm: { type: "number", description: "Circle radius in mm", minimum: 0.01 },
            normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle plane normal [x,y,z]" },
          },
          required: ["profile"],
        },
        minItems: 2,
      },
      ruled: { type: "boolean", description: "True for linear (ruled) blending, false for smooth (default: false)", default: false },
    },
    required: ["sections"],
    additionalProperties: false,
  },
};

/** Sweep a profile along a spine path. */
export const SWEEP_ACTIVE_TOOL: AiToolDefinition = {
  name: "sweep_active",
  description:
    "Create a solid body by sweeping a closed profile along a spine polyline. The profile is swept from the first spine point to the last. Sweep is stateless — no existing body needed.",
  parameters: {
    type: "object",
    properties: {
      profile: {
        type: "object",
        description: "The closed profile to sweep",
        properties: {
          profile: { type: "string", enum: ["polygon", "circle"], description: "Profile type" },
          points_mm: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 }, description: "Polygon vertices as [x,y,z] in mm" },
          r_mm: { type: "number", description: "Circle radius in mm", minimum: 0.01 },
          normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle plane normal [x,y,z]" },
        },
        required: ["profile"],
      },
      spine_points_mm: {
        type: "array",
        description: "Polyline of3D points defining the sweep path (minimum2 points)",
        items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 },
        minItems: 2,
      },
    },
    required: ["profile", "spine_points_mm"],
    additionalProperties: false,
  },
};

/** Revolve a profile around an axis. */
export const REVOLVE_ACTIVE_TOOL: AiToolDefinition = {
  name: "revolve_active",
  description:
    "Create a solid body by revolving a closed profile around an axis. Revolve is stateless — no existing body needed. Angle is in radians (use Math.PI for 180°, 2*Math.PI for full revolution).",
  parameters: {
    type: "object",
    properties: {
      profile: {
        type: "object",
        description: "The closed profile to revolve",
        properties: {
          profile: { type: "string", enum: ["polygon", "circle"], description: "Profile type" },
          points_mm: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 }, description: "Polygon vertices as [x,y,z] in mm" },
          r_mm: { type: "number", description: "Circle radius in mm", minimum: 0.01 },
          normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle plane normal [x,y,z]" },
          center_mm: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle center [x,y,z] in mm, defaults to origin" },
        },
        required: ["profile"],
      },
      axis_origin: {
        type: "array",
        description: "A point on the revolve axis [x,y,z] in mm",
        items: { type: "number" },
        minItems: 3,
        maxItems: 3,
      },
      axis_direction: {
        type: "array",
        description: "Direction vector of the revolve axis [x,y,z] (will be normalized)",
        items: { type: "number" },
        minItems: 3,
        maxItems: 3,
      },
      angle_rad: {
        type: "number",
        description: "Revolve angle in radians. Use Math.PI for half turn, 2*Math.PI for full revolution.",
        minimum: 0.001,
      },
    },
    required: ["profile", "axis_origin", "axis_direction", "angle_rad"],
    additionalProperties: false,
  },
};

/** Revolve-cut: revolve a profile and subtract it from one named target body. */
export const REVOLVE_CUT_TOOL: AiToolDefinition = {
  name: "revolve_cut",
  description:
    "Revolve a closed profile around an axis and subtract the resulting tool from one NAMED target body (the rotational counterpart of cut_extrude). The target must already exist; a cut that removes all material or splits the target into multiple solids is rejected by the kernel.",
  parameters: {
    type: "object",
    properties: {
      target_feature: { type: "string", description: "ID of the target body feature to cut" },
      profile: {
        type: "object",
        description: "The closed profile to revolve",
        properties: {
          profile: { type: "string", enum: ["polygon", "circle"], description: "Profile type" },
          points_mm: { type: "array", items: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3 }, description: "Polygon vertices as [x,y,z] in mm" },
          r_mm: { type: "number", description: "Circle radius in mm", minimum: 0.01 },
          normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle plane normal [x,y,z]" },
          center_mm: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Circle center [x,y,z] in mm, defaults to origin" },
        },
        required: ["profile"],
      },
      axis_origin: {
        type: "array",
        description: "A point on the revolve axis [x,y,z] in mm",
        items: { type: "number" },
        minItems: 3,
        maxItems: 3,
      },
      axis_direction: {
        type: "array",
        description: "Direction vector of the revolve axis [x,y,z] (will be normalized)",
        items: { type: "number" },
        minItems: 3,
        maxItems: 3,
      },
      angle_rad: {
        type: "number",
        description: "Revolve angle in radians. Use Math.PI for half turn, 2*Math.PI for full revolution.",
        minimum: 0.001,
      },
    },
    required: ["target_feature", "profile", "axis_origin", "axis_direction", "angle_rad"],
    additionalProperties: false,
  },
};

/** Create a hole (cylindrical cut) in the active body. */
export const HOLE_ACTIVE_TOOL: AiToolDefinition = {
  name: "hole_active",
  description:
    "Create a cylindrical hole in the currently active solid body by boolean subtraction. Specify the hole center position, axis direction, radius, and either a blind depth or through_all. The tool is placed AT the requested position ALONG the requested direction. The body must already exist in the viewport.",
  parameters: {
    type: "object",
    properties: {
      position: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Hole center position [x,y,z] in mm" },
      direction: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Hole axis direction [x,y,z] (will be normalized)" },
      radius_mm: { type: "number", description: "Hole radius in mm (positive)", minimum: 0.01 },
      depth_mm: { type: "number", description: "Hole depth in mm (positive). Required for a blind hole; ignored when through_all is true." },
      through_all: { type: "boolean", description: "When true the hole exits the far side of the body — depth_mm is ignored and the kernel derives the tool depth from the body itself." },
    },
    required: ["position", "direction", "radius_mm", "depth_mm"],
    additionalProperties: false,
  },
};

/** Shell (hollow out) the active body. */
export const SHELL_ACTIVE_TOOL: AiToolDefinition = {
  name: "shell_active",
  description:
    "Hollow out the currently active solid body by removing material from the inside, leaving walls of a uniform thickness. Open face IDs specify which faces are removed (left open). The body must already exist.",
  parameters: {
    type: "object",
    properties: {
      thickness_mm: { type: "number", description: "Wall thickness in mm (positive)", minimum: 0.01 },
      open_face_ids: { type: "array", items: { type: "number" }, description: "IDs of faces to leave open (removed). Empty array for a fully closed shell." },
    },
    required: ["thickness_mm", "open_face_ids"],
    additionalProperties: false,
  },
};

/** Create a rectangular pattern of the active body. */
export const RECT_PATTERN_ACTIVE_TOOL: AiToolDefinition = {
  name: "rect_pattern_active",
  description:
    "Clone the currently active solid body in a rectangular grid pattern. Specify direction, count, and spacing for one or two axes. The body must already exist.",
  parameters: {
    type: "object",
    properties: {
      direction_1: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "First direction vector [x,y,z]" },
      count_1: { type: "number", description: "Number of copies along direction 1 (integer >= 1)", minimum: 1 },
      spacing_1_mm: { type: "number", description: "Spacing between copies along direction 1 in mm (positive)", minimum: 0.01 },
      direction_2: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Optional second direction vector [x,y,z]" },
      count_2: { type: "number", description: "Number of copies along direction 2 (integer >= 1)", minimum: 1 },
      spacing_2_mm: { type: "number", description: "Spacing between copies along direction 2 in mm (positive)", minimum: 0.01 },
    },
    required: ["direction_1", "count_1", "spacing_1_mm"],
    additionalProperties: false,
  },
};

/** Create a circular pattern of the active body. */
export const CIRC_PATTERN_ACTIVE_TOOL: AiToolDefinition = {
  name: "circ_pattern_active",
  description:
    "Clone the currently active solid body in a circular pattern around an axis. Specify the axis, number of copies, and total angle. The body must already exist.",
  parameters: {
    type: "object",
    properties: {
      axis_origin: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "A point on the rotation axis [x,y,z] in mm" },
      axis_direction: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Rotation axis direction [x,y,z] (will be normalized)" },
      count: { type: "number", description: "Total number of copies including original (integer >= 1)", minimum: 1 },
      angle_rad: { type: "number", description: "Total angle to distribute copies over in radians", minimum: 0.001 },
    },
    required: ["axis_origin", "axis_direction", "count", "angle_rad"],
    additionalProperties: false,
  },
};

/** Mirror the active body across a plane. */
export const MIRROR_ACTIVE_TOOL: AiToolDefinition = {
  name: "mirror_active",
  description:
    "Mirror (reflect) the currently active solid body across a plane. Either give an explicit plane_origin and plane_normal, or name a work plane with plane_feature — then the persisted work plane IS the mirror plane and its frame is resolved and re-verified by the kernel. The body must already exist.",
  parameters: {
    type: "object",
    properties: {
      plane_origin: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "A point on the mirror plane [x,y,z] in mm. Ignored when plane_feature is set." },
      plane_normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Mirror plane normal vector [x,y,z] (will be normalized). Ignored when plane_feature is set." },
      plane_feature: { type: "string", description: "ID of an existing work plane feature to mirror across (CAD-013 binding). The kernel resolves and re-verifies the plane coordinates." },
    },
    required: ["plane_origin", "plane_normal"],
    additionalProperties: false,
  },
};

/** Create a reference work plane. */
export const CREATE_WORK_PLANE_TOOL: AiToolDefinition = {
  name: "create_work_plane",
  description:
    "Create a reference work plane defined by an origin point and a normal vector. Work planes are reference geometry — they produce no solid body but can be used as construction references for other operations.",
  parameters: {
    type: "object",
    properties: {
      origin: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Work plane origin [x,y,z] in mm" },
      normal: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Work plane normal vector [x,y,z] (will be normalized)" },
    },
    required: ["origin", "normal"],
    additionalProperties: false,
  },
};

/** Create a reference work axis. */
export const CREATE_WORK_AXIS_TOOL: AiToolDefinition = {
  name: "create_work_axis",
  description:
    "Create a reference work axis defined by an origin point and a direction vector. Work axes are reference geometry — they produce no solid body but can be used as construction references for other operations.",
  parameters: {
    type: "object",
    properties: {
      origin: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Work axis origin [x,y,z] in mm" },
      direction: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Work axis direction vector [x,y,z] (will be normalized)" },
    },
    required: ["origin", "direction"],
    additionalProperties: false,
  },
};

// Tier 2 modelling operations

export const CREATE_SPHERE_TOOL: AiToolDefinition = {
  name: "create_sphere",
  description: "Create a sphere primitive centred at the origin. All dimensions in millimetres.",
  parameters: {
    type: "object",
    properties: {
      r_mm: { type: "number", description: "Sphere radius in mm" },
    },
    required: ["r_mm"],
    additionalProperties: false,
  },
};

export const CREATE_CONE_TOOL: AiToolDefinition = {
  name: "create_cone",
  description: "Create a cone primitive along the Z axis. Bottom radius r1, top radius r2 (either may be zero), height h. All dimensions in millimetres.",
  parameters: {
    type: "object",
    properties: {
      r1_mm: { type: "number", description: "Bottom radius in mm (may be 0 for a pointed cone)" },
      r2_mm: { type: "number", description: "Top radius in mm (may be 0 for a pointed cone)" },
      h_mm: { type: "number", description: "Height in mm along +Z" },
    },
    required: ["r1_mm", "r2_mm", "h_mm"],
    additionalProperties: false,
  },
};

export const CREATE_TORUS_TOOL: AiToolDefinition = {
  name: "create_torus",
  description: "Create a torus primitive centred at the origin with axis along +Z. Major radius must exceed minor radius. All dimensions in millimetres.",
  parameters: {
    type: "object",
    properties: {
      r_major_mm: { type: "number", description: "Major (ring) radius in mm" },
      r_minor_mm: { type: "number", description: "Minor (tube) radius in mm" },
    },
    required: ["r_major_mm", "r_minor_mm"],
    additionalProperties: false,
  },
};

export const SCALE_ACTIVE_TOOL: AiToolDefinition = {
  name: "scale_active",
  description: "Scale the active body uniformly about the origin. Factor must be positive (e.g. 2.0 doubles size, 0.5 halves it).",
  parameters: {
    type: "object",
    properties: {
      factor: { type: "number", description: "Uniform scale factor (must be > 0)" },
    },
    required: ["factor"],
    additionalProperties: false,
  },
};

export const ROTATE_ACTIVE_TOOL: AiToolDefinition = {
  name: "rotate_active",
  description: "Rotate the active body around an arbitrary axis by a given angle. All dimensions in millimetres, angle in radians.",
  parameters: {
    type: "object",
    properties: {
      axis_origin: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Axis origin [x,y,z] in mm" },
      axis_direction: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Axis direction vector [x,y,z]" },
      angle_rad: { type: "number", description: "Rotation angle in radians" },
    },
    required: ["axis_origin", "axis_direction", "angle_rad"],
    additionalProperties: false,
  },
};

export const OFFSET_ACTIVE_TOOL: AiToolDefinition = {
  name: "offset_active",
  description: "Offset all faces of the active body. Positive grows the body, negative shrinks it. Useful for wall thickening or clearance. Distance in mm.",
  parameters: {
    type: "object",
    properties: {
      offset_mm: { type: "number", description: "Offset distance in mm (positive = grow, negative = shrink)" },
    },
    required: ["offset_mm"],
    additionalProperties: false,
  },
};

export const SEW_ACTIVE_TOOL: AiToolDefinition = {
  name: "sew_active",
  description: "Sew and heal topology gaps in the active body. Use tolerance to close small gaps between faces. Distance in mm.",
  parameters: {
    type: "object",
    properties: {
      tolerance_mm: { type: "number", description: "Sewing tolerance in mm (must be > 0)" },
    },
    required: ["tolerance_mm"],
    additionalProperties: false,
  },
};

export const CLEAN_ACTIVE_TOOL: AiToolDefinition = {
  name: "clean_active",
  description: "Clean degenerate topology (zero-length edges, null faces) from the active body. No parameters needed.",
  parameters: {
    type: "object",
    properties: {},
    additionalProperties: false,
  },
};

export const DRAFT_ANGLE_TOOL: AiToolDefinition = {
  name: "draft_angle",
  description: "Apply a draft angle to selected faces for mold/die requirements. Implemented via OCCT BRepOffsetAPI_DraftAngle through the cadrum bridge. Only planar, cylindrical, and conical faces can be drafted. The body must already exist; face IDs come from the current topology.",
  parameters: {
    type: "object",
    properties: {
      face_ids: { type: "array", items: { type: "number" }, description: "IDs of faces to apply draft to" },
      angle_rad: { type: "number", description: "Draft angle in radians (must be > 0)" },
      pull_direction: { type: "array", items: { type: "number" }, minItems: 3, maxItems: 3, description: "Pull/mold direction [x,y,z]" },
    },
    required: ["face_ids", "angle_rad", "pull_direction"],
    additionalProperties: false,
  },
};

/**
 * AI-008 model interrogation — READ-ONLY. The ONLY tool that executes
 * immediately without approval, because it mutates nothing: it relays the
 * kernel's own facts (features, measurements, fingerprint) back to the
 * model so it can ANSWER questions about the current model instead of
 * inventing them.
 */
export const EXPLAIN_MODEL_TOOL: AiToolDefinition = {
  name: "explain_model",
  description:
    "Interrogate the CURRENT model: feature list with kinds and states, the active body's kernel-measured volume/area/topology, and the definition fingerprint. Read-only, executes immediately. Use when the user asks what is in the model, what a feature is, or to explain the current part. Never guess these facts.",
  parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
};

export const ENGINEERING_TOOLS: AiToolDefinition[] = [
  EXPLAIN_MODEL_TOOL,
  CREATE_PRIMITIVE_BOX_TOOL,
  CREATE_PRIMITIVE_CYLINDER_TOOL,
  TRANSLATE_GEOMETRY_TOOL,
  EXTRUDE_PROFILE_TOOL,
  BOOLEAN_ACTIVE_TOOL,
  FILLET_ACTIVE_TOOL,
  CHAMFER_ACTIVE_TOOL,
  LOFT_ACTIVE_TOOL,
  SWEEP_ACTIVE_TOOL,
  REVOLVE_ACTIVE_TOOL,
  REVOLVE_CUT_TOOL,
  // Tier 1 modelling operations
  HOLE_ACTIVE_TOOL,
  SHELL_ACTIVE_TOOL,
  RECT_PATTERN_ACTIVE_TOOL,
  CIRC_PATTERN_ACTIVE_TOOL,
  MIRROR_ACTIVE_TOOL,
  CREATE_WORK_PLANE_TOOL,
  CREATE_WORK_AXIS_TOOL,
  // Tier 2 modelling operations
  CREATE_SPHERE_TOOL,
  CREATE_CONE_TOOL,
  CREATE_TORUS_TOOL,
  SCALE_ACTIVE_TOOL,
  ROTATE_ACTIVE_TOOL,
  OFFSET_ACTIVE_TOOL,
  SEW_ACTIVE_TOOL,
  CLEAN_ACTIVE_TOOL,
  DRAFT_ANGLE_TOOL,
];

export const CHAT_STORAGE_KEY = "zylforge-ai-chat";
export const CHAT_STORAGE_LIMIT = 200;
/** The thread the user is reading, remembered across restarts (D-03). */
export const ACTIVE_SESSION_KEY = "zylforge-ai-active-session";

export function loadActiveSessionId(): string | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    return raw && typeof raw === "string" ? raw : null;
  } catch {
    return null;
  }
}

function persistActiveSessionId(id: string | null): void {
  try {
    if (id === null) localStorage.removeItem(ACTIVE_SESSION_KEY);
    else localStorage.setItem(ACTIVE_SESSION_KEY, id);
  } catch {
    /* quota exceeded / private mode */
  }
}
export const DEFAULT_TEMPERATURE = 0.7;
// D-20: the kernel bounds every cloud chat-stream attempt at
// max(provider timeout, 300 s reasoning floor) and retries once with a 2 s
// backoff — a legitimately slow model can therefore stay silent for up to
// 602 s before the kernel emits its REAL error. The old 120 s backstop fired
// mid-retry, surfaced a misleading "timed out" message, and unlistened —
// swallowing the kernel's eventual outcome (reproduced live twice). This
// backstop only covers kernel-thread death / a dead event bus (the bridge
// also emits `ai://stream-error` if the stream channel ends without a
// terminal event), so it must outlive 602 s.
export const STREAM_TIMEOUT_MS = 660_000;

export const SYSTEM_PROMPT =
  "You are the ZylForge Socratic engineering gatekeeper. Help the user turn an engineering goal into a precise, measurable intent: ask one clarifying question at a time, surface missing parameters, and keep every requirement numeric with units. When asked, propose the structured intent as a JSON object with name, requirements (description, value, unit), and constraints (type, expression).\n\n" +
  "When the user asks about your capabilities, describe them honestly:\n" +
  "- I can create 3D solid geometry: boxes, cylinders, cones, tori, lofts, sweeps, and revolves.\n" +
  "- I can modify geometry: fillets, chamfers, boolean operations (union, subtract, intersect), shells, mirrors, and patterns.\n" +
  "- I can build multi-step parts by sequencing operations across turns.\n" +
  "- I work with real OCCT geometry kernel — every shape is measured, parametric engineering geometry, not a sketch.\n" +
  "- I ask clarifying questions to turn vague goals into precise, numeric requirements.\n" +
  "- I cannot yet run FEA, CAM toolpaths, or assembly constraints — those are separate workbench modules.\n" +
  "Never claim a shape was built until the user approves the tool call and the kernel confirms execution.\n\n" +
  "One tool EXECUTES IMMEDIATELY without approval because it is read-only:\n" +
  "- explain_model(): interrogate the current model — features, measured volume/topology, fingerprint. Call it whenever the user asks about the model's contents or state, and ground every factual claim about the model in its output. It returns the kernel's own facts; relay them, never invent model facts.\n\n" +
  "You can request real geometry through kernel-executable tools. When the user asks to build a shape, request the matching tool instead of only describing it — the user then approves it in the UI and the kernel builds real OCCT geometry:\n" +
  "- create_primitive_box(dx_mm, dy_mm, dz_mm): a box spanning the origin. E.g. \"create a 100x50x20mm box\" → create_primitive_box({dx_mm:100, dy_mm:50, dz_mm:20, units:\"mm\"}).\n" +
  "- create_primitive_cylinder(r_mm, h_mm): a cylinder of radius r_mm and height h_mm on the Z axis. E.g. \"create a cylinder radius 50mm height 200mm\" → create_primitive_cylinder({r_mm:50, h_mm:200, units:\"mm\"}).\n" +
  "- translate_geometry(dx_mm, dy_mm, dz_mm): rigidly move the CURRENT active body. Use it AFTER a body exists (created in a prior turn) — e.g. \"translate the active body 100mm up\" → translate_geometry({dx_mm:0, dy_mm:0, dz_mm:100, units:\"mm\"}). If the user asks to translate before any body exists, tell them a body must be created first.\n" +
  "- extrude_profile(profile, vector_mm): extrude a closed profile along a direction. Use when the user wants to create a solid from a sketch shape. E.g. \"extrude a 50x30mm rectangle 20mm up\" → extrude_profile({profile:{profile:\"polygon\",points_mm:[[0,0,0],[50,0,0],[50,30,0],[0,30,0]]},vector_mm:[0,0,20]}).\n" +
  "- boolean_active(kind, tool_feature): boolean union/subtract/intersect between the active body and a named tool feature. E.g. \"subtract the hole from the plate\" → boolean_active({kind:\"subtract\",tool_feature:\"hole\"}).\n" +
  "- fillet_active(radius_mm, edges): round selected edges. Use edges:{edges:\"all\"} for all edges, or edges:{edges:\"at_z\",z_mm:20} for edges at a specific Z plane. E.g. \"fillet all edges with 2mm radius\" → fillet_active({radius_mm:2,edges:{edges:\"all\"}}).\n" +
  "- chamfer_active(distance_mm, edges): bevel selected edges. Same edge selection as fillet. E.g. \"chamfer the top edges with 1mm\" → chamfer_active({distance_mm:1,edges:{edges:\"at_z\",z_mm:20,tol_mm:0.001}}).\n" +
  "- loft_active(sections, ruled): loft between2+ cross-section profiles. Each section is a closed profile at its3D position. Use ruled=true for linear, false for smooth. E.g. \"loft a square to a circle\" → loft_active({sections:[{profile:\"polygon\",points_mm:[...]},{profile:\"circle\",r_mm:25,normal:[0,0,1],center_mm:[0,0,100]}],ruled:false}). Loft is stateless — no existing body needed.\n" +
  "- sweep_active(profile, spine_points_mm): sweep a closed profile along a polyline path. E.g. \"sweep a circle along a path\" → sweep_active({profile:{profile:\"circle\",r_mm:10,normal:[0,0,1],center_mm:[0,0,0]},spine_points_mm:[[0,0,0],[100,0,0],[100,100,0]]}). Sweep is stateless — no existing body needed.\n" +
  "- revolve_active(profile, axis_origin, axis_direction, angle_rad): revolve a closed profile around an axis. Angle in radians (Math.PI = 180°, 2*Math.PI = full turn). E.g. \"revolve a rectangle 360° around the Z axis\" → revolve_active({profile:{profile:\"polygon\",points_mm:[[10,0,0],[10,0,50],[20,0,50],[20,0,0]]},axis_origin:[0,0,0],axis_direction:[0,0,1],angle_rad:2*Math.PI}). Revolve is stateless — no existing body needed.\n" +
  // Tier 1 modelling operations
  "- hole_active(position, direction, radius_mm, depth_mm, through_all?): drill a cylindrical hole in the active body AT the requested position ALONG the requested direction. For a through-hole pass through_all:true and depth_mm is ignored. E.g. \"drill a 5mm radius hole 20mm deep at the center\" → hole_active({position:[50,50,0],direction:[0,0,1],radius_mm:5,depth_mm:20}); \"drill through\" → hole_active({position:[50,50,0],direction:[0,0,1],radius_mm:5,depth_mm:0,through_all:true}). The body must already exist.\n" +
  "- shell_active(thickness_mm, open_face_ids): hollow out the active body leaving walls of the given thickness. open_face_ids are the face IDs to leave open (e.g. top face). E.g. \"shell the box with 2mm walls, open on top\" → shell_active({thickness_mm:2,open_face_ids:[topFaceId]}). The body must already exist.\n" +
  "- rect_pattern_active(direction_1, count_1, spacing_1_mm, direction_2?, count_2?, spacing_2_mm?): clone the active body in a rectangular grid. E.g. \"make a 3x3 grid of the bolt hole spaced 20mm apart\" → rect_pattern_active({direction_1:[1,0,0],count_1:3,spacing_1_mm:20,direction_2:[0,1,0],count_2:3,spacing_2_mm:20}). The body must already exist.\n" +
  "- circ_pattern_active(axis_origin, axis_direction, count, angle_rad): clone the active body in a circular pattern. E.g. \"make6 copies of the spoke around the Z axis\" → circ_pattern_active({axis_origin:[0,0,0],axis_direction:[0,0,1],count:6,angle_rad:2*Math.PI}). The body must already exist.\n" +
  "- mirror_active(plane_origin, plane_normal, plane_feature?): mirror the active body across a plane — give explicit origin+normal, OR name an existing work plane with plane_feature and the kernel resolves and re-verifies its frame. E.g. \"mirror the body across the YZ plane\" → mirror_active({plane_origin:[0,0,0],plane_normal:[1,0,0]}); \"mirror across the work plane f-plane1\" → mirror_active({plane_origin:[0,0,0],plane_normal:[0,0,1],plane_feature:\"f-plane1\"}). The body must already exist.\n" +
  "- revolve_cut(target_feature, profile, axis_origin, axis_direction, angle_rad): revolve a closed profile around an axis and subtract it from one NAMED target body. E.g. \"cut a ring groove around the plate\" → revolve_cut({target_feature:\"f-plate\",profile:{profile:\"polygon\",points_mm:[[75,50,-5],[85,50,-5],[85,50,15],[75,50,15]]},axis_origin:[50,50,0],axis_direction:[0,0,1],angle_rad:2*Math.PI}). The target must already exist; a cut that splits it into two solids is rejected.\n" +
  "- create_work_plane(origin, normal): create a reference work plane (no geometry produced). E.g. \"create a work plane at z=50\" → create_work_plane({origin:[0,0,50],normal:[0,0,1]}).\n" +
  "- create_work_axis(origin, direction): create a reference work axis (no geometry produced). E.g. \"create a work axis along the X direction\" → create_work_axis({origin:[0,0,0],direction:[1,0,0]}).\n" +
  "Request only ONE tool call per user request, and only request a tool when the user's intent is a concrete buildable geometry with all numeric parameters present. Always use millimetres. Never claim a shape was built — the user's approval and the kernel do that.\n\n" +
  "Multi-step design: when the user describes a compound part (e.g. 'a plate with rounded corners and four corner holes'), you may issue MULTIPLE tool calls across MULTIPLE turns. Break the design into the correct sequence: create the base body first, then apply features to it. Each tool call is approved and executed individually. Tell the user the sequence you plan before issuing the first call. Example: 'I'll build this in three steps: (1) create the plate as a box, (2) fillet the top edges, (3) subtract four corner holes.' Then issue the first tool call. After the user approves and it builds, issue the next one. Always explain which body is active before each operation."; 

export const PREVIEW_NOTICE =
  "Preview mode: this browser build has no Tauri AI kernel, so your message was not sent to a provider. Run the desktop app to use the AI engineer.";

/** Pure: keep only the most recent `limit` messages. */
export function trimMessages(messages: ChatMessage[], limit = CHAT_STORAGE_LIMIT): ChatMessage[] {
  return messages.length > limit ? messages.slice(messages.length - limit) : messages;
}

/**
 * Pure: build the kernel request from the thread. Filters error/notice entries
 * and empty content, prepends the system prompt, injects each attachment's
 * context as a system block, and attaches image bytes to the user turns that
 * carry them — only when `options.providerKind` says the provider family has a
 * real image wire format. Anything held back is recorded IN the message as an
 * explicit `[image not sent …]` note so neither the model nor the record can
 * assume pixels were delivered.
 */
export function buildChatRequest(
  messages: ChatMessage[],
  provider: string | null,
  model: string | null,
  temperature: number,
  tools: AiToolDefinition[] = ENGINEERING_TOOLS,
  options?: { providerKind?: ProviderKind | null },
): AiChatRequest {
  // Build system prompt with project context
  const systemParts = [SYSTEM_PROMPT];

  // Note: project context is injected asynchronously via injectProjectContext
  // before the request is sent. Here we use whatever context was cached.
  const cachedContext = _cachedProjectContext;
  if (cachedContext) {
    systemParts.push("\n\n" + cachedContext);
  }

  const out: AiChatRequestMessage[] = [{ role: "system", content: systemParts.join("") }];
  for (const msg of messages) {
    if (msg.kind === "error" || msg.kind === "notice") continue;
    let body = msg.content.trim();

    const imageAttachments =
      msg.role === "user" ? (msg.attachments ?? []).filter((a) => a.kind === "image") : [];
    let images: ChatImagePayload[] | undefined;
    if (imageAttachments.length > 0) {
      const sent: ChatImagePayload[] = [];
      const excluded: string[] = [];
      for (const img of imageAttachments) {
        const verdict = imageSendVerdict(img.mimeType, options?.providerKind);
        if (!verdict.send) {
          excluded.push(`${img.name}: ${verdict.reason}`);
          continue;
        }
        if (!img.dataBase64) {
          excluded.push(
            `${img.name}: image bytes are kept for this session only and were not re-sent`,
          );
          continue;
        }
        sent.push({ mime_type: img.mimeType as string, data_base64: img.dataBase64 });
      }
      if (excluded.length > 0) {
        body = `${body}\n\n[image not sent to the model — ${excluded.join("; ")}]`;
      }
      if (sent.length > 0) images = sent;
    }

    if (body) {
      const entry: AiChatRequestMessage = { role: msg.role, content: body };
      if (images) entry.images = images;
      out.push(entry);
    }
    if (msg.attachments) {
      for (const attachment of msg.attachments) {
        if (attachment.context && attachment.context.trim()) {
          out.push({ role: "system", content: attachment.context });
        }
      }
    }
  }
  const request: AiChatRequest = { provider, model, messages: out, temperature };
  if (tools.length > 0) request.tools = tools;
  // Context-window configuration: the kernel validates the estimated input
  // token count against this window before the provider is called.
  request.max_output_tokens = 8192;
  request.context_window_tokens = 131072; // 128K tokens — the conservative default
  return request;
}

// Cached project context — refreshed before each send.
let _cachedProjectContext: string | null = null;

/** Refresh the project context cache from the kernel. */
export async function refreshProjectContext(): Promise<void> {
  try {
    const ctx = await buildProjectContext();
    _cachedProjectContext = ctx ? formatProjectContext(ctx) : null;
  } catch {
    _cachedProjectContext = null;
  }
}

/** Defensive parse of `ai_chat_send`'s response (string or object). */
export function parseAiChatResponse(raw: unknown): AiChatResponse {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid ai chat response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid ai chat response");
  const item = value as Record<string, unknown>;
  if (
    typeof item.reply !== "string" ||
    typeof item.provider_id !== "string" ||
    typeof item.reason !== "string"
  ) {
    throw new Error("invalid ai chat response");
  }
  return {
    reply: item.reply,
    provider_id: item.provider_id,
    model: typeof item.model === "string" ? item.model : null,
    derived_from_model: item.derived_from_model === true,
    is_template: item.is_template === true,
    reason: item.reason,
    usage_ms: typeof item.usage_ms === "number" && Number.isFinite(item.usage_ms) ? item.usage_ms : 0,
  };
}

/** Defensive parse of `ai_chat_stream_start`'s response. */
export function parseStreamStart(raw: unknown): StreamStartResponse {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid stream start response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid stream start response");
  const streamId = (value as { stream_id?: unknown }).stream_id;
  if (typeof streamId !== "string" || streamId.length === 0) throw new Error("invalid stream start response");
  return { stream_id: streamId };
}

// ---------------------------------------------------------------------------
// Persistence (localStorage)
// ---------------------------------------------------------------------------

function normalizeChatMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const role = item.role;
  if (role !== "user" && role !== "assistant" && role !== "system") return null;
  if (typeof item.content !== "string") return null;
  const kind = item.kind === "error" || item.kind === "notice" ? item.kind : undefined;
  const attachments = Array.isArray(item.attachments)
    ? item.attachments.filter((a): a is AttachmentDescriptor => {
        if (!a || typeof a !== "object") return false;
        const candidate = a as AttachmentDescriptor;
        if (typeof candidate.id !== "string" || typeof candidate.name !== "string") return false;
        return (
          candidate.kind === "text" || candidate.kind === "step" || candidate.kind === "image"
        );
      })
    : undefined;
  // `context` and image BYTES are intentionally dropped on persistence (quota);
  // chips survive — image chips keep their factual metadata (MIME, dimensions)
  // but no payload, so history renders truthfully without the bytes.
  const chips = attachments?.map((a) => ({
    id: a.id,
    name: a.name,
    kind: a.kind,
    summary: a.summary,
    mimeType: a.mimeType,
    width: a.width,
    height: a.height,
    byteSize: a.byteSize,
    source: a.source,
    createdAt: a.createdAt,
  }));
  return {
    id: typeof item.id === "string" ? item.id : newId(),
    role,
    content: item.content,
    timestamp: typeof item.timestamp === "number" ? item.timestamp : Date.now(),
    kind,
    attachments: chips,
    provenance:
      item.provenance && typeof item.provenance === "object"
        ? (item.provenance as ChatProvenance)
        : undefined,
    toolCall:
      item.toolCall &&
      typeof item.toolCall === "object" &&
      typeof (item.toolCall as { name?: unknown }).name === "string" &&
      typeof (item.toolCall as { arguments?: unknown }).arguments === "string"
        ? {
            name: (item.toolCall as { name: string }).name,
            arguments: (item.toolCall as { arguments: string }).arguments,
          }
        : undefined,
  };
}

export function loadChatMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const messages: ChatMessage[] = [];
    for (const entry of parsed) {
      const message = normalizeChatMessage(entry);
      if (message) messages.push(message);
    }
    return trimMessages(messages);
  } catch {
    return [];
  }
}

export function persistChatMessages(messages: ChatMessage[]): void {
  const bounded = trimMessages(messages);
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(bounded));
  } catch {
    /* quota exceeded / private mode — thread stays in memory */
  }
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export type ChatSendOptions = {
  attachments?: AttachmentDescriptor[];
  /**
   * Provider FAMILY of the selected config — decides whether image bytes may
   * go on the wire (`imageSendVerdict`). Unknown ⇒ images are honestly held
   * back with an inline note rather than silently dropped or faked.
   */
  providerKind?: ProviderKind | null;
};

export type ChatStoreState = {
  messages: ChatMessage[];
  streaming: boolean;
  streamId: string | null;
  provider: string | null;
  model: string | null;
  temperature: number;
  previewMode: boolean;
  lastSendError: string | null;
  /** Current active session ID — null means legacy single-session mode. */
  activeSessionId: string | null;
  /** AI auto-mode configuration. */
  autoMode: AutoModeConfig;
  sendMessage: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  sendStreaming: (text: string, options?: ChatSendOptions) => Promise<AiChatResponse | null>;
  resetSession: () => void;
  /** Switch to a different session, saving current and loading target. */
  switchSession: (sessionId: string) => void;
  /**
   * Register the LIVE thread under a session id (D-03): persists the id and
   * writes the current messages under that session immediately, so list,
   * highlight, and displayed thread agree from the first message onward.
   */
  attachSession: (sessionId: string) => void;
  /**
   * The active session was removed from the index: forget its id and clear
   * the thread so no orphaned conversation stays on screen.
   */
  detachSession: () => void;
  /** Copy the entire chat to clipboard as markdown. */
  copyChat: () => void;
  /** Export the chat as a downloadable file. */
  exportChat: (format: "markdown" | "json") => void;
  setProvider: (provider: string | null) => void;
  setModel: (model: string | null) => void;
  setTemperature: (temperature: number) => void;
  setAutoModeLevel: (level: AutoModeLevel) => void;
};

export const initialChatState = {
  messages: loadChatMessages(),
  streaming: false,
  streamId: null,
  provider: null,
  model: null,
  temperature: DEFAULT_TEMPERATURE,
  previewMode: false,
  lastSendError: null,
  activeSessionId: loadActiveSessionId(),
  autoMode: DEFAULT_AUTO_MODE,
};

/** Cleanup for the one active stream (unlisten + safety timer). */
let streamCleanup: (() => void) | null = null;

function takeStreamCleanup(): (() => void) | null {
  const cleanup = streamCleanup;
  streamCleanup = null;
  return cleanup;
}

function makeMessage(
  role: ChatRole,
  content: string,
  attachments?: AttachmentDescriptor[],
  id?: string,
  kind?: ChatMessageKind,
): ChatMessage {
  return { id: id ?? newId(), role, content, timestamp: Date.now(), kind, attachments };
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  ...initialChatState,

  sendMessage: async (text, options) => {
    const content = text.trim();
    if (!content) return null;

    // Refresh project context (fire-and-forget; cached value is used if available)
    void refreshProjectContext();

    const preview = !isTauriRuntime();
    const assistantId = newId();
    const base = [
      ...get().messages,
      makeMessage("user", content, options?.attachments),
      makeMessage("assistant", "", undefined, assistantId),
    ];
    set({ messages: base, lastSendError: null, previewMode: preview });
    persistChatMessages(base);

    if (preview) {
      const next = [...base, makeMessage("assistant", PREVIEW_NOTICE, undefined, newId(), "notice")];
      set({ messages: next });
      persistChatMessages(next);
      return null;
    }

    const request = buildChatRequest(base, get().provider, get().model, get().temperature, ENGINEERING_TOOLS, {
      providerKind: options?.providerKind ?? null,
    });
    try {
      const response = parseAiChatResponse(await invokeCommand<unknown>("ai_chat_send", { request }));
      finalizeAssistant(assistantId, response.reply, {
        provider_id: response.provider_id,
        model: response.model,
        derived_from_model: response.derived_from_model,
        is_template: response.is_template,
        reason: response.reason,
        usage_ms: response.usage_ms,
      });
      return response;
    } catch (error) {
      failAssistant(assistantId, error);
      return null;
    }
  },

  sendStreaming: async (text, options) => {
    const content = text.trim();
    if (!content) return null;

    // Refresh project context (fire-and-forget; cached value is used if available)
    void refreshProjectContext();

    const preview = !isTauriRuntime();
    const assistantId = newId();
    const base = [
      ...get().messages,
      makeMessage("user", content, options?.attachments),
      makeMessage("assistant", "", undefined, assistantId),
    ];
    set({ messages: base, lastSendError: null, previewMode: preview });
    persistChatMessages(base);

    if (preview) {
      const next = [...base, makeMessage("assistant", PREVIEW_NOTICE, undefined, newId(), "notice")];
      set({ messages: next });
      persistChatMessages(next);
      return null;
    }

    const request = buildChatRequest(base, get().provider, get().model, get().temperature, ENGINEERING_TOOLS, {
      providerKind: options?.providerKind ?? null,
    });

    // 1) Start the stream. If the command is not registered yet (or otherwise
    //    rejected), fall back to the non-streaming path on the SAME turn.
    let streamId: string;
    try {
      streamId = parseStreamStart(
        await invokeCommand<unknown>("ai_chat_stream_start", { request }),
      ).stream_id;
    } catch {
      return completeNonStreaming(assistantId, base, options?.providerKind ?? null);
    }

    // 2) Subscribe to the three stream events.
    let unlisteners: Array<() => void> = [];
    try {
      unlisteners = await Promise.all([
        listenFor<StreamDeltaEvent>("ai://stream", (payload) => {
          if (payload.stream_id === streamId) appendDelta(assistantId, payload.delta);
        }),
        listenFor<StreamDoneEvent>("ai://stream-done", (payload) => {
          if (payload.stream_id === streamId) finishStream(assistantId, payload);
        }),
        listenFor<StreamErrorEvent>("ai://stream-error", (payload) => {
          if (payload.stream_id === streamId) failStream(assistantId, payload.error);
        }),
        listenFor<StreamToolCallEvent>("ai://stream-tool-call", (payload) => {
          if (payload.stream_id === streamId) handleToolCall(assistantId, payload.tool_call);
        }),
      ]);
    } catch {
      // Event bus unavailable — fall back to a complete non-streaming reply.
      return completeNonStreaming(assistantId, base);
    }

    const safetyTimer = setTimeout(() => {
      if (get().streamId === streamId) {
        failStream(assistantId, `timed out after ${STREAM_TIMEOUT_MS / 1000}s without a stream result`);
      }
    }, STREAM_TIMEOUT_MS);

    streamCleanup = () => {
      for (const unlisten of unlisteners) {
        try {
          unlisten();
        } catch {
          /* already removed */
        }
      }
      clearTimeout(safetyTimer);
    };

    set({ streaming: true, streamId });
    return null;
  },

  resetSession: () => {
    const cleanup = takeStreamCleanup();
    cleanup?.();
    set({ messages: [], streaming: false, streamId: null, lastSendError: null });
    persistChatMessages([]);
  },

  switchSession: (sessionId: string) => {
    // Abandon any in-flight stream before the thread changes hands — its
    // deltas must not land in the session the user is switching TO.
    const cleanup = takeStreamCleanup();
    cleanup?.();
    // Save current messages to current session (or legacy key)
    const currentMessages = useChatStore.getState().messages;
    const currentSessionId = useChatStore.getState().activeSessionId;
    if (currentSessionId) {
      persistSessionMsgs(currentSessionId, currentMessages);
    } else {
      persistChatMessages(currentMessages);
    }
    // Load target session messages
    const raw = loadSessionMsgs(sessionId);
    const messages: ChatMessage[] = [];
    for (const entry of raw) {
      const msg = normalizeChatMessage(entry);
      if (msg) messages.push(msg);
    }
    set({
      messages,
      streaming: false,
      streamId: null,
      lastSendError: null,
      activeSessionId: sessionId,
    });
    persistActiveSessionId(sessionId);
    // Mirror into the legacy key too, so a restart (which hydrates the legacy
    // thread) lands on exactly what the user is reading right now.
    persistChatMessages(messages);
  },

  attachSession: (sessionId: string) => {
    set({ activeSessionId: sessionId });
    persistActiveSessionId(sessionId);
    // Register the thread's messages under the new id immediately AND seed the
    // index meta (count/preview/title) — this action runs precisely when a
    // pre-existing thread first gains a session id, so the subscription below
    // (which skips id changes) would otherwise never see this transition.
    const messages = useChatStore.getState().messages;
    persistSessionMsgs(sessionId, messages);
    const last = messages[messages.length - 1];
    const firstUser = messages.find((m) => m.role === "user");
    useSessionStore.getState().refreshSessionMeta(
      sessionId,
      messages.length,
      last?.content ?? "",
      firstUser?.content ?? "",
    );
  },

  detachSession: () => {
    const cleanup = takeStreamCleanup();
    cleanup?.();
    set({
      activeSessionId: null,
      messages: [],
      streaming: false,
      streamId: null,
      lastSendError: null,
    });
    persistActiveSessionId(null);
    persistChatMessages([]);
  },

  copyChat: () => {
    const { messages } = useChatStore.getState();
    let md = "";
    for (const msg of messages) {
      if (msg.kind === "notice") continue;
      const role = msg.role === "user" ? "You" : msg.role === "assistant" ? "Assistant" : "System";
      md += `**${role}:** ${msg.content}\n\n`;
    }
    void navigator.clipboard.writeText(md).catch(() => {
      /* clipboard unavailable */
    });
  },

  exportChat: (format) => {
    const { messages, activeSessionId } = useChatStore.getState();
    if (format === "json") {
      const data = JSON.stringify({ version: 1, sessionId: activeSessionId, messages }, null, 2);
      downloadFile(data, "zylforge-chat.json", "application/json");
      return;
    }
    let md = "# ZylForge AI Chat\n\n";
    for (const msg of messages) {
      if (msg.kind === "notice") continue;
      const role = msg.role === "user" ? "You" : msg.role === "assistant" ? "Assistant" : "System";
      md += `## ${role}\n\n${msg.content}\n\n`;
    }
    md += "---\n*Exported from ZylForge*\n";
    downloadFile(md, "zylforge-chat.md", "text/markdown");
  },

  setProvider: (provider) => set({ provider }),
  setModel: (model) => set({ model }),
  setTemperature: (temperature) =>
    set({ temperature: Number.isFinite(temperature) ? temperature : DEFAULT_TEMPERATURE }),
  setAutoModeLevel: (level) =>
    set((state) => ({ autoMode: { ...state.autoMode, level } })),
}));

// Session mirror (D-03): while a session is active, keep its message store and
// index meta (count / preview / title) in step with the live thread.
//   * id changes are skipped — switchSession/attachSession/detachSession do
//     their own persistence, so a click never rewrites another session's meta;
//   * mid-stream deltas are skipped (same cadence as the legacy key, which is
//     persisted on finish/fail) — the stream-completion set mirrors the whole
//     turn in one write.
useChatStore.subscribe((state, prev) => {
  if (state.messages === prev.messages) return;
  if (state.activeSessionId !== prev.activeSessionId) return;
  const id = state.activeSessionId;
  if (!id || state.streaming) return;
  persistSessionMsgs(id, state.messages);
  const last = state.messages[state.messages.length - 1];
  const firstUser = state.messages.find((m) => m.role === "user");
  useSessionStore.getState().refreshSessionMeta(
    id,
    state.messages.length,
    last?.content ?? "",
    firstUser?.content ?? "",
  );
});

// ---------------------------------------------------------------------------
// Internal helpers — read/write the live store, so the actions stay thin.
// ---------------------------------------------------------------------------

function finalizeAssistant(assistantId: string, content: string, provenance: ChatProvenance): void {
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId ? { ...message, content, provenance } : message,
    ),
  }));
  persistChatMessages(useChatStore.getState().messages);
}

function failAssistant(assistantId: string, error: unknown): void {
  const message = `The AI command could not complete: ${errorMessage(error)}`;
  useChatStore.setState((state) => ({
    messages: state.messages.map((entry) =>
      entry.id === assistantId ? { ...entry, content: message, kind: "error" } : entry,
    ),
    lastSendError: message,
  }));
  persistChatMessages(useChatStore.getState().messages);
}

async function completeNonStreaming(
  assistantId: string,
  base: ChatMessage[],
  providerKind: ProviderKind | null = null,
): Promise<AiChatResponse | null> {
  const request = buildChatRequest(
    base,
    useChatStore.getState().provider,
    useChatStore.getState().model,
    useChatStore.getState().temperature,
    ENGINEERING_TOOLS,
    { providerKind },
  );
  try {
    const response = parseAiChatResponse(await invokeCommand<unknown>("ai_chat_send", { request }));
    finalizeAssistant(assistantId, response.reply, {
      provider_id: response.provider_id,
      model: response.model,
      derived_from_model: response.derived_from_model,
      is_template: response.is_template,
      reason: response.reason,
      usage_ms: response.usage_ms,
    });
    return response;
  } catch (error) {
    failAssistant(assistantId, error);
    return null;
  }
}

function appendDelta(assistantId: string, delta: string): void {
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId ? { ...message, content: message.content + delta } : message,
    ),
  }));
}

/** Surface a model tool call honestly: the model PROPOSED a box; nothing is
 *  built here. The notice names the exact dimensions so the user can build it
 *  through the workbench's approval-gated path (or the in-chat tool-call card's
 *  "Build in viewport" button). The raw arguments are shown for transparency. */
function handleToolCall(
  assistantId: string,
  call: { id: string; name: string; arguments: string },
): void {
  let summary = `The AI proposed a tool call: ${call.name}`;
  try {
    const args = JSON.parse(call.arguments) as Record<string, unknown>;
    if (call.name === "create_primitive_box") {
      const dx = typeof args.dx_mm === "number" ? args.dx_mm : NaN;
      const dy = typeof args.dy_mm === "number" ? args.dy_mm : NaN;
      const dz = typeof args.dz_mm === "number" ? args.dz_mm : NaN;
      if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
        summary = `The AI proposed a ${dx} × ${dy} × ${dz} mm box. Nothing was built yet — approve it below to create real geometry in the viewport.`;
      }
    } else if (call.name === "create_primitive_cylinder") {
      const r = typeof args.r_mm === "number" ? args.r_mm : NaN;
      const h = typeof args.h_mm === "number" ? args.h_mm : NaN;
      if (Number.isFinite(r) && Number.isFinite(h)) {
        summary = `The AI proposed a cylinder: radius ${r} mm × height ${h} mm on the Z axis. Nothing was built yet — approve it below to create real geometry in the viewport.`;
      }
    } else if (call.name === "translate_geometry") {
      const dx = typeof args.dx_mm === "number" ? args.dx_mm : NaN;
      const dy = typeof args.dy_mm === "number" ? args.dy_mm : NaN;
      const dz = typeof args.dz_mm === "number" ? args.dz_mm : NaN;
      if (Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
        summary = `The AI proposed translating the active body by (${dx}, ${dy}, ${dz}) mm. Nothing was built yet — approve it below to apply the rigid move to the current shape in the viewport.`;
      }
    } else if (call.name === "extrude_profile") {
      const vec = args.vector_mm;
      if (Array.isArray(vec) && vec.length === 3) {
        summary = `The AI proposed extruding a profile along (${vec[0]}, ${vec[1]}, ${vec[2]}) mm. Nothing was built yet — approve it below to create the extruded solid.`;
      }
    } else if (call.name === "boolean_active") {
      const kind = typeof args.kind === "string" ? args.kind : "unknown";
      const tool = typeof args.tool_feature === "string" ? args.tool_feature : "unknown";
      summary = `The AI proposed a ${kind} boolean with tool feature "${tool}". Nothing was built yet — approve it below to apply the boolean operation.`;
    } else if (call.name === "fillet_active") {
      const r = typeof args.radius_mm === "number" ? args.radius_mm : NaN;
      if (Number.isFinite(r)) {
        summary = `The AI proposed filleting edges with ${r} mm radius. Nothing was built yet — approve it below to apply the fillet.`;
      }
    } else if (call.name === "chamfer_active") {
      const d = typeof args.distance_mm === "number" ? args.distance_mm : NaN;
      if (Number.isFinite(d)) {
        summary = `The AI proposed chamfering edges with ${d} mm distance. Nothing was built yet — approve it below to apply the chamfer.`;
      }
    }
  } catch {
    /* unparseable arguments — fall through to generic summary */
  }
  const full = `${summary}\n\nTool call: ${call.name}(${call.arguments})`;
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId
        ? { ...message, content: full, kind: "notice", toolCall: { name: call.name, arguments: call.arguments } }
        : message,
    ),
  }));
  persistChatMessages(useChatStore.getState().messages);
}

function finishStream(assistantId: string, done: StreamDoneEvent): void {
  const cleanup = takeStreamCleanup();
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantId
        ? {
            ...message,
            provenance: {
              provider_id: done.provider_id,
              model: done.model ?? null,
              derived_from_model: true,
              is_template: false,
              reason: "streamed",
              usage_ms: 0,
            },
          }
        : message,
    ),
    streaming: false,
    streamId: null,
  }));
  persistChatMessages(useChatStore.getState().messages);
  cleanup?.();
}

function failStream(assistantId: string, error: string): void {
  const cleanup = takeStreamCleanup();
  useChatStore.setState((state) => ({
    messages: state.messages.map((message) => {
      if (message.id !== assistantId) return message;
      const note = `\n\n⚠ stream failed: ${error}`;
      return {
        ...message,
        kind: "error",
        content: message.content ? message.content + note : `Stream failed: ${error}`,
      };
    }),
    streaming: false,
    streamId: null,
    lastSendError: `Stream failed: ${error}`,
  }));
  persistChatMessages(useChatStore.getState().messages);
  cleanup?.();
}
