// Release certificates — the engineer's half of N1.
//
// Two operations, deliberately kept distinct in the UI because they answer different
// questions:
//
//   issue  — an engineer signs an exported STEP file, producing the certificate and
//            the QR payload an operator will scan at the machine.
//   verify — a dry run of what the operator's `zylforge-verify` binary will say,
//            using this machine's key. Before handing a part over, the engineer sees
//            the same verdict the shop floor will.
//
// One honest asymmetry from the backend shapes everything here: `qr_payload` can be
// null when a field cannot be encoded unambiguously. The JSON certificate remains
// fully valid in that case — only the scannable convenience form is unavailable. A
// blank QR code that scans as nothing is the same failure in a new costume, so the
// panel must SAY the QR form is unavailable rather than render an empty code.

export type Approver = { user_id: string; role: string };

export type ConstraintVerdict = {
  quantity: string;
  verdict: string;
  value?: number | null;
  unit?: string | null;
};

export type ReleaseCertificate = {
  version: number;
  certificate_id: string;
  project_id: string;
  model_fingerprint: string;
  step_sha256: string;
  step_bytes: number;
  approver: Approver;
  constraints: ConstraintVerdict[];
  issued_at: number;
  public_key: string;
  signature: string;
};

export type ReleaseIssueResult = {
  certificate: ReleaseCertificate;
  /** Null when a field cannot be encoded unambiguously — the JSON stays valid. */
  qr_payload: string | null;
};

export type ReleaseVerdict =
  | "authentic"
  | "untrusted_signer"
  | "signature_invalid"
  | "step_file_mismatch"
  | "unsupported_version"
  | "malformed";

export type ReleaseVerifyResult = {
  verdict: ReleaseVerdict;
  may_manufacture: boolean;
  operator_message: string;
};

/** The public half of this workstation's release key — safe to distribute. */
export type ReleasePublicKey = { public_key: string; note: string };

export const RELEASE_VERDICT_LABELS: Record<ReleaseVerdict, string> = {
  authentic: "Authentic — this file matches the signed release.",
  untrusted_signer: "Signed by an unrecognised key.",
  signature_invalid: "The certificate has been altered.",
  step_file_mismatch: "The certificate is genuine but this file is not the approved part.",
  unsupported_version: "This certificate needs a newer verifier.",
  malformed: "The certificate is unreadable.",
};

function asRecord(value: unknown, message: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(message);
  }
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : Number.NaN;
}

function maybeObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
    return {};
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

/** Defensive parse of `release_issue_certificate`. A malformed reply is never signed. */
export function parseIssueResult(raw: unknown): ReleaseIssueResult {
  // Tauri invoke delivers strings; the panel may also be handed a parsed object.
  const source = maybeObject(raw);
  if (Object.keys(source).length === 0) {
    throw new Error("the kernel returned no issuance result");
  }
  const certificate = asRecord(
    source.certificate,
    "the issuance result carries no certificate",
  );
  const constraints = Array.isArray(certificate.constraints)
    ? certificate.constraints.map((entry) => {
        const c = asRecord(entry, "a constraint verdict is malformed");
        return {
          quantity: asString(c.quantity),
          verdict: asString(c.verdict),
          value: typeof c.value === "number" ? c.value : null,
          unit: typeof c.unit === "string" ? c.unit : null,
        };
      })
    : [];

  return {
    certificate: {
      version: asNumber(certificate.version),
      certificate_id: asString(certificate.certificate_id),
      project_id: asString(certificate.project_id),
      model_fingerprint: asString(certificate.model_fingerprint),
      step_sha256: asString(certificate.step_sha256),
      step_bytes: asNumber(certificate.step_bytes),
      approver: {
        user_id: asString(asRecord(certificate.approver, "no approver").user_id),
        role: asString(asRecord(certificate.approver, "no approver").role),
      },
      constraints,
      issued_at: asNumber(certificate.issued_at),
      public_key: asString(certificate.public_key),
      signature: asString(certificate.signature),
    },
    // Anything other than a NON-EMPTY string is "no QR payload" — an empty string
    // would render as an empty code, which is exactly the lie this must not tell.
    qr_payload:
      typeof source.qr_payload === "string" && source.qr_payload.length > 0
        ? source.qr_payload
        : null,
  };
}

/** Defensive parse of `release_verify_certificate`. An unreadable verdict is not authentic. */
export function parseVerifyResult(raw: unknown): ReleaseVerifyResult {
  // Tauri invoke delivers strings; an unreadable reply is malformed, never authentic.
  const source = maybeObject(raw);
  const known: ReleaseVerdict[] = [
    "authentic",
    "untrusted_signer",
    "signature_invalid",
    "step_file_mismatch",
    "unsupported_version",
    "malformed",
  ];
  // An unreadable reply is `malformed`, never `authentic` — a parse failure can
  // never become a permission.
  const verdict = known.find((v) => v === source.verdict) ?? "malformed";
  return {
    verdict,
    may_manufacture: source.may_manufacture === true && verdict === "authentic",
    operator_message:
      typeof source.operator_message === "string" && source.operator_message.trim() !== ""
        ? source.operator_message
        : RELEASE_VERDICT_LABELS[verdict],
  };
}

/** Defensive parse of `release_public_key`. */
export function parsePublicKey(raw: unknown): ReleasePublicKey {
  const source = maybeObject(raw);
  if (Object.keys(source).length === 0) {
    throw new Error("the kernel returned no public key");
  }
  const key = asString(source.public_key);
  if (key.length !== 64 || !/^[0-9a-f]+$/.test(key)) {
    throw new Error("the release public key is not 64 hex characters; refusing to distribute it");
  }
  return {
    public_key: key,
    note: typeof source.note === "string" ? source.note : "",
  };
}

/**
 * A human-readable digest line for the QR payload, for display next to the code.
 * Returns null when there is no payload; callers must show the unavailability notice.
 */
export function qrSummary(qr: string | null): string | null {
  if (qr === null) return null;
  const lines = qr.split("\n").map((l) => l.trim()).filter(Boolean);
  // Payload shape is the kernel's contract: version, ids, digests, approver,
  // constraints, key, signature. Showing the approver and digest is what a reviewer
  // eyeballs before printing.
  if (lines.length < 11) return null;
  const approver = lines[6];
  const digest = lines[4];
  return `approver ${approver} · part digest ${digest.slice(0, 12)}…`;
}
