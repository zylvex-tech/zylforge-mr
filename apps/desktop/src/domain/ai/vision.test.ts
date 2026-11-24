import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_CAPTURE_BYTES,
  SECTION_CAPTURE_SCALE,
  captureSection,
  captureSectionSnapshot,
  captureSurface,
  captureViewport,
  describeSectionFacts,
  listVisionSurfaces,
  publishSection,
  registerVisionSurface,
  sectionSnapshot,
  serializeSection,
  subscribeVisionSurfaces,
  useSectionSurface,
  visionCaptureToAttachment,
  visionSurfacesSnapshot,
  type VisionCapture,
  type VisionSurface,
} from "./vision";
import type { CloudPresencePolicy } from "./presencePolicy";

const PNG = "data:image/png;base64,AAAA";

const ALLOWED: CloudPresencePolicy = {
  profile: "standard",
  cloudPresence: true,
  allowViewportCapture: true,
  allowSectionCapture: true,
};

const REFUSED: CloudPresencePolicy = { ...ALLOWED, cloudPresence: false };

const NACA_2412 = {
  designation: "NACA 2412",
  chordMm: 100,
  spanMm: 600,
  points: 201,
  maxThicknessRatio: 0.12,
  maxThicknessX: 0.3,
  maxCamberRatio: 0.02,
  maxCamberX: 0.4,
  leRadiusMm: 1.58,
  teGapMm: 0.0001,
  sectionAreaMm2: 824.6,
  volumeMm3: 494760.2,
};

function fakeHost(): { host: HTMLElement; canvas: HTMLCanvasElement } {
  const host = document.createElement("div");
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 600;
  host.appendChild(canvas);
  return { host, canvas };
}

describe("captureViewport", () => {
  it("refuses when no viewport is mounted", async () => {
    await expect(captureViewport(null)).rejects.toThrow(/VISION_NO_VIEWPORT/);
  });

  it("refuses when the viewport has no canvas", async () => {
    await expect(captureViewport(document.createElement("div"))).rejects.toThrow(
      /VISION_NO_CANVAS/,
    );
  });

  it("reports an empty frame instead of attaching a blank screenshot", async () => {
    const { host } = fakeHost();
    await expect(
      captureViewport(host, {
        canvasToPng: () => PNG,
        probePng: async () => ({ width: 800, height: 600, blank: true }),
      }),
    ).rejects.toThrow(/VISION_EMPTY_FRAME/);
  });

  it("captures the canvas with real dimensions and byte size", async () => {
    const { host, canvas } = fakeHost();
    const encode = vi.fn((target: HTMLCanvasElement) => {
      expect(target).toBe(canvas);
      return PNG;
    });
    const capture = await captureViewport(host, {
      canvasToPng: encode,
      probePng: async () => ({ width: 800, height: 600, blank: false }),
      now: () => Date.UTC(2026, 10, 24, 12, 0, 0),
    });
    expect(encode).toHaveBeenCalledTimes(1);
    expect(capture).toMatchObject({
      kind: "viewport",
      label: "3D viewport",
      mimeType: "image/png",
      width: 800,
      height: 600,
      byteSize: 3,
      capturedAt: "2026-11-24T12:00:00.000Z",
    });
  });

  it("refuses a capture larger than the policy-independent cap", async () => {
    const { host } = fakeHost();
    const huge = `data:image/png;base64,${"A".repeat(
      Math.ceil(((MAX_CAPTURE_BYTES + 64) * 4) / 3),
    )}`;
    await expect(
      captureViewport(host, {
        canvasToPng: () => huge,
        probePng: async () => ({ width: 800, height: 600, blank: false }),
      }),
    ).rejects.toThrow(/VISION_CAPTURE_TOO_LARGE/);
  });
});

