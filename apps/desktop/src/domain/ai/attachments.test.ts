import { describe, expect, it, vi } from "vitest";
import {
  IMAGE_FILE_CAP_BYTES,
  MAX_IMAGE_ATTACHMENTS,
  STEP_FILE_CAP_BYTES,
  TEXT_FILE_CAP_BYTES,
  attachmentKindFor,
  attachmentKindForName,
  bytesToBase64,
  fileExtension,
  formatMeasuredSummary,
  imageSendVerdict,
  loadStepAttachment,
  parseMeasuredShape,
  processAttachment,
  processImageAttachment,
  readTextAttachment,
  resolveImageMime,
  validateAttachment,
  type FileLike,
  type MeasuredShape,
} from "./attachments";

const SHAPE: MeasuredShape = {
  source_file: "bracket.step",
  volume_mm3: 12000,
  area_mm2: 6400,
  center_mm: [10, 5, 2.5],
  bounding_box_mm: [0, 0, 0, 20, 10, 5],
  is_valid: true,
  is_watertight: true,
  face_count: 12,
  edge_count: 24,
};

const SHAPE_JSON = JSON.stringify(SHAPE);

function textFile(name: string, text: string): File {
  return new File([text], name, { type: "text/plain" });
}

function stubFile(name: string, bytes: Uint8Array): FileLike {
  return {
    name,
    size: bytes.byteLength,
    text: async () => new TextDecoder().decode(bytes),
    arrayBuffer: async () => bytes.buffer as ArrayBuffer,
  };
}

describe("attachments name and extension validation", () => {
  it("fileExtension lower-cases and strips the dot", () => {
    expect(fileExtension("part.STEP")).toBe("step");
    expect(fileExtension("notes.Md")).toBe("md");
    expect(fileExtension("noext")).toBe("");
    expect(fileExtension("dir/file.txt")).toBe("txt");
  });

  it("attachmentKindForName maps supported extensions only", () => {
    expect(attachmentKindForName("a.txt")).toBe("text");
    expect(attachmentKindForName("b.csv")).toBe("text");
    expect(attachmentKindForName("c.json")).toBe("text");
    expect(attachmentKindForName("d.md")).toBe("text");
    expect(attachmentKindForName("e.step")).toBe("step");
    expect(attachmentKindForName("f.stp")).toBe("step");
    expect(attachmentKindForName("g.exe")).toBeNull();
    expect(attachmentKindForName("noext")).toBeNull();
  });

  it("validateAttachment applies per-kind caps", () => {
    expect(validateAttachment("a.txt", 1024)).toEqual({ ok: true });
    expect(validateAttachment("a.txt", TEXT_FILE_CAP_BYTES + 1).ok).toBe(false);
    expect(validateAttachment("a.step", 1024)).toEqual({ ok: true });
    expect(validateAttachment("a.step", STEP_FILE_CAP_BYTES + 1).ok).toBe(false);
    expect(validateAttachment("a.step", TEXT_FILE_CAP_BYTES + 1).ok).toBe(true); // step cap is bigger
    const unsupported = validateAttachment("a.exe", 10);
    expect(unsupported.ok).toBe(false);
    if (!unsupported.ok) expect(unsupported.error).toMatch(/unsupported/i);
    const oversized = validateAttachment("a.txt", TEXT_FILE_CAP_BYTES + 1);
    if (!oversized.ok) expect(oversized.error).toMatch(/limit/i);
  });
});

describe("attachments measured-shape parsing and summary", () => {
  it("parseMeasuredShape accepts objects and JSON strings", () => {
    expect(parseMeasuredShape(SHAPE).volume_mm3).toBe(12000);
    expect(parseMeasuredShape(SHAPE_JSON).is_watertight).toBe(true);
  });

  it("parseMeasuredShape rejects malformed payloads", () => {
    expect(() => parseMeasuredShape({ volume_mm3: "big" })).toThrow(/invalid measured geometry response/);
    expect(() => parseMeasuredShape("not json")).toThrow(/invalid measured geometry response/);
    expect(() => parseMeasuredShape(null)).toThrow(/invalid measured geometry response/);
    expect(() => parseMeasuredShape({ ...SHAPE, face_count: -1 })).toThrow(
      /invalid measured geometry response/,
    );
  });

  it("formatMeasuredSummary is compact and carries every measured fact", () => {
    const summary = formatMeasuredSummary(SHAPE);
    expect(summary).toContain("source: bracket.step");
    expect(summary).toContain("volume: 12000 mm³");
    expect(summary).toContain("surface area: 6400 mm²");
    expect(summary).toContain("bounds: [0, 0, 0] → [20, 10, 5] mm");
    expect(summary).toContain("center: (10, 5, 2.5) mm");
    expect(summary).toContain("faces: 12, edges: 24");
    expect(summary).toContain("valid: yes, watertight: yes");
  });
});

