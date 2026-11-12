import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SketchProvider } from "../../contexts/SketchContext";
import { useViewportStore } from "../../store/useViewportStore";
import type { ShapeResult } from "./geometry-contract";
import ModellingPanel from "./ModellingPanel";

// The approval gate is what these tests are really about: no geometry may be built
// without the user first seeing the KERNEL's summary and pressing approve.

const PLAN = JSON.stringify({
  plan_id: "plan-1",
  request: "modelling operation authored in the workspace",
  operation: { op: "extrude_profile" },
  summary: "Extrude a closed 4-point profile 10 mm along (0, 0, 10). Expected volume 60000 mm³",
  provenance: "Parameters resolved deterministically from the persisted feature document",
  approval_token: null,
});

// What the NATIVE approval command returns for that same plan: identical plan,
// plus the execution authorization bound to it (Stage B).
const APPROVED = JSON.stringify({
  plan_id: "plan-1",
  request: "modelling operation authored in the workspace",
  operation: { op: "extrude_profile" },
  summary: "Extrude a closed 4-point profile 10 mm along (0, 0, 10). Expected volume 60000 mm³",
  provenance: "Parameters resolved deterministically from the persisted feature document",
  approval_token: {
    plan_id: "plan-1",
    source_intent_hash: "a".repeat(64),
    geometry_params_hash: "b".repeat(64),
    timestamp: 1000,
    expiration: 1900,
    signature: "deadbeef",
  },
});

const BUILT = JSON.stringify({ volume_mm3: 60000, is_watertight: true });

afterEach(cleanup);

const AUTHORING = JSON.stringify({
  feature_id: "f-x",
  origin: "ai_proposed_edited",
  model_fingerprint: "a".repeat(64),
  summary: { total_features: 1, human_authored: 0, ai_accepted: 0, ai_edited: 1 },
});

describe("ModellingPanel — provenance capture (N3)", () => {
  function authorCalls(invoke: ReturnType<typeof vi.fn>): Array<Record<string, unknown>> {
    return invoke.mock.calls
      .filter(([cmd]) => cmd === "author_model_feature")
      .map(([, args]) => (args as { request: Record<string, unknown> }).request);
  }

  it("records human-authored by default, with no declaration needed", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());
    const requests = authorCalls(invoke);
    expect(requests).toHaveLength(1);
    expect(requests[0].ai_proposed).toBe(false);
    expect(requests[0].student_modified).toBe(false);
  });

  it("sends ai_proposed+student_modified when the student edited a proposal", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("ai-proposed"));
    fireEvent.click(screen.getByTestId("student-modified"));
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());
    const requests = authorCalls(invoke);
    expect(requests[0].ai_proposed).toBe(true);
    expect(requests[0].student_modified).toBe(true);
  });

  it("tells the student what will be recorded before they build", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={vi.fn()} />
      </SketchProvider>
    );
    expect(screen.getByTestId("origin-note").textContent).toContain("student-authored");

    fireEvent.click(screen.getByTestId("ai-proposed"));
    expect(screen.getByTestId("origin-note").textContent).toContain("accepted unchanged");

    fireEvent.click(screen.getByTestId("student-modified"));
    expect(screen.getByTestId("origin-note").textContent).toContain("then edited by you");
  });

  it("unchecking the assistant clears the edited flag and hides it, since nothing was proposed", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={vi.fn()} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("ai-proposed"));
    // The edit declaration only exists while a proposal exists.
    expect(screen.getByTestId("student-modified")).toBeTruthy();
    fireEvent.click(screen.getByTestId("student-modified"));
    // Unchecking the assistant withdraws the proposal, so the edit declaration goes
    // with it — there is nothing the student could have edited.
    fireEvent.click(screen.getByTestId("ai-proposed"));

    expect(screen.queryByTestId("student-modified")).toBeNull();
    expect(screen.getByTestId("origin-note").textContent).toContain("student-authored");
  });

  it("shows the running tally from the kernel's own response", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("ai-proposed"));
    fireEvent.click(screen.getByTestId("student-modified"));
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("model-tally")).toBeTruthy());
    const tally = screen.getByTestId("model-tally").textContent ?? "";
    expect(tally).toContain("0 student-authored");
    expect(tally).toContain("1 AI-edited");
    expect(tally).toContain("1 total");
  });

  /// A build whose authorship could not be recorded is a HOLE in the integrity
  /// record, not a success. It must read as a failure even though geometry exists.
  it("treats a failed authoring write as a failure, with the geometry caveat stated", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockRejectedValueOnce(new Error("AUTHOR_REQUEST_INVALID"));
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("failure")).toBeTruthy());
    const text = screen.getByTestId("failure").textContent ?? "";
    expect(text).toContain("was built");
    expect(text).toContain("recording its authorship failed");
    expect(screen.queryByTestId("built")).toBeNull();
  });

  it("resets the authorship declaration after a recorded build", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("ai-proposed"));
    fireEvent.click(screen.getByTestId("student-modified"));
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    expect((screen.getByTestId("ai-proposed") as HTMLInputElement).checked).toBe(false);
    expect(screen.getByTestId("origin-note").textContent).toContain("student-authored");
  });
});

