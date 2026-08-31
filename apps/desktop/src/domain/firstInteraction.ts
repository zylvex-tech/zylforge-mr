// ZylForge Adaptive First Interaction — domain model.
//
// This module defines the VOCABULARY and PURE RULES for the first-interaction
// flow. It is an orchestration-layer model, NOT a state store.
//
//   INTENT -> EXPERIENCE -> ROLE / CONTEXT -> ORGANISATION -> WORKSPACE
//
// The flow OFFERS values and WRITES them into their rightful owners:
//
//   intent                -> IntentContext          (new canonical owner)
//   experience            -> ExperienceContext
//   role                  -> RoleContext            (role != capability)
//   institutional context -> InstitutionalContext
//   workspace             -> WorkspaceContext       (workspace != organisation)
//   theme                 -> ThemeContext           (NEVER written by this flow)
//   authentication        -> AuthenticationContext  (NEVER asserted by this flow)
//
// The record persisted below is a discovery/resume artifact for diagnostics and
// resumable onboarding. It is not an authorization, capability, or theme input,
// and it must never become a second source of truth.

import type { InstitutionalContext } from "./institutionalContext";

export const INTENTS = [
  "learn",
  "design",
  "engineer",
  "analyse",
  "manufacture",
  "research",
  "teach",
  "manage",
  "explore",
  "other",
] as const;

export type IntentId = (typeof INTENTS)[number];

export const EXPERIENCE_LEVELS = ["guided", "professional", "expert"] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

// "What kind of work is the person doing?" is a CONTEXT descriptor, not an
// authorization role. Only a subset of these map onto the existing RoleContext.
export const DISCOVERY_ROLES = [
  "student",
  "lecturer",
  "engineer",
  "designer",
  "researcher",
  "technician",
  "manager",
  "administrator",
  "other",
] as const;

export type DiscoveryRole = (typeof DISCOVERY_ROLES)[number];
export type DiscoveryRoleOrGuest = DiscoveryRole | "guest";

// Organisation TYPE/context. These are coarse contexts, not institution
// identities. No university, agency, or company is named as a customer/partner.
export const ORGANISATION_CONTEXTS = [
  "personal",
  "education",
  "research",
  "enterprise",
  "government",
  "defence_aerospace",
] as const;

export type OrganisationContextId = (typeof ORGANISATION_CONTEXTS)[number];

// Workspace is independent of organisation: one user can belong to multiple
// workspaces; one workspace can contain multiple users.
export const WORKSPACE_TYPES = [
  "personal",
  "engineering",
  "learning",
  "research",
  "team",
  "institutional",
] as const;

export type WorkspaceTypeId = (typeof WORKSPACE_TYPES)[number];

export type ResultKind =
  | "guided-workspace"
  | "learning-workspace"
  | "teaching-workspace"
  | "engineering-workspace"
  | "research-workspace"
  | "command-center"
  | "institution";

// The conceptual FirstInteractionState. The comments map each field to the
// single owner that actually persists it. The persisted record (below) carries
// only the discovery-owned inputs; the runtime reads their owners, not this
// record.
export interface FirstInteractionState {
  intent: IntentId | null; // owned by IntentContext
  experience: ExperienceLevel; // owned by ExperienceContext
  role: DiscoveryRoleOrGuest; // context descriptor -> mapped into RoleContext
  organisationContext: OrganisationContextId | null; // owned by InstitutionalContext
  workspaceType: WorkspaceTypeId | null; // owned by WorkspaceContext
  // Read-only references; the flow may read but never write these:
  theme: string | null; // owned by ThemeContext
  authenticationState: "guest" | "authenticated" | null; // owned by AuthenticationContext
  completed: boolean; // owned by ExperienceContext.onboardingCompleted
}

// The subset of FirstInteractionState the discovery flow actually owns and
// persists for resume/diagnostics.
export interface FirstInteractionRecord {
  intent: IntentId | null;
  experience: ExperienceLevel;
  role: DiscoveryRoleOrGuest;
  organisationContext: OrganisationContextId | null;
  workspaceType: WorkspaceTypeId | null;
  completed: boolean;
}

export const FIRST_INTERACTION_STORAGE_KEY = "zylforge-first-interaction";

export interface AdaptiveResult {
  route: string;
  resultKind: ResultKind;
  headline: string;
  subline: string;
}

export interface DiscoveryOption {
  id: string;
  label: string;
  description: string;
  icon: string;
}

