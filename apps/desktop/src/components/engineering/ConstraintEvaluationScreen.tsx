import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  MATERIAL_OPTIONS,
  OPERATOR_OPTIONS,
  QUANTITY_OPTIONS,
  buildTypedConstraint,
  quantityOption,
  toKernelConstraint,
  type AuthorableConstraint,
  type ConstraintDraft,
} from "../../domain/constraintAuthoring";
import {
  measureConstraints,
  parseEvaluationSet,
  type ConstraintEvaluation,
  type ConstraintStatus,
  type EvaluationSet,
  type TypedConstraint,
} from "../../domain/constraintService";
import {
  formatMeasurementValue,
  measurementKindLabel,
  parseMeasurementResults,
  type MeasurementResult,
} from "../../domain/measurementResults";
import { recordDecision, type EngineeringDecision } from "../../domain/decisionService";
import { errorMessage, isTauriRuntime, invokeCommand } from "../../domain/ai/runtime";

// Constraint Evaluation — the Phase 4 engineer-facing evaluation workflow.
//
// Real capability only. Typed constraints authored here are sent to the kernel
// `measure_constraints` command, which derives facts from the loaded OCCT shape
// and the embedded material catalog, then evaluates them deterministically.
// The renderer never computes a verdict and never fabricates a fact:
//   - Browser preview → honest "kernel not available" state.
//   - No shape loaded → honest guidance (load a STEP in the workbench first).
//   - UNKNOWN is rendered as UNKNOWN — never as a pass.
// The loaded-solid measurements shown here come from `measure_loaded_solid`
// (the formal provenance-bound `MeasurementResult` contract), not a renderer
// approximation.

const STATUS_META: Record<ConstraintStatus, { label: string; cls: string; meaning: string }> = {
  SATISFIED: {
    label: "SATISFIED",
    cls: "status-satisfied",
    meaning: "The requirement is supported by the available evidence.",
  },
  VIOLATED: {
    label: "VIOLATED",
    cls: "status-violated",
    meaning: "The requirement is contradicted by the available evidence.",
  },
  UNKNOWN: {
    label: "UNKNOWN",
    cls: "status-unknown",
    meaning: "There is insufficient evidence for a deterministic conclusion. This is not a pass.",
  },
};

function emptyDraft(): ConstraintDraft {
  return { quantity: "mass", operator: "<", value: "500" };
}

