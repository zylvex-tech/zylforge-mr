import { describe, expect, it } from "vitest";
import {
  auditVerificationLabel,
  parseAuditVerification,
  type AuditVerification,
} from "./governance";

const signed = JSON.stringify({
  structural_integrity: true,
  key_available: true,
  total: 3,
  authenticated: 3,
  unauthenticated: 0,
  forged: 0,
  fully_authentic: true,
});

describe("parseAuditVerification", () => {
  it("reads the kernel's separated structural and cryptographic verdicts", () => {
    expect(parseAuditVerification(signed)).toEqual<AuditVerification>({
      structuralIntegrity: true,
      keyAvailable: true,
      total: 3,
      authenticated: 3,
      unauthenticated: 0,
      forged: 0,
      fullyAuthentic: true,
    });
  });

  it("treats an unparseable response as unverified rather than verified", () => {
    const v = parseAuditVerification("{ not json");
    expect(v.structuralIntegrity).toBe(false);
    expect(v.fullyAuthentic).toBeNull();
  });

  it("never infers a boolean from a missing field", () => {
    const v = parseAuditVerification(JSON.stringify({ total: 2 }));
    expect(v.structuralIntegrity).toBe(false);
    expect(v.keyAvailable).toBe(false);
    expect(v.fullyAuthentic).toBeNull();
    expect(v.total).toBe(2);
  });
});

describe("auditVerificationLabel", () => {
  const base: AuditVerification = {
    structuralIntegrity: true,
    keyAvailable: true,
    total: 4,
    authenticated: 4,
    unauthenticated: 0,
    forged: 0,
    fullyAuthentic: true,
  };

  it("reports a broken chain first, regardless of signature counts", () => {
    const label = auditVerificationLabel({ ...base, structuralIntegrity: false });
    expect(label).toContain("Chain broken");
  });

  it("says signatures FAILED when any record is forged", () => {
    const label = auditVerificationLabel({ ...base, forged: 1, authenticated: 3, fullyAuthentic: false });
    expect(label).toContain("FAILED signature verification");
  });

  it("does not claim full verification when records predate signing", () => {
    const label = auditVerificationLabel({
      ...base,
      authenticated: 2,
      unauthenticated: 2,
      fullyAuthentic: false,
    });
    expect(label).toContain("2 of 4 records cryptographically signed");
    expect(label).toContain("2 predate signing");
    expect(label).not.toMatch(/^Verified/);
  });

  it("states plainly when no signing key exists on the platform", () => {
    const label = auditVerificationLabel({ ...base, keyAvailable: false });
    expect(label).toContain("not cryptographically bound");
  });

  it("only says Verified when every record is signed", () => {
    expect(auditVerificationLabel(base)).toBe("Verified — all 4 records cryptographically signed.");
  });
});
