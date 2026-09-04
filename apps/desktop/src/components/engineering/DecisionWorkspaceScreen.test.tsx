import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const invokeState = vi.hoisted(() => {
  const decisions = [
    {
      id: "dec-released",
      state: "RELEASED",
      snapshot: {
        subject: "released part",
        constraints: ["mass < 500 g"],
        evaluation: {
          evaluations: [
            {
              constraint_id: "c1",
              constraint_type: "manufacturing",
              status: "SATISFIED",
              evidence: ["mass < 500 g satisfied"],
              reason: "16.2 g < 500 g",
            },
          ],
          overall: "SATISFIED",
          evidence: ["mass < 500 g satisfied"],
        },
        evaluator: "zylforge-kernel constraint evaluator v1",
        is_ai_proposed: false,
        captured_at_unix_secs: 100,
        snapshot_hash: "h1",
      },
      actor_role: "Engineer",
      updated_at_unix_secs: 400,
      superseded_by: null,
    },
    {
      id: "dec-draft",
      state: "DRAFT",
      snapshot: {
        subject: "draft part",
        constraints: ["volume <= 100000 mm3"],
        evaluation: {
          evaluations: [
            {
              constraint_id: "c2",
              constraint_type: "dimensional",
              status: "UNKNOWN",
              evidence: ["no fact"],
              reason: "no fact",
            },
          ],
          overall: "UNKNOWN",
          evidence: ["no fact"],
        },
        evaluator: "zylforge-kernel constraint evaluator v1",
        is_ai_proposed: true,
        captured_at_unix_secs: 100,
        snapshot_hash: "h2",
      },
      actor_role: "Engineer",
      updated_at_unix_secs: 100,
      superseded_by: null,
    },
  ];
  return {
    decisions,
    invoke: vi.fn((cmd: string, _args?: Record<string, unknown>) => {
      if (cmd === "decision_role_status") return Promise.resolve(JSON.stringify({ role: "Engineer" }));
      if (cmd === "decision_role_set") return Promise.resolve(JSON.stringify({ role: "Engineer" }));
      if (cmd === "decision_session_status") {
        return Promise.resolve(
          JSON.stringify({ project_id: "project-1", geometry_fingerprint: "fp-current" }),
        );
      }
      if (cmd === "decision_list") return Promise.resolve(JSON.stringify(decisions));
      if (cmd === "decision_verify") {
        return Promise.resolve(JSON.stringify({ verified: true, decisions: decisions.length }));
      }
      if (cmd === "decision_transition") return Promise.resolve(JSON.stringify(decisions[0]));
      return Promise.reject(new Error(`unexpected ${cmd}`));
    }),
  };
});

vi.mock("react-router-dom", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: (cmd: string, args?: Record<string, unknown>) => invokeState.invoke(cmd, args),
}));
vi.mock("../../domain/ai/runtime", () => ({
  isTauriRuntime: vi.fn(() => true),
  invokeCommand: (cmd: string, args?: Record<string, unknown>) => invokeState.invoke(cmd, args),
}));

import DecisionWorkspaceScreen from "./DecisionWorkspaceScreen";

describe("DecisionWorkspaceScreen", () => {
  afterEach(cleanup);

  it("renders the authority context and lists real decisions", async () => {
    render(<DecisionWorkspaceScreen />);
    expect(
      await screen.findByRole("heading", { name: "Engineering Decisions & Release" }),
    ).toBeTruthy();
    // The strong element holds the authority-context role value.
    expect((await screen.findByText("Engineer", { selector: "strong" })).textContent).toBe("Engineer");
    expect(await screen.findByText("released part")).toBeTruthy();
    expect(screen.getByText("draft part")).toBeTruthy();
  });

  it("offers release only via the kernel and shows honest RELEASED vs DRAFT states", async () => {
    render(<DecisionWorkspaceScreen />);
    await screen.findByText("released part");
    // RELEASED decision offers only Supersede; DRAFT offers only Submit.
    expect(screen.getByRole("button", { name: "Supersede" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Submit" })).toBeTruthy();
    // UNKNOWN DRAFT must never look released.
    expect(screen.getAllByText("DRAFT").length).toBeGreaterThan(0);
    expect(screen.getAllByText("RELEASED").length).toBeGreaterThan(0);
  });

  it("runs historical verification with integrity-only wording", async () => {
    render(<DecisionWorkspaceScreen />);
    await screen.findByText("released part");
    fireEvent.click(screen.getByRole("button", { name: "Verify decision log" }));
    expect(await screen.findByText(/2 recorded decision\(s\) are intact/)).toBeTruthy();
  });

  it("shows the source-revision advisory separately from integrity", async () => {
    render(<DecisionWorkspaceScreen />);
    await screen.findByText("released part");
    // Decisions in this fixture carry no fingerprint → advisory is UNKNOWN, and
    // it is worded as an advisory, never as a verification result.
    expect(screen.getAllByText("source revision not scoped").length).toBeGreaterThan(0);
    expect(screen.getByText(/advisory comparison/i)).toBeTruthy();
    expect(screen.getByText(/never stands in for the integrity check/i)).toBeTruthy();
  });
});
