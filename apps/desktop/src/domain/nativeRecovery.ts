export type NativeRecoverySnapshot = {
  schemaVersion: 1;
  projectId: string;
  projectName: string;
  sourcePath: string;
  sourceFile: string;
  savedAt: string;
  applicationVersion: string;
  dirtyState: "DIRTY" | "RECOVERABLE";
  volumeMm3: number;
  areaMm2: number;
  faceCount: number;
  edgeCount: number;
  isWatertight: boolean;
};

export function buildNativeRecoverySnapshot(input: Omit<NativeRecoverySnapshot, "schemaVersion" | "applicationVersion" | "dirtyState">): string {
  return JSON.stringify({
    schema_version: 1,
    project_id: input.projectId,
    project_name: input.projectName,
    source_path: input.sourcePath,
    source_file: input.sourceFile,
    saved_at: input.savedAt,
    application: "ZylForge Desktop",
    application_version: "0.1.0",
    dirty_state: "DIRTY",
    source_fingerprint: { algorithm: "sha256", status: "calculated_by_native_recovery_service" },
    geometry_summary: {
      volume_mm3: input.volumeMm3,
      area_mm2: input.areaMm2,
      face_count: input.faceCount,
      edge_count: input.edgeCount,
      is_watertight: input.isWatertight,
    },
    viewport: { camera: "isometric", zoom: 1 },
    selection: null,
    measurements: { volume_mm3: input.volumeMm3, area_mm2: input.areaMm2 },
    validation: { watertight: input.isWatertight },
    history: [{ operation: "load", at: input.savedAt }],
  }, null, 2);
}

export type NativeRecoveryList = { snapshots: NativeRecoverySnapshot[]; corruptCount: number };

export function parseNativeRecoverySnapshots(raw: string): NativeRecoveryList {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return { snapshots: [], corruptCount: 0 };
    const response = value as Record<string, unknown>;
    if (!Array.isArray(response.snapshots)) return { snapshots: [], corruptCount: 0 };
    const snapshots = response.snapshots.flatMap((entry) => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as Record<string, unknown>;
      const geometry = item.geometry_summary as Record<string, unknown> | undefined;
      if (item.schema_version !== 1 || typeof item.project_id !== "string" || !item.project_id
        || typeof item.source_path !== "string" || !item.source_path
        || typeof item.saved_at !== "string" || !item.saved_at
        || typeof item.application_version !== "string"
        || !["DIRTY", "RECOVERABLE"].includes(String(item.dirty_state))
        || !geometry || !Number.isFinite(geometry.volume_mm3) || !Number.isFinite(geometry.area_mm2)
        || !Number.isInteger(geometry.face_count) || !Number.isInteger(geometry.edge_count)
        || typeof geometry.is_watertight !== "boolean") return [];
      return [{
        schemaVersion: 1 as const,
        projectId: item.project_id,
        projectName: typeof item.project_name === "string" ? item.project_name : "Recovered project",
        sourcePath: item.source_path,
        sourceFile: typeof item.source_file === "string" ? item.source_file : item.source_path,
        savedAt: item.saved_at,
        applicationVersion: item.application_version,
        dirtyState: item.dirty_state as "DIRTY" | "RECOVERABLE",
        volumeMm3: geometry.volume_mm3 as number,
        areaMm2: geometry.area_mm2 as number,
        faceCount: geometry.face_count as number,
        edgeCount: geometry.edge_count as number,
        isWatertight: geometry.is_watertight,
      }];
    });
    return { snapshots, corruptCount: Number.isInteger(response.corrupt_count) ? response.corrupt_count as number : 0 };
  } catch { return { snapshots: [], corruptCount: 0 }; }
}
