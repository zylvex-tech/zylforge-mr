// Institutional governance domain — the renderer's typed view over the kernel's
// workshop RBAC + tamper-evident audit chain (see crates/kernel/src/institution
// and the institution_* Tauri commands).
//
// The kernel is authoritative: every authorization verdict and every audit hash
// is computed natively. This module holds the types, defensive (de)serialization
// that matches the Rust store shape, a *descriptive* clearance matrix for the
// UI, and a guarded store that talks to the native commands. In a browser
// preview it degrades honestly (defaults, no persistence) rather than faking.

import { create } from "zustand";
import { errorMessage, invokeCommand, isTauriRuntime } from "../ai/runtime";

export type SystemRole = "operator" | "engineer" | "administrator";
export const SYSTEM_ROLES: readonly SystemRole[] = ["operator", "engineer", "administrator"];

export type ActionType =
  | "cad_operation"
  | "step_export"
  | "g_code_generation"
  | "material_override"
  | "socratic_approval"
  | "policy_edit";

export type SafetyPolicy = {
  max_spindle_rpm: number;
  max_feed_rate_mm_min: number;
  restricted_materials: string[];
  require_socratic_approval_for_exports: boolean;
};

// Mirrors crates/kernel/src/institution/policy.rs SafetyPolicy::default().
export const DEFAULT_SAFETY_POLICY: SafetyPolicy = {
  max_spindle_rpm: 12000,
  max_feed_rate_mm_min: 5000,
  restricted_materials: ["Titanium-Gr5", "Inconel-718"],
  require_socratic_approval_for_exports: true,
};

export type ActionRequest = {
  action: ActionType;
  material?: string | null;
  spindle_rpm?: number | null;
  feed_rate_mm_min?: number | null;
  has_socratic_approval?: boolean;
};

export type PolicyViolation = { code: string; message: string };
export type AuthorizeDecision = { allowed: boolean; violation?: PolicyViolation };

export type AuditRecord = {
  id: number;
  timestamp: number;
  user_id: string;
  role: string;
  action: string;
  payload_hash: string;
  parent_hash: string;
  entry_hash: string;
};

export type GovernanceDoc = {
  schema_version: number;
  policy: SafetyPolicy;
  records: AuditRecord[];
};

export function roleLabel(role: SystemRole): string {
  switch (role) {
    case "operator":
      return "Operator";
    case "engineer":
      return "Engineer";
    case "administrator":
      return "Administrator";
  }
}

export function actionLabel(action: ActionType): string {
  switch (action) {
    case "cad_operation":
      return "CAD operation";
    case "step_export":
      return "STEP export";
    case "g_code_generation":
      return "G-code generation";
    case "material_override":
      return "Material override";
    case "socratic_approval":
      return "Socratic approval";
    case "policy_edit":
      return "Policy edit";
  }
}

/**
 * Descriptive clearance matrix for the governance UI. This EXPLAINS the kernel's
 * rules to the user — it does not grant anything; `institution_authorize` in the
 * kernel is the sole authority. Keep it in sync with policy.rs.
 */
export type ClearanceRow = {
  action: ActionType;
  operator: string;
  engineer: string;
  administrator: string;
};

export const CLEARANCE_MATRIX: readonly ClearanceRow[] = [
  { action: "cad_operation", operator: "Allowed", engineer: "Allowed", administrator: "Allowed" },
  { action: "step_export", operator: "Requires Socratic approval", engineer: "Allowed", administrator: "Allowed" },
  { action: "g_code_generation", operator: "Approval + within limits", engineer: "Within limits", administrator: "Within limits" },
  { action: "material_override", operator: "Unrestricted materials only", engineer: "Allowed", administrator: "Allowed" },
  { action: "policy_edit", operator: "Denied", engineer: "Denied", administrator: "Allowed" },
];

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function parseSafetyPolicy(value: unknown): SafetyPolicy {
  const item = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const num = (v: unknown, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return {
    max_spindle_rpm: num(item.max_spindle_rpm, DEFAULT_SAFETY_POLICY.max_spindle_rpm),
    max_feed_rate_mm_min: num(item.max_feed_rate_mm_min, DEFAULT_SAFETY_POLICY.max_feed_rate_mm_min),
    restricted_materials: Array.isArray(item.restricted_materials)
      ? asStringArray(item.restricted_materials)
      : [...DEFAULT_SAFETY_POLICY.restricted_materials],
    require_socratic_approval_for_exports:
      typeof item.require_socratic_approval_for_exports === "boolean"
        ? item.require_socratic_approval_for_exports
        : DEFAULT_SAFETY_POLICY.require_socratic_approval_for_exports,
  };
}

function parseAuditRecord(value: unknown): AuditRecord | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const isStr = (v: unknown): v is string => typeof v === "string";
  if (
    typeof item.id !== "number" ||
    typeof item.timestamp !== "number" ||
    !isStr(item.user_id) ||
    !isStr(item.role) ||
    !isStr(item.action) ||
    !isStr(item.payload_hash) ||
    !isStr(item.parent_hash) ||
    !isStr(item.entry_hash)
  ) {
    return null;
  }
  return {
    id: item.id,
    timestamp: item.timestamp,
    user_id: item.user_id,
    role: item.role,
    action: item.action,
    payload_hash: item.payload_hash,
    parent_hash: item.parent_hash,
    entry_hash: item.entry_hash,
  };
}

