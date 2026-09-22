const workflow = [
  {
    number: "01",
    title: "Define the job",
    detail:
      "Record purpose, dimensions, units, loads, material assumptions and who will approve the result. Missing information stays visible.",
  },
  {
    number: "02",
    title: "Develop the model",
    detail:
      "Use geometry to explore the shape and interfaces. Check that the selected build supports the operations and file formats you need.",
  },
  {
    number: "03",
    title: "Review the evidence",
    detail:
      "Compare drawings, calculations or analysis against stated assumptions. A visual result alone is not validation.",
  },
  {
    number: "04",
    title: "Prepare handoff",
    detail:
      "Capture the drawing revision, parts, materials, unresolved questions and inspection requirements for a human decision.",
  },
] as const;

const directions = [
  {
    name: "CAD and geometry",
    detail:
      "Model intent, geometry operations and file interchange need build-specific checks.",
    href: "/products/zylforge-engineering/cad/",
  },
  {
    name: "Analysis",
    detail:
      "Loads, constraints and solver results require benchmarks and engineering review.",
    href: "/products/zylforge-engineering/fea/",
  },
  {
    name: "Manufacturing preparation",
    detail:
      "Toolpaths and machine output depend on the target process and verified post-processing.",
    href: "/products/zylforge-engineering/cam/",
  },
  {
    name: "Drawings and schedules",
    detail:
      "A handoff needs controlled revisions, dimensions and material information.",
    href: "/products/zylforge-engineering/drawings/",
  },
  {
    name: "ZylMind direction",
    detail:
      "AI may help propose and organize work; it cannot approve an engineering result.",
    href: "/products/zylforge-engineering/ai/",
  },
] as const;

export function EngineeringHub() {
  return (
    <div className="engineering-hub">
      <section
        className="engineering-intro"
        aria-labelledby="engineering-intro-title"
      >
        <div>
          <p className="eyebrow">The engineering question</p>
          <h2 id="engineering-intro-title">
            What must be true before the model can be trusted?
          </h2>
        </div>
        <div>
          <p>
            ZylForge Engineering is being developed around that question. It
            connects design intent with the information needed to review a part
            and prepare a responsible handoff. The workspace names describe a
            direction; they do not mean every operation is released.
          </p>
          <a href="/evidence/">How ZylForge describes evidence →</a>
        </div>
      </section>

      <section aria-labelledby="engineering-flow-title">
        <p className="eyebrow">A reviewable path</p>
        <h2 id="engineering-flow-title">From requirement to decision.</h2>
        <p className="engineering-section-lead">
          The path below is a way to organize engineering work, not a claim that
          the entire journey is automated in the current application.
        </p>
        <ol className="engineering-flow">
          {workflow.map((step) => (
            <li key={step.number}>
              <span>{step.number} / WORK</span>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="engineering-example"
        aria-labelledby="engineering-example-title"
      >
        <div>
          <p className="eyebrow">A concrete example</p>
          <h2 id="engineering-example-title">
            A bracket is more than its shape.
          </h2>
          <p>
            Imagine a mounting bracket specified only by a sketch. Before a
            drawing could guide fabrication, the team would need the mating
            dimensions, hole positions, load direction, material, finish and
            required quantity. Each unknown affects a different decision.
          </p>
          <p>
            A model can help discuss fit. It cannot establish strength without
            appropriate loads, constraints, material data, analysis and review.
            The final handoff should identify the drawing revision and any
            inspection checks that the recipient must perform.
          </p>
          <small>
            Illustrative scenario only. No ZylForge calculation, customer work
            or approved part is represented.
          </small>
        </div>
        <div className="engineering-example-card">
          <strong>Decision record / example</strong>
          <dl>
            <div>
              <dt>Known</dt>
              <dd>Purpose and rough sketch</dd>
            </div>
            <div>
              <dt>Ask next</dt>
              <dd>Interfaces, loads, units and material</dd>
            </div>
            <div>
              <dt>Review</dt>
              <dd>Fit, analysis basis and drawing revision</dd>
            </div>
            <div>
              <dt>Handoff</dt>
              <dd>Assumptions and inspection notes</dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="engineering-directions-title">
        <p className="eyebrow">Explore the workspaces</p>
        <h2 id="engineering-directions-title">
          Follow the question you need to answer.
        </h2>
        <div className="engineering-directions">
          {directions.map((direction, index) => (
            <article key={direction.name}>
              <span>{String(index + 1).padStart(2, "0")} / DIRECTION</span>
              <h3>{direction.name}</h3>
              <p>{direction.detail}</p>
              <a href={direction.href}>Explore scope and status →</a>
            </article>
          ))}
        </div>
      </section>

      <section
        className="engineering-status"
        aria-labelledby="engineering-status-title"
      >
        <div>
          <p className="eyebrow">Current release boundary</p>
          <h2 id="engineering-status-title">
            Check the build before relying on it.
          </h2>
        </div>
        <div>
          <p>
            Public access, supported operations, import and export formats,
            analysis accuracy and machine-specific manufacturing output have not
            been established by this website build. There is no public download
            on this page. Ask for the release record and a demonstration of your
            exact workflow before using it for a project decision.
          </p>
          <div className="actions">
            <a className="button" href="#intake-title">
              Prepare an access enquiry ↗
            </a>
            <a href="/releases/">See release status →</a>
            <a href="/limitations/">Read known limits →</a>
          </div>
        </div>
      </section>
    </div>
  );
}
