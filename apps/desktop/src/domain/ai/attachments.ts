// File handling for the AI engineer composer.
//
// Three families of attachments:
//   * text (.txt/.csv/.json/.md) — read as UTF-8, inlined into the request as
//     a system context block, capped at 256 KiB.
//   * STEP geometry (.step/.stp) — the bytes are handed to the kernel command
//     `load_step_bytes` (capped at 16 MiB); the kernel measures the solid and
//     returns the ShapeResult JSON, which this module reduces to a compact
//     measured summary that feeds the engineer's context.
//   * image (png/jpg/jpeg/webp/gif) — kept as base64 on the descriptor with
//     factual metadata (MIME, dimensions, byte size) so the composer can show
//     a thumbnail. Whether pixels are actually SENT to a model is decided per
//     request by `imageSendVerdict` (structural facts about the provider
//     family) — this module never claims a model can interpret an image.
//
// Every kernel call is guarded: a missing/unregistered command surfaces its
// real error instead of a fake success.

import { invokeCommand, newId, type InvokeFn } from "./runtime";
import type { ProviderKind } from "./providerConfig";

export type AttachmentKind = "text" | "step" | "image";

/** Where the bytes came from — recorded for honest provenance on the chip. */
export type AttachmentSource = "picker" | "drop" | "clipboard" | "capture";

/** Rendered as a chip; `context` is injected into the chat request. */
export type AttachmentDescriptor = {
  id: string;
  name: string;
  kind: AttachmentKind;
  summary: string;
  context?: string;
  // Image-only fields (absent for text/step chips).
  mimeType?: string;
  byteSize?: number;
  width?: number;
  height?: number;
  source?: AttachmentSource;
  /** Structural eligibility AT ATTACH TIME (see `imageSendVerdict`). A
   *  snapshot for the chip, not a promise — the send path re-evaluates it. */
  visionEligible?: boolean;
  /** ISO-8601. */
  createdAt?: string;
  /** Raw image bytes, base64. Session-scoped: intentionally NOT persisted
   *  (localStorage quota) — after a restart the chip survives without bytes. */
  dataBase64?: string;
  /** Set when this image is a workspace capture rather than a picked file, so
   *  the composer can replace the previous capture of the same surface. */
  captureKind?: "viewport" | "section";
};

export const TEXT_EXTENSIONS = ["txt", "csv", "json", "md"] as const;
export const STEP_EXTENSIONS = ["step", "stp"] as const;
export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"] as const;
export const TEXT_FILE_CAP_BYTES = 256 * 1024;
export const STEP_FILE_CAP_BYTES = 16 * 1024 * 1024;
/** Per-image cap: pasted screenshots live well under this; keeps one message's
 *  base64 payload reasonable over the Tauri IPC boundary. */
export const IMAGE_FILE_CAP_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_ATTACHMENTS = 6;

export const SUPPORTED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;
export type SupportedImageMimeType = (typeof SUPPORTED_IMAGE_MIME_TYPES)[number];

const MIME_BY_IMAGE_EXT: Record<string, SupportedImageMimeType> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

function isSupportedImageMime(value: string): value is SupportedImageMimeType {
  return (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(value);
}

/** The measured subset of the kernel's ShapeResult used for engineer context. */
export type MeasuredShape = {
  source_file: string;
  volume_mm3: number;
  area_mm2: number;
  center_mm: [number, number, number];
  bounding_box_mm: [number, number, number, number, number, number];
  is_valid: boolean;
  is_watertight: boolean;
  face_count: number;
  edge_count: number;
};

/** Lower-cased extension without the dot, or "" when the name has none. */
export function fileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : "";
}

/** Kind for a supported file name; null for anything unsupported. */
export function attachmentKindForName(name: string): AttachmentKind | null {
  const ext = fileExtension(name);
  if ((TEXT_EXTENSIONS as readonly string[]).includes(ext)) return "text";
  if ((STEP_EXTENSIONS as readonly string[]).includes(ext)) return "step";
  if ((IMAGE_EXTENSIONS as readonly string[]).includes(ext)) return "image";
  return null;
}

/**
 * Canonical MIME for an image candidate: trusts the OS-declared `type` when it
 * is one of the four supported types, else falls back to the file extension
 * (clipboard files in WebView2 arrive as `image.png`, but some sources omit or
 * mangle names — the browser `type` is the better signal when present).
 * Returns null when the file is not a supported image.
 */
