import type { RecoverySnapshot } from "./localRecovery";
import type { ViewportState } from "../components/engineering/EngineeringViewport";

type ProjectViewportInput = { viewport?: unknown; selection?: unknown };

export type MeasurementRecord = {
  id: string;
  type: string;
  references: string[];
  value: number | null;
  unit: string;
  kernelEvidence: { sourceFingerprint: string; entityIds: string[] };
  validity: "VALID" | "STALE" | "UNRESOLVED" | "INVALID";
};

export type ValidationRecord = {
  id: string;
  rule: string;
  entityIds: string[];
  result: "VALID" | "STALE" | "FAILED" | "UNRESOLVED";
  severity: "INFO" | "WARNING" | "ERROR";
  evidence: Record<string, unknown>;
  evaluatedAt: string;
  applicationVersion: string;
  sourceFingerprint: string;
};

export type ProjectHistoryEntry = {
  id: string;
  at: string;
  operation: string;
  summary: string;
  projectId?: string;
  entityIds?: string[];
  provenance?: string;
};

export type ApprovedOperationRecord = {
  id: string;
  operation: string;
  parameters: Record<string, unknown>;
  approved: boolean;
  approvedAt?: string;
  artifactReference?: string;
};

export type PersistedWorkbenchState = {
  measurements?: MeasurementRecord[];
  validation?: ValidationRecord[];
  history?: ProjectHistoryEntry[];
  approvedOperations?: ApprovedOperationRecord[];
};

export function defaultProjectPath(sourcePath: string): string {
  return sourcePath.replace(/\.(step|stp)$/i, "") + ".zylforge.json";
}

export function parseProjectViewportState(input: ProjectViewportInput): ViewportState | undefined {
  if (!input.viewport || typeof input.viewport !== "object") return undefined;
  const viewport = input.viewport as Record<string, unknown>;
  const values = [viewport.yaw, viewport.pitch, viewport.distance];
  const target = viewport.target;
  if (!values.every((value) => typeof value === "number" && Number.isFinite(value))
    || !Array.isArray(target)
    || target.length !== 3
    || !target.every((value) => typeof value === "number" && Number.isFinite(value))) return undefined;
  const selection = input.selection && typeof input.selection === "object"
    ? input.selection as Record<string, unknown>
    : null;
  return {
    camera: { yaw: values[0] as number, pitch: values[1] as number, distance: values[2] as number, target: target as [number, number, number] },
    selection: selection && (selection.kind === "face" || selection.kind === "edge") && typeof selection.id === "string"
      ? { kind: selection.kind, id: selection.id }
      : null,
  };
}

function isEntityId(value: unknown): value is string {
  return typeof value === "string" && /^\\d+$/.test(value);
}

export function restoreMeasurement(record: MeasurementRecord, currentFingerprint: string, availableEntityIds: ReadonlySet<string>): MeasurementRecord {
  const referencesPresent = record.references.every((id) => availableEntityIds.has(id));
  return {
    ...record,
    validity: !referencesPresent ? "UNRESOLVED" : record.kernelEvidence.sourceFingerprint === currentFingerprint ? record.validity : "STALE",
  };
}

export function restoreValidation(record: ValidationRecord, currentFingerprint: string, availableEntityIds: ReadonlySet<string>): ValidationRecord {
  const referencesPresent = record.entityIds.every((id) => availableEntityIds.has(id));
  return {
    ...record,
    result: !referencesPresent ? "UNRESOLVED" : record.sourceFingerprint === currentFingerprint ? record.result : "STALE",
  };
}

