// HelixPreviewOverlay — the Thread tool's guided preview (Wave I-2).
//
// Before an expensive helical-thread operation runs, this overlay draws the
// EXACT path the kernel will sweep: `curve_helix_points` returns the same
// closed-form polyline the thread execution uses (one source of truth in the
// kernel, never a JS re-derivation). Projected through the viewport camera
// and drawn as an amber overlay, clearly captioned as a guided path — the
// preview never claims to be geometry.

import { useEffect, useRef, useState } from "react";
import { project, type Camera } from "./viewport-math";
import type { ShapeResult } from "./geometry-contract";
import "./HelixPreviewOverlay.css";

export type HelixPreviewParams = {
  radiusMm: number;
  pitchMm: number;
  heightMm: number;
};

type Props = {
  params: HelixPreviewParams;
  shape: ShapeResult;
  camera: Camera;
  invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
};

export default function HelixPreviewOverlay({ params, shape, camera, invoke }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [polyline, setPolyline] = useState<{ x: number; y: number }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sizeTick, setSizeTick] = useState(0);

  useEffect(() => {
    const onResize = (): void => setSizeTick((tick) => tick + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let alive = true;
    setError(null);
    // The kernel's helix is the same closed-form curve the thread sweep
    // executes — 12 points per revolution, exactly like the operation.
    invoke<[number, number, number][]>("curve_helix_points", {
      radiusMm: params.radiusMm,
      pitchMm: params.pitchMm,
      heightMm: params.heightMm,
      pointsPerRev: 12,
    })
      .then((points) => {
        if (!alive) return;
        const host = hostRef.current;
        const section = host?.closest(".engineering-viewport");
        const canvas = section?.querySelector("canvas");
        if (!host || !(canvas instanceof HTMLCanvasElement)) {
          setPolyline(null);
          return;
        }
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (width < 10 || height < 10) {
          setPolyline(null);
          return;
        }
        const projected = points.map((p) =>
          project([p[0], p[1], p[2]], camera, shape.bounding_box_mm, width, height),
        );
        setPolyline(projected.map((q) => ({ x: q.x, y: q.y })));
      })
      .catch((reason) => {
        if (alive) {
          setPolyline(null);
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      });
    return () => {
      alive = false;
    };
  }, [params.radiusMm, params.pitchMm, params.heightMm, camera, shape, invoke, sizeTick]);

  return (
    <div ref={hostRef} className="helix-preview" aria-hidden={polyline === null}>
      {polyline && polyline.length > 1 && (
        <svg className="helix-preview-svg">
          <polyline
            points={polyline.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
            fill="none"
            stroke="#f5a623"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        </svg>
      )}
      {polyline && polyline.length > 1 && (
        <p className="helix-preview-caption">
          Helix preview — the path the thread will sweep ({params.radiusMm} mm radius ·{" "}
          {params.pitchMm} mm pitch · {params.heightMm} mm). Guided, not geometry.
        </p>
      )}
      {error && <p className="helix-preview-caption err">Helix preview unavailable: {error}</p>}
    </div>
  );
}
