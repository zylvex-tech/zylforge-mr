import { pageFor } from "./content/pages";
import { Header, Footer } from "./site/Layout";
import { StatusBadge } from "./site/StatusBadge";
import { Home } from "./site/Home";
import { Intake } from "./site/Intake";
import { PageMedia } from "./site/Media";
const linkNames: Record<string, string> = {
  "/": "Return home",
  "/contact/": "Prepare an enquiry",
  "/request-quote/": "Prepare a quote request",
  "/evidence/": "Explore the evidence standard",
  "/limitations/": "Read the limitations",
  "/releases/": "Check release status",
  "/learn/android/": "Explore Android",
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
          <Home />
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
            {page.form && <Intake kind={page.form} />}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
