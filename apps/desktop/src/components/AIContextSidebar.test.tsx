import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-router-dom", () => ({ useLocation: () => ({ pathname: "/app/engineering/workbench" }) }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(() => Promise.reject(new Error("preview"))) }));
// Mock the AI store modules so the component renders without native deps.
vi.mock("../domain/ai/chatStore", () => ({
  useChatStore: vi.fn(() => ({
    messages: [],
    streaming: false,
    provider: null,
    model: null,
    lastSendError: null,
    sendStreaming: vi.fn(),
    setProvider: vi.fn(),
    setModel: vi.fn(),
  })),
}));
vi.mock("../domain/ai/providerConfig", () => ({
  useProviderConfigStore: vi.fn(() => ({
    configs: [],
    report: null,
    reportStatus: "checking",
    credentialStatuses: {},
    refresh: vi.fn(),
  })),
  credentialStatusLabel: (s: string) => s,
}));
vi.mock("../domain/ai/markdown", () => ({ renderMarkdownSafe: vi.fn((s: string) => s) }));

import AIContextSidebar from "./AIContextSidebar";
import { useChatStore } from "../domain/ai/chatStore";
import { shortHash, useViewportStore } from "../store/useViewportStore";
import { useLoadedShape } from "../domain/loadedShapeStore";
import type { ShapeResult } from "./engineering/geometry-contract";

describe("AIContextSidebar", () => {
  afterEach(cleanup);
  it("shows the copilot heading and a collapsed-accessible control", async () => {
    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    expect(screen.getByText("Engineering Copilot")).toBeTruthy();
    // P2-7: with no speech capability report, the dead "Unavailable" voice
    // block is hidden rather than permanently denigrating the sidebar.
    expect(screen.queryByText("Voice input requires a configured speech provider.")).toBeNull();
    expect((screen.getByRole("button", { name: "Ask about this" }) as HTMLButtonElement).disabled).toBe(false);
  });
  it("disables the Send button when no provider is configured", () => {
    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    const composer = screen.getByRole("textbox", { name: "Message ZylForge AI" });
    fireEvent.change(composer, { target: { value: "What is selected?" } });
    const sendBtn = screen.getByRole("button", { name: "Send" });
    // Send is disabled because no provider is active (active = null).
    expect((sendBtn as HTMLButtonElement).disabled).toBe(true);
  });
  it("can render as a compact collapsed control", () => {
    render(<AIContextSidebar collapsed onToggle={() => undefined} />);
    expect(screen.getByRole("button", { name: "Open AI context sidebar" })).toBeTruthy();
  });
});

// P1-2 regression guard: the "Current context" rows were hard-coded lies
// ("Local engineering workspace" / "None selected" / "Awaiting model"). They
// must now read the workspace provider, the shared viewport-selection slot,
// and the kernel-measured loaded shape.
describe("AIContextSidebar — P1-2 real context rows", () => {
  afterEach(() => {
    cleanup();
    useViewportStore.getState().setSelection(null);
    useLoadedShape.getState().setShape(null);
  });

  function renderSidebar() {
    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    return document.body.textContent ?? "";
  }

  it("never renders the old hard-coded context strings", () => {
    const text = renderSidebar();
    expect(text).not.toContain("Local engineering workspace");
    expect(text).not.toContain("None selected");
    expect(text).not.toContain("Awaiting model");
    // Honest fallbacks instead: no provider in this isolated render…
    expect(text).toContain("Unknown — no workspace provider");
    expect(text).toContain("No model loaded");
    expect(screen.getByText("None")).toBeTruthy(); // …empty selection slot…
  });

  it("reflects the live viewport selection written by the viewports", () => {
    useViewportStore.getState().setSelection({ kind: "face", id: "18446744073709551" });
    let text = renderSidebar();
    expect(text).toContain("Face");
    expect(text).toContain(shortHash("18446744073709551", 8));

    cleanup();
    useViewportStore.getState().setSelection({ kind: "edge", id: "77" });
    text = renderSidebar();
    expect(text).toContain("Edge");
    expect(text).toContain(shortHash("77", 8));
  });

  it("shows measured validation from the loaded shape (validity + watertightness)", () => {
    useLoadedShape.getState().setShape({
      source_file: "bracket.step",
      volume_mm3: 6000,
      area_mm2: 2400,
      center_mm: [0, 0, 0],
      bounding_box_mm: [0, 0, 0, 10, 10, 10],
      is_valid: true,
      is_watertight: false,
      face_count: 8,
      edge_count: 18,
      faces: [],
      edges: [],
      mesh: {
        schema_version: 1,
        vertices: [],
        normals: [],
        indices: [],
        face_ids: [],
        edges: [],
        bounds_mm: [0, 0, 0, 10, 10, 10],
      },
      topology: {
        edge_incidence_checked: true,
        boundary_edge_count: 1,
        non_manifold_edge_count: 0,
        invalid_reference_count: 0,
        closed_shell: false,
        orientation_consistency: "consistent",
      },
    } as ShapeResult);
    const text = renderSidebar();
    expect(text).toContain("8 faces");
    expect(text).toContain("valid");
    expect(text).toContain("NOT watertight");
  });
});

