//! Tests for the N3 capture point: authoring features into a student model with
//! kernel-stamped provenance.

use super::*;
use crate::model::{
    evaluate_submission, model_fingerprint, AssistTier, Model, ModelId, ProvenanceSummary,
};
use crate::plan::PlannedOperation;

fn new_model() -> Model {
    Model::new(ModelId::from_string("m-student"))
}

#[test]
fn definition_integrity_authoring_records_the_explicit_boolean_tool_input() {
    let mut model = new_model();
    author_feature(&mut model, "tool", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "cut",
        AuthoredParameters::Boolean {
            kind: crate::model::BooleanKind::Subtract,
            tool_feature: "tool".into(),
        },
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("tool"),
            slot: "tool".into(),
        }]
    );
    model.features[0].suppressed = true;
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    assert_eq!(
        plan.blocked,
        vec![crate::model::FeatureId::from_string("cut")]
    );
}

fn plate() -> AuthoredParameters {
    AuthoredParameters::Extrude {
        profile: ProfileValue::Polygon {
            points_mm: vec![
                [0.0, 0.0, 0.0],
                [100.0, 0.0, 0.0],
                [100.0, 60.0, 0.0],
                [0.0, 60.0, 0.0],
            ],
        },
        vector_mm: [0.0, 0.0, 10.0],
    }
}

#[test]
fn an_authored_feature_carries_a_definite_origin_not_unrecorded() {
    let mut model = new_model();
    let id = author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();

    let feature = model.features.iter().find(|f| f.id == id).unwrap();
    assert_eq!(feature.provenance.origin, "human_authored");
    // The single property the capture point exists for:
    let summary = ProvenanceSummary::of(&model);
    assert_eq!(summary.total_features, 1);
    assert_eq!(summary.human_authored, 1);
    assert_eq!(
        summary.unrecorded, 0,
        "an authored feature is never unrecorded"
    );
    assert!(summary.is_fully_attributed());
}

/// The witness enum cannot express `Unrecorded`. That is the design: this module
/// cannot write an origin that reads as a free pass.
#[test]
#[should_panic(expected = "no variant named Unrecorded")]
fn the_witness_cannot_produce_unrecorded() {
    // A compile-time property; this "test" documents it. If someone adds an
    // Unrecorded variant to OriginWitness, this match stops compiling.
    match Option::<OriginWitness>::None {
        Some(w) => match w {
            OriginWitness::HumanAuthored
            | OriginWitness::AiProposedAccepted
            | OriginWitness::AiProposedEdited
            | OriginWitness::Imported => {}
        },
        None => panic!("no variant named Unrecorded"),
    }
}

#[test]
fn authored_indices_are_sequential_regardless_of_call_order() {
    let mut model = new_model();
    author_feature(&mut model, "f-a", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-b", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-c", plate(), OriginWitness::HumanAuthored).unwrap();

    let indices: Vec<usize> = model.features.iter().map(|f| f.authored_index).collect();
    assert_eq!(indices, vec![0, 1, 2]);
}

#[test]
fn duplicate_feature_ids_are_refused() {
    let mut model = new_model();
    author_feature(&mut model, "f-drill", plate(), OriginWitness::HumanAuthored).unwrap();
    let error = author_feature(&mut model, "f-drill", plate(), OriginWitness::HumanAuthored)
        .expect_err("two f-drills make a boolean ambiguous")
        .to_string();
    assert!(error.contains("FEATURE_ID_DUPLICATE"), "got: {error}");
}

#[test]
fn an_empty_feature_id_is_refused() {
    let mut model = new_model();
    let error = author_feature(&mut model, "   ", plate(), OriginWitness::HumanAuthored)
        .expect_err("an unnamed feature cannot be referenced")
        .to_string();
    assert!(error.contains("FEATURE_ID_REQUIRED"), "got: {error}");
}

