// ZylForge Education — immersive learning path + LearningObject abstraction.
//
// The central educational interaction is a fixed, layered path:
//
//   Course → Concept → Engineering Object → 3D Model → Experiment →
//   Observation → Analysis → Assessment
//
// This module is a PURE description of that path and of how the same LearningObject
// can eventually be presented on Desktop / Web / XR. It never fabricates capability:
// every step declares whether its real backend is live (the OCCT workbench) or
// coming online / planned / future.

export type ExperienceLevel = "guided" | "professional" | "expert";

export const LEARNING_PATH_STEPS = [
  "course",
  "concept",
  "engineering-object",
  "3d-model",
  "experiment",
  "observation",
  "analysis",
  "assessment",
] as const;

export type LearningPathStep = (typeof LEARNING_PATH_STEPS)[number];

export type CapabilityStatus =
  | "live"
  | "coming-online"
  | "planned"
  | "future"
  | "not-connected";

export interface LearningPathStepMetadata {
  label: string;
  guidedLabel: string;
  icon: string;
  status: CapabilityStatus;
  description: string;
}

/**
 * Only the "3D model" step is backed by the live OCCT workbench today; it reuses
 * the same connected STEP load as the Engineering Command Center. Every other
 * stage is honestly labelled and performs no fabricated work.
 */
export const LEARNING_PATH_METADATA: Record<LearningPathStep, LearningPathStepMetadata> = {
  course: {
    label: "Course",
    guidedLabel: "Course",
    icon: "📖",
    status: "coming-online",
    description: "A course scopes the learning objective and its concepts.",
  },
  concept: {
    label: "Concept",
    guidedLabel: "Idea",
    icon: "💡",
    status: "coming-online",
    description: "The engineering idea the learner is building an understanding of.",
  },
  "engineering-object": {
    label: "Engineering Object",
    guidedLabel: "Engineering object",
    icon: "⚙️",
    status: "coming-online",
    description: "The concrete engineering artefact the concept describes.",
  },
  "3d-model": {
    label: "3D Model",
    guidedLabel: "3D model",
    icon: "🧊",
    status: "live",
    description: "Real geometry via the OCCT workbench — the only stage connected today.",
  },
  experiment: {
    label: "Experiment",
    guidedLabel: "Try it",
    icon: "🧪",
    status: "coming-online",
    description: "A lab procedure the learner performs on the engineering object.",
  },
  observation: {
    label: "Observation",
    guidedLabel: "What happened",
    icon: "👁️",
    status: "coming-online",
    description: "Measurements and data the learner records.",
  },
  analysis: {
    label: "Analysis",
    guidedLabel: "Make sense of it",
    icon: "📊",
    status: "planned",
    description: "Engineering interpretation of the observations.",
  },
  assessment: {
    label: "Assessment",
    guidedLabel: "Check your learning",
    icon: "✅",
    status: "planned",
    description: "Questions that verify the learner built real understanding.",
  },
};

export const CAPABILITY_STATUS_LABEL: Record<CapabilityStatus, string> = {
  live: "LIVE",
  "coming-online": "COMING ONLINE",
  planned: "PLANNED",
  future: "FUTURE",
  "not-connected": "NOT CONNECTED",
};

// ---- LearningObject / PresentationMode abstraction -------------------------
//
// The SAME lesson is modelled once and can later be presented on multiple
// surfaces. XR is deliberately architectural today — it is NOT implemented and
// must never appear as a working button.

export const PRESENTATION_MODES = ["desktop", "web", "xr"] as const;
export type PresentationMode = (typeof PRESENTATION_MODES)[number];

export type PresentationAvailability = "implemented" | "architectural" | "future";

export const PRESENTATION_MODE_AVAILABILITY: Record<
  PresentationMode,
  { label: string; availability: PresentationAvailability }
> = {
  desktop: { label: "Desktop", availability: "implemented" },
  web: { label: "Web", availability: "implemented" },
  xr: { label: "XR", availability: "architectural" },
};

export type LearningRole = "student" | "lecturer";

export interface LearningObject {
  id: string;
  title: string;
  /** The step this object primarily realises within the path. */
  step: LearningPathStep;
  modes: PresentationMode[];
}

/**
 * The role-adapted entry point for the same learning object. This is
 * presentation only — it never grants or denies capability.
 */
export interface LearningPresentation {
  heading: string;
  description: string;
  path: readonly LearningPathStep[];
}

export function presentationForRole(role: LearningRole): LearningPresentation {
  switch (role) {
    case "student":
      return {
        heading: "Learning",
        description:
          "Work through the concept, inspect the engineering object, and complete the assessment.",
        path: LEARNING_PATH_STEPS,
      };
    case "lecturer":
      return {
        heading: "Teaching",
        description:
          "Author the course, design the lab and assessment, then review learner progress.",
        path: ["course", "concept", "engineering-object", "3d-model", "assessment"],
      };
    default:
      return {
        heading: "Learning",
        description:
          "Work through the concept, inspect the engineering object, and complete the assessment.",
        path: LEARNING_PATH_STEPS,
      };
  }
}

/**
 * Step label under a given experience level. Guided learners get simplified
 * terminology; professional/expert learners get the canonical engineering term.
 */
export function labelForStep(step: LearningPathStep, level: ExperienceLevel): string {
  const meta = LEARNING_PATH_METADATA[step];
  return level === "guided" ? meta.guidedLabel : meta.label;
}