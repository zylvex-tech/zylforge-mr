import { describe, expect, it, vi } from "vitest";
import {
  STEP_FILE_CAP_BYTES,
  TEXT_FILE_CAP_BYTES,
  attachmentKindForName,
  fileExtension,
  formatMeasuredSummary,
  loadStepAttachment,
  parseMeasuredShape,
  processAttachment,
  readTextAttachment,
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
