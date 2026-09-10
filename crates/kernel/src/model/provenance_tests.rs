//! Tests for academic-integrity provenance and the signed submission attestation.

use super::*;
use crate::model::{Feature, FeatureId, FeatureKind, Model, ModelId};

// A key is required to sign anything. It is a literal here because these are unit
// tests with no vault available; production reads it from the OS credential store
// (see `institution_audit_key` in the desktop layer) and never from source.
const KEY: &[u8; 32] = b"institution-test-key-0123456789a";
const OTHER_KEY: &[u8; 32] = b"a-different-institution-key-0123";

fn feature(id: &str, index: usize, origin: &str) -> Feature {
    let mut f = Feature::new(FeatureId::from_string(id), FeatureKind::PrimitiveBox);
    f.authored_index = index;
    f.provenance.origin = origin.to_string();
    f.provenance.at = "2026-09-05T00:00:00Z".to_string();
    f
}

fn model_with(origins: &[&str]) -> Model {
    let mut model = Model::new(ModelId::from_string("m-1"));
    model.features = origins
        .iter()
        .enumerate()
        .map(|(i, o)| feature(&format!("f-{i}"), i, o))
        .collect();
    model
}

#[test]
fn an_unrecognised_or_absent_origin_is_never_read_as_human_work() {
    assert_eq!(FeatureOrigin::parse(""), FeatureOrigin::Unrecorded);
    assert_eq!(FeatureOrigin::parse("   "), FeatureOrigin::Unrecorded);
    assert_eq!(FeatureOrigin::parse("human"), FeatureOrigin::Unrecorded);
    assert_eq!(
        FeatureOrigin::parse("HUMAN_AUTHORED"),
        FeatureOrigin::Unrecorded
    );
    assert_eq!(
        FeatureOrigin::parse("human_authored"),
        FeatureOrigin::HumanAuthored
    );
}

#[test]
fn summary_counts_each_origin_and_reports_the_ai_share() {
    let model = model_with(&[
        "human_authored",
        "human_authored",
        "ai_proposed_accepted",
        "ai_proposed_edited",
    ]);
    let summary = ProvenanceSummary::of(&model);
    assert_eq!(summary.total_features, 4);
    assert_eq!(summary.human_authored, 2);
    assert_eq!(summary.ai_accepted, 1);
    assert_eq!(summary.ai_edited, 1);
    assert_eq!(summary.ai_involved(), 2);
    assert_eq!(summary.ai_share(), Some(0.5));
    assert!(summary.is_fully_attributed());
}

/// An empty model has nothing to report — which is NOT the same claim as "0% AI".
#[test]
fn an_empty_model_reports_no_share_rather_than_zero_percent() {
    let summary = ProvenanceSummary::of(&Model::new(ModelId::from_string("empty")));
    assert_eq!(summary.ai_share(), None);
    assert!(
        !summary.is_fully_attributed(),
        "an empty submission cannot support an integrity claim either way"
    );
}

#[test]
fn an_unattributed_feature_makes_the_submission_non_compliant() {
    let model = model_with(&["human_authored", ""]);
    let summary = ProvenanceSummary::of(&model);
    assert_eq!(summary.unrecorded, 1);
    assert!(!summary.is_fully_attributed());

    let evaluation = evaluate_submission(&model, AssistTier::FullAutonomy);
    assert!(
        evaluation.breaches.is_empty(),
        "no tier breach at full autonomy"
    );
    assert!(
        !evaluation.is_compliant(),
        "an unattributed feature must not pass by default"
    );
}

#[test]
fn full_autonomy_permits_every_origin() {
    let model = model_with(&[
        "human_authored",
        "ai_proposed_accepted",
        "ai_proposed_edited",
    ]);
    let evaluation = evaluate_submission(&model, AssistTier::FullAutonomy);
    assert!(evaluation.breaches.is_empty());
    assert!(evaluation.is_compliant());
}

/// Guided means the student must engage with a proposal, not rubber-stamp it.
#[test]
fn guided_permits_an_edited_proposal_but_not_a_wholesale_acceptance() {
    let model = model_with(&[
        "human_authored",
        "ai_proposed_edited",
        "ai_proposed_accepted",
    ]);
    let evaluation = evaluate_submission(&model, AssistTier::Guided);
    assert_eq!(evaluation.breaches.len(), 1);
    assert_eq!(
        evaluation.breaches[0].origin,
        FeatureOrigin::AiProposedAccepted
    );
    assert_eq!(evaluation.breaches[0].feature.0, "f-2");
    assert!(evaluation.breaches[0].reason.contains("guided"));
    assert!(!evaluation.is_compliant());
}

#[test]
fn hint_only_and_locked_permit_no_ai_authored_feature() {
    let model = model_with(&[
        "human_authored",
        "ai_proposed_edited",
        "ai_proposed_accepted",
    ]);
    for tier in [AssistTier::HintOnly, AssistTier::Locked] {
        let evaluation = evaluate_submission(&model, tier);
        assert_eq!(
            evaluation.breaches.len(),
            2,
            "{} must reject both AI-originated features",
            tier.as_str()
        );
        assert!(!evaluation.is_compliant());
    }
}

#[test]
fn imported_geometry_is_not_treated_as_ai_assistance() {
    let model = model_with(&["human_authored", "imported"]);
    let evaluation = evaluate_submission(&model, AssistTier::Locked);
    assert!(
        evaluation.breaches.is_empty(),
        "an imported body is not AI assistance"
    );
    assert_eq!(evaluation.summary.ai_involved(), 0);
    assert!(evaluation.is_compliant());
}

