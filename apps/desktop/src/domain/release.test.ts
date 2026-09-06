import { describe, expect, it } from "vitest";
import {
  parseIssueResult,
  parsePublicKey,
  parseVerifyResult,
  qrSummary,
} from "./release";

const CERT = {
  version: 1,
  certificate_id: "cert-0001",
  project_id: "proj-bracket",
  model_fingerprint: "a".repeat(64),
  step_sha256: "b".repeat(64),
  step_bytes: 15374,
  approver: { user_id: "e.okafor", role: "engineer" },
  constraints: [
    { quantity: "volume", verdict: "satisfied", value: 60000, unit: "mm3" },
    { quantity: "wall_thickness", verdict: "unknown", value: null, unit: null },
  ],
  issued_at: 1_757_000_000,
  public_key: "c".repeat(64),
  signature: "d".repeat(128),
};

describe("parseIssueResult", () => {
  it("reads a full issuance result", () => {
    const result = parseIssueResult({ certificate: CERT, qr_payload: "ZFREL1\n…" });
    expect(result.certificate.certificate_id).toBe("cert-0001");
    expect(result.certificate.approver.user_id).toBe("e.okafor");
    expect(result.certificate.constraints).toHaveLength(2);
    expect(result.certificate.constraints[0].value).toBe(60000);
    expect(result.certificate.constraints[1].value).toBeNull();
    expect(result.qr_payload).toBe("ZFREL1\n…");
  });

  it("treats a missing or non-string qr_payload as unavailable, never as an empty code", () => {
    for (const qr of [null, undefined, 0, ""]) {
      const result = parseIssueResult({ certificate: CERT, qr_payload: qr });
      expect(result.qr_payload).toBeNull();
    }
  });

  it("refuses a result with no certificate rather than half-signing", () => {
    expect(() => parseIssueResult({ qr_payload: "x" })).toThrow("no certificate");
    expect(() => parseIssueResult(null)).toThrow();
  });
});

describe("parseVerifyResult", () => {
  it("reads a verdict with the kernel's operator message", () => {
    const result = parseVerifyResult({
      verdict: "step_file_mismatch",
      may_manufacture: false,
      operator_message: "DO NOT MACHINE — wrong file",
    });
    expect(result.verdict).toBe("step_file_mismatch");
    expect(result.may_manufacture).toBe(false);
    expect(result.operator_message).toBe("DO NOT MACHINE — wrong file");
  });

  it("falls back to a known label when the message is missing, and never infers authentic", () => {
    const result = parseVerifyResult({ verdict: "untrusted_signer" });
    expect(result.operator_message).toContain("unrecognised key");
    expect(result.may_manufacture).toBe(false);
  });

  it("treats an unreadable verdict as malformed, not authentic", () => {
    for (const raw of ["{ not json", { verdict: "probably_fine" }, null]) {
      expect(parseVerifyResult(raw).verdict).toBe("malformed");
      expect(parseVerifyResult(raw).may_manufacture).toBe(false);
    }
  });
});

describe("parsePublicKey", () => {
  it("accepts a 64-hex-character key", () => {
    const key = parsePublicKey({ public_key: "a".repeat(64), note: "distribute" });
    expect(key.public_key).toHaveLength(64);
  });

  it("refuses to distribute a key that is not 64 hex characters", () => {
    for (const key of ["", "zz", "a".repeat(63), "a".repeat(65), "A".repeat(64)]) {
      expect(() => parsePublicKey({ public_key: key, note: "" })).toThrow();
    }
  });
});

describe("qrSummary", () => {
  it("summarises the approver and digest a reviewer eyeballs before printing", () => {
    const qr = [
      "ZFREL1",
      "cert-0001",
      "proj-bracket",
      "a".repeat(64),
      "b".repeat(64),
      "15374",
      "e.okafor=engineer",
      "1",
      "volume=satisfied=…=mm3",
      "1757000000",
      "c".repeat(64),
      "d".repeat(128),
    ].join("\n");
    const summary = qrSummary(qr);
    expect(summary).toContain("e.okafor=engineer");
    expect(summary).toContain("bbbbbbbbbbbb");
  });

  it("returns null when there is no payload — the caller must show the notice", () => {
    expect(qrSummary(null)).toBeNull();
  });

  it("returns null for a payload too short to be the kernel's shape", () => {
    expect(qrSummary("ZFREL1")).toBeNull();
  });
});
