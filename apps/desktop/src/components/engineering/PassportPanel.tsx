// PassportPanel — Truth OS T3 surface: Fabrication Passports for the loaded
// model. Issue binds the kernel-measured geometry claims + the provenance
// chain under one Ed25519 signature into a portable JSON file; Verify checks
// any passport JSON offline (embedded-key or pinned-key mode).
//
// Honesty: a passport proves GEOMETRY and PROVENANCE. It says nothing about
// material, process, or inspection — the panel states that rather than
// implying a full compliance certificate.

import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import "./PassportPanel.css";

interface PassportRecord {
  passport_id: string;
  passport_version: number;
  issued_at: string;
  model_fingerprint: string;
  issuer_public_key_hex: string;
  signature: string;
  geometry_claims: { kind: string; value: number; tolerance: number }[];
  provenance: string[];
  gs1_digital_link?: string;
}

interface VerifyReport {
  verdict: string;
  passport_id: string;
  model_fingerprint: string;
  issuer_public_key_hex: string;
  provenance_count: number;
}

function claimLabel(claim: { kind: string; value: number }): string {
  switch (claim.kind) {
    case "volume_exact_mm3":
      return `Volume ${claim.value.toLocaleString(undefined, { maximumFractionDigits: 3 })} mm³`;
    case "area_mm2":
      return `Area ${claim.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} mm²`;
    case "watertight":
      return claim.value === 1 ? "Watertight (closed shell)" : "NOT watertight";
    case "face_count":
      return `Faces ${claim.value}`;
    case "edge_count":
      return `Edges ${claim.value}`;
    default:
      return `${claim.kind}: ${claim.value}`;
  }
}

export default function PassportPanel() {
  const [busy, setBusy] = useState(false);
  const [passport, setPassport] = useState<PassportRecord | null>(null);
  const [issueStatus, setIssueStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifyRaw, setVerifyRaw] = useState("");
  const [pinnedKey, setPinnedKey] = useState("");
  const [verdict, setVerdict] = useState<string | null>(null);
  const [artifactPath, setArtifactPath] = useState("");
  const [gs1, setGs1] = useState("");
  const [stampStatus, setStampStatus] = useState<string | null>(null);

  async function stampArtifact(): Promise<void> {
    setBusy(true);
    setError(null);
    setStampStatus(null);
    try {
      const status = await invoke<string>("passport_stamp_artifact", {
        artifactPath: artifactPath.trim(),
        gs1: gs1.trim() || null,
      });
      setStampStatus(status);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function issue(): Promise<void> {
    setBusy(true);
    setError(null);
    setVerdict(null);
    try {
      const raw = await invoke<string>("passport_issue_for_session");
      const parsed = JSON.parse(raw) as PassportRecord;
      setPassport(parsed);
      setIssueStatus(`Issued ${parsed.passport_id.slice(0, 8)}… — verify offline below or save it with Save to file.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setPassport(null);
    } finally {
      setBusy(false);
    }
  }

  async function saveToFile(): Promise<void> {
    if (!passport) return;
    setBusy(true);
    setError(null);
    try {
      const status = await invoke<string>("passport_issue_to_file", {
        path: `C:/exports/${passport.passport_id.slice(0, 8)}.passport.json`,
      });
      setIssueStatus(status);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  async function verify(): Promise<void> {
    setBusy(true);
    setError(null);
    setVerdict(null);
    try {
      const parsed = JSON.parse(verifyRaw) as unknown;
      const raw = await invoke<string>("passport_verify_json", {
        passport: parsed,
        pinnedKey: pinnedKey.trim() || null,
      });
      const report = JSON.parse(raw) as VerifyReport;
      setVerdict(
        `${report.verdict.toUpperCase()} — passport ${report.passport_id.slice(0, 8)}… · ${report.provenance_count} provenance entries`,
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="passport-panel">
      <section className="passport-section">
        <h4>Fabrication Passport (Truth OS T3)</h4>
        <p className="passport-note">
          One Ed25519 signature over the kernel-measured geometry claims, the
          provenance chain, and the model fingerprint. The issuer key is embedded,
          so ANYONE can verify the file offline. A passport proves geometry and
          provenance — not material, process, or inspection.
        </p>
        <button onClick={issue} disabled={busy} data-testid="passport-issue">
          {busy ? "Signing…" : "Issue passport for this model"}
        </button>
        {passport && (
          <div className="passport-issued" data-testid="passport-issued">
            <ul className="passport-claims">
              {passport.geometry_claims.map((c, i) => (
                <li key={i}>{claimLabel(c)}</li>
              ))}
            </ul>
            <p className="passport-meta">
              {passport.provenance.length} provenance entries · issuer key{" "}
              <code>{passport.issuer_public_key_hex.slice(0, 16)}…</code> · sig{" "}
              <code>{passport.signature.slice(0, 16)}…</code> · {passport.issued_at}
            </p>
            <button onClick={saveToFile} disabled={busy}>
              Save to file (.passport.json)
            </button>
          </div>
        )}
        {issueStatus && (
          <p className="passport-status ok" role="status">
            {issueStatus}
          </p>
        )}
        {error && (
          <p className="passport-status bad" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="passport-section">
        <h4>Attach a passport to an exported file (Fabrication Contract)</h4>
        <p className="passport-note">
          Point this at an exported STEP, DXF, STL, OBJ, glTF, SVG or 3MF file:
          the passport signs that file&apos;s exact sha256, and a sidecar
          .passport.json is written beside it. DXF files additionally carry
          999-comment provenance inside the drawing. Optionally add a GS1
          Digital Link (signed with everything else).
        </p>
        <input
          type="text"
          spellCheck={false}
          placeholder="C:/exports/bracket.step"
          value={artifactPath}
          aria-label="Exported artifact path"
          onChange={(e) => setArtifactPath(e.target.value)}
        />
        <input
          type="text"
          spellCheck={false}
          placeholder="GS1 Digital Link (optional)"
          value={gs1}
          aria-label="GS1 Digital Link"
          onChange={(e) => setGs1(e.target.value)}
        />
        <button onClick={stampArtifact} disabled={busy || !artifactPath.trim()}>
          Stamp artifact with passport
        </button>
        {stampStatus && (
          <p className="passport-status ok" role="status">
            {stampStatus}
          </p>
        )}
      </section>

      <section className="passport-section">
        <h4>Verify a passport file</h4>
        <p className="passport-note">
          Paste a .passport.json — verification is offline against the embedded
          issuer key. Optionally pin an expected key to also prove WHO issued it
          (a foreign but self-consistent passport is then rejected).
        </p>
        <textarea
          className="passport-verify-input"
          spellCheck={false}
          placeholder='{ "passport_version": 1, … }'
          value={verifyRaw}
          aria-label="Passport JSON"
          onChange={(e) => setVerifyRaw(e.target.value)}
        />
        <input
          type="text"
          spellCheck={false}
          placeholder="Pinned issuer key (optional, hex)"
          value={pinnedKey}
          aria-label="Pinned issuer key"
          onChange={(e) => setPinnedKey(e.target.value)}
        />
        <button onClick={verify} disabled={busy || !verifyRaw.trim()} data-testid="passport-verify">
          Verify offline
        </button>
        {verdict && (
          <p
            className={`passport-status ${verdict.startsWith("AUTHENTIC") ? "ok" : "bad"}`}
            role="status"
            data-testid="passport-verdict"
          >
            Verdict: {verdict}
          </p>
        )}
      </section>
    </div>
  );
}
