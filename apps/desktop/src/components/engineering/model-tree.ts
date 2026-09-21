import type { ShapeResult } from "./geometry-contract";

// Pure derivation of the structural model tree from a loaded shape.
//
// Every node is a REAL OCCT entity carried by the kernel payload — faces with
// their measured boundary-edge count, edges with their measured length and
// closed/open state. Identifiers are kept as canonical strings so an OCCT u64
// topology id is never narrowed through an IEEE-754 number (see the Topology
// protocol; the Rust boundary serialises ids as strings for the same reason).
//
// This is intentionally free of React/WebGL so it can be unit-tested against a
// known shape (e.g. the 6-face / 12-edge box fixture) without a DOM.

export type ModelTreeNode = {
  kind: "face" | "edge";
  /** Canonical string id — safe for arbitrary OCCT u64 identifiers. */
  id: string;
  label: string;
  detail: string;
};

export type ModelTree = {
  sourceName: string;
  faces: ModelTreeNode[];
  edges: ModelTreeNode[];
  summary: {
    faceCount: number;
    edgeCount: number;
    volume_mm3: number;
    area_mm2: number;
    is_watertight: boolean;
  };
};

function baseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "");
  const parts = trimmed.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

export function buildModelTree(shape: ShapeResult): ModelTree {
  const faces: ModelTreeNode[] = shape.faces.map((face, index) => {
    const edgeCount = face.edge_ids.length;
    return {
      kind: "face",
      id: String(face.id),
      label: `Face ${index + 1}`,
      detail: `${edgeCount} edge${edgeCount === 1 ? "" : "s"} · id:${face.id}`,
    };
  });

  const edges: ModelTreeNode[] = shape.edges.map((edge, index) => ({
    kind: "edge",
    id: String(edge.id),
    label: `Edge ${index + 1}`,
    detail: `${edge.length_mm.toFixed(2)} mm · ${edge.is_closed ? "closed" : "open"} · id:${edge.id}`,
  }));

  return {
    sourceName: baseName(shape.source_file),
    faces,
    edges,
    summary: {
      faceCount: shape.face_count,
      edgeCount: shape.edge_count,
      volume_mm3: shape.volume_mm3,
      area_mm2: shape.area_mm2,
      is_watertight: shape.is_watertight,
    },
  };
}
