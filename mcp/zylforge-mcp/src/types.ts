/**
 * TypeScript mirrors of the ZylForge kernel's serialized data shapes.
 *
 * These types are faithful to the Rust definitions so that any JSON the MCP emits
 * (especially a `PlannedOperation`) deserializes verbatim on the native side:
 *   - `PlannedOperation`  → `zylforge_kernel::plan::PlannedOperation`
 *     (serde `#[serde(tag = "op", rename_all = "snake_case")]`)
 *   - `ProfileValue`      → `zylforge_kernel::model::ProfileValue` (tag `profile`)
 *   - `EdgeSetValue`      → `zylforge_kernel::model::EdgeSetValue` (tag `edges`)
 *   - `BooleanKind`       → `zylforge_kernel::model::BooleanKind`
 *   - FEA / CAM / measurement / release structs → their `crates/kernel` counterparts.
 *
 * Nothing here executes geometry. These are pure data contracts.
 */

/** A 3D vector / point in millimetres unless a field says otherwise. */
export type Vec3 = [number, number, number];
/** A 2D point in millimetres (CAM boundaries / drill positions). */
export type Vec2 = [number, number];

// ---------------------------------------------------------------------------
// Modelling — sketch profiles, edge sets, boolean kinds
// ---------------------------------------------------------------------------

/** A closed planar sketch profile, as authored. Serde tag = "profile". */
export type ProfileValue =
  | { profile: "polygon"; points_mm: Vec3[] }
  | { profile: "circle"; r_mm: number; normal: Vec3; center_mm: Vec3 }
  | {
      profile: "ellipse";
      a_mm: number;
      b_mm: number;
      normal: Vec3;
      center_mm: Vec3;
    }
  | {
      profile: "spline";
      control_points_mm: Vec3[];
      degree: number;
      knots: number[];
      weights: number[];
    };

/** Which edges an operation applies to, as authored. Serde tag = "edges". */
export type EdgeSetValue =
  | { edges: "all" }
  | { edges: "at_z"; z_mm: number; tol_mm: number };

/** Which boolean an operation performs. */
export type BooleanKind = "union" | "subtract" | "intersect";

/**
 * A concrete, executable kernel operation with fully resolved parameters.
 *
 * The `op` discriminant and every field name match `PlannedOperation`'s serde
 * representation exactly. The MCP builds this object and hands it back to a human
 * to approve in-app; the kernel re-validates and re-hashes it at the trust
 * boundary. The MCP never executes it.
 */
/**
 * A face reference for an assembly mate.
 *
 * Mirrors the kernel's `FaceRef`: `component` is a `ComponentId` newtype, which
 * serde serializes as its inner string; `face_key` is the stable geometric
 * identity and may be absent on same-session references.
 */
export interface AssemblyFaceRef {
  component: string;
  face_id: number;
  face_key?: string | null;
  /**
   * Unit face normal in the component's local frame, when known. The kernel
   * binds it into the approval hash (an orientation mate without a normal
   * solves differently from one with it), so the canonical encoder must see
   * the same value the kernel will.
   */
  normal?: Vec3 | null;
}

/**
 * `zylforge_kernel::assembly::AssemblyModel` - the assembly document exactly as
 * the desktop app persists it.
 *
 * Typed loosely on purpose: the KERNEL is the authority on the assembly schema
 * (it deserializes strictly and refuses what it does not know), so this client
 * validates the envelope and passes the rest through instead of re-implementing
 * every mate variant as a schema that could drift.
 */