/** Defensive parse of the native governance document. Corrupt input yields the
 * default policy and an empty chain rather than throwing. */
export function parseGovernanceDoc(json: string): GovernanceDoc {
  try {
    const root = JSON.parse(json) as Record<string, unknown>;
    const records = Array.isArray((root.audit as Record<string, unknown>)?.records)
      ? ((root.audit as Record<string, unknown>).records as unknown[])
          .map(parseAuditRecord)
          .filter((r): r is AuditRecord => r !== null)
      : [];
    return {
      schema_version: typeof root.schema_version === "number" ? root.schema_version : 1,
      policy: parseSafetyPolicy(root.policy),
      records,
    };
  } catch {
    return { schema_version: 1, policy: { ...DEFAULT_SAFETY_POLICY }, records: [] };
  }
}

/** Serialize to the native store shape (matches the Rust validator). */
export function serializeGovernanceDoc(policy: SafetyPolicy, records: AuditRecord[]): string {
  return JSON.stringify({ schema_version: 1, policy, audit: { records } });
}

export type IntegrityState = "unknown" | "empty" | "verified" | "broken";

/**
 * The two guarantees the audit chain offers, reported separately because they are
 * not the same claim:
 *
 * - `structuralIntegrity` — the stored chain is internally consistent. Catches
 *   corruption and edits made without rehashing. Does NOT withstand an actor who
 *   can write the store file, since the hash formula is public and unkeyed.
 * - `fullyAuthentic` — every record carries an HMAC that verifies against the
 *   institution key held in the OS credential vault. Forging one needs the key.
 *
 * `unauthenticated` counts records written before keyed signing existed. A chain
 * containing any of them is NOT fully authentic, and the console must say so
 * rather than rounding up to "verified".
 */
export type AuditVerification = {
  structuralIntegrity: boolean;
  keyAvailable: boolean;
  total: number | null;
  authenticated: number | null;
  unauthenticated: number | null;
  forged: number | null;
  fullyAuthentic: boolean | null;
};

function asCount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Defensive parse of `institution_audit_verify`'s response. */
export function parseAuditVerification(raw: unknown): AuditVerification {
  let source: Record<string, unknown> = {};
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object") source = parsed as Record<string, unknown>;
    } catch {
      source = {};
    }
  } else if (raw && typeof raw === "object") {
    source = raw as Record<string, unknown>;
  }

  return {
    structuralIntegrity: source.structural_integrity === true,
    keyAvailable: source.key_available === true,
    total: asCount(source.total),
    authenticated: asCount(source.authenticated),
    unauthenticated: asCount(source.unauthenticated),
    forged: asCount(source.forged),
    fullyAuthentic: typeof source.fully_authentic === "boolean" ? source.fully_authentic : null,
  };
}

/**
 * Badge state derived from a verification (D-02). `verified` requires an intact
 * chain AND a real, non-zero count of records that passed signature checks:
 *
 * - a 0-record chain is `empty` — consistency over nothing is vacuously true
 *   and must never render as a green VERIFIED badge;
 * - a missing count (no signing key, or the authenticity pass failed) is
 *   `unknown` — there is nothing cryptographically verified to claim.
 */
export function auditIntegrityState(v: AuditVerification): IntegrityState {
  if (!v.structuralIntegrity || (v.forged ?? 0) > 0) return "broken";
  if (!v.keyAvailable || v.total === null) return "unknown";
  if (v.total === 0) return "empty";
  return "verified";
}