describe("ModellingPanel — approval gate", () => {
  it("never executes without an explicit approval", async () => {
    const invoke = vi.fn().mockResolvedValue(PLAN);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approval")).toBeTruthy());

    // The planning call was made — not execution.
    expect(invoke).toHaveBeenCalledWith("plan_modelling_operation", expect.anything());
    expect(invoke).not.toHaveBeenCalledWith("execute_geometry_operation", expect.anything());
  });

  it("shows the kernel's own summary for approval, not a renderer-composed one", async () => {
    const invoke = vi.fn().mockResolvedValue(PLAN);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() =>
      expect(screen.getByTestId("plan-summary").textContent).toContain("Expected volume 60000 mm³"),
    );
  });

  it("executes only after approve, passing the plan back verbatim", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValue(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());
    // The human decision went through the NATIVE approval route first…
    const approvals = invoke.mock.calls.filter(([cmd]) => cmd === "approve_operation_plan");
    expect(approvals).toHaveLength(1);
    expect(approvals[0][1]).toEqual({ planId: "plan-1" });
    const executions = invoke.mock.calls.filter(([cmd]) => cmd === "execute_geometry_operation");
    expect(executions).toHaveLength(1);
    const [cmd, args] = executions[0];
    expect(cmd).toBe("execute_geometry_operation");
    const approved = (args as { approved: Record<string, unknown> }).approved;
    expect(approved.plan_id).toBe("plan-1");
    expect(approved.approval_token).toEqual({
      plan_id: "plan-1",
      source_intent_hash: "a".repeat(64),
      geometry_params_hash: "b".repeat(64),
      timestamp: 1000,
      expiration: 1900,
      signature: "deadbeef",
    });
    expect(screen.getByTestId("built").textContent).toContain("60000");
  });

  it("refuses a plan the kernel did not resolve, rather than offering it for approval", async () => {
    const incomplete = JSON.stringify({ plan_id: "p", summary: "something", provenance: "" });
    const invoke = vi.fn().mockResolvedValue(incomplete);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("no operation to approve"),
    );
    expect(screen.queryByTestId("approve")).toBeNull();
  });

  // STAGE A: planning must NOT authorize. A proposal with `approval_token: null`
  // is exactly what the native planner returns, and it is what the user reviews.
  it("offers a Stage-A plan that carries no approval token (planning never authorizes)", async () => {
    const stageA = JSON.stringify({
      plan_id: "plan-stage-a",
      request: "modelling operation authored in the workspace",
      operation: { op: "extrude_profile" },
      summary: "Extrude a closed 4-point profile 10 mm along (0, 0, 10). Expected volume 60000 mm³",
      provenance: "Parameters resolved deterministically from the persisted feature document",
      source_intent_hash: "a".repeat(64),
      geometry_params_hash: "b".repeat(64),
      approval_token: null,
    });
    const invoke = vi.fn().mockResolvedValueOnce('["Extrude"]').mockResolvedValueOnce(stageA);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    // The proposal is shown — and NOTHING has executed or been approved yet.
    expect(invoke).not.toHaveBeenCalledWith("execute_geometry_operation", expect.anything());
    expect(invoke).not.toHaveBeenCalledWith("approve_operation_plan", expect.anything());
  });

  it("surfaces the kernel's refusal verbatim instead of a generic message", async () => {
    const invoke = vi
      .fn()
      .mockRejectedValue(new Error("BLEND_FAILED: OCCT could not apply a 50 mm fillet"));
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("BLEND_FAILED"),
    );
  });

  it("reports a non-watertight result as a warning rather than a success", async () => {
    const leaky = JSON.stringify({ volume_mm3: 10, is_watertight: false });
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(leaky)
      .mockResolvedValue(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() =>
      expect(screen.getByTestId("built").textContent).toContain("NOT watertight"),
    );
  });
});

