const tracks = [
  {
    name: "Engineering foundations",
    status: "Three worked lessons available",
    detail:
      "Units, measurement, coordinates, materials and checking assumptions.",
    lessons: [
      [
        "Units, volume and a first mass estimate",
        "/learn/foundations/units-and-estimation/",
      ],
      [
        "Coordinates and edge distance",
        "/learn/foundations/coordinates-and-clearance/",
      ],
      ["Mass and weight", "/learn/foundations/mass-and-weight/"],
    ],
  },
  {
    name: "Design reasoning",
    status: "Coming online",
    detail:
      "Requirements, sketches, constraints, dimensions, revisions and review.",
  },
  {
    name: "Digital geometry",
    status: "Coming online",
    detail:
      "Solids, coordinate systems, assemblies and interchange boundaries.",
  },
  {
    name: "Analysis literacy",
    status: "Coming online",
    detail: "Loads, boundary conditions, convergence and interpretation.",
  },
  {
    name: "Manufacturing preparation",
    status: "Coming online",
    detail: "Stock, process choice, allowances, cut lists and drawings.",
  },
  {
    name: "Software for engineers",
    status: "Coming online",
    detail: "Repositories, tests, automation, evidence and provenance.",
  },
  {
    name: "Practice and projects",
    status: "Coming online",
    detail: "Guided exercises, common mistakes and reasoned checks.",
  },
  {
    name: "Educators and institutions",
    status: "Coming online",
    detail: "Accessible teaching, group practice and responsible pilots.",
  },
] as const;

