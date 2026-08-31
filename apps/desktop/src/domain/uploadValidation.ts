// Client-side pre-validation for the in-app STEP file picker. This mirrors the
// native `stage_upload` guard in src-tauri/src/main.rs (extension, non-empty,
// size cap) so the user gets an instant, honest rejection without a round-trip.
// The Rust side re-validates authoritatively — this never replaces it.

// Must match MAX_UPLOAD_BYTES in src-tauri/src/main.rs (16 MiB). Kept in sync
// deliberately: the picker ships bytes over IPC, so both ends bound the size.
export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;

export type UploadCheck = { ok: true } | { ok: false; reason: string };

/** True for names ending in `.step` / `.stp`, case-insensitive. */
export function hasStepExtension(fileName: string): boolean {
  return /\.(step|stp)$/i.test(fileName.trim());
}

/**
 * Validate a picked file before reading its bytes. Pure — takes only the name
 * and size so it is trivially testable and framework-free.
 */
export function validateStepUpload(file: { name: string; size: number }): UploadCheck {
  if (!hasStepExtension(file.name)) {
    return { ok: false, reason: "Only .step or .stp files can be opened." };
  }
  if (file.size <= 0) {
    return { ok: false, reason: "That file is empty." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const mib = (file.size / (1024 * 1024)).toFixed(1);
    const cap = MAX_UPLOAD_BYTES / (1024 * 1024);
    return {
      ok: false,
      reason: `That file is ${mib} MiB, over the ${cap} MiB in-app limit. Use drag-and-drop for larger files.`,
    };
  }
  return { ok: true };
}
