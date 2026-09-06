//! Academic-integrity provenance: who authored each feature, and a signed
//! attestation a lecturer can verify offline.
//!
//! # The problem this solves
//!
//! Text plagiarism detection is useless against a CAD submission. A student can
//! have an assistant generate an entire part and submit it as their own work, and
//! nothing in the file distinguishes that from a part they modelled themselves.
//! No CAD or ed-tech product records, per design feature, whether a human authored
//! it or accepted an AI proposal.
//!
//! # Why provenance is NOT in the model fingerprint
//!
//! [`crate::model::model_fingerprint`] deliberately strips `provenance`. That is
//! correct and must stay that way: the definition fingerprint answers "what is this
//! part", and two students who independently model the same bracket must produce the
//! same definition. Folding authorship into it would break definition identity.
//!
//! So authorship is bound in a SEPARATE artifact: a [`SubmissionAttestation`] that
//! commits to the model fingerprint, the provenance record, and the policy in force,
//! authenticated with the institution key. A student can alter provenance in the
//! document, but not the attestation — and the lecturer verifies the attestation.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::institution::{AuditKeyError, AuthenticityReport};
use crate::model::{Feature, FeatureId, Model};

/// How a feature came to exist. Stored as a string on disk so documents written
/// before this vocabulary existed still load; `Unrecorded` is the honest reading of
/// an absent or unrecognised value — never "human", which would be a free pass.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FeatureOrigin {
    /// A human authored this feature directly.
    HumanAuthored,
    /// An assistant proposed it and the human accepted it unmodified.
    AiProposedAccepted,
    /// An assistant proposed it and the human then changed its parameters.
    AiProposedEdited,
    /// It came in with an imported file; authorship is outside this document.
    Imported,
    /// No origin was recorded. Counted separately and never as human work.
    Unrecorded,
}

impl FeatureOrigin {
    pub fn as_str(self) -> &'static str {
        match self {
            FeatureOrigin::HumanAuthored => "human_authored",
            FeatureOrigin::AiProposedAccepted => "ai_proposed_accepted",
            FeatureOrigin::AiProposedEdited => "ai_proposed_edited",
            FeatureOrigin::Imported => "imported",
            FeatureOrigin::Unrecorded => "unrecorded",
        }
    }

    /// Parse a stored origin string. Anything unrecognised is `Unrecorded`, so a
    /// typo or a forged value cannot masquerade as human authorship.
    pub fn parse(value: &str) -> Self {
        match value.trim() {
            "human_authored" => FeatureOrigin::HumanAuthored,
            "ai_proposed_accepted" => FeatureOrigin::AiProposedAccepted,
            "ai_proposed_edited" => FeatureOrigin::AiProposedEdited,
            "imported" => FeatureOrigin::Imported,
            _ => FeatureOrigin::Unrecorded,
        }
    }

    /// Whether an assistant contributed to this feature at all.
    pub fn involved_ai(self) -> bool {
        matches!(
            self,
            FeatureOrigin::AiProposedAccepted | FeatureOrigin::AiProposedEdited
        )
    }
}

pub fn feature_origin(feature: &Feature) -> FeatureOrigin {
    FeatureOrigin::parse(&feature.provenance.origin)
}

/// The recorded origin of one feature in a model, for authoring responses.
///
/// Returns `Unrecorded` for an unknown feature id — a caller asking about a feature
/// that is not in the model gets the same honest answer as a feature with no record,
/// never a fabricated attribution.
pub fn provenance_origin_of(model: &Model, feature_id: &FeatureId) -> FeatureOrigin {
    model
        .features
        .iter()
        .find(|f| &f.id == feature_id)
        .map(feature_origin)
        .unwrap_or(FeatureOrigin::Unrecorded)
}

/// Per-origin counts for a model, plus the ratio a lecturer actually reads.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ProvenanceSummary {
    pub total_features: usize,
    pub human_authored: usize,
    pub ai_accepted: usize,
    pub ai_edited: usize,
    pub imported: usize,
    pub unrecorded: usize,
}

impl ProvenanceSummary {
    pub fn of(model: &Model) -> Self {
        let mut summary = ProvenanceSummary {
            total_features: model.features.len(),
            human_authored: 0,
            ai_accepted: 0,
            ai_edited: 0,
            imported: 0,
            unrecorded: 0,
        };
        for feature in &model.features {
            match feature_origin(feature) {
                FeatureOrigin::HumanAuthored => summary.human_authored += 1,
                FeatureOrigin::AiProposedAccepted => summary.ai_accepted += 1,
                FeatureOrigin::AiProposedEdited => summary.ai_edited += 1,
                FeatureOrigin::Imported => summary.imported += 1,
                FeatureOrigin::Unrecorded => summary.unrecorded += 1,
            }
        }
        summary
    }

