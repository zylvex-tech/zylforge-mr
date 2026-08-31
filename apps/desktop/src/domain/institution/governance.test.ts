import { describe, expect, it } from "vitest";
import {
  actionLabel,
  CLEARANCE_MATRIX,
  DEFAULT_SAFETY_POLICY,
  parseGovernanceDoc,
  roleLabel,
  serializeGovernanceDoc,
  SYSTEM_ROLES,
  type AuditRecord,
} from "./governance";

describe("institution governance — types + defensive (de)serialization", () => {
  it("mirrors the kernel default safety policy", () => {
    expect(DEFAULT_SAFETY_POLICY.max_spindle_rpm).toBe(12000);
    expect(DEFAULT_SAFETY_POLICY.max_feed_rate_mm_min).toBe(5000);
    expect(DEFAULT_SAFETY_POLICY.restricted_materials).toContain("Inconel-718");
    expect(DEFAULT_SAFETY_POLICY.require_socratic_approval_for_exports).toBe(true);
  });

  it("labels the three workshop roles and every action type", () => {
    expect(SYSTEM_ROLES).toHaveLength(3);
    expect(roleLabel("administrator")).toBe("Administrator");
    expect(actionLabel("g_code_generation")).toBe("G-code generation");
    // The clearance matrix explains every action for every role.
    expect(CLEARANCE_MATRIX.map((r) => r.action)).toEqual([
      "cad_operation",
      "step_export",
      "g_code_generation",
      "material_override",
      "policy_edit",
    ]);
    for (const row of CLEARANCE_MATRIX) {
      expect(row.operator).toBeTruthy();
      expect(row.engineer).toBeTruthy();
      expect(row.administrator).toBeTruthy();
    }
  });

  it("parses a native governance document with a policy and audit records", () => {
    const record: AuditRecord = {
      id: 1,
      timestamp: 1000,
      user_id: "u1",
      role: "engineer",
      action: "step_export",
      payload_hash: "a".repeat(64),
      parent_hash: "0".repeat(64),
      entry_hash: "b".repeat(64),
    };
    const json = JSON.stringify({
      schema_version: 1,
      policy: { ...DEFAULT_SAFETY_POLICY, max_spindle_rpm: 9000 },
      audit: { records: [record] },
    });
    const doc = parseGovernanceDoc(json);
    expect(doc.policy.max_spindle_rpm).toBe(9000);
    expect(doc.records).toHaveLength(1);
    expect(doc.records[0].entry_hash).toBe("b".repeat(64));
  });

  it("falls back to defaults on corrupt input and filters invalid records", () => {
    expect(parseGovernanceDoc("not json").policy).toEqual(DEFAULT_SAFETY_POLICY);
    expect(parseGovernanceDoc("not json").records).toEqual([]);

    // Missing policy fields fall back to the stricter defaults; malformed
    // records are dropped rather than surfaced.
    const partial = JSON.stringify({
      schema_version: 1,
      policy: { max_spindle_rpm: 8000 },
      audit: { records: [{ id: 1 }, null, "nope"] },
    });
    const doc = parseGovernanceDoc(partial);
    expect(doc.policy.max_spindle_rpm).toBe(8000);
    expect(doc.policy.require_socratic_approval_for_exports).toBe(true); // default
    expect(doc.records).toEqual([]);
  });

  it("round-trips policy + records through the native store shape", () => {
    const record: AuditRecord = {
      id: 1,
      timestamp: 5,
      user_id: "u",
      role: "administrator",
      action: "policy_edit",
      payload_hash: "c".repeat(64),
      parent_hash: "0".repeat(64),
      entry_hash: "d".repeat(64),
    };
    const json = serializeGovernanceDoc({ ...DEFAULT_SAFETY_POLICY }, [record]);
    const parsedShape = JSON.parse(json);
    expect(parsedShape.schema_version).toBe(1);
    expect(parsedShape.audit.records).toHaveLength(1);
    const restored = parseGovernanceDoc(json);
    expect(restored.records[0].action).toBe("policy_edit");
    expect(restored.policy).toEqual(DEFAULT_SAFETY_POLICY);
  });
});
