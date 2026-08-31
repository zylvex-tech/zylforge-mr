import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  tauriMock: vi.fn(),
}));

vi.mock("./runtime", () => ({
  isTauriRuntime: () => state.tauriMock(),
  invokeCommand: <T>(cmd: string, args?: Record<string, unknown>) =>
    state.invokeMock(cmd, args) as Promise<T>,
  errorMessage: (error: unknown) => (error instanceof Error ? error.message : String(error)),
}));

import {
  extractIntentProposal,
  fallbackProposal,
  gateDecisionLabel,
  initialGateState,
  isAccept,
  isApproval,
  isClarification,
  isReject,
  parseGateResponse,
  useGateStore,
  type GateProposal,
} from "./gateStore";

const ACCEPT_RESPONSE = {
  decision: "ACCEPT",
  questions: [],
  missing_parameters: [],
  evidence: ["dimensional constraints satisfied"],
  reason: "All required parameters are present.",
};

describe("gateStore decision classification", () => {
  it("classifies each decision exactly once", () => {
    expect(isAccept("ACCEPT")).toBe(true);
    expect(isAccept("REJECT")).toBe(false);

    expect(isClarification("REQUIRES_CLARIFICATION")).toBe(true);
    expect(isClarification("ACCEPT")).toBe(false);

    expect(isApproval("REQUIRES_ENGINEERING_ANALYSIS")).toBe(true);
    expect(isApproval("REQUIRES_HUMAN_APPROVAL")).toBe(true);
    expect(isApproval("ACCEPT")).toBe(false);

    expect(isReject("REJECT")).toBe(true);
    expect(isReject("ACCEPT")).toBe(false);

    expect(isAccept(null)).toBe(false);
    expect(isApproval(undefined)).toBe(false);
  });

  it("labels every decision", () => {
    expect(gateDecisionLabel("ACCEPT")).toBe("Accepted");
    expect(gateDecisionLabel("REQUIRES_CLARIFICATION")).toBe("Clarification required");
    expect(gateDecisionLabel("REQUIRES_ENGINEERING_ANALYSIS")).toBe("Engineering analysis required");
    expect(gateDecisionLabel("REQUIRES_HUMAN_APPROVAL")).toBe("Human approval required");
    expect(gateDecisionLabel("REJECT")).toBe("Rejected");
  });
});

describe("gateStore parseGateResponse", () => {
  it("parses an object and a JSON string", () => {
    const parsed = parseGateResponse(ACCEPT_RESPONSE);
    expect(parsed.decision).toBe("ACCEPT");
    expect(parsed.evidence).toEqual(["dimensional constraints satisfied"]);
    const fromString = parseGateResponse(JSON.stringify(ACCEPT_RESPONSE));
    expect(fromString.decision).toBe("ACCEPT");
  });

  it("rejects unknown decisions and missing reason", () => {
    expect(() => parseGateResponse({ decision: "MAYBE", reason: "x" })).toThrow(/invalid gate response/);
    expect(() => parseGateResponse({ decision: "ACCEPT" })).toThrow(/invalid gate response/);
    expect(() => parseGateResponse("not json")).toThrow(/invalid gate response/);
  });
});

describe("gateStore proposal extraction", () => {
  it("extracts a fenced JSON intent proposal", () => {
    const text =
      "Here is the structured intent:\n```json\n{\"name\": \"Bracket\", \"requirements\": [{\"description\": \"width\", \"value\": 100, \"unit\": \"mm\"}], \"constraints\": [{\"type\": \"load\", \"expression\": \"F < 500 N\"}]}\n```\nAnything else";
    const proposal = extractIntentProposal(text);
    expect(proposal).not.toBeNull();
    expect(proposal?.name).toBe("Bracket");
    expect(proposal?.requirements).toEqual([{ description: "width", value: 100, unit: "mm" }]);
    expect(proposal?.constraints).toEqual([{ type: "load", expression: "F < 500 N" }]);
  });

  it("extracts a bare JSON object from a reply", () => {
    const text = 'Proposal: {"name":"Box","requirements":[],"constraints":[]}';
    const proposal = extractIntentProposal(text);
    expect(proposal?.name).toBe("Box");
  });

  it("normalizes missing values and invalid constraint types", () => {
    const text =
      '{"name":"Part","requirements":[{"description":"length"}],"constraints":[{"type":"bogus","expression":"x>1"},{"type":"cost","expression":"< $10"}]}';
    const proposal = extractIntentProposal(text);
    expect(proposal?.requirements[0].value).toBeNull();
    expect(proposal?.requirements[0].unit).toBeNull();
    expect(proposal?.constraints[0].type).toBe("dimensional"); // invalid → dimensional fallback
    expect(proposal?.constraints[1].type).toBe("cost");
  });

  it("returns null for garbage or nameless objects", () => {
    expect(extractIntentProposal("no structured intent here")).toBeNull();
    expect(extractIntentProposal('{"requirements":[]}')).toBeNull();
    expect(extractIntentProposal("{not json}")).toBeNull();
  });

  it("fallbackProposal truncates long goals to 80 chars and defaults empty", () => {
    const long = "x".repeat(200);
    expect(fallbackProposal(long).name).toHaveLength(80);
    expect(fallbackProposal("").name).toBe("Engineering goal");
    expect(fallbackProposal("goal").requirements).toEqual([]);
    expect(fallbackProposal("goal").constraints).toEqual([]);
  });
});

