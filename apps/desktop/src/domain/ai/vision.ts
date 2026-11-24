// Vision for the engineering copilot — show it the actual part, drawing or
// section, never the user's face.
//
// Three rules shape this module:
//
//   1. POLICY FIRST. Nothing is captured until `presenceVerdict` allows it for
//      that surface kind. A refused capture never touches the DOM, so a
//      blocked workspace does no work and produces no pixels.
//   2. A CAPTURE IS NOT A MEASUREMENT. The PNG is a rendered screenshot. The
//      descriptor says so, and the context block tells the model to confirm any
//      number it reads from the image with a kernel tool. The kernel remains
//      the only source of measurements.
//   3. FAIL HONESTLY. A WebGL canvas whose drawing buffer is already cleared
//      encodes an empty frame; that is reported as "nothing to show", never as
//      a successful blank screenshot.
//
// Surfaces register themselves (the 3D viewport, the airfoil section preview)
// and the composer offers whatever is mounted right now. Registration is a
// plain module registry so a surface does not need to know the copilot exists.

import { useMemo, useSyncExternalStore } from "react";
import {
  IMAGE_FILE_CAP_BYTES,
  formatBytes,
  imageSendVerdict,
  type AttachmentDescriptor,
} from "./attachments";
import {
  presenceVerdict,
  type CloudPresencePolicy,
  type PresenceRefusalCode,
  type VisionKind,
} from "./presencePolicy";
import type { ProviderKind } from "./providerConfig";

/** A capture is kept small enough for one IPC hop and one message. */
export const MAX_CAPTURE_BYTES = 2 * 1024 * 1024;
/** Section drawings are vector art; 2× keeps text and thin strokes legible. */
export const SECTION_CAPTURE_SCALE = 2;

export type VisionCapture = {
  kind: VisionKind;
  label: string;
  mimeType: "image/png";
  dataUrl: string;
  dataBase64: string;
  byteSize: number;
  width: number;
  height: number;
  /** ISO-8601, from the capture itself — never a stale session timestamp. */
  capturedAt: string;
};

/** A mounted thing the copilot can be shown. */
export type VisionSurface = {
  id: string;
  kind: VisionKind;
  label: string;
  capture: () => Promise<VisionCapture>;
};

// ---------------------------------------------------------------------------
// Registry — surfaces come and go with their screens
// ---------------------------------------------------------------------------

const registry = new Map<string, VisionSurface>();
const listeners = new Set<() => void>();
let snapshot: VisionSurface[] = [];

function refresh(): void {
  snapshot = Array.from(registry.values());
  for (const listener of listeners) listener();
}

/**
 * Register a surface. Returns the unregister function, so a React effect can
 * return it directly. Re-registering the same id replaces the entry (a screen
 * that re-rendered with a new section keeps one capture target).
 */
export function registerVisionSurface(surface: VisionSurface): () => void {
  registry.set(surface.id, surface);
  refresh();
  return () => {
    if (registry.get(surface.id) === surface) {
      registry.delete(surface.id);
      refresh();
    }
  };
}

export function listVisionSurfaces(kind?: VisionKind): VisionSurface[] {
  return kind ? snapshot.filter((surface) => surface.kind === kind) : snapshot;
}

export function visionSurfacesSnapshot(): VisionSurface[] {
  return snapshot;
}

export function subscribeVisionSurfaces(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Live list of mounted surfaces, for the composer's capture controls. */
export function useVisionSurfaces(kind?: VisionKind): VisionSurface[] {
  const all = useSyncExternalStore(
    subscribeVisionSurfaces,
    visionSurfacesSnapshot,
    visionSurfacesSnapshot,
  );
  return useMemo(
    () => (kind ? all.filter((surface) => surface.kind === kind) : all),
    [all, kind],
  );
}

// ---------------------------------------------------------------------------
// Capture internals (injectable so the checks can run without a real GPU)
// ---------------------------------------------------------------------------

export type VisionCaptureDeps = {
  /** Encode a live canvas to a PNG data URL. */
  canvasToPng?: (canvas: HTMLCanvasElement) => string;
  /** Decode a PNG just enough to report its size and whether it is empty. */
  probePng?: (
    dataUrl: string,
  ) => Promise<{ width: number; height: number; blank: boolean }>;
  /** Rasterise serialized SVG markup at `scale`. */
  rasterizeSvg?: (
    markup: string,
    width: number,
    height: number,
    scale: number,
  ) => Promise<{ dataUrl: string; width: number; height: number }>;
  /** Clock, so a test can assert `capturedAt` without freezing global time. */
  now?: () => number;
};

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("the image data did not decode"));
    image.src = src;
  });
}

