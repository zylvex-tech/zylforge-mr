/**
 * Platform architecture surfaces.
 *
 * Two bespoke renderings that the generic section renderer cannot produce:
 *
 * 1. `PlatformPipeline` — the nine-stage chain from human intent to a
 *    recorded engineering artefact. The chain is the platform's central claim,
 *    and a numbered list of `<li>` would flatten the one thing that matters
 *    about it: that each stage constrains the next, and that the stage states
 *    are not uniform. So each stage carries its own state marker, and the
 *    connector between stages is drawn rather than implied.
 *
 * 2. `CapabilityMatrix` — capability against state, as a real table. A table
 *    is the correct element for this: the reader is comparing three columns
 *    across eight rows, and a definition list would make that comparison
 *    harder rather than easier.
 *
 * Claim discipline: the state markers are the ones the engineering evidence
 * supports. `Exercised` means the behaviour was carried out on an installed
 * build and measured. `In development` means implemented and tested in the
 * repository with no installed-build confirmation. `Direction` means designed
 * and intended. Nothing here upgrades a state, and no count of tests,
 * operations or features appears.
 */

type StageState = "exercised" | "development" | "direction";

const STAGE_STATE_LABEL: Record<StageState, string> = {
  exercised: "Exercised and measured",
  development: "Under active development",
  direction: "Direction only",
};

const pipeline: {
  name: string;
  detail: string;
  state: StageState;
}[] = [
  {
    name: "Human engineering intent",
    detail:
      "An engineer states what has to be true of the result. This is the only stage that carries judgement about the requirement, and nothing downstream is allowed to replace it.",
    state: "exercised",
  },
  {
    name: "AI engineer",
    detail:
      "The intent is translated into a proposal. The model interprets and proposes; it does not decide, and it has no path to the kernel that bypasses the approval stage.",
    state: "development",
  },
  {
    name: "Typed engineering operation",
    detail:
      "The proposal becomes structured data with named fields: the operation, its target, its inputs and its parameters. Being typed is what makes it inspectable before it runs and replayable after.",
    state: "exercised",
  },
  {
    name: "Approval gate",
    detail:
      "A person approves or rejects the operation, and the decision is recorded either way. It sits before execution because execution is the point after which a decision cannot be withdrawn.",
    state: "development",
  },
  {
    name: "Deterministic kernel",
    detail:
      "An isolated geometry worker executes the operation by the same rules every time. The same input produces the same result, on any machine, which is what makes regeneration possible.",
    state: "exercised",
  },
  {
    name: "Geometry and measurement",
    detail:
      "The kernel returns a body and the measured quantities that describe it. The measurement is read from the kernel rather than from the interface, so a divergence between the two is detectable.",
    state: "exercised",
  },
  {
    name: "Verification",
    detail:
      "The measured result is compared against the expectation that was stated before execution. Where they agree the operation is verified; where they do not, the divergence is the finding.",
    state: "exercised",
  },
  {
    name: "Evidence and provenance",
    detail:
      "Each boundary of the chain is recorded with the session and build it belongs to. The record is local and structured, and it carries no credentials and no copy of the design.",
    state: "exercised",
  },
  {
    name: "Engineering artefact",
    detail:
      "The result is authored as a feature in the document, saved, and regenerated from its recorded features on reopen. The artefact carries its own history rather than a snapshot of its shape.",
    state: "exercised",
  },
];