describe("attachments reading", () => {
  it("readTextAttachment returns full text within the cap", async () => {
    const { text, truncated } = await readTextAttachment(textFile("notes.txt", "hello world"));
    expect(text).toBe("hello world");
    expect(truncated).toBe(false);
  });

  it("readTextAttachment truncates oversized text to the cap", async () => {
    const big = "a".repeat(TEXT_FILE_CAP_BYTES + 50_000);
    const { text, truncated } = await readTextAttachment(textFile("big.txt", big));
    expect(truncated).toBe(true);
    expect(new TextEncoder().encode(text).length).toBeLessThanOrEqual(TEXT_FILE_CAP_BYTES);
  });
});

describe("attachments load_step_bytes", () => {
  it("sends bytes as a number array and parses the measured shape", async () => {
    const invokeFn = vi.fn().mockResolvedValueOnce(SHAPE_JSON);
    const file = stubFile("part.step", new TextEncoder().encode("step-bytes"));
    const shape = await loadStepAttachment(file, { invokeFn: invokeFn as never });
    expect(invokeFn).toHaveBeenCalledTimes(1);
    const [cmd, args] = invokeFn.mock.calls[0] as [string, { fileName: string; contents: number[] }];
    expect(cmd).toBe("load_step_bytes");
    expect(args.fileName).toBe("part.step");
    expect(Array.isArray(args.contents)).toBe(true);
    expect(args.contents.every((n) => typeof n === "number")).toBe(true);
    expect(shape.volume_mm3).toBe(12000);
  });

  it("surfaces the kernel error when the command fails", async () => {
    const invokeFn = vi.fn().mockRejectedValueOnce(new Error("load_step_bytes not found"));
    const file = stubFile("part.step", new Uint8Array([1, 2, 3]));
    await expect(loadStepAttachment(file, { invokeFn: invokeFn as never })).rejects.toThrow(
      "load_step_bytes not found",
    );
  });
});

describe("attachments processAttachment", () => {
  it("produces a text descriptor with inlined context", async () => {
    const descriptor = await processAttachment(textFile("spec.json", '{"ok":true}'));
    expect(descriptor.kind).toBe("text");
    expect(descriptor.name).toBe("spec.json");
    expect(descriptor.summary).toContain("text");
    expect(descriptor.context).toContain('{"ok":true}');
  });

  it("produces a step descriptor with the measured summary in context", async () => {
    const invokeFn = vi.fn().mockResolvedValueOnce(SHAPE_JSON);
    const file = stubFile("bracket.step", new Uint8Array([1, 2, 3]));
    const descriptor = await processAttachment(file, { invokeFn: invokeFn as never });
    expect(descriptor.kind).toBe("step");
    expect(descriptor.summary).toContain("measured");
    expect(descriptor.context).toContain("Measured geometry");
    expect(descriptor.context).toContain("volume: 12000 mm³");
  });

  it("throws for unsupported files", async () => {
    await expect(processAttachment(textFile("virus.exe", "x"))).rejects.toThrow(/unsupported/i);
  });

  it("throws when the kernel measurement fails (honest error, no fake summary)", async () => {
    const invokeFn = vi.fn().mockRejectedValueOnce(new Error("kernel offline"));
    const file = stubFile("bracket.step", new Uint8Array([1]));
    await expect(processAttachment(file, { invokeFn: invokeFn as never })).rejects.toThrow(
      "kernel offline",
    );
  });
});

// ---------------------------------------------------------------------------
// Image attachments (Phase 2): kind resolution, structural send verdicts,
// base64 encoding, and the descriptor pipeline. Dimensions come from a real
// decode probe (injected here), never from invented numbers.
// ---------------------------------------------------------------------------