/**
 * A frame is "empty" only when every sampled pixel is fully transparent. That
 * is provable (a cleared WebGL buffer encodes exactly that) and says nothing
 * about a frame that is merely featureless.
 */
async function defaultProbePng(
  dataUrl: string,
): Promise<{ width: number; height: number; blank: boolean }> {
  const image = await loadImageElement(dataUrl);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) throw new Error("the capture decoded to zero pixels");
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(width, 32);
  canvas.height = Math.min(height, 32);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("this runtime has no 2D canvas context, so the capture cannot be checked");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let opaque = false;
  for (let index = 3; index < pixels.length; index += 4) {
    if (pixels[index] !== 0) {
      opaque = true;
      break;
    }
  }
  return { width, height, blank: !opaque };
}

async function defaultRasterizeSvg(
  markup: string,
  width: number,
  height: number,
  scale: number,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const image = await loadImageElement(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("this runtime has no 2D canvas context, so the section cannot be rasterized");
  // Section drawings are dark strokes on nothing; a white sheet keeps them
  // legible to a vision model and makes the frame provably non-empty.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height };
}

function base64ByteLength(value: string): number {
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((value.length * 3) / 4) - padding);
}

function finalizeCapture(args: {
  kind: VisionKind;
  label: string;
  dataUrl: string;
  width: number;
  height: number;
  now: () => number;
}): VisionCapture {
  const comma = args.dataUrl.indexOf(",");
  if (comma < 0) {
    throw new Error("VISION_ENCODE_FAILED: the capture did not encode as a data URL");
  }
  const dataBase64 = args.dataUrl.slice(comma + 1);
  const byteSize = base64ByteLength(dataBase64);
  if (byteSize === 0) {
    throw new Error("VISION_ENCODE_FAILED: the capture encoded to zero bytes");
  }
  if (byteSize > MAX_CAPTURE_BYTES) {
    throw new Error(
      `VISION_CAPTURE_TOO_LARGE: the capture is ${formatBytes(byteSize)}; the limit is ` +
        `${formatBytes(MAX_CAPTURE_BYTES)} (and ${formatBytes(IMAGE_FILE_CAP_BYTES)} per message). ` +
        `Zoom in or capture the section instead.`,
    );
  }
  if (!args.width || !args.height) {
    throw new Error("VISION_CAPTURE_EMPTY_SIZE: the capture has no pixel extent");
  }
  return {
    kind: args.kind,
    label: args.label,
    mimeType: "image/png",
    dataUrl: args.dataUrl,
    dataBase64,
    byteSize,
    width: args.width,
    height: args.height,
    capturedAt: new Date(args.now()).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Captures
// ---------------------------------------------------------------------------

/**
 * Capture the 3D viewport's canvas. The viewport is registered with
 * `preserveDrawingBuffer` so a capture taken between frames still holds the
 * last drawn image; if it is nonetheless empty, say so.
 */
export async function captureViewport(
  host: HTMLElement | null | undefined,
  deps: VisionCaptureDeps = {},
): Promise<VisionCapture> {
  if (!host) throw new Error("VISION_NO_VIEWPORT: no viewport is mounted to capture");
  const canvas =
    host instanceof HTMLCanvasElement ? host : host.querySelector("canvas");
  if (!canvas) {
    throw new Error("VISION_NO_CANVAS: the viewport has not created its canvas yet");
  }
  if (!canvas.width || !canvas.height) {
    throw new Error("VISION_NO_CANVAS: the viewport canvas has no pixel extent");
  }

  const encode = deps.canvasToPng ?? ((target: HTMLCanvasElement) => target.toDataURL("image/png"));
  let dataUrl: string;
  try {
    dataUrl = encode(canvas);
  } catch (error) {
    throw new Error(
      `VISION_ENCODE_FAILED: the viewport canvas could not be read (${
        error instanceof Error ? error.message : String(error)
      })`,
    );
  }
  if (!dataUrl.startsWith("data:image/png")) {
    throw new Error("VISION_ENCODE_FAILED: the viewport did not produce a PNG");
  }

  const probe = await (deps.probePng ?? defaultProbePng)(dataUrl);
  if (probe.blank) {
    throw new Error(
      "VISION_EMPTY_FRAME: the viewport returned an empty frame — there is nothing in view to show the copilot. " +
        "Build or select geometry, then retry, or capture the section instead.",
    );
  }
  return finalizeCapture({
    kind: "viewport",
    label: "3D viewport",
    dataUrl,
    width: probe.width,
    height: probe.height,
    now: deps.now ?? Date.now,
  });
}

export type SectionCaptureOptions = {
  label?: string;
  scale?: number;
  deps?: VisionCaptureDeps;
};

function sectionSize(svg: SVGSVGElement): { width: number; height: number } {
  const viewBox = svg.getAttribute("viewBox");
  if (viewBox) {
    const parts = viewBox
      .split(/[\s,]+/)
      .map((part) => Number.parseFloat(part))
      .filter((value) => Number.isFinite(value));
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: parts[2], height: parts[3] };
    }
  }
  const width = Number.parseFloat(svg.getAttribute("width") ?? "");
  const height = Number.parseFloat(svg.getAttribute("height") ?? "");
  if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
    return { width, height };
  }
  return { width: 640, height: 360 };
}

