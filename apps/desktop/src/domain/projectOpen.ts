export type ProjectSourceStatus = "verified" | "changed" | "unverified" | "native" | "mismatch";

export type ProjectErrorCode =
  | "PROJECT_NOT_FOUND"
  | "PROJECT_INVALID"
  | "PROJECT_UNSUPPORTED_VERSION"
  | "PROJECT_CORRUPT"
  | "PROJECT_PERMISSION_DENIED"
  | "PROJECT_OVERWRITE_REJECTED"
  | "MODEL_NOT_FOUND"
  | "PROJECT_OPERATION_FAILED"
  | "NATIVE_MODEL_INVALID"
  | "NATIVE_MODEL_REGENERATION_FAILED";

export type ProjectOperationError = { code: ProjectErrorCode; message: string };

export type ProjectOpenResult = {
  schemaVersion: 1 | 2;
  projectPath: string;
  sourcePath: string;
  sourceFile?: string;
  sourceStatus: ProjectSourceStatus;
  savedFingerprint?: string;
  currentFingerprint?: string;
  projectDocument?: Record<string, unknown>;
  nativeModel?: Record<string, unknown>;
};

export function projectSourceNeedsConfirmation(result: ProjectOpenResult): boolean {
  // Native projects carry no external STEP source — no fingerprint confirmation.
  if (result.sourceStatus === "native") return false;
  return result.sourceStatus !== "verified";
}

export function parseProjectOperationError(raw: unknown): ProjectOperationError {
  const fallback = String(raw);
  try {
    const parsed: unknown = JSON.parse(fallback);
    if (!parsed || typeof parsed !== "object") throw new Error();
    const item = parsed as { code?: unknown; message?: unknown };
    const codes: ProjectErrorCode[] = [
      "PROJECT_NOT_FOUND", "PROJECT_INVALID", "PROJECT_UNSUPPORTED_VERSION", "PROJECT_CORRUPT",
      "PROJECT_PERMISSION_DENIED", "PROJECT_OVERWRITE_REJECTED", "MODEL_NOT_FOUND",
      "PROJECT_OPERATION_FAILED", "NATIVE_MODEL_INVALID", "NATIVE_MODEL_REGENERATION_FAILED",
    ];
    if (typeof item.code !== "string" || !codes.includes(item.code as ProjectErrorCode) || typeof item.message !== "string") throw new Error();
    return { code: item.code as ProjectErrorCode, message: item.message };
  } catch {
    return { code: "PROJECT_OPERATION_FAILED", message: fallback };
  }
}

export function projectErrorMessage(error: ProjectOperationError): string {
  const labels: Record<ProjectErrorCode, string> = {
    PROJECT_NOT_FOUND: "Project file was not found.",
    PROJECT_INVALID: "The project destination or document is invalid.",
    PROJECT_UNSUPPORTED_VERSION: "This project was created by an incompatible ZylForge version.",
    PROJECT_CORRUPT: "The project file is corrupt or malformed.",
    PROJECT_PERMISSION_DENIED: "ZylForge cannot access that project path. Check permissions.",
    PROJECT_OVERWRITE_REJECTED: "A project already exists at that path; choose another destination.",
    MODEL_NOT_FOUND: "The project references a missing STEP model.",
    PROJECT_OPERATION_FAILED: "The project operation could not be completed.",
    NATIVE_MODEL_INVALID: "The embedded native model is malformed or missing required fields.",
    NATIVE_MODEL_REGENERATION_FAILED: "The native model could not be regenerated into real geometry.",
  };
  return `${labels[error.code]} ${error.message}`;
}

export function parseProjectOpenResult(raw: string): ProjectOpenResult {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") throw new Error();
    const item = value as Record<string, unknown>;
    const fingerprint = item.saved_fingerprint;
    const current = item.current_fingerprint;
    const status = item.source_status;
    if (item.schema_version !== 1 && item.schema_version !== 2
      || typeof item.project_path !== "string"
      || typeof item.source_path !== "string"
      || !["verified", "changed", "unverified", "native", "mismatch"].includes(String(status))
      || (fingerprint !== undefined && (typeof fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(fingerprint)))
      || (current !== undefined && (typeof current !== "string" || !/^[a-f0-9]{64}$/.test(current)))) {
      throw new Error();
    }
    return {
      schemaVersion: item.schema_version,
      projectPath: item.project_path,
      sourcePath: item.source_path,
      sourceFile: typeof item.source_file === "string" ? item.source_file : undefined,
      sourceStatus: status as ProjectSourceStatus,
      savedFingerprint: typeof fingerprint === "string" ? fingerprint : undefined,
      currentFingerprint: typeof current === "string" ? current : undefined,
      projectDocument: item.project_document && typeof item.project_document === "object"
        ? item.project_document as Record<string, unknown>
        : undefined,
      nativeModel: item.native_model && typeof item.native_model === "object"
        ? item.native_model as Record<string, unknown>
        : undefined,
    };
  } catch {
    throw new Error("invalid project open response");
  }
}