export function resolveImageMime(name: string, type?: string): SupportedImageMimeType | null {
  const declared = (type ?? "").toLowerCase();
  if (declared === "image/jpg") return "image/jpeg"; // common non-standard alias
  if (isSupportedImageMime(declared)) return declared;
  const fromExt = MIME_BY_IMAGE_EXT[fileExtension(name)];
  return fromExt ?? null;
}

/** Kind from name and/or declared MIME type; null for anything unsupported. */
export function attachmentKindFor(name: string, type?: string): AttachmentKind | null {
  const ext = fileExtension(name);
  if ((TEXT_EXTENSIONS as readonly string[]).includes(ext)) return "text";
  if ((STEP_EXTENSIONS as readonly string[]).includes(ext)) return "step";
  if (resolveImageMime(name, type)) return "image";
  return null;
}

export type AttachmentValidation = { ok: true } | { ok: false; error: string };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

/** Extension + size cap validation. Pure; used by both UI and tests. */
export function validateAttachment(
  name: string,
  sizeBytes: number,
  type?: string,
): AttachmentValidation {
  const kind = attachmentKindFor(name, type);
  if (!kind) {
    return {
      ok: false,
      error: `Unsupported file "${name}". Supported: ${[
        ...TEXT_EXTENSIONS,
        ...STEP_EXTENSIONS,
        ...IMAGE_EXTENSIONS,
      ].join(", ")}.`,
    };
  }
  const cap =
    kind === "step"
      ? STEP_FILE_CAP_BYTES
      : kind === "image"
        ? IMAGE_FILE_CAP_BYTES
        : TEXT_FILE_CAP_BYTES;
  if (sizeBytes > cap) {
    return {
      ok: false,
      error: `"${name}" is ${formatBytes(sizeBytes)}; the ${kind} attachment limit is ${formatBytes(cap)}.`,
    };
  }
  if (kind === "image" && sizeBytes === 0) {
    return { ok: false, error: `"${name}" is empty — there is no image to attach.` };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Image input — structural eligibility only (never a model-capability claim)
// ---------------------------------------------------------------------------

/**
 * Will this image actually be put on the wire for the given provider family?
 *
 * This is a statement about wire formats, not about intelligence:
 *   * no provider selected → nothing can be sent yet;
 *   * `template-offline` replies from a local template — it has no image input
 *     path at all, so pixels never leave the composer;
 *   * openai-compatible / anthropic / local-ollama all define an image part in
 *     their message schemas, so a supported-format image is carried end to end.
 * Whether a specific MODEL understands the pixels is verified only when the
 * provider answers — a rejection surfaces as the provider's real error.
 */
export type ImageSendVerdict = { send: true } | { send: false; reason: string };

export function imageSendVerdict(
  mimeType: string | undefined,
  providerKind: ProviderKind | null | undefined,
): ImageSendVerdict {
  if (!mimeType || !isSupportedImageMime(mimeType)) {
    return {
      send: false,
      reason: `unsupported image format ${mimeType ? `"${mimeType}"` : "(unknown)"} — supported: PNG, JPEG, WebP, GIF`,
    };
  }
  if (providerKind === null || providerKind === undefined) {
    return { send: false, reason: "no provider is selected yet, so nothing can be sent" };
  }
  if (providerKind === "template-offline") {
    return {
      send: false,
      reason: "the offline template provider has no image input path — the image stays local",
    };
  }
  return { send: true };
}

/**
 * Defensive parse of the kernel's measured ShapeResult JSON (accepts either a
 * JSON string or an already-parsed object). Anything unexpected throws instead
 * of flowing on as a fake measurement.
 */
export function parseMeasuredShape(raw: unknown): MeasuredShape {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error("invalid measured geometry response");
    }
  }
  if (!value || typeof value !== "object") throw new Error("invalid measured geometry response");
  const item = value as Record<string, unknown>;
  const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  const isVec3 = (v: unknown): v is [number, number, number] =>
    Array.isArray(v) && v.length === 3 && v.every(isNum);
  const isBounds = (v: unknown): v is [number, number, number, number, number, number] =>
    Array.isArray(v) && v.length === 6 && v.every(isNum);
  if (
    typeof item.source_file !== "string" ||
    !isNum(item.volume_mm3) ||
    !isNum(item.area_mm2) ||
    !isVec3(item.center_mm) ||
    !isBounds(item.bounding_box_mm) ||
    typeof item.is_valid !== "boolean" ||
    typeof item.is_watertight !== "boolean" ||
    !isNum(item.face_count) ||
    !Number.isInteger(item.face_count) ||
    item.face_count < 0 ||
    !isNum(item.edge_count) ||
    !Number.isInteger(item.edge_count) ||
    item.edge_count < 0
  ) {
    throw new Error("invalid measured geometry response");
  }
  return {
    source_file: item.source_file,
    volume_mm3: item.volume_mm3,
    area_mm2: item.area_mm2,
    center_mm: item.center_mm,
    bounding_box_mm: item.bounding_box_mm,
    is_valid: item.is_valid,
    is_watertight: item.is_watertight,
    face_count: item.face_count,
    edge_count: item.edge_count,
  };
}

