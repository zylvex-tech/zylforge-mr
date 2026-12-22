import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Types — matching the Rust wire shapes exactly
// ---------------------------------------------------------------------------

/** `zylforge_kernel::assembly::ComponentId` — a serde newtype, so it crosses
 * the wire as a bare string. */
export type ComponentId = string;
export type FaceRef = {
  component: ComponentId;
  face_id: number;
  face_key?: string | null;
  /** Unit face normal in the component's local frame, when known. Orientation
   * mates are enforceable only when both faces carry one. */
  normal?: [number, number, number] | null;
};

export type ComponentInstance = {
  id: ComponentId;
  name: string;
  feature_id: string;
  transform: number[][];
  fixed: boolean;
  /** Material density in kg/m³; absent means the component has volume but no
   * mass in the mass-properties report. */
  density_kg_m3?: number | null;
};

/** A named organisational group. Components stay flat in the assembly. */
export type SubAssembly = {
  id: string;
  name: string;
  parent?: string | null;
  component_ids: ComponentId[];
  /** Solve the group's components as one rigid body (default false). */
  rigid?: boolean;
};

/** The variant names of the Rust `MateConstraint` enum. */
export type MateType =
  | "Coincident"
  | "Parallel"
  | "Perpendicular"
  | "Distance"
  | "Angle"
  | "Fixed"
  | "Lock"
  | "Concentric"
  | "Symmetric"
  | "Width";

export type MateFacePair = { face_a: FaceRef; face_b: FaceRef };

/**
 * Mirrors `zylforge_kernel::assembly::MateConstraint`.
 *
 * Serde writes the enum externally tagged, so every value is an object with
 * exactly one key — the variant name — whose value holds that variant's
 * fields. There is no `id`, no `mate_type` discriminator and no `value_mm`:
 * the distance and the angle each have their own field, in mm and radians.
 */
export type MateConstraint =
  | { Coincident: MateFacePair }
  | { Parallel: MateFacePair }
  | { Perpendicular: MateFacePair }
  | { Distance: MateFacePair & { distance_mm: number } }
  | { Angle: MateFacePair & { angle_rad: number } }
  | { Fixed: { component: string } }
  | { Lock: MateFacePair & { offset_mm: [number, number, number] } }
  | { Concentric: MateFacePair }
  | { Symmetric: { face_a: FaceRef; face_b: FaceRef; plane: FaceRef } }
  | { Width: { tab_a: FaceRef; tab_b: FaceRef; center: FaceRef } };

export type InterferencePair = {
  component_a: ComponentId;
  component_b: ComponentId;
  overlap_volume_hint_mm3: number;
};

export type InterferenceReport = {
  has_interference: boolean;
  pairs: InterferencePair[];
};

/** The kernel's assembly document, `zylforge_kernel::assembly::AssemblyModel`. */
export type AssemblyModel = {
  components: ComponentInstance[];
  constraints: MateConstraint[];
  sub_assemblies: SubAssembly[];
};

/** Mirrors `zylforge_kernel::assembly::AssemblySolveState` - the six-state
 * vocabulary shared with the sketcher, applied to the assembly solver.
 * Externally tagged like every Rust enum: `"FullyConstrained"` is a bare
 * string, `{"UnderConstrained": {"dof": 3}}` carries the remaining DOF. */
export type AssemblySolveState =
  | "FullyConstrained"
  | { UnderConstrained: { dof: number } }
  | "OverConstrained"
  | "Conflicting"
  | "NonConverged"
  | "Indeterminate";

/** Mirrors `zylforge_kernel::assembly::SolveResult`. */
export type SolveResult = {
  converged: boolean;
  iterations: number;
  max_residual_mm: number;
  max_rotational_residual_rad: number;
  dof: number;
  /** Constraint kinds the positional solver does **not** enforce - e.g. "angle". */
  unsupported: string[];
  /** Six-state verdict; never upgrades a failure to a success. */
  state: AssemblySolveState;
  /** Rotational DOF left free by the orientation rows. */
  rotational_dof: number;
  /** Constraint indices still violated at the final placement. */
  conflicted_constraints: number[];
  /** Linearly dependent positional rows - evidence of overspecification. */
  redundant_rows: number;
};

