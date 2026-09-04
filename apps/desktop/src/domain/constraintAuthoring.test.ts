import { describe, expect, it } from "vitest";
import {
  DEFAULT_DRAFT,
  MATERIAL_OPTIONS,
  OPERATOR_OPTIONS,
  QUANTITY_OPTIONS,
  buildTypedConstraint,
  expressionForDraft,
  quantityOption,
  toKernelConstraint,
} from "./constraintAuthoring";

describe("constraintAuthoring", () => {
  it("offers the kernel's evaluable quantities with canonical units", () => {
    expect(QUANTITY_OPTIONS.map((o) => o.keyword)).toEqual([
      "volume",
      "length",
      "width",
      "height",
      "diameter",
      "surface_area",
      "mass",
      "density",
      "yield",
    ]);
    expect(quantityOption("mass").canonicalUnit).toBe("g");
    expect(quantityOption("volume").canonicalUnit).toBe("mm3");
    expect(quantityOption("surface_area").canonicalUnit).toBe("mm2");
    expect(quantityOption("yield").canonicalUnit).toBe("MPa");
    expect(quantityOption("density").canonicalUnit).toBe("kg/m3");
  });

  it("composes a surface-area expression in the kernel grammar", () => {
    expect(
      expressionForDraft({ quantity: "surface_area", operator: "<=", value: "1000" }),
    ).toBe("surface_area <= 1000 mm2");
    const typed = buildTypedConstraint(
      { quantity: "surface_area", operator: "<=", value: "1000" },
      "c-sa",
    );
    expect(typed).not.toBeNull();
    expect(typed?.constraint_type).toBe("dimensional");
    expect(typed?.expression).toBe("surface_area <= 1000 mm2");
    expect(typed?.unit).toBe("mm2");
  });

  it("offers the kernel comparison operators and catalog material aliases", () => {
    expect(OPERATOR_OPTIONS).toEqual(["<", "<=", ">", ">=", "="]);
    expect(MATERIAL_OPTIONS.map((m) => m.alias)).toContain("6061-t6");
    expect(MATERIAL_OPTIONS.map((m) => m.alias)).toContain("ti-6al-4v");
  });

  it("composes the kernel expression grammar for a draft", () => {
    expect(
      expressionForDraft({ quantity: "mass", operator: "<", value: "500" }),
    ).toBe("mass < 500 g");
    expect(
      expressionForDraft({ quantity: "volume", operator: "<=", value: "100000" }),
    ).toBe("volume <= 100000 mm3");
    expect(
      expressionForDraft({ quantity: "yield", operator: ">=", value: "200" }),
    ).toBe("yield >= 200 MPa");
  });

  it("rejects non-numeric or blank values (kernel is the parsing authority)", () => {
    expect(expressionForDraft({ ...DEFAULT_DRAFT, value: "" })).toBeNull();
    expect(expressionForDraft({ ...DEFAULT_DRAFT, value: "abc" })).toBeNull();
    expect(expressionForDraft({ ...DEFAULT_DRAFT, value: "NaN" })).toBeNull();
  });

  it("builds a typed constraint with the EIM type + validated flag", () => {
    const typed = buildTypedConstraint(
      { quantity: "mass", operator: "<", value: "500" },
      "c1",
    );
    expect(typed).not.toBeNull();
    expect(typed?.id).toBe("c1");
    expect(typed?.constraint_type).toBe("manufacturing");
    expect(typed?.expression).toBe("mass < 500 g");
    expect(typed?.validated).toBe(true);
    expect(typed?.unit).toBe("g");

    const dim = buildTypedConstraint(
      { quantity: "length", operator: "<=", value: "100" },
      "c2",
    );
    expect(dim?.constraint_type).toBe("dimensional");
    expect(dim?.expression).toBe("length <= 100 mm");

    const mat = buildTypedConstraint(
      { quantity: "density", operator: "<=", value: "2700" },
      "c3",
    );
    expect(mat?.constraint_type).toBe("material");
    expect(mat?.expression).toBe("density <= 2700 kg/m3");
  });

  it("returns null for an invalid draft", () => {
    expect(
      buildTypedConstraint({ quantity: "mass", operator: "<", value: "x" }),
    ).toBeNull();
  });

  it("toKernelConstraint strips authoring extras to the kernel payload", () => {
    const authored = buildTypedConstraint(
      { quantity: "mass", operator: "<", value: "500" },
      "c9",
    );
    const kernel = toKernelConstraint(authored!);
    expect(kernel).toEqual({
      id: "c9",
      constraint_type: "manufacturing",
      expression: "mass < 500 g",
      validated: true,
    });
  });
});
