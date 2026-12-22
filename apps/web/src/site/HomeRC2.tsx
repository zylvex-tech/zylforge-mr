import { StatusBadge } from "./StatusBadge";

const pillars = [
  {
    label: "Engineering",
    status: "UNVERIFIED" as const,
    path: "/products/zylforge-engineering/",
    text: "Connect requirements, model work and review in the desktop engineering direction.",
  },
  {
    label: "ZylCode",
    status: "PLANNED" as const,
    path: "/products/zylcode/",
    text: "Move a software project from understanding through verification and evidence.",
  },
  {
    label: "Learn",
    status: "PREVIEW" as const,
    path: "/products/zylforge-learn/",
    text: "Explore engineering ideas in educational mobile experiences.",
  },
  {
    label: "Services",
    status: "UNVERIFIED" as const,
    path: "/services/",
    text: "Prepare a fabrication brief and agree human-reviewed deliverables.",
  },
];
const capabilityRows = [
  [
    "Geometry and STEP work",
    "UNVERIFIED",
    "/products/zylforge-engineering/cad/",
  ],
  ["FEA analysis", "UNVERIFIED", "/products/zylforge-engineering/fea/"],
  ["CAM preparation", "UNVERIFIED", "/products/zylforge-engineering/cam/"],
  ["Android learning", "PREVIEW", "/learn/android/"],
  ["iOS learning", "PLANNED", "/learn/ios/"],
  ["ZylCode", "PLANNED", "/products/zylcode/"],
] as const;
export function HomeRC2() {
  return (
    <>
      <section className="rc2-hero" aria-labelledby="home-title">
        <div className="rc2-hero-copy">
          <p className="eyebrow">ZylForge · A Zylvex Technologies product</p>
          <h1 id="home-title">
            Engineering from intent to execution.
            <br />
            <em>
              Fabrication job packs you can commission today, and an engineering
              platform in development.
            </em>
          </h1>
          <p>
            Commission a fabrication job pack today, prepared and reviewed by
            people. Behind it, ZylForge is building a deterministic engineering
            platform: an AI engineer that proposes, an approval gate that
            decides, a kernel that executes, and a record of everything that
            happened.
          </p>
          <div className="actions">
            <a className="button" href="/request-job-pack/">
              Request a fabrication job pack ↗
            </a>
            <a className="button secondary" href="/platform/">
              Explore ZylForge
            </a>
            <a href="/capabilities/">See engineering capabilities →</a>
          </div>
          <p className="caption">
            The fabrication service is available now and is delivered by human
            review. The engineering platform is in development: no released
            product, no download and no account exist. Both statements are
            stated on this page because both are true.
          </p>
        </div>
        <figure className="rc2-hero-media">
          <img
            src="/media/generated/job-pack-hero-editorial-v2.webp"
            alt="Editorial concept of a steel bracket, caliper and fabrication drawings on a workshop table"
            width="1672"
            height="941"
            loading="eager"
          />
          <figcaption>Concept illustration</figcaption>
        </figure>
      </section>
      {/*
        The availability statement sits between the hero and everything else,
        so a visitor meets what is available and what is not before reading any
        description of direction. It is three plain sentences rather than a
        status table, because the reader at this point in the page has not yet
        learned the status vocabulary.
      */}
      <section className="section" aria-labelledby="availability-now">
        <p className="eyebrow">Availability, stated first</p>
        <h2 id="availability-now" className="visually-hidden">
          What is available today, what is in development, and what is not
          claimed
        </h2>
        <div className="rc2-truth">
          <div>
            <h3>Available now: fabrication job packs</h3>
            <p>
              Describe the part, the material and the quantity. A person reviews
              the brief, agrees the scope and prepares the documents. This is
              human-delivered work and it does not depend on a product release.
            </p>
            <a href="/fabrication/">How the fabrication service works →</a>
          </div>
          <div>
            <h3>In development: the engineering platform</h3>
            <p>
              Deterministic modelling, an approval gate, measurement and a
              provenance record are built and partly exercised on an installed
              build. There is no installer, no account and no released version.
            </p>
            <a href="/capabilities/">What is exercised, and what is not →</a>
          </div>
          <div>
            <h3>Not claimed: a finished product</h3>
            <p>
              No certification, no accuracy figure, no benchmark, no test count
              and no delivery date is published anywhere on this site. Where
              evidence does not exist, the page says so instead of rounding up.
            </p>
            <a href="/limitations/">Read the known limitations →</a>
          </div>
        </div>
      </section>
      <section className="section" aria-labelledby="four-pillars">
        <p className="eyebrow">01 / Four directions</p>
        <h2 id="four-pillars">
          The Job Pack is the starting point. The platform grows from there.
        </h2>
        <div className="rc2-pillar-grid">
          {pillars.map((p) => (
            <a className="card" href={p.path} key={p.label}>
              <StatusBadge status={p.status} />
              <h3>{p.label}</h3>
              <p>{p.text}</p>
              <span className="card-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          ))}
        </div>
      </section>
      <section className="section rc2-state" aria-labelledby="availability">
        <p className="eyebrow">02 / Availability</p>
        <h2 id="availability">What the current status means.</h2>
        <p>
          Engineering is in development. ZylCode and iOS are coming later. Learn
          includes an educational preview. Services begin with a scoped enquiry;
          there is no public product download, account or automatic service
          acceptance.
        </p>
        <a href="/releases/">Review release status →</a>
      </section>
      <section className="section rc2-split" aria-labelledby="engineering">
        <div>
          <p className="eyebrow">03 / Engineering</p>
          <h2 id="engineering">From requirement to review.</h2>
          <p>
            Capture the task, preserve assumptions, inspect a model and keep
            decisions visible. Exact file formats, analyses and outputs need
            release-specific evidence.
          </p>
          <a href="/products/zylforge-engineering/">Explore Engineering →</a>
        </div>
        <div className="rc2-process" aria-label="Proposed engineering workflow">
          <span>01 / Define intent</span>
          <span>02 / Prepare model</span>
          <span>03 / Review evidence</span>
          <span>04 / Approve the next step</span>
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="zylcode">
        <div>
          <p className="eyebrow">04 / Software</p>
          <h2 id="zylcode">Understand. Build. Verify.</h2>
          <p>
            ZylCode is a software workflow in development. It is designed to
            keep a project question, an inspectable change and the checks around
            that change connected.
          </p>
          <a href="/products/zylcode/workflow/">Explore the workflow →</a>
        </div>
        <div className="rc2-process" aria-label="ZylCode workflow">
          <span>Understand → Plan → Build</span>
          <span>Run → Inspect → Repair</span>
          <span>Verify → Evidence</span>
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="learn">
        <div>
          <p className="eyebrow">05 / Learning</p>
          <h2 id="learn">Learn the idea. Know the boundary.</h2>
          <p>
            Android learning previews explain engineering concepts. The iOS
            direction is planned. Educational geometry is not a
            fabrication-grade model or a desktop-kernel result.
          </p>
          <div className="actions">
            <a href="/learn/">Explore Learn →</a>
            <a href="/learn/android/">Android preview →</a>
            <a href="/learn/ios/">iOS status →</a>
          </div>
        </div>
        <div
          className="rc2-media-pending"
          role="img"
          aria-label="Android and iOS product captures pending"
        >
          Actual device captures pending
          <span>
            Versioned Android and iOS media will appear after device review.
          </span>
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="services">
        <div>
          <p className="eyebrow">06 / Fabrication services</p>
          <h2 id="services">A useful job pack starts with your brief.</h2>
          <p>
            Describe dimensions, materials, quantities and intended output. A
            human review establishes scope, deliverables, timing and acceptance.
            The current form prepares a local draft; nothing is submitted
            automatically and no job is accepted automatically.
          </p>
          <div className="actions">
            <a className="button" href="/request-job-pack/">
              Prepare a Job Pack brief ↗
            </a>
            <a href="/fabrication/">See the eight stages →</a>
          </div>
        </div>
        <div>
          <figure className="rc2-services-concept">
            <img
              src="/media/generated/job-pack-journey-concept.webp"
              alt="Generated concept scene of a measured steel bracket, drawings and fabrication inspection tools"
              width="1440"
              height="810"
              loading="lazy"
            />
            <figcaption>Concept illustration</figcaption>
          </figure>
          <ol className="rc2-process">
            <li>Enquiry and source review</li>
            <li>Agreed scope and quotation</li>
            <li>Document preparation</li>
            <li>Client review and delivery</li>
          </ol>
        </div>
      </section>
      <section className="section" aria-labelledby="journey">
        <p className="eyebrow">07 / Inspectable work</p>
        <h2 id="journey">Every meaningful result needs context.</h2>
        <div className="rc2-pillar-grid rc2-three">
          <article>
            <h3>Input</h3>
            <p>State the problem, units and assumptions.</p>
          </article>
          <article>
            <h3>Process</h3>
            <p>Record the relevant operation and version.</p>
          </article>
          <article>
            <h3>Evidence</h3>
            <p>Show the result, limitations and review.</p>
          </article>
        </div>
        <a href="/evidence/">Read the evidence standard →</a>
      </section>
      <section className="section rc2-split" aria-labelledby="zylcode-scene">
        <div>
          <p className="eyebrow">07b / ZylCode direction</p>
          <h2 id="zylcode-scene">A project should reveal its structure.</h2>
          <p>
            ZylCode is a software workflow in development. This editorial scene
            explores the direction; availability will be announced with a public
            release.
          </p>
          <a href="/products/zylcode/">Explore the ZylCode direction →</a>
        </div>
        <figure className="rc2-services-concept">
          <img
            src="/media/generated/zylcode-workspace-editorial-v2.webp"
            alt="Editorial concept of a dark software engineering workspace with a dependency map and verification panels"
            width="1672"
            height="941"
            loading="lazy"
          />
          <figcaption>Concept illustration</figcaption>
        </figure>
      </section>
      <section className="section" aria-labelledby="capabilities">
        <p className="eyebrow">08 / Capability explorer</p>
        <h2 id="capabilities">Follow the status to the source.</h2>
        <p>
          Every capability on this site carries the state it is actually in. The
          inventory separates what has been exercised on an installed build from
          what is implemented and awaiting that confirmation, and from what is
          direction only.
        </p>
        <div className="availability">
          {capabilityRows.map(([name, status, path]) => (
            <a key={name} href={path}>
              <strong>{name}</strong>
              <StatusBadge status={status} />
            </a>
          ))}
        </div>
        <div className="actions">
          <a href="/capabilities/">Open the capability inventory →</a>
          <a href="/platform/">Read the platform architecture →</a>
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="compare">
        <div>
          <p className="eyebrow">09 / Choose a direction</p>
          <h2 id="compare">Compare by task and maturity.</h2>
          <p>
            Find the right entry for engineering work, software teams, education
            or scoped services. Each direction carries its own evidence
            boundary.
          </p>
        </div>
        <a className="button secondary" href="/products/compare/">
          Compare directions →
        </a>
      </section>
      <section className="section rc2-split" aria-labelledby="media">
        <div>
          <p className="eyebrow">10 / Media</p>
          <h2 id="media">Know what an image proves.</h2>
          <p>
            Concept artwork helps explain a direction. Installed-product
            captures, device recordings and customer deliverables need source
            and approval records before they can represent proof.
          </p>
          <a href="/gallery/">Open classified gallery →</a>
        </div>
        <div
          className="rc2-media-pending"
          role="img"
          aria-label="Genuine product media pending"
        >
          Product captures pending
          <span>See the gallery for currently classified media.</span>
        </div>
      </section>
      <section className="section" aria-labelledby="concept-media">
        <p className="eyebrow">10b / Published concept artwork</p>
        <h2 id="concept-media">Editorial artwork for the work ahead.</h2>
        <p>
          These scenes set the context for a direction. They are editorial
          concepts, not product captures.
        </p>
        <ul className="rc2-concept-strip">
          {[
            {
              src: "/media/engineering/lattice-structure-study.webp",
              alt: "Illustration of a machined lattice structure with a cyan interior glow",
              label: "Engineering",
              note: "Editorial concept",
            },
            {
              src: "/media/learn/students-ar-workshop.webp",
              alt: "Illustration of students examining a machine while wearing AR visors",
              label: "Learn",
              note: "Editorial concept",
            },
            {
              src: "/media/services/cnc-machining-coolant.webp",
              alt: "Illustration of a milling cutter cutting a bladed component under coolant",
              label: "Services",
              note: "Editorial concept",
            },
          ].map((item) => (
            <li key={item.src}>
              <img
                src={item.src}
                alt={item.alt}
                width="1600"
                height="894"
                loading="lazy"
              />
              <strong>{item.label}</strong>
              <span>Concept illustration</span>
              <small>{item.note}</small>
            </li>
          ))}
        </ul>
        <a href="/gallery/">Open classified gallery →</a>
      </section>
      <section className="section rc2-split" aria-labelledby="aeri">
        <div>
          <p className="eyebrow">11 / Education initiative</p>
          <h2 id="aeri">AERI belongs to Zylvex.</h2>
          <p>
            The African Engineering and Research Initiative explores practical
            learning and institutional participation. Programmes, partners and
            impact need separately reviewed evidence.
          </p>
          <a href="/aeri/">Explore AERI →</a>
        </div>
        <figure className="rc2-aeri-concept">
          <img
            src="/media/generated/learning-ecosystem-zylvex-garments-concept.webp"
            alt="Generated editorial concept of African engineering learners examining a fabrication fixture with a CAD overlay"
            width="1440"
            height="810"
            loading="lazy"
          />
          <figcaption>
            Generated editorial concept with Zylvex garment marks, not a real
            programme event, staff photograph or outcome. AERI is a Zylvex
            initiative connected to ZylForge through learning.
          </figcaption>
        </figure>
      </section>
      <section className="section" aria-labelledby="audiences">
        <p className="eyebrow">12 / Your context</p>
        <h2 id="audiences">Start where the work happens.</h2>
        <div className="rc2-link-grid">
          {[
            "workshops",
            "engineers",
            "manufacturers",
            "software-teams",
            "universities",
            "students",
            "government-programmes",
          ].map((s) => (
            <a key={s} href={`/solutions/${s}/`}>
              {s.replace(/-/g, " ")} ↗
            </a>
          ))}
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="trust">
        <div>
          <p className="eyebrow">13 / Trust</p>
          <h2 id="trust">A claim should have a trail.</h2>
          <p>
            Source, tests and runtime observation answer different questions.
            Read what is established, what remains uncertain and what needs
            human review.
          </p>
        </div>
        <div className="rc2-link-list">
          <a href="/evidence/">Evidence standard →</a>
          <a href="/limitations/">Known limitations →</a>
          <a href="/trust/">Data boundaries →</a>
        </div>
      </section>
      <section className="section rc2-split" aria-labelledby="questions">
        <div>
          <p className="eyebrow">14 / Questions</p>
          <h2 id="questions">Straight answers, linked to sources.</h2>
          <p>
            Check download availability, service timing, learning boundaries,
            data handling and support without guessing from a headline.
          </p>
        </div>
        <a href="/faq/">Browse the FAQ →</a>
      </section>
      <section className="section rc2-split" aria-labelledby="location">
        <div>
          <p className="eyebrow">15 / Port Harcourt</p>
          <h2 id="location">
            A Nigerian origin. A global engineering ambition.
          </h2>
          <p>
            74 KM 2 East West Road, Port Harcourt, Rivers State, Nigeria. The
            exact map pin is still being verified.
          </p>
          <a href="/contact/">Prepare a contact enquiry →</a>
        </div>
        <div
          className="rc2-map"
          aria-label="Text location; map coordinates unverified"
        >
          <span>Port Harcourt · Rivers State</span>
          <small>Map preview pending coordinate review</small>
        </div>
      </section>
      <section className="section final-cta" aria-labelledby="next">
        <p className="eyebrow">16 / Next step</p>
        <h2 id="next">Make your next conversation concrete.</h2>
        <div className="actions">
          <a className="button" href="/request-job-pack/">
            Prepare a Job Pack brief ↗
          </a>
          <a href="/releases/">Check release status →</a>
          <a href="/contact/">Contact →</a>
        </div>
      </section>
    </>
  );
}
