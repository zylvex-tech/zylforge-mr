/**
 * ZylForge media manifest — the single typed index of every image/video slot
 * in the desktop pack (Master Prompt C, Step 2).
 *
 * Contract:
 *  - `path` is the FINAL filename (root-relative, served from `public/`).
 *    Placeholders ship with the exact final name so wiring can be tested
 *    before the real artwork lands.
 *  - `status: "placeholder"` → a neutral graphite gradient file exists on disk.
 *  - `status: "shipped"`    → the real artwork exists on disk.
 *  - `status: "missing"`    → NO file exists yet; components must render an
 *    honest "awaiting capture" panel instead of an <img>. Real-screenshot
 *    slots stay `missing` until a genuine capture is committed — generated
 *    art must never stand in for a real screenshot.
 *  - `manifest.test.ts` fails if status and disk state disagree.
 */

export type MediaPlacement =
  | "section-banner"
  | "about-banner"
  | "auth-bg"
  | "hero-welcome"
  | "cover"
  | "figure"
  | "video"
  | "poster";

export type MediaStatus = "placeholder" | "shipped" | "missing";

export type MediaEntry = {
  readonly id: string;
  /** Final filename, root-relative (e.g. "/media/sections/tutorials-banner.webp"). */
  readonly path: string;
  /** Describes the FINAL artwork; placeholders say so honestly in the alt text. */
  readonly alt: string;
  /** CSS aspect-ratio value, e.g. "1600/480". */
  readonly ratio: `${number}/${number}`;
  readonly placement: MediaPlacement;
  readonly status: MediaStatus;
  /** Images below the fold are lazy; the visible hero is not. */
  readonly lazy: boolean;
  readonly note?: string;
};

const sectionLabels: Record<string, string> = {
  tutorials: "Tutorials",
  learning: "Learning Center",
  "user-guide": "User Guide",
  manuals: "Engineering Manuals",
  documentation: "Documentation",
  concepts: "Engineering Concepts",
  commands: "Command Reference",
  api: "API Reference",
  "ai-guide": "AI Engineering Guide",
  troubleshooting: "Troubleshooting",
  "whats-new": "What's New",
  "release-notes": "Release Notes",
  report: "Report a Problem",
  shortcuts: "Keyboard Shortcuts",
  diagnostics: "Diagnostics",
};

const sectionEntries: MediaEntry[] = Object.entries(sectionLabels).map(
  ([slug, label]) => {
    // Sections whose banner artwork is shipped (Step 4) carry real alt text;
    // the rest stay honest placeholders awaiting the generated art pack.
    const shipped: Record<string, string> = {
      documentation:
        "Technical drawings arranged like a library — Documentation section banner",
    };
    const isShipped = slug in shipped;
    return {
      id: `section-${slug}`,
      path: `/media/sections/${slug}-banner.webp`,
      alt: isShipped
        ? shipped[slug]
        : `${label} section banner — placeholder gradient, final artwork pending`,
      ratio: "1600/480",
      placement: "section-banner",
      status: isShipped ? "shipped" : "placeholder",
      lazy: true,
    };
  },
);

const coverSlugs = [
  "admin-start",
  "advanced-engineering",
  "ai-assistant",
  "ai-model-explanation",
  "ai-workflows",
  "automation",
  "drawing-dxf-export",
  "evaluating-constraints",
  "exporting",
  "first-project",
  "format-conversion",
  "geometry-validation",
  "importing-cad",
  "inspecting-geometry",
  "instructor-start",
  "loft",
  "parametric",
  "plugins",
  "proof-of-geometry",
  "quick-parts",
  "recording-a-decision",
  "sketch-editing-undo",
  "sketch-solver-diagnostics",
  "split-body-and-path-pattern",
  "student-start",
  "threads-and-helical-sweeps",
  "validation",
  "workflow",
  "workspace",
];

const coverEntries: MediaEntry[] = coverSlugs.map((slug) => {
  // Covers shipped in Step 4, converted from the owner's 2K source artwork.
  // The remaining 12 slugs stay placeholders awaiting the generated pack.
  const shipped: Record<string, string> = {
    "admin-start": "Heavy vault door mechanism with gears — admin start tutorial cover",
    "advanced-engineering": "Blueprint and precision tools on a workbench — advanced engineering tutorial cover",
    "ai-assistant": "Neural lattice merging into machined metal — AI assistant tutorial cover",
    "ai-workflows": "Forge shaping a mechanical part — AI workflows tutorial cover",
    automation: "Glowing cube outline unfolding into a solid — automation tutorial cover",
    "drawing-dxf-export": "Technical drawings arranged in sets — drawing and DXF export tutorial cover",
    "first-project": "Sketch with glowing abstract symbols — first project tutorial cover",
    "format-conversion": "Geometric shapes flowing into a solid — format conversion tutorial cover",
    "importing-cad": "Engineering models linked in space — CAD import tutorial cover",
    "inspecting-geometry": "Machined dials and calibration gauges — geometry inspection tutorial cover",
    "instructor-start": "Engineering lab hall at dusk — instructor start tutorial cover",
    parametric: "Parametric assembly of gears — parametric engineering tutorial cover",
    "sketch-solver-diagnostics": "Machined metal surface with machined lines — sketch solver diagnostics tutorial cover",
    "student-start": "Blueprint paper with compass and a model — student start tutorial cover",
    "threads-and-helical-sweeps": "Cutaway solid with internal threads — threads and helical sweeps tutorial cover",
    workflow: "Parametric mechanical part being machined — engineering workflow tutorial cover",
    workspace: "Engineering bench with floating holographic models — workspace tutorial cover",
  };
  const isShipped = slug in shipped;
  return {
    id: `cover-${slug}`,
    path: `/media/covers/${slug}-cover.webp`,
    alt: isShipped
      ? shipped[slug]
      : `Cover artwork for the ${slug.replace(/-/g, " ")} tutorial — placeholder gradient, final artwork pending`,
    ratio: "800/450",
    placement: "cover",
    status: isShipped ? "shipped" : "placeholder",
    lazy: true,
  };
});

