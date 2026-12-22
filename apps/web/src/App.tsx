import { Suspense, type ReactNode } from "react";
import type { PageContent } from "./content/types";
import type { DocArticle } from "./content/docs-taxonomy";
import { Header, Footer } from "./site/Layout";
import { AmbientBackground } from "./site/AmbientBackground";
import { StatusBadge } from "./site/StatusBadge";
import { Intake } from "./site/Intake";
import { PageMedia } from "./site/Media";
import { PageFigure } from "./site/PageFigure";
import {
  SearchPage,
  GalleryPage,
  FaqPage,
  ComparisonPage,
  AssistantShell,
  DocsExperience,
  DocArticlePage,
  VideosIndex,
  ResourceLibrary,
  CourseCatalogue,
  LearnHub,
  UnitsLesson,
  LearningPaths,
  CoordinatesLesson,
  MassWeightLesson,
  ToleranceLesson,
  ServiceDetail,
  ServicesHub,
  EngineeringHub,
  JobPackBuilder,
  JobPackGuidance,
  InlineMotion,
  MapSection,
  HomeRC2,
  PlatformPipeline,
  CapabilityMatrix,
} from "./site/lazyRoutes";

/**
 * Editorial motion placement.
 *
 * Only the surfaces named in the owner placement map appear here, and the
 * ZylCode clip is deliberately absent because its verdict is gallery-only.
 */
const PAGE_MOTION: Record<
  string,
  {
    id: string;
    heading: string;
    body: string;
    surface?: "editorial" | "service";
  }
> = {
  "/aeri/": {
    id: "aeri",
    heading: "What the initiative is exploring",
    body: "An illustration of the environment an engineering learning programme would occupy. It is editorial artwork, not a record of a commissioned programme, a real event or an identified participant.",
  },
  "/products/zylforge-engineering/cad/": {
    id: "cad-to-physical",
    heading: "From a drawing plane to a machined part",
    body: "An illustration of the direction from modelled geometry toward a finished component. It is concept artwork; it carries no validated geometry, tolerance or manufacturing claim.",
  },
  "/learn/": {
    id: "learn",
    heading: "What engineering learning looks like",
    body: "An editorial illustration of learning materials at a bench. It is not a capture of the Android or iOS learning application, and it is not programme evidence.",
  },
  "/services/": {
    id: "job-pack",
    heading: "How a Job Pack is assembled",
    body: "A brief becomes a drawing set, a bill of materials and a cut list before any material is cut. The sequence below is an illustration of that flow.",
    surface: "service",
  },
};
/**
 * Routes whose content is carried by a bespoke component and which therefore
 * suppress the generic section renderer.
 *
 * This set previously held 18 entries. Seventeen have been retired: those
 * routes are still component-rendered, but they now also carry authored depth
 * sections so that they meet the content floor. Suppressing the renderer on a
 * route that HAS sections silently discards that content — which is exactly
 * what kept those routes between 153 and 942 words.
 *
 * `/products/zylforge-engineering/` remains. It is one of the two routes the
 * owner exempted from the floor while its status is revised directly.
 */
const customEditorialRoutes = new Set(["/products/zylforge-engineering/"]);
const linkNames: Record<string, string> = {
  "/": "Return home",
  "/contact/": "Prepare an enquiry",
  "/request-quote/": "Prepare a quote request",
  "/evidence/": "Explore the evidence standard",
  "/limitations/": "Read the limitations",
  "/releases/": "Check release status",
  "/learn/android/": "Explore Android",
  "/learn/foundations/units-and-estimation/": "Start the first lesson",
  "/learn/paths/": "Browse learning paths",
  "/company/zylvex-technologies/": "Meet Zylvex Technologies",
};

/**
 * Suspense boundary for one lazily-loaded route component.
 *
 * One boundary per component, not one for the whole page: a boundary that
 * wraps the entire `<main>` would blank the whole page while a single chunk
 * resolved. With the boundary scoped to the component, only that component's
 * own region is affected, and on a generic route no boundary suspends at all
 * because no lazy component renders.
 *
 * `fallback` is `null` deliberately. The server has already rendered this
 * component into the HTML, so React 18 hydration keeps that markup and swaps in
 * the live component when its chunk arrives; a visible fallback would replace
 * correct content with a spinner for no reason.
 */
function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}

/**
 * The long-form section renderer.
 *
 * Extracted so the home page can use it as well as the shared shell. The home
 * page renders a bespoke component instead of the shell, so before this
 * extraction it was the only route that could not carry sections — which is why
 * it sat at 775 words while the rest of the site was deepened.
 */
