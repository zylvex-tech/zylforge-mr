import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { SketchProvider, useSketch } from "../../contexts/SketchContext";
import SketchScreen from "./SketchScreen";
import type { SketchDocument } from "./SketchCanvas";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

// A-26 + A-24 evidence at the screen level:
//  - a restored sketch in context is the document the canvas starts from
//    (initialDocument wiring),
//  - every canvas edit reaches the sketch context (onChange wiring), which is
//    what makes "sketch survives close/reopen" true for unsolved edits,
//  - Solve routes through the kernel's own solver and maps the result back.
// Wave-B reconciliation: the kernel's DOF/status diagnostics are displayed as
// AUTHORITATIVE evidence, distinct from the canvas's local heuristic preview,
// and are cleared on edits or solver failure — never fabricated.

afterEach(() => {
  cleanup();
  vi.mocked(invoke).mockReset();
});

const invokeMock = vi.mocked(invoke);

function seedDocument(points: number): SketchDocument {
  const doc: SketchDocument = {
    points: Array.from({ length: points }, (_, i) => ({
      id: `p${i + 1}`,
      x: i * 10,
      y: 0,
      fixed: false,
    })),
    segments: [],
    constraints: [],
    metadata: {
      created: "2026-09-24T00:00:00.000Z",
      modified: "2026-09-24T00:00:00.000Z",
      units: "mm",
      gridSize: 5,
    },
  };
  for (let i = 1; i < points; i += 1) {
    doc.segments.push({ id: `s${i}`, type: "line", p1: `p${i}`, p2: `p${i + 1}` });
  }
  return doc;
}

function kernelResult(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    converged: true,
    iterations: 3,
    max_residual: 1e-9,
    dof: 0,
    status: { status: "fully_constrained" },
    points: [
      { id: 0, x: 1, y: 2 },
      { id: 1, x: 11, y: 2 },
    ],
    ...overrides,
  });
}

function ContextProbe() {
  const { currentSketch } = useSketch();
  return (
    <div>
      <span data-testid="context-count">{currentSketch ? currentSketch.points.length : "none"}</span>
      <span data-testid="context-first-x">{currentSketch?.points[0]?.x ?? "none"}</span>
    </div>
  );
}

function renderScreen(points = 2) {
  return render(
    <SketchProvider initialSketch={seedDocument(points)}>
      <SketchScreen />
      <ContextProbe />
    </SketchProvider>,
  );
}

async function clickSolve() {
  fireEvent.click(screen.getByText(/^Solve$/));
  await waitFor(() => expect(invokeMock).toHaveBeenCalled());
}

describe("SketchScreen persistence wiring", () => {
  it("starts the canvas from the sketch restored into context", () => {
    renderScreen();
    expect(screen.getByText("Points: 2")).toBeTruthy();
    expect(screen.getByTestId("context-count").textContent).toBe("2");
  });

  it("carries every canvas edit into the sketch context, not only solves", () => {
    const { container } = renderScreen(0);
    expect(screen.getByTestId("context-count").textContent).toBe("0");
    fireEvent.click(screen.getByTitle("Point"));
    const canvas = container.querySelector("canvas");
    expect(canvas).toBeTruthy();
    fireEvent.mouseDown(canvas!, { clientX: 45, clientY: 15 });
    // onChange → context updated without any Solve press.
    expect(screen.getByText("Points: 1")).toBeTruthy();
    expect(screen.getByTestId("context-count").textContent).toBe("1");
    expect(screen.getByTestId("context-first-x").textContent).toBe("45");
  });

  it("routes Solve through the kernel solver and maps the solved points back", async () => {
    invokeMock.mockResolvedValue(kernelResult({}));
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-solve-status").textContent).toMatch(/converged in 3 iterations/),
    );
    expect(invokeMock).toHaveBeenCalledWith(
      "sketch_solve",
      expect.objectContaining({ inputJson: expect.any(String) }),
    );
    // The solved positions flowed through onChange into the context.
    await waitFor(() => expect(screen.getByTestId("context-first-x").textContent).toBe("1"));
  });

  it("reports a solver failure honestly and keeps the document unchanged", async () => {
    invokeMock.mockRejectedValue(new Error("solver unavailable"));
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-solve-status").textContent).toMatch(/solve failed/i),
    );
    // No solved document was written back.
    expect(screen.getByText("Points: 2")).toBeTruthy();
    expect(screen.getByTestId("context-first-x").textContent).toBe("0");
  });
});

// ── Phase 1: the canvas presents kernel evidence, never a fabricated state ──

