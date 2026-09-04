// Constraint evaluation — the renderer's typed mirror of the kernel
// `constraint::EvaluationSet` contract (crates/kernel/src/constraint). The
// Phase 3 "real engineering fact feed" is exposed through the `measure_constraints`
// command, which derives facts from the loaded OCCT shape + the embedded material
// catalog and evaluates typed constraints against them.
//
// The renderer never computes engineering numbers itself — it invokes the kernel
// command and displays the returned `SATISFIED` / `VIOLATED` / `UNKNOWN` statuses
// and evidence. Client functions take an optional `invokeFn` so tests can inject a
// fake; in production they use the guarded `invokeCommand`.

import { invokeCommand, type InvokeFn } from "./ai/runtime";

/** Mirrors `constraint::ConstraintQuantity`. */
export type ConstraintQuantity =
  | "Volume"
  | "Length"
  | "Width"
  | "Height"
  | "Diameter"
  | "SurfaceArea"
  | "Mass"
  | "Density"
  | "YieldStrength"
  | "Load"
  | "Feature"
  | "Cost"
  | "Unknown";

/** Mirrors `constraint::ConstraintStatus`. */
export type ConstraintStatus = "SATISFIED" | "VIOLATED" | "UNKNOWN";

/** Mirrors `constraint::ConstraintEvaluation`. */
export type ConstraintEvaluation = {
  constraint_id: string;
  constraint_type: string;
  status: ConstraintStatus;
  evidence: string[];
  reason: string;
};

/** Mirrors `constraint::EvaluationSet`. */
export type EvaluationSet = {
  evaluations: ConstraintEvaluation[];
  overall: ConstraintStatus;
  evidence: string[];
};

/** Mirrors `constraint::EngineeringFact`. */
export type EngineeringFact = {
  quantity: ConstraintQuantity;
  value: number;
  unit: string;
  source: string;
};

/** Mirrors `eim::Constraint`. */
export type TypedConstraint = {
  id: string;
  constraint_type: string;
  expression: string;
  validated: boolean;
};

/** Defensive parse of `constraint_evaluate`'s response (string or object). */
export function parseEvaluationSet(raw: string | EvaluationSet): EvaluationSet {
  const value: EvaluationSet =
    typeof raw === "string" ? (JSON.parse(raw) as EvaluationSet) : raw;
  return value;
}

/** Evaluate a constraint array against CALLER-SUPPLIED facts (`constraint_evaluate`). */
export async function evaluateConstraints(
  constraints: TypedConstraint[],
  facts: EngineeringFact[],
  invokeFn: InvokeFn = invokeCommand,
): Promise<EvaluationSet> {
  const raw = await invokeFn<string>("constraint_evaluate", { constraints, facts });
  return parseEvaluationSet(raw);
}

/**
 * Evaluate typed constraints against facts DERIVED from the currently loaded
 * OCCT shape (volume, bounding box) and the embedded material catalog
 * (`measure_constraints`). This is the Phase 3 production fact feed: no caller
 * facts are trusted; the kernel derives them from real geometry.
 */
export async function measureConstraints(
  constraints: TypedConstraint[],
  material: string | null,
  invokeFn: InvokeFn = invokeCommand,
): Promise<EvaluationSet> {
  const raw = await invokeFn<string>("measure_constraints", { constraints, material });
  return parseEvaluationSet(raw);
}