/** Compact, human-readable measured summary appended to the engineer's context. */
export function formatMeasuredSummary(shape: MeasuredShape): string {
  const [x0, y0, z0, x1, y1, z1] = shape.bounding_box_mm;
  const [cx, cy, cz] = shape.center_mm;
  // Two decimals max, trailing zeros trimmed: 12000 → "12000", 2.50 → "2.5".
  const fmt = (v: number): string => String(parseFloat(v.toFixed(2)));
  return [
    `source: ${shape.source_file}`,
    `volume: ${fmt(shape.volume_mm3)} mm³`,
    `surface area: ${fmt(shape.area_mm2)} mm²`,
    `bounds: [${fmt(x0)}, ${fmt(y0)}, ${fmt(z0)}] → [${fmt(x1)}, ${fmt(y1)}, ${fmt(z1)}] mm`,
    `center: (${fmt(cx)}, ${fmt(cy)}, ${fmt(cz)}) mm`,
    `faces: ${shape.face_count}, edges: ${shape.edge_count}`,
    `valid: ${shape.is_valid ? "yes" : "no"}, watertight: ${shape.is_watertight ? "yes" : "no"}`,
  ].join("\n");
}

/** Minimal file shape so tests can pass plain objects instead of real Files. */
export type FileLike = {
  name: string;
  size: number;
  /** OS-declared MIME, when the source provides one (clipboard/drop usually do). */
  type?: string;
  text: () => Promise<string>;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

/**
 * Read a text attachment, defensively truncating to the 256 KiB cap. Uses the
 * File/Blob `text()` reader (supported by WebView2 and jsdom); falls back to
 * FileReader for exotic Blob-like inputs that lack the method.
 */
export async function readTextAttachment(
  file: FileLike,
): Promise<{ text: string; truncated: boolean }> {
  const text = await readFileText(file);
  const encoder = new TextEncoder();
  if (encoder.encode(text).length <= TEXT_FILE_CAP_BYTES) return { text, truncated: false };
  let truncated = text;
  while (encoder.encode(truncated).length > TEXT_FILE_CAP_BYTES) {
    truncated = truncated.slice(0, Math.floor(truncated.length * 0.9));
  }
  return { text: truncated, truncated: true };
}

async function readFileText(file: FileLike): Promise<string> {
  if (typeof file.text === "function") {
    try {
      return await file.text();
    } catch {
      /* fall through to FileReader */
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsText(file as unknown as Blob);
  });
}

async function readFileBytes(file: FileLike): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") {
    try {
      return await file.arrayBuffer();
    } catch {
      /* fall through to FileReader */
    }
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsArrayBuffer(file as unknown as Blob);
  });
}

/**
 * Send a STEP file's bytes to the kernel for measurement. `deps.invokeFn`
 * lets tests inject a fake; production uses the guarded `invokeCommand`.
 */
export async function loadStepAttachment(
  file: FileLike,
  deps?: { invokeFn?: InvokeFn },
): Promise<MeasuredShape> {
  const buffer = await readFileBytes(file);
  const bytes = Array.from(new Uint8Array(buffer));
  const contents = bytes.slice(0, STEP_FILE_CAP_BYTES);
  const invokeFn = deps?.invokeFn ?? invokeCommand;
  const raw = await invokeFn<unknown>("load_step_bytes", {
    fileName: file.name,
    contents,
  });
  return parseMeasuredShape(raw);
}