function ConstraintEvaluationScreen() {
  const [constraints, setConstraints] = useState<AuthorableConstraint[]>([]);
  const [material, setMaterial] = useState<string>("");
  const [result, setResult] = useState<EvaluationSet | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(!isTauriRuntime());
  const [draft, setDraft] = useState<ConstraintDraft>(emptyDraft());
  const [measurements, setMeasurements] = useState<MeasurementResult[] | null>(null);
  const [measurementsError, setMeasurementsError] = useState<string | null>(null);
  const [measurementsBusy, setMeasurementsBusy] = useState(false);
  const [decisionSubject, setDecisionSubject] = useState<string>("");
  const [recorded, setRecorded] = useState<EngineeringDecision | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordBusy, setRecordBusy] = useState(false);

  useEffect(() => {
    setPreview(!isTauriRuntime());
  }, []);

  const loadMeasurements = async () => {
    setMeasurementsError(null);
    setMeasurementsBusy(true);
    try {
      const raw = await invokeCommand<string>("measure_loaded_solid");
      setMeasurements(parseMeasurementResults(raw));
    } catch (e) {
      setMeasurementsError(errorMessage(e));
      setMeasurements(null);
    } finally {
      setMeasurementsBusy(false);
    }
  };

  const addConstraint = () => {
    const typed = buildTypedConstraint(draft);
    if (typed === null) {
      setError("Enter a valid numeric bound before adding the constraint.");
      return;
    }
    setConstraints((prev) => [...prev, typed]);
    setError(null);
    setResult(null);
    setDraft(emptyDraft());
  };

  const removeConstraint = (id: string) => {
    setConstraints((prev) => prev.filter((c) => c.id !== id));
    setResult(null);
    setError(null);
  };

  const runEvaluation = async () => {
    setError(null);
    setResult(null);
    if (constraints.length === 0) {
      setError("Add at least one typed constraint before evaluating.");
      return;
    }
    const kernelConstraints: TypedConstraint[] = constraints.map(toKernelConstraint);
    setBusy(true);
    try {
      // measure_constraints derives facts from the loaded OCCT shape + the
      // embedded material catalog; it errors honestly when no shape is loaded.
      const raw = await measureConstraints(
        kernelConstraints,
        material === "" ? null : material,
      );
      setResult(parseEvaluationSet(raw));
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      // A missing loaded shape is the common, honest case — make the remedy visible.
      if (/no STEP shape is loaded/i.test(message)) {
        setError(
          "No STEP shape is loaded, so there are no real geometry facts to evaluate. " +
            "Open the Engineering Workbench and load a model (or the bundled sample), then return here.",
        );
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const overall = result ? STATUS_META[result.overall] : null;
  const geometryOnly = material === "";

  const recordAsDecision = async () => {
    setRecordError(null);
    setRecorded(null);
    if (!result) {
      setRecordError("Run an evaluation before recording it as a decision.");
      return;
    }
    if (decisionSubject.trim() === "") {
      setRecordError("Give the decision a subject (the goal/proposal it records).");
      return;
    }
    setRecordBusy(true);
    try {
      const decision = await recordDecision(
        decisionSubject.trim(),
        constraints.map((c) => c.expression),
        result,
        false,
      );
      setRecorded(decision);
    } catch (e) {
      setRecordError(errorMessage(e));
    } finally {
      setRecordBusy(false);
    }
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <div className="screen-head-title">
          <span className="screen-icon" aria-hidden="true">⚖️</span>
          <div>
            <h1 className="screen-title">Constraint Evaluation</h1>
            <p className="screen-domain">Deterministic typed evaluation · kernel authority</p>
          </div>
        </div>
        <span className={`connection-badge ${preview ? "warn" : "connected"}`}>
          <span className="dot" />
          {preview ? "browser preview — kernel unavailable" : "kernel connected"}
        </span>
      </header>

      {preview && (
        <section className="section-block section-block-warn">
          <div className="section-block-head">
            <h2 className="section-block-title">Kernel not available in this preview</h2>
          </div>
          <div className="section-block-body">
            <p>
              Constraint evaluation runs in the ZylForge desktop kernel. In this browser preview the
              kernel is not connected, so no evaluation is performed — nothing is simulated.
            </p>
          </div>
        </section>
      )}

      <div className="eval-layout">
        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Typed constraints</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              Author each constraint as a typed quantity + operator + bound in canonical units. The
              kernel parses the composed expression — the renderer never evaluates.
            </p>

            <div className="eval-author-row" role="group" aria-label="Author a typed constraint">
              <label>
                <span className="eval-label">Quantity</span>
                <select
                  value={draft.quantity}
                  onChange={(e) => setDraft({ ...draft, quantity: e.target.value as ConstraintDraft["quantity"] })}
                  aria-label="Constraint quantity"
                >
                  {QUANTITY_OPTIONS.map((q) => (
                    <option key={q.keyword} value={q.keyword}>
                      {q.label} ({q.canonicalUnit})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="eval-label">Operator</span>
                <select
                  value={draft.operator}
                  onChange={(e) => setDraft({ ...draft, operator: e.target.value as ConstraintDraft["operator"] })}
                  aria-label="Comparison operator"
                >
                  {OPERATOR_OPTIONS.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="eval-label">
                  Bound ({quantityOption(draft.quantity).canonicalUnit})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={draft.value}
                  onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                  aria-label="Bound value"
                  placeholder="e.g. 500"
                />
              </label>
              <button type="button" className="eval-add-btn" onClick={addConstraint}>
                Add constraint
              </button>
            </div>

            {constraints.length === 0 ? (
              <p className="eval-empty">
                No constraints yet. Example: choose Mass, &lt;, <code>500</code> →{" "}
                <code>mass &lt; 500 g</code>.
              </p>
            ) : (
              <ul className="eval-constraint-list">
                {constraints.map((c) => (
                  <li key={c.id} className="eval-constraint-item">
                    <code>{c.expression}</code>
                    <span className="eval-kind">{c.constraint_type}</span>
                    <button
                      type="button"
                      className="eval-remove-btn"
                      aria-label={`Remove ${c.expression}`}
                      onClick={() => removeConstraint(c.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Evaluation source</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              Facts are derived by the kernel from the loaded OCCT shape and the embedded material
              catalog via <code>measure_constraints</code>. Nothing is invented.
            </p>
            <label>
              <span className="eval-label">Material (kernel catalog)</span>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                aria-label="Material"
              >
                <option value="">No material (geometry facts only)</option>
                {MATERIAL_OPTIONS.map((m) => (
                  <option key={m.alias} value={m.alias}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="eval-run-line">
              <button
                type="button"
                className="eval-run-btn"
                disabled={busy || preview || constraints.length === 0}
                onClick={runEvaluation}
              >
                {busy ? "Evaluating…" : "Run evaluation"}
              </button>
              <Link to="/app/engineering/workbench" className="eval-workbench-link">
                Open Engineering Workbench (load a STEP)
              </Link>
            </div>

            {geometryOnly && (
              <p className="eval-note">
                No material selected: density, yield-strength, and derived-mass constraints will
                evaluate to UNKNOWN (no fact source).
              </p>
            )}

            {error && <p className="eval-error" role="alert">{error}</p>}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Result</h2>
          </div>
          <div className="section-block-body">
            {!result && !busy && (
              <p className="eval-empty">Run an evaluation to see the deterministic verdict.</p>
            )}
            {busy && <p className="eval-empty">Evaluating against the kernel…</p>}
            {overall && (
              <div className={`eval-overall ${overall.cls}`}>
                <span className="eval-status-label">Overall</span> {overall.label}
                <p className="eval-meaning">{overall.meaning}</p>
              </div>
            )}
            {result && result.evaluations.length > 0 && (
              <ul className="eval-results">
                {result.evaluations.map((c: ConstraintEvaluation) => {
                  const meta = STATUS_META[c.status];
                  return (
                    <li key={c.constraint_id} className="eval-row">
                      <div className="eval-row-head">
                        <span className={`eval-status ${meta.cls}`}>{meta.label}</span>
                        <code className="eval-expression">{c.constraint_id}</code>
                      </div>
                      <p className="eval-meaning">{meta.meaning}</p>
                      {c.reason && <p className="eval-reason">Reason: {c.reason}</p>}
                      {c.evidence.length > 0 && (
                        <ul className="eval-evidence">
                          {c.evidence.map((line, i) => (
                            <li key={i}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="decision-record-box">
              <h3 className="cc-region-title">Record this evaluation as a decision</h3>
              <p className="eval-note">
                Recording freezes this evaluation as a DRAFT engineering decision (kernel
                hash-bound). Approve and release it from the Decision workspace.
              </p>
              <input
                type="text"
                className="decision-subject-input"
                value={decisionSubject}
                onChange={(e) => setDecisionSubject(e.target.value)}
                placeholder="Decision subject (e.g. box-100x50x20 mass limit)"
                aria-label="Decision subject"
                disabled={preview}
              />
              <button
                type="button"
                className="eval-add-btn"
                disabled={preview || recordBusy || !result}
                onClick={recordAsDecision}
              >
                {recordBusy ? "Recording…" : "Record decision (DRAFT)"}
              </button>
              {recorded && (
                <p className="decision-recorded">
                  Recorded decision <code>{recorded.id.slice(0, 8)}…</code> as{" "}
                  <strong>{recorded.state}</strong>.
                </p>
              )}
              {recordError && <p className="eval-error" role="alert">{recordError}</p>}
            </div>
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">Measured geometry (evidence source)</h2>
          </div>
          <div className="section-block-body">
            <p className="screen-intro">
              The kernel measures the loaded solid through the provenance-bound{" "}
              <code>MeasurementResult</code> contract. These are the real source values behind the
              facts — not renderer approximations.
            </p>
            <button
              type="button"
              className="eval-add-btn"
              disabled={preview || measurementsBusy}
              onClick={loadMeasurements}
            >
              {measurementsBusy ? "Measuring…" : "Measure loaded solid"}
            </button>
            {measurementsError && <p className="eval-error" role="alert">{measurementsError}</p>}
            {measurements && measurements.length > 0 && (
              <ul className="measurement-list">
                {measurements.map((m, i) => (
                  <li key={i} className="measurement-item">
                    <div className="measurement-head">
                      <span className="measurement-kind">{measurementKindLabel(m.kind)}</span>
                      <span className={`eval-status ${m.validated ? "status-satisfied" : "status-unknown"}`}>
                        {m.validated ? "VALIDATED" : "INVALID"}
                      </span>
                    </div>
                    <div className="measurement-value">
                      {formatMeasurementValue(m.value)}{" "}
                      <span className="measurement-unit">{m.unit}</span>
                    </div>
                    <div className="measurement-meta">
                      {m.method} · {m.kernel}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="section-block">
          <div className="section-block-head">
            <h2 className="section-block-title">How to read a verdict</h2>
          </div>
          <div className="section-block-body">
            <ul className="eval-legend">
              <li><span className="eval-status status-satisfied">SATISFIED</span> — the requirement is
                supported by the available evidence.</li>
              <li><span className="eval-status status-violated">VIOLATED</span> — the requirement is
                contradicted by the available evidence.</li>
              <li><span className="eval-status status-unknown">UNKNOWN</span> — insufficient evidence
                for a deterministic conclusion. <strong>UNKNOWN is not a pass.</strong></li>
            </ul>
            <p className="screen-intro">
              This workspace performs <em>constraint evaluation</em>. A gate decision is a separate
              deterministic step: this page never claims a gate passed — it reports the evidence a
              gate would consume.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ConstraintEvaluationScreen;
