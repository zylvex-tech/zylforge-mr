import { describe, expect, it, vi } from "vitest";
import {
  evaluateConstraints,
  measureConstraints,
  parseEvaluationSet,
  type EvaluationSet,
  type TypedConstraint,
} from "./constraintService";

const set = (overall: EvaluationSet["overall"]): EvaluationSet => ({
  evaluations: [{ constraint_id: "c1", constraint_type: "manufacturing", status: overall, evidence: [], reason: "r" }],
  overall,
  evidence: ["evidence line"],
});

const constraint: TypedConstraint = {
  id: "c1",
  constraint_type: "manufacturing",
  expression: "mass < 500g",
  validated: false,
};

describe("constraintService contract — parse + IPC", () => {
  it("parses a well-formed EvaluationSet from a JSON string", () => {
    const parsed = parseEvaluationSet(JSON.stringify(set("SATISFIED")));
    expect(parsed.overall).toBe("SATISFIED");
    expect(parsed.evaluations[0].status).toBe("SATISFIED");
  });

  it("accepts an already-parsed EvaluationSet object", () => {
    const parsed = parseEvaluationSet(set("VIOLATED"));
    expect(parsed.overall).toBe("VIOLATED");
  });

  it("evaluateConstraints forwards {constraints,facts} to constraint_evaluate", async () => {
    const invokeFn = vi.fn().mockResolvedValue(JSON.stringify(set("UNKNOWN")));
    const result = await evaluateConstraints([constraint], [], invokeFn);
    expect(invokeFn).toHaveBeenCalledWith("constraint_evaluate", { constraints: [constraint], facts: [] });
    expect(result.overall).toBe("UNKNOWN");
  });

  it("measureConstraints forwards {constraints,material} to measure_constraints", async () => {
    const invokeFn = vi.fn().mockResolvedValue(JSON.stringify(set("SATISFIED")));
    const result = await measureConstraints([constraint], "6061-t6", invokeFn);
    expect(invokeFn).toHaveBeenCalledWith("measure_constraints", { constraints: [constraint], material: "6061-t6" });
    expect(result.overall).toBe("SATISFIED");
  });
});
