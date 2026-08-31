import { describe, expect, it } from "vitest";
import { buildProjectDocument, defaultProjectPath, parsePersistedWorkbenchState, parseProjectViewportState, restoreMeasurement, restoreValidation } from "./projectDocument";

describe("ZylForge project documents", () => {
  it("derives a dedicated project path beside the source model", () => {
    expect(defaultProjectPath("C:/models/bracket.step")).toBe("C:/models/bracket.zylforge.json");
    expect(defaultProjectPath("C:\\models\\frame.stp")).toBe("C:\\models\\frame.zylforge.json");
  });

  it("serializes a versioned kernel summary without embedding mesh data", () => {
    const parsed = JSON.parse(buildProjectDocument({
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-08-19T12:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
    }));

    expect(parsed.schema_version).toBe(2);
    expect(parsed.project_id).toEqual(expect.any(String));
    expect(parsed.project_name).toBe("bracket");
    expect(parsed.source_path).toBe("C:/models/bracket.step");
    expect(parsed.geometry_summary.face_count).toBe(6);
    expect(parsed.mesh).toBeUndefined();
    expect(parsed.viewport.camera).toBe("isometric");
    expect(parsed.selection).toBeNull();
    expect(parsed.history).toHaveLength(1);
  });

  it("preserves a saved schema-2 identity and creation timestamp on a later save", () => {
    const parsed = JSON.parse(buildProjectDocument({
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-08-21T13:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
      projectId: "project-123",
      projectName: "Bracket Study",
      createdAt: "2026-08-21T12:00:00.000Z",
    }));

    expect(parsed.project_id).toBe("project-123");
    expect(parsed.project_name).toBe("Bracket Study");
    expect(parsed.created_at).toBe("2026-08-21T12:00:00.000Z");
    expect(parsed.modified_at).toBe("2026-08-21T13:00:00.000Z");
  });

  it("persists the engineering camera and authoritative topology selection", () => {
    const parsed = JSON.parse(buildProjectDocument({
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-08-21T13:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
      viewportState: {
        camera: { yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
        selection: { kind: "edge", id: "17" },
      },
    }));

    expect(parsed.viewport).toEqual({ yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] });
    expect(parsed.selection).toEqual({ kind: "edge", id: "17" });
  });

  it("parses a persisted camera and topology selection for restoration", () => {
    expect(parseProjectViewportState({
      viewport: { yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
      selection: { kind: "face", id: "42" },
    })).toEqual({
      camera: { yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
      selection: { kind: "face", id: "42" },
    });
  });

  it("treats malformed or legacy viewport data as unavailable", () => {
    expect(parseProjectViewportState({
      viewport: { yaw: Number.NaN, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
      selection: { kind: "edge", id: "17" },
    })).toBeUndefined();
    expect(parseProjectViewportState({
      viewport: { camera: "isometric", zoom: 1 },
      selection: null,
    })).toBeUndefined();
  });

  it("drops malformed selection without discarding a valid camera", () => {
    expect(parseProjectViewportState({
      viewport: { yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
      selection: { kind: "vertex", id: "42" },
    })).toEqual({
      camera: { yaw: 1.2, pitch: 0.4, distance: 4.5, target: [0.1, -0.2, 0.3] },
      selection: null,
    });
  });

  it("preserves structured engineering evidence without inventing values", () => {
    const measurement = {
      id: "m-1", type: "edge-length", references: ["7"], value: 30, unit: "mm",
      kernelEvidence: { sourceFingerprint: "a", entityIds: ["7"] }, validity: "VALID" as const,
    };
    const validation = {
      id: "v-1", rule: "closed-shell", entityIds: [], result: "VALID" as const, severity: "INFO" as const,
      evidence: { closed_shell: true }, evaluatedAt: "2026-08-22T00:00:00.000Z", applicationVersion: "0.1.0", sourceFingerprint: "a",
    };
    const parsed = JSON.parse(buildProjectDocument({
      sourcePath: "C:/models/bracket.step", sourceFile: "bracket.step", savedAt: "2026-08-22T00:00:00.000Z",
      volumeMm3: 1200, areaMm2: 800, faceCount: 6, edgeCount: 12, isWatertight: true,
      measurements: [measurement], validation: [validation], approvedOperations: [],
    }));
    expect(parsed.measurements).toEqual([measurement]);
    expect(parsed.validation).toEqual([validation]);
    expect(parsed.history[0].operation).toBe("model-imported");
  });

  it("marks evidence stale or unresolved without substituting entities", () => {
    const measurement = { id: "m-1", type: "edge-length", references: ["7"], value: 30, unit: "mm", kernelEvidence: { sourceFingerprint: "old", entityIds: ["7"] }, validity: "VALID" as const };
    expect(restoreMeasurement(measurement, "new", new Set(["7"])).validity).toBe("STALE");
    expect(restoreMeasurement(measurement, "old", new Set(["8"])).validity).toBe("UNRESOLVED");
    const validation = { id: "v-1", rule: "closed-shell", entityIds: ["7"], result: "VALID" as const, severity: "INFO" as const, evidence: {}, evaluatedAt: "2026-08-22T00:00:00.000Z", applicationVersion: "0.1.0", sourceFingerprint: "old" };
    expect(restoreValidation(validation, "new", new Set(["7"])).result).toBe("STALE");
    expect(restoreValidation(validation, "old", new Set(["8"])).result).toBe("UNRESOLVED");
  });

  it("rejects malformed evidence records instead of treating them as authoritative", () => {
    const parsed = parsePersistedWorkbenchState({ measurements: [{ id: "m-1", value: 100 }], validation: [{ result: "VALID" }], history: [{ operation: "load" }] });
    expect(parsed.measurements).toEqual([]);
    expect(parsed.validation).toEqual([]);
    expect(parsed.history).toEqual([]);
  });
});