describe("captureSection", () => {
  function sectionSvg(): SVGSVGElement {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 340 150");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M0 0 L10 10 Z");
    svg.appendChild(path);
    return svg as SVGSVGElement;
  }

  it("refuses when no section drawing is mounted", async () => {
    await expect(captureSection(null)).rejects.toThrow(/VISION_NO_SECTION/);
  });

  it("rasterizes the serialized SVG at the section scale", async () => {
    const rasterizeSvg = vi.fn(
      async (_markup: string, _width: number, _height: number, _scale: number) => ({
        dataUrl: PNG,
        width: 680,
        height: 300,
      }),
    );
    const capture = await captureSection(sectionSvg(), {
      label: "NACA 2412 section",
      deps: { rasterizeSvg, now: () => 0 },
    });
    expect(rasterizeSvg).toHaveBeenCalledTimes(1);
    const [markup, width, height, scale] = rasterizeSvg.mock.calls[0];
    expect({ width, height, scale }).toEqual({
      width: 340,
      height: 150,
      scale: SECTION_CAPTURE_SCALE,
    });
    expect(markup).toContain("<svg");
    expect(capture).toMatchObject({
      kind: "section",
      label: "NACA 2412 section",
      width: 680,
      height: 300,
    });
  });

  it("carries the kernel's facts through the rasterized capture", async () => {
    const capture = await captureSection(sectionSvg(), {
      label: "NACA 2412 section",
      facts: NACA_2412,
      deps: {
        rasterizeSvg: async () => ({ dataUrl: PNG, width: 680, height: 300 }),
        now: () => 0,
      },
    });
    expect(capture.facts).toEqual(NACA_2412);
  });

  it("surfaces a rasterizer failure with its real reason", async () => {
    await expect(
      captureSection(sectionSvg(), {
        deps: {
          rasterizeSvg: async () => {
            throw new Error("blocked by content security policy");
          },
        },
      }),
    ).rejects.toThrow(/VISION_RASTERIZE_FAILED.*content security policy/);
  });
});

describe("captureSurface", () => {
  const surface = (capture: () => Promise<VisionCapture>): VisionSurface => ({
    id: "test:surface",
    kind: "section",
    label: "Test section",
    capture,
  });

  it("refuses without touching the surface when the policy says no", async () => {
    const capture = vi.fn<() => Promise<VisionCapture>>();
    const outcome = await captureSurface(surface(capture), REFUSED);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.code).toBe("CLOUD_PRESENCE_OFF");
    expect(capture).not.toHaveBeenCalled();
  });

  it("returns the capture when policy allows and the surface succeeds", async () => {
    const value: VisionCapture = {
      kind: "section",
      label: "Test section",
      mimeType: "image/png",
      dataUrl: PNG,
      dataBase64: "AAAA",
      byteSize: 3,
      width: 10,
      height: 10,
      capturedAt: "2026-11-24T00:00:00.000Z",
    };
    const outcome = await captureSurface(surface(async () => value), ALLOWED);
    expect(outcome).toEqual({ ok: true, capture: value });
  });

  it("turns a thrown capture into a named failure", async () => {
    const outcome = await captureSurface(
      surface(async () => {
        throw new Error("VISION_EMPTY_FRAME: nothing in view");
      }),
      ALLOWED,
    );
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.code).toBe("CAPTURE_FAILED");
      expect(outcome.reason).toMatch(/Test section could not be captured.*nothing in view/);
    }
  });
});

