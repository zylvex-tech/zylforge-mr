const tracks = [
  {
    name: "Engineering foundations",
    status: "Four worked lessons available",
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
      ["Read a tolerance range", "/learn/foundations/tolerance-range/"],
    ],
  },
  {
    name: "Design reasoning",
    status: "Published orientation guide",
    detail:
      "Requirements, sketches, constraints, dimensions, revisions and review.",
    lessons: [
      [
        "Core concepts: requirement, review and evidence",
        "/docs/engineering/concepts/",
      ],
    ],
  },
  {
    name: "Digital geometry",
    status: "Published orientation guide",
    detail:
      "Solids, coordinate systems, assemblies and interchange boundaries.",
    lessons: [
      ["Geometry and modelling concepts", "/docs/engineering/geometry/"],
    ],
  },
  {
    name: "Analysis literacy",
    status: "Published orientation guide",
    detail: "Loads, boundary conditions, convergence and interpretation.",
    lessons: [["Analysis literacy", "/docs/engineering/fea/"]],
  },
  {
    name: "Manufacturing preparation",
    status: "Published guides and checklist",
    detail: "Stock, process choice, allowances, cut lists and drawings.",
    lessons: [
      ["Prepare a fabrication brief", "/docs/services/job-pack-guide/"],
      ["Job Pack input checklist", "/docs/services/input-checklist/"],
      ["Job Pack deliverables", "/docs/services/deliverables/"],
    ],
  },
  {
    name: "Software for engineers",
    status: "Published orientation guides",
    detail: "Repositories, tests, automation, evidence and provenance.",
    lessons: [
      ["ZylCode project context", "/docs/zylcode/"],
      ["ZylCode evidence and review", "/docs/zylcode/memory-evidence/"],
    ],
  },
  {
    name: "Practice and projects",
    status: "Published reference guides",
    detail: "Guided exercises, common mistakes and reasoned checks.",
    lessons: [
      ["Review and acceptance", "/docs/services/review-acceptance/"],
      ["Support and frequently asked questions", "/docs/support/faq/"],
    ],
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
          The path begins with complete worked examples. Each published topic
          explain the reasoning, show numbers and units, and make its limits
          visible before it is called a lesson. The other tracks show the
          intended breadth of Learn, not published course availability.
        </p>
      </section>
      <section aria-labelledby="path-tracks">
        <p className="eyebrow">Curriculum map</p>
        <h2 id="path-tracks">Eight tracks. One growing foundation.</h2>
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
        <a href="/learn/foundations/tolerance-range/">Next lesson →</a>
      </nav>
    </article>
  );
}

export function ToleranceLesson() {
  return (
    <article className="learn-lesson" aria-labelledby="tolerance-goal">
      <div className="lesson-notice">
        <strong>Learning example</strong>
        <p>
          This shows notation and arithmetic only. It is not an inspection
          instruction, a drawing requirement or an acceptance decision. Use the
          governing drawing, measurement method and responsible review for real
          work.
        </p>
      </div>
      <section aria-labelledby="tolerance-goal">
        <p className="eyebrow">01 / Read the callout</p>
        <h2 id="tolerance-goal">
          A nominal size is not the whole instruction.
        </h2>
        <p>
          Imagine a study drawing labels one length as 50.0 mm ± 0.5 mm. The
          nominal value is 50.0 mm. The plus-or-minus value describes an equal
          arithmetic range around that nominal value in this example.
        </p>
        <figure className="lesson-diagram">
          <svg
            viewBox="0 0 720 240"
            role="img"
            aria-labelledby="tolerance-diagram-title tolerance-diagram-desc"
          >
            <title id="tolerance-diagram-title">
              A tolerance range from 49.5 to 50.5 millimetres
            </title>
            <desc id="tolerance-diagram-desc">
              A horizontal number line marks the lower limit, nominal size and
              upper limit.
            </desc>
            <line
              x1="100"
              y1="122"
              x2="620"
              y2="122"
              className="lesson-diagram-line"
            />
            <line
              x1="100"
              y1="105"
              x2="100"
              y2="139"
              className="lesson-diagram-tick"
            />
            <line
              x1="360"
              y1="88"
              x2="360"
              y2="156"
              className="lesson-diagram-nominal"
            />
            <line
              x1="620"
              y1="105"
              x2="620"
              y2="139"
              className="lesson-diagram-tick"
            />
            <text x="100" y="177" textAnchor="middle">
              49.5 mm
            </text>
            <text x="360" y="64" textAnchor="middle">
              50.0 mm nominal
            </text>
            <text x="620" y="177" textAnchor="middle">
              50.5 mm
            </text>
            <path d="M100 92H620" className="lesson-diagram-range" />
            <text x="360" y="214" textAnchor="middle">
              illustrative arithmetic range: 1.0 mm wide
            </text>
          </svg>
          <figcaption>
            Concept diagram. A real drawing can use different tolerance systems
            and rules.
          </figcaption>
        </figure>
      </section>
      <section aria-labelledby="tolerance-range">
        <p className="eyebrow">02 / Calculate both limits</p>
        <h2 id="tolerance-range">Subtract once. Add once.</h2>
        <div className="lesson-calculation">
          Lower limit: 50.0 − 0.5 = 49.5 mm
        </div>
        <div className="lesson-calculation">
          Upper limit: 50.0 + 0.5 = 50.5 mm
        </div>
        <p>
          The allowed arithmetic interval is therefore 49.5 mm through 50.5 mm.
          Keep the unit in every line: a bare number cannot show whether a
          measurement, a tolerance or a unit conversion was intended.
        </p>
      </section>
      <section aria-labelledby="tolerance-compare">
        <p className="eyebrow">03 / Compare observations</p>
        <h2 id="tolerance-compare">Ask a bounded question.</h2>
        <p>
          A reading of 50.3 mm falls numerically between the two example limits.
          A reading of 50.7 mm falls above the example upper limit. That is a
          useful check of the number-line logic; it is not enough by itself to
          decide whether an actual part is acceptable.
        </p>
        <div
          className="lesson-comparison"
          aria-label="Example measurement comparison"
        >
          <div>
            <strong>50.3 mm</strong>
            <span>inside this example&apos;s arithmetic range</span>
          </div>
          <div>
            <strong>50.7 mm</strong>
            <span>above this example&apos;s upper limit</span>
          </div>
        </div>
      </section>
      <section aria-labelledby="tolerance-limits">
        <p className="eyebrow">04 / Keep the decision context</p>
        <h2 id="tolerance-limits">Measurement has a method.</h2>
        <ul>
          <li>Confirm the drawing revision and the feature being measured.</li>
          <li>Use the specified datum, instrument and measurement method.</li>
          <li>
            Consider measurement uncertainty and environmental conditions.
          </li>
          <li>Follow the documented inspection and disposition process.</li>
        </ul>
      </section>
      <nav className="lesson-next" aria-label="Continue learning">
        <a href="/learn/foundations/mass-and-weight/">← Previous lesson</a>
        <a href="/learn/paths/">All learning paths →</a>
      </nav>
    </article>
  );
}