export interface AssemblyDocument {
  components: Array<{
    id: string;
    name: string;
    feature_id: string;
    transform: number[][];
    fixed: boolean;
    [key: string]: unknown;
  }>;
  constraints: Array<Record<string, unknown>>;
  sub_assemblies?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

/** Mirrors `zylforge_kernel::assembly::AssemblySolveState` (externally tagged,
 * like every Rust enum: a bare string or a one-key object). */
export type AssemblySolveState =
  | "FullyConstrained"
  | { UnderConstrained: { dof: number } }
  | "OverConstrained"
  | "Conflicting"
  | "NonConverged"
  | "Indeterminate";

/** Mirrors `zylforge_kernel::assembly::SolveResult`. */
export interface AssemblySolveResult {
  converged: boolean;
  iterations: number;
  max_residual_mm: number;
  max_rotational_residual_rad: number;
  dof: number;
  unsupported: string[];
  state: AssemblySolveState;
  rotational_dof: number;
  conflicted_constraints: number[];
  redundant_rows: number;
}

/**
 * Mirrors `zylforge_kernel::assembly::AssemblyDiagnostics` - one read-only
 * snapshot. `interference: null` always comes with an `interference_error`
 * reason; it is never a silent "no interference".
 */
export interface AssemblyDiagnostics {
  solve: AssemblySolveResult;
  conflict_set: number[];
  interference: { has_interference: boolean; pairs: Array<Record<string, unknown>> } | null;
  interference_error: string | null;
  mass_properties: Record<string, unknown>;
  mate_graph: Record<string, unknown>;
  /** Present only on the offline mock bridge - never on a kernel answer. */
  note?: string;
}

/** Request body for the daemon's read-only diagnostics endpoint. */
export interface AssemblyDiagnosticsRequest {
  assembly: AssemblyDocument;
  /** Measured volumes: component id -> [volume_mm3, local centroid]. */
  volumes?: Record<string, [number, Vec3]>;
  max_iterations?: number;
  tolerance_mm?: number;
}

export type PlannedOperation =
  | { op: "create_box"; dx_mm: number; dy_mm: number; dz_mm: number }
  | { op: "create_cylinder"; r_mm: number; h_mm: number }
  | { op: "translate_active"; dx_mm: number; dy_mm: number; dz_mm: number }
  | { op: "extrude_profile"; profile: ProfileValue; vector_mm: Vec3; plane_feature?: string }
  | {
      op: "cut_extrude";
      target_feature: string;
      profile: ProfileValue;
      vector_mm: Vec3;
      plane_feature?: string;
    }
  | { op: "boolean_active"; kind: BooleanKind; tool_feature: string }
  | { op: "fillet_active"; radius_mm: number; edges: EdgeSetValue }
  | { op: "chamfer_active"; distance_mm: number; edges: EdgeSetValue }
  | { op: "loft_active"; sections: ProfileValue[]; ruled: boolean }
  | { op: "sweep_active"; profile: ProfileValue; spine_points_mm: Vec3[] }
  | {
      op: "revolve_active";
      profile: ProfileValue;
      axis_origin: Vec3;
      axis_direction: Vec3;
      angle_rad: number;
    }
  | {
      op: "revolve_cut";
      target_feature: string;
      profile: ProfileValue;
      axis_origin: Vec3;
      axis_direction: Vec3;
      angle_rad: number;
    }
  | {
      op: "hole_active";
      position: Vec3;
      direction: Vec3;
      radius_mm: number;
      depth_mm: number;
      through_all?: boolean;
    }
  | { op: "shell_active"; thickness_mm: number; open_face_ids: number[] }
  | {
      op: "rect_pattern_active";
      direction_1: Vec3;
      count_1: number;
      spacing_1_mm: number;
      direction_2: Vec3 | null;
      count_2: number | null;
      spacing_2_mm: number | null;
    }
  | {
      op: "circ_pattern_active";
      axis_origin: Vec3;
      axis_direction: Vec3;
      count: number;
      angle_rad: number;
    }
  | { op: "mirror_active"; plane_origin: Vec3; plane_normal: Vec3; plane_feature?: string }
  | {
      op: "create_work_plane";
      origin: Vec3;
      normal: Vec3;
      offset_mm?: number;
      support_plane?: string;
    }
  | { op: "create_work_axis"; origin: Vec3; direction: Vec3 }
  | { op: "create_sphere"; r_mm: number }
  | { op: "create_cone"; r1_mm: number; r2_mm: number; h_mm: number }
  | { op: "create_torus"; r_major_mm: number; r_minor_mm: number }
  | { op: "scale_active"; factor: number }
  | { op: "rotate_active"; axis_origin: Vec3; axis_direction: Vec3; angle_rad: number }
  | { op: "offset_active"; offset_mm: number }
  | { op: "sew_active"; tolerance_mm: number }
  | { op: "clean_active" }
  | { op: "draft_angle"; face_ids: number[]; angle_rad: number; pull_direction: Vec3 }
  | { op: "create_wedge"; dx_mm: number; dy_mm: number; dz_mm: number }
  | {
      op: "create_naca_airfoil";
      thickness_pct: number;
      camber_pct: number;
      camber_position_pct: number;
      chord_mm: number;
      span_mm: number;
      points_per_surface: number;
    }
  | {
      op: "create_naca5_digit_airfoil";
      design_lift_coefficient: number;
      camber_position_pct: number;
      thickness_pct: number;
      chord_mm: number;
      span_mm: number;
      points_per_surface: number;
    }
  | {
      op: "create_wing";
      root_thickness_pct: number;
      root_camber_pct: number;
      root_camber_position_pct: number;
      root_chord_mm: number;
      tip_thickness_pct: number;
      tip_camber_pct: number;
      tip_camber_position_pct: number;
      tip_chord_mm: number;
      span_mm: number;
      points_per_surface: number;
      ruled: boolean;
    }
  | { op: "sweep_cut"; target_feature: string; profile: ProfileValue; spine_points_mm: Vec3[] }
  | { op: "loft_cut"; target_feature: string; sections: ProfileValue[]; ruled: boolean }
  | { op: "rib_active"; target_feature: string; profile: ProfileValue; vector_mm: Vec3 }
  | { op: "web_active"; target_feature: string; profiles: ProfileValue[]; vector_mm: Vec3 }
  | {
      op: "helical_thread";
      target_feature: string;
      radius_mm: number;
      pitch_mm: number;
      height_mm: number;
      ridge_depth_mm: number;
    }
  | {
      op: "split_body";
      target_feature: string;
      plane_origin: Vec3;
      plane_normal: Vec3;
    }
  | {
      op: "path_pattern_active";
      target_feature: string;
      path_points_mm: Vec3[];
    }
  | { op: "sweep_spline"; profile: ProfileValue; spine_points_mm: Vec3[] }
  | {
      op: "offset_face";
      plane_point_mm: Vec3;
      plane_normal_mm: Vec3;
      tol_mm: number;
      distance_mm: number;
    }
  | {
      op: "bspline_solid";
      u: number;
      v: number;
      u_periodic: boolean;
      points_mm: Vec3[];
    }
  | { op: "insert_component"; feature_id: string; placement?: number[][]; fixed?: boolean }
  | { op: "replace_component"; component_id: string; feature_id: string }
  | { op: "create_sub_assembly"; id: string; name: string; parent?: string | null; rigid?: boolean }
  | { op: "assign_component_to_sub_assembly"; component_id: string; group_id: string }
  | { op: "set_component_density"; component_id: string; density_kg_m3?: number | null }
  | { op: "rename_component_instance"; component_id: string; new_name: string }
  | { op: "remove_mate"; mate_index: number }
  | { op: "mate_coincident"; face_a: AssemblyFaceRef; face_b: AssemblyFaceRef }
  | { op: "mate_parallel"; face_a: AssemblyFaceRef; face_b: AssemblyFaceRef }
  | { op: "mate_perpendicular"; face_a: AssemblyFaceRef; face_b: AssemblyFaceRef }
  | {
      op: "mate_distance";
      face_a: AssemblyFaceRef;
      face_b: AssemblyFaceRef;
      distance_mm: number;
    }
  | {
      op: "mate_angle";
      face_a: AssemblyFaceRef;
      face_b: AssemblyFaceRef;
      angle_rad: number;
    }
  | { op: "mate_fixed"; component: string }
  | {
      op: "mate_lock";
      face_a: AssemblyFaceRef;
      face_b: AssemblyFaceRef;
      offset_mm: [number, number, number];
    }
  | { op: "mate_concentric"; face_a: AssemblyFaceRef; face_b: AssemblyFaceRef }
  | {
      op: "mate_symmetric";
      face_a: AssemblyFaceRef;
      face_b: AssemblyFaceRef;
      plane: AssemblyFaceRef;
    }
  | {
      op: "mate_width";
      tab_a: AssemblyFaceRef;
      tab_b: AssemblyFaceRef;
      center: AssemblyFaceRef;
    }
  | { op: "remove_component"; component_id: string };

/** Every kernel-executable `op` tag, in kernel order. */
export const PLANNED_OPERATION_TAGS: readonly PlannedOperation["op"][] = [
  "create_box",
  "create_cylinder",
  "translate_active",
  "extrude_profile",
  "cut_extrude",
  "boolean_active",
  "fillet_active",
  "chamfer_active",
  "loft_active",
  "sweep_active",
  "revolve_active",
  "revolve_cut",
  "hole_active",
  "shell_active",
  "rect_pattern_active",
  "circ_pattern_active",
  "mirror_active",
  "create_work_plane",
  "create_work_axis",
  "create_sphere",
  "create_cone",
  "create_torus",
  "scale_active",
  "rotate_active",
  "offset_active",
  "sew_active",
  "clean_active",
  "draft_angle",
  "create_wedge",
  "sweep_cut",
  "loft_cut",
  "rib_active",
  "web_active",
  "helical_thread",
  "split_body",
  "path_pattern_active",
  "sweep_spline",
  "offset_face",
  "bspline_solid",
  "create_naca_airfoil",
  "create_naca5_digit_airfoil",
  "create_wing",
  // Assembly operations (ASM-001/ASM-004) — kept in step with the daemon and
  // kernel by scripts/capability_drift_check.py.
  "insert_component",
  "replace_component",
  "create_sub_assembly",
  "assign_component_to_sub_assembly",
  "set_component_density",
  "rename_component_instance",
  "remove_mate",
  "mate_coincident",
  "mate_parallel",
  "mate_perpendicular",
  "mate_distance",
  "mate_angle",
  "mate_fixed",
  "mate_lock",
  "mate_concentric",
  "mate_symmetric",
  "mate_width",
  "remove_component",
] as const;

/** A summary of one persisted body in the stateful geometry document. */
export interface DocumentBodySummary {
  id: string;
  label: string;
  feature_id: string | null;
  topology_digest: string;
}

export interface GeometryDocumentSummary {
  bodies: DocumentBodySummary[];
  active_body_id: string | null;
  /** Present when the summary came from the mock bridge, never from the kernel. */
  note?: string;
}

// ---------------------------------------------------------------------------
// FEA
// ---------------------------------------------------------------------------

export interface FeaMaterial {
  name: string;
  elastic_modulus_pa: number;
  poisson_ratio: number;
  density_kg_m3: number;
  yield_strength_pa: number;
}

/** A material-library record: an FEA material plus its lookup id. */
export interface MaterialRecord extends FeaMaterial {
  id: string;
}

export interface FeaNode {
  id: number;
  x: number;
  y: number;
  z: number;
}

export interface FeaTetra4 {
  id: number;
  n0: number;
  n1: number;
  n2: number;
  n3: number;
}

export interface FeaMesh {
  nodes: FeaNode[];
  elements: FeaTetra4[];
}

/** Boundary condition. Serde tag = "type" (fixed | force | pressure). */
export type BoundaryCondition =
  | { type: "fixed"; node_ids: number[] }
  | { type: "force"; node_ids: number[]; fx: number; fy: number; fz: number }
  | { type: "pressure"; face_nodes: [number, number, number][]; pressure_pa: number };

export interface FeaSupportInfo {
  supported: boolean;
  geometry_type: string;
  available_materials: string[];
}

export interface FeaMeshRequest {
  geometry_type: string;
  /** [dx, dy, dz] in millimetres. */
  dimensions_mm: Vec3;
  /** Optional [nx, ny, nz] element divisions. */
  divisions?: [number, number, number];
}

export interface FeaAnalysisRequest {
  material_id: string;
  mesh: FeaMesh;
  boundary_conditions: BoundaryCondition[];
}

export interface ElementStress {
  element_id: number;
  von_mises_pa: number;
  principal_pa: Vec3;
  safety_factor: number;
}

export interface NodeDisplacement {
  node_id: number;
  dx: number;
  dy: number;
  dz: number;
  magnitude: number;
}

export interface FeaResults {
  displacements: NodeDisplacement[];
  stresses: ElementStress[];
  max_displacement_m: number;
  max_von_mises_pa: number;
  min_safety_factor: number;
  element_count: number;
  node_count: number;
  converged: boolean;
}

// ---------------------------------------------------------------------------
// CAM
// ---------------------------------------------------------------------------

export type MaterialFamily =
  | "Steel"
  | "Stainless"
  | "Aluminum"
  | "Titanium"
  | "Copper"
  | "Plastic"
  | "Magnesium"
  | "ToolSteel";

export type ToolMaterial = "HSS" | "Carbide";
export type ToolType = "FlatEndMill" | "BallEndMill" | "DrillBit" | "ChamferMill";

export interface CutParams {
  sfm: number;
  feed_per_tooth_mm: number;
  doc_range_mm: [number, number];
  woc_range_mm: [number, number] | null;
}

export interface StockDefinition {
  width_mm: number;
  height_mm: number;
  depth_mm: number;
  origin_offset_mm: Vec3;
}

export interface ToolDefinition {
  tool_number: number;
  name: string;
  tool_type: ToolType;
  diameter_mm: number;
  cutting_length_mm: number;
  flutes: number;
  tool_material: ToolMaterial;
}

/** Toolpath strategy. Externally tagged (serde default) — matches the kernel. */
export type ToolpathStrategy =
  | { Contour: { boundary: Vec2[] } }
  | { Pocket: { boundary: Vec2[]; step_over: number } }
  | { Drill: { positions: Vec2[]; peck_depth_mm: number; dwell_s: number } };

export interface CamOperation {
  id: string;
  name: string;
  strategy: ToolpathStrategy;
  target_depth_mm: number;
  step_down_mm: number;
  safe_height_mm: number;
  feed_rate_mm_min: number;
  spindle_speed_rpm: number;
}

export interface CamSetup {
  stock: StockDefinition;
  tool: ToolDefinition;
  material: MaterialFamily;
  operations: CamOperation[];
}

export type MoveType = "Rapid" | "Linear" | "Plunge" | "Retract";

export interface ToolpathPoint {
  x: number;
  y: number;
  z: number;
  move_type: MoveType;
  feed_rate_mm_min: number;
  spindle_speed_rpm: number;
  comment: string | null;
}

export interface CamResults {
  toolpath: ToolpathPoint[];
  gcode: string[];
  estimated_time_s: number;
  total_distance_mm: number;
  rapid_count: number;
  cutting_count: number;
}

// ---------------------------------------------------------------------------
// Measurement
// ---------------------------------------------------------------------------

export type MeasurementKind =
  | "volume"
  | "surface_area"
  | "bounding_dimensions"
  | "edge_length"
  | "face_boundary_edges"
  | "point_to_point_distance"
  | "edge_angle";

export type MeasurementValue =
  | { shape: "scalar"; value: number }
  | { shape: "vector3"; value: Vec3 }
  | { shape: "count"; value: number };

export type EntityRef =
  | { entity: "solid" }
  | { entity: "face"; id: string }
  | { entity: "edge"; id: string }
  | { entity: "point"; mm: Vec3 };

/**
 * A measurement plus provenance. The kernel emits a richer structure; this keeps
 * the load-bearing fields and permits extra ones so a newer kernel stays readable.
 */
export interface MeasurementResult {
  kind: MeasurementKind;
  value: MeasurementValue;
  entities: EntityRef[];
  unit: string;
  method: string;
  kernel: string;
  validated: boolean;
  [extra: string]: unknown;
}

// ---------------------------------------------------------------------------
// Release (Ed25519 certificates)
// ---------------------------------------------------------------------------

export interface ConstraintVerdict {
  quantity: string;
  verdict: string;
  value?: number;
  unit?: string;
}

/** Inputs for a release-certificate proposal (mirrors main.rs `ReleaseRequest`). */
export interface ReleaseCertificateRequest {
  certificate_id: string;
  project_id: string;
  model_fingerprint: string;
  step_path: string;
  approver_user_id: string;
  approver_role: string;
  constraints: ConstraintVerdict[];
}

export type ReleaseVerdict =
  | "authentic"
  | "untrusted_signer"
  | "signature_invalid"
  | "step_file_mismatch"
  | "unsupported_version"
  | "malformed"
  // Mock-only, non-authoritative verdict (never emitted by the real kernel).
  | "mock_unverified";

export interface ReleaseVerifyResult {
  verdict: ReleaseVerdict;
  may_manufacture: boolean;
  operator_message: string;
  [extra: string]: unknown;
}

// ---------------------------------------------------------------------------
// Governance envelope
// ---------------------------------------------------------------------------

/**
 * The response every MUTATING tool returns. It carries the proposal a human must
 * approve in the ZylForge app; it is NOT a confirmation that anything happened.
 */
export interface ApprovalRequired {
  status: "approval_required";
  kind: "modelling_operation" | "release_certificate";
  /** Present for modelling proposals — the verbatim `PlannedOperation` JSON. */
  operation?: PlannedOperation;
  /** Present for release proposals. */
  release_request?: ReleaseCertificateRequest;
  /**
   * SHA-256 over the kernel's canonical operation bytes (`zylforge.geometry.v1`).
   * For modelling proposals this equals the kernel's `geometry_params_hash`, so a
   * human can confirm the proposal in-app matches this exact hash. Absent for
   * release proposals (their digest is computed from STEP bytes on the workstation).
   */
  provenance_hash?: string;
  /** A synthetic id for correlating this proposal with an in-app approval. */
  proposed_plan_id: string;
  summary: string;
  provenance: string;
  next_step: string;
  /** Which bridge produced this envelope. */
  bridge: BridgeKind;
}

export type BridgeKind = "mock" | "http-daemon";

/** Produce a one-line, side-effect-free summary for an approval surface. */
export function summarizeOperation(op: PlannedOperation): string {
  const n = (v: number): string => (Number.isInteger(v) ? v.toString() : v.toString());
  switch (op.op) {
    case "create_box":
      return `Create an axis-aligned box ${n(op.dx_mm)}×${n(op.dy_mm)}×${n(op.dz_mm)} mm (origin-anchored).`;
    case "create_cylinder":
      return `Create a cylinder radius ${n(op.r_mm)} mm × height ${n(op.h_mm)} mm on the Z axis.`;
    case "translate_active":
      return `Translate the active body by (${n(op.dx_mm)}, ${n(op.dy_mm)}, ${n(op.dz_mm)}) mm.`;
    case "extrude_profile":
      return `Extrude a ${op.profile.profile} profile along (${op.vector_mm.join(", ")}) mm.`;
    case "boolean_active":
      return `${op.kind} the active body against the body from feature "${op.tool_feature}".`;
    case "fillet_active":
      return `Fillet ${op.edges.edges === "all" ? "every edge" : `edges at z=${op.edges.z_mm} mm`} with radius ${n(op.radius_mm)} mm.`;
    case "chamfer_active":
      return `Chamfer ${op.edges.edges === "all" ? "every edge" : `edges at z=${op.edges.z_mm} mm`} by ${n(op.distance_mm)} mm.`;
    case "loft_active":
      return `Loft between ${op.sections.length} cross-sections (${op.ruled ? "ruled" : "smooth"}).`;
    case "sweep_active":
      return `Sweep a ${op.profile.profile} profile along a ${op.spine_points_mm.length}-point spine.`;
    case "revolve_active":
      return `Revolve a ${op.profile.profile} profile by ${(op.angle_rad * 180) / Math.PI} deg about (${op.axis_direction.join(", ")}).`;
    case "revolve_cut":
      return `Revolve-cut a ${op.profile.profile} profile by ${(op.angle_rad * 180) / Math.PI} deg about (${op.axis_direction.join(", ")}) through target "${op.target_feature}".`;
    case "hole_active":
      return op.through_all
        ? `Drill a through-all hole radius ${n(op.radius_mm)} mm at (${op.position.join(", ")}).`
        : `Drill a hole radius ${n(op.radius_mm)} mm × depth ${n(op.depth_mm)} mm at (${op.position.join(", ")}).`;
    case "shell_active":
      return `Hollow the active body to ${n(op.thickness_mm)} mm wall (${op.open_face_ids.length} open faces).`;
    case "rect_pattern_active":
      return `Rectangular pattern: ${op.count_1} instances at ${n(op.spacing_1_mm)} mm along (${op.direction_1.join(", ")}).`;
    case "circ_pattern_active":
      return `Circular pattern: ${op.count} instances over ${(op.angle_rad * 180) / Math.PI} deg about (${op.axis_direction.join(", ")}).`;
    case "mirror_active":
      return op.plane_feature
        ? `Mirror the active body across work plane "${op.plane_feature}".`
        : `Mirror the active body across plane origin (${op.plane_origin.join(", ")}) normal (${op.plane_normal.join(", ")}).`;
    case "create_work_plane":
      return `Create a reference work plane at (${op.origin.join(", ")}) normal (${op.normal.join(", ")}). No geometry produced.`;
    case "create_work_axis":
      return `Create a reference work axis at (${op.origin.join(", ")}) direction (${op.direction.join(", ")}). No geometry produced.`;
    case "create_sphere":
      return `Create a sphere of radius ${n(op.r_mm)} mm centred at the origin.`;
    case "create_cone":
      return `Create a cone along +Z: base radius ${n(op.r1_mm)} mm, top radius ${n(op.r2_mm)} mm, height ${n(op.h_mm)} mm.`;
    case "create_torus":
      return `Create a torus at the origin: major radius ${n(op.r_major_mm)} mm, minor radius ${n(op.r_minor_mm)} mm, axis +Z.`;
    case "scale_active":
      return `Scale the active body uniformly by factor ${n(op.factor)}.`;
    case "rotate_active":
      return `Rotate the active body ${(op.angle_rad * 180) / Math.PI} deg about (${op.axis_direction.join(", ")}) at (${op.axis_origin.join(", ")}).`;
    case "offset_active":
      return `Offset every face of the active body by ${n(op.offset_mm)} mm (negative shrinks).`;
    case "sew_active":
      return `Sew/heal topology gaps in the active body within ${n(op.tolerance_mm)} mm tolerance.`;
    case "clean_active":
      return `Clean degenerate topology (zero-length edges, null faces) from the active body.`;
    case "draft_angle":
      return `Draft ${op.face_ids.length} face(s) by ${(op.angle_rad * 180) / Math.PI} deg, pull direction (${op.pull_direction.join(", ")}).`;
    case "create_wedge":
      return `Create a right-triangle wedge with legs ${n(op.dx_mm)}×${n(op.dy_mm)} mm extruded ${n(op.dz_mm)} mm.`;
    case "create_naca_airfoil":
      return `Create a NACA ${op.camber_pct}${op.camber_position_pct / 10}${String(op.thickness_pct).padStart(2, "0")} section: ${n(op.chord_mm)} mm chord, extruded ${n(op.span_mm)} mm along Z.`;
    case "create_naca5_digit_airfoil":
      return `Create a NACA five-digit section: design Cl ${n(op.design_lift_coefficient)}, camber at ${n(op.camber_position_pct)}% chord, ${n(op.thickness_pct)}% thickness, ${n(op.chord_mm)} mm chord, extruded ${n(op.span_mm)} mm.`;
    case "create_wing":
      return `Create a two-station wing: root ${n(op.root_thickness_pct)}% × ${n(op.root_chord_mm)} mm chord, tip ${n(op.tip_thickness_pct)}% × ${n(op.tip_chord_mm)} mm chord, ${n(op.span_mm)} mm span, ${op.ruled ? "ruled" : "smooth"} loft.`;
    case "insert_component":
      return `Insert the body from feature "${op.feature_id}" into the assembly${op.fixed ? " (grounded)" : ""}.`;
    case "replace_component":
      return `Replace the geometry of component "${op.component_id}" with feature "${op.feature_id}" (placement and mates kept).`;
    case "create_sub_assembly":
      return `Create ${op.rigid ? "rigid" : "flexible"} sub-assembly "${op.id}" (${op.name})${op.parent ? ` under "${op.parent}"` : ""}.`;
    case "assign_component_to_sub_assembly":
      return `Place component "${op.component_id}" in sub-assembly "${op.group_id}".`;
    case "set_component_density":
      return op.density_kg_m3 == null
        ? `Clear the density of component "${op.component_id}".`
        : `Set the density of component "${op.component_id}" to ${op.density_kg_m3} kg/m³.`;
    case "rename_component_instance":
      return `Rename component "${op.component_id}" to "${op.new_name}".`;
    case "remove_mate":
      return `Remove mate at index ${op.mate_index} from the assembly.`;
    case "mate_coincident":
      return `Mate face ${op.face_a.face_id} on "${op.face_a.component}" coincident with face ${op.face_b.face_id} on "${op.face_b.component}".`;
    case "mate_parallel":
      return `Mate face ${op.face_a.face_id} on "${op.face_a.component}" parallel to face ${op.face_b.face_id} on "${op.face_b.component}".`;
    case "mate_perpendicular":
      return `Mate face ${op.face_a.face_id} on "${op.face_a.component}" perpendicular to face ${op.face_b.face_id} on "${op.face_b.component}".`;
    case "mate_distance":
      return `Mate face ${op.face_a.face_id} on "${op.face_a.component}" ${n(op.distance_mm)} mm from face ${op.face_b.face_id} on "${op.face_b.component}".`;
    case "mate_angle":
      return `Mate face ${op.face_a.face_id} on "${op.face_a.component}" at ${(op.angle_rad * 180) / Math.PI} deg to face ${op.face_b.face_id} on "${op.face_b.component}".`;
    case "mate_fixed":
      return `Ground component "${op.component}" - the solver never moves it.`;
    case "mate_lock":
      return `Lock face ${op.face_a.face_id} on "${op.face_a.component}" to face ${op.face_b.face_id} on "${op.face_b.component}" at offset (${op.offset_mm.join(", ")}) mm (orientation not constrained).`;
    case "mate_concentric":
      return `Align the normals of face ${op.face_a.face_id} on "${op.face_a.component}" and face ${op.face_b.face_id} on "${op.face_b.component}" concentrically (positional half needs surface geometry; reported, not enforced).`;
    case "mate_symmetric":
      return `Mirror face ${op.face_b.face_id} on "${op.face_b.component}" as the image of face ${op.face_a.face_id} on "${op.face_a.component}" about the plane of face ${op.plane.face_id} on "${op.plane.component}".`;
    case "mate_width":
      return `Center face ${op.center.face_id} on "${op.center.component}" between tabs ${op.tab_a.face_id} on "${op.tab_a.component}" and ${op.tab_b.face_id} on "${op.tab_b.component}".`;
    case "remove_component":
      return `Remove component "${op.component_id}" from the assembly (its mates are dropped with it).`;
    case "sweep_cut":
      return `Sweep-cut a ${op.profile.profile} profile along a ${op.spine_points_mm.length}-point spine, subtracting from "${op.target_feature}".`;
    case "loft_cut":
      return `Loft-cut between ${op.sections.length} cross-sections (${op.ruled ? "ruled" : "smooth"}), subtracting from "${op.target_feature}".`;
    case "rib_active":
      return `Add a rib to "${op.target_feature}": extrude a ${op.profile.profile} profile by (${op.vector_mm.join(", ")}) mm and union.`;
    case "web_active":
      return `Add a web network of ${op.profiles.length} profile(s) to "${op.target_feature}", extruded by (${op.vector_mm.join(", ")}) mm.`;
    case "helical_thread":
      return `Add a helical thread ridge (representation) to "${op.target_feature}": radius ${n(op.radius_mm)} mm, pitch ${n(op.pitch_mm)} mm, height ${n(op.height_mm)} mm, ridge depth ${n(op.ridge_depth_mm)} mm.`;
    case "split_body":
      return `Split "${op.target_feature}" with the plane through (${op.plane_origin.join(", ")}) normal (${op.plane_normal.join(", ")}) — the result is TWO bodies (piece_a positive side, piece_b negative side).`;
    case "path_pattern_active":
      return `Pattern "${op.target_feature}" along a ${op.path_points_mm.length}-point path — one translated copy per point (first = original), unioned into one body.`;
    case "cut_extrude":
      return `Cut-extrude a ${op.profile.profile} profile along (${op.vector_mm.join(", ")}) mm, subtracting from "${op.target_feature}"${op.plane_feature ? ` off work plane "${op.plane_feature}"` : ""}.`;
    case "sweep_spline":
      return `Sweep a ${op.profile.profile} profile along a ${op.spine_points_mm.length}-point B-spline spine (exact kernel curve; collinear spines are refused).`;
    case "offset_face":
      return `Push/pull every planar face on the plane through (${op.plane_point_mm.join(", ")}) normal (${op.plane_normal_mm.join(", ")}) by ${n(op.distance_mm)} mm (tolerance ${n(op.tol_mm)} mm; negative shrinks).`;
    case "bspline_solid":
      return `Create a ${op.u}×${op.v} B-spline ${op.u_periodic ? "closed tube" : "open sheet"} through ${op.points_mm.length} grid points.`;
  }
}