describe("ModellingPanel — local validation blocks a doomed round trip", () => {
  it("disables planning and names the problem for a zero-depth extrusion", () => {
    const invoke = vi.fn();
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.change(screen.getByTestId("depth"), { target: { value: "0" } });

    expect(screen.getByTestId("problems").textContent).toContain("at least 0.01 mm");
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByTestId("plan"));
    expect(invoke).not.toHaveBeenCalledWith("plan_modelling_operation", expect.anything());
  });

  it("requires a boolean to name its tool feature before planning", () => {
    const invoke = vi.fn();
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("op-boolean_active"));

    expect(screen.getByTestId("problems").textContent).toContain("Choose the feature");
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", true);

    fireEvent.change(screen.getByTestId("tool-feature"), { target: { value: "f-drill" } });
    expect(screen.queryByTestId("problems")).toBeNull();
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", false);
  });

  // D2-E (PART-028) design acceptance #18: the split tool emits the correct
  // operation — named target, finite plane, positive-side convention.
  it("split tool refuses an unnamed target and plans the exact split_body op", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Split Body"]')
      .mockResolvedValueOnce(
        JSON.stringify({
          plan_id: "plan-split",
          request: "split",
          operation: { op: "split_body" },
          summary: "Split body f-plate with the plane through (0, 0, 10).",
          approval_token: null,
        }),
      );
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("op-split_body"));

    // No target named yet: the plan button is disabled with the named problem.
    expect(screen.getByTestId("problems").textContent).toContain("must name the target");
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", true);

    // Name the target and set a z=10 plane (defaults: origin (0,0,10), +Z).
    fireEvent.change(screen.getByTestId("split-target-feature"), { target: { value: "f-plate" } });
    expect(screen.queryByTestId("problems")).toBeNull();

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    const planned = invoke.mock.calls.find(([cmd]) => cmd === "plan_modelling_operation");
    expect(planned).toBeTruthy();
    const op = (planned![1] as { operation: Record<string, unknown> }).operation;
    expect(op.op).toBe("split_body");
    expect(op.target_feature).toBe("f-plate");
    expect(op.plane_origin).toEqual([0, 0, 10]);
    expect(op.plane_normal).toEqual([0, 0, 1]);

    // A zero-length normal is refused with the named problem.
    fireEvent.change(screen.getByTestId("split-normal-z"), { target: { value: "0" } });
    fireEvent.change(screen.getByTestId("split-normal-y"), { target: { value: "0" } });
    fireEvent.change(screen.getByTestId("split-normal-x"), { target: { value: "0" } });
    expect(screen.getByTestId("problems").textContent).toContain("zero-length");
  });

  it("offers a Z-plane edge selection for blends, so no transient ids are involved", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={vi.fn()} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("op-fillet_active"));
    expect(screen.queryByTestId("plane-z")).toBeNull();

    fireEvent.change(screen.getByTestId("edge-selection"), { target: { value: "at_z" } });
    expect(screen.getByTestId("plane-z")).toBeTruthy();
    expect(screen.queryByTestId("problems")).toBeNull();
  });

  it("switches the blend label between radius and distance", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={vi.fn()} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("op-fillet_active"));
    expect(screen.getByText(/Radius \(mm\)/)).toBeTruthy();
    fireEvent.click(screen.getByTestId("op-chamfer_active"));
    expect(screen.getByText(/Distance \(mm\)/)).toBeTruthy();
  });

  it("clears a prior result when the operation changes, so a stale success cannot mislead", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT) // execute
      .mockResolvedValue(AUTHORING);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>
    );
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    fireEvent.click(screen.getByTestId("op-chamfer_active"));
    expect(screen.queryByTestId("built")).toBeNull();
  });
});

