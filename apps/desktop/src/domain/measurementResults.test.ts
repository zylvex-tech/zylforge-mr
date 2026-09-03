import { describe, expect, it } from "vitest";
import {
  formatMeasurementValue,
  measurementKindLabel,
  parseMeasurementResults,
} from "./measurementResults";

describe("measurementResults", () => {
  it("parses the real measure_loaded_solid JSON payload defensively", () => {
    const raw = JSON.stringify([
      {
        kind: "volume",
        entities: [{ entity: "solid" }],
        value: { shape: "scalar", value: 6000 },
        unit: "mm^3",
        tolerance: 0,
        method: "OCCT GProp volume of the solid",
        kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
        geometry_revision: null,
        validated: true,
        generated_at_unix_ms: 12345,
      },
      {
        kind: "bounding_dimensions",
        entities: [{ entity: "solid" }],
        value: { shape: "vector3", value: [10, 20, 30] },
        unit: "mm",
        tolerance: 0,
        method: "axis-aligned bounding box (max − min)",
        kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
        geometry_revision: null,
        validated: true,
        generated_at_unix_ms: 12345,
      },
      {
        kind: "face_boundary_edges",
        entities: [{ entity: "face", id: "3" }],
        value: { shape: "count", value: 4 },
        unit: "count",
        tolerance: 0,
        method: "count of boundary edges",
        kernel: "OCCT 8.0.0 (cadrum 0.8.16)",
        geometry_revision: null,
        validated: true,
        generated_at_unix_ms: 12345,
      },
    ]);
    const list = parseMeasurementResults(raw);
    expect(list).toHaveLength(3);
    expect(list[0].kind).toBe("volume");
    expect(list[0].validated).toBe(true);
    expect(list[1].kind).toBe("bounding_dimensions");
    expect(formatMeasurementValue(list[1].value)).toBe("10, 20, 30");
    expect(list[2].kind).toBe("face_boundary_edges");
    expect(formatMeasurementValue(list[2].value)).toBe("4");
    expect(measurementKindLabel(list[0].kind)).toBe("Volume");
  });

  it("drops malformed entries instead of crashing", () => {
    const list = parseMeasurementResults(
      JSON.stringify([
        { kind: "volume", value: { shape: "scalar", value: "not-a-number" } },
        { kind: "volume", entities: [], value: { shape: "scalar", value: 1 }, unit: "mm^3", method: "m", validated: true },
        42,
        null,
      ]),
    );
    expect(list).toHaveLength(1);
    expect(list[0].value).toEqual({ shape: "scalar", value: 1 });
  });

  it("returns [] for unparseable payloads", () => {
    expect(parseMeasurementResults("not json")).toEqual([]);
    expect(parseMeasurementResults('{"kind":"volume"}')).toEqual([]);
    expect(parseMeasurementResults([])).toEqual([]);
  });
});