/**
 * Rasterise a section drawing (the airfoil preview's SVG) so the copilot sees
 * the actual outline with its real proportions, not a re-typed description.
 */
export async function captureSection(
  svg: SVGSVGElement | null | undefined,
  options: SectionCaptureOptions = {},
): Promise<VisionCapture> {
  if (!svg) throw new Error("VISION_NO_SECTION: no section drawing is mounted to capture");
  const { width, height } = sectionSize(svg);
  const scale = options.scale ?? SECTION_CAPTURE_SCALE;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  const markup = new XMLSerializer().serializeToString(clone);

  const rasterize = options.deps?.rasterizeSvg ?? defaultRasterizeSvg;
  let raster: { dataUrl: string; width: number; height: number };
  try {
    raster = await rasterize(markup, width, height, scale);
  } catch (error) {
    throw new Error(
      `VISION_RASTERIZE_FAILED: the section drawing could not be rasterized (${
        error instanceof Error ? error.message : String(error)
      })`,
    );
  }
  if (!raster.dataUrl.startsWith("data:image/png")) {
    throw new Error("VISION_ENCODE_FAILED: the section did not rasterize to a PNG");
  }

  return finalizeCapture({
    kind: "section",
    label: options.label?.trim() || "Section drawing",
    dataUrl: raster.dataUrl,
    width: raster.width,
    height: raster.height,
    now: options.deps?.now ?? Date.now,
  });
}

// ---------------------------------------------------------------------------
// Policy + composer integration
// ---------------------------------------------------------------------------

export type CaptureOutcome =
  | { ok: true; capture: VisionCapture }
  | { ok: false; code: PresenceRefusalCode | "CAPTURE_FAILED"; reason: string };

/**
 * The only path the UI uses. The policy is checked before the surface is
 * touched, so a refused capture performs no work and leaves no bytes behind.
 */
export async function captureSurface(
  surface: VisionSurface,
  policy: CloudPresencePolicy,
): Promise<CaptureOutcome> {
  const verdict = presenceVerdict(policy, surface.kind);
  if (!verdict.allowed) return { ok: false, code: verdict.code, reason: verdict.reason };
  try {
    return { ok: true, capture: await surface.capture() };
  } catch (error) {
    return {
      ok: false,
      code: "CAPTURE_FAILED",
      reason: `${surface.label} could not be captured: ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }
}

/**
 * Turn a capture into the same attachment descriptor a picked image produces,
 * with the provenance that matters: this came from a capture, and it is a
 * picture rather than a measurement.
 */
export function visionCaptureToAttachment(
  capture: VisionCapture,
  options: { providerKind: ProviderKind | null },
): AttachmentDescriptor {
  const verdict = imageSendVerdict(capture.mimeType, options.providerKind);
  return {
    id: `capture-${capture.kind}-${capture.capturedAt}`,
    name: `copilot-${capture.kind}.png`,
    kind: "image",
    summary: `Copilot capture — ${capture.label} (${capture.width}×${capture.height}, ${formatBytes(
      capture.byteSize,
    )})`,
    context:
      `Attached capture of the ${capture.label} (${capture.kind} screenshot, ` +
      `${capture.width}×${capture.height} px, taken ${capture.capturedAt}). ` +
      "It is a rendered image from the application, not a kernel measurement: any dimension, " +
      "thickness, area or volume read from the picture must be confirmed with a kernel tool " +
      "before it is quoted as a fact.",
    mimeType: capture.mimeType,
    byteSize: capture.byteSize,
    width: capture.width,
    height: capture.height,
    source: "capture",
    visionEligible: verdict.send,
    createdAt: capture.capturedAt,
    dataBase64: capture.dataBase64,
    captureKind: capture.kind,
  };
}
