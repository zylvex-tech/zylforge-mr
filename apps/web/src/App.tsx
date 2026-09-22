import { pageFor } from "./content/pages";
import { Header, Footer } from "./site/Layout";
import { StatusBadge } from "./site/StatusBadge";
import { HomeRC2 } from "./site/HomeRC2";
import { Intake } from "./site/Intake";
import { PageMedia } from "./site/Media";
import {
  SearchPage,
  GalleryPage,
  FaqPage,
  ComparisonPage,
} from "./site/Discovery";
import { AssistantShell } from "./site/AssistantShell";
import { LearnHub, UnitsLesson } from "./site/LearningExperience";
import {
  CoordinatesLesson,
  LearningPaths,
  MassWeightLesson,
} from "./site/LearningPaths";
import { ServicesHub } from "./site/ServicesHub";
import { EngineeringHub } from "./site/EngineeringHub";
const customEditorialRoutes = new Set([
  "/products/zylforge-engineering/",
  "/services/",
  "/learn/",
  "/learn/paths/",
  "/learn/foundations/units-and-estimation/",
  "/learn/foundations/coordinates-and-clearance/",
  "/learn/foundations/mass-and-weight/",
]);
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
export default function App({ path = "/" }: { path?: string }) {
  const page = pageFor(path);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {path === "/" ? (
          <HomeRC2 />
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
            {path === "/products/zylforge-engineering/" && <EngineeringHub />}
            {path === "/services/" && <ServicesHub />}
            {path === "/learn/" && <LearnHub />}
            {path === "/learn/paths/" && <LearningPaths />}
            {path === "/learn/foundations/units-and-estimation/" && (
              <UnitsLesson />
            )}
            {path === "/learn/foundations/coordinates-and-clearance/" && (
              <CoordinatesLesson />
            )}
            {path === "/learn/foundations/mass-and-weight/" && (
              <MassWeightLesson />
            )}
            {path === "/search/" ? (
              <SearchPage />
            ) : path === "/gallery/" ? (
              <GalleryPage />
            ) : path === "/faq/" ? (
              <FaqPage />
            ) : path === "/products/compare/" ? (
              <ComparisonPage />
            ) : path === "/assistant/" ? (
              <AssistantShell />
            ) : null}
            {!customEditorialRoutes.has(path) && (
              <div className="editorial">
                {page.sections.map((s, i) => (
                  <section key={s.heading}>
                    <span className="index">0{i + 1} /</span>
                    <div>
                      <h2>{s.heading}</h2>
                      <p>{s.body}</p>
                      {s.items && (
                        <ul>
                          {s.items.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            )}
            {page.form && (
              <Intake
                kind={path === "/request-job-pack/" ? "jobpack" : page.form}
              />
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