function imageFile(name: string, bytes: Uint8Array, type?: string): FileLike {
  return {
    name,
    type,
    size: bytes.byteLength,
    text: async () => "",
    arrayBuffer: async () => bytes.buffer.slice(0) as ArrayBuffer,
  };
}

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("image kind and MIME resolution", () => {
  it("attachmentKindForName recognises supported image extensions", () => {
    expect(attachmentKindForName("shot.png")).toBe("image");
    expect(attachmentKindForName("shot.jpg")).toBe("image");
    expect(attachmentKindForName("shot.jpeg")).toBe("image");
    expect(attachmentKindForName("shot.webp")).toBe("image");
    expect(attachmentKindForName("shot.gif")).toBe("image");
    expect(attachmentKindForName("shot.tiff")).toBeNull();
  });

  it("attachmentKindFor resolves images from extension OR declared type", () => {
    expect(attachmentKindFor("shot.png")).toBe("image");
    expect(attachmentKindFor("shot", "image/png")).toBe("image"); // clipboard file, no extension
    expect(attachmentKindFor("doc.txt", "image/png")).toBe("text"); // text/step extensions win
    expect(attachmentKindFor("part.step")).toBe("step");
    // A declared image MIME wins over an exotic extension: the decode probe
    // is the real gate (an actual .exe fails to decode and is rejected).
    expect(attachmentKindFor("shell.exe", "image/png")).toBe("image");
    expect(attachmentKindFor("shot.tiff", "image/tiff")).toBeNull(); // unsupported format
  });

  it("resolveImageMime maps extensions, declared types, and the image/jpg alias", () => {
    expect(resolveImageMime("a.PNG")).toBe("image/png");
    expect(resolveImageMime("a.jpeg")).toBe("image/jpeg");
    expect(resolveImageMime("", "image/webp")).toBe("image/webp");
    expect(resolveImageMime("", "image/jpg")).toBe("image/jpeg"); // common non-standard alias
    expect(resolveImageMime("a.png", "image/jpeg")).toBe("image/jpeg"); // declared type wins
    expect(resolveImageMime("a.bmp", "image/bmp")).toBeNull();
    expect(resolveImageMime("a.png", "application/pdf")).toBe("image/png"); // fall back to extension
  });

  it("validateAttachment applies the image cap, rejects empty images, and lists image formats", () => {
    expect(validateAttachment("a.png", 1024)).toEqual({ ok: true });
    const oversized = validateAttachment("a.png", IMAGE_FILE_CAP_BYTES + 1);
    expect(oversized.ok).toBe(false);
    if (!oversized.ok) expect(oversized.error).toMatch(/limit/i);
    const empty = validateAttachment("a.png", 0);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error).toMatch(/empty/i);
    expect(validateAttachment("clipboard-name", 100, "image/png")).toEqual({ ok: true });
    const unsupported = validateAttachment("a.exe", 10);
    expect(unsupported.ok).toBe(false);
    if (!unsupported.ok) expect(unsupported.error).toMatch(/png/);
  });
});

describe("imageSendVerdict - structural wire-format statements only", () => {
  it("accepts supported images for provider families with an image wire format", () => {
    expect(imageSendVerdict("image/png", "openai-compatible")).toEqual({ send: true });
    expect(imageSendVerdict("image/jpeg", "anthropic")).toEqual({ send: true });
    expect(imageSendVerdict("image/webp", "local-ollama")).toEqual({ send: true });
    expect(imageSendVerdict("image/gif", "openai-compatible")).toEqual({ send: true });
  });

  it("holds images back for the offline template provider", () => {
    const verdict = imageSendVerdict("image/png", "template-offline");
    expect(verdict.send).toBe(false);
    if (!verdict.send) expect(verdict.reason).toMatch(/no image input path/);
  });

  it("holds images back when no provider is selected yet", () => {
    const nullVerdict = imageSendVerdict("image/png", null);
    expect(nullVerdict.send).toBe(false);
    if (!nullVerdict.send) expect(nullVerdict.reason).toMatch(/no provider/i);
    const undefinedVerdict = imageSendVerdict("image/png", undefined);
    expect(undefinedVerdict.send).toBe(false);
  });

  it("rejects formats outside the supported four", () => {
    const bmp = imageSendVerdict("image/bmp", "openai-compatible");
    expect(bmp.send).toBe(false);
    if (!bmp.send) expect(bmp.reason).toMatch(/unsupported image format/i);
    const none = imageSendVerdict(undefined, "openai-compatible");
    expect(none.send).toBe(false);
  });
});