export type ComponentMass = {
  component_id: ComponentId;
  volume_mm3: number;
  mass_kg: number | null;
  center_of_mass_mm: [number, number, number];
};

export type MassPropertiesReport = {
  total_volume_mm3: number;
  total_mass_kg: number;
  center_of_mass_mm: [number, number, number] | null;
  components: ComponentMass[];
  components_without_volume: ComponentId[];
  components_without_density: ComponentId[];
};

export type MateGraphNode = {
  component_id: ComponentId;
  name: string;
  fixed: boolean;
  mate_count: number;
};

export type MateGraphEdge = {
  mate_index: number;
  kind: string;
  component_a: ComponentId;
  component_b: ComponentId;
};

export type MateGraph = { nodes: MateGraphNode[]; edges: MateGraphEdge[] };

export type MotionSample = {
  value: number;
  converged: boolean;
  max_residual_mm: number;
  positions: [ComponentId, [number, number, number]][];
};

export type MotionStudyResult = {
  driver_index: number;
  kind: string;
  from: number;
  to: number;
  steps: number;
  all_converged: boolean;
  samples: MotionSample[];
};

export type HistoryState = {
  can_undo: boolean;
  can_redo: boolean;
  undo_depth: number;
  redo_depth: number;
};

export type AuditEntry = {
  seq: number;
  at_unix_ms: number;
  plan_id: string;
  operation: string;
  summary: string;
  before_hash: string;
  after_hash: string;
};

export type ExplodedPosition = {
  component_id: ComponentId;
  original_position: [number, number, number];
  exploded_position: [number, number, number];
};

/** One read-only diagnostic call (`assembly_diagnostics`). Every section is
 * the kernel's own verdict - the renderer never re-derives them. */
export type AssemblyDiagnostics = {
  solve: SolveResult;
  /** Indices of first-order conflicting mates; empty when the solve converges. */
  conflict_set: number[];
  /** Absent (null) when interference could not run - see `interference_error`. */
  interference: InterferenceReport | null;
  interference_error: string | null;
  mass_properties: MassPropertiesReport;
  mate_graph: MateGraph;
};

// ---------------------------------------------------------------------------
// IPC wrappers
// ---------------------------------------------------------------------------

/**
 * Detect interference on the **session** assembly.
 *
 * No component list is sent: the kernel runs the OCCT boolean against the
 * components it holds, so the result cannot describe parts that exist only in
 * renderer state.
 */
export async function detectInterference(): Promise<InterferenceReport> {
  const json = await invoke<string>("assembly_detect_interference");
  return JSON.parse(json);
}

/** The session assembly exactly as the kernel holds it. */
export async function assemblyState(): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_state");
  return JSON.parse(json);
}

/**
 * Solve the session assembly's mates.
 *
 * `unsupported` is the important field: an empty array means every constraint
 * was applied, while `["angle"]` means the solve converged on position only.
 */
export async function solveAssembly(
  maxIterations?: number,
  toleranceMm?: number,
): Promise<SolveResult> {
  const json = await invoke<string>("assembly_solve", {
    maxIterations: maxIterations ?? null,
    toleranceMm: toleranceMm ?? null,
  });
  return JSON.parse(json);
}

/**
 * One read-only diagnostic call: solve verdict, conflict set, interference,
 * mass properties and mate topology, all as the kernel computed them.
 *
 * The solve runs on a clone in the kernel, so the session assembly's
 * placements are never moved by asking for diagnostics.
 */
