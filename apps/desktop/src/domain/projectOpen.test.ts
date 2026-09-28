import { describe, expect, it } from "vitest";
import { parseProjectOpenResult, parseProjectOperationError, projectErrorMessage, projectSourceNeedsConfirmation } from "./projectOpen";

describe("ZylForge project open results", () => {
  it("accepts a verified source returned by the desktop boundary", () => {
    const result = parseProjectOpenResult(JSON.stringify({
      schema_version: 1,
      project_path: "C:/models/bracket.zylforge.json",
      source_path: "C:/models/bracket.step",
      source_file: "bracket.step",
      source_status: "verified",
      saved_fingerprint: "a".repeat(64),
      current_fingerprint: "a".repeat(64),
    }));

    expect(result.sourceStatus).toBe("verified");
    expect(result.sourcePath).toBe("C:/models/bracket.step");
  });

  it("preserves an explicit changed-source state for user confirmation", () => {
    const result = parseProjectOpenResult(JSON.stringify({
      schema_version: 1,
      project_path: "C:/models/bracket.zylforge.json",
      source_path: "C:/models/bracket.step",
      source_file: "bracket.step",
      source_status: "changed",
      saved_fingerprint: "a".repeat(64),
      current_fingerprint: "b".repeat(64),
    }));

    expect(result.sourceStatus).toBe("changed");
    expect(result.savedFingerprint).not.toBe(result.currentFingerprint);
  });

  it("rejects malformed or unsupported results", () => {
    expect(() => parseProjectOpenResult("not json")).toThrow("invalid project open response");
    expect(() => parseProjectOpenResult(JSON.stringify({ schema_version: 2 }))).toThrow("invalid project open response");
  });

  it("parses structured native project errors and maps them to actionable text", () => {
    const error = parseProjectOperationError(JSON.stringify({ code: "MODEL_NOT_FOUND", message: "source STEP file does not exist" }));
    expect(error.code).toBe("MODEL_NOT_FOUND");
    expect(projectErrorMessage(error)).toContain("missing STEP model");
  });

  it("does not trust unknown native error payloads", () => {
    expect(parseProjectOperationError(JSON.stringify({ code: "SUCCESS", message: "ok" })).code).toBe("PROJECT_OPERATION_FAILED");
  });

  it("accepts legacy schema-one projects as explicitly unverified", () => {
    const result = parseProjectOpenResult(JSON.stringify({
      schema_version: 1,
      project_path: "C:/models/legacy.zylforge.json",
      source_path: "C:/models/legacy.step",
      source_file: "legacy.step",
      source_status: "unverified",
      current_fingerprint: "b".repeat(64),
    }));

    expect(result.sourceStatus).toBe("unverified");
    expect(result.savedFingerprint).toBeUndefined();
    expect(projectSourceNeedsConfirmation(result)).toBe(true);
  });

  it("loads only fingerprint-verified sources without confirmation", () => {
    expect(projectSourceNeedsConfirmation({
      schemaVersion: 1,
      projectPath: "C:/models/bracket.zylforge.json",
      sourcePath: "C:/models/bracket.step",
      sourceStatus: "verified",
    })).toBe(false);
    expect(projectSourceNeedsConfirmation({
      schemaVersion: 1,
      projectPath: "C:/models/bracket.zylforge.json",
      sourcePath: "C:/models/bracket.step",
      sourceStatus: "changed",
    })).toBe(true);
  });

  it("surfaces a native model fingerprint mismatch instead of trusting stored copies", () => {
    const result = parseProjectOpenResult(JSON.stringify({
      schema_version: 2,
      project_path: "C:/models/tampered.zylforge.json",
      source_path: "",
      source_status: "mismatch",
      saved_fingerprint: "b".repeat(64),
      current_fingerprint: "c".repeat(64),
    }));

    expect(result.sourceStatus).toBe("mismatch");
    expect(result.savedFingerprint).not.toBe(result.currentFingerprint);
    expect(projectSourceNeedsConfirmation(result)).toBe(true);
  });

  it("parses a native open whose stored fingerprint is absent (legacy/unverified)", () => {
    const result = parseProjectOpenResult(JSON.stringify({
      schema_version: 2,
      project_path: "C:/models/legacy.zylforge.json",
      source_path: "",
      source_status: "unverified",
      saved_fingerprint: "a".repeat(64),
    }));

    expect(result.sourceStatus).toBe("unverified");
    expect(result.currentFingerprint).toBeUndefined();
  });
});
