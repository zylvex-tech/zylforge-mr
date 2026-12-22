const learningAreas = [
  {
    number: "01",
    title: "Foundations",
    detail:
      "Units, geometry, materials and how to check a result before trusting it.",
    href: "/learn/foundations/units-and-estimation/",
    label: "Start a worked example",
    state: "Four worked lessons available",
  },
  {
    number: "02",
    title: "Learning paths",
    detail:
      "A proposed sequence from first principles to design and manufacturing context.",
    href: "/learn/paths/",
    label: "Explore the path outline",
    state: "Four lessons · more coming online",
  },
  {
    number: "03",
    title: "Practice and courses",
    detail:
      "Exercises will pair assumptions, worked reasoning and a way to check the answer.",
    href: "/learn/courses/",
    label: "View course status",
    state: "Coming online",
  },
  {
    number: "04",
    title: "Tools and platforms",
    detail:
      "Understand the educational Android preview and the separate iOS development path.",
    href: "/learn/tools/",
    label: "Explore learning tools",
    state: "Platform status shown separately",
  },
];

export function LearnHub() {
  return (
    <div className="learn-hub">
      <section className="learn-intro" aria-labelledby="learn-intro-title">
        <div>
          <p className="eyebrow">An original ZylForge learning system</p>
          <h2 id="learn-intro-title">Understand it. Work it. Check it.</h2>
        </div>
        <p>
          Learn begins with a concept, a worked example and the reason behind
          each step. The full library will grow by topic and platform. An
          educational illustration is never an approved manufacturing result.
        </p>
      </section>
      <figure className="learn-visual">
        <img
          src="/media/editorial/learn-measurement-concept.png"
          alt="Conceptual engineering study with metal samples, a ruler, a caliper and graph paper"
          width="1672"
          height="941"
          loading="lazy"
        />
        <figcaption>
          Generated editorial illustration. These are not ZylForge product
          outputs or approved manufacturing measurements.
        </figcaption>
      </figure>
      <section aria-labelledby="learn-areas-title">
        <div className="learn-section-heading">
          <p className="eyebrow">Explore by purpose</p>
          <h2 id="learn-areas-title">Four ways into learning.</h2>
        </div>
        <div className="learn-area-grid">
          {learningAreas.map((area) => (
            <article className="learn-area" key={area.number}>
              <span className="learn-number">{area.number} / LEARN</span>
              <h3>{area.title}</h3>
              <p>{area.detail}</p>
              <small>{area.state}</small>
              <a href={area.href}>{area.label} →</a>
            </article>
          ))}
        </div>
        <p className="learn-library-link">
          <a className="button secondary" href="/resources/">
            Browse the published resource library →
          </a>
        </p>
      </section>
      <section className="learn-feature" aria-labelledby="learn-feature-title">
        <div>
          <p className="eyebrow">First complete lesson</p>
          <h2 id="learn-feature-title">How heavy is the starting stock?</h2>
          <p>
            A 100 × 50 × 20 mm steel block gives a clear first estimate. Convert
            volume to cubic metres, multiply by an assumed density, then name
            everything the estimate leaves out.
          </p>
          <a className="button" href="/learn/foundations/units-and-estimation/">
            Work through the example ↗
          </a>
        </div>
        <div
          className="learn-equation"
          aria-label="One hundred times fifty times twenty millimetres cubed equals one hundred thousand cubic millimetres"
        >
          <span>100 × 50 × 20</span>
          <strong>100,000 mm³</strong>
          <small>Start with the geometry. Question the assumptions.</small>
        </div>
      </section>
      <section className="learn-feature" aria-labelledby="learn-second-title">
        <div>
          <p className="eyebrow">Next foundations lesson</p>
          <h2 id="learn-second-title">Where is the hole?</h2>
          <p>
            Use an origin and coordinates to place a feature on a plate, then
            calculate its distance from each edge. The example shows why
            coordinates alone do not approve a design.
          </p>
          <a
            className="button"
            href="/learn/foundations/coordinates-and-clearance/"
          >
            Read the second lesson ↗
          </a>
        </div>
        <div
          className="learn-equation"
          aria-label="Plate width one hundred twenty millimetres, hole centre thirty millimetres from the left, radius five millimetres; remaining left edge distance twenty-five millimetres"
        >
          <span>30 − 5</span>
          <strong>25 mm</strong>
          <small>A coordinate has meaning only with a reference.</small>
        </div>
      </section>
      <section className="learn-feature" aria-labelledby="learn-third-title">
        <div>
          <p className="eyebrow">New foundations lesson</p>
          <h2 id="learn-third-title">What does ± actually allow?</h2>
          <p>
            Read a nominal dimension, calculate both ends of its tolerance
            range, and distinguish an arithmetic check from a real inspection
            decision. A diagram makes the interval visible before the numbers
            do.
          </p>
          <a className="button" href="/learn/foundations/tolerance-range/">
            Read the tolerance lesson ↗
          </a>
        </div>
        <div
          className="learn-equation"
          aria-label="Fifty millimetres plus or minus zero point five millimetres gives an illustrative range from forty-nine point five to fifty point five millimetres"
        >
          <span>50.0 ± 0.5 mm</span>
          <strong>49.5 — 50.5 mm</strong>
          <small>Read the range. Then check the method.</small>
        </div>
      </section>
      <section
        className="learn-platforms"
        aria-labelledby="learn-platforms-title"
      >
        <div>
          <p className="eyebrow">Learning on devices</p>
          <h2 id="learn-platforms-title">Different platforms. Clear status.</h2>
        </div>
        <div>
          <p>
            Android has educational preview source; a public install is not
            verified here. iOS is a native development direction without an
            offered distribution link. The web lessons stand on their own.
          </p>
          <a href="/learn/android/">Android preview →</a>
          <a href="/learn/ios/">iOS development status →</a>
        </div>
      </section>
      <section className="learn-platforms" aria-labelledby="learn-more-title">
        <div>
          <p className="eyebrow">More of Learn</p>
          <h2 id="learn-more-title">Who each direction is for.</h2>
        </div>
        <div>
          <p>
            These routes describe the wider Learn direction. Each carries its
            own publication status and does not borrow availability from the
            lessons above.
          </p>
          <a href="/learn/tools/">Tools and platforms →</a>
          <a href="/learn/ai-tutor/">AI tutor boundary →</a>
          <a href="/learn/institutions/">Institutions and pilots →</a>
          <a href="/learn/educators/">For educators →</a>
        </div>
      </section>
    </div>
  );
}

