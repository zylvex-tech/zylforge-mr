/**
 * Per-page explanatory figures.
 *
 * These are **diagrams, not decoration**. Each one renders the actual structure
 * of the page it sits on — the stages of a process, the zones of a data
 * boundary, the rungs of a status ladder — using that page's own labels. The
 * requirements doc (§4) forbids filler imagery, and it is right to: a stock
 * photograph on a governance page makes the page worse. A diagram that shows
 * the reader how something is arranged makes it better.
 *
 * Two rules every figure here obeys:
 *
 * 1. **Nothing impersonates a product.** No figure may look like a runtime
 *    screenshot or a captured result. These are conceptual and say so.
 * 2. **Every figure carries a limitation in its own caption.** A diagram is a
 *    simplification, and a reader who does not know what was left out will
 *    over-read it. That is the same failure mode as an unhedged claim.
 *
 * Figures are built from HTML and CSS rather than inline SVG so that text
 * reflows and stays legible at 320px. Only the connectors are decorative.
 */
import styles from "./PageFigure.module.css";

/** A single stage in a left-to-right or top-to-bottom process. */
interface Stage {
  label: string;
  note: string;
}

export type FigureSpec =
  | {
      kind: "flow";
      eyebrow: string;
      caption: string;
      stages: Stage[];
    }
  | {
      kind: "boundary";
      eyebrow: string;
      caption: string;
      zones: Stage[];
    }
  | {
      kind: "ladder";
      eyebrow: string;
      caption: string;
      rungs: (Stage & { state: "reached" | "current" | "ahead" })[];
    }
  | {
      kind: "stack";
      eyebrow: string;
      caption: string;
      layers: Stage[];
    }
  | {
      kind: "gate";
      eyebrow: string;
      caption: string;
      checks: (Stage & { met: boolean })[];
    }
  | {
      kind: "register";
      eyebrow: string;
      caption: string;
      columns: [string, string];
      rows: [string, string][];
    };

function Caption({ eyebrow, caption }: { eyebrow: string; caption: string }) {
  return (
    <figcaption className={styles.caption}>
      <span className={styles.kind}>{eyebrow}</span>
      {caption}
    </figcaption>
  );
}

function Flow({ spec }: { spec: Extract<FigureSpec, { kind: "flow" }> }) {
  return (
    <ol className={styles.flow}>
      {spec.stages.map((stage, i) => (
        <li key={stage.label}>
          <span className={styles.stepIndex}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <strong>{stage.label}</strong>
          <span className={styles.note}>{stage.note}</span>
        </li>
      ))}
    </ol>
  );
}

