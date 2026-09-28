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

import type { ShapeResult } from "../components/engineering/geometry-contract";

/**
 * Map the metadata-level backend presence to the shared lifecycle vocabulary —
 * the honest wiring verdict, not a marketing label:
 *   face/edge  → LIVE: every STEP load enumerates per-entity OCCT topology
 *                (boundary edges per face; endpoints + measured length per
 *                edge) — the same data StepViewer renders beside the viewport.
 *   solid      → LIVE: the aggregate is real (volume / area / watertightness
 *                are OCCT-measured after load — the same data the LIVE
 *                Properties region already reports).
 *   project/model/body → COMING ONLINE: no backend persists them yet, so they
 *                must not advertise LIVE no matter what child data exists.
 * Selection (interactive picking) is a separate, still-coming-online concern
 * expressed by the Inspector's Selection region, not by the hierarchy.
 */
export function statusForLevel(level: EngineeringLevel): CapabilityStatus {
  const meta = LEVEL_METADATA[level];
  if (meta.backend === "live") return "live";
  if (meta.backend === "aggregate") return "live";
  return "coming-online";
}

function baseName(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

/**
 * Live detail text for one hierarchy node — real state only. With no model
 * loaded the nodes say so; nothing here is a decorative placeholder.
 */
export function detailForLevel(level: EngineeringLevel, shape: ShapeResult | null): string {
  switch (level) {
    case "project":
      return "no project store yet";
    case "model":
      return shape ? `loaded: ${baseName(shape.source_file)}` : "no model loaded";
    case "body":
      return "per-body breakdown not exposed yet";
    case "solid":
      return shape
        ? `${shape.volume_mm3.toFixed(1)} mm³ · ${shape.area_mm2.toFixed(1)} mm²${
            shape.is_watertight ? " · watertight" : " · NOT watertight"
          }`
        : "load a STEP file to measure";
    case "face":
      return shape ? `${shape.face_count} faces` : "no model loaded";
    case "edge":
      return shape ? `${shape.edge_count} edges` : "no model loaded";
  }
}

export type ValidationVerdict = "pass" | "fail" | "unknown";

export type ValidationCheck = {
  label: string;
  verdict: ValidationVerdict;
  detail: string;
};

/**
 * Validation checks derived ONLY from OCCT-measured shape evidence — there is
 * no DFM rule engine in the kernel, so none of this is simulated. Orientation
 * is reported as connectivity (the kernel's own wording): "consistent" means
 * a closed shell with zero boundary/non-manifold edges, NOT outward normals.
 */
export function validationChecks(shape: ShapeResult): ValidationCheck[] {
  const topology = shape.topology;
  const orientationVerdict: ValidationVerdict =
    topology.orientation_consistency === "consistent"
      ? "pass"
      : topology.orientation_consistency === "inconsistent"
        ? "fail"
        : "unknown";
  return [
    {
      label: "Solid valid (OCCT)",
      verdict: shape.is_valid ? "pass" : "fail",
      detail: shape.is_valid ? "kernel reports a valid solid" : "kernel reports an invalid solid",
    },
    {
      label: "Watertight (closed manifold)",
      verdict: shape.is_watertight ? "pass" : "fail",
      detail: shape.is_watertight ? "no leaks detected" : "open boundaries detected",
    },
    {
      label: "Closed shell",
      verdict: topology.closed_shell ? "pass" : "fail",
      detail: topology.closed_shell
        ? "every edge shared by exactly two faces"
        : "shell is not closed",
    },
    {
      label: "Boundary edges = 0",
      verdict: topology.boundary_edge_count === 0 ? "pass" : "fail",
      detail: `${topology.boundary_edge_count} boundary edges`,
    },
    {
      label: "Non-manifold edges = 0",
      verdict: topology.non_manifold_edge_count === 0 ? "pass" : "fail",
      detail: `${topology.non_manifold_edge_count} non-manifold edges`,
    },
    {
      label: "Invalid references = 0",
      verdict: topology.invalid_reference_count === 0 ? "pass" : "fail",
      detail: `${topology.invalid_reference_count} invalid references`,
    },
    {
      label: "Edge incidence checked",
      verdict: topology.edge_incidence_checked ? "pass" : "unknown",
      detail: topology.edge_incidence_checked
        ? "incidence computed over geometric edge keys"
        : "incidence not computed for this load",
    },
    {
      label: "Orientation connectivity",
      verdict: orientationVerdict,
      detail: `${topology.orientation_consistency} (connectivity only - not outward normals)`,
    },
    {
      label: "Positive volume",
      verdict: shape.volume_mm3 > 0 ? "pass" : "fail",
      detail: `${shape.volume_mm3.toFixed(2)} mm³`,
    },
    {
      label: "Positive surface area",
      verdict: shape.area_mm2 > 0 ? "pass" : "fail",
      detail: `${shape.area_mm2.toFixed(2)} mm²`,
    },
  ];
}

export const CAPABILITY_STATUS_LABEL: Record<CapabilityStatus, string> = {
  live: "LIVE",
  "coming-online": "COMING ONLINE",
  planned: "PLANNED",
  future: "FUTURE",
  "not-connected": "NOT CONNECTED",
};
