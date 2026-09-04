// constraintAuthoring.ts — the renderer's typed-constraint authoring vocabulary.
//
// This module mirrors the kernel's documented expression grammar
// (`ConstraintBound::from_expression`, crates/kernel/src/constraint.rs):
//
//   `quantity <op> number unit`   e.g. `mass < 500 g`, `volume <= 100000 mm3`
//
// It exists so the UI can build *typed* constraints (quantity + operator +
// value + canonical unit) instead of free text. The kernel remains the parsing
// and evaluation authority: the renderer only composes the expression string
// and ships the typed `TypedConstraint` to `measure_constraints`. Nothing here
// re-implements evaluation logic in TypeScript.

import type { TypedConstraint } from "./constraintService";

/** Quantities the real fact feed can produce (canonical unit in parentheses). */
export type AuthorableQuantity =
  | "volume" // mm3
  | "length" // mm
  | "width" // mm
  | "height" // mm
  | "diameter" // mm
  | "surface_area" // mm2
  | "mass" // g
  | "density" // kg/m3
  | "yield"; // MPa

export type AuthorableOperator = "<" | "<=" | ">" | ">=" | "=";

/** One selectable quantity: the kernel keyword + its canonical unit. */
export type QuantityOption = {
  keyword: AuthorableQuantity;
  label: string;
  canonicalUnit: string;
  /** EIM constraint type the quantity belongs to (mirrors kernel ConstraintType). */
  eimType: string;
};

/** Kernel alias for a material the embedded catalog can resolve. */
export type MaterialOption = {
  alias: string;
  label: string;
};

/** Canonical vocabulary — MUST stay aligned with the kernel grammar. */
export const QUANTITY_OPTIONS: readonly QuantityOption[] = [
  { keyword: "volume", label: "Volume", canonicalUnit: "mm3", eimType: "dimensional" },
  { keyword: "length", label: "Length", canonicalUnit: "mm", eimType: "dimensional" },
  { keyword: "width", label: "Width", canonicalUnit: "mm", eimType: "dimensional" },
  { keyword: "height", label: "Height", canonicalUnit: "mm", eimType: "dimensional" },
  { keyword: "diameter", label: "Diameter", canonicalUnit: "mm", eimType: "dimensional" },
  { keyword: "surface_area", label: "Surface area", canonicalUnit: "mm2", eimType: "dimensional" },
  { keyword: "mass", label: "Mass", canonicalUnit: "g", eimType: "manufacturing" },
  { keyword: "density", label: "Density", canonicalUnit: "kg/m3", eimType: "material" },
  { keyword: "yield", label: "Yield strength", canonicalUnit: "MPa", eimType: "material" },
];

export const OPERATOR_OPTIONS: readonly AuthorableOperator[] = ["<", "<=", ">", ">=", "="];

/** Material names the kernel `gate::MATERIALS` catalog resolves by alias. */
export const MATERIAL_OPTIONS: readonly MaterialOption[] = [
  { alias: "6061-t6", label: "6061-T6 aluminum" },
  { alias: "7075", label: "7075-T6 aluminum" },
  { alias: "a36", label: "A36 steel" },
  { alias: "304", label: "304 stainless steel" },
  { alias: "ti-6al-4v", label: "Ti-6Al-4V titanium" },
  { alias: "c110", label: "C110 copper" },
  { alias: "c360", label: "C360 brass" },
  { alias: "abs", label: "ABS" },
  { alias: "pla", label: "PLA" },
  { alias: "nylon", label: "Nylon PA6" },
];

export type ConstraintDraft = {
  quantity: AuthorableQuantity;
  operator: AuthorableOperator;
  /** Numeric bound in the quantity's canonical unit. */
  value: string;
};

/** A constraint being authored (unit implied by the quantity's canonical unit). */
export const DEFAULT_DRAFT: ConstraintDraft = {
  quantity: "mass",
  operator: "<",
  value: "500",
};

export function quantityOption(keyword: AuthorableQuantity): QuantityOption {
  return QUANTITY_OPTIONS.find((o) => o.keyword === keyword) ?? QUANTITY_OPTIONS[0];
}

/**
 * Compose the canonical expression string for a draft, e.g.
 * `mass < 500 g`. The kernel re-parses this; if the value is not a finite
 * number the returned constraint is not produced (returns null).
 */
export function expressionForDraft(draft: ConstraintDraft): string | null {
  const option = quantityOption(draft.quantity);
  const trimmed = draft.value.trim();
  if (trimmed === "" || !Number.isFinite(Number(trimmed))) return null;
  return `${option.keyword} ${draft.operator} ${trimmed} ${option.canonicalUnit}`.replace(
    /\s+$/,
    "",
  );
}

/** A locally typed, validated representation ready to send to the kernel. */
export type AuthorableConstraint = {
  id: string;
  constraint_type: string;
  expression: string;
  validated: boolean;
  quantity: AuthorableQuantity;
  operator: AuthorableOperator;
  value: string;
  unit: string;
};

let sequence = 0;
export function newConstraintId(): string {
  sequence += 1;
  return `typed-${Date.now().toString(36)}-${sequence.toString(36)}`;
}

/**
 * Convert an authored draft into the typed constraint consumed by the kernel
 * (`TypedConstraint`: { id, constraint_type, expression, validated }). Returns
 * null when the draft is not a valid numeric constraint — the UI must not send
 * an unparseable expression to the kernel.
 */
export function buildTypedConstraint(
  draft: ConstraintDraft,
  id: string = newConstraintId(),
): AuthorableConstraint | null {
  const expression = expressionForDraft(draft);
  if (expression === null) return null;
  const option = quantityOption(draft.quantity);
  return {
    id,
    constraint_type: option.eimType,
    expression,
    validated: true,
    quantity: draft.quantity,
    operator: draft.operator,
    value: draft.value.trim(),
    unit: option.canonicalUnit,
  };
}

/** Strip the authoring extras down to the exact kernel payload. */
export function toKernelConstraint(
  authored: AuthorableConstraint,
): TypedConstraint {
  return {
    id: authored.id,
    constraint_type: authored.constraint_type,
    expression: authored.expression,
    validated: authored.validated,
  };
}
