import { describe, expect, it, vi } from "vitest";
import {
  asMeasurementResult,
  entityLabel,
  fetchSolidMeasurements,
  formatMeasurementValue,
  measureEdgeAngle,
  measurementKindLabel,
  measurePointDistance,
  parseMeasurementError,
  parseMeasurementResults,
  prettyUnit,
  type MeasurementResult,
} from "./measurement";

function scalar(kind: MeasurementResult["kind"], value: number, unit: string): MeasurementResult {
  return {
    kind,
    entities: [{ entity: "solid" }],
    value: { shape: "scalar", value },
    unit,
    tolerance: 0,
    method: "test",
    kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
    geometry_revision: null,
    validated: true,
    generated_at_unix_ms: 1,
  };
}

describe("measurement contract — parse + display", () => {
  it("validates a well-formed measurement and rejects malformed ones", () => {
    const volume = {
      kind: "volume",
      entities: [{ entity: "solid" }],
      value: { shape: "scalar", value: 6000 },
      unit: "mm^3",
      tolerance: 0,
      method: "OCCT GProp volume of the solid",
      kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
      geometry_revision: "abc",
      validated: true,
      generated_at_unix_ms: 1730000000000,
    };
    const parsed = asMeasurementResult(volume);
    expect(parsed?.kind).toBe("volume");
    expect(parsed?.geometry_revision).toBe("abc");

    expect(asMeasurementResult({ ...volume, kind: "not_a_kind" })).toBeNull();
    expect(asMeasurementResult({ ...volume, value: { shape: "scalar", value: "x" } })).toBeNull();
    expect(asMeasurementResult({ ...volume, entities: [{ entity: "mystery" }] })).toBeNull();
    expect(asMeasurementResult("nonsense")).toBeNull();
  });

  it("parses a list and drops malformed entries", () => {
    const json = JSON.stringify([
      scalar("volume", 6000, "mm^3"),
      { kind: "broken" },
      scalar("surface_area", 2200, "mm^2"),
    ]);
    const list = parseMeasurementResults(json);
    expect(list).toHaveLength(2);
    expect(list.map((m) => m.kind)).toEqual(["volume", "surface_area"]);
  });

  it("formats scalar, vector, count, and angle values with pretty units", () => {
    expect(formatMeasurementValue(scalar("volume", 6000, "mm^3"))).toBe("6000 mm³");
    expect(formatMeasurementValue(scalar("edge_angle", 90, "deg"))).toBe("90°");
    expect(
      formatMeasurementValue({
        ...scalar("bounding_dimensions", 0, "mm"),
        value: { shape: "vector3", value: [10, 20, 30] },
      }),
    ).toBe("10 × 20 × 30 mm");
    expect(
      formatMeasurementValue({
        ...scalar("face_boundary_edges", 0, "count"),
        value: { shape: "count", value: 4 },
      }),
    ).toBe("4");
  });

  it("labels kinds and entities and prettifies units", () => {
    expect(measurementKindLabel("point_to_point_distance")).toBe("Distance");
    expect(measurementKindLabel("edge_angle")).toBe("Angle");
    expect(prettyUnit("mm^2")).toBe("mm²");
    expect(entityLabel({ entity: "edge", id: "42" })).toBe("Edge #42");
    expect(entityLabel({ entity: "point", mm: [1, 2, 3] })).toBe("Point (1, 2, 3)");
  });

  it("parses a measurement error payload", () => {
    expect(parseMeasurementError('{"code":"NON_LINEAR_EDGE","message":"x"}')).toEqual({
      code: "NON_LINEAR_EDGE",
      message: "x",
    });
    expect(parseMeasurementError("not json")).toBeNull();
  });
});

describe("measurement IPC client", () => {
  it("fetchSolidMeasurements invokes the solid command and parses the list", async () => {
    const invokeFn = vi.fn().mockResolvedValue(JSON.stringify([scalar("volume", 6000, "mm^3")]));
    const result = await fetchSolidMeasurements(invokeFn);
    expect(invokeFn).toHaveBeenCalledWith("measure_loaded_solid");
    expect(result[0].kind).toBe("volume");
  });

  it("measurePointDistance forwards {a,b} and parses the result", async () => {
    const invokeFn = vi
      .fn()
      .mockResolvedValue(
        JSON.stringify({
          ...scalar("point_to_point_distance", 5, "mm"),
          entities: [
            { entity: "point", mm: [0, 0, 0] },
            { entity: "point", mm: [3, 4, 0] },
          ],
        }),
      );
    const result = await measurePointDistance([0, 0, 0], [3, 4, 0], invokeFn);
    expect(invokeFn).toHaveBeenCalledWith("measure_point_distance", { a: [0, 0, 0], b: [3, 4, 0] });
    expect(result.value).toEqual({ shape: "scalar", value: 5 });
  });

  it("measureEdgeAngle forwards {edgeA,edgeB}", async () => {
    const invokeFn = vi.fn().mockResolvedValue(
      JSON.stringify({
        ...scalar("edge_angle", 90, "deg"),
        entities: [
          { entity: "edge", id: "1" },
          { entity: "edge", id: "2" },
        ],
      }),
    );
    await measureEdgeAngle("1", "2", invokeFn);
    expect(invokeFn).toHaveBeenCalledWith("measure_edge_angle", { edgeA: "1", edgeB: "2" });
  });
});