export function parsePersistedWorkbenchState(input: { measurements?: unknown; validation?: unknown; history?: unknown; approvedOperations?: unknown }): PersistedWorkbenchState {
  const measurements = Array.isArray(input.measurements) ? input.measurements.filter((item): item is MeasurementRecord => {
    if (!item || typeof item !== "object") return false;
    const value = item as Record<string, unknown>;
    const evidence = value.kernelEvidence;
    return typeof value.id === "string" && typeof value.type === "string" && Array.isArray(value.references)
      && value.references.every(isEntityId) && (value.value === null || typeof value.value === "number")
      && typeof value.unit === "string" && !!evidence && typeof evidence === "object"
      && typeof (evidence as Record<string, unknown>).sourceFingerprint === "string"
      && Array.isArray((evidence as Record<string, unknown>).entityIds)
      && ((evidence as Record<string, unknown>).entityIds as unknown[]).every(isEntityId)
      && ["VALID", "STALE", "UNRESOLVED", "INVALID"].includes(String(value.validity));
  }) : [];
  const validation = Array.isArray(input.validation) ? input.validation.filter((item): item is ValidationRecord => {
    if (!item || typeof item !== "object") return false;
    const value = item as Record<string, unknown>;
    return typeof value.id === "string" && typeof value.rule === "string" && Array.isArray(value.entityIds)
      && value.entityIds.every(isEntityId) && ["VALID", "STALE", "FAILED", "UNRESOLVED"].includes(String(value.result))
      && ["INFO", "WARNING", "ERROR"].includes(String(value.severity)) && !!value.evidence && typeof value.evidence === "object"
      && typeof value.evaluatedAt === "string" && typeof value.applicationVersion === "string" && typeof value.sourceFingerprint === "string";
  }) : [];
  const history = Array.isArray(input.history) ? input.history.filter((item): item is ProjectHistoryEntry => {
    if (!item || typeof item !== "object") return false;
    const value = item as Record<string, unknown>;
    return typeof value.id === "string" && typeof value.at === "string" && typeof value.operation === "string" && typeof value.summary === "string";
  }) : [];
  const approvedOperations = Array.isArray(input.approvedOperations) ? input.approvedOperations.filter((item): item is ApprovedOperationRecord => {
    if (!item || typeof item !== "object") return false;
    const value = item as Record<string, unknown>;
    return typeof value.id === "string" && typeof value.operation === "string" && !!value.parameters && typeof value.parameters === "object" && typeof value.approved === "boolean";
  }) : [];
  return { measurements, validation, history, approvedOperations };
}

export function buildProjectDocument(snapshot: Omit<RecoverySnapshot, "schemaVersion"> & { viewportState?: ViewportState } & PersistedWorkbenchState): string {
  return JSON.stringify({
    schema_version: 2,
    project_id: snapshot.projectId ?? crypto.randomUUID(),
    project_name: snapshot.projectName ?? snapshot.sourceFile.replace(/\.(step|stp)$/i, ""),
    application: "ZylForge Desktop",
    application_version: "0.1.0",
    created_at: snapshot.createdAt ?? snapshot.savedAt,
    modified_at: snapshot.savedAt,
    saved_at: snapshot.savedAt,
    source_path: snapshot.sourcePath,
    source_file: snapshot.sourceFile,
    source_fingerprint: {
      algorithm: "sha256",
      digest: null,
      note: "Fingerprint is calculated by the desktop runtime from the source STEP file at save time.",
    },
    geometry_summary: {
      volume_mm3: snapshot.volumeMm3,
      area_mm2: snapshot.areaMm2,
      face_count: snapshot.faceCount,
      edge_count: snapshot.edgeCount,
      is_watertight: snapshot.isWatertight,
    },
    viewport: snapshot.viewportState?.camera ?? snapshot.viewport ?? { camera: "isometric", zoom: 1 },
    selection: snapshot.viewportState?.selection ?? snapshot.selectedEntity ?? null,
    measurements: snapshot.measurements ?? [],
    validation: snapshot.validation ?? [],
    history: snapshot.history ?? [{ id: crypto.randomUUID(), operation: "model-imported", summary: `Imported ${snapshot.sourceFile}`, at: snapshot.savedAt, projectId: snapshot.projectId }],
    approved_operations: snapshot.approvedOperations ?? [],
    persistence: {
      mode: "local-project-reference",
      note: "Geometry is reloaded from source_path and verified by the local OCCT kernel.",
    },
  }, null, 2);
}
