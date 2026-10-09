// Measured-metric display reset for the engineering workbench.
//
// The workbench's measured readouts (volume, surface area, size, topology)
// are imperative DOM updates driven by renderShape(). When the session loses
// its model — New Project, a failed load — those numbers must return to their
// placeholders: stale measured values displayed next to a "No model" viewport
// presented a model that no longer existed (owner defect 2026-10-10: the
// bundled sample's box and metrics stayed on screen after the session was
// reset, and Save As then truthfully refused, which read as a contradiction).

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