export const INTENT_OPTIONS: DiscoveryOption[] = [
  { id: "learn", label: "Learn engineering", icon: "🎓", description: "Build your understanding from the ground up" },
  { id: "design", label: "Design something", icon: "🛠️", description: "Create and model real geometry" },
  { id: "engineer", label: "Engineer a product", icon: "⚙️", description: "Model, validate, and prepare for manufacture" },
  { id: "analyse", label: "Analyse a design", icon: "🔍", description: "Inspect, measure, and check a model" },
  { id: "manufacture", label: "Manufacture", icon: "🏭", description: "Move a design toward making it" },
  { id: "research", label: "Research & experiment", icon: "🔬", description: "Scientific, engineering, or aerospace research" },
  { id: "teach", label: "Teach engineering", icon: "🧑‍🏫", description: "Deliver courses, labs, and assessments" },
  { id: "manage", label: "Manage a team or organisation", icon: "🗂️", description: "Coordinate people, licences, and programs" },
  { id: "explore", label: "Explore with AI", icon: "🤖", description: "Look around before committing to anything" },
  { id: "other", label: "Something else", icon: "✦", description: "Tell ZylForge and it will adapt" },
];

export const EXPERIENCE_OPTIONS: DiscoveryOption[] = [
  { id: "guided", label: "Guided", icon: "🌱", description: "Simple words, explanations, and help along the way" },
  { id: "professional", label: "Professional", icon: "🌿", description: "Standard engineering workflows and terminology" },
  { id: "expert", label: "Expert", icon: "🌳", description: "Full toolbox, shortcuts, and command workflows" },
];

export const ROLE_OPTIONS: DiscoveryOption[] = [
  { id: "student", label: "Student", icon: "🧑‍🎓", description: "Learning in a course or program" },
  { id: "lecturer", label: "Lecturer / Instructor", icon: "👩‍🏫", description: "Teaching and guiding others" },
  { id: "engineer", label: "Engineer", icon: "⚙️", description: "Professional engineering work" },
  { id: "designer", label: "Designer", icon: "✏️", description: "Design and form work" },
  { id: "researcher", label: "Researcher", icon: "🔬", description: "Investigation and experimentation" },
  { id: "technician", label: "Technician", icon: "🧰", description: "Hands-on making and maintenance" },
  { id: "manager", label: "Manager", icon: "🗂️", description: "Coordinating people and work" },
  { id: "administrator", label: "Administrator", icon: "🏛️", description: "Running systems and institutions" },
  { id: "other", label: "Other", icon: "✦", description: "A different kind of work" },
];

export const ORGANISATION_OPTIONS: DiscoveryOption[] = [
  { id: "personal", label: "Personal", icon: "🏠", description: "Just me and my own projects" },
  { id: "education", label: "Education", icon: "🎓", description: "A school, university, or training program" },
  { id: "research", label: "Research", icon: "🔬", description: "A research group or institution" },
  { id: "enterprise", label: "Enterprise", icon: "🏢", description: "A company or organisation" },
  { id: "government", label: "Government", icon: "🏛️", description: "A public or government body" },
  { id: "defence_aerospace", label: "Defence / Aerospace", icon: "🚀", description: "A controlled defence or aerospace context" },
];

export const WORKSPACE_OPTIONS: DiscoveryOption[] = [
  { id: "personal", label: "Personal Workspace", icon: "🏠", description: "Your own private space" },
  { id: "engineering", label: "Engineering Workspace", icon: "⚙️", description: "Professional engineering projects" },
  { id: "learning", label: "Learning Workspace", icon: "🎓", description: "Courses, labs, and assignments" },
  { id: "research", label: "Research Workspace", icon: "🔬", description: "Investigation and analysis" },
  { id: "team", label: "Team Workspace", icon: "👥", description: "A shared space for a team" },
  { id: "institutional", label: "Institutional Workspace", icon: "🏛️", description: "An organisation-wide space" },
];

const RESULT_COPY: Record<ResultKind, { headline: string; subline: string }> = {
  "guided-workspace": {
    headline: "Let's start with a guided workspace.",
    subline: "ZylForge will introduce tools and words step by step as you go.",
  },
  "learning-workspace": {
    headline: "Your learning workspace is ready.",
    subline: "Guided lessons, labs, and help designed for learning engineering.",
  },
  "teaching-workspace": {
    headline: "Your teaching workspace is ready.",
    subline: "Courses, labs, assignments, and grading for your learners.",
  },
  "engineering-workspace": {
    headline: "Your engineering workspace is ready.",
    subline: "Projects, models, validation, and analysis tools.",
  },
  "research-workspace": {
    headline: "Your research workspace is ready.",
    subline: "Inspection, analysis, and documentation for your research work.",
  },
  "command-center": {
    headline: "Engineering Command Center",
    subline: "Viewport, model tree, validation, analysis, and AI workflows.",
  },
  institution: {
    headline: "Your organisation workspace is ready.",
    subline: "Administration, licensing, roles, and analytics.",
  },
};

