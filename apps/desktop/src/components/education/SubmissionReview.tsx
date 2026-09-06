import { useState } from "react";
import {
  aiShareLabel,
  ASSIST_TIERS,
  attributionConfidence,
  originLabel,
  parseEvaluation,
  parseVerdict,
  tierLabel,
  verdictLabel,
  type AssistTier,
  type AttestationVerdict,
  type SubmissionEvaluation,
} from "../../domain/education/provenance";

// Submission review — the lecturer's surface for academic integrity.
//
// The design rule here is that an UNVERIFIED ratio must never look like a verified
// one. The evaluation reads the authorship record in the document, and a student can
// edit that document; only an attestation that verifies against the institution key
// makes the record trustworthy. So the confidence band is rendered first and the
// numbers are labelled by it, rather than the numbers leading and the caveat
// trailing in small print.

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

type Phase =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "reviewed"; evaluation: SubmissionEvaluation; verdict: AttestationVerdict | null }
  | { kind: "failed"; message: string };

function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

export default function SubmissionReview({ invoke }: { invoke: InvokeFn }) {
  const [documentJson, setDocumentJson] = useState("");
  const [attestationJson, setAttestationJson] = useState("");
  const [tier, setTier] = useState<AssistTier>("guided");
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });

  async function review(): Promise<void> {
    setPhase({ kind: "working" });
    try {
      const evaluationRaw = await invoke<string>("submission_evaluate", {
        model: documentJson,
        tier,
      });
      const evaluation = parseEvaluation(evaluationRaw);

      // An attestation is optional input; without one the review is explicitly
      // unverified rather than quietly treated as trustworthy.
      let verdict: AttestationVerdict | null = null;
      if (attestationJson.trim() !== "") {
        const verdictRaw = await invoke<string>("submission_verify", {
          model: documentJson,
          attestation: attestationJson,
        });
        verdict = parseVerdict(verdictRaw);
      }
      setPhase({ kind: "reviewed", evaluation, verdict });
    } catch (reason) {
      setPhase({ kind: "failed", message: errorText(reason) });
    }
  }

  const confidence =
    phase.kind === "reviewed" ? attributionConfidence(phase.verdict) : null;

  return (
    <section className="screen-section submission-review">
      <div className="section-block-head">
        <h2 className="section-title">Review a submission</h2>
      </div>

      <div className="governance-block">
        <label>
          Assignment assist tier
          <select
            data-testid="tier"
            value={tier}
            onChange={(e) => {
              setTier(e.target.value as AssistTier);
              setPhase({ kind: "idle" });
            }}
          >
            {ASSIST_TIERS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <p className="governance-note" data-testid="tier-describes">
          {ASSIST_TIERS.find((t) => t.id === tier)?.describes}
        </p>
      </div>

      <div className="governance-block">
        <label>
          Submitted model document
          <textarea
            data-testid="document"
            value={documentJson}
            onChange={(e) => setDocumentJson(e.target.value)}
            placeholder="Paste the .zylforge.json model document"
          />
        </label>
        <label>
          Attestation (optional — without it the review is unverified)
          <textarea
            data-testid="attestation"
            value={attestationJson}
            onChange={(e) => setAttestationJson(e.target.value)}
            placeholder="Paste the signed attestation issued with the submission"
          />
        </label>
        <button
          type="button"
          data-testid="review"
          disabled={documentJson.trim() === "" || phase.kind === "working"}
          onClick={() => void review()}
        >
          {phase.kind === "working" ? "Reviewing…" : "Review"}
        </button>
      </div>

      {phase.kind === "failed" && (
        <p className="verification-result wrong" role="alert" data-testid="failure">
          {phase.message}
        </p>
      )}

      {phase.kind === "reviewed" && (
        <>
          {/* Confidence leads, because it governs how much the numbers below mean. */}
          <div className="governance-block" data-testid="confidence-block">
            <h3 className="governance-block-title">Can these numbers be trusted?</h3>
            <p
              className={
                confidence === "verified"
                  ? "verification-result right"
                  : "verification-result wrong"
              }
              data-testid="confidence"
            >
              {confidence === "verified" && verdictLabel("valid")}
              {confidence === "unverified" &&
                "UNVERIFIED — no attestation was supplied. These figures describe the document, and the student can edit the document."}
              {confidence === "contradicted" &&
                phase.verdict !== null &&
                verdictLabel(phase.verdict)}
            </p>
          </div>

          <div className="governance-block">
            <h3 className="governance-block-title">
              Assistance under the {tierLabel(phase.evaluation.tier)} tier
            </h3>
            <p data-testid="ai-share">{aiShareLabel(phase.evaluation)}</p>
            <ul data-testid="breakdown">
              <li>{originLabel("human_authored")}: {phase.evaluation.summary.human_authored}</li>
              <li>{originLabel("ai_proposed_edited")}: {phase.evaluation.summary.ai_edited}</li>
              <li>{originLabel("ai_proposed_accepted")}: {phase.evaluation.summary.ai_accepted}</li>
              <li>{originLabel("imported")}: {phase.evaluation.summary.imported}</li>
              <li>{originLabel("unrecorded")}: {phase.evaluation.summary.unrecorded}</li>
            </ul>
          </div>

          <div className="governance-block">
            <h3 className="governance-block-title">Policy</h3>
            {phase.evaluation.breaches.length === 0 ? (
              <p data-testid="breaches-none">
                No feature breaches the {tierLabel(phase.evaluation.tier)} tier.
              </p>
            ) : (
              <ul data-testid="breaches">
                {phase.evaluation.breaches.map((b) => (
                  <li key={b.feature}>
                    <strong>{b.feature}</strong> — {originLabel(b.origin)}. {b.reason}
                  </li>
                ))}
              </ul>
            )}
            <p
              className={
                phase.evaluation.compliant
                  ? "verification-result right"
                  : "verification-result wrong"
              }
              data-testid="compliance"
            >
              {phase.evaluation.compliant
                ? "Compliant: every feature is attributed and none breaches the tier."
                : "Not compliant — see the breaches and unattributed features above."}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