function EditorialSections({
  sections,
}: {
  sections: PageContent["sections"];
}) {
  return (
    <div className="editorial">
      {sections.map((s, i) => (
        <section key={s.heading}>
          <span className="index">0{i + 1} /</span>
          <div>
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
            {s.paragraphs?.map((paragraph, pi) => (
              <p key={`${s.heading}-p${pi}`}>{paragraph}</p>
            ))}
            {s.items && (
              <ul>
                {s.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            {s.links && (
              <ul className="section-links">
                {s.links.map(([label, href]) => (
                  <li key={href}>
                    <a href={href}>{label} →</a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * The shared shell for every route.
 *
 * `page` and `article` arrive as props rather than being resolved here, so the
 * client bundle does not import the content modules. The server resolves them
 * once per route in `entry-server.tsx` and `prerender.mjs` embeds the result in
 * that route's HTML; `main.tsx` reads it back. See `content/route-payload.ts`
 * for the measured reason — that one import was 81% of the client bundle.
 *
 * Route-specific components come from `site/lazyRoutes.ts` for the same reason.
 */
export default function App({
  path = "/",
  page,
  article = null,
  relatedDocs = [],
}: {
  path?: string;
  page: PageContent;
  article?: DocArticle | null;
  relatedDocs?: { slug: string; title: string }[];
}) {
  const docArticle = article;
  return (
    <>
      <AmbientBackground path={path} />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {path === "/" ? (
          <>
            <Lazy>
              <HomeRC2 />
            </Lazy>
            <EditorialSections sections={page.sections} />
          </>
        ) : (
          <>
            <div className="page-hero">
              <a className="breadcrumb" href="/">
                Home
              </a>
              <p className="eyebrow">{page.eyebrow}</p>
              <h1>{page.title}</h1>
              {page.status && <StatusBadge status={page.status} />}
              <p className="lead">{page.description}</p>
              {page.action && (
                <a className="button" href={page.action}>
                  {linkNames[page.action] || "Explore more"} ↗
                </a>
              )}
            </div>
            <PageMedia path={page.path} />
            <PageFigure path={page.path} />
            {path === "/products/zylforge-engineering/" && (
              <Lazy>
                <EngineeringHub />
              </Lazy>
            )}
            {/* The platform chain renders above the authored sections so a
                reader meets the architecture before the prose that qualifies
                it. The capability table renders below them for the opposite
                reason: it is the summary a reader arrives at after the
                explanation. */}
            {path === "/platform/" && (
              <Lazy>
                <PlatformPipeline />
              </Lazy>
            )}
            {path === "/capabilities/" && (
              <Lazy>
                <CapabilityMatrix />
              </Lazy>
            )}
            {path === "/services/" && (
              <Lazy>
                <ServicesHub />
              </Lazy>
            )}
            {path === "/services/fabrication-job-pack/" && (
              <Lazy>
                <JobPackBuilder />
                <JobPackGuidance />
              </Lazy>
            )}
            {path === "/request-job-pack/" && (
              <Lazy>
                <JobPackBuilder />
                <JobPackGuidance />
              </Lazy>
            )}
            {path === "/docs/" && (
              <Lazy>
                <DocsExperience />
              </Lazy>
            )}
            {docArticle && (
              <Lazy>
                <DocArticlePage
                  article={docArticle}
                  relatedDocs={relatedDocs}
                />
              </Lazy>
            )}
            {PAGE_MOTION[path] && (
              <section className="cinematic-window">
                <p className="eyebrow">Editorial motion</p>
                <h2>{PAGE_MOTION[path].heading}</h2>
                <p>{PAGE_MOTION[path].body}</p>
                <Lazy>
                  <InlineMotion
                    id={PAGE_MOTION[path].id}
                    surface={PAGE_MOTION[path].surface || "editorial"}
                  />
                </Lazy>
              </section>
            )}
            {path === "/contact/" && (
              <Lazy>
                <MapSection />
              </Lazy>
            )}
            {path === "/learn/" && (
              <Lazy>
                <LearnHub />
              </Lazy>
            )}
            {path === "/learn/courses/" && (
              <Lazy>
                <CourseCatalogue />
              </Lazy>
            )}
            {path === "/resources/" && (
              <Lazy>
                <ResourceLibrary />
              </Lazy>
            )}
            {path === "/videos/" && (
              <Lazy>
                <VideosIndex />
              </Lazy>
            )}
            {[
              "/services/how-it-works/",
              "/services/sample-deliverables/",
              "/services/bom-cut-list/",
              "/services/engineering-documentation/",
              "/services/fabrication-planning/",
            ].includes(path) && (
              <Lazy>
                <ServiceDetail
                  path={path as Parameters<typeof ServiceDetail>[0]["path"]}
                />
              </Lazy>
            )}
            {path === "/learn/paths/" && (
              <Lazy>
                <LearningPaths />
              </Lazy>
            )}
            {path === "/learn/foundations/units-and-estimation/" && (
              <Lazy>
                <UnitsLesson />
              </Lazy>
            )}
            {path === "/learn/foundations/coordinates-and-clearance/" && (
              <Lazy>
                <CoordinatesLesson />
              </Lazy>
            )}
            {path === "/learn/foundations/mass-and-weight/" && (
              <Lazy>
                <MassWeightLesson />
              </Lazy>
            )}
            {path === "/learn/foundations/tolerance-range/" && (
              <Lazy>
                <ToleranceLesson />
              </Lazy>
            )}
            {path === "/search/" ? (
              <Lazy>
                <SearchPage />
              </Lazy>
            ) : path === "/gallery/" ? (
              <Lazy>
                <GalleryPage />
              </Lazy>
            ) : path === "/faq/" ? (
              <Lazy>
                <FaqPage />
              </Lazy>
            ) : path === "/products/compare/" ? (
              <Lazy>
                <ComparisonPage />
              </Lazy>
            ) : path === "/assistant/" ? (
              <Lazy>
                <AssistantShell />
              </Lazy>
            ) : null}
            {!customEditorialRoutes.has(path) && !docArticle && (
              <EditorialSections sections={page.sections} />
            )}
            {/* `/request-job-pack/` renders JobPackBuilder above, but its content
                entry still carries `form: "quote"`. Intake must stay suppressed
                on that path or two enquiry forms render at once. */}
            {page.form && path !== "/request-job-pack/" && (
              <Intake kind={page.form} />
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
