/**
 * Route-specific components, split out of the initial bundle.
 *
 * # Why
 *
 * `App.tsx` statically imported every route component, so a visitor reading
 * `/trust/` downloaded the Gallery, the Job Pack builder, the documentation
 * search, the course catalogue and the video index — and, through
 * `Discovery`/`AssistantShell`, the entire content tree.
 *
 * Measured with a chunk-splitting build, the content modules alone were
 * **1,260 kB of a 1,552 kB client bundle**. Only a handful of the 98 routes
 * need any given one of these components, so each becomes its own chunk and is
 * fetched only by the routes that render it.
 *
 * Each entry is written out explicitly rather than through a generic helper:
 * the props of `ServiceDetail` and `DocArticlePage` are then checked by
 * TypeScript instead of being widened away by a cast.
 *
 * # Server rendering
 *
 * These are `lazy`, so `renderToStaticMarkup` would emit the Suspense fallback
 * and strip the content from the prerendered HTML — which would collapse the
 * `check:depth` word counts. `entry-server.tsx` therefore uses
 * `renderToPipeableStream` and waits for `onAllReady`, which resolves every
 * boundary before the HTML is written. `check:depth` is the regression signal:
 * if a boundary stops resolving, the word counts fall and the gate goes red.
 */
import { lazy } from "react";

// --- Discovery: content/pages ----------------------------------------------
export const SearchPage = lazy(() =>
  import("./Discovery").then((m) => ({ default: m.SearchPage })),
);
export const GalleryPage = lazy(() =>
  import("./Discovery").then((m) => ({ default: m.GalleryPage })),
);
export const FaqPage = lazy(() =>
  import("./Discovery").then((m) => ({ default: m.FaqPage })),
);
export const ComparisonPage = lazy(() =>
  import("./Discovery").then((m) => ({ default: m.ComparisonPage })),
);

// --- Documentation: content/docs-articles + content/docs-taxonomy ----------
export const DocsExperience = lazy(() =>
  import("./DocsExperience").then((m) => ({ default: m.DocsExperience })),
);
// Deliberately a separate module from `DocsExperience`. Both used to resolve
// from `./DocsExperience`, which imports the documentation corpus, so all 49
// doc routes downloaded 752.88 kB to render one article (measured 2026-09-28:
// 933.7 kB per doc route). `DocArticlePage` imports no content at all now.
export const DocArticlePage = lazy(() =>
  import("./DocArticlePage").then((m) => ({ default: m.DocArticlePage })),
);

// --- Media and resources: content/media-manifest, content/learn-resources --
export const VideosIndex = lazy(() =>
  import("./VideosIndex").then((m) => ({ default: m.VideosIndex })),
);
export const ResourceLibrary = lazy(() =>
  import("./ResourceLibrary").then((m) => ({ default: m.ResourceLibrary })),
);
export const CourseCatalogue = lazy(() =>
  import("./CourseCatalogue").then((m) => ({ default: m.CourseCatalogue })),
);

// --- Assistant: content/pages ----------------------------------------------
export const AssistantShell = lazy(() =>
  import("./AssistantShell").then((m) => ({ default: m.AssistantShell })),
);

// --- Learn: lessons and paths ----------------------------------------------
export const LearnHub = lazy(() =>
  import("./LearningExperience").then((m) => ({ default: m.LearnHub })),
);
export const UnitsLesson = lazy(() =>
  import("./LearningExperience").then((m) => ({ default: m.UnitsLesson })),
);
export const LearningPaths = lazy(() =>
  import("./LearningPaths").then((m) => ({ default: m.LearningPaths })),
);
export const CoordinatesLesson = lazy(() =>
  import("./LearningPaths").then((m) => ({ default: m.CoordinatesLesson })),
);
export const MassWeightLesson = lazy(() =>
  import("./LearningPaths").then((m) => ({ default: m.MassWeightLesson })),
);
export const ToleranceLesson = lazy(() =>
  import("./LearningPaths").then((m) => ({ default: m.ToleranceLesson })),
);

// --- Services and products -------------------------------------------------
export const ServiceDetail = lazy(() =>
  import("./ServiceDetail").then((m) => ({ default: m.ServiceDetail })),
);
export const ServicesHub = lazy(() =>
  import("./ServicesHub").then((m) => ({ default: m.ServicesHub })),
);
export const EngineeringHub = lazy(() =>
  import("./EngineeringHub").then((m) => ({ default: m.EngineeringHub })),
);
export const JobPackBuilder = lazy(() =>
  import("./JobPackBuilder").then((m) => ({ default: m.JobPackBuilder })),
);
export const JobPackGuidance = lazy(() =>
  import("./JobPackGuidance").then((m) => ({ default: m.JobPackGuidance })),
);

// --- Editorial motion and the contact map ----------------------------------
export const InlineMotion = lazy(() =>
  import("./InlineMotion").then((m) => ({ default: m.InlineMotion })),
);
export const MapSection = lazy(() =>
  import("./MapSection").then((m) => ({ default: m.MapSection })),
);

// --- Home ------------------------------------------------------------------
export const HomeRC2 = lazy(() =>
  import("./HomeRC2").then((m) => ({ default: m.HomeRC2 })),
);

// --- Platform architecture --------------------------------------------------
// The nine-stage chain and the capability table. No content-module import, so
// these are cheap chunks; they are split anyway because only two routes render
// them and the entry bundle is the surface the bundle guard protects.
export const PlatformPipeline = lazy(() =>
  import("./PlatformArchitecture").then((m) => ({
    default: m.PlatformPipeline,
  })),
);
export const CapabilityMatrix = lazy(() =>
  import("./PlatformArchitecture").then((m) => ({
    default: m.CapabilityMatrix,
  })),
);
