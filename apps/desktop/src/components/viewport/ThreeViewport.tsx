// ThreeViewport — the real-time CAD surface.
//
// Renders exactly two things, always distinguishable:
//   1. The shaded solid + wireframe of a kernel-measured `ShapeResult`.
//   2. A translucent dashed ghost of a Socratic *proposal* (not a result).
//
// The provenance overlay shows the native chain of custody for the confirmed
// geometry: plan id, canonical hashes, approval-token signature, execution
// time. Those values come from the kernel; the renderer cannot mint them.

import { useCallback, useEffect, useRef } from "react";
import { useThreeViewport, type ViewportPick } from "../../hooks/useThreeViewport";
import { shortHash, useViewportStore } from "../../store/useViewportStore";
import { entityId } from "../engineering/geometry-contract";
import { captureViewport, registerVisionSurface } from "../../domain/ai/vision";
import "./ThreeViewport.css";

function formatMm(value: number): string {
  return `${value.toFixed(2)} mm`;
}

export default function ThreeViewport({ className }: { className?: string }) {
  const confirmed = useViewportStore((s) => s.confirmed);
  const proposal = useViewportStore((s) => s.proposal);
  const provenance = useViewportStore((s) => s.provenance);
  const selection = useViewportStore((s) => s.selection);
  const status = useViewportStore((s) => s.status);
  const error = useViewportStore((s) => s.error);
  const setSelection = useViewportStore((s) => s.setSelection);
  const sectionActive = useViewportStore((s) => s.sectionActive);
  const sectionNormal = useViewportStore((s) => s.sectionNormal);
  const sectionDistance = useViewportStore((s) => s.sectionDistance);

  const onPick = useCallback((pick: ViewportPick) => setSelection(pick), [setSelection]);

  // No mounted viewport means no selection: clear the shared slot on unmount
  // so other screens (e.g. the AI context sidebar) never read a stale pick.
  useEffect(() => () => setSelection(null), [setSelection]);

  const viewport = useThreeViewport({
    mesh: confirmed?.mesh ?? null,
    ghost: proposal ? { dxMm: proposal.dxMm, dyMm: proposal.dyMm, dzMm: proposal.dzMm } : null,
    selection,
    onPick,
    section: sectionActive ? { normal: sectionNormal, distance: sectionDistance } : null,
  });

  // The hook hands back a callback ref, so keep our own pointer to the host
  // for the capture path while still forwarding the node to the renderer.
  const hostRef = useRef<HTMLDivElement | null>(null);
  const attachHost = useCallback(
    (node: HTMLDivElement | null) => {
      hostRef.current = node;
      viewport.containerRef(node);
    },
    [viewport.containerRef],
  );

  // Register this canvas as a capturable surface for the engineering copilot.
  // A stable id means re-registration replaces the entry, never stacks it,
  // and unmounting removes the target.
  useEffect(
    () =>
      registerVisionSurface({
        id: "viewport:main",
        kind: "viewport",
        label: "3D viewport",
        capture: () => captureViewport(hostRef.current),
      }),
    [],
  );

  const selectedFace = selection?.kind === "face"
    ? confirmed?.faces.find((face) => entityId(face.id) === selection.id) ?? null
    : null;
  const selectedEdge = selection?.kind === "edge"
    ? confirmed?.edges.find((edge) => entityId(edge.id) === selection.id) ?? null
    : null;

  return (
    <div className={`tv-root ${className ?? ""}`}>
      <div className="tv-canvas-host" ref={attachHost} />

      <div className="tv-toolbar" role="toolbar" aria-label="Viewport controls">
        <button type="button" className="tv-btn" onClick={viewport.zoomToFit}>Zoom to fit</button>
        <button type="button" className="tv-btn" onClick={viewport.resetCamera}>Reset view</button>
        <button
          type="button"
          className={`tv-btn ${viewport.gridVisible ? "is-on" : ""}`}
          onClick={viewport.toggleGrid}
          aria-pressed={viewport.gridVisible}
        >
          Grid
        </button>
        <span className="tv-axis-legend" aria-label="Axis colours">
          <span className="tv-axis tv-axis-x">X</span>
          <span className="tv-axis tv-axis-y">Y</span>
          <span className="tv-axis tv-axis-z">Z</span>
        </span>
      </div>

      {status === "proposing" && proposal && (
        <div className="tv-banner tv-banner-proposal" role="status">
          <strong>Proposed geometry — not yet built.</strong>
          <span>
            Box {formatMm(proposal.dxMm)} × {formatMm(proposal.dyMm)} × {formatMm(proposal.dzMm)}, origin-anchored.
            The Socratic gate is validating this request{proposal.decision ? ` (${proposal.decision})` : ""}. Dimensions
            shown are a preview of the request text; the kernel re-parses them authoritatively on execution.
          </span>
        </div>
      )}

      {status === "executing" && (
        <div className="tv-banner tv-banner-executing" role="status">
          <strong>Executing in the isolated OCCT worker…</strong>
          <span>Approval token verified natively. Geometry is measured in a separate process.</span>
        </div>
      )}

      {status === "error" && error && (
        <div className="tv-banner tv-banner-error" role="alert">
          <strong>Viewport update failed.</strong>
          <span>{error}</span>
        </div>
      )}

      {!confirmed && !proposal && status !== "executing" && (
        <div className="tv-empty" role="status">
          <h3>No geometry loaded</h3>
          <p>
            Load a STEP file or the bundled sample in the Engineering Workbench, or ask the AI Engineer for a box
            primitive. This viewport renders only geometry the OCCT kernel actually measured.
          </p>
        </div>
      )}

      {confirmed && (
        <div className="tv-metrics" aria-label="Kernel measurements">
          <div className="tv-metric"><span>Volume</span><strong>{confirmed.volume_mm3.toFixed(2)} mm³</strong></div>
          <div className="tv-metric"><span>Surface area</span><strong>{confirmed.area_mm2.toFixed(2)} mm²</strong></div>
          <div className="tv-metric"><span>Faces</span><strong>{confirmed.face_count}</strong></div>
          <div className="tv-metric"><span>Edges</span><strong>{confirmed.edge_count}</strong></div>
          <div className="tv-metric">
            <span>Watertight</span>
            <strong className={confirmed.is_watertight ? "tv-ok" : "tv-warn"}>
              {confirmed.is_watertight ? "yes" : "no"}
            </strong>
          </div>
          <div className="tv-metric"><span>Triangles</span><strong>{viewport.stats.triangles}</strong></div>
        </div>
      )}

      {(selectedFace || selectedEdge) && (
        <div className="tv-selection" aria-label="Selection detail">
          {selectedFace && (
            <>
              <h4>Face {shortHash(entityId(selectedFace.id), 12)}</h4>
              <p>{selectedFace.edge_ids.length} boundary edges (kernel topology).</p>
            </>
          )}
          {selectedEdge && (
            <>
              <h4>Edge {shortHash(entityId(selectedEdge.id), 12)}</h4>
              <p>
                Length {formatMm(selectedEdge.length_mm)} · {selectedEdge.is_closed ? "closed" : "open"} · measured by
                OCCT tessellation
              </p>
            </>
          )}
          <button type="button" className="tv-btn tv-btn-ghost" onClick={() => setSelection(null)}>
            Clear selection
          </button>
        </div>
      )}

      {provenance && (
        <div className="tv-provenance" aria-label="Provenance record">
          <span className="tv-prov-title">Provenance</span>
          <dl>
            <div><dt>Plan</dt><dd>{shortHash(provenance.planId, 14)}</dd></div>
            <div><dt>Token sig</dt><dd>{shortHash(provenance.tokenSignature, 12)}</dd></div>
            <div><dt>Intent hash</dt><dd>{shortHash(provenance.sourceIntentHash, 12)}</dd></div>
            <div><dt>Params hash</dt><dd>{shortHash(provenance.geometryParamsHash, 12)}</dd></div>
            {provenance.executionMs !== null && (
              <div><dt>Exec</dt><dd>{provenance.executionMs} ms</dd></div>
            )}
          </dl>
          {provenance.operationSummary && <p className="tv-prov-summary">{provenance.operationSummary}</p>}
        </div>
      )}

      {sectionActive && (
        <div className="tv-banner tv-banner-section" role="status">
          <strong>Section view active.</strong>
          <span>
            Clipping plane normal ({sectionNormal.map((n) => n.toFixed(0)).join(", ")}) at{" "}
            {sectionDistance.toFixed(1)} mm. Real-time cut — the model is unchanged.
          </span>
        </div>
      )}
    </div>
  );
}