export async function assemblyDiagnostics(
  maxIterations?: number,
  toleranceMm?: number,
): Promise<AssemblyDiagnostics> {
  const json = await invoke<string>("assembly_diagnostics", {
    maxIterations: maxIterations ?? null,
    toleranceMm: toleranceMm ?? null,
  });
  return JSON.parse(json);
}

/** `zylforge_kernel::plan::OperationPlan`, as the kernel serializes it. A fresh
 * plan carries no token (Stage A authorization never happens at planning). */
export type OperationPlan = {
  plan_id: string;
  operation: { op: string } & Record<string, unknown>;
  summary: string;
  provenance: string;
  request: string;
  approval_token: unknown | null;
};

/** `zylforge_kernel::plan::ApprovedOperation` — the plan narrowed to the four
 * fields an execution command accepts. Only `approvePlan` produces one. */
export type ApprovedOperation = {
  plan_id: string;
  request: string;
  operation: unknown;
  approval_token: unknown;
};

/**
 * Stage A: the kernel resolves and validates the operation and registers the
 * proposal as Pending. Nothing is authorized and nothing is inserted yet.
 */
export async function planAssemblyOperation(
  operation: Record<string, unknown>,
): Promise<OperationPlan> {
  const json = await invoke<string>("plan_modelling_operation", { operation });
  return JSON.parse(json);
}

/**
 * Stage B: the human decision. Only the native ledger can confirm this exact
 * pending plan and issue its execution token, so the caller must be a click the
 * user made on a plan they have been shown — never an automatic follow-up to
 * planning.
 */
export async function approvePlan(planId: string): Promise<ApprovedOperation> {
  const json = await invoke<string>("approve_operation_plan", { planId });
  const plan = JSON.parse(json) as OperationPlan;
  if (!plan.approval_token) {
    throw new Error("native approval returned no execution authorization");
  }
  const approved: ApprovedOperation = {
    plan_id: plan.plan_id,
    request: plan.request,
    operation: plan.operation,
    approval_token: plan.approval_token,
  };
  return approved;
}