describe("gateStore runGate", () => {
  const proposal: GateProposal = { name: "Box", requirements: [], constraints: [] };

  beforeEach(() => {
    state.invokeMock.mockReset();
    state.tauriMock.mockReset();
    state.tauriMock.mockReturnValue(true);
    useGateStore.setState({ ...initialGateState });
  });

  it("runs the gate and records provenance defaults when none supplied", async () => {
    state.invokeMock.mockResolvedValueOnce(ACCEPT_RESPONSE);
    const result = await useGateStore.getState().runGate("Design a bracket", proposal);

    expect(result?.decision).toBe("ACCEPT");
    expect(state.invokeMock).toHaveBeenCalledWith(
      "gate_evaluate",
      expect.objectContaining({
        request: { goal: "Design a bracket", proposal },
      }),
    );
    const store = useGateStore.getState();
    expect(store.gateStatus).toBe("done");
    expect(store.lastGateGoal).toBe("Design a bracket");
    expect(store.lastGateResult?.provenance.provider_id).toBeNull();
    expect(store.lastGateResult?.provenance.derived_from_model).toBe(false);
    expect(store.lastGateResult?.provenance.timestamp).toBeGreaterThan(0);
  });

  it("records chat provenance on the gate result", async () => {
    state.invokeMock.mockResolvedValueOnce(ACCEPT_RESPONSE);
    await useGateStore.getState().runGate("goal", proposal, {
      provider_id: "openai",
      model: "gpt-4o-mini",
      derived_from_model: true,
      is_template: false,
    }, "assistant-1");
    const store = useGateStore.getState();
    expect(store.lastGateResult?.provenance.provider_id).toBe("openai");
    expect(store.lastGateResult?.provenance.model).toBe("gpt-4o-mini");
    expect(store.lastGateResult?.provenance.derived_from_model).toBe(true);
    expect(store.lastGateAssistantId).toBe("assistant-1");
  });

  it("surfaces an unregistered gate command honestly", async () => {
    state.invokeMock.mockRejectedValueOnce(new Error("gate_evaluate not found"));
    const result = await useGateStore.getState().runGate("goal", proposal);
    expect(result).toBeNull();
    const store = useGateStore.getState();
    expect(store.gateStatus).toBe("error");
    expect(store.lastGateError).toContain("gate_evaluate not found");
    expect(store.lastGateResult).toBeNull();
  });

  it("refuses to run in browser preview without invoking the kernel", async () => {
    state.tauriMock.mockReturnValue(false);
    const result = await useGateStore.getState().runGate("goal", proposal);
    expect(result).toBeNull();
    expect(state.invokeMock).not.toHaveBeenCalled();
    expect(useGateStore.getState().lastGateError).toMatch(/browser preview/i);
  });

  it("requires a non-empty goal", async () => {
    const result = await useGateStore.getState().runGate("   ", proposal);
    expect(result).toBeNull();
    expect(state.invokeMock).not.toHaveBeenCalled();
    expect(useGateStore.getState().lastGateError).toMatch(/goal is required/i);
  });

  it("clearGate resets the decision state", async () => {
    state.invokeMock.mockResolvedValueOnce(ACCEPT_RESPONSE);
    await useGateStore.getState().runGate("goal", proposal);
    useGateStore.getState().clearGate();
    expect(useGateStore.getState().gateStatus).toBe("idle");
    expect(useGateStore.getState().lastGateResult).toBeNull();
    expect(useGateStore.getState().lastGateGoal).toBeNull();
  });
});
