import type { ReactNode } from "react";
export function BoundaryDiagram() {
  return (
    <figure className="boundary">
      <p className="eyebrow">Concept / data boundaries</p>
      <div className="boundary-flow">
        <div>
          <strong>Local workspace</strong>
          <span>Files and local operations</span>
        </div>
        <span aria-hidden="true">↔</span>
        <div>
          <strong>Optional connection</strong>
          <span>Review configuration and data sent</span>
        </div>
        <span aria-hidden="true">↔</span>
        <div>
          <strong>External provider</strong>
          <span>Separate service and privacy terms</span>
        </div>
      </div>
      <figcaption>
        Conceptual architecture. This diagram does not establish an audited
        network boundary or universal offline behavior.
      </figcaption>
    </figure>
  );
}
function PendingCapture({
  platform,
  children,
}: {
  platform: string;
  children: ReactNode;
}) {
  return (
    <figure className="capture-placeholder">
      <div
        className="device-outline"
        role="img"
        aria-label={
          platform +
          " runtime capture pending; no app screenshot is represented"
        }
      >
        <span>{platform}</span>
        <strong>
          Runtime capture
          <br />
          pending
        </strong>
        <span>Evidence placeholder</span>
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
export function PageMedia({ path }: { path: string }) {
  if (path === "/services/fabrication-job-pack/")
    return (
      <figure className="page-concept">
        <img
          src="/media/editorial/services-planning-concept.png"
          alt="Conceptual fabrication planning scene with metal stock, a blank drawing, a bracket and measuring tools"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>
          Generated editorial concept. This is not a customer job pack, approved
          drawing or service delivery record.
        </figcaption>
      </figure>
    );
  if (path === "/aeri/")
    return (
      <figure className="page-concept">
        <img
          src="/media/editorial/aeri-workbench-concept.png"
          alt="Concept scene of an unoccupied engineering learning workbench with tools and a small assembly"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>
          Generated concept illustration, not a photograph of an AERI event,
          participant or outcome.
        </figcaption>
      </figure>
    );
  if (
    path === "/products/zylforge-engineering/" ||
    path === "/products/zylforge-engineering/cad/"
  )
    return (
      <figure className="page-concept">
        <img
          src="/media/editorial/engineering-concept.png"
          alt="Concept illustration of a machined bracket with a cyan wireframe echo"
          width="1672"
          height="940"
          loading="lazy"
        />
        <figcaption>
          Concept illustration · Generated editorial artwork, not a software
          capture or validated engineering result.
        </figcaption>
      </figure>
    );
  if (path === "/trust/") return <BoundaryDiagram />;
  if (path === "/learn/android/" || path === "/learn/ios/")
    return (
      <PendingCapture platform={path.includes("android") ? "Android" : "iOS"}>
        No verified device screenshot is available in this website audit. This
        frame is an evidence placeholder, not an application screen or a store
        listing.
      </PendingCapture>
    );
  if (path === "/evidence/")
    return (
      <div className="evidence-types">
        {[
          ["Source record", "What is implemented?"],
          ["Test artifact", "What was checked?"],
          ["Runtime capture", "What happened in the build?"],
        ].map(([title, question]) => (
          <article key={title}>
            <span className="evidence-symbol" aria-hidden="true">
              [ + ]
            </span>
            <h2>{title}</h2>
            <p>{question}</p>
            <small>
              Evidence category illustration. Product artifacts pending.
            </small>
          </article>
        ))}
      </div>
    );
  return null;
}
