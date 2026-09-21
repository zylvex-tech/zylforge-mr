export type Vec3 = [number, number, number];

export type MeshData = {
  schema_version: number;
  vertices: Vec3[];
  normals: Vec3[];
  indices: number[];
  face_ids: string[] | number[];
  edges: { id: string | number; points_mm: Vec3[] }[];
  bounds_mm: [number, number, number, number, number, number];
};

export type FaceData = {
  id: string | number;
  edge_ids: (string | number)[];
  /** Pre-computed geometric edge keys from OCCT — sorted, quantised, stable
   *  across processes. Used as the authoritative persistent face identity. */
  edge_keys?: string[];
};

export type EdgeData = {
  id: string | number;
  start_mm: Vec3;
  end_mm: Vec3;
  is_closed: boolean;
  length_mm: number;
  polyline_mm?: Vec3[];
};

export type TopologyEvidence = {
  edge_incidence_checked: boolean;
  boundary_edge_count: number;
  non_manifold_edge_count: number;
  invalid_reference_count: number;
  closed_shell: boolean;
  orientation_consistency: string;
};

export type ShapeResult = {
  source_file: string;
  volume_mm3: number;
  area_mm2: number;
  center_mm: Vec3;
  bounding_box_mm: [number, number, number, number, number, number];
  is_valid: boolean;
  is_watertight: boolean;
  face_count: number;
  edge_count: number;
  faces: FaceData[];
  edges: EdgeData[];
  mesh: MeshData;
  topology: TopologyEvidence;
};

function isVec3(value: unknown): value is Vec3 {
  return Array.isArray(value) && value.length === 3 && value.every((item) => typeof item === "number" && Number.isFinite(item));
}

function isBounds(value: unknown): value is ShapeResult["bounding_box_mm"] {
  return Array.isArray(value) && value.length === 6 && value.every((item) => typeof item === "number" && Number.isFinite(item));
}

function isMesh(value: unknown): value is MeshData {
  if (!value || typeof value !== "object") return false;
  const mesh = value as Partial<MeshData>;
  return mesh.schema_version === 1
    && Array.isArray(mesh.vertices) && mesh.vertices.every(isVec3)
    && Array.isArray(mesh.normals) && mesh.normals.every(isVec3)
    && Array.isArray(mesh.indices) && mesh.indices.every((item) => Number.isInteger(item) && item >= 0)
    && Array.isArray(mesh.face_ids)
    && Array.isArray(mesh.edges) && mesh.edges.every((edge) => {
      if (!edge || typeof edge !== "object") return false;
      const item = edge as { id?: unknown; points_mm?: unknown };
      return (typeof item.id === "string" || typeof item.id === "number")
        && Array.isArray(item.points_mm) && item.points_mm.every(isVec3);
    })
    && isBounds(mesh.bounds_mm);
}

function isFace(value: unknown): value is FaceData {
  if (!value || typeof value !== "object") return false;
  const face = value as Partial<FaceData>;
  return (typeof face.id === "string" || typeof face.id === "number")
    && Array.isArray(face.edge_ids)
    && face.edge_ids.every((id) => typeof id === "string" || typeof id === "number");
}

export function parseShapeResult(raw: string): ShapeResult {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") throw new Error();
    const item = value as Partial<ShapeResult>;
    if (typeof item.source_file !== "string"
      || ![item.volume_mm3, item.area_mm2].every((number) => typeof number === "number" && Number.isFinite(number))
      || !isVec3(item.center_mm)
      || !isBounds(item.bounding_box_mm)
      || typeof item.is_valid !== "boolean"
      || typeof item.is_watertight !== "boolean"
      || typeof item.face_count !== "number" || !Number.isInteger(item.face_count) || item.face_count < 0
      || typeof item.edge_count !== "number" || !Number.isInteger(item.edge_count) || item.edge_count < 0
      || !Array.isArray(item.faces) || !item.faces.every(isFace)
      || !Array.isArray(item.edges) || !item.edges.every((edge) => {
        if (!edge || typeof edge !== "object") return false;
        const item = edge as Partial<EdgeData>;
        return (typeof item.id === "string" || typeof item.id === "number")
          && isVec3(item.start_mm) && isVec3(item.end_mm)
          && typeof item.is_closed === "boolean"
          && typeof item.length_mm === "number" && Number.isFinite(item.length_mm)
          && (item.polyline_mm === undefined || (Array.isArray(item.polyline_mm) && item.polyline_mm.every(isVec3)));
      })
      || !item.topology || typeof item.topology !== "object"
      || !isMesh(item.mesh)) throw new Error();
    const meshError = meshContractError(item.mesh);
    if (meshError) throw new Error(meshError);
    return item as ShapeResult;
  } catch {
    throw new Error("invalid geometry response");
  }
}

export function entityId(value: string | number): string {
  return String(value);
}

/**
 * Compute the stable geometric key for a face from its pre-computed edge keys.
 *
 * This mirrors the Rust `face_geometric_key` logic: sort the edge keys
 * alphabetically and join them. The result is identical across processes and
 * survives save/reload/reconstruction.
 *
 * Returns `null` when edge_keys are not available (legacy data).
 */
export function computeFaceGeometricKey(face: FaceData): string | null {
  if (!face.edge_keys || face.edge_keys.length === 0) return null;
  return `face:n=${face.edge_ids.length}:edges=${[...face.edge_keys].sort().join(",")}`;
}

export function meshContractError(mesh: MeshData): string | null {
  if (mesh.schema_version !== 1) return `unsupported mesh schema ${mesh.schema_version}`;
  if (mesh.vertices.length !== mesh.normals.length) return "vertex/normal count mismatch";
  if (mesh.indices.length % 3 !== 0) return "triangle index count is not divisible by three";
  if (mesh.indices.some((index) => index >= mesh.vertices.length)) return "triangle index is out of bounds";
  if (mesh.face_ids.length !== mesh.indices.length / 3) return "triangle face-id count mismatch";
  return null;
}
