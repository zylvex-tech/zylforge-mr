export type ResourceKind = "Lesson" | "Guide" | "Worksheet";

export interface LearnResource {
  id: string;
  title: string;
  summary: string;
  category: string;
  level: "Foundation" | "Intermediate";
  kind: ResourceKind;
  duration: string;
  platform: "Web";
  href: string;
  availability: "Published" | "In preparation";
  prerequisites: string;
}

/**
 * Curated, supported entries only. Future resource formats have a home in the
 * model, but no file is advertised until it exists and is individually reviewed.
 */
export const learnResources: LearnResource[] = [
  {
    id: "LR-001",
    title: "Units and estimation",
    summary:
      "Estimate the mass of a simple steel blank while keeping every unit and assumption visible.",
    category: "Measurement and units",
    level: "Foundation",
    kind: "Lesson",
    duration: "12 min",
    platform: "Web",
    href: "/learn/foundations/units-and-estimation/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-002",
    title: "Coordinates and clearance",
    summary:
      "Locate a feature from an origin and check the edge clearance that a dimension actually leaves.",
    category: "Measurement and units",
    level: "Foundation",
    kind: "Lesson",
    duration: "10 min",
    platform: "Web",
    href: "/learn/foundations/coordinates-and-clearance/",
    availability: "Published",
    prerequisites: "Basic units",
  },
  {
    id: "LR-003",
    title: "Mass and weight",
    summary:
      "Use volume, density and a clearly stated assumption to reason about physical mass.",
    category: "Engineering fundamentals",
    level: "Foundation",
    kind: "Lesson",
    duration: "10 min",
    platform: "Web",
    href: "/learn/foundations/mass-and-weight/",
    availability: "Published",
    prerequisites: "Basic units",
  },
  {
    id: "LR-017",
    title: "Read a tolerance range",
    summary:
      "Turn a nominal dimension and a plus-or-minus value into an illustrative range, then keep arithmetic separate from inspection approval.",
    category: "Measurement and units",
    level: "Foundation",
    kind: "Lesson",
    duration: "12 min",
    platform: "Web",
    href: "/learn/foundations/tolerance-range/",
    availability: "Published",
    prerequisites: "Basic units",
  },
  {
    id: "LR-004",
    title: "Preparing a fabrication brief",
    summary:
      "Organise the facts a reviewer needs before a fabrication request can be scoped responsibly.",
    category: "Job Pack preparation",
    level: "Foundation",
    kind: "Guide",
    duration: "8 min",
    platform: "Web",
    href: "/docs/services/job-pack-guide/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-005",
    title: "Job Pack input checklist",
    summary:
      "Check materials, dimensions, quantities, inspection expectations and open decisions before review.",
    category: "Job Pack preparation",
    level: "Foundation",
    kind: "Worksheet",
    duration: "6 min",
    platform: "Web",
    href: "/docs/services/input-checklist/",
    availability: "Published",
    prerequisites: "A requirement or sketch",
  },
  {
    id: "LR-006",
    title: "Geometry and modelling concepts",
    summary:
      "Understand why an attractive shape is not, by itself, a verified engineering answer.",
    category: "CAD concepts",
    level: "Foundation",
    kind: "Guide",
    duration: "7 min",
    platform: "Web",
    href: "/docs/engineering/geometry/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-007",
    title: "Evidence in engineering workflows",
    summary:
      "Separate an output from the record that explains how it was produced and reviewed.",
    category: "Safety and inspection",
    level: "Intermediate",
    kind: "Guide",
    duration: "9 min",
    platform: "Web",
    href: "/docs/services/review-acceptance/",
    availability: "Published",
    prerequisites: "A completed brief",
  },
  {
    id: "LR-008",
    title: "ZylCode evidence and review",
    summary:
      "A conceptual guide to reviewable software workflow; it is not a product procedure or download guide.",
    category: "Software development for engineering systems",
    level: "Intermediate",
    kind: "Guide",
    duration: "8 min",
    platform: "Web",
    href: "/docs/zylcode/memory-evidence/",
    availability: "Published",
    prerequisites: "Basic project workflow",
  },
  {
    id: "LR-009",
    title: "Fabrication service overview",
    summary:
      "Understand the reviewed scope boundary of a fabrication Job Pack service.",
    category: "Fabrication planning",
    level: "Foundation",
    kind: "Guide",
    duration: "6 min",
    platform: "Web",
    href: "/docs/services/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-010",
    title: "Job Pack deliverables",
    summary:
      "Learn how drawings, notes and review records can be selected for an agreed scope.",
    category: "Job Pack preparation",
    level: "Foundation",
    kind: "Guide",
    duration: "7 min",
    platform: "Web",
    href: "/docs/services/deliverables/",
    availability: "Published",
    prerequisites: "A basic brief",
  },
  {
    id: "LR-011",
    title: "Engineering product direction",
    summary:
      "Read the current evidence boundary for the engineering product direction.",
    category: "CAD concepts",
    level: "Foundation",
    kind: "Guide",
    duration: "5 min",
    platform: "Web",
    href: "/docs/engineering/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-012",
    title: "Analysis literacy",
    summary:
      "Learn why a result requires stated assumptions, checks and interpretation.",
    category: "Safety and inspection",
    level: "Intermediate",
    kind: "Guide",
    duration: "8 min",
    platform: "Web",
    href: "/docs/engineering/fea/",
    availability: "Published",
    prerequisites: "Basic geometry",
  },
  {
    id: "LR-013",
    title: "Manufacturing workflow concepts",
    summary:
      "Explore the questions that belong around a machining or fabrication process.",
    category: "Fabrication planning",
    level: "Intermediate",
    kind: "Guide",
    duration: "8 min",
    platform: "Web",
    href: "/docs/engineering/cam/",
    availability: "Published",
    prerequisites: "A defined part",
  },
  {
    id: "LR-014",
    title: "ZylCode project context",
    summary:
      "Understand the intended relationship between a project, its work and its review record.",
    category: "Software development for engineering systems",
    level: "Foundation",
    kind: "Guide",
    duration: "6 min",
    platform: "Web",
    href: "/docs/zylcode/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-015",
    title: "Android learning boundary",
    summary:
      "Read the current educational-preview boundary before relying on a platform claim.",
    category: "Engineering fundamentals",
    level: "Foundation",
    kind: "Guide",
    duration: "4 min",
    platform: "Web",
    href: "/docs/learn/android/",
    availability: "Published",
    prerequisites: "None",
  },
  {
    id: "LR-016",
    title: "Support and frequently asked questions",
    summary:
      "Find current public answers about scope, releases and responsible next actions.",
    category: "Safety and inspection",
    level: "Foundation",
    kind: "Guide",
    duration: "5 min",
    platform: "Web",
    href: "/docs/support/faq/",
    availability: "Published",
    prerequisites: "None",
  },
];
