// Academic-integrity provenance — the lecturer-facing half.
//
// Two questions that must not be conflated, and this module keeps them apart:
//
//   1. "What does the authorship record in this document say?"  →  `evaluate`.
//      Key-free, computable by anyone, and worth nothing on its own because a
//      student can edit the document.
//   2. "Is that record trustworthy?"  →  `verify`, against an HMAC attestation
//      signed with the institution key. This is the question that decides a grade.
//
// A UI that shows (1) without (2) invites a reviewer to trust an unverified number,
// so `attributionConfidence` exists to force the distinction into the label.

export type FeatureOrigin =
  | "human_authored"
  | "ai_proposed_accepted"
  | "ai_proposed_edited"
  | "imported"
  | "unrecorded";

export type AssistTier = "full_autonomy" | "guided" | "hint_only" | "locked";

export type ProvenanceSummary = {
  total_features: number;
  human_authored: number;
  ai_accepted: number;
  ai_edited: number;
  imported: number;
  unrecorded: number;
};

export type PolicyBreach = {
  feature: string;
  origin: FeatureOrigin;
  reason: string;
};

export type SubmissionEvaluation = {
  tier: AssistTier;
  summary: ProvenanceSummary;
  breaches: PolicyBreach[];
  /** Share of features an assistant touched; null when there are no features. */
  aiShare: number | null;
  fullyAttributed: boolean;
  compliant: boolean;
};

export type AttestationVerdict =
  | "valid"
  | "mac_invalid"
  | "model_changed"
  | "provenance_changed"
  | "unsupported_version";

export const ASSIST_TIERS: { id: AssistTier; label: string; describes: string }[] = [
  {
    id: "full_autonomy",
    label: "Full autonomy",
    describes: "Any level of assistance is permitted.",
  },
  {
    id: "guided",
    label: "Guided",
    describes: "The assistant may propose; the student must edit what it proposes.",
  },
  {
    id: "hint_only",
    label: "Hint only",
    describes: "The assistant may explain and question, but must not author features.",
  },
  { id: "locked", label: "Locked", describes: "No AI contribution at all." },
];

export function originLabel(origin: FeatureOrigin): string {
  switch (origin) {
    case "human_authored":
      return "Student authored";
    case "ai_proposed_accepted":
      return "AI proposed, accepted unchanged";
    case "ai_proposed_edited":
      return "AI proposed, student edited";
    case "imported":
      return "Imported geometry";
    case "unrecorded":
      return "No origin recorded";
  }
}

export function tierLabel(tier: AssistTier): string {
  return ASSIST_TIERS.find((t) => t.id === tier)?.label ?? tier;
}

function asCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : 0;
}

function asOrigin(value: unknown): FeatureOrigin {
  const known: FeatureOrigin[] = [
    "human_authored",
    "ai_proposed_accepted",
    "ai_proposed_edited",
    "imported",
    "unrecorded",
  ];
  // Anything unrecognised reads as unrecorded — never as student work.
  return known.find((k) => k === value) ?? "unrecorded";
}

/** Defensive parse of `submission_evaluate`. A malformed reply is not a pass. */
export function parseEvaluation(raw: unknown): SubmissionEvaluation {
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

  const s = (source.summary ?? {}) as Record<string, unknown>;
  const summary: ProvenanceSummary = {
    total_features: asCount(s.total_features),
    human_authored: asCount(s.human_authored),
    ai_accepted: asCount(s.ai_accepted),
    ai_edited: asCount(s.ai_edited),
    imported: asCount(s.imported),
    unrecorded: asCount(s.unrecorded),
  };

  const breaches: PolicyBreach[] = Array.isArray(source.breaches)
    ? source.breaches.map((b) => {
        const row = (b ?? {}) as Record<string, unknown>;
        return {
          feature: typeof row.feature === "string" ? row.feature : String(row.feature ?? ""),
          origin: asOrigin(row.origin),
          reason: typeof row.reason === "string" ? row.reason : "",
        };
      })
    : [];

  const tier = ASSIST_TIERS.find((t) => t.id === source.tier)?.id ?? "locked";

  return {
    // An unreadable tier defaults to the STRICTEST, so a parse failure cannot
    // silently relax the policy a submission is judged under.
    tier,
    summary,
    breaches,
    aiShare: typeof source.ai_share === "number" ? source.ai_share : null,
    fullyAttributed: source.fully_attributed === true,
    compliant: source.compliant === true,
  };
}

/** Defensive parse of `submission_verify`. */
export function parseVerdict(raw: unknown): AttestationVerdict {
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
  const known: AttestationVerdict[] = [
    "valid",
    "mac_invalid",
    "model_changed",
    "provenance_changed",
    "unsupported_version",
  ];
  // An unreadable verdict is NOT valid.
  return known.find((k) => k === source.verdict) ?? "mac_invalid";
}

export function verdictLabel(verdict: AttestationVerdict): string {
  switch (verdict) {
    case "valid":
      return "Verified — this is the work that was submitted, under the tier it was submitted for.";
    case "mac_invalid":
      return "The attestation does not verify. It was altered, or it was not issued by this institution.";
    case "model_changed":
      return "The attestation is genuine, but the geometry has changed since it was issued.";
    case "provenance_changed":
      return "The attestation is genuine, but the authorship record has been rewritten since it was issued.";
    case "unsupported_version":
      return "This attestation uses a format this build does not understand; do not rely on it.";
  }
}

/**
 * How much weight a reviewer may put on an evaluation.
 *
 * `unverified` is the honest reading of an evaluation with no attestation behind it:
 * the numbers describe the document, and the document is student-writable.
 */
export type AttributionConfidence = "verified" | "unverified" | "contradicted";

export function attributionConfidence(
  verdict: AttestationVerdict | null,
): AttributionConfidence {
  if (verdict === null) return "unverified";
  return verdict === "valid" ? "verified" : "contradicted";
}

/** A one-line summary of the AI share, or an honest absence. */
export function aiShareLabel(evaluation: SubmissionEvaluation): string {
  if (evaluation.summary.total_features === 0) return "No features to report on.";
  const touched = evaluation.summary.ai_accepted + evaluation.summary.ai_edited;
  const pct = evaluation.aiShare === null ? null : Math.round(evaluation.aiShare * 100);
  const base = `${touched} of ${evaluation.summary.total_features} features involved the assistant${
    pct === null ? "" : ` (${pct}%)`
  }.`;
  if (!evaluation.fullyAttributed) {
    return `${base} ${evaluation.summary.unrecorded} feature(s) have no recorded origin, so this ratio is incomplete.`;
  }
  return base;
}
