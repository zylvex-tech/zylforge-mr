import { VideoFeature } from "./VideoFeature";

function Flow() {
  return (
    <figure className="workbench">
      <div className="workbench-label">
        <span>WORKFLOW STUDY / 01</span>
        <span>Concept illustration</span>
      </div>
      <svg
        viewBox="0 0 620 410"
        role="img"
        aria-labelledby="flow-title flow-desc"
      >
        <title id="flow-title">
          A conceptual bracket and its engineering record
        </title>
        <desc id="flow-desc">
          An isometric open bracket connected to requirement, model, job pack
          and review stages. No dimensions or validated results are shown.
        </desc>
        <defs>
          <pattern
            id="grid"
            width="30"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M30 0H0V30"
              fill="none"
              stroke="currentColor"
              strokeWidth=".4"
              opacity=".18"
            />
          </pattern>
        </defs>
        <rect width="620" height="410" fill="url(#grid)" />
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          <path
            d="M135 258L313 350 490 248 310 156Z"
            strokeDasharray="4 5"
            opacity=".4"
          />
          <path d="M193 260V142L313 78 435 142V260L313 330Z" />
          <path d="M193 142L313 210 435 142M313 210V330" />
          <path d="M220 244V157L313 109 408 158V244L313 299Z" />
          <path d="M220 157L313 211 408 158M220 244L313 299 408 244" />
          <ellipse
            cx="268"
            cy="185"
            rx="13"
            ry="20"
            transform="rotate(-30 268 185)"
          />
          <ellipse
            cx="361"
            cy="186"
            rx="13"
            ry="20"
            transform="rotate(30 361 186)"
          />
        </g>
        <g stroke="var(--action)" strokeWidth="2" fill="none">
          <path d="M135 115H70V63M450 273H551V327M313 78V42" />
          <circle cx="135" cy="115" r="4" />
          <circle cx="450" cy="273" r="4" />
        </g>
        <g fill="currentColor" fontSize="12" fontFamily="Inter, sans-serif">
          <text x="40" y="47">
            Requirement
          </text>
          <text x="331" y="44">
            Model
          </text>
          <text x="498" y="350">
            Review
          </text>
          <text x="42" y="363">
            Job pack →
          </text>
        </g>
      </svg>
      <figcaption>
        Intent → model → documentation → review.
        <br />
        <span>
          A workflow concept, not an application capture or engineering result.
        </span>
      </figcaption>
    </figure>
  );
}
function Cards({ items }: { items: [string, string, string][] }) {
  return (
    <div className="card-grid">
      {items.map(([title, body, path], i) => (
        <a className="card" key={path} href={path}>
          <span className="index">0{i + 1} /</span>
          <h3>{title}</h3>
          <p>{body}</p>
          <span className="card-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      ))}
    </div>
  );
}
export function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span className="dot" />
            Engineering OS by Zylvex Technologies
          </p>
          <h1>
            Build software.
            <br />
            <em>
              Engineer the
              <br />
              physical world.
            </em>
          </h1>
          <p className="hero-copy">
            Connect design intent, software, fabrication preparation and
            technical learning. Keep the evidence behind every decision.
          </p>
          <div className="actions">
            <a className="button" href="/services/fabrication-job-pack/">
              Request a Fabrication Job Pack ↗
            </a>
            <a className="text-link" href="/products/zylforge-engineering/">
              Explore ZylForge Engineering →
            </a>
          </div>
          <p className="caption">
            Products in development. Service scope and turnaround subject to
            review.
          </p>
        </div>
        <Flow />
        <div className="hero-wide">
          <VideoFeature
            src="/media/video/zylvex-brand-film-web-720p.mp4"
            poster="/media/video/zylvex-brand-film-poster.webp"
            title="The Zylvex brand film"
            description="
            Four minutes of abstract engineering and precision-manufacturing
            visuals from our parent company.
          "
            caption="
            Editorial brand media. Not product evidence — it depicts no
            ZylForge interface, result, client or delivery.
          "
            credit="Zylvex Technologies Limited · silent web derivative · labelled Editorial"
          />
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">01 / The platform</p>
          <h2>
            Connected by purpose.
            <br />
            Distinct in scope.
          </h2>
          <p>
            Three product directions. One principle: make the work inspectable.
          </p>
        </div>
        <Cards
          items={[
            [
              "ZylForge Engineering",
              "Requirements, models and manufacturing preparation. In development.",
              "/products/zylforge-engineering/",
            ],
            [
              "ZylCode",
              "Understand, build and verify software. Planned workflow.",
              "/products/zylcode/",
            ],
            [
              "ZylForge Learn",
              "Engineering concepts across mobile learning experiences.",
              "/products/zylforge-learn/",
            ],
          ]}
        />
      </section>
      <section className="section split">
        <div>
          <p className="eyebrow">02 / Engineering workflow</p>
          <h2>
            Give the model
            <br />a useful next step.
          </h2>
          <p>
            Connect the brief to the workshop record. State inputs, preserve
            assumptions and review the output before it becomes a manufacturing
            decision.
          </p>
          <a className="text-link" href="/products/zylforge-engineering/">
            Review Engineering scope →
          </a>
        </div>
        <ol className="steps">
          {[
            "Requirement",
            "Model",
            "Drawing",
            "Job Pack",
            "Fabrication",
            "Physical Result",
            "Verification",
          ].map((s, i) => (
            <li key={s}>
              <span>0{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </section>
      <section className="section">
        <p className="eyebrow">03 / ZylCode</p>
        <div className="section-heading">
          <h2>
            Code is a proposal.
            <br />
            Verification makes it reviewable.
          </h2>
          <p>
            A planned workflow for technical teams. Release readiness remains
            unverified.
          </p>
        </div>
        <div className="pipeline" aria-label="Planned ZylCode workflow">
          {[
            "Project",
            "Understand",
            "Plan",
            "Build",
            "Run",
            "Inspect",
            "Repair",
            "Verify",
            "Evidence",
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <a className="text-link" href="/products/zylcode/">
          Explore the software workflow →
        </a>
      </section>
      <section className="section">
        <p className="eyebrow">04 / Learn</p>
        <div className="section-heading">
          <h2>
            Build understanding.
            <br />
            Respect the boundary.
          </h2>
          <p>
            Educational geometry is a way to learn, not a validated fabrication
            model.
          </p>
        </div>
        <Cards
          items={[
            [
              "Android",
              "Educational preview source. Account and distribution journeys still need verification.",
              "/learn/android/",
            ],
            [
              "iOS",
              "Native learning direction. Signed runtime and distribution pending.",
              "/learn/ios/",
            ],
          ]}
        />
      </section>
      <section className="section split service-feature">
        <div>
          <p className="eyebrow">05 / Human-delivered services</p>
          <h2>
            A fabrication brief.
            <br />A reviewable job pack.
          </h2>
          <p>
            Request the ZylForge 48-Hour Fabrication Job Pack. Deliverables,
            capacity and the start of any turnaround period must be agreed
            first.
          </p>
          <a className="button" href="/request-quote/">
            Prepare a scope request ↗
          </a>
          <a className="text-link" href="/services/bom-cut-list/">
            BOM & cut-list scope →
          </a>
        </div>
        <div className="document-sample">
          <p className="eyebrow">JOB PACK / STRUCTURE EXAMPLE</p>
          <h3>Project record</h3>
          {[
            "Requirements & assumptions",
            "BOM & material schedule",
            "Cut list & fabrication sequence",
            "Costing worksheet",
            "Inspection & revision notes",
          ].map((x, i) => (
            <p key={x}>
              <span>0{i + 1}</span>
              {x}
            </p>
          ))}
          <small>
            Illustrative outline. No validated quantities or engineering
            approval.
          </small>
        </div>
      </section>
      <section className="section">
        <p className="eyebrow">06 / Built around your work</p>
        <h2>Start where you are.</h2>
        <Cards
          items={[
            [
              "Engineers & fabricators",
              "Define the brief and the review responsibilities.",
              "/solutions/",
            ],
            [
              "Developers",
              "Explore integration boundaries and reproducible outcomes.",
              "/developers/",
            ],
            [
              "Learners & institutions",
              "Discuss the concepts, audience and access needs.",
              "/products/zylforge-learn/",
            ],
          ]}
        />
      </section>
      <section className="section split">
        <div>
          <p className="eyebrow">07 / Evidence</p>
          <h2>
            A claim should
            <br />
            have a trail.
          </h2>
        </div>
        <div>
          <p>
            Source, test results and runtime observations answer different
            questions. No product capture, solver benchmark or customer result
            is presented as verified by this website audit.
          </p>
          <a className="text-link" href="/evidence/">
            Read the evidence standard →
          </a>
        </div>
      </section>
      <section className="section split">
        <div>
          <p className="eyebrow">08 / Trust</p>
          <h2>
            Know what stays local.
            <br />
            Know what connects.
          </h2>
        </div>
        <div>
          <p>
            Local workflows and optional providers have different data
            boundaries. Review the configuration before introducing confidential
            work. No universal offline or zero-data-transfer claim is made.
          </p>
          <a className="text-link" href="/trust/">
            Understand the data boundaries →
          </a>
        </div>
      </section>
      <section className="section split">
        <div>
          <p className="eyebrow">09 / Academy & documentation</p>
          <h2>
            Keep the reasoning
            <br />
            with the result.
          </h2>
        </div>
        <div>
          <p>
            Learn is the product learning workspace. Academy is the broader
            education-platform direction. Hosted courses and institutional
            administration are not established offerings.
          </p>
          <div className="actions">
            <a className="text-link" href="/products/zylforge-learn/">
              Explore learning →
            </a>
            <a className="text-link" href="/developers/">
              Developer guidance →
            </a>
          </div>
        </div>
      </section>
      <section className="section">
        <p className="eyebrow">10 / Availability</p>
        <h2>Progress, stated plainly.</h2>
        <div className="availability">
          {[
            ["Engineering", "In development"],
            ["ZylCode", "Planned workflow"],
            ["Learn Android", "Educational preview"],
            ["Learn iOS", "In development"],
            ["Services", "Scope review required"],
          ].map(([p, s]) => (
            <div key={p}>
              <strong>{p}</strong>
              <span>{s}</span>
            </div>
          ))}
        </div>
        <a className="text-link" href="/releases/">
          Release status & limitations →
        </a>
      </section>
      <section className="section final-cta">
        <p className="eyebrow">11 / The next step</p>
        <h2>
          Bring the intent.
          <br />
          Let’s define the work.
        </h2>
        <div className="actions">
          <a className="button" href="/request-quote/">
            Prepare a quote request ↗
          </a>
          <a className="text-link" href="/contact/">
            Product or learning enquiry →
          </a>
        </div>
      </section>
    </>
  );
}