/** Insert a component for an approved plan; returns the kernel's new document. */
export async function insertComponent(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_insert_component", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Remove a component for an approved plan; returns the kernel's new document
 * and how many mates were dropped with the part. */
export async function removeComponent(
  approved: ApprovedOperation,
): Promise<{ assembly: AssemblyModel; dropped_mates: number }> {
  const json = await invoke<string>("assembly_remove_component", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Rename a placed component instance for an approved plan. */
export async function renameComponent(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_rename_component", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Remove a single mate by index for an approved plan. */
export async function removeMate(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_remove_mate", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Record a mate constraint for an approved plan. */
export async function addMate(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_add_mate", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Swap a component's geometry for an approved plan, keeping its placement. */
export async function replaceComponent(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_replace_component", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Create a sub-assembly group for an approved plan. */
export async function createSubAssembly(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_create_sub_assembly", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Assign a component to a sub-assembly group for an approved plan. */
export async function assignComponentToSubAssembly(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_assign_component_to_sub_assembly", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Record a component's density for an approved plan. */
export async function setComponentDensity(
  approved: ApprovedOperation,
): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_set_component_density", {
    approvedJson: JSON.stringify(approved),
  });
  return JSON.parse(json);
}

/** Step the session assembly back one approved mutation. */
export async function undoAssembly(): Promise<{
  assembly: AssemblyModel;
  changed: boolean;
} & HistoryState> {
  const json = await invoke<string>("assembly_undo");
  return JSON.parse(json);
}

/** Step the session assembly forward one undone mutation. */
export async function redoAssembly(): Promise<{
  assembly: AssemblyModel;
  changed: boolean;
} & HistoryState> {
  const json = await invoke<string>("assembly_redo");
  return JSON.parse(json);
}

export async function assemblyHistoryState(): Promise<HistoryState> {
  const json = await invoke<string>("assembly_history_state");
  return JSON.parse(json);
}

export async function assemblyAuditTrail(): Promise<{
  entries: AuditEntry[];
  count: number;
}> {
  const json = await invoke<string>("assembly_audit_trail");
  return JSON.parse(json);
}

export async function assemblyMassProperties(): Promise<MassPropertiesReport> {
  const json = await invoke<string>("assembly_mass_properties");
  return JSON.parse(json);
}

export async function assemblyMateGraph(): Promise<MateGraph> {
  const json = await invoke<string>("assembly_mate_graph");
  return JSON.parse(json);
}

export async function runMotionStudy(
  driverIndex: number,
  from: number,
  to: number,
  steps: number,
): Promise<MotionStudyResult> {
  const json = await invoke<string>("assembly_motion_study", {
    driverIndex,
    from,
    to,
    steps,
  });
  return JSON.parse(json);
}

export async function exportMotionCsv(
  path: string,
  driverIndex: number,
  from: number,
  to: number,
  steps: number,
): Promise<{ path: string; frames: number; all_converged: boolean }> {
  const json = await invoke<string>("assembly_export_motion_csv", {
    path,
    driverIndex,
    from,
    to,
    steps,
  });
  return JSON.parse(json);
}

/** Sample the exploded view into a CSV animation (one row per frame, one
 * x/y/z triple per component). Frames are clamped to 2..1000 by the kernel. */
export async function exportExplodedCsv(
  path: string,
  frames: number,
  scaleFactor: number,
): Promise<{ path: string; frames: number; components: number }> {
  const json = await invoke<string>("assembly_export_exploded_csv", {
    path,
    frames,
    scaleFactor,
  });
  return JSON.parse(json);
}

export async function exportAssemblyDocument(
  path: string,
): Promise<{ path: string; components: number }> {
  const json = await invoke<string>("assembly_export_document", { path });
  return JSON.parse(json);
}

/** Write the session assembly as a STEP AP242 file with product structure.
 * Refuses (naming them) when a component has no unique body. */
export async function exportAssemblyStep(
  path: string,
  rootName?: string,
): Promise<{ path: string; components: number; root_name: string }> {
  const json = await invoke<string>("assembly_export_step", {
    path,
    rootName: rootName ?? null,
  });
  return JSON.parse(json);
}

/** Read-only preview of an assembly STEP file: per component its name,
 * placement and measured volume. Never changes the session. */
export async function previewAssemblyStep(path: string): Promise<{
  path: string;
  components: { name: string; transform: number[][]; volume_mm3: number }[];
  total_volume_mm3: number;
}> {
  const json = await invoke<string>("assembly_preview_step", { path });
  return JSON.parse(json);
}

/** Insert an assembly STEP file into the session: one body per component in
 * the geometry document and one placed component per body in the assembly.
 * Returns the updated assembly (recorded in the assembly history). */
export async function insertAssemblyStep(path: string): Promise<AssemblyModel> {
  const json = await invoke<string>("assembly_insert_step", { path });
  return JSON.parse(json);
}

/** Generate an exploded view by scaling component offsets from centroid. */
export async function generateExplodedView(
  scaleFactor: number,
): Promise<ExplodedPosition[]> {
  const json = await invoke<string>("assembly_generate_exploded_view", {
    scaleFactor,
  });
  return JSON.parse(json);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Create a new component instance with identity transform. */
export function createComponent(
  id: string,
  name: string,
  featureId: string,
): ComponentInstance {
  return {
    id,
    name,
    feature_id: featureId,
    transform: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    fixed: false,
  };
}

/** Translate a component by (dx, dy, dz). */
export function translateComponent(
  comp: ComponentInstance,
  dx: number,
  dy: number,
  dz: number,
): ComponentInstance {
  const t = comp.transform.map((row) => [...row]);
  t[3][0] += dx;
  t[3][1] += dy;
  t[3][2] += dz;
  return { ...comp, transform: t };
}