    /// Features an assistant contributed to (accepted or edited).
    pub fn ai_involved(&self) -> usize {
        self.ai_accepted + self.ai_edited
    }

    /// Share of features an assistant contributed to, as a fraction of ALL
    /// features. `None` for an empty model — a ratio over zero features is not
    /// "0% AI", it is "nothing to report", and the difference matters when the
    /// number appears on a grading screen.
    pub fn ai_share(&self) -> Option<f64> {
        if self.total_features == 0 {
            return None;
        }
        Some(self.ai_involved() as f64 / self.total_features as f64)
    }

    /// True when every feature carries a recorded origin. A submission with
    /// unrecorded features cannot support an integrity claim either way.
    pub fn is_fully_attributed(&self) -> bool {
        self.total_features > 0 && self.unrecorded == 0
    }
}

/// How much assistance an instructor permits for a given assignment.
///
/// These are the four tiers the education design has always specified. They are a
/// POLICY, not a capability check: `Locked` does not disable the assistant globally,
/// it means an AI-originated feature is not permitted in this submission, and
/// [`evaluate_submission`] reports the violation by feature.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AssistTier {
    /// Any level of assistance is permitted.
    FullAutonomy,
    /// The assistant may propose features the student then edits; wholesale
    /// acceptance of an unmodified proposal is not permitted.
    Guided,
    /// The assistant may explain and question, but must not author features.
    HintOnly,
    /// No AI contribution at all.
    Locked,
}

impl AssistTier {
    pub fn as_str(self) -> &'static str {
        match self {
            AssistTier::FullAutonomy => "full_autonomy",
            AssistTier::Guided => "guided",
            AssistTier::HintOnly => "hint_only",
            AssistTier::Locked => "locked",
        }
    }

    /// Whether a feature with this origin is permitted under this tier.
    pub fn permits(self, origin: FeatureOrigin) -> bool {
        match self {
            AssistTier::FullAutonomy => true,
            // Editing an AI proposal is engagement; accepting one wholesale is not.
            AssistTier::Guided => !matches!(origin, FeatureOrigin::AiProposedAccepted),
            AssistTier::HintOnly | AssistTier::Locked => !origin.involved_ai(),
        }
    }
}

/// A feature that breaches the assignment's assist tier.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PolicyBreach {
    pub feature: FeatureId,
    pub origin: FeatureOrigin,
    pub reason: String,
}

/// The lecturer-facing verdict on one submission.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SubmissionEvaluation {
    pub tier: AssistTier,
    pub summary: ProvenanceSummary,
    pub breaches: Vec<PolicyBreach>,
}

impl SubmissionEvaluation {
    /// Compliant means: no breach AND every feature attributed. An unattributed
    /// submission is reported as non-compliant rather than passed by default.
    pub fn is_compliant(&self) -> bool {
        self.breaches.is_empty() && self.summary.is_fully_attributed()
    }
}

/// Evaluate a model against an assignment's assist tier.
pub fn evaluate_submission(model: &Model, tier: AssistTier) -> SubmissionEvaluation {
    let mut breaches = Vec::new();
    for feature in &model.features {
        let origin = feature_origin(feature);
        if !tier.permits(origin) {
            breaches.push(PolicyBreach {
                feature: feature.id.clone(),
                origin,
                reason: format!(
                    "origin {} is not permitted under the {} assist tier",
                    origin.as_str(),
                    tier.as_str()
                ),
            });
        }
    }
    SubmissionEvaluation {
        tier,
        summary: ProvenanceSummary::of(model),
        breaches,
    }
}

