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
//
// A section preview is the exception: it lives in the engineering workbench
// while the composer lives on the AI screen, so the workbench PUBLISHES a
// serialized copy of the last outline. That snapshot is a capturable surface on
// every screen, and it is replaced (never stacked) when a new section is
// previewed.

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
  /** Kernel measurements of the thing pictured, when the surface has them. */
  facts?: SectionFacts;
};

/**
 * A section's kernel-reported geometry, carried alongside the picture so the
 * copilot can quote verified numbers instead of reading pixels. These values
 * come from the kernel's own inspection (`airfoil_preview`); nothing here is
 * re-derived from the rendered SVG, and no aerodynamic claim is implied.
 */
export type SectionFacts = {
  designation: string;
  chordMm: number;
  spanMm: number;
  points: number;
  /** Fractions of chord (0.12 = 12%), as the kernel reports them. */
  maxThicknessRatio: number;
  maxThicknessX: number;
  maxCamberRatio: number;
  maxCamberX: number;
  leRadiusMm: number;
  teGapMm: number;
  sectionAreaMm2: number;
  volumeMm3: number;
};

/** One line per kernel measurement, for the attachment context. */
export function describeSectionFacts(facts: SectionFacts): string {
  const lines = [
    `designation ${facts.designation}`,
    `chord ${facts.chordMm.toFixed(2)} mm, span ${facts.spanMm.toFixed(2)} mm`,
    `max thickness ${(facts.maxThicknessRatio * 100).toFixed(2)}% at ${(
      facts.maxThicknessX * 100
    ).toFixed(1)}% chord`,
    `max camber ${(facts.maxCamberRatio * 100).toFixed(2)}% at ${(
      facts.maxCamberX * 100
    ).toFixed(1)}% chord`,
    `leading-edge radius ${facts.leRadiusMm.toFixed(2)} mm`,
    `trailing-edge gap ${facts.teGapMm.toFixed(4)} mm`,
    `section area ${facts.sectionAreaMm2.toFixed(1)} mm²`,
    `volume ${facts.volumeMm3.toFixed(1)} mm³`,
    `points ${facts.points}`,
  ];
  return lines.map((line) => `  - ${line}`).join("\n");
}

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
  facts?: SectionFacts;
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
    ...(args.facts ? { facts: args.facts } : {}),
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
  /** Kernel measurements to travel with the picture. */
  facts?: SectionFacts;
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
 * A section drawing kept as self-contained SVG markup, so it stays capturable
 * after the workbench that rendered it unmounts. Serializing at publish time is
 * what makes the outline reachable from another route: no live element is
 * needed, only the markup the browser already drew.
 */
export type SectionSnapshot = {
  designation: string;
  label: string;
  markup: string;
  width: number;
  height: number;
  publishedAt: string;
  /** Kernel measurements that belong to this outline, kept with it. */
  facts?: SectionFacts;
};

export function serializeSection(
  svg: SVGSVGElement,
  options: {
    label?: string;
    designation?: string;
    facts?: SectionFacts;
    now?: () => number;
  } = {},
): SectionSnapshot {
  const { width, height } = sectionSize(svg);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  return {
    designation: options.designation?.trim() || "section",
    label: options.label?.trim() || "Section drawing",
    markup: new XMLSerializer().serializeToString(clone),
    width,
    height,
    publishedAt: new Date((options.now ?? Date.now)()).toISOString(),
    ...(options.facts ? { facts: options.facts } : {}),
  };
}

async function rasterizeSectionSnapshot(
  snapshot: Pick<SectionSnapshot, "markup" | "width" | "height" | "label" | "facts">,
  options: SectionCaptureOptions,
): Promise<VisionCapture> {
  const scale = options.scale ?? SECTION_CAPTURE_SCALE;
  const rasterize = options.deps?.rasterizeSvg ?? defaultRasterizeSvg;
  let raster: { dataUrl: string; width: number; height: number };
  try {
    raster = await rasterize(snapshot.markup, snapshot.width, snapshot.height, scale);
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
    label: options.label?.trim() || snapshot.label,
    dataUrl: raster.dataUrl,
    width: raster.width,
    height: raster.height,
    now: options.deps?.now ?? Date.now,
    facts: options.facts ?? snapshot.facts,
  });
}

