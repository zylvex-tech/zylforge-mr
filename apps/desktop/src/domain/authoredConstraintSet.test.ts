import { describe, expect, it } from "vitest";
import {
  buildPersistedConstraintSet,
  parsePersistedConstraint,
  toKernelTypedConstraints,
  toPersistedConstraint,
} from "./authoredConstraintSet";
import type { AuthorableConstraint } from "./constraintAuthoring";

const authored: AuthorableConstraint[] = [
  {
    id: "typed-1",
    constraint_type: "dimensional",
    expression: "surface_area <= 1000 mm2",
    validated: true,
    quantity: "surface_area",
    operator: "<=",
    value: "1000",
    unit: "mm2",
  },
  {
    id: "typed-2",
    constraint_type: "manufacturing",
    expression: "mass < 500 g",
    validated: true,
    quantity: "mass",
    operator: "<",
    value: "500",
    unit: "g",
  },
];

describe("authored constraint set persistence contract", () => {
  it("converts authored constraints to the canonical persisted form", () => {
    const persisted = toPersistedConstraint(authored[0]);
    expect(persisted).toEqual({
      id: "typed-1",
      quantity: "surface_area",
      operator: "<=",
      value: "1000",
      unit: "mm2",
      constraint_type: "dimensional",
      expression: "surface_area <= 1000 mm2",
      validated: true,
    });
  });

  it("builds a revision-bound persisted set", () => {
    const set = buildPersistedConstraintSet("surface budget", "6061-t6", "fp-abc", authored);
    expect(set.id.startsWith("cs-")).toBe(true);
    expect(set.source_fingerprint).toBe("fp-abc");
    expect(set.material).toBe("6061-t6");
    expect(set.constraints).toHaveLength(2);
  });

  it("replays by shipping the kernel-grammar expressions only", () => {
    const set = buildPersistedConstraintSet("surface budget", null, "fp-abc", authored);
    const kernelPayload = toKernelTypedConstraints(set.constraints);
    expect(kernelPayload).toEqual([
      {
        id: "typed-1",
        constraint_type: "dimensional",
        expression: "surface_area <= 1000 mm2",
        validated: true,
      },
      {
        id: "typed-2",
        constraint_type: "manufacturing",
        expression: "mass < 500 g",
        validated: true,
      },
    ]);
  });

  it("drops empty expressions instead of shipping an unparsable constraint", () => {
    const set = buildPersistedConstraintSet("tampered", null, "fp", [
      authored[0],
      { ...authored[1], expression: "   " },
    ]);
    const kernelPayload = toKernelTypedConstraints(set.constraints);
    expect(kernelPayload).toHaveLength(1);
    expect(kernelPayload[0].expression).toBe("surface_area <= 1000 mm2");
  });

  it("rejects malformed persisted constraints defensively", () => {
    expect(parsePersistedConstraint(null)).toBeNull();
    expect(parsePersistedConstraint({ id: "x" })).toBeNull();
    expect(parsePersistedConstraint({ ...toPersistedConstraint(authored[0]) })).not.toBeNull();
  });
});
