export type MediaType =
  | "REAL_BUILD"
  | "REAL_PRODUCT_CAPTURE"
  | "RUNTIME_RECORDING"
  | "GENERATED_ARTIFACT"
  | "PHYSICAL_PHOTO"
  | "PHYSICAL_PHOTOGRAPH"
  | "EDITORIAL_MEDIA"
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
  /** The genuine capture that must eventually replace this media. */
  missingEvidence?: string;
  /** Published media location (relative to the site root), when shipped. */
  mediaSrc?: string;
  /** Poster image location, when shipped. */
  posterSrc?: string;
  /** Duration in seconds, for time-based media. */
  durationSeconds?: number;
}
const common = {
  version: "web-v1-local-2026-09-18",
  captureDate: "2026-09-18",
  platform: "Website / browser",
  approvalOwner: "Internal review pending",
  visibility: "PRIVATE_LOCAL_REVIEW" as const,
};
export const mediaManifest: MediaEntry[] = [
  {
    ...common,
    id: "rc2-engineering-concept",
    title: "Engineering bracket concept",
    product: "Engineering",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/public/media/editorial/engineering-concept.png",
    version: "RC2 local review",
    captureDate: "2026-09-21",
    claimSupported: "Conceptual engineering workflow only",
    knownLimitation:
      "Generated image; no real ZylForge product capture, validated model or manufacturing outcome.",
    alt: "Concept illustration of a machined bracket and a cyan wireframe echo",
    approvalOwner: "Internal editorial review pending",
    mediaSrc: "/media/editorial/engineering-concept.png",
  },
  {
    ...common,
    id: "rc2-learn-measurement-concept",
    title: "Learn measurement concept",
    product: "Learn",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/public/media/editorial/learn-measurement-concept.png",
    version: "RC2 local review",
    captureDate: "2026-09-22",
    claimSupported: "Editorial learning context only",
    knownLimitation:
      "Generated image; not a ZylForge product capture, measured sample or approved engineering result.",
    alt: "Conceptual engineering study with metal samples, a ruler, a caliper and graph paper",
    approvalOwner: "Internal editorial review pending",
    mediaSrc: "/media/editorial/learn-measurement-concept.png",
  },
  {
    ...common,
    id: "rc2-aeri-workbench-concept",
    title: "AERI workbench concept",
    product: "AERI",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/public/media/editorial/aeri-workbench-concept.png",
    version: "RC2 local review",
    captureDate: "2026-09-22",
    claimSupported: "Editorial AERI direction only",
    knownLimitation:
      "Generated scene; does not depict a real AERI site, participant, partner or impact outcome.",
    alt: "Concept scene of an unoccupied engineering learning workbench with tools and a small assembly",
    approvalOwner: "Internal editorial review pending",
    mediaSrc: "/media/editorial/aeri-workbench-concept.png",
  },
  {
    ...common,
    id: "rc2-services-planning-concept",
    title: "Services planning concept",
    product: "Services",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/public/media/editorial/services-planning-concept.png",
    version: "RC2 local review",
    captureDate: "2026-09-22",
    claimSupported: "Editorial fabrication planning context only",
    knownLimitation:
      "Generated scene; no actual customer pack, approved drawing or delivered service is represented.",
    alt: "Conceptual fabrication planning scene with metal stock, a blank drawing, a bracket and measuring tools",
    approvalOwner: "Internal editorial review pending",
    mediaSrc: "/media/editorial/services-planning-concept.png",
  },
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
    id: "brand-favicon",
    title: "Favicon",
    product: "Website",
    type: "GENERATED_ARTIFACT",
    evidenceStatus: "PROVISIONAL_LOCAL_RELEASE_CANDIDATE",
    source: "apps/web/public/favicon.svg",
    claimSupported: "Identity only",
    knownLimitation:
      "Derivative of the unchanged provisional compact mark. Production approval NOT GRANTED; trademark NOT VERIFIED.",
    alt: "ZylForge compact Z mark",
    approvalOwner: "Haroon Ahmed Amin",
  },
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
    id: "brand-film-web",
    title: "Zylvex brand film (web derivative)",
    product: "Website",
    type: "EDITORIAL_MEDIA",
    evidenceStatus: "EDITORIAL",
    source: "apps/web/public/media/video/zylvex-brand-film-web-720p.mp4",
    version: "Derived from zylvex-brand-film-clean.mp4 (owner-supplied master)",
    captureDate: "2026-09-18",
    platform: "Homepage / browser",
    claimSupported:
      "Brand and positioning only. Establishes no product capability, result, client or delivery.",
    knownLimitation:
      "Parent-company brand film, not product evidence. Audio track removed from the web derivative. Runtime shown is the full owner-supplied master. Labelled Concept/Editorial per MEDIA_PRODUCTION_BRIEF.md.",
    missingEvidence:
      "Genuine ZylForge Engineering product film captured from an installed build (MEDIA_PRODUCTION_BRIEF.md item 2).",
    alt: "Zylvex brand film: abstract engineering and precision-manufacturing visuals.",
    approvalOwner: "Haroon Ahmed Amin",
    mediaSrc: "/media/video/zylvex-brand-film-web-720p.mp4",
    posterSrc: "/media/video/zylvex-brand-film-poster.webp",
    durationSeconds: 245,
  },
  {
    ...common,
    id: "brand-film-source",
    title: "Zylvex brand film (source master)",
    product: "Website",
    type: "PROTOTYPE",
    evidenceStatus: "LOCAL_ONLY",
    source: "apps/web/public/media/video/source/zylvex-brand-film-clean.mp4",
    version: "Owner-supplied master (untracked)",
    captureDate: "2026-09-18",
    platform: "Local staging only",
    claimSupported:
      "None for publication. Provenance and rights recorded by the owner.",
    knownLimitation:
      "Never shipped: excluded by .gitignore and the prerender copy list. Held for derivative production only.",
    alt: "Source master of the Zylvex brand film; not published.",
    approvalOwner: "Haroon Ahmed Amin",
  },
  {
    ...common,
    id: "brand-film-poster",
    title: "Brand film poster (titanium engraving concept)",
    product: "Website",
    type: "CONCEPT_ILLUSTRATION",
    evidenceStatus: "CONCEPT",
    source: "apps/web/public/media/video/zylvex-brand-film-poster.webp",
    version: "Derived from owner-supplied 2K still (filename 20260811)",
    captureDate: "2026-08-11 (source filename)",
    platform: "Homepage / browser",
    claimSupported:
      "Editorial atmosphere only. Not a product interface or verified output.",
    knownLimitation:
      "Stylised titanium-engraving concept used as a poster frame. No ZylForge runtime or result is depicted.",
    alt: "Machined titanium surface with precision engraving; poster for the brand film.",
    posterSrc: "/media/video/zylvex-brand-film-poster.webp",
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
  ...importedEditorial(),
];

