// ZylForge Engineering Command Center — information hierarchy + progressive
// disclosure rules.
//
// This module is a PURE description of the engineering information hierarchy and
// which parts of it are surfaced at each experience level. It mirrors the
// product principle that Guided / Professional / Expert are presentations of the
// SAME platform — not three applications — and it NEVER fabricates capability:
// every node declares where its data actually comes from (live aggregate, or
// absent backend).

export type ExperienceLevel = "guided" | "professional" | "expert";

export const ENGINEERING_LEVELS = [
  "project",
  "model",
  "body",
  "solid",
  "face",
  "edge",
] as const;

export type EngineeringLevel = (typeof ENGINEERING_LEVELS)[number];

export type CapabilityStatus =
  | "live"
  | "coming-online"
  | "planned"
  | "future"
  | "not-connected";

export type BackendPresence = "live" | "aggregate" | "absent";

export interface EngineeringLevelMetadata {
  label: string;
  /** Simplified term shown to guided learners. */
  guidedLabel: string;
  /**
   * live     — entity-level data is connected.
   * aggregate— only a solid-level aggregate (or a count) is real; per-entity
   *            data is not yet exposed.
   * absent   — no backend exists yet.
   */
  backend: BackendPresence;
  description: string;
}

export const LEVEL_METADATA: Record<EngineeringLevel, EngineeringLevelMetadata> = {
  project: {
    label: "Project",
    guidedLabel: "Project",
    backend: "absent",
    description: "Engineering work lives inside a project.",
  },
  model: {
    label: "Model",
    guidedLabel: "Model",
    backend: "absent",
    description: "A geometric model within a project.",
  },
  body: {
    label: "Body",
    guidedLabel: "Solid object",
    backend: "absent",
    description: "A single physical body in the model.",
  },
  solid: {
    label: "Solid",
    guidedLabel: "Solid object",
    backend: "aggregate",
    description: "Real OCCT measurements are available after a STEP load.",
  },
  face: {
    label: "Face",
    guidedLabel: "Surface",
    backend: "live",
    description:
      "Each face is enumerated with its boundary edges (real OCCT topology).",
  },
  edge: {
    label: "Edge",
    guidedLabel: "Line",
    backend: "live",
    description:
      "Each edge is enumerated with its endpoints and measured curve length (real OCCT topology).",
  },
};

/** The conceptual hierarchy path, top to bottom. */
export const HIERARCHY_PATH: readonly EngineeringLevel[] = [
  "project",
  "model",
  "body",
  "solid",
  "face",
  "edge",
];

export interface CommandCenterFeatures {
  modelTree: boolean;
  properties: boolean;
  validation: boolean;
  measurements: boolean;
  constraints: boolean;
  diagnostics: boolean;
  aiTools: boolean;
  advancedCommands: boolean;
  explanation: boolean;
}

/** Levels shown in the left-hand model-context navigation. */
export function levelsVisibleFor(level: ExperienceLevel): EngineeringLevel[] {
  switch (level) {
    case "guided":
      return ["project", "model"];
    case "professional":
    case "expert":
      return HIERARCHY_PATH.slice();
    default:
      return ["project", "model"];
  }
}

/**
 * Which contextual regions/features are surfaced per experience level.
 * Guided: restrained. Professional: standard workspace. Expert: full command
 * center. None of these are authorization — they only change presentation.
 */
export function featuresVisibleFor(level: ExperienceLevel): CommandCenterFeatures {
  switch (level) {
    case "guided":
      return {
        modelTree: true,
        properties: false,
        validation: false,
        measurements: false,
        constraints: false,
        diagnostics: false,
        aiTools: false,
        advancedCommands: false,
        explanation: true,
      };
    case "professional":
      return {
        modelTree: true,
        properties: true,
        validation: true,
        measurements: true,
        constraints: false,
        diagnostics: false,
        aiTools: false,
        advancedCommands: true,
        explanation: false,
      };
    case "expert":
      return {
        modelTree: true,
        properties: true,
        validation: true,
        measurements: true,
        constraints: true,
        diagnostics: true,
        aiTools: true,
        advancedCommands: true,
        explanation: false,
      };
    default:
      return {
        modelTree: true,
        properties: false,
        validation: false,
        measurements: false,
        constraints: false,
        diagnostics: false,
        aiTools: false,
        advancedCommands: false,
        explanation: true,
      };
  }
}

/**
 * Map the metadata-level backend presence to the shared lifecycle vocabulary.
 * Face/edge now expose real entity-level OCCT topology (per-face boundary
 * edges; per-edge endpoints + measured length), so they are "live". Selection
 * (interactive picking) is a separate, still-coming-online concern expressed
 * by the Inspector's Selection region, not by the hierarchy.
 */
export function statusForLevel(level: EngineeringLevel): CapabilityStatus {
  const meta = LEVEL_METADATA[level];
  // Project/model ownership is not persisted yet, so entity aggregates must
  // not advertise LIVE in a hierarchy whose parent boundary is unavailable.
  if (meta.backend === "live") return "coming-online";
  if (meta.backend === "aggregate") return "coming-online";
  return "coming-online";
}

export const CAPABILITY_STATUS_LABEL: Record<CapabilityStatus, string> = {
  live: "LIVE",
  "coming-online": "COMING ONLINE",
  planned: "PLANNED",
  future: "FUTURE",
  "not-connected": "NOT CONNECTED",
};
