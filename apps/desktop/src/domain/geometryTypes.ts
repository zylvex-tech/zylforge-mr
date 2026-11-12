// Geometry IPC types shared by the viewport pipeline.
//
// These mirror the Rust wire shapes exactly. `ShapeResult`/`MeshData` are
// re-exported from the existing kernel contract module so there is ONE source
// of truth for the tessellation payload — this file adds only the
// execution/provenance envelope used by the viewport pipeline.

export type {
  MeshData,
  ShapeResult,
  FaceData,
  EdgeData,
  TopologyEvidence,
  Vec3,
} from "../components/engineering/geometry-contract";

export type { OperationPlan, PlannedOperation, ApprovalToken } from "./geometryOperation";

/** Outcome of a full plan → approve → execute cycle in the isolated worker. */
export type GeometryExecutionResult = {
  /** Kernel-measured geometry from the OCCT worker process. */
  shape: import("../components/engineering/geometry-contract").ShapeResult;
  /** The plan whose approval token authorised this execution. */
  plan: import("./geometryOperation").OperationPlan;
  /** Wall-clock duration of the native execute call, measured in the renderer. */
  executionMs: number;
};

/** Why a pipeline run stopped before producing geometry. */
export type GeometryPipelineStage =
  | "gate"
  | "plan"
  | "approve"
  | "reject"
  | "execute"
  | "unavailable";

export class GeometryPipelineError extends Error {
  readonly stage: GeometryPipelineStage;

  constructor(stage: GeometryPipelineStage, message: string) {
    super(message);
    this.name = "GeometryPipelineError";
    this.stage = stage;
  }
}

/** A single body from a multi-body STEP file import. */
export type MultiBodyEntry = {
  index: number;
  shape: import("../components/engineering/geometry-contract").ShapeResult;
};

/** Result of loading a multi-body STEP file via `load_step_multi_file`. */
export type MultiBodyResult = MultiBodyEntry[];
