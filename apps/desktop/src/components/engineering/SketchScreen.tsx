import { invoke } from "@tauri-apps/api/core";
import SketchCanvas from "./SketchCanvas";
import type { SketchDocument } from "./SketchCanvas";
import { useCallback, useState } from "react";

/**
 * SketchScreen — route host for the interactive 2D sketch canvas.
 *
 * Wires the canvas to the kernel's constraint solver via IPC. The canvas
 * renders locally in the browser; when the user clicks "Solve", the document
 * is sent to the kernel's Newton-Raphson solver for convergence, and the
 * solved point positions are fed back.
 */
export default function SketchScreen() {
  const [solveStatus, setSolveStatus] = useState<string | null>(null);

  const handleSolveRequest = useCallback(
    async (doc: SketchDocument): Promise<SketchDocument | null> => {
      try {
        // Convert canvas doc to kernel format.
        const { canvasDocToSolveRequest } = await import("../../domain/sketch");
        const request = canvasDocToSolveRequest(doc);

        const resultJson = await invoke<string>("sketch_solve", {
          inputJson: JSON.stringify(request),
        });
        const result = JSON.parse(resultJson) as {
          converged: boolean;
          iterations: number;
          max_residual: number;
          points: { id: number; x: number; y: number }[];
        };

        if (result.converged) {
          setSolveStatus(
            `Converged in ${result.iterations} iterations (residual: ${result.max_residual.toExponential(2)})`,
          );
        } else {
          setSolveStatus(
            `Did not converge after ${result.iterations} iterations (residual: ${result.max_residual.toExponential(2)})`,
          );
        }

        // Map solved positions back to the canvas document.
        const pointIdMap = new Map<string, number>();
        doc.points.forEach((p, i) => pointIdMap.set(p.id, i));

        const solvedPoints = doc.points.map((p) => {
          const idx = pointIdMap.get(p.id);
          if (idx !== undefined && result.points[idx]) {
            return { ...p, x: result.points[idx].x, y: result.points[idx].y };
          }
          return p;
        });

        return { ...doc, points: solvedPoints };
      } catch (e) {
        setSolveStatus(`Solve failed: ${e}`);
        return null;
      }
    },
    [],
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#0a0f14" }}>
      <div
        style={{
          padding: "8px 16px",
          borderBottom: "1px solid #1a2a3a",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 14, color: "#8899aa", fontFamily: "monospace" }}>
          2D Sketch
        </h2>
        {solveStatus && (
          <span style={{ fontSize: 11, color: solveStatus.includes("Converged") ? "#00d4c8" : "#ff6b6b", fontFamily: "monospace" }}>
            {solveStatus}
          </span>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <SketchCanvas
          width={900}
          height={600}
          gridSnap
          gridSize={5}
          onSolveRequest={handleSolveRequest}
        />
      </div>
    </div>
  );
}
