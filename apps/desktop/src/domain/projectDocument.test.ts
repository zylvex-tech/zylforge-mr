import { describe, expect, it } from "vitest";
import { buildMeasurementRecords, buildNativeProjectDocument, buildProjectDocument, buildValidationRecords, defaultProjectPath, parsePersistedSketch, parsePersistedWorkbenchState, parseProjectViewportState, restoreMeasurement, restoreProjectRecords, restoreValidation } from "./projectDocument";
import type { SketchDocument } from "../components/engineering/SketchCanvas";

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

  it("builds real kernel-backed measurement + validation records for persistence", () => {
    const records = buildMeasurementRecords(
      {
        source_file: "bracket.step",
        volume_mm3: 6000,
        area_mm2: 2200,
        bounding_box_mm: [0, 0, 0, 10, 20, 30],
        face_count: 6,
        edge_count: 12,
        edges: [
          { id: 7, length_mm: 20 },
          { id: 8, length_mm: 30 },
        ],
      },
    );
    // Volume + area + 3 bounding dims + 2 per-edge lengths.
    expect(records).toHaveLength(7);
    expect(records[0]).toMatchObject({ type: "volume", value: 6000, unit: "mm3" });
    expect(records[1]).toMatchObject({ type: "surface_area", value: 2200, unit: "mm2" });
    expect(records.find((r) => r.type === "edge_length")?.references).toEqual(["7"]);
    // Fingerprint is left empty in the renderer — the native save layer stamps it.
    expect(records.every((r) => r.kernelEvidence.sourceFingerprint === "")).toBe(true);

    const validation = buildValidationRecords({ is_watertight: true, face_count: 6, edge_count: 12 });
    expect(validation).toHaveLength(1);
    expect(validation[0]).toMatchObject({ rule: "watertightness", result: "VALID", severity: "INFO" });
    const failed = buildValidationRecords({ is_watertight: false, face_count: 6, edge_count: 12 });
    expect(failed[0].result).toBe("FAILED");
    expect(failed[0].severity).toBe("ERROR");
  });

  it("restores persisted records with VALID/STALE/UNRESOLVED semantics and counts", () => {
    const measurement = { id: "m-1", type: "edge-length", references: ["7"], value: 30, unit: "mm", kernelEvidence: { sourceFingerprint: "fp-old", entityIds: ["7"] }, validity: "VALID" as const };
    const validation = { id: "v-1", rule: "watertightness", entityIds: [], result: "VALID" as const, severity: "INFO" as const, evidence: { closed_shell: true }, evaluatedAt: "2026-08-22T00:00:00.000Z", applicationVersion: "0.1.0", sourceFingerprint: "fp-old" };

    // Same fingerprint + entity present → VALID, zero stale/unresolved.
    const ok = restoreProjectRecords({ measurements: [measurement], validation: [validation] }, "fp-old", new Set(["7"]));
    expect(ok.measurements[0].validity).toBe("VALID");
    expect(ok.staleCount).toBe(0);
    expect(ok.unresolvedCount).toBe(0);

    // Changed fingerprint → STALE (counted), never VALID.
    const stale = restoreProjectRecords({ measurements: [measurement], validation: [validation] }, "fp-new", new Set(["7"]));
    expect(stale.measurements[0].validity).toBe("STALE");
    expect(stale.validation[0].result).toBe("STALE");
    expect(stale.staleCount).toBe(2);

    // Same fingerprint but entity gone → UNRESOLVED.
    const unresolved = restoreProjectRecords({ measurements: [measurement] }, "fp-old", new Set([]));
    expect(unresolved.measurements[0].validity).toBe("UNRESOLVED");
    expect(unresolved.unresolvedCount).toBe(1);

    // No persisted records → empty, zero counts.
    expect(restoreProjectRecords(undefined, "fp", new Set([])).measurements).toEqual([]);
  });

  it("round-trips authored constraint sets through the project document", () => {
    const constraintSets = [
      {
        id: "cs-1",
        name: "surface budget",
        material: "6061-t6",
        source_fingerprint: "fp-abc",
        created_at_unix_ms: 100,
        constraints: [
          {
            id: "typed-1",
            quantity: "surface_area",
            operator: "<=",
            value: "1000",
            unit: "mm2",
            constraint_type: "dimensional",
            expression: "surface_area <= 1000 mm2",
            validated: true,
          },
        ],
      },
    ];
    const doc = JSON.parse(
      buildProjectDocument({
        sourcePath: "C:/models/bracket.step",
        sourceFile: "bracket.step",
        savedAt: "2026-09-04T00:00:00.000Z",
        volumeMm3: 6000,
        areaMm2: 2200,
        faceCount: 6,
        edgeCount: 12,
        isWatertight: true,
        constraintSets: constraintSets as never,
      }),
    );
    expect(doc.constraint_sets).toEqual(constraintSets);
    // Defensive parse keeps a well-formed set and drops a malformed one.
    const parsed = parsePersistedWorkbenchState({
      constraintSets: [
        constraintSets[0],
        { id: "cs-bad" },
      ],
    });
    expect(parsed.constraintSets).toEqual(constraintSets);
  });
});

