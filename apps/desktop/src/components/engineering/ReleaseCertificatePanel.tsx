import { useState, useEffect } from "react";
import {
  parseIssueResult,
  parsePublicKey,
  parseVerifyResult,
  qrSummary,
  RELEASE_VERDICT_LABELS,
  type ReleaseIssueResult,
  type ReleaseVerifyResult,
} from "../../domain/release";

// Release certificate panel — issue, dry-run verify, and hand the operator something
// scannable.
//
// Design rules, in priority order:
//   1. The verdict shown is the KERNEL's operator_message, never a label the panel
//      composed — the engineer must see what the shop floor will see.
//   2. When `qr_payload` is null the panel says the scannable form is unavailable and
//      that the JSON certificate remains valid. It never renders an empty code, which
//      would scan as nothing — the same failure the null exists to prevent.
//   3. The public key is shown as distributable. That is the ONE key material that
//      may leave this machine; the panel never displays or offers to export anything
//      else, because it is never given anything else.

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

type Phase =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "issued"; result: ReleaseIssueResult }
  | { kind: "verified"; result: ReleaseVerifyResult }
  | { kind: "failed"; message: string };

function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

export default function ReleaseCertificatePanel({ invoke }: { invoke: InvokeFn }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [certificateId, setCertificateId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [modelFingerprint, setModelFingerprint] = useState("");
  const [stepPath, setStepPath] = useState("");
  const [approverId, setApproverId] = useState("");
  const [approverRole, setApproverRole] = useState("engineer");
  const [verifyCertificate, setVerifyCertificate] = useState("");
  const [verifyStepPath, setVerifyStepPath] = useState("");
  const [publicKey, setPublicKey] = useState<string | null>(null);

  // Auto-populate model fingerprint from the current session model when the
  // panel mounts or the session changes. This is a convenience — the field
  // remains editable so an engineer can paste a fingerprint from a prior run.
  useEffect(() => {
    void invoke<string | null>("get_session_model_fingerprint")
      .then((fp) => {
        if (fp && typeof fp === "string" && fp.length > 0) {
          setModelFingerprint(fp);
        }
      })
      .catch(() => {
        // Silently leave the field empty — the user can type it manually.
      });
  }, [invoke]);

  async function issue(): Promise<void> {
    setPhase({ kind: "working" });
    try {
      const raw = await invoke<string>("release_issue_certificate", {
        request: {
          certificate_id: certificateId,
          project_id: projectId,
          model_fingerprint: modelFingerprint,
          step_path: stepPath,
          approver_user_id: approverId,
          approver_role: approverRole,
        },
      });
      setPhase({ kind: "issued", result: parseIssueResult(raw) });
    } catch (reason) {
      setPhase({ kind: "failed", message: errorText(reason) });
    }
  }

  async function verify(): Promise<void> {
    setPhase({ kind: "working" });
    try {
      const raw = await invoke<string>("release_verify_certificate", {
        certificate: verifyCertificate,
        stepPath: verifyStepPath,
      });
      setPhase({ kind: "verified", result: parseVerifyResult(raw) });
    } catch (reason) {
      setPhase({ kind: "failed", message: errorText(reason) });
    }
  }

  async function showPublicKey(): Promise<void> {
    setPhase({ kind: "working" });
    try {
      const raw = await invoke<string>("release_public_key");
      setPublicKey(parsePublicKey(raw).public_key);
      setPhase({ kind: "idle" });
    } catch (reason) {
      setPhase({ kind: "failed", message: errorText(reason) });
    }
  }

  const canIssue =
    certificateId.trim() !== "" &&
    projectId.trim() !== "" &&
    modelFingerprint.trim() !== "" &&
    stepPath.trim() !== "" &&
    approverId.trim() !== "";

  return (
    <section className="screen-section release-panel">
      <div className="section-block-head">
        <h2 className="section-title">Release certificate</h2>
        <button type="button" data-testid="show-public-key" onClick={() => void showPublicKey()}>
          Show distributable public key
        </button>
      </div>

      {publicKey && (
        <div className="governance-block" data-testid="public-key-block">
          <h3 className="governance-block-title">Public key for shop-floor verifiers</h3>
          <code data-testid="public-key">{publicKey}</code>
          <p className="governance-note">
            This key can verify a certificate but cannot produce one. It is safe to print, email,
            or install on every verifier. The private half never leaves this machine.
          </p>
        </div>
      )}

      <div className="governance-block">
        <h3 className="governance-block-title">Sign an exported part</h3>
        <label>
          Certificate id
          <input
            data-testid="cert-id"
            value={certificateId}
            onChange={(e) => setCertificateId(e.target.value)}
            placeholder="cert-0001"
          />
        </label>
        <label>
          Project id
          <input
            data-testid="project-id"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            placeholder="proj-bracket"
          />
        </label>
        <label>
          Model fingerprint
          <input
            data-testid="model-fingerprint"
            value={modelFingerprint}
            onChange={(e) => setModelFingerprint(e.target.value)}
            placeholder="the model definition fingerprint"
          />
        </label>
        <label>
          Exported STEP file
          <input
            data-testid="step-path"
            value={stepPath}
            onChange={(e) => setStepPath(e.target.value)}
            placeholder="C:/exports/bracket.step"
          />
        </label>
        <label>
          Approved by (user id)
          <input
            data-testid="approver-id"
            value={approverId}
            onChange={(e) => setApproverId(e.target.value)}
            placeholder="e.okafor"
          />
        </label>
        <label>
          Role
          <input
            data-testid="approver-role"
            value={approverRole}
            onChange={(e) => setApproverRole(e.target.value)}
          />
        </label>
        <button type="button" data-testid="issue" disabled={!canIssue || phase.kind === "working"} onClick={() => void issue()}>
          {phase.kind === "working" ? "Signing…" : "Sign release"}
        </button>
      </div>

      <div className="governance-block">
        <h3 className="governance-block-title">Dry-run the shop-floor check</h3>
        <label>
          Certificate (JSON or scanned QR text)
          <textarea
            data-testid="verify-cert"
            value={verifyCertificate}
            onChange={(e) => setVerifyCertificate(e.target.value)}
            placeholder="Paste the certificate"
          />
        </label>
        <label>
          STEP file
          <input
            data-testid="verify-step"
            value={verifyStepPath}
            onChange={(e) => setVerifyStepPath(e.target.value)}
            placeholder="C:/exports/bracket.step"
          />
        </label>
        <button
          type="button"
          data-testid="verify"
          disabled={verifyCertificate.trim() === "" || verifyStepPath.trim() === "" || phase.kind === "working"}
          onClick={() => void verify()}
        >
          {phase.kind === "working" ? "Verifying…" : "Verify as the operator would"}
        </button>
      </div>

      {phase.kind === "failed" && (
        <p className="verification-result wrong" role="alert" data-testid="failure">
          {phase.message}
        </p>
      )}

      {phase.kind === "verified" && (
        <div className="governance-block" data-testid="verdict-block">
          <h3 className="governance-block-title">What the shop floor will see</h3>
          <p
            className={phase.result.may_manufacture ? "verification-result right" : "verification-result wrong"}
            data-testid="verdict"
          >
            {phase.result.operator_message}
          </p>
          <p className="governance-note" data-testid="verdict-kind">
            {RELEASE_VERDICT_LABELS[phase.result.verdict]}
          </p>
        </div>
      )}

      {phase.kind === "issued" && (
        <div className="governance-block" data-testid="issued-block">
          <h3 className="governance-block-title">Certificate issued</h3>
          <p data-testid="issued-summary">
            {phase.result.certificate.certificate_id} · project {phase.result.certificate.project_id}{" "}
            · approved by {phase.result.certificate.approver.user_id} (
            {phase.result.certificate.approver.role})
          </p>
          <p className="governance-note" data-testid="qr-summary">
            {phase.result.qr_payload === null
              ? "The QR payload is unavailable — a certificate field could not be encoded unambiguously. The JSON certificate below is fully valid; hand the file over instead of a code."
              : `Ready to print. ${qrSummary(phase.result.qr_payload) ?? ""}`}
          </p>
          {phase.result.qr_payload !== null && (
            <pre className="governance-note" data-testid="qr-payload">
              {phase.result.qr_payload}
            </pre>
          )}
          <details>
            <summary>Certificate JSON (always valid)</summary>
            <pre data-testid="certificate-json">
              {JSON.stringify(phase.result.certificate, null, 2)}
            </pre>
          </details>
        </div>
      )}
    </section>
  );
}
