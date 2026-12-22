const serviceDirections = [
  {
    number: "01",
    title: "Fabrication Job Pack",
    body: "Bring a project brief into an agreed set of requirements, schedules and workshop documents. Contents and timing follow human scope review.",
    href: "/services/fabrication-job-pack/",
    action: "See the proposed pack",
  },
  {
    number: "02",
    title: "BOM and cut list",
    body: "Identify parts, quantities, material and stock breakdown against a stated drawing revision. Missing dimensions remain questions.",
    href: "/services/bom-cut-list/",
    action: "Explore the document scope",
  },
  {
    number: "03",
    title: "Fabrication planning",
    body: "Discuss sequence, inputs, inspection expectations and the decisions that need an accountable reviewer.",
    href: "/services/fabrication-planning/",
    action: "Explore planning",
  },
  {
    number: "04",
    title: "Engineering documentation",
    body: "Organise agreed drawings, assumptions, revisions and reports into a reviewable record for a defined purpose.",
    href: "/services/engineering-documentation/",
    action: "Explore documentation",
  },
  {
    number: "05",
    title: "Sample deliverables",
    body: "Read an annotated outline of the sections a pack can contain, what each one is for and what it deliberately leaves out.",
    href: "/services/sample-deliverables/",
    action: "Review the sample structure",
  },
];

const stages = [
  [
    "01",
    "Prepare a brief",
    "Describe the part or job, intended result, units, materials, quantity and available source drawings.",
  ],
  [
    "02",
    "Review the gaps",
    "A human review identifies missing inputs, feasibility questions, deliverables and responsibility for approval.",
  ],
  [
    "03",
    "Agree the work",
    "Scope, price, timing, payment method, revisions and acceptance criteria must be confirmed before work starts.",
  ],
  [
    "04",
    "Review the output",
    "A delivered pack is checked against the agreed brief, with assumptions and revisions recorded.",
  ],
];

export function ServicesHub() {
  return (
    <div className="services-hub">
      <figure className="services-visual">
        <img
          src="/media/editorial/services-planning-concept.png"
          alt="Conceptual fabrication planning scene with metal stock, a blank drawing, a bracket and measuring tools"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>
          Generated editorial scene, not a customer job pack, approved drawing
          or ZylForge product output.
        </figcaption>
      </figure>
      <section aria-labelledby="service-directions">
        <p className="eyebrow">Choose the document need</p>
        <h2 id="service-directions">From a rough brief to reviewable work.</h2>
        <p className="services-intro">
          The service starts with the information you have and the decisions
          still open. Each direction below is a subject for a scoped enquiry,
          not an instant order or a fixed-price package.
        </p>
        <div className="services-grid">
          {serviceDirections.map((item) => (
            <article key={item.number}>
              <span className="learn-number">{item.number} / SERVICE</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <a href={item.href}>{item.action} →</a>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="service-process">
        <p className="eyebrow">A proposed engagement</p>
        <h2 id="service-process">
          Four steps, with agreement before delivery.
        </h2>
        <ol className="services-steps">
          {stages.map(([number, title, body]) => (
            <li key={number}>
              <span>{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="services-ready" aria-labelledby="service-ready">
        <div>
          <p className="eyebrow">Before you enquire</p>
          <h2 id="service-ready">What makes a useful first brief?</h2>
          <p>
            State the purpose, available drawings and revision, units,
            dimensions, material, quantity, process and target date. Say which
            facts are unknown. Avoid sending confidential files through this
            local preview.
          </p>
        </div>
        <div className="services-callout">
          <strong>Draft-only form</strong>
          <p>
            The current form helps you prepare a request locally. It does not
            submit a job, create a reference number, accept payment or start a
            delivery clock.
          </p>
          <a className="button" href="/request-job-pack/">
            Prepare a Job Pack brief ↗
          </a>
        </div>
      </section>
    </div>
  );
}
