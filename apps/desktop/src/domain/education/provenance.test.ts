import { describe, expect, it } from "vitest";
import {
  aiShareLabel,
  attributionConfidence,
  originLabel,
  parseEvaluation,
  parseVerdict,
  tierLabel,
  verdictLabel,
  type SubmissionEvaluation,
} from "./provenance";

const compliant = JSON.stringify({
  tier: "guided",
  summary: {
    total_features: 4,
    human_authored: 2,
    ai_accepted: 0,
    ai_edited: 2,
    imported: 0,
    unrecorded: 0,
  },
  breaches: [],
  ai_share: 0.5,
  fully_attributed: true,
  compliant: true,
});

describe("parseEvaluation", () => {
  it("reads a compliant evaluation", () => {
    const e = parseEvaluation(compliant);
    expect(e.tier).toBe("guided");
    expect(e.summary.total_features).toBe(4);
    expect(e.summary.ai_edited).toBe(2);
    expect(e.aiShare).toBe(0.5);
    expect(e.fullyAttributed).toBe(true);
    expect(e.compliant).toBe(true);
  });

  it("defaults an unreadable tier to the strictest, never the most permissive", () => {
    const e = parseEvaluation(JSON.stringify({ tier: "nonsense" }));
    expect(e.tier).toBe("locked");
  });

  it("treats an unparseable reply as non-compliant rather than a pass", () => {
    const e = parseEvaluation("{ not json");
    expect(e.compliant).toBe(false);
    expect(e.fullyAttributed).toBe(false);
    expect(e.summary.total_features).toBe(0);
  });

  it("never infers compliance from a missing field", () => {
    const e = parseEvaluation(JSON.stringify({ summary: { total_features: 3 } }));
    expect(e.compliant).toBe(false);
    expect(e.fullyAttributed).toBe(false);
  });

  it("reads an unrecognised breach origin as unrecorded, not as student work", () => {
    const e = parseEvaluation(
      JSON.stringify({
        tier: "locked",
        breaches: [{ feature: "f-1", origin: "definitely_a_human", reason: "r" }],
      }),
    );
    expect(e.breaches[0].origin).toBe("unrecorded");
  });

  it("reports a null AI share rather than zero when there is no number", () => {
    const e = parseEvaluation(JSON.stringify({ tier: "locked", summary: {} }));
    expect(e.aiShare).toBeNull();
  });
});

describe("parseVerdict", () => {
  it("reads a valid verdict", () => {
    expect(parseVerdict(JSON.stringify({ verdict: "valid", valid: true }))).toBe("valid");
  });

  it("treats an unreadable verdict as NOT valid", () => {
    expect(parseVerdict("{ not json")).toBe("mac_invalid");
    expect(parseVerdict(JSON.stringify({ verdict: "probably_fine" }))).toBe("mac_invalid");
    expect(parseVerdict(JSON.stringify({}))).toBe("mac_invalid");
  });

  it("distinguishes changed geometry from changed authorship", () => {
    expect(parseVerdict(JSON.stringify({ verdict: "model_changed" }))).toBe("model_changed");
    expect(parseVerdict(JSON.stringify({ verdict: "provenance_changed" }))).toBe(
      "provenance_changed",
    );
  });
});

describe("attributionConfidence", () => {
  it("calls an evaluation with no attestation unverified, not verified", () => {
    expect(attributionConfidence(null)).toBe("unverified");
  });

  it("only calls a valid attestation verified", () => {
    expect(attributionConfidence("valid")).toBe("verified");
  });

  it("calls every failure mode contradicted", () => {
    for (const v of ["mac_invalid", "model_changed", "provenance_changed", "unsupported_version"] as const) {
      expect(attributionConfidence(v)).toBe("contradicted");
    }
  });
});

describe("labels a reviewer reads", () => {
  it("names what actually changed for each verdict", () => {
    expect(verdictLabel("model_changed")).toContain("geometry has changed");
    expect(verdictLabel("provenance_changed")).toContain("authorship record has been rewritten");
    expect(verdictLabel("mac_invalid")).toContain("does not verify");
  });

  it("says the ratio is incomplete when features are unattributed", () => {
    const e: SubmissionEvaluation = {
      ...parseEvaluation(compliant),
      summary: {
        total_features: 4,
        human_authored: 1,
        ai_accepted: 1,
        ai_edited: 0,
        imported: 0,
        unrecorded: 2,
      },
      aiShare: 0.25,
      fullyAttributed: false,
    };
    const label = aiShareLabel(e);
    expect(label).toContain("1 of 4 features");
    expect(label).toContain("2 feature(s) have no recorded origin");
    expect(label).toContain("incomplete");
  });

  it("reports an empty submission as nothing to report, not 0%", () => {
    const e = parseEvaluation(JSON.stringify({ tier: "locked", summary: {} }));
    expect(aiShareLabel(e)).toBe("No features to report on.");
  });

  it("gives every origin and tier a human label", () => {
    expect(originLabel("ai_proposed_accepted")).toContain("accepted unchanged");
    expect(originLabel("unrecorded")).toContain("No origin recorded");
    expect(tierLabel("hint_only")).toBe("Hint only");
  });
});