// ---------------------------------------------------------------------------
// The attestation. This is what makes the provenance non-repudiable.
// ---------------------------------------------------------------------------

#[test]
fn a_freshly_issued_attestation_verifies_against_its_own_model() {
    let model = model_with(&["human_authored", "ai_proposed_edited"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::Guided, 1000).unwrap();
    assert_eq!(
        verify_attestation(KEY, &attestation, &model).unwrap(),
        AttestationVerdict::Valid
    );
}

/// The distinction a lecturer needs: did the GEOMETRY change, or the AUTHORSHIP?
#[test]
fn editing_the_geometry_is_reported_as_a_changed_model() {
    let model = model_with(&["human_authored"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::Guided, 1000).unwrap();

    let mut altered = model.clone();
    altered
        .features
        .push(feature("f-extra", 1, "human_authored"));

    assert_eq!(
        verify_attestation(KEY, &attestation, &altered).unwrap(),
        AttestationVerdict::ModelChanged
    );
}

#[test]
fn rewriting_an_origin_is_reported_as_changed_provenance_not_a_valid_submission() {
    let model = model_with(&["ai_proposed_accepted"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::FullAutonomy, 1000).unwrap();

    // The student relabels AI work as their own. The definition fingerprint does
    // NOT change — provenance is stripped from it deliberately — so only the
    // attestation catches this. That is the whole reason it exists.
    let mut relabelled = model.clone();
    relabelled.features[0].provenance.origin = "human_authored".to_string();
    assert_eq!(
        crate::model::model_fingerprint(&model),
        crate::model::model_fingerprint(&relabelled),
        "the definition fingerprint must be blind to authorship"
    );

    assert_eq!(
        verify_attestation(KEY, &attestation, &relabelled).unwrap(),
        AttestationVerdict::ProvenanceChanged
    );
}

#[test]
fn altering_the_attestation_itself_fails_the_mac() {
    let model = model_with(&["human_authored"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::Locked, 1000).unwrap();

    for mutate in [
        |a: &mut SubmissionAttestation| a.model_fingerprint = "0".repeat(64),
        |a: &mut SubmissionAttestation| a.provenance_digest = "0".repeat(64),
        |a: &mut SubmissionAttestation| a.tier = AssistTier::FullAutonomy,
        |a: &mut SubmissionAttestation| a.issued_at = 9999,
        |a: &mut SubmissionAttestation| a.mac = "0".repeat(64),
    ] {
        let mut tampered = attestation.clone();
        mutate(&mut tampered);
        assert_eq!(
            verify_attestation(KEY, &tampered, &model).unwrap(),
            AttestationVerdict::MacInvalid,
            "every field must be covered by the MAC"
        );
    }
}

/// Downgrading the tier is the most tempting forgery: the work stays identical and
/// only the policy claim relaxes. The MAC covers the tier, so it fails.
#[test]
fn a_student_cannot_relax_the_tier_the_work_was_submitted_under() {
    let model = model_with(&["ai_proposed_accepted"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::Guided, 1000).unwrap();
    let mut relaxed = attestation.clone();
    relaxed.tier = AssistTier::FullAutonomy;
    assert_eq!(
        verify_attestation(KEY, &relaxed, &model).unwrap(),
        AttestationVerdict::MacInvalid
    );
}

#[test]
fn an_attestation_from_another_institution_does_not_verify_here() {
    let model = model_with(&["human_authored"]);
    let attestation = issue_attestation(OTHER_KEY, &model, AssistTier::Locked, 1000).unwrap();
    assert_eq!(
        verify_attestation(KEY, &attestation, &model).unwrap(),
        AttestationVerdict::MacInvalid
    );
}

#[test]
fn an_unknown_attestation_version_is_refused_rather_than_guessed() {
    let model = model_with(&["human_authored"]);
    let mut future = issue_attestation(KEY, &model, AssistTier::Locked, 1000).unwrap();
    future.version = ATTESTATION_VERSION + 1;
    assert_eq!(
        verify_attestation(KEY, &future, &model).unwrap(),
        AttestationVerdict::UnsupportedVersion
    );
}

/// The provenance digest must not depend on the order features sit in the vector.
#[test]
fn the_provenance_digest_is_independent_of_feature_vector_order() {
    let model = model_with(&["human_authored", "ai_proposed_edited", "imported"]);
    let mut shuffled = model.clone();
    shuffled.features.reverse();

    let a = issue_attestation(KEY, &model, AssistTier::Guided, 1000).unwrap();
    let b = issue_attestation(KEY, &shuffled, AssistTier::Guided, 1000).unwrap();
    assert_eq!(a.provenance_digest, b.provenance_digest);
}

#[test]
fn a_short_key_is_refused_on_both_issue_and_verify() {
    let model = model_with(&["human_authored"]);
    assert!(issue_attestation(b"tooshort", &model, AssistTier::Locked, 1).is_err());
    let attestation = issue_attestation(KEY, &model, AssistTier::Locked, 1).unwrap();
    assert!(verify_attestation(b"tooshort", &attestation, &model).is_err());
}

#[test]
fn an_attestation_survives_json_round_trip() {
    let model = model_with(&["human_authored", "ai_proposed_edited"]);
    let attestation = issue_attestation(KEY, &model, AssistTier::Guided, 1000).unwrap();
    let restored: SubmissionAttestation =
        serde_json::from_str(&serde_json::to_string(&attestation).unwrap()).unwrap();
    assert_eq!(restored, attestation);
    assert_eq!(
        verify_attestation(KEY, &restored, &model).unwrap(),
        AttestationVerdict::Valid
    );
}