// The G2 Core CAD Tool Universe expansion: Loft, Sweep, Revolve, Hole, Shell,
// Rect Pattern, Circ Pattern and Mirror must each author a kernel-bindable
// payload from their own form defaults and still pass the approval gate —
// no geometry is executed without an approve, and the payload the kernel
// receives carries the op the user chose.

const G2_OPS =
  '["Extrude","Boolean","Fillet","Chamfer","Loft","Sweep","Revolve","Hole","Shell","Rect Pattern","Circ Pattern","Mirror","Work Plane","Work Axis"]';

describe("ModellingPanel — G2 expansion operations", () => {
  it.each([
    "loft_active",
    "sweep_active",
    "revolve_active",
    "hole_active",
    "shell_active",
    "rect_pattern_active",
    "circ_pattern_active",
    "mirror_active",
  ])("plans %s from its form defaults and waits at the approval gate", async (opId) => {
    const invoke = vi.fn().mockResolvedValueOnce(G2_OPS).mockResolvedValueOnce(PLAN);
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );

    fireEvent.click(screen.getByTestId(`op-${opId}`));
    // The operation's own form rendered and its defaults validate.
    expect(screen.queryByTestId("problems")).toBeNull();

    const planButton = screen.getByTestId("plan") as HTMLButtonElement;
    expect(planButton.disabled).toBe(false);
    fireEvent.click(planButton);

    await waitFor(() => expect(screen.getByTestId("approval")).toBeTruthy());
    const planCall = invoke.mock.calls.find(([cmd]) => cmd === "plan_modelling_operation");
    expect(planCall).toBeTruthy();
    const operation = (planCall![1] as { operation: { op: string } }).operation;
    expect(operation.op).toBe(opId);
    // The gate held: nothing was executed, only planned.
    expect(invoke.mock.calls.some(([cmd]) => cmd === "execute_geometry_operation")).toBe(false);
  });
});

describe("ModellingPanel — sketch profile bridge (A-25)", () => {
  function closedRectSketch() {
    return {
      points: [
        { id: "a", x: 0, y: 0, fixed: false },
        { id: "b", x: 40, y: 0, fixed: false },
        { id: "c", x: 40, y: 25, fixed: false },
        { id: "d", x: 0, y: 25, fixed: false },
      ],
      segments: [
        { id: "s1", type: "line" as const, p1: "a", p2: "b" },
        { id: "s2", type: "line" as const, p1: "b", p2: "c" },
        { id: "s3", type: "line" as const, p1: "c", p2: "d" },
        { id: "s4", type: "line" as const, p1: "d", p2: "a" },
      ],
      constraints: [{ type: "horizontal" as const, segmentId: "s1" }],
      metadata: {
        created: "2026-09-24T00:00:00.000Z",
        modified: "2026-09-24T00:00:00.000Z",
        units: "mm" as const,
        gridSize: 5,
      },
    };
  }

  function openChainSketch() {
    const doc = closedRectSketch();
    doc.segments = doc.segments.slice(0, 3); // a→b, b→c, c→d: open at a and d
    return doc;
  }

  function pickSketchProfile() {
    fireEvent.change(screen.getByTestId("profile-shape"), { target: { value: "sketch" } });
  }

  it("plans an extrusion whose polygon comes from the closed sketch loop", async () => {
    const invoke = vi.fn().mockResolvedValueOnce(G2_OPS).mockResolvedValueOnce(PLAN);
    render(
      <SketchProvider initialSketch={closedRectSketch()}>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );
    pickSketchProfile();
    // The panel reports what it is using.
    expect(screen.getByText(/Using sketch with 4 points, 4 segments, 1 constraints/)).toBeTruthy();
    expect(screen.queryByTestId("problems")).toBeNull();

    const planButton = screen.getByTestId("plan") as HTMLButtonElement;
    expect(planButton.disabled).toBe(false);
    fireEvent.click(planButton);
    await waitFor(() => expect(screen.getByTestId("approval")).toBeTruthy());

    const planCall = invoke.mock.calls.find(([cmd]) => cmd === "plan_modelling_operation");
    expect(planCall).toBeTruthy();
    const operation = (planCall![1] as {
      operation: { op: string; profile: { profile: string; points_mm: number[][] }; vector_mm: number[] };
    }).operation;
    expect(operation.op).toBe("extrude_profile");
    expect(operation.profile.profile).toBe("polygon");
    expect(operation.profile.points_mm).toHaveLength(4);
    // The kernel closes the loop — the first point must not be repeated.
    expect(operation.profile.points_mm[0]).not.toEqual(operation.profile.points_mm[3]);
    expect(operation.vector_mm).toEqual([0, 0, 10]);
  });

  it("refuses an open sketch by name and keeps Plan disabled — no payload is sent", () => {
    const invoke = vi.fn().mockResolvedValueOnce(G2_OPS);
    render(
      <SketchProvider initialSketch={openChainSketch()}>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );
    pickSketchProfile();

    const problems = screen.getByTestId("problems");
    expect(problems.textContent).toContain("open at point a");
    expect(problems.textContent).toContain("closed loop");

    const planButton = screen.getByTestId("plan") as HTMLButtonElement;
    expect(planButton.disabled).toBe(true);
    fireEvent.click(planButton); // disabled: belt and braces with the in-plan guard
    expect(invoke.mock.calls.some(([cmd]) => cmd === "plan_modelling_operation")).toBe(false);
  });
});

