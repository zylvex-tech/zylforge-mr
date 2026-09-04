// authoredConstraintSet.ts — Phase 7 authored-constraint persistence contract.
//
// An authored constraint set is the renderer-side composition of typed
// constraints (quantity + operator + bound in the quantity's canonical unit)
// plus the kernel-grammar expression string. Persisting it lets an evaluation
// be reopened and RE-RUN against the loaded shape.
//
// Authority boundary: this module ONLY stores what the renderer composed and
// rebuilds the exact kernel `TypedConstraint` payload (id + constraint_type +
// expression + validated) from the persisted expressions. It never evaluates —
// the kernel re-parses every expression via `ConstraintBound::from_expression`
// when the set is re-run, so a tampered or stale expression yields UNKNOWN /
// VIOLATED honestly, never a fabricated pass.

import type { TypedConstraint } from "./constraintService";
import type { AuthorableConstraint } from "./constraintAuthoring";

/** One persisted authored constraint (canonical typed form + kernel expression). */
export type PersistedConstraint = {
  id: string;
  quantity: string;
  operator: string;
  value: string;
  unit: string;
  constraint_type: string;
  expression: string;
  validated: boolean;
};

/** A persisted authored constraint set bound to a source-geometry revision. */
export type PersistedConstraintSet = {
  id: string;
  name: string;
  material: string | null;
  source_fingerprint: string;
  created_at_unix_ms: number;
  constraints: PersistedConstraint[];
};

/** Convert an authored constraint to its persisted canonical form. */
export function toPersistedConstraint(authored: AuthorableConstraint): PersistedConstraint {
  return {
    id: authored.id,
    quantity: authored.quantity,
    operator: authored.operator,
    value: authored.value,
    unit: authored.unit,
    constraint_type: authored.constraint_type,
    expression: authored.expression,
    validated: authored.validated,
  };
}

/** Defensive parse of one persisted constraint (rejects malformed entries). */
export function parsePersistedConstraint(raw: unknown): PersistedConstraint | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== "string" ||
    typeof item.quantity !== "string" ||
    typeof item.operator !== "string" ||
    typeof item.value !== "string" ||
    typeof item.unit !== "string" ||
    typeof item.constraint_type !== "string" ||
    typeof item.expression !== "string" ||
    typeof item.validated !== "boolean"
  ) {
    return null;
  }
  return {
    id: item.id,
    quantity: item.quantity,
    operator: item.operator,
    value: item.value,
    unit: item.unit,
    constraint_type: item.constraint_type,
    expression: item.expression,
    validated: item.validated,
  };
}

/**
 * Rebuild the kernel `TypedConstraint` payload for replay from a persisted set.
 * Only the persisted `expression` (kernel grammar) and `constraint_type` are
 * shipped; the kernel re-parses and re-evaluates them. A constraint whose
 * expression is empty is dropped rather than shipped unparsable.
 */
export function toKernelTypedConstraints(persisted: PersistedConstraint[]): TypedConstraint[] {
  return persisted
    .filter((c) => c.expression.trim().length > 0)
    .map((c) => ({
      id: c.id,
      constraint_type: c.constraint_type,
      expression: c.expression,
      validated: c.validated,
    }));
}

/**
 * Serialize a full authored set into the canonical persisted form, carrying the
 * source-geometry fingerprint it was authored/evaluated against (supplied by
 * the session — never computed in the renderer).
 */
export function buildPersistedConstraintSet(
  name: string,
  material: string | null,
  sourceFingerprint: string,
  authored: AuthorableConstraint[],
): PersistedConstraintSet {
  return {
    id: `cs-${crypto.randomUUID()}`,
    name,
    material,
    source_fingerprint: sourceFingerprint,
    created_at_unix_ms: Date.now(),
    constraints: authored.map(toPersistedConstraint),
  };
}
