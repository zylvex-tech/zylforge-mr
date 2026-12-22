// Gallery data salvaged from candidate-A, claim-scrubbed.
// Removed: false test counts (543 Tests, 26 Verified) and availability claims.
// Preserved: media classification system, category taxonomy, all descriptions.

// =====================================================================
// ZylForge — Gallery data
// Every item carries provenance and classification.
// Generated/placeholder media is labelled "Concept" or "Editorial".
// Real product captures are labelled accordingly.
// =====================================================================

export type MediaClass =
  | "Real product capture"
  | "Physical photograph"
  | "Generated artifact"
  | "Concept illustration"
  | "Prototype"
  | "Test evidence";

export type GalleryCategory =
  | "All"
  | "Engineering"
  | "ZylCode"
  | "Android"
  | "iOS"
  | "Services"
  | "Documents"
  | "Videos"
  | "Concepts"
  | "Evidence";

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: Exclude<GalleryCategory, "All">;
  classification: MediaClass;
  // Placeholder image uses an inline SVG data URI — no fabricated screenshots
  placeholderColor: string;
  aspect: "16:9" | "9:16" | "1:1" | "4:3";
  isVideo?: boolean;
  mediaManifestId?: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  // ---- Engineering ----
  {
    id: "eng-01",
    title: "ZylForge Desktop — Modelling Workspace",
    description:
      "The primary modelling environment showing parametric geometry on the OCCT kernel. Placeholder — genuine capture pending.",
    category: "Engineering",
    classification: "Concept illustration",
    placeholderColor: "#0a2a28",
    aspect: "16:9",
    mediaManifestId: "eng-desktop-modelling",
  },
  {
    id: "eng-02",
    title: "Assembly Constraints Viewer",
    description:
      "Exploded assembly view with mate constraints. Concept illustration of the assembly system.",
    category: "Engineering",
    classification: "Concept illustration",
    placeholderColor: "#0d1b2a",
    aspect: "16:9",
  },
  {
    id: "eng-03",
    title: "CAM Toolpath — Contour Strategy",
    description:
      "Toolpath visualisation for contour machining. Placeholder for genuine CAM output capture.",
    category: "Engineering",
    classification: "Concept illustration",
    placeholderColor: "#1a2333",
    aspect: "16:9",
    mediaManifestId: "eng-cam-toolpath",
  },
  {
    id: "eng-04",
    title: "BOM and Cut-List Report",
    description:
      "Structured bill-of-materials and cut-list layout. Placeholder for genuine document output.",
    category: "Documents",
    classification: "Concept illustration",
    placeholderColor: "#0f1a0f",
    aspect: "4:3",
    mediaManifestId: "eng-bom-report",
  },
  {
    id: "eng-05",
    title: "FEA Stress Visualisation",
    description:
      "Linear-elastic FEA result with von Mises stress display. Placeholder for verified solver output.",
    category: "Engineering",
    classification: "Concept illustration",
    placeholderColor: "#2a0d0d",
    aspect: "16:9",
  },
  {
    id: "eng-06",
    title: "Release Certificate — Ed25519",
    description:
      "Signed release certificate showing measurement fingerprints and approval chain. Test evidence from kernel verification.",
    category: "Evidence",
    classification: "Test evidence",
    placeholderColor: "#1a1a2e",
    aspect: "4:3",
  },

  // ---- ZylCode ----
  {
    id: "code-01",
    title: "ZylCode — Repository Understanding",
    description:
      "Dependency graph visualisation from repository analysis. Concept illustration.",
    category: "ZylCode",
    classification: "Concept illustration",
    placeholderColor: "#0a0d2a",
    aspect: "16:9",
    mediaManifestId: "code-repo-graph",
  },
  {
    id: "code-02",
    title: "Multi-Agent Planning Sequence",
    description:
      "Task decomposition and planning visualisation. Concept of the multi-agent workflow.",
    category: "ZylCode",
    classification: "Concept illustration",
    placeholderColor: "#0d1f1a",
    aspect: "16:9",
  },
  {
    id: "code-03",
    title: "Build and Verification Evidence",
    description:
      "Change summary with affected files and verification status. Placeholder for genuine CI output.",
    category: "ZylCode",
    classification: "Concept illustration",
    placeholderColor: "#1a231a",
    aspect: "4:3",
  },

  // ---- Android ----
  {
    id: "and-01",
    title: "ZylForge Learn — Android Lesson View",
    description:
      "Mobile lesson interface on Android. Placeholder for genuine app screenshot.",
    category: "Android",
    classification: "Concept illustration",
    placeholderColor: "#0d2a1a",
    aspect: "9:16",
    mediaManifestId: "learn-android-lesson",
  },
  {
    id: "and-02",
    title: "ZylForge Learn — Materials Library",
    description:
      "Materials library browser on Android. Concept of the mobile materials reference.",
    category: "Android",
    classification: "Concept illustration",
    placeholderColor: "#1a2a0d",
    aspect: "9:16",
  },
  {
    id: "and-03",
    title: "ZylForge Learn — Quiz Feedback",
    description: "Quiz result with progress indicator. Concept illustration.",
    category: "Android",
    classification: "Concept illustration",
    placeholderColor: "#2a1a0d",
    aspect: "9:16",
  },

  // ---- iOS ----
  {
    id: "ios-01",
    title: "ZylForge Learn — iPad Lesson",
    description:
      "Tablet-optimised lesson interface. Placeholder for genuine iPad screenshot.",
    category: "iOS",
    classification: "Concept illustration",
    placeholderColor: "#0d1a2a",
    aspect: "4:3",
    mediaManifestId: "learn-ipad-lesson",
  },
  {
    id: "ios-02",
    title: "ZylForge Learn — Achievements",
    description:
      "Achievement gallery and progress milestones. Concept illustration.",
    category: "iOS",
    classification: "Concept illustration",
    placeholderColor: "#2a0d1a",
    aspect: "9:16",
  },

  // ---- Services ----
  {
    id: "svc-01",
    title: "48-Hour Fabrication Job Pack",
    description:
      "Bound job pack containing drawings, BOM, cut list, material schedule, and costing. Concept of the deliverable.",
    category: "Documents",
    classification: "Concept illustration",
    placeholderColor: "#1a1a0d",
    aspect: "4:3",
    mediaManifestId: "svc-job-pack",
  },
  {
    id: "svc-02",
    title: "Workshop — Steel and Aluminium Stock",
    description:
      "Correctly identified steel sections laid out for fabrication. Placeholder for workshop photograph.",
    category: "Services",
    classification: "Concept illustration",
    placeholderColor: "#2a2a0d",
    aspect: "16:9",
    mediaManifestId: "svc-workshop-stock",
  },
  {
    id: "svc-03",
    title: "Fabrication Planning — Cut Sequence",
    description:
      "Organised fabrication sequence worksheet. Concept of the planning deliverable.",
    category: "Documents",
    classification: "Concept illustration",
    placeholderColor: "#0d2a2a",
    aspect: "4:3",
  },

  // ---- Videos ----
  {
    id: "vid-01",
    title: "Homepage Hero Film — Engineering Lifecycle",
    description:
      "Cinematic hero showing the engineering lifecycle from requirement to finished component. Placeholder — film to be produced.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#09090b",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-hero",
  },
  {
    id: "vid-02",
    title: "ZylForge Engineering Product Film",
    description:
      "15-second workflow film: requirement, geometry, assembly, drawing, BOM, workshop review. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#0a1a1a",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-engineering",
  },
  {
    id: "vid-03",
    title: "ZylCode Product Film",
    description:
      "12-second development workflow film: repository graph, planning, build, test, evidence. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#0a0a1a",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-zylcode",
  },
  {
    id: "vid-04",
    title: "ZylForge Learn Mobile Film",
    description:
      "15-second education film showing mobile learning across phone and tablet. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#0a1a0d",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-learn",
  },
  {
    id: "vid-05",
    title: "Fabrication Job Pack Service Film",
    description:
      "15-second service film: client sketch, engineering brief, drawings, BOM, workshop. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#1a1a0a",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-fabrication",
  },
  {
    id: "vid-06",
    title: "Nigeria to Global — Location Film",
    description:
      "10-second map transition from Port Harcourt to global engineering markets. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#0d0d2a",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-nigeria-global",
  },
  {
    id: "vid-07",
    title: "ZylForge Animated Logo Ident",
    description:
      "5-second logo animation with the official ZylForge compact-Z mark. Placeholder.",
    category: "Videos",
    classification: "Concept illustration",
    placeholderColor: "#09090b",
    aspect: "16:9",
    isVideo: true,
    mediaManifestId: "film-logo-ident",
  },

  // ---- Concepts ----
  {
    id: "conc-01",
    title: "Engineering OS — Concept Architecture",
    description:
      "System architecture diagram showing the local-first, air-gapped design. Concept illustration.",
    category: "Concepts",
    classification: "Concept illustration",
    placeholderColor: "#0d0d1a",
    aspect: "16:9",
  },
  {
    id: "conc-02",
    title: "AI Governance Flow — Propose, Approve, Prove",
    description:
      "The fail-closed governance architecture. AI proposes, human approves HMAC gate, kernel proves.",
    category: "Concepts",
    classification: "Concept illustration",
    placeholderColor: "#1a0d1a",
    aspect: "16:9",
  },

  // ---- Evidence ----
  {
    id: "evi-01",
    title: "Kernel Test Results",
    description:
      "Summary of OCCT kernel verification tests. Test evidence from the automated test suite.",
    category: "Evidence",
    classification: "Test evidence",
    placeholderColor: "#0a1a0a",
    aspect: "4:3",
  },
  {
    id: "evi-02",
    title: "Geometry Operations — Verified",
    description:
      "Catalogue of verified geometry operations on the OCCT kernel. Test evidence.",
    category: "Evidence",
    classification: "Test evidence",
    placeholderColor: "#0a0a1a",
    aspect: "4:3",
  },
];

export const GALLERY_FILTERS: GalleryCategory[] = [
  "All",
  "Engineering",
  "ZylCode",
  "Android",
  "iOS",
  "Services",
  "Documents",
  "Videos",
  "Concepts",
  "Evidence",
];