describe("SketchScreen kernel solver evidence", () => {
  it("1. renders FULLY CONSTRAINED from a real kernel result", async () => {
    invokeMock.mockResolvedValue(kernelResult({}));
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe("FULLY CONSTRAINED"),
    );
  });

  it("2. renders UNDER CONSTRAINED with the exact kernel DOF", async () => {
    invokeMock.mockResolvedValue(
      kernelResult({ dof: 3, status: { status: "under_constrained", dof: 3 } }),
    );
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe(
        "UNDER CONSTRAINED — DOF: 3",
      ),
    );
  });

  it("3. renders CONFLICTING CONSTRAINTS when the kernel reports conflict", async () => {
    invokeMock.mockResolvedValue(
      kernelResult({ converged: false, dof: 0, status: { status: "conflicting" }, iterations: 200 }),
    );
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe(
        "CONFLICTING CONSTRAINTS",
      ),
    );
  });

  it("4. renders OVER CONSTRAINED when the kernel reports over-constraint", async () => {
    invokeMock.mockResolvedValue(
      kernelResult({ converged: false, dof: 0, status: { status: "over_constrained" }, iterations: 200 }),
    );
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe("OVER CONSTRAINED"),
    );
  });

  it("5. shows NO kernel evidence block before any solve ran", () => {
    renderScreen();
    expect(screen.queryByTestId("kernel-diagnostics")).toBeNull();
    expect(screen.queryByTestId("kernel-status-label")).toBeNull();
  });

  it("6. local preview diagnostics can never impersonate the kernel verdict", async () => {
    invokeMock.mockResolvedValue(
      kernelResult({ converged: false, dof: 0, status: { status: "conflicting" }, iterations: 200 }),
    );
    renderScreen();
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe(
        "CONFLICTING CONSTRAINTS",
      ),
    );
    // The local heuristic block, wherever it renders, always carries the
    // explicit "(local preview)" marker — it cannot present itself as the
    // authoritative kernel verdict.
    const localLabels = Array.from(document.querySelectorAll("span")).filter((el) =>
      /Constrained/.test(el.textContent ?? ""),
    );
    for (const el of localLabels) {
      if (el.closest("[data-testid='kernel-diagnostics']")) continue;
      expect(el.textContent).toContain("(local preview)");
    }
  });

  it("7. editing the sketch marks kernel evidence stale; re-solving refreshes it", async () => {
    const { container } = renderScreen();
    invokeMock.mockResolvedValueOnce(kernelResult({}));
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe("FULLY CONSTRAINED"),
    );

    // A user edit produces a NEW document — the evidence no longer describes
    // it, so the block must disappear rather than linger stale.
    fireEvent.click(screen.getByTitle("Point"));
    fireEvent.mouseDown(container.querySelector("canvas")!, { clientX: 60, clientY: 40 });
    await waitFor(() => expect(screen.queryByTestId("kernel-diagnostics")).toBeNull());

    // Re-solving with different kernel output shows the NEW verdict.
    invokeMock.mockResolvedValueOnce(
      kernelResult({ dof: 2, status: { status: "under_constrained", dof: 2 } }),
    );
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe(
        "UNDER CONSTRAINED — DOF: 2",
      ),
    );
  });

  it("8. a solver failure clears prior kernel evidence", async () => {
    renderScreen();
    invokeMock.mockResolvedValueOnce(kernelResult({}));
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe("FULLY CONSTRAINED"),
    );

    invokeMock.mockRejectedValueOnce(new Error("solver unavailable"));
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-solve-status").textContent).toMatch(/solve failed/i),
    );
    // The stale FULLY CONSTRAINED verdict must not survive a failed solve.
    expect(screen.queryByTestId("kernel-diagnostics")).toBeNull();
  });

  it("9. unsupported entities demote the verdict to PARTIAL", async () => {
    // Seed a document with an arc so the conversion bridge reports it.
    const doc = seedDocument(2);
    doc.segments.push({
      id: "a1",
      type: "arc",
      center: "p1",
      start: "p1",
      end: "p2",
      clockwise: false,
    });
    invokeMock.mockResolvedValue(kernelResult({}));
    render(
      <SketchProvider initialSketch={doc}>
        <SketchScreen />
      </SketchProvider>,
    );
    await clickSolve();
    await waitFor(() =>
      expect(screen.getByTestId("kernel-status-label").textContent).toBe(
        "PARTIAL — UNSUPPORTED KERNEL GEOMETRY",
      ),
    );
    expect(screen.getByTestId("kernel-unsupported-list").textContent).toContain("a1");
  });
});
