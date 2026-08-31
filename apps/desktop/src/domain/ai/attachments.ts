// File handling for the AI engineer composer.
//
// Two families of attachments:
//   * text (.txt/.csv/.json/.md) — read as UTF-8, inlined into the request as
//     a system context block, capped at 256 KiB.
//   * STEP geometry (.step/.stp) — the bytes are handed to the kernel command
//     `load_step_bytes` (capped at 16 MiB); the kernel measures the solid and
//     returns the ShapeResult JSON, which this module reduces to a compact
//     measured summary that feeds the engineer's context.
//
// Every kernel call is guarded: a missing/unregistered command surfaces its
// real error instead of a fake success.

import { invokeCommand, newId, type InvokeFn } from "./runtime";

export type AttachmentKind = "text" | "step";

/** Rendered as a chip; `context` is injected into the chat request. */
export type AttachmentDescriptor = {
  id: string;
  name: string;
  kind: AttachmentKind;
  summary: string;
  context?: string;
};

export const TEXT_EXTENSIONS = ["txt", "csv", "json", "md"] as const;
export const STEP_EXTENSIONS = ["step", "stp"] as const;
export const TEXT_FILE_CAP_BYTES = 256 * 1024;
export const STEP_FILE_CAP_BYTES = 16 * 1024 * 1024;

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
  return null;
}

export type AttachmentValidation = { ok: true } | { ok: false; error: string };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

/** Extension + size cap validation. Pure; used by both UI and tests. */
export function validateAttachment(name: string, sizeBytes: number): AttachmentValidation {
  const kind = attachmentKindForName(name);
  if (!kind) {
    return {
      ok: false,
      error: `Unsupported file "${name}". Supported: ${[...TEXT_EXTENSIONS, ...STEP_EXTENSIONS].join(", ")}.`,
    };
  }
  const cap = kind === "step" ? STEP_FILE_CAP_BYTES : TEXT_FILE_CAP_BYTES;
  if (sizeBytes > cap) {
    return {
      ok: false,
      error: `"${name}" is ${formatBytes(sizeBytes)}; the ${kind} attachment limit is ${formatBytes(cap)}.`,
    };
  }
  return { ok: true };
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
  deps?: { invokeFn?: InvokeFn },
): Promise<AttachmentDescriptor> {
  const validation = validateAttachment(file.name, file.size);
  if (!validation.ok) throw new Error(validation.error);
  const kind = attachmentKindForName(file.name) as AttachmentKind;

  if (kind === "step") {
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