/** Validate, read, and reduce one attachment to a descriptor (chip + context). */
export async function processAttachment(
  file: FileLike,
  deps?: {
    invokeFn?: InvokeFn;
    source?: AttachmentSource;
    providerKind?: ProviderKind | null;
    probe?: ImageProbe;
  },
): Promise<AttachmentDescriptor> {
  const kind = attachmentKindFor(file.name, file.type);
  if (kind === "image") return processImageAttachment(file, deps);

  const validation = validateAttachment(file.name, file.size, file.type);
  if (!validation.ok) throw new Error(validation.error);
  const resolvedKind = kind ?? "text";

  if (resolvedKind === "step") {
    const shape = await loadStepAttachment(file, deps);
    return {
      id: newId(),
      name: file.name,
      kind: "step",
      summary: `${file.name} — measured geometry`,
      context: `Measured geometry from attached file "${shape.source_file}":\n${formatMeasuredSummary(shape)}`,
    };
  }

  const { text, truncated } = await readTextAttachment(file);
  return {
    id: newId(),
    name: file.name,
    kind: "text",
    summary: `${file.name} — text (${text.length} chars${truncated ? ", truncated" : ""})`,
    context: `Attached file "${file.name}" (text):\n${text}`,
  };
}

// ---------------------------------------------------------------------------
// Image attachments — bytes stay local to the session; facts stay factual
// ---------------------------------------------------------------------------

/** Base64-encode bytes without blowing the call stack on multi-MiB files. */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const CHUNK = 0x8000; // 32 KiB slices keep String.fromCharCode within limits
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export type ImageDimensions = { width: number; height: number };
export type ImageProbe = (dataUrl: string) => Promise<ImageDimensions>;

/**
 * Decode-probe via a real Image element (WebView2 decodes data: URLs). A file
 * that will not decode is rejected honestly instead of being attached with
 * invented dimensions.
 */
export function probeImageDimensions(dataUrl: string): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        reject(new Error("the image decoded to zero pixels"));
      }
    };
    img.onerror = () => reject(new Error("the data did not decode as an image"));
    img.src = dataUrl;
  });
}

/**
 * Validate, decode, and reduce one image file to a descriptor:
 * bytes → base64 (for thumbnails + the wire), dimensions from a real decode,
 * factual metadata, and a structural eligibility snapshot.
 */
export async function processImageAttachment(
  file: FileLike,
  deps?: {
    source?: AttachmentSource;
    providerKind?: ProviderKind | null;
    probe?: ImageProbe;
  },
): Promise<AttachmentDescriptor> {
  const validation = validateAttachment(file.name, file.size, file.type);
  if (!validation.ok) throw new Error(validation.error);
  const mime = resolveImageMime(file.name, file.type);
  if (!mime) {
    throw new Error(
      `Unsupported image file "${file.name}". Supported: ${IMAGE_EXTENSIONS.join(", ")}.`,
    );
  }

  const buffer = await readFileBytes(file);
  const dataBase64 = bytesToBase64(new Uint8Array(buffer));
  const dataUrl = `data:${mime};base64,${dataBase64}`;

  let dimensions: ImageDimensions;
  try {
    dimensions = await (deps?.probe ?? probeImageDimensions)(dataUrl);
  } catch (error) {
    throw new Error(
      `Could not attach "${file.name}": ${error instanceof Error ? error.message : String(error)}.`,
    );
  }

  const verdict = imageSendVerdict(mime, deps?.providerKind);
  return {
    id: newId(),
    name: file.name,
    kind: "image",
    summary: `${file.name} — image ${mime}, ${dimensions.width}×${dimensions.height} (${formatBytes(file.size)})`,
    context: `Attached image "${file.name}" (${mime}, ${dimensions.width}×${dimensions.height}, ${formatBytes(file.size)}).`,
    mimeType: mime,
    byteSize: file.size,
    width: dimensions.width,
    height: dimensions.height,
    source: deps?.source ?? "picker",
    visionEligible: verdict.send,
    createdAt: new Date().toISOString(),
    dataBase64,
  };
}
