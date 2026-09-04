import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const invokeState = vi.hoisted(() => ({
  // `measure_constraints` returns a JSON string EvaluationSet in production.
  invoke: vi.fn((cmd: string, _args?: Record<string, unknown>) => {
    if (cmd === "measure_constraints") {
      return Promise.resolve(
        JSON.stringify({
          overall: "UNKNOWN",
          evaluations: [
            {
              constraint_id: "typed-1",
              constraint_type: "manufacturing",
              status: "UNKNOWN",
              evidence: ["no engineering fact for quantity Mass"],
              reason: "Missing engineering fact for Mass",
            },
          ],
          evidence: ["no engineering fact for quantity Mass"],
        }),
      );
    }
    return Promise.reject(new Error(`unexpected cmd ${cmd}`));
  }),
}));

vi.mock("react-router-dom", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: (cmd: string, args?: Record<string, unknown>) => invokeState.invoke(cmd, args),
}));
vi.mock("../../domain/ai/runtime", () => ({
  isTauriRuntime: vi.fn(() => true),
  invokeCommand: (cmd: string, args?: Record<string, unknown>) => invokeState.invoke(cmd, args),
}));

import ConstraintEvaluationScreen from "./ConstraintEvaluationScreen";

describe("ConstraintEvaluationScreen", () => {
  afterEach(() => {
    cleanup();
    invokeState.invoke.mockClear();
  });

  it("renders typed constraint authoring and adds a constraint", () => {
    render(<ConstraintEvaluationScreen />);
    expect(screen.getByRole("heading", { name: "Constraint Evaluation" })).toBeTruthy();
    // Default draft: mass < 500 g. Add it.
    fireEvent.click(screen.getByRole("button", { name: "Add constraint" }));
    expect(screen.getByText("mass < 500 g")).toBeTruthy();
    expect(screen.getByText("manufacturing")).toBeTruthy();
  });

  it("runs a real evaluation and renders the kernel UNKNOWN verdict honestly", async () => {
    render(<ConstraintEvaluationScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Add constraint" }));
    const run = screen.getByRole("button", { name: "Run evaluation" }) as HTMLButtonElement;
    expect(run.disabled).toBe(false);
    fireEvent.click(run);
    await waitFor(() => {
      expect(invokeState.invoke).toHaveBeenCalledWith(
        "measure_constraints",
        expect.objectContaining({
          constraints: [
            expect.objectContaining({
              constraint_type: "manufacturing",
              expression: "mass < 500 g",
              validated: true,
            }),
          ],
        }),
      );
    });
    // UNKNOWN must be surfaced as UNKNOWN with its meaning — never as a pass.
    expect(
      (await screen.findAllByText(/insufficient evidence for a deterministic conclusion/i)).length,
    ).toBeGreaterThan(0);
    // The overall verdict region carries the UNKNOWN chip.
    expect(screen.getAllByText(/UNKNOWN/).length).toBeGreaterThan(0);
  });

  it("shows an honest empty state before any evaluation", () => {
    render(<ConstraintEvaluationScreen />);
    expect(screen.getByText(/Run an evaluation to see the deterministic verdict/)).toBeTruthy();
  });

  it("offers surface_area as an authorable quantity with its mm2 canonical unit", () => {
    render(<ConstraintEvaluationScreen />);
    // The quantity selector mirrors the kernel grammar: Surface area → mm2.
    expect(screen.getByRole("option", { name: "Surface area (mm2)" })).toBeTruthy();
    fireEvent.change(screen.getByRole("combobox", { name: "Constraint quantity" }), {
      target: { value: "surface_area" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add constraint" }));
    // The composed expression is the kernel grammar the evaluator re-parses.
    expect(screen.getByText("surface_area < 500 mm2")).toBeTruthy();
    expect(screen.getByText("dimensional")).toBeTruthy();
  });
});
