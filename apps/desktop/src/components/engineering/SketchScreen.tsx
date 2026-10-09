import SketchCanvas from "./SketchCanvas";
import DatumTree from "./DatumTree";
import type { SketchDocument } from "./SketchCanvas";
import { useCallback, useRef, useState } from "react";
import { useSketch } from "../../contexts/SketchContext";
import type { KernelSketchDiagnostics } from "../../domain/sketch";

/**
 * SketchScreen — route host for the interactive 2D sketch canvas.
 *
 * Wires the canvas to the kernel's constraint solver via IPC. The canvas
 * renders locally in the browser; when the user clicks "Solve", the document
 * is sent to the kernel's Newton-Raphson solver for convergence, and the
 * solved point positions are fed back.
 *
 * The kernel's DOF/status diagnostics are AUTHORITATIVE evidence and are kept
 * separate from the canvas's local heuristic preview: `kernelDiagnostics` is
 * set only by a real `sketch_solve` IPC round trip, cleared when the sketch is
 * edited afterwards (the evidence no longer describes the document), and
 * cleared on solver failure. Nothing here fabricates a kernel result.
 */
export default function SketchScreen() {
  const { currentSketch, setCurrentSketch } = useSketch();
  const [solveStatus, setSolveStatus] = useState<string | null>(null);
  const [kernelDiagnostics, setKernelDiagnostics] = useState<KernelSketchDiagnostics | null>(null);
  // D1.5: which principal datums are drawn on the sketch canvas. Visibility
  // is a DISPLAY state - it never touches the document or the kernel.
  const [visibleDatums, setVisibleDatums] = useState<ReadonlySet<string>>(
    () => new Set(["datum-axis-x", "datum-axis-y"]),
  );
  const toggleDatumVisibility = (id: string, visible: boolean): void => {
    setVisibleDatums((prev) => {
      const next = new Set(prev);
      if (visible) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  // The document snapshot the last successful kernel solve describes. Any
  // later edit produces a different object — reference inequality is what
  // makes the kernel evidence stale.
  const solvedDocRef = useRef<SketchDocument | null>(null);

  // Every canvas edit — drawn, dragged, or solved — reaches the sketch context
  // through onChange, so the document the workbench saves is always the one on
  // screen. The context value is only read for the initial document at mount.
  const handleSketchChange = useCallback(
    (doc: SketchDocument): void => {
      setCurrentSketch(doc);
      // The solve feedback loop calls onChange with exactly the solved
      // document; anything else is a user edit that invalidates the evidence.
      if (doc !== solvedDocRef.current) {
        setKernelDiagnostics(null);
        solvedDocRef.current = null;
      }
    },
    [setCurrentSketch],
  );

  const handleSolveRequest = useCallback(
    async (doc: SketchDocument): Promise<SketchDocument | null> => {
      try {
        // Convert canvas doc to kernel format and solve via the domain bridge.
        const { canvasDocToSolveRequest, solveSketch } = await import("../../domain/sketch");
        const { request, unsupported } = canvasDocToSolveRequest(doc);
        const result = await solveSketch(request);

        if (result.converged) {
          setSolveStatus(
            `Kernel solve converged in ${result.iterations} iterations (residual: ${result.max_residual.toExponential(2)})`,
          );
        } else if (result.max_residual < 0) {
          // -1.0 is the documented NOT-COMPUTABLE sentinel for a non-finite
          // residual (an `indeterminate` solve): never rendered as a number,
          // because a number is exactly the verdict the kernel refused to give.
          setSolveStatus(
            `Kernel solve returned no verdict after ${result.iterations} iterations (residual not computable)`,
          );
        } else {
          setSolveStatus(
            `Kernel solve did not converge after ${result.iterations} iterations (residual: ${result.max_residual.toExponential(2)})`,
          );
        }

        // AUTHORITATIVE evidence, straight from the IPC result. The unsupported
        // report travels with it so a partial solve can never display as a
        // fully-verified one.
        setKernelDiagnostics({
          converged: result.converged,
          dof: result.dof,
          status: result.status,
          iterations: result.iterations,
          max_residual: result.max_residual,
          unsupported,
        });

        // Map solved positions back to the canvas document.
        const pointIdMap = new Map<string, number>();
        doc.points.forEach((p, i) => pointIdMap.set(p.id, i));

        const solvedDoc: SketchDocument = {
          ...doc,
          points: doc.points.map((p) => {
            const idx = pointIdMap.get(p.id);
            if (idx !== undefined && result.points[idx]) {
              return { ...p, x: result.points[idx].x, y: result.points[idx].y };
            }
            return p;
          }),
        };
        solvedDocRef.current = solvedDoc;
        return solvedDoc;
      } catch (e) {
        // Solver failure: clear any stale kernel evidence and say why.
        setKernelDiagnostics(null);
        solvedDocRef.current = null;
        setSolveStatus(`Kernel solve failed: ${e}`);
        return null;
      }
    },
    [],
  );

  // ── Wave D1.4: the kernel edit path. Every edit goes through sketch_edit
  // IPC; the response carries the typed outcome AND the fresh solve, so the
  // authoritative diagnostics below are recomputed with the edit — never
  // stale.
  const handleEditRequest = useCallback(
    async (
      doc: SketchDocument,
      op: import("../../domain/sketchEdit").SketchEditOp,
    ): Promise<import("../../domain/sketchEdit").EditApplicationResult> => {
      const { editSketch } = await import("../../domain/sketchEdit");
      const result = await editSketch(doc, op);
      if (result.ok) {
        const s = result.outcome.solve;
        setSolveStatus(
          s.converged
            ? `Kernel edit accepted — solve converged in ${s.iterations} iterations (residual: ${s.max_residual >= 0 ? s.max_residual.toExponential(2) : "not computable"})`
            : `Kernel edit accepted — solve did not converge (residual: ${s.max_residual >= 0 ? s.max_residual.toExponential(2) : "not computable"})`,
        );
        setKernelDiagnostics({
          converged: s.converged,
          dof: s.dof,
          status: s.status,
          iterations: s.iterations,
          max_residual: s.max_residual,
          unsupported: result.unsupported,
          conflicts: s.conflicts,
          rank: s.rank,
          redundant_rows: s.redundant_rows,
          unsatisfied_constraints: s.unsatisfied_constraints,
        });
        // The edited document IS the solved document; mark it so the canvas's
        // onChange does not clear the fresh evidence as stale.
        solvedDocRef.current = result.doc;
      } else {
        setSolveStatus(`Kernel edit refused: ${result.message}`);
      }
      return result;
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
          <span
            data-testid="kernel-solve-status"
            style={{ fontSize: 11, color: solveStatus.includes("converged") ? "#00d4c8" : "#ff6b6b", fontFamily: "monospace" }}
          >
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
          initialDocument={currentSketch ?? undefined}
          onChange={handleSketchChange}
          onSolveRequest={handleSolveRequest}
          onEditRequest={handleEditRequest}
          kernelDiagnostics={kernelDiagnostics}
          visibleDatums={visibleDatums}
        />
        <DatumTree
          visible={visibleDatums}
          onToggleVisibility={toggleDatumVisibility}
        />
      </div>
    </div>
  );
}