// D-06/D-07: copy correctness, full kernel-name coverage in the UI, and the
// capability graph re-reading itself after a build (capabilityEpoch).
describe("ModellingPanel — defect fixes (D-06, D-07)", () => {
  // The kernel's complete 26-name answer from model_available_operations.
  const FULL_OPS = JSON.stringify([
    "Box",
    "Cylinder",
    "Sphere",
    "Cone",
    "Torus",
    "Extrude",
    "Loft",
    "Sweep",
    "Revolve",
    "Work Plane",
    "Work Axis",
    "Translate",
    "Fillet",
    "Chamfer",
    "Hole",
    "Shell",
    "Draft",
    "Rect Pattern",
    "Circ Pattern",
    "Mirror",
    "Scale",
    "Rotate",
    "Offset",
    "Sew",
    "Clean",
    "Boolean",
  ]);

  it("renders the Revolve hint with the correct spelling (D-06)", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={vi.fn().mockResolvedValueOnce(FULL_OPS)} />
      </SketchProvider>,
    );
    fireEvent.click(screen.getByTestId("op-revolve_active"));
    expect(screen.getByText("Revolve a profile around an axis.")).toBeTruthy();
    expect(screen.queryByText(/Revolv a profile/)).toBeNull();
  });

  it("shows previously-dropped operations once the kernel reports them (D-07)", async () => {
    // Two-phase: first prove the filter really APPLIES (sphere button hidden
    // by a restricted answer), then prove the kernel's dropped names reach
    // their buttons on the post-build refetch with the full 26-name list.
    // Asserting visibility while availableOps is still null would pass even
    // with the defect present — the filter is only meaningful once applied.
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Fillet"]') // mount: restricted list
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT) // execute
      .mockResolvedValueOnce(AUTHORING) // author
      .mockResolvedValueOnce(FULL_OPS); // post-build: full 26-name list
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );

    // Phase 1: the restricted answer hides buttons the kernel did not list —
    // this proves the filter is in force (not the null/"show everything" path).
    await waitFor(() => expect(screen.queryByTestId("op-create_sphere")).toBeNull());
    expect(screen.queryByTestId("op-create_torus")).toBeNull();
    expect(screen.getByTestId("op-extrude_profile")).toBeTruthy();
    expect(screen.getByTestId("op-fillet_active")).toBeTruthy();

    // Build something, which bumps capabilityEpoch and refetches.
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    // Phase 2: the full kernel list brings back every mapped operation —
    // including the nine whose names the panel's local partial table dropped.
    for (const id of [
      "op-create_sphere",
      "op-create_cone",
      "op-create_torus",
      "op-draft_angle",
      "op-scale_active",
      "op-rotate_active",
      "op-offset_active",
      "op-sew_active",
      "op-clean_active",
    ]) {
      await waitFor(() => expect(screen.getByTestId(id)).toBeTruthy(), { timeout: 2000 });
    }
    // Reference geometry and the original ten were always mapped and stay.
    expect(screen.getByTestId("op-create_work_plane")).toBeTruthy();
    expect(screen.getByTestId("op-extrude_profile")).toBeTruthy();
  });

  it("keeps hiding operations the kernel reports unavailable", async () => {
    // Only three names: everything else must not render a button. Wait for
    // the HIDDEN assertion — buttons all render until the fetch applies.
    const invoke = vi.fn().mockResolvedValueOnce('["Extrude","Sphere","Fillet"]');
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );
    await waitFor(() => expect(screen.queryByTestId("op-chamfer_active")).toBeNull());
    await waitFor(() => expect(screen.getByTestId("op-extrude_profile")).toBeTruthy());
    expect(screen.getByTestId("op-create_sphere")).toBeTruthy();
    expect(screen.queryByTestId("op-create_torus")).toBeNull();
  });

  it("re-reads the capability graph after a build completes (capabilityEpoch)", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(FULL_OPS) // mount: capability fetch
      .mockResolvedValueOnce(PLAN) // plan
      .mockResolvedValueOnce(APPROVED) // native approve (issues the token)
      .mockResolvedValueOnce(BUILT) // execute
      .mockResolvedValueOnce(AUTHORING) // author
      .mockResolvedValueOnce('["Extrude"]'); // post-build capability refetch
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} />
      </SketchProvider>,
    );

    const capabilityCalls = () =>
      invoke.mock.calls.filter(([cmd]) => cmd === "model_available_operations");
    await waitFor(() => expect(capabilityCalls()).toHaveLength(1));

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    // The build changed the model, so availability is fetched again.
    await waitFor(() => expect(capabilityCalls().length).toBeGreaterThanOrEqual(2));

    // And the refetch result applies: with only Extrude available, the other
    // buttons are hidden again (proof the second response was consumed).
    await waitFor(() => expect(screen.queryByTestId("op-create_sphere")).toBeNull());
  });
});