describe("visionCaptureToAttachment", () => {
  const capture: VisionCapture = {
    kind: "viewport",
    label: "3D viewport",
    mimeType: "image/png",
    dataUrl: PNG,
    dataBase64: "AAAA",
    byteSize: 3,
    width: 800,
    height: 600,
    capturedAt: "2026-11-24T00:00:00.000Z",
  };

  it("marks the image as a capture and eligible for a vision provider", () => {
    const attachment = visionCaptureToAttachment(capture, { providerKind: "openai-compatible" });
    expect(attachment).toMatchObject({
      kind: "image",
      mimeType: "image/png",
      source: "capture",
      captureKind: "viewport",
      visionEligible: true,
      width: 800,
      height: 600,
      dataBase64: "AAAA",
    });
    expect(attachment.name).toBe("copilot-viewport.png");
  });

  it("keeps the image local for the offline template provider", () => {
    const attachment = visionCaptureToAttachment(capture, { providerKind: "template-offline" });
    expect(attachment.visionEligible).toBe(false);
  });

  it("states that a capture is not a measurement", () => {
    const attachment = visionCaptureToAttachment(capture, { providerKind: "openai-compatible" });
    expect(attachment.context).toMatch(/not a kernel measurement/);
    expect(attachment.context).toMatch(/confirmed with a kernel tool/);
  });

  it("labels section facts as kernel measurements beside the picture", () => {
    const attachment = visionCaptureToAttachment(
      { ...capture, kind: "section", label: "NACA 2412 section", facts: NACA_2412 },
      { providerKind: "openai-compatible" },
    );
    expect(attachment.context).toMatch(/kernel's own inspection/);
    expect(attachment.context).toMatch(/designation NACA 2412/);
    expect(attachment.context).toMatch(/max thickness 12\.00% at 30\.0% chord/);
    expect(attachment.context).toMatch(/max camber 2\.00% at 40\.0% chord/);
    expect(attachment.context).toMatch(/leading-edge radius 1\.58 mm/);
    expect(attachment.context).toMatch(/trailing-edge gap 0\.0001 mm/);
    expect(attachment.context).toMatch(/section area 824\.6 mm²/);
    expect(attachment.context).toMatch(/volume 494760\.2 mm³/);
    expect(attachment.context).toMatch(/points 201/);
    expect(attachment.context).toMatch(/do not read sizes off it/);
    expect(attachment.summary).toMatch(/kernel facts/);
  });

  it("formats facts as one labelled line per measurement", () => {
    const lines = describeSectionFacts(NACA_2412).split("\n");
    expect(lines).toHaveLength(9);
    expect(lines.every((line) => line.startsWith("  - "))).toBe(true);
    expect(lines[1]).toBe("  - chord 100.00 mm, span 600.00 mm");
  });
});

describe("surface registry", () => {
  it("publishes mounted surfaces and removes them on unregister", () => {
    const unregister = registerVisionSurface({
      id: "test:registry",
      kind: "viewport",
      label: "Registry viewport",
      capture: async () => {
        throw new Error("not used");
      },
    });
    expect(visionSurfacesSnapshot().map((surface) => surface.id)).toContain("test:registry");
    expect(listVisionSurfaces("viewport").map((surface) => surface.id)).toContain(
      "test:registry",
    );

    const listener = vi.fn();
    const unsubscribe = subscribeVisionSurfaces(listener);
    unregister();
    expect(listener).toHaveBeenCalled();
    expect(listVisionSurfaces("viewport").map((surface) => surface.id)).not.toContain(
      "test:registry",
    );
    unsubscribe();
  });
});

describe("published section — capturable from any screen", () => {
  function sectionSvg(): SVGSVGElement {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 340 150");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M0 0 L10 10 Z");
    svg.appendChild(path);
    return svg as SVGSVGElement;
  }

  afterEach(() => {
    publishSection(null);
  });

  it("keeps the outline capturable after the element that drew it is gone", async () => {
    const svg = sectionSvg();
    publishSection(
      serializeSection(svg, {
        designation: "NACA 2412",
        label: "NACA 2412 section",
        now: () => 0,
      }),
    );
    // The workbench unmounted: nothing is left in the DOM, only the markup.
    svg.remove();

    const rasterizeSvg = vi.fn(
      async (_markup: string, _width: number, _height: number, _scale: number) => ({
        dataUrl: PNG,
        width: 680,
        height: 300,
      }),
    );
    const capture = await captureSectionSnapshot(sectionSnapshot(), {
      deps: { rasterizeSvg, now: () => 0 },
    });

    expect(rasterizeSvg).toHaveBeenCalledTimes(1);
    const [markup, width, height, scale] = rasterizeSvg.mock.calls[0];
    expect({ width, height, scale }).toEqual({
      width: 340,
      height: 150,
      scale: SECTION_CAPTURE_SCALE,
    });
    expect(markup).toContain('viewBox="0 0 340 150"');
    expect(capture).toMatchObject({
      kind: "section",
      label: "NACA 2412 section",
      width: 680,
      height: 300,
    });
  });

  it("keeps the kernel facts with the published outline", async () => {
    const svg = sectionSvg();
    publishSection(
      serializeSection(svg, {
        designation: "NACA 2412",
        label: "NACA 2412 section",
        facts: NACA_2412,
        now: () => 0,
      }),
    );
    svg.remove();
    expect(sectionSnapshot()?.facts).toEqual(NACA_2412);

    const capture = await captureSectionSnapshot(sectionSnapshot(), {
      deps: {
        rasterizeSvg: async () => ({ dataUrl: PNG, width: 680, height: 300 }),
        now: () => 0,
      },
    });
    expect(capture.facts).toEqual(NACA_2412);
  });

  it("refuses a capture before any section has been previewed", async () => {
    await expect(captureSectionSnapshot(null)).rejects.toThrow(/VISION_NO_SECTION/);
  });

  it("offers the last previewed section to a composer on another screen", () => {
    const { result } = renderHook(() => useSectionSurface());
    expect(result.current).toBeNull();

    act(() => {
      publishSection(
        serializeSection(sectionSvg(), {
          designation: "NACA 0012",
          label: "NACA 0012 section",
        }),
      );
    });
    expect(result.current?.kind).toBe("section");
    expect(result.current?.label).toBe("NACA 0012 section");

    act(() => {
      publishSection(null);
    });
    expect(result.current).toBeNull();
  });
});
