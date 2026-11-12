import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ToolCallCard from "./ToolCallCard";

// The card is the native approval surface: it must plan (Stage A, no token),
// then wait for an explicit human decision that is executed NATIVELY
// (Stage B), and only then execute the authorized plan (Stage C).
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const PLAN_A = JSON.stringify({
  plan_id: "plan-a",
  request: "create a 100x50x20 box",
  operation: { op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 },
  summary: "Create an axis-aligned box, 100×50×20 mm (origin-anchored).",
  provenance: "Dimensions parsed deterministically from the request text by the kernel planner.",
  source_intent_hash: "a".repeat(64),
  geometry_params_hash: "b".repeat(64),
  approval_token: null,
});

const APPROVED_A = JSON.stringify({
  ...JSON.parse(PLAN_A),
  approval_token: {
    plan_id: "plan-a",
    source_intent_hash: "a".repeat(64),
    geometry_params_hash: "b".repeat(64),
    timestamp: 1000,
    expiration: 1900,
    signature: "c".repeat(64),
  },
});

const SHAPE = JSON.stringify({
  source_file: "kernel.step",
  volume_mm3: 60000,
  area_mm2: 13000,
  center_mm: [0, 0, 0],
  bounding_box_mm: [0, 0, 0, 100, 50, 20],
  is_valid: true,
  is_watertight: true,
  face_count: 6,
  edge_count: 12,
  faces: [{ id: 1, edge_ids: [1, 2, 3, 4] }],
  edges: [{ id: 1, start_mm: [0, 0, 0], end_mm: [1, 0, 0], is_closed: false, length_mm: 1 }],
  topology: {
    edge_incidence_checked: true,
    boundary_edge_count: 0,
    non_manifold_edge_count: 0,
    invalid_reference_count: 0,
    closed_shell: true,
    orientation_consistency: "consistent",
  },
  mesh: {
    schema_version: 1,
    vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
    normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1]],
    indices: [0, 1, 2],
    face_ids: [1],
    edges: [{ id: 1, points_mm: [[0, 0, 0], [1, 0, 0]] }],
    bounds_mm: [0, 0, 0, 1, 1, 0],
  },
});

const BOX_TOOL_CALL = {
  name: "create_primitive_box",
  arguments: '{"dx_mm":100,"dy_mm":50,"dz_mm":20}',
};

function commandCalls(cmd: string): unknown[][] {
  return vi.mocked(invoke).mock.calls.filter(([name]) => name === cmd);
}

function mockNative(): void {
  vi.mocked(invoke).mockImplementation((cmd: string) => {
    switch (cmd) {
      case "plan_geometry_operation":
      case "plan_modelling_operation":
        return Promise.resolve(PLAN_A);
      case "approve_operation_plan":
        return Promise.resolve(APPROVED_A);
      case "reject_operation_plan":
        return Promise.resolve(
          JSON.stringify({ plan_id: "plan-a", state: "rejected" }),
        );
      case "execute_geometry_operation":
        return Promise.resolve(SHAPE);
      default:
        return Promise.reject(new Error(`unexpected command ${cmd}`));
    }
  });
}

const tauriWindow = window as unknown as { __TAURI_INTERNALS__?: unknown };

beforeEach(() => {
  tauriWindow.__TAURI_INTERNALS__ = {};
  mockNative();
});

afterEach(() => {
  delete tauriWindow.__TAURI_INTERNALS__;
  cleanup();
  vi.clearAllMocks();
});