describe("ModellingPanel — sketch on face", () => {
  // A unit cube mesh with per-triangle face ids (the kernel/viewport
  // convention), all faces wound outward. Faces 1..6 = -Z,+Z,-Y,+Y,-X,+X.
  function makeCubeShape(): ShapeResult {
    const v: [number, number, number][] = [
      [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
      [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
    ];
    return {
      source_file: "test.cad",
      volume_mm3: 1,
      area_mm2: 6,
      center_mm: [0.5, 0.5, 0.5],
      bounding_box_mm: [0, 1, 0, 1, 0, 1],
      is_valid: true,
      is_watertight: true,
      face_count: 6,
      edge_count: 12,
      faces: [],
      edges: [],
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
        vertices: v,
        normals: v,
        indices: [
          0, 2, 1, 0, 3, 2, // bottom -Z
          4, 5, 6, 4, 6, 7, // top +Z
          0, 1, 5, 0, 5, 4, // front -Y
          2, 3, 7, 2, 7, 6, // back +Y
          0, 7, 3, 0, 4, 7, // left -X
          1, 2, 6, 1, 6, 5, // right +X
        ],
        face_ids: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6],
        edges: [],
        bounds_mm: [0, 1, 0, 1, 0, 1],
      },
    };
  }

  /** A folded pair of triangles under one face id — planarity fails. */
  function makeBentShape(): ShapeResult {
    const cube = makeCubeShape();
    const mesh = cube.mesh as NonNullable<ShapeResult["mesh"]>;
    return {
      ...cube,
      mesh: {
        ...mesh,
        indices: [0, 1, 2, 0, 5, 7],
        face_ids: [1, 1],
      },
    };
  }

  const FACE_PLANE_PLAN = JSON.stringify({
    plan_id: "plan-face-1",
    request: "work plane derived from a selected face",
    operation: { op: "create_work_plane", origin: [0.5, 0.5, 0], normal: [0, 0, -1] },
    summary: "Work plane at (0.5, 0.5, 0) with normal (0, 0, -1).",
    approval_token: { signature: "feedface" },
  });

  function dispatchInvoke(overrides: Partial<Record<string, unknown>> = {}) {
    // Mirrors the real backend: once a feature is authored, the document
    // fetch lists it — so the plane select can render the new option.
    let recordedPlaneId: string | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- must satisfy the generic InvokeFn
    return vi.fn(async (cmd: string, args?: Record<string, unknown>): Promise<any> => {
      if (cmd === "author_model_feature") {
        const request = (args as { request: { feature_id: string } }).request;
        if (String(request.feature_id).startsWith("face-plane-")) {
          recordedPlaneId = request.feature_id;
        }
      }
      if (cmd in overrides) {
        const value = overrides[cmd];
        if (value instanceof Error) throw value;
        return value;
      }
      switch (cmd) {
        case "model_available_operations":
          return '["Extrude","Work Plane"]';
        case "plan_modelling_operation":
          return FACE_PLANE_PLAN;
        case "author_model_feature":
          return AUTHORING;
        case "submission_model_document":
          return JSON.stringify({
            features: recordedPlaneId
              ? [
                  {
                    id: recordedPlaneId,
                    kind: { kind: "work_plane" },
                    parameters: {
                      origin_x: { type: "literal", number: 0.5 },
                      origin_y: { type: "literal", number: 0.5 },
                      origin_z: { type: "literal", number: 0 },
                      normal_x: { type: "literal", number: 0 },
                      normal_y: { type: "literal", number: 0 },
                      normal_z: { type: "literal", number: -1 },
                    },
                  },
                ]
              : [],
          });
        default:
          throw new Error(`unexpected command ${cmd}`);
      }
    });
  }

  afterEach(() => {
    useViewportStore.getState().setSelection(null);
  });

  it("records a work plane from the selected face through the gated pipeline and attaches the sketch to it", async () => {
    const invoke = dispatchInvoke();
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} viewportShape={makeCubeShape()} />
      </SketchProvider>
    );
    useViewportStore.getState().setSelection({ kind: "face", id: "1" });

    const button = await screen.findByTestId("sketch-on-face");
    expect(button.textContent).toContain("Use Face 1 as sketch plane");
    fireEvent.click(button);

    await waitFor(() => expect(screen.getByTestId("face-plane-status").textContent).toContain("recorded on face 1"));

    const planArgs = invoke.mock.calls.find(([cmd]) => cmd === "plan_modelling_operation");
    expect(planArgs).toBeTruthy();
    const operation = (planArgs![1] as { operation: Record<string, unknown> }).operation;
    expect(operation.op).toBe("create_work_plane");
    expect(operation.origin).toEqual([0.5, 0.5, 0]);
    expect(operation.normal).toEqual([0, 0, -1]);

    const authorCalls = invoke.mock.calls
      .filter(([cmd]) => cmd === "author_model_feature")
      .map(([, args]) => (args as { request: Record<string, unknown> }).request);
    expect(authorCalls).toHaveLength(1);
    const featureId = String(authorCalls[0].feature_id);
    expect(featureId.startsWith("face-plane-")).toBe(true);
    expect(authorCalls[0].student_modified).toBe(true);
    expect(authorCalls[0].ai_proposed).toBe(false);

    // The sketch plane select now carries the recorded plane.
    expect((screen.getByTestId("sketch-plane") as HTMLSelectElement).value).toBe(featureId);
  });

  it("explains why a non-planar face cannot host a sketch, instead of offering a button", async () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={dispatchInvoke()} viewportShape={makeBentShape()} />
      </SketchProvider>
    );
    useViewportStore.getState().setSelection({ kind: "face", id: "1" });

    const note = await screen.findByTestId("face-plane-unavailable");
    expect(note.textContent).toContain("cannot host a sketch");
    expect(note.textContent).toContain("not planar");
    expect(screen.queryByTestId("sketch-on-face")).toBeNull();
  });

  it("offers nothing when no face is selected", () => {
    render(
      <SketchProvider>
        <ModellingPanel invoke={dispatchInvoke()} viewportShape={makeCubeShape()} />
      </SketchProvider>
    );
    expect(screen.queryByTestId("sketch-on-face")).toBeNull();
    expect(screen.queryByTestId("face-plane-unavailable")).toBeNull();
  });

  it("reports the kernel's refusal instead of attaching a plane when planning fails", async () => {
    const invoke = dispatchInvoke({ plan_modelling_operation: new Error("PLANE_INVALID") });
    render(
      <SketchProvider>
        <ModellingPanel invoke={invoke} viewportShape={makeCubeShape()} />
      </SketchProvider>
    );
    useViewportStore.getState().setSelection({ kind: "face", id: "1" });

    fireEvent.click(await screen.findByTestId("sketch-on-face"));
    await waitFor(() =>
      expect(screen.getByTestId("face-plane-status").textContent).toContain("Could not record the face plane"),
    );
    expect((screen.getByTestId("sketch-plane") as HTMLSelectElement).value).toBe("");
  });
});
