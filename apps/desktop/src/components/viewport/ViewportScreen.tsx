// Viewport screen — the full-surface real-time CAD view at
// `/app/engineering/viewport`.
//
// Sources of geometry, all real:
//   * Anything already loaded in the app (StepViewer publishes to the shared
//     loaded-shape store) is adopted on mount.
//   * "Load sample solid" calls the kernel's `load_sample_model`, which parses
//     the bundled STEP through the isolated parser process.
//   * The AI Engineer's gate pipeline pushes token-verified results here.
//
// There is no FEA/stress visualisation: the kernel has no solver, so this
// surface renders geometry and kernel-measured topology only.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ThreeViewport from "./ThreeViewport";
import MeasurementPanel from "../engineering/MeasurementPanel";
import SectionViewControls from "../engineering/SectionViewControls";
import { useViewportStore, viewportActions } from "../../store/useViewportStore";
import { useLoadedShape } from "../../domain/loadedShapeStore";
import { loadSampleShape } from "../../services/ipcGeometryService";
import { isTauriRuntime } from "../../domain/ai/runtime";

export default function ViewportScreen() {
  const confirmed = useViewportStore((s) => s.confirmed);
  const sharedShape = useLoadedShape((s) => s.shape);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Adopt geometry already loaded elsewhere in the app (workbench import).
  useEffect(() => {
    if (!confirmed && sharedShape) {
      viewportActions.confirm(sharedShape, null);
    }
  }, [confirmed, sharedShape]);

  async function loadSample(): Promise<void> {
    setLoading(true);
    setLoadError(null);
    try {
      const shape = await loadSampleShape();
      viewportActions.confirm(shape, null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="screen viewport-screen">
      <div className="screen-head">
        <div>
          <h1>3D Viewport</h1>
          <p className="screen-domain">Real-time OCCT geometry · millimetres · Z-up</p>
        </div>
        <div className="viewport-screen-actions">
          <button type="button" className="btn primary" onClick={() => void loadSample()} disabled={loading || !isTauriRuntime()}>
            {loading ? "Loading through kernel…" : "Load sample solid"}
          </button>
          <Link className="btn" to="/app/engineering/workbench">Open Workbench</Link>
          <Link className="btn" to="/app/ai">Ask AI Engineer</Link>
        </div>
      </div>

      {!isTauriRuntime() && (
        <p className="viewport-screen-note">
          Browser preview: the geometry kernel is desktop-only, so no model can be loaded here. The viewport itself
          renders normally once geometry arrives.
        </p>
      )}
      {loadError && <p className="viewport-screen-error" role="alert">{loadError}</p>}

      <div className="viewport-screen-body">
        <div className="viewport-screen-canvas">
          <ThreeViewport />
        </div>
        <div className="viewport-screen-side">
          <SectionViewControls />
          <MeasurementPanel />
        </div>
      </div>

      <p className="viewport-screen-footnote">
        This surface renders only what the OCCT kernel measured: tessellated triangles, real edge polylines, and
        topology identities. Structural/thermal results are not shown because no solver exists in the kernel yet —
        when a deterministic solver lands, its results will appear here with their own provenance.
      </p>
    </div>
  );
}