describe("ToolCallCard — two-stage native approval lifecycle", () => {
  it("plans natively on mount and executes nothing before a human decision", async () => {
    render(<ToolCallCard toolCall={BOX_TOOL_CALL} />);

    await waitFor(() => expect(screen.getByTestId("pending-plan")).toBeTruthy());
    // Stage A happened — and only Stage A.
    expect(commandCalls("plan_geometry_operation")).toHaveLength(1);
    expect(commandCalls("approve_operation_plan")).toHaveLength(0);
    expect(commandCalls("execute_geometry_operation")).toHaveLength(0);
    // The review surface shows the KERNEL's own plan, with no token claimed.
    expect(screen.getByTestId("plan-summary").textContent).toContain("100×50×20");
    expect(screen.getByTestId("pending-plan").textContent).toContain("awaiting your decision");
    expect(screen.getByTestId("approve")).toHaveProperty("disabled", false);
    expect(screen.getByTestId("reject")).toHaveProperty("disabled", false);
    expect(screen.queryByTestId("built")).toBeNull();
  });

  it("Approve calls the native approval route first, then executes that exact plan", async () => {
    render(<ToolCallCard toolCall={BOX_TOOL_CALL} />);
    await waitFor(() => expect(screen.getByTestId("approve")).toHaveProperty("disabled", false));

    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    // The human decision went through the NATIVE route…
    const approvals = commandCalls("approve_operation_plan");
    expect(approvals).toHaveLength(1);
    expect(approvals[0][1]).toEqual({ planId: "plan-a" });
    // …and execution happened only afterwards, carrying the issued authorization.
    const executions = commandCalls("execute_geometry_operation");
    expect(executions).toHaveLength(1);
    const approved = (executions[0][1] as { approved: Record<string, unknown> }).approved;
    expect(approved.plan_id).toBe("plan-a");
    expect(approved.approval_token).toMatchObject({ signature: "c".repeat(64) });
    const approveIndex = vi
      .mocked(invoke)
      .mock.calls.findIndex(([name]) => name === "approve_operation_plan");
    const executeIndex = vi
      .mocked(invoke)
      .mock.calls.findIndex(([name]) => name === "execute_geometry_operation");
    expect(approveIndex).toBeLessThan(executeIndex);

    expect(screen.getByTestId("built").textContent).toContain("60000");
    expect(screen.getByTestId("approve")).toHaveProperty("disabled", true);
    expect(screen.getByTestId("reject")).toHaveProperty("disabled", true);
  });

  it("Reject calls the native rejection route and leaves the proposal terminal", async () => {
    render(<ToolCallCard toolCall={BOX_TOOL_CALL} />);
    await waitFor(() => expect(screen.getByTestId("reject")).toHaveProperty("disabled", false));

    fireEvent.click(screen.getByTestId("reject"));
    await waitFor(() => expect(screen.getByTestId("rejected")).toBeTruthy());

    const rejections = commandCalls("reject_operation_plan");
    expect(rejections).toHaveLength(1);
    expect(rejections[0][1]).toEqual({ planId: "plan-a" });
    // A rejected proposal is never approved and never executed.
    expect(commandCalls("approve_operation_plan")).toHaveLength(0);
    expect(commandCalls("execute_geometry_operation")).toHaveLength(0);
    expect(screen.getByTestId("approve")).toHaveProperty("disabled", true);
    expect(screen.getByTestId("reject")).toHaveProperty("disabled", true);
    expect(screen.getByTestId("rejected").textContent).toContain("terminal");
  });

  it("double-clicking Approve submits exactly one approval and one execution", async () => {
    render(<ToolCallCard toolCall={BOX_TOOL_CALL} />);
    await waitFor(() => expect(screen.getByTestId("approve")).toHaveProperty("disabled", false));

    const approve = screen.getByTestId("approve");
    fireEvent.click(approve);
    fireEvent.click(approve);
    fireEvent.click(approve);

    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());
    expect(commandCalls("approve_operation_plan")).toHaveLength(1);
    expect(commandCalls("execute_geometry_operation")).toHaveLength(1);
  });

  it("an unsupported tool call is surfaced honestly instead of silently vanishing", async () => {
    render(<ToolCallCard toolCall={{ name: "make_coffee", arguments: '{"shots":2}' }} />);

    await waitFor(() => expect(screen.getByTestId("unsupported")).toBeTruthy());
    const text = screen.getByTestId("unsupported").textContent ?? "";
    expect(text).toContain("make_coffee");
    expect(text).toContain("cannot be approved or executed");
    // Nothing was planned, approved or executed for a tool this build cannot run.
    expect(vi.mocked(invoke)).not.toHaveBeenCalled();
    expect(screen.getByTestId("approve")).toHaveProperty("disabled", true);
  });

  it("a modelling tool call is planned through plan_modelling_operation with its op tag", async () => {
    render(
      <ToolCallCard
        toolCall={{ name: "extrude_profile", arguments: '{"vector_mm":[0,0,10],"points_mm":[[0,0,0],[10,0,0],[10,10,0],[0,10,0]]}' }}
      />,
    );

    await waitFor(() => expect(commandCalls("plan_modelling_operation")).toHaveLength(1));
    const args = commandCalls("plan_modelling_operation")[0][1] as {
      operation: Record<string, unknown>;
    };
    expect(args.operation.op).toBe("extrude_profile");
    expect(commandCalls("plan_geometry_operation")).toHaveLength(0);
    // Still nothing executed: planning is not approval.
    expect(commandCalls("execute_geometry_operation")).toHaveLength(0);
  });

  it("a failed native approval is reported honestly and nothing is executed", async () => {
    vi.mocked(invoke).mockImplementation((cmd: string) => {
      if (cmd === "plan_geometry_operation") return Promise.resolve(PLAN_A);
      if (cmd === "approve_operation_plan") {
        return Promise.reject(new Error("PLAN_EXPIRED: the review window for this plan has closed"));
      }
      return Promise.reject(new Error(`unexpected command ${cmd}`));
    });
    render(<ToolCallCard toolCall={BOX_TOOL_CALL} />);
    await waitFor(() => expect(screen.getByTestId("approve")).toHaveProperty("disabled", false));

    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("failed")).toBeTruthy());

    const text = screen.getByTestId("failed").textContent ?? "";
    expect(text).toContain("Native approval refused");
    expect(text).toContain("PLAN_EXPIRED");
    expect(commandCalls("execute_geometry_operation")).toHaveLength(0);
    expect(screen.queryByTestId("built")).toBeNull();
  });
});
