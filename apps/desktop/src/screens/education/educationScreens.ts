import type { LifecycleStatus } from "../../components/screens/DomainScreen";

// ZylForge Education — first-class product vertical, expressed as data so that
// every planned education surface has a deterministic SCREEN ID → ROUTE →
// COMPONENT relationship and an honest lifecycle state. No backend is fabricated;
// every capability is labelled and navigable.

export type PersonaGroup =
  | "education-home"
  | "student"
  | "lecturer"
  | "institution"
  | "engineering-education";

export interface EduCapability {
  label: string;
  description: string;
  status?: LifecycleStatus;
  route?: string;
}

export interface EducationScreenDef {
  id: string;
  group: PersonaGroup;
  route: string;
  name: string;
  icon: string;
  intro: string;
  status: LifecycleStatus;
  capabilities: EduCapability[];
}

export interface EducationGroup {
  key: PersonaGroup;
  label: string;
  roleNote: string;
}

export const EDUCATION_GROUPS: EducationGroup[] = [
  { key: "education-home", label: "Education Home", roleNote: "Learner and educator entry point" },
  { key: "student", label: "Student", roleNote: "A student is a user in a Student role — not an identity hierarchy" },
  { key: "lecturer", label: "Lecturer", roleNote: "A lecturer is a user in a Lecturer role within a workspace" },
  { key: "institution", label: "Institution", roleNote: "University, polytechnic, college of education, engineering school, technical institution, research institution" },
  { key: "engineering-education", label: "Engineering Education", roleNote: "Interactive CAD, geometry, STEP, validation, simulation and manufacturing exercises" },
];

// Compact capability generator: every capability is honestly "coming online" unless
// the screen's data overrides it (live for the real OCCT workbench, future for XR).
const caps = (labels: string[]): EduCapability[] =>
  labels.map((label) => ({
    label,
    description: `${label} — part of the ZylForge education platform.`,
  }));

export const EDUCATION_SCREENS: EducationScreenDef[] = [
  {
    id: "EDU-007",
    group: "education-home",
    route: "/app/education/lecturer/submission-review",
    name: "Submission Review",
    icon: "✅",
    intro:
      "Review a submitted model against the assignment's assist tier: per-feature authorship, AI share, and a cryptographic attestation verdict. Unverified submissions are labelled UNVERIFIED, never passed by default.",
    status: "live",
    capabilities: caps([
      "Assist tiers (full autonomy / guided / hint only / locked)",
      "Per-feature origin breakdown",
      "AI-share ratio with unattributed warning",
      "HMAC attestation verdict",
    ]),
  },
];

export const EDUCATION_SCREEN_COUNT = EDUCATION_SCREENS.length;