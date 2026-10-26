// ProofPanel — Truth OS Wave T1 surface: Proof-of-Geometry on demand.
//
// "Prove this model" issues Ed25519-signed records for the kernel-measured
// volume and watertightness of the active body, bound to the session model
// fingerprint. Each record can then be re-verified in place — and the panel
// demonstrates the anti-fraud property live: editing the value in the box
// makes verification fail with the TAMPED verdict.
//
// Honesty: the panel never fabricates a measurement. The records come from
// the kernel; this surface only issues, displays and verifies them.

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./ProofPanel.css";

interface ProofClaim {
  kind: string;
  value: number;
  tolerance: number;
}

interface ProofRecord {
  pog_version: number;
  subject: { type: string; id?: string };
  claim: ProofClaim;
  model_fingerprint: string;
  evidence_chain: string[];
  recorded_at: string;
  signature: string;
}

function claimLabel(claim: ProofClaim): string {
  if (claim.kind === "volume_exact_mm3") return `Volume ${claim.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} mm³`;
  if (claim.kind === "watertight") return claim.value === 1 ? "Watertight (closed shell)" : "NOT watertight";
  if (claim.kind === "face_count") return `Faces ${claim.value}`;
  if (claim.kind === "edge_count") return `Edges ${claim.value}`;
  return `${claim.kind}: ${claim.value}`;
}

export default function ProofPanel() {
  const [busy, setBusy] = useState(false);
  const [records, setRecords] = useState<ProofRecord[] | null>(null);
  const [publicKey, setPublicKey] = useState<string>("");
  const [verdict, setVerdict] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function issue(): Promise<void> {
    setBusy(true);
    setError(null);
    setVerdict(null);
    try {
      const raw = await invoke<string>("proof_issue_for_session");
      const parsed = JSON.parse(raw) as ProofRecord[];
      setRecords(parsed);
      const key = await invoke<string>("proof_public_key");
      setPublicKey(key);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setRecords(null);
    } finally {
      setBusy(false);
    }
  }

  async function verifyEdited(edited: ProofRecord): Promise<void> {
    if (!publicKey) return;
    try {
      const raw = await invoke<string>("proof_verify", {
        record: edited,
        publicKeyHex: publicKey,
      });
      const parsed = JSON.parse(raw) as { verdict: string };
      setVerdict(parsed.verdict);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <section className="proof-panel" aria-label="Proof of Geometry">
      <div className="section-block-head">
        <h2 className="section-title">Proof of Geometry</h2>
        <p className="governance-note">
          The kernel's own measurements, Ed25519-signed and bound to the model fingerprint —
          verifiable offline by anyone holding this workstation's public key. Proves statements
          about the <strong>model</strong>; not a physical-part certificate.
        </p>
      </div>
      <button type="button" data-testid="proof-issue" onClick={() => void issue()} disabled={busy}>
        {busy ? "Measuring & signing…" : "Prove this model"}
      </button>
      {error && (
        <p className="proof-error" role="alert" data-testid="proof-error">{error}</p>
      )}
      {records && (
        <div className="proof-records" data-testid="proof-records">
          {records.map((record, index) => (
            <div className="proof-record" key={index}>
              <div className="proof-claim" data-testid={`proof-claim-${index}`}>
                {claimLabel(record.claim)}
              </div>
              <div className="proof-meta">
                subject: {record.subject.type === "feature" ? `feature ${record.subject.id}` : "model"} ·
                fingerprint {record.model_fingerprint.slice(0, 12)}… ·
                at {record.recorded_at}
              </div>
              <div className="proof-sig">sig {record.signature.slice(0, 24)}…</div>
            </div>
          ))}
          <div className="proof-actions">
            <button
              type="button"
              data-testid="proof-verify-tamper-demo"
              onClick={() => {
                // The live anti-fraud demonstration: inflate the measured
                // volume and verify — the signature must reject it.
                if (!records || records.length === 0) return;
                const tampered: ProofRecord = {
                  ...records[0],
                  claim: { ...records[0].claim, value: records[0].claim.value + 1_000_000 },
                };
                void verifyEdited(tampered);
              }}
            >
              Verify a tampered copy (must fail)
            </button>
            {verdict && (
              <span className={`proof-verdict ${verdict === "authentic" ? "ok" : "bad"}`} data-testid="proof-verdict">
                verdict: {verdict}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
