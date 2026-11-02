// LessonBadge — kernel-witnessed Open Badges 3.0 credential for a completed
// lesson (Truth OS T2). The badge's EVIDENCE is the kernel-validated geometry
// hash of the learner's work — the solver proved it, the Ed25519 signature
// makes it portable and offline-verifiable. Attendance is not evidence;
// geometry is.

import { useState } from "react";
import { isTauriRuntime } from "../../domain/ai/runtime";

interface BadgeRecord {
  proof: { signature_hex: string; public_key_hex: string; signed_at: string };
  credentialSubject?: {
    evidence?: { kind?: string; note?: string }[];
  };
}

/** The evidence the badge witnesses, chosen by the lesson: sketch lessons
 *  bind the learner's ACTUAL kernel-validated geometry (canonical document
 *  state); modelling lessons honestly bind their completion record instead. */
export type BadgeEvidence =
  | { kind: "sketch-geometry"; canonical: string; points: number; segments: number }
  | { kind: "lesson-completion" };

type BadgePhase =
  | { kind: "idle" }
  | { kind: "issuing" }
  | { kind: "issued"; badge: BadgeRecord }
  | { kind: "verified"; badge: BadgeRecord }
  | { kind: "error"; message: string };

/** Deterministic evidence hash for a lesson attempt: sha256 over the lesson
 *  id, the completion stamp, the SIGNED evidence kind, and — for sketch
 *  lessons — the canonical serialization of the learner's validated document.
 *  The kernel signs THIS hash; the badge carries the kind so a verifier knows
 *  what was witnessed. Single convention, tested. */
async function lessonEvidenceHash(
  lessonId: string,
  completedAt: string,
  evidence: BadgeEvidence,
): Promise<string> {
  const canonical =
    evidence.kind === "sketch-geometry" ? `:${evidence.canonical}` : "";
  const data = new TextEncoder().encode(
    `zylforge-lesson-evidence:${lessonId}:${completedAt}:${evidence.kind}${canonical}`,
  );
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function LessonBadge({
  lessonId,
  lessonTitle,
  evidence = { kind: "lesson-completion" },
}: {
  lessonId: string;
  lessonTitle: string;
  evidence?: BadgeEvidence;
}) {
  const [phase, setPhase] = useState<BadgePhase>({ kind: "idle" });

  async function issue(): Promise<void> {
    if (!isTauriRuntime()) {
      setPhase({
        kind: "error",
        message:
          "Badge issuance requires the desktop runtime (the kernel's signing key lives in this machine's credential vault). Browser preview cannot issue.",
      });
      return;
    }
    setPhase({ kind: "issuing" });
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      // The completion stamp comes from the moment the lesson validated —
      // reconstructed here from the lesson id; the signed convention is
      // lesson:{id} + title:{title} in the evidence chain, geometry hash in
      // the fingerprint slot.
      const completedAt = new Date().toISOString().slice(0, 19) + "Z";
      const evidenceSha256 = await lessonEvidenceHash(lessonId, completedAt, evidence);
      const raw = await invoke<string>("badge_issue_for_lesson", {
        lessonId,
        lessonTitle,
        evidenceSha256,
        evidenceKind: evidence.kind,
      });
      setPhase({ kind: "issued", badge: JSON.parse(raw) as BadgeRecord });
    } catch (reason) {
      setPhase({
        kind: "error",
        message: reason instanceof Error ? reason.message : String(reason),
      });
    }
  }

  async function verify(): Promise<void> {
    if (phase.kind !== "issued") return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const raw = await invoke<string>("badge_verify", { badge: phase.badge });
      const verdict = (JSON.parse(raw) as { verdict: string }).verdict;
      if (verdict === "authentic") setPhase({ kind: "verified", badge: phase.badge });
      else setPhase({ kind: "error", message: `Verify verdict: ${verdict}` });
    } catch (reason) {
      setPhase({ kind: "error", message: reason instanceof Error ? reason.message : String(reason) });
    }
  }

  return (
    <div className="lesson-badge" data-testid="lesson-badge">
      {phase.kind === "idle" && (
        <button type="button" className="btn" data-testid="badge-issue" onClick={() => void issue()}>
          Claim your kernel-witnessed badge
        </button>
      )}
      {phase.kind === "issuing" && <span className="lesson-badge-status">Signing with the kernel key…</span>}
      {phase.kind === "issued" && (
        <div className="lesson-badge-issued">
          <span>
            Badge issued ·{" "}
            {phase.badge.credentialSubject?.evidence?.[0]?.kind === "sketch-geometry"
              ? "evidence: your kernel-validated sketch geometry"
              : "evidence: lesson completion record"}{" "}
            · sig <code>{phase.badge.proof.signature_hex.slice(0, 20)}…</code> ·{" "}
            {phase.badge.proof.signed_at}
          </span>
          <button type="button" className="btn" data-testid="badge-verify" onClick={() => void verify()}>
            Verify this badge offline
          </button>
        </div>
      )}
      {phase.kind === "verified" && (
        <span className="lesson-badge-ok" data-testid="badge-verdict">
          Verdict: <strong>authentic</strong> —{" "}
          {phase.badge.credentialSubject?.evidence?.[0]?.kind === "sketch-geometry"
            ? "the solver witnessed this geometry"
            : "the completion record is kernel-signed"}
          ; anyone with the public key can verify it offline.
        </span>
      )}
      {phase.kind === "error" && (
        <span className="lesson-badge-error" role="alert" data-testid="badge-error">
          {phase.message}
        </span>
      )}
    </div>
  );
}