const capabilities: {
  name: string;
  state: StageState;
  shown: string;
}[] = [
  {
    name: "Deterministic material removal",
    state: "exercised",
    shown:
      "A cut was executed as a boolean subtraction on an installed build. The expected volume was stated before the operation and the measured volume matched it.",
  },
  {
    name: "Document persistence and regeneration",
    state: "exercised",
    shown:
      "The operation was authored as a feature, saved, and the document reopened. The model regenerated from its recorded features rather than loading a stored shape.",
  },
  {
    name: "Undo and redo against a saved document",
    state: "exercised",
    shown:
      "A change was made, undone and redone, and the feature set and persisted state were confirmed at each step by reopening the document.",
  },
  {
    name: "Provenance recording",
    state: "exercised",
    shown:
      "Structured events were emitted at the boundaries of the operations above and flushed to a local log. A pass is not recorded for work that was skipped, mocked or simulated.",
  },
  {
    name: "2D sketch tool",
    state: "development",
    shown:
      "Constrained line geometry is implemented and exercised by automated tests. Confirmation on an installed build has not been completed, and canvas-level undo is not implemented.",
  },
  {
    name: "Sketch solver",
    state: "development",
    shown:
      "Lines, circles and the common constraint set resolve. Arcs and splines are a documented kernel gap, and kernel tangency is a simplified approximation rather than true line-to-circle tangency.",
  },
  {
    name: "Workplane architecture",
    state: "development",
    shown:
      "Base and offset planes with sketch attachment and deterministic regeneration are implemented and tested. Attachment to a planar face is not implemented, and installed-runtime confirmation did not complete.",
  },
  {
    name: "AI engineer",
    state: "development",
    shown:
      "Interpretation of an engineering intent into a proposed typed operation is implemented and provider-dependent. Multimodal understanding is not confirmed and is not advertised.",
  },
  {
    name: "Revolve, hole, shell, patterns, mirror, sweep, loft",
    state: "direction",
    shown:
      "Designed and intended. Not built to a standard that could be shown, and not available in any form.",
  },
  {
    name: "Expanded sketch solver",
    state: "direction",
    shown:
      "Arc and spline support in the kernel, true tangency, and constraint diagnostics. The interface reports constraint state; the kernel does not yet return the same analysis.",
  },
];

export function PlatformPipeline() {
  return (
    <section
      className="platform-pipeline"
      aria-labelledby="platform-chain-heading"
    >
      <p className="eyebrow">The chain</p>
      <h2 id="platform-chain-heading">
        Human intent to recorded artefact, in nine stages
      </h2>
      <p className="platform-pipeline-lead">
        Each stage constrains the one below it, and the states are not uniform.
        A stage marked as exercised has been carried out on an installed build
        and measured; a stage marked as in development is implemented and tested
        without that confirmation; a direction is designed and not built.
      </p>
      <ol className="platform-chain">
        {pipeline.map((stage, index) => (
          <li key={stage.name} data-state={stage.state}>
            <span className="platform-chain-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="platform-chain-body">
              <h3>{stage.name}</h3>
              <p>{stage.detail}</p>
            </div>
            <span className="platform-state" data-state={stage.state}>
              {STAGE_STATE_LABEL[stage.state]}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CapabilityMatrix() {
  return (
    <section
      className="capability-matrix"
      aria-labelledby="capability-matrix-heading"
    >
      <p className="eyebrow">Capability against state</p>
      <h2 id="capability-matrix-heading">
        What has been shown, and how it was shown
      </h2>
      <p className="platform-pipeline-lead">
        The states below are not a ranking and not a schedule. They answer one
        question: what has been demonstrated, and on what. No count of tests,
        operations or features appears, because a count tracks a working tree
        rather than a release.
      </p>
      <div className="capability-table-scroll">
        <table className="capability-table">
          <caption className="visually-hidden">
            ZylForge engineering capability, its current state, and what has
            been shown for each item.
          </caption>
          <thead>
            <tr>
              <th scope="col">Capability</th>
              <th scope="col">State</th>
              <th scope="col">What has been shown</th>
            </tr>
          </thead>
          <tbody>
            {capabilities.map((row) => (
              <tr key={row.name} data-state={row.state}>
                <th scope="row">{row.name}</th>
                <td>
                  <span className="platform-state" data-state={row.state}>
                    {STAGE_STATE_LABEL[row.state]}
                  </span>
                </td>
                <td>{row.shown}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