/** One-line, honest summary for the governance console. */
export function auditVerificationLabel(v: AuditVerification): string {
  if (!v.structuralIntegrity) return "Chain broken — a record was altered, deleted, or reordered.";
  // D-02: an empty chain has nothing to verify — say so instead of
  // "Verified — all 0 records cryptographically signed."
  if (v.total === 0) return "No records yet — nothing to verify.";
  if (!v.keyAvailable) {
    return "Structure intact. No signing key on this platform, so records are not cryptographically bound.";
  }
  if ((v.forged ?? 0) > 0) {
    return `Structure intact but ${v.forged} record(s) FAILED signature verification — treat the chain as forged.`;
  }
  if ((v.unauthenticated ?? 0) > 0) {
    return `Structure intact. ${v.authenticated ?? 0} of ${v.total ?? 0} records cryptographically signed; ${v.unauthenticated} predate signing.`;
  }
  return `Verified — all ${v.total ?? 0} records cryptographically signed.`;
}

type GovernanceStore = {
  hydrated: boolean;
  activeRole: SystemRole;
  policy: SafetyPolicy;
  records: AuditRecord[];
  integrity: IntegrityState;
  /** Detail behind `integrity`; null until a verification has run. */
  verification: AuditVerification | null;
  lastDecision: (AuthorizeDecision & { request: ActionRequest }) | null;
  lastError: string | null;
  hydrate: () => Promise<void>;
  setActiveRole: (role: SystemRole) => void;
  savePolicy: (policy: SafetyPolicy) => Promise<void>;
  authorize: (request: ActionRequest) => Promise<AuthorizeDecision>;
  record: (userId: string, action: ActionType, payload: string) => Promise<void>;
  verify: () => Promise<void>;
};

export const useGovernance = create<GovernanceStore>((set, get) => ({
  hydrated: false,
  activeRole: "engineer",
  policy: { ...DEFAULT_SAFETY_POLICY },
  records: [],
  integrity: "unknown",
  verification: null,
  lastDecision: null,
  lastError: null,

  hydrate: async () => {
    if (!isTauriRuntime()) {
      set({ hydrated: true });
      return;
    }
    try {
      const raw = await invokeCommand<string>("institution_store_load");
      const doc = parseGovernanceDoc(raw);
      set({ policy: doc.policy, records: doc.records, hydrated: true, lastError: null });
      await get().verify();
    } catch (error) {
      set({ hydrated: true, lastError: errorMessage(error) });
    }
  },

  setActiveRole: (role) => set({ activeRole: role }),

  savePolicy: async (policy) => {
    if (!isTauriRuntime()) {
      set({ policy });
      return;
    }
    try {
      await invokeCommand("institution_store_save", {
        state: serializeGovernanceDoc(policy, get().records),
      });
      set({ policy, lastError: null });
    } catch (error) {
      set({ lastError: errorMessage(error) });
    }
  },

  authorize: async (request) => {
    if (!isTauriRuntime()) {
      const decision: AuthorizeDecision = {
        allowed: false,
        violation: { code: "PREVIEW", message: "Authorization runs in the desktop app." },
      };
      set({ lastDecision: { ...decision, request } });
      return decision;
    }
    try {
      const raw = await invokeCommand<string>("institution_authorize", {
        request: { role: get().activeRole, request },
      });
      const decision = JSON.parse(raw) as AuthorizeDecision;
      set({ lastDecision: { ...decision, request }, lastError: null });
      return decision;
    } catch (error) {
      const decision: AuthorizeDecision = {
        allowed: false,
        violation: { code: "ERROR", message: errorMessage(error) },
      };
      set({ lastDecision: { ...decision, request }, lastError: errorMessage(error) });
      return decision;
    }
  },

  record: async (userId, action, payload) => {
    if (!isTauriRuntime()) return;
    try {
      const raw = await invokeCommand<string>("institution_audit_record", {
        userId,
        role: get().activeRole,
        action,
        payload,
      });
      const record = parseAuditRecord(JSON.parse(raw));
      if (record) set((state) => ({ records: [...state.records, record], lastError: null }));
      await get().verify();
    } catch (error) {
      set({ lastError: errorMessage(error) });
    }
  },

  verify: async () => {
    if (!isTauriRuntime()) {
      set({ integrity: "unknown", verification: null });
      return;
    }
    try {
      const raw = await invokeCommand<string>("institution_audit_verify");
      const verification = parseAuditVerification(raw);
      // D-02: "verified" requires an intact chain, no failed signature, AND a
      // non-zero record count that actually passed the checks — an empty chain
      // reads "No records yet", a missing count reads "unverified", and the
      // detail label spells out which guarantee (structure vs. signatures)
      // holds rather than rounding up to green.
      const integrity = auditIntegrityState(verification);
      set({ integrity, verification, lastError: null });
    } catch (error) {
      set({ integrity: "unknown", verification: null, lastError: errorMessage(error) });
    }
  },
}));