/**
 * Real-screenshot slots. `status: "missing"` is deliberate: only a genuine
 * capture of the running app may fill these. Final filenames are fixed here
 * so captures can be dropped in without touching call sites.
 */
const shotSpecs: Array<{ id: string; file: string; alt: string }> = [
  {
    id: "shot-workbench-overview",
    file: "workbench-overview.png",
    alt: "ZylForge engineering workbench with a part loaded",
  },
  {
    id: "shot-first-project",
    file: "first-project.png",
    alt: "First Project tutorial: a new part created from a sketch",
  },
  {
    id: "shot-sketch-extrude",
    file: "sketch-extrude.png",
    alt: "Sketch profile being extruded into a solid",
  },
  {
    id: "shot-approval-gate",
    file: "approval-gate.png",
    alt: "AI tool call waiting at the human approval gate",
  },
  {
    id: "shot-import-step",
    file: "import-step.png",
    alt: "STEP import with unit and geometry validation results",
  },
  {
    id: "shot-validation-panel",
    file: "validation-panel.png",
    alt: "Geometry validation panel showing kernel-witnessed results",
  },
  {
    id: "shot-diagnostics",
    file: "diagnostics.png",
    alt: "Diagnostics page showing provider and kernel state",
  },
  {
    id: "shot-occt-modelling",
    file: "occt-modelling.png",
    alt: "OCCT solid modelling operations applied to a body",
  },
];

const shotEntries: MediaEntry[] = shotSpecs.map(({ id, file, alt }) => ({
  id,
  path: `/media/shots/${file}`,
  alt,
  ratio: "16/9",
  placement: "figure",
  status: "missing",
  lazy: true,
  note: "Real screenshot slot — capture from the running app; never fill with generated art.",
}));

export const MEDIA: readonly MediaEntry[] = [
  ...sectionEntries,
  {
    id: "brand-about-banner",
    path: "/media/brand/about-banner.webp",
    alt: "Solid object enclosed by a lattice structure — About ZylForge banner",
    ratio: "1600/480",
    placement: "about-banner",
    status: "shipped",
    lazy: true,
  },
  {
    id: "brand-auth-bg",
    path: "/media/brand/auth-bg.webp",
    alt: "Dark architectural geometry — sign-in background",
    ratio: "16/9",
    placement: "auth-bg",
    status: "shipped",
    lazy: false,
    note: "Visible on first paint of Sign In; keep the file small.",
  },
  {
    id: "brand-hero-welcome",
    path: "/media/brand/hero-welcome.webp",
    alt: "Workspace welcome hero — placeholder gradient, final artwork pending",
    ratio: "16/9",
    placement: "hero-welcome",
    status: "placeholder",
    lazy: false,
    note: "Visible hero — not lazy-loaded.",
  },
  ...coverEntries,
  ...shotEntries,
  {
    id: "video-hero-loop",
    path: "/media/video/hero-loop.webm",
    alt: "",
    ratio: "16/9",
    placement: "video",
    status: "shipped",
    lazy: false,
    note: "Decorative loop; alt='' because the poster carries the meaning. Pauses with reduced motion.",
  },
  {
    id: "poster-hero-loop",
    path: "/media/video/hero-loop-poster.webp",
    alt: "Workspace hero video poster — wireframe part rotating on the forge bed",
    ratio: "16/9",
    placement: "poster",
    status: "shipped",
    lazy: false,
  },
  {
    id: "video-splash-intro",
    path: "/media/video/splash-intro.webm",
    alt: "",
    ratio: "16/9",
    placement: "video",
    status: "shipped",
    lazy: false,
    note: "Launch splash, preload=metadata, pausable, ≤6 s, once per session (the splash overlay itself leaves on boot).",
  },
  {
    id: "poster-splash-intro",
    path: "/media/video/splash-intro-poster.webp",
    alt: "Splash intro video poster — spark igniting into the forged Z mark",
    ratio: "16/9",
    placement: "poster",
    status: "shipped",
    lazy: false,
  },
] as const satisfies readonly MediaEntry[];

const byId = new Map<string, MediaEntry>(MEDIA.map((entry) => [entry.id, entry]));

export function getMedia(id: string): MediaEntry | undefined {
  return byId.get(id);
}

/** Every entry that has no file on disk yet (exact final filenames). */
export function missingMedia(): MediaEntry[] {
  return MEDIA.filter((entry) => entry.status === "missing");
}

/** Every placeholder still waiting for the owner's generated artwork. */
export function placeholderMedia(): MediaEntry[] {
  return MEDIA.filter((entry) => entry.status === "placeholder");
}