/**
 * Rasterise a live section drawing (the airfoil preview's SVG) so the copilot
 * sees the actual outline with its real proportions, not a re-typed
 * description.
 */
export async function captureSection(
  svg: SVGSVGElement | null | undefined,
  options: SectionCaptureOptions = {},
): Promise<VisionCapture> {
  if (!svg) throw new Error("VISION_NO_SECTION: no section drawing is mounted to capture");
  return rasterizeSectionSnapshot(
    serializeSection(svg, { label: options.label, facts: options.facts }),
    options,
  );
}

/**
 * Rasterise a published snapshot. This is the path used from the AI screen,
 * where the workbench that drew the section is no longer mounted.
 */
export async function captureSectionSnapshot(
  snapshot: SectionSnapshot | null | undefined,
  options: SectionCaptureOptions = {},
): Promise<VisionCapture> {
  if (!snapshot || !snapshot.markup.trim()) {
    throw new Error(
      "VISION_NO_SECTION: no section has been previewed yet — inspect a section in the airfoil workbench, then capture it here.",
    );
  }
  return rasterizeSectionSnapshot(snapshot, options);
}

// ---------------------------------------------------------------------------
// Published section — the last outline, available on every screen
// ---------------------------------------------------------------------------

let publishedSection: SectionSnapshot | null = null;
const sectionListeners = new Set<() => void>();

/** Publish (or with `null`, clear) the section the copilot may capture. */
export function publishSection(snapshot: SectionSnapshot | null): void {
  publishedSection = snapshot;
  for (const listener of sectionListeners) listener();
}

export function sectionSnapshot(): SectionSnapshot | null {
  return publishedSection;
}

export function subscribeSectionSnapshot(listener: () => void): () => void {
  sectionListeners.add(listener);
  return () => {
    sectionListeners.delete(listener);
  };
}

export function useSectionSnapshot(): SectionSnapshot | null {
  return useSyncExternalStore(
    subscribeSectionSnapshot,
    sectionSnapshot,
    sectionSnapshot,
  );
}

/**
 * The composer's section target: the live preview when its workbench is on the
 * same screen, otherwise the last section previewed anywhere in the workspace.
 */
export function useSectionSurface(): VisionSurface | null {
  const live = useVisionSurfaces("section");
  const snapshot = useSectionSnapshot();
  return useMemo(() => {
    if (live.length > 0) return live[0];
    if (!snapshot) return null;
    return {
      id: "section:last",
      kind: "section" as const,
      label: snapshot.label,
      capture: () => captureSectionSnapshot(snapshot, { label: snapshot.label }),
    };
  }, [live, snapshot]);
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
  const header =
    `Attached capture of the ${capture.label} (${capture.kind} screenshot, ` +
    `${capture.width}×${capture.height} px, taken ${capture.capturedAt}).`;
  // The picture stays a picture; the numbers beside it are the kernel's. Both
  // halves are labelled, so the model can never present a pixel read as a fact.
  const context = capture.facts
    ? `${header} The image is a rendered picture, not a measurement — do not read sizes ` +
      `off it. The kernel's own inspection of this section reported these measurements:\n` +
      `${describeSectionFacts(capture.facts)}\n` +
      "Quote these kernel measurements (and say they came from the kernel) whenever you " +
      "state a dimension, thickness, station, area or volume for this section."
    : `${header} It is a rendered image from the application, not a kernel measurement: any ` +
      "dimension, thickness, area or volume read from the picture must be confirmed with a " +
      "kernel tool before it is quoted as a fact.";
  return {
    id: `capture-${capture.kind}-${capture.capturedAt}`,
    name: `copilot-${capture.kind}.png`,
    kind: "image",
    summary: `Copilot capture — ${capture.label} (${capture.width}×${capture.height}, ${formatBytes(
      capture.byteSize,
    )})${capture.facts ? " · kernel facts" : ""}`,
    context,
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
