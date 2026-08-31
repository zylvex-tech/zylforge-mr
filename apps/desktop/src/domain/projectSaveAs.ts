export type SaveAsRequest = {
  destinationPath: string;
  document: string;
  overwrite: boolean;
};

export type SaveAsResult =
  | { status: "CANCELLED" }
  | { status: "SAVED"; destinationPath: string; document: string }
  | { status: "FAILED"; code: "INVALID_PATH" | "OVERWRITE_REQUIRED" | "INVALID_DOCUMENT"; message: string };

export function validateSaveAsRequest(request: SaveAsRequest, destinationExists = false): SaveAsResult {
  const destination = request.destinationPath.trim();
  if (!destination || !/\.zylforge\.json$/i.test(destination)) {
    return { status: "FAILED", code: "INVALID_PATH", message: "Save As destination must use the .zylforge.json extension." };
  }
  if (destinationExists && !request.overwrite) {
    return { status: "FAILED", code: "OVERWRITE_REQUIRED", message: "The selected project already exists and requires explicit overwrite approval." };
  }
  try {
    const parsed: unknown = JSON.parse(request.document);
    if (!parsed || typeof parsed !== "object" || (parsed as Record<string, unknown>).schema_version !== 2) {
      return { status: "FAILED", code: "INVALID_DOCUMENT", message: "Save As requires a valid schema-2 project document." };
    }
  } catch {
    return { status: "FAILED", code: "INVALID_DOCUMENT", message: "Save As requires valid project JSON." };
  }
  return { status: "SAVED", destinationPath: destination, document: request.document };
}