// D-19 regression guard: the copilot's tool-call proposal text says "approve
// it below" — the sidebar MUST render the approval card (the same ToolCallCard
// the AI Engineer route uses), otherwise the promise has no control to click
// and users improvise approvals by typing "approved" into chat.
describe("AIContextSidebar — D-19 tool-call approval surface", () => {
  // The approval card plans through the native IPC door, which refuses to run
  // outside the Tauri runtime — pretend we ARE the desktop app for these tests.
  const tauriWindow = window as unknown as { __TAURI_INTERNALS__?: unknown };
  beforeEach(() => {
    tauriWindow.__TAURI_INTERNALS__ = {};
  });
  afterEach(() => {
    delete tauriWindow.__TAURI_INTERNALS__;
    cleanup();
  });

  it("renders the approval card with a build control under a tool-call proposal", async () => {
    // The card plans natively on mount (Stage A: no token) — return a real,
    // unapproved plan so the review controls are live.
    vi.mocked(invoke).mockImplementation((cmd: string) =>
      cmd === "plan_geometry_operation"
        ? Promise.resolve(
            JSON.stringify({
              plan_id: "plan-cyl-1",
              operation: { op: "create_cylinder", r_mm: 20, h_mm: 30 },
              summary: "Create a cylinder, radius 20 mm, height 30 mm, on the Z axis.",
              provenance:
                "Dimensions parsed deterministically from the request text by the kernel planner.",
              request: "create a cylinder with radius 20 mm and height 30 mm",
              source_intent_hash: "a".repeat(64),
              geometry_params_hash: "b".repeat(64),
              approval_token: null,
            }),
          )
        : Promise.reject(new Error("preview")),
    );
    vi.mocked(useChatStore).mockReturnValueOnce({
      messages: [
        { id: "u1", role: "user", content: "build a cylinder for the crank", timestamp: 1 },
        {
          id: "a1",
          role: "assistant",
          content:
            "The AI proposed a cylinder: radius 20 mm x height 30 mm. Nothing was built yet - approve it below to create real geometry in the viewport. Tool call: create_primitive_cylinder({\"r_mm\":20,\"h_mm\":30,\"units\":\"mm\"})",
          timestamp: 2,
          kind: "notice",
          toolCall: { name: "create_primitive_cylinder", arguments: '{"r_mm":20,"h_mm":30,"units":"mm"}' },
        },
      ],
      streaming: false,
      provider: null,
      model: null,
      lastSendError: null,
      sendStreaming: vi.fn(),
      setProvider: vi.fn(),
      setModel: vi.fn(),
    } as unknown as ReturnType<typeof useChatStore>);

    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);

    // The proposal promise is on screen…
    expect(screen.getByText(/approve it below/)).toBeTruthy();
    // …and so is the control that fulfils it: an APPROVE (not an auto-build)
    // plus an explicit Reject, both enabled only once the native plan exists.
    expect(screen.getByText("Tool call: create_primitive_cylinder")).toBeTruthy();
    expect(screen.getByText(/create a cylinder with radius 20 mm and height 30 mm/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Approve & build" })).toHaveProperty(
        "disabled",
        false,
      ),
    );
    expect(screen.getByRole("button", { name: "Reject" })).toHaveProperty("disabled", false);
    // Planning alone must never execute anything.
    expect(vi.mocked(invoke)).not.toHaveBeenCalledWith(
      "execute_geometry_operation",
      expect.anything(),
    );
    expect(vi.mocked(invoke)).not.toHaveBeenCalledWith(
      "approve_operation_plan",
      expect.anything(),
    );
  });

  it("shows no approval control for a plain assistant message without a tool call", () => {
    vi.mocked(useChatStore).mockReturnValueOnce({
      messages: [
        {
          id: "a2",
          role: "assistant",
          content: "The main journal diameter is 56 mm.",
          timestamp: 3,
        },
      ],
      streaming: false,
      provider: null,
      model: null,
      lastSendError: null,
      sendStreaming: vi.fn(),
      setProvider: vi.fn(),
      setModel: vi.fn(),
    } as unknown as ReturnType<typeof useChatStore>);

    render(<AIContextSidebar collapsed={false} onToggle={() => undefined} />);
    expect(screen.queryByRole("button", { name: "Approve & build" })).toBeNull();
    expect(screen.queryByTestId("approve")).toBeNull();
  });
});