function result(kind: ResultKind, route: string): AdaptiveResult {
  return { route, resultKind: kind, ...RESULT_COPY[kind] };
}

// Maps a discovery role (a "kind of work" descriptor) onto the RoleContext.
// Roles that carry no authorization meaning map to null — the user keeps their
// context without being granted or denied anything.
export function roleIdToUserRole(
  role: DiscoveryRoleOrGuest,
): "student" | "instructor" | "engineer" | "administrator" | null {
  switch (role) {
    case "student":
      return "student";
    case "lecturer":
      return "instructor";
    case "engineer":
      return "engineer";
    case "administrator":
      return "administrator";
    case "designer":
    case "researcher":
    case "technician":
    case "manager":
    case "other":
    case "guest":
      return null;
  }
}

// Every selectable organisation context is already a valid institutional context.
// This is an explicit conversion so the relationship stays documented and testable.
export function organisationContextToInstitutionalContext(
  organisationContext: OrganisationContextId,
): InstitutionalContext {
  return organisationContext;
}

// Pure, deterministic destination resolution. This is the routing contract for
// the Engineering Command Center and the Education vertical — it routes the
// user, it does not build those destinations.
export function resolveDestination(state: FirstInteractionRecord): AdaptiveResult {
  const { intent, experience, role, organisationContext } = state;

  // Guest exploration is never blocked by authentication.
  if (role === "guest" || intent === "explore") {
    return result("guided-workspace", "/app/workspace");
  }

  // Education is a first-class context.
  if (
    organisationContext === "education" ||
    role === "student" ||
    role === "lecturer" ||
    intent === "learn" ||
    intent === "teach"
  ) {
    if (role === "student") return result("learning-workspace", "/app/education/student");
    if (role === "lecturer" || intent === "teach") return result("teaching-workspace", "/app/education/lecturer");
    if (intent === "learn") return result("learning-workspace", "/app/education/learning");
    return result("learning-workspace", "/app/education");
  }

  // Organisation administration / management.
  if (intent === "manage" || role === "administrator" || role === "manager") {
    return result("institution", "/app/institution");
  }

  // Research.
  if (intent === "research" || role === "researcher" || organisationContext === "research") {
    return result("research-workspace", "/app/engineering");
  }

  // Engineering by experience level.
  if (intent === "design" || intent === "engineer" || intent === "analyse" || intent === "manufacture") {
    if (experience === "expert") return result("command-center", "/app/engineering");
    return result("engineering-workspace", "/app/engineering");
  }

  if (experience === "expert") return result("command-center", "/app/engineering");
  if (experience === "professional") return result("engineering-workspace", "/app/engineering");

  // Guided / everything else.
  return result("guided-workspace", "/app/workspace");
}

export function createFirstInteractionState(): FirstInteractionRecord {
  return {
    intent: null,
    experience: "guided",
    role: "guest",
    organisationContext: null,
    workspaceType: null,
    completed: false,
  };
}

function isIntentId(value: unknown): value is IntentId {
  return typeof value === "string" && (INTENTS as readonly string[]).includes(value);
}

function isExperienceLevel(value: unknown): value is ExperienceLevel {
  return typeof value === "string" && (EXPERIENCE_LEVELS as readonly string[]).includes(value);
}

function isDiscoveryRoleOrGuest(value: unknown): value is DiscoveryRoleOrGuest {
  return value === "guest" || (typeof value === "string" && (DISCOVERY_ROLES as readonly string[]).includes(value));
}

function isOrganisationContextId(value: unknown): value is OrganisationContextId {
  return typeof value === "string" && (ORGANISATION_CONTEXTS as readonly string[]).includes(value);
}

function isWorkspaceTypeId(value: unknown): value is WorkspaceTypeId {
  return typeof value === "string" && (WORKSPACE_TYPES as readonly string[]).includes(value);
}

export function readFirstInteractionRecord(): FirstInteractionRecord | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(FIRST_INTERACTION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<FirstInteractionRecord>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      intent: isIntentId(parsed.intent) ? parsed.intent : null,
      experience: isExperienceLevel(parsed.experience) ? parsed.experience : "guided",
      role: isDiscoveryRoleOrGuest(parsed.role) ? parsed.role : "guest",
      organisationContext: isOrganisationContextId(parsed.organisationContext)
        ? parsed.organisationContext
        : null,
      workspaceType: isWorkspaceTypeId(parsed.workspaceType) ? parsed.workspaceType : null,
      completed: parsed.completed === true,
    };
  } catch {
    return null;
  }
}

export function writeFirstInteractionRecord(record: FirstInteractionRecord): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(FIRST_INTERACTION_STORAGE_KEY, JSON.stringify(record));
}

export function clearFirstInteractionRecord(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(FIRST_INTERACTION_STORAGE_KEY);
}