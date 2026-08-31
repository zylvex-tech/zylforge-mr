export const LOCAL_RECOVERY_KEY = "zylforge-local-recovery";

export type RecoverySnapshot = {
  schemaVersion: 1;
  sourcePath: string;
  sourceFile: string;
  savedAt: string;
  volumeMm3: number;
  areaMm2: number;
  faceCount: number;
  edgeCount: number;
  isWatertight: boolean;
  projectId?: string;
  projectName?: string;
  createdAt?: string;
  selectedEntity?: { kind: "face" | "edge"; id: string } | null;
  viewport?: { camera: "isometric" | "front" | "rear" | "left" | "right" | "top" | "bottom"; zoom: number };
};

function isSnapshot(value: unknown): value is RecoverySnapshot {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<RecoverySnapshot>;
  return item.schemaVersion === 1
    && typeof item.sourcePath === "string"
    && item.sourcePath.length > 0
    && typeof item.sourceFile === "string"
    && typeof item.savedAt === "string"
    && Number.isFinite(item.volumeMm3)
    && Number.isFinite(item.areaMm2)
    && Number.isInteger(item.faceCount)
    && Number.isInteger(item.edgeCount)
    && typeof item.isWatertight === "boolean";
}

export function saveRecoverySnapshot(storage: Pick<Storage, "setItem">, input: Omit<RecoverySnapshot, "schemaVersion">): void {
  storage.setItem(LOCAL_RECOVERY_KEY, JSON.stringify({ schemaVersion: 1, ...input }));
}

export function readRecoverySnapshot(storage: Pick<Storage, "getItem">): RecoverySnapshot | null {
  try {
    const raw = storage.getItem(LOCAL_RECOVERY_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearRecoverySnapshot(storage: Pick<Storage, "removeItem">): void {
  storage.removeItem(LOCAL_RECOVERY_KEY);
}