describe("sketch persistence (G1-05)", () => {
  const rectangleSketch: SketchDocument = {
    points: [
      { id: "r1", x: 10, y: 20, fixed: false },
      { id: "r2", x: 60, y: 20, fixed: false },
      { id: "r3", x: 60, y: 50, fixed: false },
      { id: "r4", x: 10, y: 50, fixed: false },
    ],
    segments: [
      { id: "rb", type: "line", p1: "r1", p2: "r2" },
      { id: "rr", type: "line", p1: "r2", p2: "r3" },
      { id: "rt", type: "line", p1: "r3", p2: "r4" },
      { id: "rl", type: "line", p1: "r4", p2: "r1" },
    ],
    constraints: [
      { type: "horizontal", segmentId: "rb" }, { type: "vertical", segmentId: "rr" },
      { type: "horizontal", segmentId: "rt" }, { type: "vertical", segmentId: "rl" },
      { type: "distance", p1: "r1", p2: "r2", distanceMm: 50 },
      { type: "distance", p1: "r2", p2: "r3", distanceMm: 30 },
    ],
    metadata: { created: "2026-09-26T00:00:00.000Z", modified: "2026-09-26T00:00:00.000Z", units: "mm", gridSize: 5 },
  };

  const fixtureSketch: SketchDocument = {
    points: [
      { id: "p1", x: 0, y: 0, fixed: true },
      { id: "p2", x: 50, y: 0, fixed: false },
      { id: "p3", x: 50, y: 30, fixed: false },
    ],
    segments: [
      { id: "s1", type: "line", p1: "p1", p2: "p2" },
      { id: "s2", type: "line", p1: "p2", p2: "p3" },
      { id: "s3", type: "line", p1: "p3", p2: "p1" },
    ],
    constraints: [
      { type: "horizontal", segmentId: "s1" },
      { type: "distance", p1: "p1", p2: "p2", distanceMm: 50 },
      { type: "fix_point", pointId: "p1", x: 0, y: 0 },
      { type: "angle", seg1: "s1", seg2: "s2", angleDeg: 90 },
    ],
    metadata: {
      created: "2026-09-23T10:00:00.000Z",
      modified: "2026-09-23T11:00:00.000Z",
      units: "mm",
      gridSize: 5,
    },
  };

  it("round-trips geometry and constraints through the native project document", () => {
    const document = buildNativeProjectDocument({
      nativeModelJson: JSON.stringify({ schema: 3, model_fingerprint: "f".repeat(64), features: [] }),
      projectName: "Sketch Round Trip",
      savedAt: "2026-09-24T00:00:00.000Z",
      volumeMm3: 100,
      areaMm2: 60,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
      sketch: fixtureSketch,
    });
    const parsed = JSON.parse(document) as Record<string, unknown>;
    expect(parsed.sketch).toEqual(fixtureSketch);
    expect(parsePersistedWorkbenchState(parsed).sketch).toEqual(fixtureSketch);
  });

  it("preserves a constrained corner rectangle through project serialization and defensive reopen parsing", () => {
    const document = buildProjectDocument({
      sourcePath: "C:/models/rectangle.step", sourceFile: "rectangle.step",
      savedAt: "2026-09-26T00:00:00.000Z", volumeMm3: 1, areaMm2: 6,
      faceCount: 6, edgeCount: 12, isWatertight: true, sketch: rectangleSketch,
    });
    const parsed = JSON.parse(document) as Record<string, unknown>;
    expect(parsePersistedSketch(parsed.sketch)).toEqual(rectangleSketch);
  });

  it("rejects incomplete rectangle line or constraint references on reopen", () => {
    const danglingLine = { ...rectangleSketch, segments: [
      ...rectangleSketch.segments.slice(0, 3),
      { id: "rl", type: "line", p1: "r4", p2: "missing" },
    ] };
    expect(parsePersistedSketch(danglingLine)).toBeUndefined();
    const danglingConstraint = { ...rectangleSketch, constraints: [
      ...rectangleSketch.constraints.slice(0, 5),
      { type: "distance", p1: "r2", p2: "missing", distanceMm: 30 },
    ] };
    expect(parsePersistedSketch(danglingConstraint)).toBeUndefined();
  });

  it("round-trips through the STEP project document too — the save path never drops the sketch", () => {
    const document = buildProjectDocument({
      sourcePath: "C:/models/bracket.step",
      sourceFile: "bracket.step",
      savedAt: "2026-09-24T00:00:00.000Z",
      volumeMm3: 1200,
      areaMm2: 800,
      faceCount: 6,
      edgeCount: 12,
      isWatertight: true,
      sketch: fixtureSketch,
    });
    const parsed = JSON.parse(document) as Record<string, unknown>;
    expect(parsed.sketch).toEqual(fixtureSketch);
    expect(parsePersistedWorkbenchState(parsed).sketch).toEqual(fixtureSketch);
  });

  it("reports no sketch when the project carries none or carries junk", () => {
    expect(parsePersistedWorkbenchState({ sketch: null }).sketch).toBeUndefined();
    expect(parsePersistedWorkbenchState({}).sketch).toBeUndefined();
    expect(parsePersistedSketch(undefined)).toBeUndefined();
    expect(parsePersistedSketch(null)).toBeUndefined();
    expect(parsePersistedSketch("sketch")).toBeUndefined();
    expect(parsePersistedSketch({})).toBeUndefined();
  });

  it("never throws on missing metadata — regression for the parse-time precedence crash", () => {
    const noMetadata = { ...fixtureSketch, metadata: undefined } as unknown;
    expect(() => parsePersistedWorkbenchState({ sketch: noMetadata })).not.toThrow();
    expect(parsePersistedWorkbenchState({ sketch: noMetadata }).sketch).toBeUndefined();
    const nullMetadata = { ...fixtureSketch, metadata: null } as unknown;
    expect(() => parsePersistedWorkbenchState({ sketch: nullMetadata })).not.toThrow();
    expect(parsePersistedSketch(nullMetadata)).toBeUndefined();
  });

  it("rejects incomplete metadata the old operator-precedence bug let through", () => {
    // units "mm" without gridSize, and units "inch" without the date stamps,
    // both used to slip past because && binds tighter than ||.
    const mmNoGrid = {
      ...fixtureSketch,
      metadata: { created: "x", modified: "y", units: "mm" },
    } as unknown;
    expect(parsePersistedSketch(mmNoGrid)).toBeUndefined();
    const inchNoDates = {
      ...fixtureSketch,
      metadata: { units: "inch", gridSize: 5 },
    } as unknown;
    expect(parsePersistedSketch(inchNoDates)).toBeUndefined();
    const wrongUnits = {
      ...fixtureSketch,
      metadata: { created: "x", modified: "y", units: "px", gridSize: 5 },
    } as unknown;
    expect(parsePersistedSketch(wrongUnits)).toBeUndefined();
  });

  it("rejects non-finite point coordinates that typeof-number checks accepted", () => {
    const broken = {
      ...fixtureSketch,
      points: [{ id: "p1", x: Number.NaN, y: 0, fixed: false }],
      segments: [],
      constraints: [],
    } as unknown;
    expect(parsePersistedSketch(broken)).toBeUndefined();
  });

  it("rejects a segment whose typed fields are missing", () => {
    const broken = { ...fixtureSketch, segments: [{ id: "s1", type: "line" }] } as unknown;
    expect(parsePersistedSketch(broken)).toBeUndefined();
  });

  it("rejects a segment referencing a point that is not in the sketch", () => {
    const broken = {
      ...fixtureSketch,
      segments: [{ id: "s1", type: "line", p1: "p1", p2: "ghost" }],
    } as unknown;
    expect(parsePersistedSketch(broken)).toBeUndefined();
  });

  it("rejects an unknown segment type instead of trusting the string", () => {
    const broken = {
      ...fixtureSketch,
      segments: [{ id: "s1", type: "ellipse", p1: "p1", p2: "p2" }],
    } as unknown;
    expect(parsePersistedSketch(broken)).toBeUndefined();
  });

  it("rejects constraints with missing typed fields or unknown types", () => {
    const missingDistance = {
      ...fixtureSketch,
      constraints: [{ type: "distance", p1: "p1", p2: "p2" }],
    } as unknown;
    expect(parsePersistedSketch(missingDistance)).toBeUndefined();
    const unknownType = { ...fixtureSketch, constraints: [{ type: "collinear" }] } as unknown;
    expect(parsePersistedSketch(unknownType)).toBeUndefined();
    const danglingSegment = {
      ...fixtureSketch,
      constraints: [{ type: "horizontal", segmentId: "ghost" }],
    } as unknown;
    expect(parsePersistedSketch(danglingSegment)).toBeUndefined();
  });

  it("accepts circle and spline segments whose references exist", () => {
    const doc = {
      points: [
        { id: "ctr", x: 5, y: 5, fixed: false },
        { id: "c1", x: 15, y: 5, fixed: false },
        { id: "c2", x: 5, y: 15, fixed: false },
      ],
      segments: [
        { id: "circ", type: "circle", center: "ctr", radius: 10 },
        { id: "spl", type: "spline", controlPoints: ["ctr", "c1", "c2"] },
      ],
      constraints: [{ type: "radius", segmentId: "circ", radiusMm: 10 }],
      metadata: {
        created: "2026-09-24T00:00:00.000Z",
        modified: "2026-09-24T00:00:00.000Z",
        units: "inch",
        gridSize: 2.5,
      },
    };
    expect(parsePersistedSketch(doc)).toEqual(doc);
  });
});
