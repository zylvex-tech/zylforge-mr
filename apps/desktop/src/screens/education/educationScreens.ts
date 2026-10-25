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

export const EDUCATION_SCREENS: EducationScreenDef[] = [
  // ── Education Home ─────────────────────────────────────────────────────
  {
    id: "EDU-001",
    group: "education-home",
    route: "/app/education",
    name: "Learning Hub",
    icon: "🎓",
    intro:
      "The main education landing: module library with progress tracking, earned badges, and direct access to the live OCCT workbench for hands-on 3D exercises.",
    status: "live",
    capabilities: [
      { label: "Module library", description: "9 interactive learning modules with steps, examples, quizzes, and verification exercises.", status: "live" },
      { label: "Progress tracking", description: "Local-first progress persistence via education_store; survives reloads.", status: "live" },
      { label: "Competency badges", description: "Badges earned from genuine recorded achievement — never granted for free.", status: "live" },
      { label: "Kernel-backed tasks", description: "Hands-on steps that pass only when the OCCT kernel's measurement matches.", status: "live" },
    ],
  },
  {
    id: "EDU-002",
    group: "education-home",
    route: "/app/education/modules",
    name: "Module Library",
    icon: "📚",
    intro:
      "Browse and start all available learning modules. Each module has numbered steps with real teaching content, worked examples, self-check quizzes, and verification exercises.",
    status: "live",
    capabilities: [
      { label: "9 learning modules", description: "CAD Sketching, STEP Import, GD&T, Materials, Machining, FEA, Booleans, Export & Collaboration, AI-Assisted Engineering — all with real content.", status: "live" },
      { label: "Step-by-step lessons", description: "Each module has 5-8 numbered steps with concept text and worked examples.", status: "live" },
      { label: "Quiz with answer keys", description: "3-5 questions per module with explanations for every correct answer.", status: "live" },
      { label: "Verification exercises", description: "Compute a value and check it against the expected answer with tolerance.", status: "live" },
    ],
  },
  {
    id: "EDU-003",
    group: "education-home",
    route: "/app/education/progress",
    name: "My Progress",
    icon: "📊",
    intro:
      "Track your learning journey: completed modules, passed kernel tasks, earned badges, and remaining learning path steps.",
    status: "live",
    capabilities: [
      { label: "Completion tracking", description: "See which modules are completed vs. remaining, with percentage.", status: "live" },
      { label: "Badge display", description: "View all earned competency badges with descriptions.", status: "live" },
      { label: "Kernel task history", description: "Review which hands-on kernel tasks you've passed.", status: "live" },
      { label: "Learning path progress", description: "See your position across all learning paths — computed in real time from your persisted lesson completion.", status: "live" },
    ],
  },

  // ── Student ────────────────────────────────────────────────────────────
  {
    id: "EDU-004",
    group: "student",
    route: "/app/education/student/workspace",
    name: "Student Workspace",
    icon: "🧑‍🎓",
    intro:
      "Your personal learning workspace: start modules, track progress, and access the live workbench for hands-on exercises.",
    status: "live",
    capabilities: [
      { label: "Module access", description: "Start and resume any learning module from where you left off.", status: "live" },
      { label: "Workbench link", description: "One click to the live OCCT workbench for hands-on 3D steps.", status: "live" },
      { label: "Progress persistence", description: "Progress saved locally and survives app restarts.", status: "live" },
      { label: "Assignment submission", description: "Submit completed work for institutional review.", status: "planned" },
    ],
  },
  {
    id: "EDU-005",
    group: "student",
    route: "/app/education/student/assignments",
    name: "Assignments",
    icon: "📝",
    intro:
      "View and complete assignments created on this device, submitting each one with a real kernel model attestation.",
    status: "live",
    capabilities: [
      { label: "Assignment list", description: "View assigned work with due dates and status — read from the local assignment store.", status: "live" },
      { label: "Submission flow", description: "Submit completed assignments with model attestation signed by the institution key.", status: "live" },
      { label: "Feedback view", description: "See instructor feedback on submitted work.", status: "planned" },
    ],
  },
  {
    id: "EDU-006",
    group: "student",
    route: "/app/education/student/portfolio",
    name: "Portfolio",
    icon: "🗂️",
    intro:
      "Your engineering portfolio: completed models, earned badges, and a record of your learning journey.",
    status: "live",
    capabilities: [
      { label: "Completed models", description: "Gallery of models you've built during learning.", status: "live" },
      { label: "Badge showcase", description: "Display earned competency badges.", status: "live" },
      { label: "Export portfolio", description: "Export your portfolio as a shareable document.", status: "planned" },
    ],
  },

  // ── Lecturer ────────────────────────────────────────────────────────────
  {
    id: "EDU-007",
    group: "lecturer",
    route: "/app/education/lecturer/submission-review",
    name: "Submission Review",
    icon: "✅",
    intro:
      "Review a submitted model against the assignment's assist tier: per-feature authorship, AI share, and a cryptographic attestation verdict. Unverified submissions are labelled UNVERIFIED, never passed by default.",
    status: "live",
    capabilities: [
      { label: "Assist tiers", description: "Full autonomy / guided / hint only / locked — evaluated per the tier stated on the submission.", status: "live" },
      { label: "Per-feature origin breakdown", description: "Every feature attributed to human, AI-edited, AI-accepted, imported, or unrecorded.", status: "live" },
      { label: "AI-share ratio", description: "AI share with an explicit unattributed warning when authorship evidence is missing.", status: "live" },
      { label: "HMAC attestation verdict", description: "Verifies the signed attestation against the institution key; missing attestations are labelled UNVERIFIED, never passed.", status: "live" },
    ],
  },
  {
    id: "EDU-008",
    group: "lecturer",
    route: "/app/education/lecturer/course-management",
    name: "Course Management",
    icon: "📋",
    intro:
      "Create and manage courses, select learning modules, and track recorded completion on this device.",
    status: "live",
    capabilities: [
      { label: "Course creation", description: "Define courses with selected learning modules — stored in the local-first education store.", status: "live" },
      { label: "Student enrollment", description: "Enroll students in courses.", status: "planned" },
      { label: "Progress overview", description: "See per-course completion and badge statistics computed from recorded progress on this device.", status: "live" },
    ],
  },
  {
    id: "EDU-009",
    group: "lecturer",
    route: "/app/education/lecturer/lesson-creation",
    name: "Lesson Creation",
    icon: "✏️",
    intro:
      "Create custom lessons that combine learning modules and your own note steps into an ordered sequence.",
    status: "live",
    capabilities: [
      { label: "Lesson builder", description: "Combine modules and custom note steps into lessons — persisted on this device.", status: "live" },
      { label: "Custom exercises", description: "Define kernel-backed tasks with specific expectations.", status: "planned" },
      { label: "Assessment rubrics", description: "Define grading criteria for submissions.", status: "planned" },
    ],
  },

  // ── Institution ─────────────────────────────────────────────────────────
  {
    id: "EDU-010",
    group: "institution",
    route: "/app/education/institution/setup",
    name: "Institution Setup",
    icon: "🏛️",
    intro:
      "Configure your institution: add lecturers, set RBAC policies, and connect to the education backend.",
    status: "live",
    capabilities: [
      { label: "Lecturer management", description: "Add and manage lecturer accounts — a role-filtered roster stored on this device.", status: "live" },
      { label: "RBAC policies", description: "Define role-based access control for the institution.", status: "live" },
      { label: "Backend connection", description: "Connect to the hosted education platform.", status: "planned" },
    ],
  },
  {
    id: "EDU-011",
    group: "institution",
    route: "/app/education/institution/users",
    name: "User Management",
    icon: "👥",
    intro:
      "Manage students, lecturers, and administrators within your institution.",
    status: "live",
    capabilities: [
      { label: "User directory", description: "View and manage all institution users — a local-first roster stored on this device.", status: "live" },
      { label: "Role assignment", description: "Assign student, lecturer, or admin roles per user.", status: "live" },
      { label: "Bulk enrollment", description: "Enroll multiple students at once.", status: "planned" },
    ],
  },
  {
    id: "EDU-012",
    group: "institution",
    route: "/app/education/institution/licensing",
    name: "Licensing",
    icon: "🔑",
    intro:
      "Review this device's license status. No license server exists in this product — seat and subscription management stay planned until one does.",
    status: "not-connected",
    capabilities: [
      { label: "License overview", description: "View this device's current license status and local roster usage — no activation server is involved.", status: "live" },
      { label: "Seat management", description: "Allocate and deallocate seats.", status: "planned" },
      { label: "Usage reporting", description: "See usage statistics per seat.", status: "planned" },
    ],
  },

  // ── Engineering Education ───────────────────────────────────────────────
  {
    id: "EDU-013",
    group: "engineering-education",
    route: "/app/education/engineering/cad-fundamentals",
    name: "CAD Fundamentals",
    icon: "📐",
    intro:
      "Interactive CAD lessons using the real OCCT kernel: sketching, primitives, extrusion, and parametric modelling.",
    status: "live",
    capabilities: [
      { label: "Sketching lessons", description: "Learn sketching planes, coordinates, primitives, and constraints.", status: "live" },
      { label: "Extrusion exercises", description: "Build solids from sketches with kernel-verified volumes.", status: "live" },
      { label: "Parametric modelling", description: "Use the live modelling panel for boolean, fillet, chamfer, loft, sweep, revolve.", status: "live" },
      { label: "STEP import/export", description: "Import and inspect STEP files with isolated parsing.", status: "live" },
    ],
  },
  {
    id: "EDU-014",
    group: "engineering-education",
    route: "/app/education/engineering/gdt-tolerancing",
    name: "GD&T & Tolerancing",
    icon: "📏",
    intro:
      "Learn dimensioning, tolerancing, and GD&T with real examples and self-check exercises.",
    status: "live",
    capabilities: [
      { label: "Tolerance concepts", description: "Understand why tolerances exist and how they work.", status: "live" },
      { label: "GD&T symbols", description: "Learn feature control frames, datums, and symbols.", status: "live" },
      { label: "ISO 2768", description: "General tolerances and title-block conventions.", status: "live" },
      { label: "Verification exercises", description: "Compute tolerance values and check against expected.", status: "live" },
    ],
  },
  {
    id: "EDU-015",
    group: "engineering-education",
    route: "/app/education/engineering/materials-machining",
    name: "Materials & Machining",
    icon: "⚙️",
    intro:
      "Material selection, feeds and speeds, and machining fundamentals with real engineering calculations.",
    status: "live",
    capabilities: [
      { label: "Material properties", description: "Compare density, stiffness, strength, and cost.", status: "live" },
      { label: "Feeds & speeds", description: "Compute RPM, feed rate, and MRR with real formulas.", status: "live" },
      { label: "Tool materials", description: "HSS vs. carbide selection and trade-offs.", status: "live" },
      { label: "Verification exercises", description: "Compute specific strength, spindle speed, and more.", status: "live" },
    ],
  },
  {
    id: "EDU-016",
    group: "engineering-education",
    route: "/app/education/engineering/fea-validation",
    name: "FEA & Validation",
    icon: "🔬",
    intro:
      "Introduction to finite element analysis, mesh quality, boundary conditions, and stress verification.",
    status: "live",
    capabilities: [
      { label: "FEA concepts", description: "Mesh elements, boundary conditions, and convergence.", status: "live" },
      { label: "Stress calculations", description: "Hand-check F/A, von Mises, and safety factor.", status: "live" },
      { label: "Kernel FEA", description: "Run FEA on real geometry in the workbench.", status: "live" },
      { label: "Validation reports", description: "Generate validation evidence (inputs, mesh, stresses, safety verdict) from a structural FEA run in this session.", status: "live" },
    ],
  },
];

export const EDUCATION_SCREEN_COUNT = EDUCATION_SCREENS.length;