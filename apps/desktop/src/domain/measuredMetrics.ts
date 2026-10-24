// Measured-metric display for the engineering workbench.
//
// The workbench's measured readouts (volume, surface area, size, topology)
// are imperative DOM updates. Two facts keep them honest:
//   * When the session loses its model — New Project, a failed load — the
//     numbers must return to their placeholders: stale measured values next
//     to a "No model" viewport presented a model that no longer existed
//     (owner defect 2026-10-10: the bundled sample's box and metrics stayed
//     on screen after the session was reset, and Save As then truthfully
//     refused, which read as a contradiction).
//   * When a NEW shape is adopted from outside the file-load path — Quick
//     Parts, the AI viewport bridge — the numbers must follow that shape:
//     a viewport showing the new part next to the previous part's metrics
//     is the same lie in the other direction.

import type { ShapeResult } from "../components/engineering/geometry-contract";

export const MEASURED_METRIC_IDS = ["m-volume", "m-area", "m-size", "m-topology"] as const;

export const MEASURED_DETAIL_IDS = ["geometry-detail", "topology-detail"] as const;

/** Restore the metric readouts to their empty-state placeholders. */
export function resetMeasuredMetricDisplay(root: Document): void {
  for (const id of MEASURED_METRIC_IDS) {
    root.getElementById(id)?.replaceChildren("\u2014");
  }
  for (const id of MEASURED_DETAIL_IDS) {
    root.getElementById(id)?.replaceChildren("\u00a0");
  }
}

function fmt(n: number, digits = 2): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/**
 * Write a shape's measured properties into the workbench readouts.
 *
 * The formatting mirrors renderShape() in StepViewer exactly — the file-load
 * path and this writer must never disagree on how a number is shown, or the
 * same shape would display differently depending on which path loaded it.
 */
export function writeMeasuredMetricDisplay(root: Document, shape: ShapeResult): void {
  const set = (id: string, text: string): void => {
    root.getElementById(id)?.replaceChildren(text);
  };

  const [xmin, ymin, zmin, xmax, ymax, zmax] = shape.bounding_box_mm;
  set("m-volume", fmt(shape.volume_mm3));
  set("m-area", fmt(shape.area_mm2));
  set("m-size", `${fmt(xmax - xmin, 1)} × ${fmt(ymax - ymin, 1)} × ${fmt(zmax - zmin, 1)}`);
  set("m-topology", `${shape.face_count} / ${shape.edge_count}`);

  const topologyLines: string[] = [];
  if (shape.edges.length > 0) {
    const lengths = shape.edges.map((e) => e.length_mm.toFixed(2)).join(", ");
    topologyLines.push(`Edges: ${shape.edges.length} · lengths (mm): ${lengths}`);
  }
  if (shape.faces.length > 0) {
    const boundaryCounts = shape.faces.map((f) => f.edge_ids.length).join(", ");
    topologyLines.push(`Faces: ${shape.faces.length} · boundary edges: ${boundaryCounts}`);
  }
  topologyLines.push(
    `Shell: ${shape.topology.closed_shell ? "closed" : "open/non-manifold"} · `
    + `boundary anomalies: ${shape.topology.boundary_edge_count} · `
    + `non-manifold edges: ${shape.topology.non_manifold_edge_count}`,
  );
  set("topology-detail", topologyLines.join("   "));

  const [cx, cy, cz] = shape.center_mm;
  set(
    "geometry-detail",
    `Center (${fmt(cx)}, ${fmt(cy)}, ${fmt(cz)}) mm · BBox [${fmt(xmin)}, ${fmt(ymin)}, ${fmt(zmin)}] → [${fmt(xmax)}, ${fmt(ymax)}, ${fmt(zmax)}] mm · ${shape.source_file}`,
  );
}