export function LearningPaths() {
  return (
    <div className="learn-hub learn-paths">
      <section className="learn-intro" aria-labelledby="path-intro">
        <div>
          <p className="eyebrow">Choose a learning direction</p>
          <h2 id="path-intro">Build a habit of checking.</h2>
        </div>
        <p>
          The path begins with complete worked examples. Each future topic must
          explain the reasoning, show numbers and units, and make its limits
          visible before it is called a lesson. The other tracks show the
          intended breadth of Learn, not published course availability.
        </p>
      </section>
      <section aria-labelledby="path-tracks">
        <p className="eyebrow">Curriculum map</p>
        <h2 id="path-tracks">Eight tracks. A clear starting point.</h2>
        <div className="learn-track-grid">
          {tracks.map((track, index) => (
            <article className="learn-track" key={track.name}>
              <span className="learn-number">
                {String(index + 1).padStart(2, "0")} / TRACK
              </span>
              <h3>{track.name}</h3>
              <p>{track.detail}</p>
              <strong>{track.status}</strong>
              {"lessons" in track && (
                <ul>
                  {track.lessons.map(([title, path]) => (
                    <li key={path}>
                      <a href={path}>{title} →</a>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      </section>
      <section className="learn-platforms" aria-labelledby="path-next">
        <div>
          <p className="eyebrow">Continue</p>
          <h2 id="path-next">Learn where the evidence starts.</h2>
        </div>
        <div>
          <p>
            These web examples teach general concepts. Product-specific
            tutorials will require matching behavior from a reviewed ZylForge
            version and genuine captures from the running application.
          </p>
          <a href="/learn/">Return to Learn →</a>
        </div>
      </section>
    </div>
  );
}

export function CoordinatesLesson() {
  return (
    <article className="learn-lesson" aria-labelledby="coordinate-goal">
      <div className="lesson-notice">
        <strong>Learning example</strong>
        <p>
          This is a two-dimensional arithmetic exercise, not a ZylForge model,
          approved drawing or hole-placement rule. Real design needs tolerances,
          process constraints, strength review and the relevant standard.
        </p>
      </div>
      <section aria-labelledby="coordinate-goal">
        <p className="eyebrow">01 / Define the reference</p>
        <h2 id="coordinate-goal">Choose an origin before a coordinate.</h2>
        <p>
          Imagine a rectangular plate 120 mm wide and 80 mm high. Put the origin
          at its lower-left corner. The horizontal x direction points right; the
          vertical y direction points up. A circular hole has a 10 mm diameter
          and its centre is at (30 mm, 20 mm). Without the origin and axis
          directions, those two numbers do not locate a feature.
        </p>
      </section>
      <section aria-labelledby="coordinate-edges">
        <p className="eyebrow">02 / From centre to edge</p>
        <h2 id="coordinate-edges">Account for the radius.</h2>
        <p>
          The hole radius is half its diameter: 10 ÷ 2 = 5 mm. Subtract that
          radius from the centre-to-edge distances to find the remaining
          material in this ideal sketch.
        </p>
        <div className="lesson-calculation">Left: 30 − 5 = 25 mm</div>
        <div className="lesson-calculation">Right: 120 − 30 − 5 = 85 mm</div>
        <div className="lesson-calculation">Bottom: 20 − 5 = 15 mm</div>
        <div className="lesson-calculation">Top: 80 − 20 − 5 = 55 mm</div>
        <p>
          The smallest ideal edge distance is 15 mm at the bottom. This says
          where the geometry is closest to an edge; it does not say whether the
          plate is strong enough or the hole is manufacturable.
        </p>
      </section>
      <section aria-labelledby="coordinate-check">
        <p className="eyebrow">03 / Check a second position</p>
        <h2 id="coordinate-check">Move the centre, keep the method.</h2>
        <p>
          Suppose the same 10 mm hole moves to (90 mm, 60 mm). Pause and
          calculate the four remaining edge distances. The answer is 85 mm left,
          25 mm right, 55 mm bottom and 15 mm top. It mirrors the first position
          across the plate centre. That symmetry is a quick way to check the
          arithmetic.
        </p>
      </section>
      <section aria-labelledby="coordinate-limit">
        <p className="eyebrow">04 / Know what is missing</p>
        <h2 id="coordinate-limit">A dimension is only part of a design.</h2>
        <ul>
          <li>
            Define the units, origin, axes and hole diameter on a real drawing.
          </li>
          <li>Specify position and size tolerances appropriate to the job.</li>
          <li>
            Check material, loading, joining method and manufacturing process.
          </li>
          <li>Have a responsible reviewer approve the finished design.</li>
        </ul>
      </section>
      <nav className="lesson-next" aria-label="Continue learning">
        <a href="/learn/foundations/units-and-estimation/">← Previous lesson</a>
        <a href="/learn/foundations/mass-and-weight/">Next lesson →</a>
      </nav>
    </article>
  );
}

export function MassWeightLesson() {
  return (
    <article className="learn-lesson" aria-labelledby="mass-weight-goal">
      <div className="lesson-notice">
        <strong>Learning example</strong>
        <p>
          This ideal arithmetic does not establish a safe working load, lifting
          plan or structural capacity. Real loads can include motion, impact,
          uneven support and other effects that need a qualified review.
        </p>
      </div>
      <section aria-labelledby="mass-weight-goal">
        <p className="eyebrow">01 / Name the quantities</p>
        <h2 id="mass-weight-goal">Kilograms are not newtons.</h2>
        <p>
          Imagine a component with a mass of 12 kg. Mass describes the amount of
          matter in this example. Weight is the gravitational force acting on
          it. Use an approximate gravitational acceleration of 9.81 m/s² near
          Earth&apos;s surface. This value is an assumption for the lesson, not
          a measured site condition.
        </p>
      </section>
      <section aria-labelledby="mass-weight-calc">
        <p className="eyebrow">02 / Calculate and cancel units</p>
        <h2 id="mass-weight-calc">Force equals mass times acceleration.</h2>
        <div className="lesson-calculation">12 kg × 9.81 m/s² = 117.72 N</div>
        <p>
          A newton is one kilogram metre per second squared, so the units match
          the force result. Rounded sensibly, the component&apos;s static weight
          in this example is about 118 N. Calling it “12 kilograms of force”
          hides the distinction and can make later calculations ambiguous.
        </p>
      </section>
      <section aria-labelledby="mass-weight-check">
        <p className="eyebrow">03 / Check the scale</p>
        <h2 id="mass-weight-check">What if mass doubles?</h2>
        <p>
          If the mass becomes 24 kg and the assumed acceleration stays the same,
          the gravitational force doubles: 24 × 9.81 = 235.44 N. An answer of
          23.544 N would be a decimal-place error. The proportional check
          catches that error before any more detailed work.
        </p>
      </section>
      <section aria-labelledby="mass-weight-limits">
        <p className="eyebrow">04 / Separate arithmetic from approval</p>
        <h2 id="mass-weight-limits">Static weight is not a design load.</h2>
        <ul>
          <li>Acceleration during lifting or transport can change forces.</li>
          <li>Connections and supports may share the load unevenly.</li>
          <li>Geometry, material condition and failure modes still matter.</li>
          <li>
            Use the applicable requirements and responsible review for a real
            design.
          </li>
        </ul>
      </section>
      <nav className="lesson-next" aria-label="Continue learning">
        <a href="/learn/foundations/coordinates-and-clearance/">
          ← Previous lesson
        </a>
        <a href="/learn/paths/">All learning paths →</a>
      </nav>
    </article>
  );
}