/// The canonical bytes an attestation commits to.
///
/// Ordered by `(authored_index, feature id)` so the digest is independent of the
/// order features happen to sit in the vector, and fields are joined with the ASCII
/// unit separator so text in one field cannot forge the boundary to the next — the
/// same discipline as the audit chain.
fn provenance_canonical(model: &Model, tier: AssistTier) -> String {
    let mut rows: Vec<(usize, String, &'static str)> = model
        .features
        .iter()
        .map(|f| (f.authored_index, f.id.0.clone(), feature_origin(f).as_str()))
        .collect();
    rows.sort();
    let mut out = String::new();
    out.push_str(tier.as_str());
    for (index, id, origin) in rows {
        out.push('\u{1f}');
        out.push_str(&format!("{index}\u{1f}{id}\u{1f}{origin}"));
    }
    out
}

/// An offline-verifiable statement about one submission.
///
/// It commits to three things at once: the engineering definition
/// (`model_fingerprint`), who authored each feature (`provenance_digest`), and the
/// policy in force (`tier`). Altering any of them invalidates `mac`, and forging a
/// new `mac` requires the institution key — which the student does not hold.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SubmissionAttestation {
    /// Schema version, so a future format change is detectable rather than silent.
    pub version: u32,
    pub model_fingerprint: String,
    pub provenance_digest: String,
    pub tier: AssistTier,
    /// Unix seconds, caller-supplied so the attestation is deterministic and
    /// verification never depends on hidden clock state.
    pub issued_at: u64,
    /// HMAC-SHA256 over the fields above, keyed with the institution secret.
    pub mac: String,
}

pub const ATTESTATION_VERSION: u32 = 1;

fn attestation_payload(
    version: u32,
    model_fingerprint: &str,
    provenance_digest: &str,
    tier: AssistTier,
    issued_at: u64,
) -> String {
    format!(
        "{version}\u{1f}{model_fingerprint}\u{1f}{provenance_digest}\u{1f}{}\u{1f}{issued_at}",
        tier.as_str()
    )
}

/// Issue an attestation for a model under a tier.
pub fn issue_attestation(
    key: &[u8],
    model: &Model,
    tier: AssistTier,
    issued_at: u64,
) -> Result<SubmissionAttestation, AuditKeyError> {
    let model_fingerprint = crate::model::model_fingerprint(model);
    let provenance_digest = format!(
        "{:x}",
        Sha256::digest(provenance_canonical(model, tier).as_bytes())
    );
    let payload = attestation_payload(
        ATTESTATION_VERSION,
        &model_fingerprint,
        &provenance_digest,
        tier,
        issued_at,
    );
    let mac = crate::institution::mac_hex(key, payload.as_bytes())?;
    Ok(SubmissionAttestation {
        version: ATTESTATION_VERSION,
        model_fingerprint,
        provenance_digest,
        tier,
        issued_at,
        mac,
    })
}

/// Why an attestation failed to verify. Distinguishing these matters: a lecturer
/// needs to know whether the geometry changed, the authorship record changed, or
/// the whole attestation is forged.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AttestationVerdict {
    /// Everything matches: this model, this authorship, this policy.
    Valid,
    /// The MAC does not verify — the attestation was altered or forged.
    MacInvalid,
    /// The MAC verifies, but the model no longer matches the one attested.
    ModelChanged,
    /// The MAC verifies, but the authorship record no longer matches.
    ProvenanceChanged,
    /// A version this build does not understand; refuse rather than guess.
    UnsupportedVersion,
}

/// Verify an attestation against the model as submitted.
pub fn verify_attestation(
    key: &[u8],
    attestation: &SubmissionAttestation,
    model: &Model,
) -> Result<AttestationVerdict, AuditKeyError> {
    if attestation.version != ATTESTATION_VERSION {
        return Ok(AttestationVerdict::UnsupportedVersion);
    }
    let payload = attestation_payload(
        attestation.version,
        &attestation.model_fingerprint,
        &attestation.provenance_digest,
        attestation.tier,
        attestation.issued_at,
    );
    let expected = crate::institution::mac_hex(key, payload.as_bytes())?;
    if !crate::institution::mac_eq(&expected, &attestation.mac) {
        return Ok(AttestationVerdict::MacInvalid);
    }
    // The MAC is good, so the attestation's own claims are authentic. Now check
    // whether the submitted model still matches those claims.
    if crate::model::model_fingerprint(model) != attestation.model_fingerprint {
        return Ok(AttestationVerdict::ModelChanged);
    }
    let digest = format!(
        "{:x}",
        Sha256::digest(provenance_canonical(model, attestation.tier).as_bytes())
    );
    if digest != attestation.provenance_digest {
        return Ok(AttestationVerdict::ProvenanceChanged);
    }
    Ok(AttestationVerdict::Valid)
}

/// Convenience: the audit-chain authenticity report shape, re-exported so a caller
/// reporting on both an audit chain and an attestation uses one vocabulary.
pub type ChainAuthenticity = AuthenticityReport;

#[cfg(test)]
#[path = "provenance_tests.rs"]
mod tests;