function Boundary({
  spec,
}: {
  spec: Extract<FigureSpec, { kind: "boundary" }>;
}) {
  return (
    <div className={styles.boundary}>
      {spec.zones.map((zone, i) => (
        <div key={zone.label} className={styles.zone}>
          <strong>{zone.label}</strong>
          <span className={styles.note}>{zone.note}</span>
          {i < spec.zones.length - 1 && (
            <span className={styles.connector} aria-hidden="true">
              →
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Ladder({ spec }: { spec: Extract<FigureSpec, { kind: "ladder" }> }) {
  return (
    <ol className={styles.ladder}>
      {spec.rungs.map((rung) => (
        <li key={rung.label} data-state={rung.state}>
          <span className={styles.marker} aria-hidden="true" />
          <div>
            <strong>{rung.label}</strong>
            <span className={styles.note}>{rung.note}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Stack({ spec }: { spec: Extract<FigureSpec, { kind: "stack" }> }) {
  return (
    <ol className={styles.stack}>
      {spec.layers.map((layer, i) => (
        <li key={layer.label} style={{ ["--depth" as string]: i }}>
          <strong>{layer.label}</strong>
          <span className={styles.note}>{layer.note}</span>
        </li>
      ))}
    </ol>
  );
}

function Gate({ spec }: { spec: Extract<FigureSpec, { kind: "gate" }> }) {
  return (
    <ul className={styles.gate}>
      {spec.checks.map((check) => (
        <li key={check.label} data-met={check.met}>
          <span className={styles.mark} aria-hidden="true">
            {check.met ? "✓" : "—"}
          </span>
          <div>
            <strong>{check.label}</strong>
            <span className={styles.note}>{check.note}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Register({
  spec,
}: {
  spec: Extract<FigureSpec, { kind: "register" }>;
}) {
  return (
    <table className={styles.register}>
      <thead>
        <tr>
          <th scope="col">{spec.columns[0]}</th>
          <th scope="col">{spec.columns[1]}</th>
        </tr>
      </thead>
      <tbody>
        {spec.rows.map(([left, right]) => (
          <tr key={left}>
            <th scope="row">{left}</th>
            <td>{right}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function render(spec: FigureSpec) {
  switch (spec.kind) {
    case "flow":
      return <Flow spec={spec} />;
    case "boundary":
      return <Boundary spec={spec} />;
    case "ladder":
      return <Ladder spec={spec} />;
    case "stack":
      return <Stack spec={spec} />;
    case "gate":
      return <Gate spec={spec} />;
    case "register":
      return <Register spec={spec} />;
  }
}

/**
 * The route registry.
 *
 * A route with no entry renders nothing — deliberately. A figure must earn its
 * place by explaining something, and an empty entry is better than a generic
 * one. `check:figure` in the gate set reports how many routes carry one, so the
 * coverage number is measured rather than assumed.
 */
export const figureByPath: Record<string, FigureSpec> = {
  "/solutions/": {
    kind: "gate",
    eyebrow: "Concept / choosing a route",
    caption:
      "A conceptual ordering of the four questions that decide which route fits. It is not a decision procedure, and it does not establish that any product is available.",
    checks: [
      {
        label: "Is the need a document or a capability?",
        note: "A document can be scoped and delivered today; a capability depends on a release.",
        met: true,
      },
      {
        label: "Is there a drawing or a measured part?",
        note: "Measured components are usually more trustworthy than a copied drawing.",
        met: true,
      },
      {
        label: "Is the material and quantity fixed?",
        note: "A repeat run needs a different cut strategy, not just a different price.",
        met: true,
      },
      {
        label: "Who checks the fit?",
        note: "An unnamed checker is an unchecked part.",
        met: false,
      },
    ],
  },
  "/trust/": {
    kind: "boundary",
    eyebrow: "Concept / data boundary",
    caption:
      "A conceptual map of where data sits on this site. It is not an audited network boundary, and it does not establish that any future feature will preserve it.",
    zones: [
      {
        label: "This browser",
        note: "Drafts you type, and the theme you choose, stay in this tab.",
      },
      {
        label: "Your email client",
        note: "Opening a draft in your own mail client sends nothing through this site.",
      },
      {
        label: "No server here",
        note: "There is no account, no upload and no submission endpoint.",
      },
    ],
  },
  "/evidence/": {
    kind: "ladder",
    eyebrow: "Concept / the evidence ladder",
    caption:
      "A conceptual ordering of what supports a claim, weakest first. It is a description of the standard, not a claim that any rung has been reached.",
    rungs: [
      {
        label: "Assertion",
        note: "A statement with nothing behind it. Not evidence.",
        state: "ahead",
      },
      {
        label: "Source code",
        note: "Something exists. It establishes nothing about behaviour.",
        state: "ahead",
      },
      {
        label: "Test present",
        note: "A test file is not a test run, and a test run is not a pass.",
        state: "ahead",
      },
      {
        label: "Reproducible record",
        note: "Command, artefact, date and reviewer, all recorded.",
        state: "current",
      },
    ],
  },
  "/releases/": {
    kind: "ladder",
    eyebrow: "Concept / release vocabulary",
    caption:
      "The states a product can be in, and where each stands today. The marks show the current position; they are not a schedule.",
    rungs: [
      {
        label: "Direction",
        note: "Described publicly. Nothing is built.",
        state: "reached",
      },
      {
        label: "In development",
        note: "ZylForge Engineering. No approved release version.",
        state: "current",
      },
      {
        label: "Preview",
        note: "ZylForge Learn. Educational material, not a validated tool.",
        state: "reached",
      },
      {
        label: "Released",
        note: "No product has reached this state.",
        state: "ahead",
      },
    ],
  },
  "/limitations/": {
    kind: "register",
    eyebrow: "Concept / the limitation register",
    caption:
      "A summary of the areas where this site states a limit. The full statement is on each area's own page; this table is an index, not the record.",
    columns: ["Area", "The limit, in one line"],
    rows: [
      ["Products", "Nothing is released, so no capability is described."],
      ["Media", "Editorial artwork only; no genuine runtime capture exists."],
      [
        "Documentation",
        "Most topics are not written to the documentation standard.",
      ],
      ["Legal", "No policy has been legally reviewed."],
      [
        "Operations",
        "Not deployed, not indexed, no endpoint, no service level.",
      ],
      [
        "Accessibility",
        "No conformance level is claimed and testing is incomplete.",
      ],
    ],
  },
  "/pricing/": {
    kind: "flow",
    eyebrow: "Concept / how a price is reached",
    caption:
      "The sequence by which a scoped price would be established. No step has produced a published figure, and this is not a quotation.",
    stages: [
      {
        label: "Written scope",
        note: "The deliverable, the exclusions and the acceptance owner, in writing.",
      },
      {
        label: "Open questions",
        note: "Units, revision, material and quantity resolved or explicitly left open.",
      },
      {
        label: "Review",
        note: "A person checks the scope before any number is offered.",
      },
      {
        label: "Scoped quotation",
        note: "Given for one job, in writing. Never a standing price list.",
      },
    ],
  },
  "/case-studies/": {
    kind: "gate",
    eyebrow: "Concept / publication gate",
    caption:
      "The conditions a case study must satisfy before publication. Every one is unmet, which is why this page carries no study.",
    checks: [
      {
        label: "Named, written customer consent",
        note: "Covering the name, the industry and the figures separately.",
        met: false,
      },
      {
        label: "A result with a unit and a baseline",
        note: "A percentage with no baseline is unreadable.",
        met: false,
      },
      {
        label: "The method, reproducible by a reader",
        note: "A result without a method cannot be checked.",
        met: false,
      },
      {
        label: "Limits written by the same author",
        note: "A study that omits its limits is not honest.",
        met: false,
      },
    ],
  },
  "/accessibility/": {
    kind: "register",
    eyebrow: "Concept / accessibility position",
    caption:
      "What is done today against what is not established. This is a self-assessment, not a conformance audit, and no WCAG level is claimed.",
    columns: ["Practice", "Position"],
    rows: [
      [
        "Keyboard operation and focus visibility",
        "Implemented; manually checked",
      ],
      ["Skip link and landmark structure", "Implemented"],
      ["Reduced-motion handling", "Implemented"],
      ["200% zoom reflow", "Tested at a halved viewport"],
      ["Screen-reader testing", "Incomplete; not a conformance claim"],
      ["Formal WCAG audit", "Not performed"],
    ],
  },
  "/learn/": {
    kind: "flow",
    eyebrow: "Concept / how a lesson works",
    caption:
      "The shape every lesson on this site follows. It describes the lesson format, not a product feature or a learning outcome.",
    stages: [
      {
        label: "Concept",
        note: "The idea in plain language, with its units stated.",
      },
      {
        label: "Worked example",
        note: "Arithmetic a reader can check by hand.",
      },
      {
        label: "Practice",
        note: "A task attempted before the answer is shown.",
      },
      {
        label: "Boundaries",
        note: "What the method does not cover, and where it fails.",
      },
    ],
  },
  "/assistant/": {
    kind: "boundary",
    eyebrow: "Concept / assistant boundary",
    caption:
      "Where the assistant may and may not reach. No model provider is connected, so the right-hand zone is inactive today.",
    zones: [
      {
        label: "Published pages",
        note: "The only sources it may cite. It cannot invent one.",
      },
      {
        label: "Your question",
        note: "Matched against published topics. Nothing is stored.",
      },
      {
        label: "Model provider",
        note: "Not connected. Activation needs reviewed consent and rate controls.",
      },
    ],
  },
  "/docs/": {
    kind: "gate",
    eyebrow: "Concept / the documentation standard",
    caption:
      "What a finished documentation page must contain. Most topics do not yet meet it, which is stated on each page rather than implied.",
    checks: [
      {
        label: "Supported version and platform",
        note: "A procedure without a version is a guess.",
        met: false,
      },
      { label: "Prerequisites", note: "What must be true first.", met: false },
      {
        label: "Exact steps and expected result",
        note: "Reproducible by a reader who was not there.",
        met: false,
      },
      {
        label: "Failure cases",
        note: "What goes wrong, and what to do about it.",
        met: false,
      },
      {
        label: "Named reviewer and review date",
        note: "An unreviewed procedure is an unreviewed claim.",
        met: false,
      },
    ],
  },
};

export function PageFigure({ path }: { path: string }) {
  const spec = figureByPath[path];
  if (!spec) return null;
  return (
    <figure className={styles.figure} data-kind={spec.kind}>
      {render(spec)}
      <Caption eyebrow={spec.eyebrow} caption={spec.caption} />
    </figure>
  );
}