/**
 * Imported editorial JPEG/PNG files (untracked on disk, JPEG hashes locked by
 * check-media.mjs). These are third-party concept/editorial illustrations with
 * no verified connection to ZylForge output. They may illustrate pages only
 * with captions identifying them as concept or editorial art, and each records
 * the genuine evidence that must eventually replace it.
 */
function importedEditorial(): MediaEntry[] {
  const imported = (
    id: string,
    title: string,
    product: string,
    type: MediaType,
    source: string,
    claimSupported: string,
    limitation: string,
    missingEvidence: string,
    alt: string,
    evidenceStatus = "CONCEPT",
  ): MediaEntry => ({
    ...common,
    id,
    title,
    product,
    type,
    evidenceStatus,
    source,
    version: "Untracked import; filename stem 20260720",
    captureDate: "2026-07-20 (filename); provenance unverified",
    platform: "Imported still image; origin unverified",
    claimSupported,
    knownLimitation: limitation,
    missingEvidence,
    alt,
  });
  const dir = "apps/web/public/media/";
  return [
    imported(
      "editorial-hero-institute",
      "Engineering institute editorial concept",
      "Website",
      "EDITORIAL_MEDIA",
      dir + "hero/African_engineering_institute_su\u2026_2K_202607201443.jpeg",
      "Editorial atmosphere only",
      "AI-generated style editorial image. Not a ZylForge product output, facility or event.",
      "Genuine ZylForge Engineering desktop workbench capture (installed build, Windows, stated version).",
      "Stylised illustration of an engineering institute. Editorial concept, not a photograph of a real facility.",
    ),
    imported(
      "editorial-hero-collaboration",
      "Engineers collaborating editorial concept",
      "Website",
      "EDITORIAL_MEDIA",
      dir + "hero/Malik_and_Amara_collaborating_wo\u2026_202607201454.jpeg",
      "Editorial atmosphere only",
      "AI-generated style editorial image. Depicts no real people, clients or ZylForge usage.",
      "Genuine team or founder editorial photograph with cleared rights.",
      "Stylised illustration of engineers collaborating at a workbench. Editorial concept.",
    ),
    imported(
      "editorial-hero-laboratory",
      "Laboratory approach editorial concept",
      "Website",
      "EDITORIAL_MEDIA",
      dir + "hero/Man_standing_before_laboratory_w\u2026_202607201453.jpeg",
      "Editorial atmosphere only",
      "AI-generated style editorial image. Not a real workplace or event.",
      "Real Port Harcourt location photograph with cleared rights.",
      "Stylised illustration of an engineer before a laboratory wall. Editorial concept.",
    ),
    imported(
      "editorial-hero-static-fire",
      "Static fire test editorial concept",
      "Website",
      "EDITORIAL_MEDIA",
      dir + "hero/Rocket_static_fire_test_twilight_202607201447.jpeg",
      "Editorial atmosphere only",
      "AI-generated style editorial image. Not a ZylForge test; no physical test has been verified.",
      "Must be replaced by verified physical evidence or removed from promotional use.",
      "Stylised illustration of a rocket static-fire test at twilight. Editorial concept, not a record of any real test.",
    ),
    imported(
      "concept-cad-turbine",
      "CAD turbine concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir + "engineering/Aerospace_turbine_in_CAD_2K_202607201455.jpeg",
      "Illustrates engineering-design themes",
      "Not a ZylForge capture. Depicts no actual ZylForge output, solver or interface.",
      "Genuine ZylForge Engineering modelling view capture (same session as workbench capture).",
      "Stylised illustration of a turbine in a CAD environment. Concept art, not product software.",
    ),
    imported(
      "concept-animated-infographic",
      "Engineering lifecycle infographic concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir +
        "engineering/Animated_infographic_showing_Zyl\u2026_2K_202607201454.jpeg",
      "Illustrates workflow themes",
      "Not a ZylForge capture. Any product names shown are stylistic, not verified features.",
      "Purpose-built diagrams from verified capability scope.",
      "Stylised engineering-lifecycle infographic. Concept art.",
    ),
    imported(
      "concept-exploded-diagram",
      "Exploded engine diagram concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir +
        "engineering/Exploded_view_rocket_engine_diagram_202607201453 (1).jpeg",
      "Illustrates assembly-exploded-view themes",
      "Not a ZylForge model. No verified geometry operation is represented.",
      "Genuine ZylForge Engineering assembly/exploded-view capture.",
      "Stylised exploded-view rocket engine diagram. Concept art.",
    ),
    imported(
      "concept-mathematics",
      "Mathematics-to-engineering concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir +
        "engineering/Mathematics_transitions_into_eng\u2026_2K_202607201446.jpeg",
      "Illustrates analysis themes",
      "Not a ZylForge solver result. No accuracy or benchmark meaning.",
      "Verified analysis-view capture only if validated runtime evidence exists.",
      "Stylised illustration of mathematics transitioning into an engineering model. Concept art.",
    ),
    imported(
      "concept-welding-robots",
      "Welding robots concept",
      "Services",
      "CONCEPT_ILLUSTRATION",
      dir + "engineering/Robotic_arms_welding_steel_chassis_202607201454.jpeg",
      "Illustrates fabrication themes",
      "Not a record of delivered work or a real workshop.",
      "Real fabrication process photograph with cleared rights.",
      "Stylised illustration of robotic arms welding a steel chassis. Concept art.",
    ),
    imported(
      "concept-steel-lifecycle",
      "Steel part lifecycle concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir + "engineering/Steel_part_lifecycle_stages_2K_202607201453.jpeg",
      "Illustrates requirement-to-part themes",
      "Not a ZylForge workflow capture.",
      "Genuine ZylForge Engineering BOM/cut-list or report output capture.",
      "Stylised illustration of steel part lifecycle stages. Concept art.",
    ),
    imported(
      "concept-fea-turbine",
      "Turbine FEA concept",
      "Engineering",
      "CONCEPT_ILLUSTRATION",
      dir +
        "engineering/Titanium_turbine_blade_FEA_simul\u2026_202607201447.jpeg",
      "Illustrates simulation themes",
      "Not a ZylForge analysis result. No numeric accuracy or benchmark meaning.",
      "Verified analysis-view capture only if validated runtime evidence exists.",
      "Stylised illustration of a titanium turbine blade simulation. Concept art.",
    ),
    imported(
      "concept-ar-engineer",
      "AR engineer concept",
      "Learn",
      "CONCEPT_ILLUSTRATION",
      dir + "learn/AI_engineer_with_AR_XR_specialist_202607201447.jpeg",
      "Illustrates learning themes",
      "Not a ZylForge Learn capture; depicts no real application interface.",
      "Genuine Android device capture of the installed learning build.",
      "Stylised illustration of an AI engineer and AR/XR specialist. Concept art.",
    ),
    imported(
      "concept-ar-welding",
      "TIG welding AR learning concept",
      "Learn",
      "CONCEPT_ILLUSTRATION",
      dir + "learn/Engineer_learns_TIG_welding_AR_202607201455.jpeg",
      "Illustrates learning themes",
      "Not a ZylForge Learn lesson; educational geometry previews are separate and visual only.",
      "Genuine Android capture of one lesson and one geometry preview.",
      "Stylised illustration of an engineer learning TIG welding with AR overlays. Concept art.",
    ),
    imported(
      "concept-ar-students",
      "Students with AR visors concept",
      "Learn",
      "CONCEPT_ILLUSTRATION",
      dir + "learn/Students_using_AR_visors_2K_202607201454.jpeg",
      "Illustrates institutional learning themes",
      "Not a record of an institution pilot or deployment.",
      "Institutional imagery only after a real, approved pilot exists.",
      "Stylised illustration of students using AR visors. Concept art.",
    ),
    imported(
      "concept-aerospace-component",
      "Finished aerospace component concept",
      "Services",
      "CONCEPT_ILLUSTRATION",
      dir + "services/Aerospace_component_finished_by_\u2026_202607201454.jpeg",
      "Illustrates fabrication quality themes",
      "Not a fabricated ZylForge part or client deliverable.",
      "Approved sample job pack plus real workshop photograph with cleared rights.",
      "Stylised illustration of a finished aerospace component. Concept art.",
    ),
    imported(
      "concept-prototyping-institute",
      "Prototyping institute concept",
      "Services",
      "CONCEPT_ILLUSTRATION",
      dir +
        "services/Engineering_institute_with_proto\u2026_2K_202607201455.jpeg",
      "Illustrates workshop themes",
      "Not a real facility or delivered engagement.",
      "Real workshop or facility photograph with cleared rights.",
      "Stylised illustration of an engineering institute prototyping space. Concept art.",
    ),
    imported(
      "concept-workshop-engineer",
      "Workshop engineer concept",
      "Services",
      "CONCEPT_ILLUSTRATION",
      dir + "services/Mechanical_engineer_in_workshop_2K_202607201447.jpeg",
      "Illustrates workshop themes",
      "Not a record of delivered work.",
      "Real fabrication process photograph with cleared rights.",
      "Stylised illustration of a mechanical engineer at work in a workshop. Concept art.",
    ),
    imported(
      "concept-satellite-cleanroom",
      "Satellite assembly cleanroom concept",
      "Services",
      "CONCEPT_ILLUSTRATION",
      dir +
        "services/Satellite_assembly_cleanroom_tec\u2026_2K_202607201454.jpeg",
      "Illustrates precision-assembly themes",
      "Not a ZylForge project. No aerospace programme is represented.",
      "Verified physical evidence or removal from promotional use.",
      "Stylised illustration of satellite assembly in a cleanroom. Concept art.",
    ),
    imported(
      "unverified-evidence-1",
      "Unverified evidence PNG 1",
      "Website",
      "PROTOTYPE",
      dir + "evidence/Zylforge1.png",
      "None — provenance unverified",
      "UNVERIFIED origin. Must not be presented as ZylForge product evidence pending provenance review.",
      "Provenance record (source, date, rights) or removal.",
      "Unverified image pending provenance review; not presented as product evidence.",
      "UNVERIFIED",
    ),
    imported(
      "unverified-evidence-2",
      "Unverified evidence PNG 2",
      "Website",
      "PROTOTYPE",
      dir + "evidence/ZylforgeCollatzz.png",
      "None — provenance unverified",
      "UNVERIFIED origin; name suggests an unrelated project. Pending provenance review.",
      "Provenance record (source, date, rights) or removal.",
      "Unverified image pending provenance review; not presented as product evidence.",
      "UNVERIFIED",
    ),
    imported(
      "unverified-evidence-3",
      "Unverified evidence PNG 3",
      "Website",
      "PROTOTYPE",
      dir + "evidence/ZylforgeHarmoniaXR.png",
      "None — provenance unverified",
      "UNVERIFIED origin; name matches an unrelated project directory. Pending provenance review.",
      "Provenance record (source, date, rights) or removal.",
      "Unverified image pending provenance review; not presented as product evidence.",
      "UNVERIFIED",
    ),
    imported(
      "unverified-evidence-4",
      "Unverified evidence PNG 4",
      "Website",
      "PROTOTYPE",
      dir + "evidence/ZylforgePrecisionMusic.png",
      "None — provenance unverified",
      "UNVERIFIED origin; name suggests an unrelated project. Pending provenance review.",
      "Provenance record (source, date, rights) or removal.",
      "Unverified image pending provenance review; not presented as product evidence.",
      "UNVERIFIED",
    ),
  ];
}
