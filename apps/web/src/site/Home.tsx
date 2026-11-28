import HoloStage from "../components/HoloStage";

type CapabilityStatus = "AVAILABLE" | "BETA" | "ROADMAP" | "CONCEPT";

const STATUS_VOCABULARY: Record<CapabilityStatus, string> = {
  AVAILABLE: "AVAILABLE",
  BETA: "BETA",
  ROADMAP: "ROADMAP",
  CONCEPT: "CONCEPT",
};

function StatusTag({ status }: { status: CapabilityStatus }) {
  return (
    <span className={`status-badge status-${status.toLowerCase()}`}>
      <span aria-hidden="true">●</span> {STATUS_VOCABULARY[status]}
    </span>
  );
}

export function Home() {
  return (
    <>
      {/* 1. HERO */}
      <section className="hero">
        <div>
          <p className="eyebrow">
            <span className="dot" />
            Engineering Intelligence. Proven by Evidence.
          </p>
          <h1>
            ZylForge.
            <br />
            <em>Engineering OS.</em>
          </h1>
          <p className="hero-copy">
            Engineering OS by Zylvex Technologies.
            <br />
            Engineered in Nigeria. Built for the world.
          </p>
          <div className="actions">
            <a className="button" href="/evidence/">
              SEE ZYLFORGE IN ACTION ↗
            </a>
            <a className="button secondary" href="/contact/">
              GET EARLY ACCESS
            </a>
            <a className="text-link" href="/learn/android/">
              EXPLORE ZYLFORGE LEARN →
            </a>
          </div>
          <p className="caption">
            Evidence-first engineering. Every claim backed by a verifiable
            trail.
          </p>
        </div>
        <HoloStage />
      </section>

      {/* 2. REAL PRODUCT PROOF */}
      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">01 / Product Proof</p>
          <h2>
            See ZylForge
            <br />
            in action.
          </h2>
          <p>Real screenshots, real workflows, real results. No concept art.</p>
        </div>
        <div className="proof-grid">
          <figure className="proof-shot">
            <img
              src="/media/screenshots/2026-11-28-workbench.png"
              alt="ZylForge Desktop Engineering Workbench showing a loaded STEP sample, kernel-measured volume and surface area, and the feature history panel."
              loading="lazy"
            />
            <figcaption>
              <strong>Engineering Workbench</strong>
              <span>OCCT 8.0.0 · measured volume and area · desktop 0.1.0</span>
            </figcaption>
          </figure>
          <figure className="proof-shot">
            <img
              src="/media/screenshots/2026-11-28-engineering-command-center.png"
              alt="ZylForge Desktop Engineering Command Center showing the model inspector, kernel validation status and engineering workflow regions."
              loading="lazy"
            />
            <figcaption>
              <strong>Engineering Command Center</strong>
              <span>Model context · validation · local kernel</span>
            </figcaption>
          </figure>
        </div>
        <div className="proof-context">
          <p>
            Both captures are from the Windows desktop build in this repository,
            taken on 28 November 2026. The geometry, measurements and kernel
            status are live values from that build — not mockups.
          </p>
          <a className="text-link" href="/evidence/">
            How we record product evidence →
          </a>
        </div>
      </section>

      {/* 3. THREE PRODUCT PATHS */}
      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">02 / Product Paths</p>
          <h2>
            One principle.
            <br />
            Three directions.
          </h2>
          <p>
            Make the work inspectable. Every product carries its own evidence.
          </p>
        </div>
        <div className="card-grid">
          <a className="card" href="/products/zylforge-engineering/">
            <span className="index">01 /</span>
            <StatusTag status="BETA" />
            <h3>Engineering OS</h3>
            <p>
              Design intent, model preparation and fabrication documentation.
              Requirements through review in one traceable record.
            </p>
            <span className="card-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
          <a className="card" href="/products/zylforge-learn/">
            <span className="index">02 /</span>
            <StatusTag status="AVAILABLE" />
            <h3>Learn</h3>
            <p>
              Engineering concepts through interactive mobile experiences.
              Educational geometry, not fabrication-grade models.
            </p>
            <span className="card-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
          <a className="card" href="/contact/">
            <span className="index">03 /</span>
            <StatusTag status="ROADMAP" />
            <h3>Institution</h3>
            <p>
              Enterprise and academic deployment. Curriculum integration,
              institutional administration and multi-seat access.
            </p>
            <span className="card-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
        </div>
      </section>

      {/* 4. ENGINEERING WORKFLOW */}
      <section className="section split">
        <div>
          <p className="eyebrow">03 / Engineering Workflow</p>
          <h2>
            Design.
            <br />
            Simulate.
            <br />
            Manufacture.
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
          {["Design", "Simulate", "Manufacture"].map((s, i) => (
            <li key={s}>
              <span>0{i + 1}</span>
              {s}
            </li>
          ))}
        </ol>
      </section>

      {/* 5. VERIFIED CAPABILITIES */}
      <section className="section">
        <p className="eyebrow">04 / Verified Capabilities</p>
        <div className="section-heading">
          <h2>What we have evidence for.</h2>
          <p>
            Every capability carries a status. Nothing is claimed without a
            trail.
          </p>
        </div>
        <div className="availability">
          {[
            ["STEP Import", "AVAILABLE"],
            ["Parametric Modelling", "BETA"],
            ["FEA Solver", "ROADMAP"],
            ["CAM Toolpath", "ROADMAP"],
            ["Cloud Collaboration", "CONCEPT"],
            ["AI Engineering Assistant", "CONCEPT"],
          ].map(([capability, status]) => (
            <div key={capability}>
              <strong>{capability}</strong>
              <StatusTag status={status as CapabilityStatus} />
            </div>
          ))}
        </div>
      </section>

      {/* 6. TRUST / EVIDENCE */}
      <section className="section split">
        <div>
          <p className="eyebrow">05 / Trust & Evidence</p>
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
            is presented as verified without evidence.
          </p>
          <div className="actions">
            <a className="text-link" href="/evidence/">
              Read the evidence standard →
            </a>
            <a className="text-link" href="/trust/">
              Understand the data boundaries →
            </a>
            <a className="text-link" href="/limitations/">
              Review limitations →
            </a>
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="section final-cta">
        <p className="eyebrow">06 / The next step</p>
        <h2>
          Get early access.
          <br />
          Shape what comes next.
        </h2>
        <div className="actions">
          <a className="button" href="/contact/">
            GET EARLY ACCESS ↗
          </a>
          <a className="text-link" href="/contact/">
            Contact us →
          </a>
        </div>
      </section>
    </>
  );
}
