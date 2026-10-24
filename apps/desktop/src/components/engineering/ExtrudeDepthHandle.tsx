// ExtrudeDepthHandle — direct-manipulation depth control over the viewport.
//
// A small drag square rides the projected top of the model's Z span. Dragging
// it along the model +Z axis's SCREEN direction changes the last extrusion
// feature's dz_mm; on release the edit goes through the kernel's fail-closed
// edit_feature_parameters (undo captured server-side), the model is replayed
// through regenerate_native_model, and the REAL kernel-measured shape replaces
// the viewport. During the drag only the number changes — the geometry on
// screen is never faked, because a scaled box is not an extrusion.
//
// Availability rules (each is a named truth, not a silent absence):
//   * No measurable canvas or camera with no Z footprint → no handle.
//   * A rejected edit leaves the model untouched and names the kernel error.

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  clampDepth,
  handleAnchor,
  zScreenDirection,
  type ExtrudeDepthTarget,
} from "../../domain/depthDrag";
import type { Camera } from "./viewport-math";
import type { ShapeResult } from "./geometry-contract";
import { publishLoadedShape } from "../../domain/loadedShapeStore";
import { viewportActions } from "../../store/useViewportStore";
import {
  notifyEngineeringStateChanged,
  useProjectStatusStore,
} from "../../domain/projectStatus";
import "./ExtrudeDepthHandle.css";

export type DepthHandleInvoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

type Props = {
  shape: ShapeResult;
  camera: Camera;
  target: ExtrudeDepthTarget;
  invoke: DepthHandleInvoke;
};

/** Where the handle sits and how drag pixels map to depth millimetres. */
interface Placement {
  anchorX: number;
  anchorY: number;
  unitX: number;
  unitY: number;
  mmPerPixel: number;
  /** Canvas offset inside the viewport section, for absolute positioning. */
  offsetX: number;
  offsetY: number;
}

function computePlacement(host: HTMLElement, shape: ShapeResult, camera: Camera): Placement | null {
  const section = host.closest(".engineering-viewport");
  const canvas = section?.querySelector("canvas");
  if (!section || !(canvas instanceof HTMLCanvasElement)) return null;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width < 10 || height < 10) return null;
  const direction = zScreenDirection(shape, camera, width, height);
  if (!direction) return null;
  const anchor = handleAnchor(shape, camera, width, height);
  if (!anchor) return null;
  const length = Math.hypot(direction.ux, direction.uy);
  const sectionRect = section.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  return {
    anchorX: anchor.x,
    anchorY: anchor.y,
    unitX: direction.ux / length,
    unitY: direction.uy / length,
    mmPerPixel: 1 / length,
    offsetX: canvasRect.left - sectionRect.left,
    offsetY: canvasRect.top - sectionRect.top,
  };
}

export default function ExtrudeDepthHandle({ shape, camera, target, invoke }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [dragPx, setDragPx] = useState<{ x: number; y: number } | null>(null);
  const [liveDepth, setLiveDepth] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; depth: number; placement: Placement } | null>(null);
  const [sizeTick, setSizeTick] = useState(0);

  // Placement is DOM-dependent, so it is computed in an effect (after mount
  // the host ref is valid) and re-derived when the shape/camera/size change.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setPlacement(computePlacement(host, shape, camera));
  }, [shape, camera, sizeTick]);

  useEffect(() => {
    const onResize = (): void => setSizeTick((tick) => tick + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const shownDepth = liveDepth ?? target.depthMm;

  const commit = useCallback(
    async (depth: number): Promise<void> => {
      setBusy(true);
      setError(null);
      try {
        await invoke("edit_feature_parameters", {
          featureId: target.featureId,
          parameters: { [target.paramKey]: depth },
        });
        // The edit is proven; fetch the kernel-replayed shape so the viewport
        // shows the regenerated model, not a locally-scaled guess.
        const nativeModel = await invoke<string>("submission_model_document");
        const shapeRaw = await invoke<string>("regenerate_native_model", { nativeModel });
        const parsed = JSON.parse(shapeRaw) as ShapeResult;
        if (typeof parsed.volume_mm3 !== "number" || !parsed.mesh) {
          throw new Error("the regenerated model returned no measured geometry");
        }
        publishLoadedShape(parsed);
        viewportActions.confirm(parsed, null);
        notifyEngineeringStateChanged();
        void useProjectStatusStore.getState().refresh();
      } catch (reason) {
        // Fail-closed kernel: the model is untouched; the handle snaps back to
        // the feature's real parameter on the next history refresh.
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setBusy(false);
        setDragPx(null);
        setLiveDepth(null);
        dragStartRef.current = null;
      }
    },
    [invoke, target.featureId, target.paramKey],
  );

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (busy || !placement) return;
    // jsdom (and some embedded contexts) lack pointer capture; the drag still
    // works there because the handle keeps receiving its own move events.
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragStartRef.current = { x: event.clientX, y: event.clientY, depth: target.depthMm, placement };
    setDragPx({ x: 0, y: 0 });
    setLiveDepth(target.depthMm);
    setError(null);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    setDragPx({ x: dx, y: dy });
    // Project the gesture onto the unit screen direction of model +Z, using
    // the placement captured at drag START — the mapping stays fixed for the
    // whole gesture even if a resize lands mid-drag, or the number would jump.
    const along = dx * start.placement.unitX + dy * start.placement.unitY;
    setLiveDepth(clampDepth(start.depth + along * start.placement.mmPerPixel));
  };

  const onPointerUp = (): void => {
    const start = dragStartRef.current;
    if (!start) return;
    if (liveDepth === null || liveDepth === start.depth) {
      // A click, not a drag — nothing to edit.
      setDragPx(null);
      setLiveDepth(null);
      dragStartRef.current = null;
      return;
    }
    void commit(liveDepth);
  };

  return (
    <div ref={hostRef} className="extrude-depth-host" aria-hidden={placement === null}>
      {placement && (
        <div
          className={`extrude-depth-handle${busy ? " busy" : ""}${error ? " failed" : ""}`}
          style={{
            left: `${placement.offsetX + placement.anchorX + (dragPx ? dragPx.x * 0.5 : 0)}px`,
            top: `${placement.offsetY + placement.anchorY + (dragPx ? dragPx.y * 0.5 : 0)}px`,
          }}
          role="slider"
          aria-label={`${target.kindLabel} depth for feature ${target.featureId}: drag along the model Z direction`}
          aria-valuemin={0.1}
          aria-valuemax={10000}
          aria-valuenow={shownDepth}
          data-testid="extrude-depth-handle"
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            setDragPx(null);
            setLiveDepth(null);
            dragStartRef.current = null;
          }}
          onKeyDown={(event) => {
            if (busy) return;
            const step = event.shiftKey ? 5 : 0.5;
            if (event.key === "ArrowUp" || event.key === "ArrowRight") {
              event.preventDefault();
              void commit(clampDepth(target.depthMm + step));
            } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
              event.preventDefault();
              void commit(clampDepth(target.depthMm - step));
            }
          }}
        >
          <span className="extrude-depth-handle-glyph" aria-hidden="true">⇕</span>
          <span className="extrude-depth-handle-value">{shownDepth.toFixed(2)} mm</span>
          <span className="extrude-depth-handle-feature">{target.kindLabel.toLowerCase()} · {target.featureId}</span>
          {busy && <span className="extrude-depth-handle-status">regenerating…</span>}
          {error && <span className="extrude-depth-handle-status" role="alert">{error}</span>}
        </div>
      )}
    </div>
  );
}
