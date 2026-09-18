export type MediaType =
  | "REAL_BUILD"
  | "RUNTIME_RECORDING"
  | "GENERATED_ARTIFACT"
  | "PHYSICAL_PHOTO"
  | "TEST_EVIDENCE"
  | "CONCEPT_ILLUSTRATION"
  | "PROTOTYPE";
export interface MediaEntry {
  id: string;
  title: string;
  product: string;
  type: MediaType;
  evidenceStatus: string;
  source: string;
  version: string;
  captureDate: string;
  platform: string;
  claimSupported: string;
  knownLimitation: string;
  alt: string;
  approvalOwner: string;
  visibility: "PRIVATE_LOCAL_REVIEW";
}
const common = {
  version: "web-v1-local-2026-09-18",
  captureDate: "2026-09-18",
  platform: "Website / browser",
  approvalOwner: "Internal review pending",
  visibility: "PRIVATE_LOCAL_REVIEW" as const,
};
export const mediaManifest: MediaEntry[] = [
  ...["full-dark", "full-light", "monochrome", "compact"].map(
    (variant): MediaEntry => ({
      ...common,
      id: "brand-" + variant,
      title: "ZylForge " + variant,
      product: "Brand",
      type: "GENERATED_ARTIFACT",
      evidenceStatus: "PROVISIONAL_LOCAL_RELEASE_CANDIDATE",
      source:
        "apps/web/public/media/brand/" +
        (variant === "compact"
          ? "zylforge-mark-compact.svg"
          : "zylforge-logo-" + variant + ".svg"),
      captureDate: "2026-09-17",
      claimSupported: "Identity only; scoped exception in ASSET_REGISTER.md",
      knownLimitation:
        "Production approval NOT GRANTED; trademark NOT VERIFIED. Native gradients/live font dependencies retained. Monochrome limited to documented dark-ground usage.",
      alt: "ZylForge — Engineering OS by Zylvex Technologies",
      approvalOwner: "Haroon Ahmed Amin",
    }),
  ),
  {
    ...common,
    id: "hero-concept",
    title: "Intent to review",
    product: "Engineering",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/src/site/Home.tsx",
    claimSupported: "Conceptual workflow only",
    knownLimitation: "No genuine product capture, dimensions or solver result",
    alt: "Conceptual bracket connected to requirement, model, job pack and review.",
  },
  {
    ...common,
    id: "engineering-flow",
    title: "Requirement to verification",
    product: "Engineering",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/src/site/Home.tsx",
    claimSupported: "Intended engineering process",
    knownLimitation: "Does not establish available end-to-end workflow",
    alt: "Requirement, model, drawing, job pack, fabrication, physical result, verification.",
  },
  {
    ...common,
    id: "zylcode-flow",
    title: "Project to evidence",
    product: "ZylCode",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "PLANNED",
    source: "apps/web/src/site/Home.tsx",
    claimSupported: "Planned development workflow",
    knownLimitation: "No product-specific verified runtime capture",
    alt: "Project, understand, plan, build, run, inspect, repair, verify, evidence.",
  },
  ...["Android", "iOS"].map((platform): MediaEntry => ({
    ...common,
    id: platform.toLowerCase() + "-placeholder",
    title: platform + " capture pending",
    product: "Learn",
    type: "PROTOTYPE",
    evidenceStatus: "PLACEHOLDER",
    source: "apps/web/src/site/Media.tsx",
    platform,
    claimSupported: "Missing evidence is explicit",
    knownLimitation: "No verified device screenshot or distribution record",
    alt:
      platform +
      " runtime capture pending. No application screen is represented.",
  })),
  {
    ...common,
    id: "job-pack-outline",
    title: "Sample document structure",
    product: "Services",
    type: "GENERATED_ARTIFACT",
    evidenceStatus: "SAMPLE",
    source: "apps/web/src/site/Home.tsx",
    claimSupported: "Possible document sections",
    knownLimitation: "No approved quantities, costing or engineering results",
    alt: "Sample job pack outline with requirements, BOM, cut list, costing and inspection notes.",
  },
  {
    ...common,
    id: "data-boundary",
    title: "Local and connected work",
    product: "Engineering",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/src/site/Media.tsx",
    claimSupported: "Separate local and external-provider contexts",
    knownLimitation: "Not an audited egress or security architecture",
    alt: "Local workspace connects optionally to an external provider after configuration review.",
  },
  {
    ...common,
    id: "evidence-categories",
    title: "Evidence categories",
    product: "Platform",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/src/site/Media.tsx",
    claimSupported: "Source, test and runtime evidence differ",
    knownLimitation: "Category symbols are not product evidence thumbnails",
    alt: "Source record, test artifact and runtime capture categories.",
  },
  {
    ...common,
    id: "social-preview",
    title: "Website social preview",
    product: "Website",
    type: "GENERATED_ARTIFACT",
    evidenceStatus: "LOCAL_REVIEW",
    source: "apps/web/public/media/social/og-image.png",
    claimSupported: "Positioning only",
    knownLimitation:
      "Not a product capture or production-approved publication asset",
    alt: "Build software. Engineer the physical world. Engineering OS by Zylvex Technologies.",
  },
  {
    ...common,
    id: "app-icon",
    title: "Compact application icon",
    product: "Website",
    type: "GENERATED_ARTIFACT",
    evidenceStatus: "PROVISIONAL_LOCAL_RELEASE_CANDIDATE",
    source: "apps/web/public/media/brand/apple-touch-icon.png",
    claimSupported: "Identity only",
    knownLimitation:
      "Raster derivative of unchanged provisional compact SVG. Production approval NOT GRANTED; trademark NOT VERIFIED.",
    alt: "ZylForge compact Z mark",
    approvalOwner: "Haroon Ahmed Amin",
  },
];