describe("bytesToBase64", () => {
  it("matches the standard base64 vector", () => {
    expect(bytesToBase64(new TextEncoder().encode("Hello world!"))).toBe("SGVsbG8gd29ybGQh");
    expect(bytesToBase64(new TextEncoder().encode("Hi"))).toBe("SGk=");
    expect(bytesToBase64(new Uint8Array(0))).toBe("");
  });

  it("handles payloads larger than the chunk boundary (32 KiB slices)", () => {
    const bytes = new Uint8Array(0x8000 + 4).fill(0x41); // 'A', 32772 bytes
    const b64 = bytesToBase64(bytes);
    expect(b64.length).toBe(Math.ceil(bytes.length / 3) * 4);
    expect(b64.startsWith("QUFB")).toBe(true); // 'AAA' group
    expect(b64.endsWith("=")).toBe(false); // 32772 % 3 === 0 -> no padding
  });
});

describe("processImageAttachment", () => {
  const probe = vi.fn(async (_dataUrl: string) => ({ width: 1600, height: 900 }));

  it("produces a factual descriptor (MIME, dimensions, source, base64)", async () => {
    probe.mockClear();
    const file = imageFile("screenshot.png", PNG_BYTES, "image/png");
    const descriptor = await processImageAttachment(file, {
      source: "clipboard",
      providerKind: "openai-compatible",
      probe,
    });
    expect(descriptor.kind).toBe("image");
    expect(descriptor.mimeType).toBe("image/png");
    expect(descriptor.width).toBe(1600);
    expect(descriptor.height).toBe(900);
    expect(descriptor.byteSize).toBe(PNG_BYTES.byteLength);
    expect(descriptor.source).toBe("clipboard");
    expect(descriptor.visionEligible).toBe(true);
    expect(descriptor.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(descriptor.dataBase64).toBe(bytesToBase64(PNG_BYTES));
    expect(descriptor.context).toContain("1600×900");
    expect(descriptor.summary).toContain("image");
    // Dimensions came from the injected probe, exactly once.
    expect(probe).toHaveBeenCalledTimes(1);
    expect(probe.mock.calls[0][0]).toBe(`data:image/png;base64,${descriptor.dataBase64}`);
  });

  it("records structural ineligibility when the provider has no image path", async () => {
    const descriptor = await processImageAttachment(imageFile("a.png", PNG_BYTES, "image/png"), {
      providerKind: "template-offline",
      probe,
    });
    expect(descriptor.visionEligible).toBe(false);
  });

  it("rejects images over the 4 MiB cap and empty images with clear errors", async () => {
    const big = imageFile("big.png", new Uint8Array(IMAGE_FILE_CAP_BYTES + 1), "image/png");
    await expect(processImageAttachment(big, { probe })).rejects.toThrow(/limit/i);
    const empty = imageFile("a.png", new Uint8Array(0), "image/png");
    await expect(processImageAttachment(empty, { probe })).rejects.toThrow(/empty/i);
  });

  it("surfaces an honest error when the payload will not decode", async () => {
    const failing = vi.fn(async () => {
      throw new Error("the data did not decode as an image");
    });
    await expect(
      processImageAttachment(imageFile("a.png", PNG_BYTES, "image/png"), { probe: failing }),
    ).rejects.toThrow(/Could not attach "a.png"/);
  });

  it("refuses a non-image payload routed to the image path", async () => {
    await expect(
      processImageAttachment(imageFile("notes.txt", new Uint8Array([65]), "text/plain"), {
        probe,
      }),
    ).rejects.toThrow(/Unsupported image file/i);
  });
});

describe("processAttachment dispatches images to the image path", () => {
  it("builds an image descriptor without touching the kernel", async () => {
    const invokeFn = vi.fn();
    const probe = vi.fn(async (_dataUrl: string) => ({ width: 64, height: 64 }));
    const file = imageFile("icon.png", PNG_BYTES, "image/png");
    const descriptor = await processAttachment(file, {
      invokeFn: invokeFn as never,
      source: "drop",
      providerKind: "anthropic",
      probe,
    });
    expect(descriptor.kind).toBe("image");
    expect(descriptor.source).toBe("drop");
    expect(invokeFn).not.toHaveBeenCalled();
  });

  it("still routes text files to the text path when a MIME type is declared", async () => {
    const descriptor = await processAttachment(textFile("notes.txt", "hello"));
    expect(descriptor.kind).toBe("text");
  });

  it("exposes MAX_IMAGE_ATTACHMENTS as the composer cap", () => {
    expect(MAX_IMAGE_ATTACHMENTS).toBeGreaterThanOrEqual(1);
    expect(MAX_IMAGE_ATTACHMENTS).toBeLessThanOrEqual(8);
  });
});