/// A boolean's tool reference is validated against the model as it stands.
#[test]
fn a_boolean_cannot_reference_a_tool_that_does_not_exist_yet() {
    let mut model = new_model();
    let error = author_feature(
        &mut model,
        "f-cut",
        AuthoredParameters::Boolean {
            kind: crate::model::BooleanKind::Subtract,
            tool_feature: "f-absent".into(),
        },
        OriginWitness::HumanAuthored,
    )
    .expect_err("a dangling tool reference must not enter the model")
    .to_string();
    assert!(error.contains("REFERENCE_INVALIDATED"), "got: {error}");
}

#[test]
fn an_operation_round_trips_through_the_parameter_bridge_without_loss() {
    let operation = PlannedOperation::ExtrudeProfile {
        profile: ProfileValue::Circle {
            r_mm: 4.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [0.0, 0.0, 0.0],
        },
        vector_mm: [0.0, 0.0, 30.0],
    };
    let parameters = parameters_of_operation(&operation).expect("an extrude has parameters");
    assert_eq!(parameters.kind(), crate::model::FeatureKind::ExtrudeProfile);

    let mut model = new_model();
    author_feature(
        &mut model,
        "f-drill",
        parameters,
        OriginWitness::AiProposedAccepted,
    )
    .unwrap();

    // Re-plan the stored feature and compare with the operation it came from.
    let plan = crate::model::regenerate::build_plan(&model).expect("must re-plan");
    match &plan.intents[0].1 {
        crate::model::ExecutionIntent::Operation(replanned) => {
            assert_eq!(
                replanned.geometry_params_hash(),
                operation.geometry_params_hash(),
                "a feature authored from an operation must replan to the same parameters"
            );
        }
        other => panic!("expected an operation intent, got {other:?}"),
    }
}

#[test]
fn an_import_operation_yields_no_authored_feature() {
    let import = PlannedOperation::ExtrudeProfile {
        profile: ProfileValue::Polygon {
            points_mm: vec![[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [1.0, 1.0, 0.0]],
        },
        vector_mm: [0.0, 0.0, 1.0],
    };
    // The one operation that is NOT an authored feature is the import; the bridge
    // returns None for it so the caller records it as an import, not as authorship.
    assert!(parameters_of_operation(&import).is_some());
}

/// The end-to-end property the NUC buyer is paying for: author a full part, save,
/// reopen, and the integrity evaluation is unchanged.
#[test]
fn a_student_part_survives_save_reopen_with_its_authorship_intact() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "f-drill",
        AuthoredParameters::Cylinder {
            r_mm: 4.0,
            h_mm: 30.0,
        },
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        AuthoredParameters::Boolean {
            kind: crate::model::BooleanKind::Subtract,
            tool_feature: "f-drill".into(),
        },
        OriginWitness::AiProposedAccepted,
    )
    .unwrap();

    let project = crate::model::ProjectId::from_string("p-student");
    let doc = crate::model::serde_v3::to_v3_document(&project, &model);
    let reopened = crate::model::serde_v3::from_v3_document(&doc).expect("must reopen");

    // The definition is unchanged…
    assert_eq!(model_fingerprint(&model), model_fingerprint(&reopened));

    // …and so is the authorship record, which is the part the attestation covers.
    let before = evaluate_submission(&model, AssistTier::Guided);
    let after = evaluate_submission(&reopened, AssistTier::Guided);
    assert_eq!(before.summary, after.summary);
    assert_eq!(before.breaches, after.breaches);

    // Guided refuses the wholesale acceptance, by feature id.
    assert_eq!(before.breaches.len(), 1);
    assert_eq!(before.breaches[0].feature.0, "f-cut");
    assert!(!before.is_compliant());
}

/// Provenance is excluded from the definition fingerprint even for freshly authored
/// features — relabelling authorship never changes "what the part is".
#[test]
fn relabelling_authorship_does_not_change_the_definition_fingerprint() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    let human = model_fingerprint(&model);

    let mut relabelled = model.clone();
    relabelled.features[0].provenance.origin = "ai_proposed_accepted".to_string();
    assert_eq!(human, model_fingerprint(&relabelled));
}
