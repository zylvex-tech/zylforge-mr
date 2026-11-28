import { invoke } from "@tauri-apps/api/core";

// ---------------------------------------------------------------------------
// Types — matching the Rust wire shapes exactly
// ---------------------------------------------------------------------------

/** `zylforge_kernel::assembly::ComponentId` — a serde newtype, so it crosses
 * the wire as a bare string. */
export type ComponentId = string;
export type FaceRef = { component: ComponentId; face_id: number; face_key?: string | null };

export type ComponentInstance = {
  id: ComponentId;
  name: string;
  feature_id: string;
  transform: number[][];
  fixed: boolean;
};

/** The variant names of the Rust `MateConstraint` enum. */
export type MateType =
  | "Coincident"
  | "Parallel"
  | "Perpendicular"
  | "Distance"
  | "Angle";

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
  | { Angle: MateFacePair & { angle_rad: number } };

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
};

/** Mirrors `zylforge_kernel::assembly::SolveResult`. */
export type SolveResult = {
  converged: boolean;
  iterations: number;
  max_residual_mm: number;
  dof: number;
  /** Constraint kinds the positional solver does **not** enforce — e.g. "angle". */
  unsupported: string[];
};

export type ExplodedPosition = {
  component_id: ComponentId;
  original_position: [number, number, number];
  exploded_position: [number, number, number];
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
