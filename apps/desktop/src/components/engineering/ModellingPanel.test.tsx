import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ModellingPanel from "./ModellingPanel";

// The approval gate is what these tests are really about: no geometry may be built
// without the user first seeing the KERNEL's summary and pressing approve.

const PLAN = JSON.stringify({
  plan_id: "plan-1",
  request: "modelling operation authored in the workspace",
  operation: { op: "extrude_profile" },
  summary: "Extrude a closed 4-point profile 10 mm along (0, 0, 10). Expected volume 60000 mm³",
  provenance: "Parameters resolved deterministically from the persisted feature document",
  approval_token: { signature: "deadbeef" },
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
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
    render(<ModellingPanel invoke={vi.fn()} />);
    expect(screen.getByTestId("origin-note").textContent).toContain("student-authored");

    fireEvent.click(screen.getByTestId("ai-proposed"));
    expect(screen.getByTestId("origin-note").textContent).toContain("accepted unchanged");

    fireEvent.click(screen.getByTestId("student-modified"));
    expect(screen.getByTestId("origin-note").textContent).toContain("then edited by you");
  });

  it("unchecking the assistant clears the edited flag and hides it, since nothing was proposed", () => {
    render(<ModellingPanel invoke={vi.fn()} />);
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockRejectedValueOnce(new Error("AUTHOR_REQUEST_INVALID"));
    render(<ModellingPanel invoke={invoke} />);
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValueOnce(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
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
    render(<ModellingPanel invoke={invoke} />);

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approval")).toBeTruthy());

    // The planning call was made — not execution.
    expect(invoke).toHaveBeenCalledWith("plan_modelling_operation", expect.anything());
    expect(invoke).not.toHaveBeenCalledWith("execute_geometry_operation", expect.anything());
  });

  it("shows the kernel's own summary for approval, not a renderer-composed one", async () => {
    const invoke = vi.fn().mockResolvedValue(PLAN);
    render(<ModellingPanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() =>
      expect(screen.getByTestId("plan-summary").textContent).toContain("Expected volume 60000 mm³"),
    );
  });

  it("executes only after approve, passing the plan back verbatim", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot returns frame ID
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValue(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);

    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));

    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());
    const executions = invoke.mock.calls.filter(([cmd]) => cmd === "execute_geometry_operation");
    expect(executions).toHaveLength(1);
    const [cmd, args] = executions[0];
    expect(cmd).toBe("execute_geometry_operation");
    const approved = (args as { approved: Record<string, unknown> }).approved;
    expect(approved.plan_id).toBe("plan-1");
    expect(approved.approval_token).toEqual({ signature: "deadbeef" });
    expect(screen.getByTestId("built").textContent).toContain("60000");
  });

  it("refuses a plan whose token is missing, rather than offering it for approval", async () => {
    const tokenless = JSON.stringify({ plan_id: "p", summary: "something", provenance: "" });
    const invoke = vi.fn().mockResolvedValue(tokenless);
    render(<ModellingPanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("no approval token"),
    );
    expect(screen.queryByTestId("approve")).toBeNull();
  });

  it("surfaces the kernel's refusal verbatim instead of a generic message", async () => {
    const invoke = vi
      .fn()
      .mockRejectedValue(new Error("BLEND_FAILED: OCCT could not apply a 50 mm fillet"));
    render(<ModellingPanel invoke={invoke} />);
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
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce(leaky)
      .mockResolvedValue(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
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
    render(<ModellingPanel invoke={invoke} />);
    fireEvent.change(screen.getByTestId("depth"), { target: { value: "0" } });

    expect(screen.getByTestId("problems").textContent).toContain("at least 0.01 mm");
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByTestId("plan"));
    expect(invoke).not.toHaveBeenCalledWith("plan_modelling_operation", expect.anything());
  });

  it("requires a boolean to name its tool feature before planning", () => {
    const invoke = vi.fn();
    render(<ModellingPanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("op-boolean_active"));

    expect(screen.getByTestId("problems").textContent).toContain("Choose the feature");
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", true);

    fireEvent.change(screen.getByTestId("tool-feature"), { target: { value: "f-drill" } });
    expect(screen.queryByTestId("problems")).toBeNull();
    expect(screen.getByTestId("plan")).toHaveProperty("disabled", false);
  });

  it("offers a Z-plane edge selection for blends, so no transient ids are involved", () => {
    render(<ModellingPanel invoke={vi.fn()} />);
    fireEvent.click(screen.getByTestId("op-fillet_active"));
    expect(screen.queryByTestId("plane-z")).toBeNull();

    fireEvent.change(screen.getByTestId("edge-selection"), { target: { value: "at_z" } });
    expect(screen.getByTestId("plane-z")).toBeTruthy();
    expect(screen.queryByTestId("problems")).toBeNull();
  });

  it("switches the blend label between radius and distance", () => {
    render(<ModellingPanel invoke={vi.fn()} />);
    fireEvent.click(screen.getByTestId("op-fillet_active"));
    expect(screen.getByText(/Radius \(mm\)/)).toBeTruthy();
    fireEvent.click(screen.getByTestId("op-chamfer_active"));
    expect(screen.getByText(/Distance \(mm\)/)).toBeTruthy();
  });

  it("clears a prior result when the operation changes, so a stale success cannot mislead", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce('["Extrude","Boolean","Fillet","Chamfer"]')
      .mockResolvedValueOnce(PLAN)
      .mockResolvedValueOnce("42") // undo_snapshot
      .mockResolvedValueOnce(BUILT)
      .mockResolvedValue(AUTHORING);
    render(<ModellingPanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("plan"));
    await waitFor(() => expect(screen.getByTestId("approve")).toBeTruthy());
    fireEvent.click(screen.getByTestId("approve"));
    await waitFor(() => expect(screen.getByTestId("built")).toBeTruthy());

    fireEvent.click(screen.getByTestId("op-chamfer_active"));
    expect(screen.queryByTestId("built")).toBeNull();
  });
});
