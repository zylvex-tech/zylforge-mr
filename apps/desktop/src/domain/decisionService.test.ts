import { describe, expect, it } from "vitest";
import {
  availableActions,
  decisionAdvisoryStatus,
  decisionStateLabel,
  parseDecision,
  parseDecisionList,
  parseVerifyResponse,
  recordDecision,
  transitionDecision,
} from "./decisionService";
import type { InvokeFn } from "./ai/runtime";

function evalSet(overall: string) {
  return {
    evaluations: [
      {
        constraint_id: "c1",
        constraint_type: "manufacturing",
        status: overall,
        evidence: [`mass < 500 g ${overall.toLowerCase()}`],
        reason: "16.2 g < 500 g",
      },
    ],
    overall,
    evidence: [`mass < 500 g ${overall.toLowerCase()}`],
  };
}

const decisionJson = JSON.stringify({
  id: "dec-1",
  state: "RELEASED",
  snapshot: {
    subject: "box mass limit",
    constraints: ["mass < 500 g"],
    evaluation: evalSet("SATISFIED"),
    evaluator: "zylforge-kernel constraint evaluator v1",
    is_ai_proposed: false,
    captured_at_unix_secs: 100,
    snapshot_hash: "abc",
  },
  actor_role: "Engineer",
  updated_at_unix_secs: 400,
  superseded_by: null,
});

describe("decisionService", () => {
  it("parses a decision and its list", () => {
    const d = parseDecision(decisionJson);
    expect(d.id).toBe("dec-1");
    expect(d.state).toBe("RELEASED");
    expect(d.actor_role).toBe("Engineer");
    const list = parseDecisionList(JSON.stringify([d, d]));
    expect(list).toHaveLength(2);
    expect(list[0].snapshot.subject).toBe("box mass limit");
  });

  it("parses the verify response (integrity only)", () => {
    const ok = parseVerifyResponse(JSON.stringify({ verified: true, decisions: 2 }));
    expect(ok.verified).toBe(true);
    expect(ok.decisions).toBe(2);
    const fail = parseVerifyResponse(
      JSON.stringify({ verified: false, reason: "snapshot tampered", decisions: 1 }),
    );
    expect(fail.verified).toBe(false);
    expect(fail.reason).toContain("tampered");
  });

  it("offers only kernel-permitted transitions per state", () => {
    expect(availableActions("DRAFT")).toEqual(["submit"]);
    expect(availableActions("SUBMITTED")).toEqual(["approve", "reject"]);
    expect(availableActions("APPROVED")).toEqual(["release"]);
    expect(availableActions("RELEASED")).toEqual(["supersede"]);
    expect(availableActions("REJECTED")).toEqual([]);
    expect(availableActions("SUPERSEDED")).toEqual([]);
  });

  it("labels states in the kernel vocabulary", () => {
    expect(decisionStateLabel("DRAFT")).toBe("DRAFT");
    expect(decisionStateLabel("RELEASED")).toBe("RELEASED");
  });

  it("computes the advisory source-revision status without mutating the decision", () => {
    const withFp = parseDecision(
      JSON.stringify({ ...JSON.parse(decisionJson), geometry_fingerprint: "fp-1" }),
    );
    expect(withFp.geometry_fingerprint).toBe("fp-1");
    // Matching current fingerprint → CURRENT.
    expect(decisionAdvisoryStatus(withFp, "fp-1")).toBe("CURRENT");
    // Changed current fingerprint → STALE (advisory only; decision untouched).
    expect(decisionAdvisoryStatus(withFp, "fp-2")).toBe("STALE");
    expect(withFp.geometry_fingerprint).toBe("fp-1");
    // Unscoped either side → UNKNOWN.
    const legacy = parseDecision(decisionJson);
    expect(decisionAdvisoryStatus(legacy, "fp-1")).toBe("UNKNOWN");
    expect(decisionAdvisoryStatus(withFp, null)).toBe("UNKNOWN");
  });

  it("recordDecision forwards the frozen snapshot request", async () => {
    const invokeFn = (async (cmd: string, args?: Record<string, unknown>): Promise<string> => {
      expect(cmd).toBe("decision_record");
      const request = args?.request as Record<string, unknown>;
      expect(request.subject).toBe("box mass limit");
      expect(request.is_ai_proposed).toBe(false);
      return decisionJson;
    }) as unknown as InvokeFn;
    const d = await recordDecision("box mass limit", ["mass < 500 g"], evalSet("SATISFIED") as never, false, invokeFn);
    expect(d.id).toBe("dec-1");
  });

  it("transitionDecision throws a typed kernel denial instead of faking success", async () => {
    const invokeFn = (async (): Promise<string> =>
      JSON.stringify({ code: "DECISION_UNKNOWN_CANNOT_RELEASE", message: "cannot release UNKNOWN" })) as unknown as InvokeFn;
    await expect(transitionDecision("dec-1", "release", null, invokeFn)).rejects.toThrow(
      "DECISION_UNKNOWN_CANNOT_RELEASE",
    );
  });
});
