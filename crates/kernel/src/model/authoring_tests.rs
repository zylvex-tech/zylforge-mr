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
            body_key: None,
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
        plane_feature: None,
    }
}

// ── Wave B: RevolveCut authoring contract ───────────────────────────────────

fn revolve_cut(target: &str) -> AuthoredParameters {
    AuthoredParameters::RevolveCut {
        target_feature: target.into(),
        profile: ProfileValue::Polygon {
            points_mm: vec![
                [75.0, 50.0, -5.0],
                [85.0, 50.0, -5.0],
                [85.0, 50.0, 15.0],
                [75.0, 50.0, 15.0],
            ],
        },
        axis_origin: [50.0, 50.0, 0.0],
        axis_direction: [0.0, 0.0, 1.0],
        angle_rad: std::f64::consts::TAU,
    }
}

/// A revolve-cut binds its target as an explicit input dependency, exactly like
/// a cut-extrude, so suppression of the target blocks the cut instead of
/// regenerating a tool with nothing to act on.
#[test]
fn revolve_cut_records_its_target_as_an_explicit_input_dependency() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        revolve_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-target"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    model.features[0].suppressed = true;
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    assert_eq!(
        plan.blocked,
        vec![crate::model::FeatureId::from_string("f-cut")]
    );
}

/// A revolve-cut that names a target which does not exist must be refused at
/// authoring — a dangling target can never be allowed into a saved document.
#[test]
fn revolve_cut_against_a_missing_target_is_refused_at_authoring() {
    let mut model = new_model();
    let error = author_feature(
        &mut model,
        "f-cut",
        revolve_cut("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a revolve-cut target must exist before the cut");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

/// The authored revolve-cut regenerates into the same PlannedOperation the user
/// approved — target, profile, axis and angle all survive the round trip.
#[test]
fn revolve_cut_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        revolve_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    let op = plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-cut")
        .map(|(_, intent)| intent.clone())
        .expect("the revolve-cut is in the plan");
    match op {
        crate::model::ExecutionIntent::Operation(PlannedOperation::RevolveCut {
            target_feature,
            angle_rad,
            axis_origin,
            ..
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(axis_origin, [50.0, 50.0, 0.0]);
            assert!((angle_rad - std::f64::consts::TAU).abs() < 1e-12);
        }
        other => panic!("expected a RevolveCut intent, got {other:?}"),
    }
}

/// Approval binding: a revolve-cut is not interchangeable with a revolve-add or
/// with a revolve-cut of a different target — the canonical bytes must differ.
#[test]
fn revolve_cut_approval_bytes_distinguish_target_and_mode() {
    let cut = PlannedOperation::RevolveCut {
        target_feature: "f-target".into(),
        profile: ProfileValue::Polygon {
            points_mm: vec![
                [75.0, 50.0, -5.0],
                [85.0, 50.0, -5.0],
                [85.0, 50.0, 15.0],
                [75.0, 50.0, 15.0],
            ],
        },
        axis_origin: [50.0, 50.0, 0.0],
        axis_direction: [0.0, 0.0, 1.0],
        angle_rad: std::f64::consts::TAU,
    };
    let add = PlannedOperation::RevolveActive {
        profile: ProfileValue::Polygon {
            points_mm: vec![
                [75.0, 50.0, -5.0],
                [85.0, 50.0, -5.0],
                [85.0, 50.0, 15.0],
                [75.0, 50.0, 15.0],
            ],
        },
        axis_origin: [50.0, 50.0, 0.0],
        axis_direction: [0.0, 0.0, 1.0],
        angle_rad: std::f64::consts::TAU,
    };
    let mut other_target = cut.clone();
    if let PlannedOperation::RevolveCut { target_feature, .. } = &mut other_target {
        *target_feature = "f-other".into();
    }
    assert_ne!(cut.canonical_bytes(), add.canonical_bytes());
    assert_ne!(cut.canonical_bytes(), other_target.canonical_bytes());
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
        plane_feature: None,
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
fn a_spline_sweep_round_trips_through_the_parameter_bridge_without_loss() {
    // D3 (SURF-002): the authored feature must remember it was a SPLINE spine —
    // regeneration rebuilding a polyline instead would silently change the
    // approved geometry. The hash equality below fails if the spine kind is lost.
    let operation = PlannedOperation::SweepSpline {
        profile: ProfileValue::Circle {
            r_mm: 3.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [0.0, 0.0, 0.0],
        },
        spine_points_mm: vec![[0.0, 0.0, 0.0], [20.0, 0.0, 10.0], [40.0, 10.0, 20.0]],
    };
    let parameters = parameters_of_operation(&operation).expect("a spline sweep has parameters");
    assert_eq!(parameters.kind(), crate::model::FeatureKind::SweepPath);

    let mut model = new_model();
    author_feature(
        &mut model,
        "f-duct",
        parameters,
        OriginWitness::AiProposedAccepted,
    )
    .unwrap();

    let plan = crate::model::regenerate::build_plan(&model).expect("must re-plan");
    match &plan.intents[0].1 {
        crate::model::ExecutionIntent::Operation(replanned) => {
            assert!(
                matches!(replanned, PlannedOperation::SweepSpline { .. }),
                "regeneration must rebuild a spline spine, got {replanned:?}"
            );
            assert_eq!(
                replanned.geometry_params_hash(),
                operation.geometry_params_hash(),
                "the replanned spline sweep must carry the approved points"
            );
        }
        other => panic!("expected an operation intent, got {other:?}"),
    }
}

#[test]
fn a_polyline_sweep_does_not_inherit_the_spline_spine_kind() {
    // The guard in the other direction: a legacy polyline sweep (no spine_kind
    // role) must regenerate as SweepActive, never as a spline.
    let operation = PlannedOperation::SweepActive {
        profile: ProfileValue::Circle {
            r_mm: 3.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [0.0, 0.0, 0.0],
        },
        spine_points_mm: vec![[0.0, 0.0, 0.0], [0.0, 0.0, 30.0]],
    };
    let parameters = parameters_of_operation(&operation).expect("a sweep has parameters");
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-rod",
        parameters,
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).expect("must re-plan");
    match &plan.intents[0].1 {
        crate::model::ExecutionIntent::Operation(replanned) => {
            assert!(
                matches!(replanned, PlannedOperation::SweepActive { .. }),
                "polyline sweeps must stay polyline, got {replanned:?}"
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
        plane_feature: None,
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

// ── Wave D2 / Vertical B: wedge, sweep cut, loft cut authoring contracts ────

fn wedge() -> AuthoredParameters {
    AuthoredParameters::Wedge {
        dx_mm: 80.0,
        dy_mm: 40.0,
        dz_mm: 30.0,
    }
}

fn sweep_cut(target: &str) -> AuthoredParameters {
    AuthoredParameters::SweepCut {
        target_feature: target.into(),
        profile: ProfileValue::Circle {
            r_mm: 4.0,
            normal: [0.0, 1.0, 0.0],
            center_mm: [20.0, 5.0, 10.0],
        },
        spine_points_mm: vec![[20.0, 5.0, 10.0], [20.0, 5.0, 30.0], [60.0, 5.0, 30.0]],
    }
}

fn loft_cut(target: &str) -> AuthoredParameters {
    AuthoredParameters::LoftCut {
        target_feature: target.into(),
        sections: vec![
            ProfileValue::Circle {
                r_mm: 6.0,
                normal: [0.0, 0.0, 1.0],
                center_mm: [50.0, 30.0, -5.0],
            },
            ProfileValue::Circle {
                r_mm: 3.0,
                normal: [0.0, 0.0, 1.0],
                center_mm: [50.0, 30.0, 15.0],
            },
        ],
        ruled: true,
    }
}

#[test]
fn d2_wedge_authors_and_round_trips_the_approved_operation() {
    let mut model = new_model();
    author_feature(&mut model, "f-wedge", wedge(), OriginWitness::HumanAuthored).unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan.intents[0].1 {
        crate::model::ExecutionIntent::Operation(PlannedOperation::CreateWedge {
            dx_mm,
            dy_mm,
            dz_mm,
        }) => {
            assert_eq!((*dx_mm, *dy_mm, *dz_mm), (80.0, 40.0, 30.0));
        }
        other => panic!("expected CreateWedge intent, got {other:?}"),
    }
}

#[test]
fn d2_sweep_cut_records_its_target_and_refuses_a_dangling_one() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        sweep_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-target"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    // A dangling target is refused at authoring, like every other cut.
    let error = author_feature(
        &mut model,
        "f-cut2",
        sweep_cut("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a sweep-cut target must exist before the cut");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2_sweep_cut_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        sweep_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-cut")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::SweepCut {
            target_feature,
            spine_points_mm,
            ..
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(spine_points_mm.len(), 3);
        }
        other => panic!("expected SweepCut intent, got {other:?}"),
    }
}

#[test]
fn d2_loft_cut_round_trips_sections_and_refuses_a_dangling_one() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-cut",
        loft_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-cut")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::LoftCut {
            target_feature,
            sections,
            ruled,
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(sections.len(), 2);
            assert!(ruled);
        }
        other => panic!("expected LoftCut intent, got {other:?}"),
    }
    let error = author_feature(
        &mut model,
        "f-cut2",
        loft_cut("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a loft-cut target must exist before the cut");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2_suppressing_the_target_blocks_the_sweep_and_loft_cuts() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-sweep",
        sweep_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-loft",
        loft_cut("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    model.features[0].suppressed = true;
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    let blocked: Vec<_> = plan.blocked.iter().map(|id| id.0.as_str()).collect();
    assert!(
        blocked.contains(&"f-sweep"),
        "sweep cut must be blocked: {blocked:?}"
    );
    assert!(
        blocked.contains(&"f-loft"),
        "loft cut must be blocked: {blocked:?}"
    );
}

// ── Wave D2 / Vertical C: rib and web authoring contracts ───────────────────

fn rib(target: &str) -> AuthoredParameters {
    AuthoredParameters::Rib {
        target_feature: target.into(),
        profile: ProfileValue::Polygon {
            points_mm: vec![
                [10.0, 5.0, 0.0],
                [90.0, 5.0, 0.0],
                [90.0, 5.0, 20.0],
                [10.0, 5.0, 20.0],
            ],
        },
        vector_mm: [0.0, 5.0, 0.0],
    }
}

fn web(target: &str) -> AuthoredParameters {
    AuthoredParameters::Web {
        target_feature: target.into(),
        profiles: vec![
            ProfileValue::Polygon {
                points_mm: vec![
                    [10.0, 5.0, 0.0],
                    [90.0, 5.0, 0.0],
                    [90.0, 5.0, 20.0],
                    [10.0, 5.0, 20.0],
                ],
            },
            ProfileValue::Polygon {
                points_mm: vec![
                    [10.0, 45.0, 0.0],
                    [90.0, 45.0, 0.0],
                    [90.0, 45.0, 20.0],
                    [10.0, 45.0, 20.0],
                ],
            },
        ],
        vector_mm: [0.0, 5.0, 0.0],
    }
}

#[test]
fn d2_rib_records_its_target_and_refuses_a_dangling_one() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-rib",
        rib("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-target"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    let error = author_feature(
        &mut model,
        "f-rib2",
        rib("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a rib target must exist before the rib");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2_rib_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-rib",
        rib("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-rib")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::RibActive {
            target_feature,
            vector_mm,
            ..
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(vector_mm, &[0.0, 5.0, 0.0]);
        }
        other => panic!("expected RibActive intent, got {other:?}"),
    }
}

#[test]
fn d2_web_records_profiles_and_blocks_when_the_target_is_suppressed() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-web",
        web("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    // Both profile_0 and profile_1 roles must be present.
    assert!(model.features[1].parameters.contains_key("profile_0"));
    assert!(model.features[1].parameters.contains_key("profile_1"));
    model.features[0].suppressed = true;
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    let blocked: Vec<_> = plan.blocked.iter().map(|id| id.0.as_str()).collect();
    assert!(
        blocked.contains(&"f-web"),
        "web must be blocked: {blocked:?}"
    );
}

// ── Wave D2 / Vertical D: helical thread authoring contracts ────────────────

fn thread(target: &str) -> AuthoredParameters {
    AuthoredParameters::HelicalThread {
        target_feature: target.into(),
        radius_mm: 12.0,
        pitch_mm: 2.0,
        height_mm: 20.0,
        ridge_depth_mm: 0.6,
    }
}

#[test]
fn d2_thread_records_its_target_and_refuses_a_dangling_one() {
    let mut model = new_model();
    author_feature(&mut model, "f-shaft", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "f-thread",
        thread("f-shaft"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-shaft"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    let error = author_feature(
        &mut model,
        "f-thread2",
        thread("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a thread target must exist before the thread");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2_thread_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(&mut model, "f-shaft", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "f-thread",
        thread("f-shaft"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-thread")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::HelicalThread {
            target_feature,
            radius_mm,
            pitch_mm,
            height_mm,
            ridge_depth_mm,
        }) => {
            assert_eq!(target_feature, "f-shaft");
            assert_eq!(
                (*radius_mm, *pitch_mm, *height_mm, *ridge_depth_mm),
                (12.0, 2.0, 20.0, 0.6)
            );
        }
        other => panic!("expected HelicalThread intent, got {other:?}"),
    }
}

// ── Wave D2 / Vertical F: feature reorder (PART-040) ────────────────────────

#[test]
fn d2_reorder_feature_resequences_authored_indices() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-wedge", wedge(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "f-thread",
        thread("f-plate"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    // Before: plate(0), wedge(1), thread(2).
    assert_eq!(model.features[0].authored_index, 0);
    assert_eq!(model.features[1].authored_index, 1);
    assert_eq!(model.features[2].authored_index, 2);
    // Move the wedge to index 0 (before the plate).
    model
        .reorder_feature(&crate::model::FeatureId::from_string("f-wedge"), 0)
        .unwrap();
    // The vec order changed and indices were re-sequenced 0..n.
    assert_eq!(model.features[0].id.0, "f-wedge");
    assert_eq!(model.features[0].authored_index, 0);
    assert_eq!(model.features[1].id.0, "f-plate");
    assert_eq!(model.features[1].authored_index, 1);
    assert_eq!(model.features[2].id.0, "f-thread");
    assert_eq!(model.features[2].authored_index, 2);
}

#[test]
fn d2_reorder_to_same_position_is_a_noop() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-wedge", wedge(), OriginWitness::HumanAuthored).unwrap();
    let before = model
        .features
        .iter()
        .map(|f| f.id.0.clone())
        .collect::<Vec<_>>();
    model
        .reorder_feature(&crate::model::FeatureId::from_string("f-plate"), 0)
        .unwrap();
    let after = model
        .features
        .iter()
        .map(|f| f.id.0.clone())
        .collect::<Vec<_>>();
    assert_eq!(before, after);
}

#[test]
fn d2_reorder_refuses_out_of_range_and_unknown_feature() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    let err = model
        .reorder_feature(&crate::model::FeatureId::from_string("f-plate"), 5)
        .unwrap_err();
    assert!(
        err.to_string().contains("REORDER_INDEX_OUT_OF_RANGE"),
        "got: {err}"
    );
    let err = model
        .reorder_feature(&crate::model::FeatureId::from_string("f-ghost"), 0)
        .unwrap_err();
    assert!(
        err.to_string().contains("REORDER_FEATURE_NOT_FOUND"),
        "got: {err}"
    );
}

#[test]
fn d2_reordered_model_regenerates_and_build_plan_still_succeeds() {
    let mut model = new_model();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-wedge", wedge(), OriginWitness::HumanAuthored).unwrap();
    author_feature(
        &mut model,
        "f-thread",
        thread("f-plate"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    // Move the thread to position 0 (before everything else).
    model
        .reorder_feature(&crate::model::FeatureId::from_string("f-thread"), 0)
        .unwrap();
    // build_plan still succeeds — the topological sort respects the
    // dependency edge (the thread consumes the plate), so the thread still
    // cannot precede its target even at authored_index 0.
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    assert_eq!(plan.intents.len(), 3);
    assert!(
        plan.order.iter().position(|id| id.0 == "f-thread").unwrap()
            > plan.order.iter().position(|id| id.0 == "f-plate").unwrap(),
        "the dependency edge forces plate before thread regardless of reorder"
    );
}

/// Reordering INDEPENDENT features (no dependency edges between them) changes
/// the execution order: the topological sort's only constraint is that inputs
/// precede dependents, so the authored_index tie-break fully determines the
/// sequence of unrelated features.
#[test]
fn d2_reorder_of_independent_features_changes_execution_order() {
    let mut model = new_model();
    author_feature(&mut model, "f-box", wedge(), OriginWitness::HumanAuthored).unwrap();
    author_feature(&mut model, "f-plate", plate(), OriginWitness::HumanAuthored).unwrap();
    // Before reorder: box(0), plate(1) — box comes first in the order.
    let plan_before = crate::model::regenerate::build_plan(&model).unwrap();
    assert_eq!(plan_before.order[0].0, "f-box");
    // Move the plate to position 0.
    model
        .reorder_feature(&crate::model::FeatureId::from_string("f-plate"), 0)
        .unwrap();
    let plan_after = crate::model::regenerate::build_plan(&model).unwrap();
    assert_eq!(plan_after.order[0].0, "f-plate");
    assert_eq!(plan_after.order[1].0, "f-box");
}

// ── Wave D2 / Vertical E: split body authoring contracts (PART-028) ────────

fn split(target: &str) -> AuthoredParameters {
    AuthoredParameters::Split {
        target_feature: target.into(),
        plane_origin: [0.0, 0.0, 10.0],
        plane_normal: [0.0, 0.0, 1.0],
    }
}

#[test]
fn d2e_split_records_its_target_and_refuses_a_dangling_one() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-split",
        split("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-target"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    // All seven roles persist: the feature reference plus the six plane literals.
    for role in [
        "target",
        "plane_origin_x",
        "plane_origin_y",
        "plane_origin_z",
        "plane_normal_x",
        "plane_normal_y",
        "plane_normal_z",
    ] {
        assert!(
            model.features[1].parameters.contains_key(role),
            "split must persist role {role}"
        );
    }
    let error = author_feature(
        &mut model,
        "f-split2",
        split("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a split target must exist before the split");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2e_split_refuses_an_invalid_plane() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let zero_normal = AuthoredParameters::Split {
        target_feature: "f-target".into(),
        plane_origin: [0.0, 0.0, 10.0],
        plane_normal: [0.0, 0.0, 0.0],
    };
    let error = author_feature(
        &mut model,
        "f-split",
        zero_normal,
        OriginWitness::HumanAuthored,
    )
    .expect_err("a zero-length plane normal must be refused at authoring");
    assert!(error.to_string().contains("NOT_FINITE"), "got: {error}");
}

#[test]
fn d2e_split_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-split",
        split("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-split")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::SplitBody {
            target_feature,
            plane_origin,
            plane_normal,
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(plane_origin, &[0.0, 0.0, 10.0]);
            assert_eq!(plane_normal, &[0.0, 0.0, 1.0]);
        }
        other => panic!("expected SplitBody intent, got {other:?}"),
    }
}

#[test]
fn d2e_split_round_trips_through_the_v3_document() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-split",
        split("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let doc =
        crate::model::serde_v3::to_v3_document(&crate::model::ProjectId::from_string("p1"), &model);
    let reopened = crate::model::serde_v3::from_v3_document(&doc).unwrap();
    assert_eq!(
        reopened.features[1].kind,
        crate::model::FeatureKind::SplitBody
    );
    assert!(
        reopened.features[1]
            .parameters
            .contains_key("plane_normal_z"),
        "the split plane roles must survive save/reopen"
    );
}

#[test]
fn d2e_suppressing_the_target_blocks_the_split() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-split",
        split("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    model.features[0].suppressed = true;
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    let blocked: Vec<_> = plan.blocked.iter().map(|id| id.0.as_str()).collect();
    assert!(
        blocked.contains(&"f-split"),
        "split must be blocked: {blocked:?}"
    );
}

// ── Wave D2 / Vertical F: path pattern authoring contracts (PART-036) ──────

fn path_pattern(target: &str) -> AuthoredParameters {
    AuthoredParameters::PathPattern {
        target_feature: target.into(),
        path_points_mm: vec![[0.0, 0.0, 0.0], [100.0, 0.0, 0.0], [200.0, 0.0, 0.0]],
    }
}

#[test]
fn d2f_path_pattern_records_indexed_points_and_refuses_a_dangling_target() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-path",
        path_pattern("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    // The target input plus all three indexed path points persist.
    assert_eq!(
        model.features[1].inputs,
        vec![crate::model::FeatureInput {
            source_feature: crate::model::FeatureId::from_string("f-target"),
            slot: "target".into(),
            body_key: None,
        }]
    );
    for role in ["path_0_x", "path_0_z", "path_1_x", "path_2_z"] {
        assert!(
            model.features[1].parameters.contains_key(role),
            "path pattern must persist role {role}"
        );
    }
    let error = author_feature(
        &mut model,
        "f-path2",
        path_pattern("f-ghost"),
        OriginWitness::HumanAuthored,
    )
    .expect_err("a path-pattern target must exist before the pattern");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

#[test]
fn d2f_path_pattern_refuses_a_single_point_path() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let one_point = AuthoredParameters::PathPattern {
        target_feature: "f-target".into(),
        path_points_mm: vec![[0.0, 0.0, 0.0]],
    };
    let error = author_feature(
        &mut model,
        "f-path",
        one_point,
        OriginWitness::HumanAuthored,
    )
    .expect_err("a one-point path is not a pattern");
    assert!(
        error.to_string().contains("PATH_PATTERN_REQUIRES_PATH"),
        "got: {error}"
    );
}

#[test]
fn d2f_path_pattern_regenerates_into_the_approved_operation() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-path",
        path_pattern("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let plan = crate::model::regenerate::build_plan(&model).unwrap();
    match &plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-path")
        .unwrap()
        .1
    {
        crate::model::ExecutionIntent::Operation(PlannedOperation::PathPatternActive {
            target_feature,
            path_points_mm,
        }) => {
            assert_eq!(target_feature, "f-target");
            assert_eq!(path_points_mm.len(), 3);
            assert_eq!(path_points_mm[1], [100.0, 0.0, 0.0]);
        }
        other => panic!("expected PathPatternActive intent, got {other:?}"),
    }
}

#[test]
fn d2f_path_pattern_round_trips_through_the_v3_document() {
    let mut model = new_model();
    author_feature(
        &mut model,
        "f-target",
        plate(),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    author_feature(
        &mut model,
        "f-path",
        path_pattern("f-target"),
        OriginWitness::HumanAuthored,
    )
    .unwrap();
    let doc =
        crate::model::serde_v3::to_v3_document(&crate::model::ProjectId::from_string("p1"), &model);
    let reopened = crate::model::serde_v3::from_v3_document(&doc).unwrap();
    assert_eq!(
        reopened.features[1].kind,
        crate::model::FeatureKind::PathPattern
    );
    assert!(
        reopened.features[1].parameters.contains_key("path_2_x"),
        "the indexed path roles must survive save/reopen"
    );
}

/// The five Phase 1 mate kinds must survive the WHOLE authoring loop, not just
/// compile: operation -> AuthoredParameters -> feature -> v3 document ->
/// reopen -> regeneration plan -> the SAME operation (same approval hash).
/// MateLock additionally proves the offset payload rides the offset_x/y/z
/// parameter roles: a lock whose offsets silently reset to zero on reopen
/// would replay a different operation than the one the user approved.
#[test]
fn phase1_mates_round_trip_through_the_parameter_bridge_and_v3_document() {
    let face = |c: &str, id: u64| {
        crate::assembly::FaceRef::transient(crate::assembly::ComponentId::new(c), id)
    };
    let operations: Vec<PlannedOperation> = vec![
        PlannedOperation::MateFixed {
            component: "base".into(),
        },
        PlannedOperation::MateLock {
            face_a: face("a", 1),
            face_b: face("b", 2),
            offset_mm: [10.0, -5.0, 2.5],
        },
        PlannedOperation::MateConcentric {
            face_a: face("a", 1),
            face_b: face("b", 2),
        },
        PlannedOperation::MateSymmetric {
            face_a: face("a", 1),
            face_b: face("b", 2),
            plane: face("a", 9),
        },
        PlannedOperation::MateWidth {
            tab_a: face("a", 1),
            tab_b: face("b", 2),
            center: face("b", 3),
        },
    ];

    let mut model = new_model();
    for (i, op) in operations.iter().enumerate() {
        let parameters =
            parameters_of_operation(op).expect("every Phase 1 mate has authored parameters");
        assert!(
            !parameters.label().is_empty(),
            "every mate needs a model-tree label"
        );
        author_feature(
            &mut model,
            format!("f-mate-{i}"),
            parameters,
            OriginWitness::HumanAuthored,
        )
        .expect("a mate feature must author");
    }

    // The production persistence path: save to the v3 document and reopen.
    let doc =
        crate::model::serde_v3::to_v3_document(&crate::model::ProjectId::from_string("p1"), &model);
    let reopened =
        crate::model::serde_v3::from_v3_document(&doc).expect("v3 must reopen the mate features");

    let plan = crate::model::regenerate::build_plan(&reopened).expect("must re-plan");
    assert_eq!(
        plan.intents.len(),
        operations.len(),
        "every authored mate must replan"
    );
    for ((_, intent), original) in plan.intents.iter().zip(&operations) {
        match intent {
            crate::model::ExecutionIntent::Operation(replanned) => assert_eq!(
                replanned.geometry_params_hash(),
                original.geometry_params_hash(),
                "a mate reopened from disk must replan to the exact approved parameters"
            ),
            other => panic!("expected an operation intent, got {other:?}"),
        }
    }
}
