import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, hasStepExtension, validateStepUpload } from "./uploadValidation";

describe("ZylForge STEP upload validation", () => {
  it("recognizes .step and .stp regardless of case", () => {
    expect(hasStepExtension("part.step")).toBe(true);
    expect(hasStepExtension("PART.STP")).toBe(true);
    expect(hasStepExtension("assembly.STEP")).toBe(true);
    expect(hasStepExtension("notes.txt")).toBe(false);
    expect(hasStepExtension("stepchild.pdf")).toBe(false);
  });

  it("accepts a well-formed STEP upload", () => {
    expect(validateStepUpload({ name: "bracket.step", size: 4096 })).toEqual({ ok: true });
  });

  it("rejects a non-STEP extension with an honest reason", () => {
    const result = validateStepUpload({ name: "bracket.txt", size: 4096 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/\.step or \.stp/);
  });

  it("rejects an empty file", () => {
    const result = validateStepUpload({ name: "bracket.step", size: 0 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/empty/i);
  });

  it("rejects a file over the in-app size cap and points to drag-and-drop", () => {
    const result = validateStepUpload({ name: "huge.step", size: MAX_UPLOAD_BYTES + 1 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/in-app limit/);
      expect(result.reason).toMatch(/drag-and-drop/);
    }
  });

  it("accepts a file exactly at the cap", () => {
    expect(validateStepUpload({ name: "edge.step", size: MAX_UPLOAD_BYTES })).toEqual({ ok: true });
  });
});
