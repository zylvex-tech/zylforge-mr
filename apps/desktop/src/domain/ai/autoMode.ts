/**
 * AI Auto-Mode system — 3 levels of AI autonomy.
 *
 * Level 0 (Manual): Every AI tool call surfaces as a proposal for human approval.
 * Level 1 (Assisted): AI tool calls auto-execute for primitives and metadata;
 *   modelling operations still require approval.
 * Level 2 (Autonomous): All AI tool calls auto-execute immediately;
 *   only release certificates and exports require approval.
 *
 * Invariant: HMAC approval tokens are still generated and verified for every
 * kernel operation at ALL levels. The difference is only whether the UI surfaces
 * the proposal for human review before clicking "approve."
 *
 * Scope restrictions:
 * - Institution mode: locked to Level 0 (Manual).
 * - Education mode: locked to Level 0 (Manual).
 * - Personal/workshop mode: all 3 levels available, opt-in via Settings.
 */

export type AutoModeLevel = 0 | 1 | 2;

export const AUTO_MODE_LABELS: Record<AutoModeLevel, string> = {
  0: "Manual",
  1: "Assisted",
  2: "Autonomous",
};

export const AUTO_MODE_DESCRIPTIONS: Record<AutoModeLevel, string> = {
  0: "Every AI proposal requires your approval before building.",
  1: "Primitives and reference geometry auto-execute; modelling operations require approval.",
  2: "All operations auto-execute immediately. Undo is available.",
};

export type AutoModeConfig = {
  level: AutoModeLevel;
};

export const DEFAULT_AUTO_MODE: AutoModeConfig = {
  level: 0,
};

/**
 * Tools that auto-execute at Level 1 (Assisted). These are stateless primitives
 * and metadata constructs that produce no geometry-modifying side effects on
 * existing bodies.
 */
const ASSISTED_AUTO_TOOLS = new Set([
  "create_primitive_box",
  "create_primitive_cylinder",
  "translate_geometry",
  "create_work_plane",
  "create_work_axis",
]);

/**
 * Tools that ALWAYS require explicit human approval regardless of auto-mode level.
 * These are irreversible or externally-facing operations.
 */
const ALWAYS_REQUIRE_APPROVAL = new Set([
  "export_step",
  "release_certificate",
]);

/**
 * Determine whether an AI tool call should auto-execute (skip the proposal card)
 * given the current auto-mode level and context.
 *
 * Returns `true` if the tool call should execute immediately, `false` if it should
 * surface as a proposal for human approval.
 */
export function shouldAutoExecute(
  config: AutoModeConfig,
  toolName: string,
  context: { isInstitution: boolean; isEducation: boolean },
): boolean {
  // Institution and education modes are always manual — no exceptions.
  if (context.isInstitution || context.isEducation) return false;

  // Certain operations always require approval regardless of level.
  if (ALWAYS_REQUIRE_APPROVAL.has(toolName)) return false;

  switch (config.level) {
    case 0:
      return false;
    case 1:
      return ASSISTED_AUTO_TOOLS.has(toolName);
    case 2:
      return true;
  }
}

/**
 * Get the human-readable label for the current auto-mode level.
 */
export function autoModeLabel(level: AutoModeLevel): string {
  return AUTO_MODE_LABELS[level];
}

/**
 * Get the human-readable description for the current auto-mode level.
 */
export function autoModeDescription(level: AutoModeLevel): string {
  return AUTO_MODE_DESCRIPTIONS[level];
}
