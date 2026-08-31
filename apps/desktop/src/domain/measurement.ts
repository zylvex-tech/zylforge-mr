// Measurement — the renderer's typed mirror of the kernel `MeasurementResult`
// contract (crates/kernel/src/measurement). Every measured value carries its
// provenance: kind, entities, unit, tolerance, method, kernel, geometry
// revision, and validation state. The renderer never computes engineering
// numbers itself — it invokes the kernel commands and displays what comes back.
//
// Client functions take an optional `invokeFn` so tests can inject a fake; in
// production they use the guarded `invokeCommand` (browser preview rejects with
// a clear error instead of pretending).

import { invokeCommand, type InvokeFn } from "./ai/runtime";

export type MeasurementKind =
  | "volume"
  | "surface_area"
  | "bounding_dimensions"
  | "edge_length"
  | "face_boundary_edges"
  | "point_to_point_distance"
  | "edge_angle";

export type EntityRef =
  | { entity: "solid" }
  | { entity: "face"; id: string }
  | { entity: "edge"; id: string }
  | { entity: "point"; mm: [number, number, number] };

export type MeasurementValue =
  | { shape: "scalar"; value: number }
  | { shape: "vector3"; value: [number, number, number] }
  | { shape: "count"; value: number };

export type MeasurementResult = {
  kind: MeasurementKind;
  entities: EntityRef[];
  value: MeasurementValue;
  unit: string;
  tolerance: number;
  method: string;
  kernel: string;
  geometry_revision: string | null;
  validated: boolean;
  generated_at_unix_ms: number;
};

export type MeasurementError = { code: string; message: string };

const KINDS: readonly MeasurementKind[] = [
  "volume",
  "surface_area",
  "bounding_dimensions",
  "edge_length",
  "face_boundary_edges",
  "point_to_point_distance",
  "edge_angle",
];

function isNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function parseEntity(raw: unknown): EntityRef | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  switch (item.entity) {
    case "solid":
      return { entity: "solid" };
    case "face":
      return typeof item.id === "string" ? { entity: "face", id: item.id } : null;
    case "edge":
      return typeof item.id === "string" ? { entity: "edge", id: item.id } : null;
    case "point":
      return Array.isArray(item.mm) && item.mm.length === 3 && item.mm.every(isNum)
        ? { entity: "point", mm: item.mm as [number, number, number] }
        : null;
    default:
      return null;
  }
}

function parseValue(raw: unknown): MeasurementValue | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  switch (item.shape) {
    case "scalar":
      return isNum(item.value) ? { shape: "scalar", value: item.value } : null;
    case "vector3":
      return Array.isArray(item.value) && item.value.length === 3 && item.value.every(isNum)
        ? { shape: "vector3", value: item.value as [number, number, number] }
        : null;
    case "count":
      return isNum(item.value) ? { shape: "count", value: item.value } : null;
    default:
      return null;
  }
}

/** Validate one measurement; returns null for anything malformed. */
export function asMeasurementResult(raw: unknown): MeasurementResult | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (!KINDS.includes(item.kind as MeasurementKind)) return null;
  const value = parseValue(item.value);
  if (!value) return null;
  if (!Array.isArray(item.entities)) return null;
  const entities = item.entities.map(parseEntity);
  if (entities.some((e) => e === null)) return null;
  if (typeof item.unit !== "string" || typeof item.method !== "string" || typeof item.kernel !== "string") {
    return null;
  }
  if (!isNum(item.tolerance) || typeof item.validated !== "boolean") return null;
  return {
    kind: item.kind as MeasurementKind,
    entities: entities as EntityRef[],
    value,
    unit: item.unit,
    tolerance: item.tolerance,
    method: item.method,
    kernel: item.kernel,
    geometry_revision: typeof item.geometry_revision === "string" ? item.geometry_revision : null,
    validated: item.validated,
    generated_at_unix_ms: isNum(item.generated_at_unix_ms) ? item.generated_at_unix_ms : 0,
  };
}

/** Parse a single measurement JSON payload; throws on malformed input. */
export function parseMeasurementResult(raw: string | unknown): MeasurementResult {
  const value = typeof raw === "string" ? safeJson(raw) : raw;
  const parsed = asMeasurementResult(value);
  if (!parsed) throw new Error("invalid measurement result");
  return parsed;
}

/** Parse a measurement list; drops malformed entries rather than throwing. */
export function parseMeasurementResults(raw: string | unknown): MeasurementResult[] {
  const value = typeof raw === "string" ? safeJson(raw) : raw;
  if (!Array.isArray(value)) return [];
  return value
    .map(asMeasurementResult)
    .filter((r): r is MeasurementResult => r !== null);
}

/** Parse a `{code,message}` measurement error (best-effort). */
export function parseMeasurementError(raw: unknown): MeasurementError | null {
  const value = typeof raw === "string" ? safeJson(raw) : raw;
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item.code === "string" && typeof item.message === "string") {
    return { code: item.code, message: item.message };
  }
  return null;
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// ---- Display helpers --------------------------------------------------------

export function measurementKindLabel(kind: MeasurementKind): string {
  switch (kind) {
    case "volume":
      return "Volume";
    case "surface_area":
      return "Surface area";
    case "bounding_dimensions":
      return "Bounding dimensions";
    case "edge_length":
      return "Edge length";
    case "face_boundary_edges":
      return "Face boundary edges";
    case "point_to_point_distance":
      return "Distance";
    case "edge_angle":
      return "Angle";
  }
}

export function prettyUnit(unit: string): string {
  switch (unit) {
    case "mm^3":
      return "mm³";
    case "mm^2":
      return "mm²";
    case "deg":
      return "°";
    default:
      return unit;
  }
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Human-readable value + unit for a measurement. */
export function formatMeasurementValue(result: MeasurementResult): string {
  const unit = prettyUnit(result.unit);
  const space = unit === "°" ? "" : " ";
  switch (result.value.shape) {
    case "scalar":
      return `${round(result.value.value)}${space}${unit}`;
    case "vector3": {
      const [x, y, z] = result.value.value;
      return `${round(x)} × ${round(y)} × ${round(z)} ${unit}`;
    }
    case "count":
      return String(result.value.value);
  }
}

export function entityLabel(entity: EntityRef): string {
  switch (entity.entity) {
    case "solid":
      return "Solid";
    case "face":
      return `Face #${entity.id}`;
    case "edge":
      return `Edge #${entity.id}`;
    case "point": {
      const [x, y, z] = entity.mm;
      return `Point (${round(x)}, ${round(y)}, ${round(z)})`;
    }
  }
}

// ---- Guarded IPC client -----------------------------------------------------

/** All provenance-bound measurements for the currently loaded solid. */
export async function fetchSolidMeasurements(invokeFn: InvokeFn = invokeCommand): Promise<MeasurementResult[]> {
  const raw = await invokeFn<string>("measure_loaded_solid");
  return parseMeasurementResults(raw);
}

/** Straight-line distance between two model-space points (mm). */
export async function measurePointDistance(
  a: [number, number, number],
  b: [number, number, number],
  invokeFn: InvokeFn = invokeCommand,
): Promise<MeasurementResult> {
  const raw = await invokeFn<string>("measure_point_distance", { a, b });
  return parseMeasurementResult(raw);
}

/** Undirected angle between two loaded straight edges (deg). */
export async function measureEdgeAngle(
  edgeA: string,
  edgeB: string,
  invokeFn: InvokeFn = invokeCommand,
): Promise<MeasurementResult> {
  const raw = await invokeFn<string>("measure_edge_angle", { edgeA, edgeB });
  return parseMeasurementResult(raw);
}
