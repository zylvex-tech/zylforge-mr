import type { RecoverySnapshot } from "./localRecovery";
import type { ViewportState } from "../components/engineering/EngineeringViewport";
import type { PersistedConstraintSet } from "./authoredConstraintSet";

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
  constraintSets?: PersistedConstraintSet[];
};

/**
 * Build the real kernel-backed measurement records for a loaded shape, ready to
 * persist in the project document. Values come straight from the kernel's
 * measured ShapeResult (volume/area/bbox are kernel-measured; per-edge lengths
 * come from kernel topology). The authoritative source fingerprint is NOT known
 * in the renderer — the desktop save layer stamps `kernelEvidence.sourceFingerprint`
 * natively before writing (fingerprint authority stays native; see main.rs).
 */
export function buildMeasurementRecords(
  shape: {
    source_file: string;
    volume_mm3: number;
    area_mm2: number;
    bounding_box_mm: [number, number, number, number, number, number];
    face_count: number;
    edge_count: number;
    edges?: Array<{ id: string | number; length_mm: number }>;
  },
): MeasurementRecord[] {
  const base = (
    id: string,
    type: string,
    value: number,
    unit: string,
    references: string[],
  ): MeasurementRecord => ({
    id: `${id}-${crypto.randomUUID()}`,
    type,
    references,
    value,
    unit,
    kernelEvidence: { sourceFingerprint: "", entityIds: references },
    validity: "VALID",
  });
  const records: MeasurementRecord[] = [];
  const bbox = shape.bounding_box_mm;
  const dx = bbox[3] - bbox[0];
  const dy = bbox[4] - bbox[1];
  const dz = bbox[5] - bbox[2];
  records.push(base("m-vol", "volume", shape.volume_mm3, "mm3", []));
  records.push(base("m-area", "surface_area", shape.area_mm2, "mm2", []));
  records.push(base("m-bbox-dx", "bounding_dimensions", dx, "mm", []));
  records.push(base("m-bbox-dy", "bounding_dimensions", dy, "mm", []));
  records.push(base("m-bbox-dz", "bounding_dimensions", dz, "mm", []));
  for (const edge of shape.edges ?? []) {
    records.push(
      base("m-edge", "edge_length", edge.length_mm, "mm", [String(edge.id)]),
    );
  }
  return records;
}

/**
 * Build the real watertightness/validity validation record for a loaded shape.
 * `result` is written as VALID only when the kernel reported a watertight
 * closed shell; a non-watertight shape is recorded as FAILED (an actual
 * validation failure — never conflated with staleness).
 */
export function buildValidationRecords(
  shape: { is_watertight: boolean; face_count: number; edge_count: number },
): ValidationRecord[] {
  return [
    {
      id: `v-wt-${crypto.randomUUID()}`,
      rule: "watertightness",
      entityIds: [],
      result: shape.is_watertight ? "VALID" : "FAILED",
      severity: shape.is_watertight ? "INFO" : "ERROR",
      evidence: {
        closed_shell: shape.is_watertight,
        face_count: shape.face_count,
        edge_count: shape.edge_count,
      },
      evaluatedAt: new Date().toISOString(),
      applicationVersion: "0.1.0",
      sourceFingerprint: "",
    },
  ];
}

/**
 * Restore persisted engineering records against the CURRENT session state
 * (source fingerprint + reloaded entity ids) using the designed
 * VALID/STALE/UNRESOLVED semantics. Returns per-record restored states plus an
 * overall advisory summary string for honest UI copy.
 */
export function restoreProjectRecords(
  persisted: PersistedWorkbenchState | undefined,
  currentFingerprint: string,
  availableEntityIds: ReadonlySet<string>,
): { measurements: MeasurementRecord[]; validation: ValidationRecord[]; staleCount: number; unresolvedCount: number } {
  if (!persisted) return { measurements: [], validation: [], staleCount: 0, unresolvedCount: 0 };
  const measurements = (persisted.measurements ?? []).map((record) =>
    restoreMeasurement(record, currentFingerprint, availableEntityIds),
  );
  const validation = (persisted.validation ?? []).map((record) =>
    restoreValidation(record, currentFingerprint, availableEntityIds),
  );
  const staleCount =
    measurements.filter((m) => m.validity === "STALE").length +
    validation.filter((v) => v.result === "STALE").length;
  const unresolvedCount =
    measurements.filter((m) => m.validity === "UNRESOLVED").length +
    validation.filter((v) => v.result === "UNRESOLVED").length;
  return { measurements, validation, staleCount, unresolvedCount };
}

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
      ? { kind: selection.kind, id: selection.id, faceKey: typeof selection.faceKey === "string" ? selection.faceKey : undefined }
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

export function parsePersistedWorkbenchState(input: { measurements?: unknown; validation?: unknown; history?: unknown; approvedOperations?: unknown; constraintSets?: unknown }): PersistedWorkbenchState {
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
  // Authored constraint sets are parsed defensively: a set whose shape does not
  // match the persistence contract is dropped (never partially trusted).
  const constraintSets = Array.isArray(input.constraintSets) ? input.constraintSets.filter((set): set is PersistedConstraintSet => {
    if (!set || typeof set !== "object") return false;
    const value = set as Record<string, unknown>;
    if (typeof value.id !== "string" || typeof value.name !== "string"
      || typeof value.source_fingerprint !== "string"
      || typeof value.created_at_unix_ms !== "number"
      || !Array.isArray(value.constraints)) return false;
    return value.constraints.every((c) => {
      if (!c || typeof c !== "object") return false;
      const item = c as Record<string, unknown>;
      return typeof item.id === "string" && typeof item.quantity === "string"
        && typeof item.operator === "string" && typeof item.value === "string"
        && typeof item.unit === "string" && typeof item.constraint_type === "string"
        && typeof item.expression === "string" && typeof item.validated === "boolean";
    });
  }) : [];
  return { measurements, validation, history, approvedOperations, constraintSets };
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
    constraint_sets: snapshot.constraintSets ?? [],
    persistence: {
      mode: "local-project-reference",
      note: "Geometry is reloaded from source_path and verified by the local OCCT kernel.",
    },
  }, null, 2);
}
