// measurementResults.ts — typed mirror of the kernel's provenance-bound
// `measurement::MeasurementResult` (crates/kernel/src/measurement/mod.rs) as
// returned by the `measure_loaded_solid` Tauri command.
//
// The renderer never computes a measurement: it parses the kernel's real
// result and displays value + unit + method + validated flag. The parse is
// defensive (a malformed payload must not crash the readout).

/** Mirrors `measurement::MeasurementKind` (snake_case). */
export type MeasurementKind =
  | "volume"
  | "surface_area"
  | "bounding_dimensions"
  | "edge_length"
  | "face_boundary_edges"
  | "point_to_point_distance"
  | "edge_angle";

export type MeasurementValue =
  | { shape: "scalar"; value: number }
  | { shape: "vector3"; value: [number, number, number] }
  | { shape: "count"; value: number };

/** Mirrors `measurement::EntityRef` (tagged). */
export type MeasurementEntity =
  | { entity: "solid" }
  | { entity: "face"; id: string }
  | { entity: "edge"; id: string }
  | { entity: "point"; mm: [number, number, number] };

/** Mirrors `measurement::MeasurementResult`. */
export type MeasurementResult = {
  kind: MeasurementKind;
  entities: MeasurementEntity[];
  value: MeasurementValue;
  unit: string;
  tolerance: number;
  method: string;
  kernel: string;
  geometry_revision: string | null;
  validated: boolean;
  generated_at_unix_ms: number;
};

function isFiniteNumber(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x);
}

function parseMeasurementValue(raw: unknown): MeasurementValue | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (o.shape === "scalar" && isFiniteNumber(o.value)) return { shape: "scalar", value: o.value };
  if (o.shape === "count" && isFiniteNumber(o.value))
    return { shape: "count", value: Math.trunc(o.value) };
  if (o.shape === "vector3" && Array.isArray(o.value) && o.value.length === 3) {
    const [a, b, c] = o.value as unknown[];
    if (isFiniteNumber(a) && isFiniteNumber(b) && isFiniteNumber(c)) {
      return { shape: "vector3", value: [a, b, c] };
    }
  }
  return null;
}

/** Defensive parse of the `measure_loaded_solid` response (JSON string or array). */
export function parseMeasurementResults(raw: string | MeasurementResult[]): MeasurementResult[] {
  let list: unknown[];
  try {
    list = typeof raw === "string" ? (JSON.parse(raw) as unknown[]) : raw;
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const out: MeasurementResult[] = [];
  for (const item of list) {
    if (typeof item !== "object" || item === null) continue;
    const o = item as Record<string, unknown>;
    const kind = typeof o.kind === "string" ? (o.kind as MeasurementKind) : undefined;
    const unit = typeof o.unit === "string" ? o.unit : "";
    const method = typeof o.method === "string" ? o.method : "";
    const value = parseMeasurementValue(o.value);
    if (!kind || !value) continue;
    out.push({
      kind,
      entities: Array.isArray(o.entities)
        ? (o.entities as MeasurementEntity[]).filter((e) => e && typeof e === "object")
        : [],
      value,
      unit,
      tolerance: isFiniteNumber(o.tolerance) ? o.tolerance : 0,
      method,
      kernel: typeof o.kernel === "string" ? o.kernel : "",
      geometry_revision:
        typeof o.geometry_revision === "string" ? o.geometry_revision : null,
      validated: o.validated === true,
      generated_at_unix_ms: isFiniteNumber(o.generated_at_unix_ms)
        ? o.generated_at_unix_ms
        : 0,
    });
  }
  return out;
}

const KIND_LABEL: Record<MeasurementKind, string> = {
  volume: "Volume",
  surface_area: "Surface area",
  bounding_dimensions: "Bounding dimensions (dx, dy, dz)",
  edge_length: "Edge length",
  face_boundary_edges: "Face boundary edges",
  point_to_point_distance: "Point-to-point distance",
  edge_angle: "Edge angle",
};

/** Human label for a measurement kind (falls back to the raw kind string). */
export function measurementKindLabel(kind: MeasurementKind): string {
  return KIND_LABEL[kind] ?? kind;
}

/** Render a measurement value for display (no engineering rounding loss). */
export function formatMeasurementValue(value: MeasurementValue): string {
  switch (value.shape) {
    case "scalar":
      return String(value.value);
    case "count":
      return String(value.value);
    case "vector3":
      return value.value.map((v) => String(v)).join(", ");
  }
}