export function UnitsLesson() {
  return (
    <article className="learn-lesson" aria-labelledby="lesson-goal">
      <div className="lesson-notice">
        <strong>Learning example</strong>
        <p>
          This is arithmetic for an ideal rectangular block, not an output from
          ZylForge software or a bill of material. Verify actual stock,
          material, tolerances and process with a responsible engineer.
        </p>
      </div>
      <section aria-labelledby="lesson-goal">
        <p className="eyebrow">01 / Set up the question</p>
        <h2 id="lesson-goal">Estimate before you specify.</h2>
        <p>
          Suppose a rectangular steel blank is 100 mm long, 50 mm wide and 20 mm
          thick. What would its mass be if it were solid throughout? Assume a
          density of 7,850 kg/m³ for this example. A real alloy or supplied
          stock can differ, so record the grade and supplier value when a
          decision depends on mass.
        </p>
      </section>
      <section aria-labelledby="lesson-volume">
        <p className="eyebrow">02 / Keep the units visible</p>
        <h2 id="lesson-volume">Find the volume.</h2>
        <div className="lesson-calculation">
          100 mm × 50 mm × 20 mm = 100,000 mm³
        </div>
        <p>
          Multiplying three lengths produces cubic millimetres. Density is in
          kilograms per cubic metre, so convert before multiplying. Since one
          metre is 1,000 millimetres, one cubic metre is 1,000³, or one billion
          cubic millimetres.
        </p>
        <div className="lesson-calculation">
          100,000 mm³ ÷ 1,000,000,000 = 0.0001 m³
        </div>
      </section>
      <section aria-labelledby="lesson-mass">
        <p className="eyebrow">03 / Apply the assumption</p>
        <h2 id="lesson-mass">Multiply volume by density.</h2>
        <div className="lesson-calculation">
          0.0001 m³ × 7,850 kg/m³ = 0.785 kg
        </div>
        <p>
          The cubic metres cancel, leaving kilograms. The ideal solid blank is
          about 0.785 kg, or 785 g. This is a useful order-of-magnitude check
          before detailed design, handling or shipping estimates.
        </p>
      </section>
      <section aria-labelledby="lesson-check">
        <p className="eyebrow">04 / Test the result</p>
        <h2 id="lesson-check">What would change it?</h2>
        <ul>
          <li>
            A bore, pocket or cutout removes material from the finished part.
          </li>
          <li>Machining allowance can make the purchased blank larger.</li>
          <li>Material grade, density and stock dimensions may differ.</li>
          <li>Packaging and fixtures add mass to a shipment.</li>
        </ul>
        <p>
          Quick check: if thickness doubles to 40 mm while the other values stay
          fixed, both volume and mass double. The volume becomes 0.0002 m³, so
          the ideal mass is 1.57 kg. This proportional check helps catch a unit
          or decimal-place error.
        </p>
      </section>
      <nav className="lesson-next" aria-label="Continue learning">
        <a href="/learn/">← Learn home</a>
        <a href="/learn/foundations/coordinates-and-clearance/">
          Next lesson →
        </a>
      </nav>
    </article>
  );
}
