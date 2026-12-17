//! F1 acceptance tests: the runtime must represent a generalized multi-feature model
//! independently of the box/cylinder implementation, with deterministic ordering,
//! persistent IDs, reference resolution, and save/reopen equivalence.

use super::*;
use crate::model::graph::deterministic_order;
use crate::model::parameter::resolve_role;
use crate::model::regenerate::build_plan;
use crate::model::serde_v3::{from_v3_document, to_v3_document};
use serde_json::Value;
use std::collections::BTreeMap;

#[test]
fn definition_integrity_round_trip_preserves_imports_and_all_reference_states() {
    let mut model = sample_model();
    model.imports.push(ModelImport {
        id: "import-1".into(),
        path: "source.step".into(),
        fingerprint: Some(serde_json::json!({"algorithm": "sha256", "digest": "abc"})),
    });
    let mut resolved = EntityRef::generated(fid("f1"), "body", 0, "source body");
    resolved.kind = EntityRefKind::Face;
    let mut invalidated = resolved.clone();
    invalidated.invalidate("face removed");
    let mut ambiguous = resolved.clone();
    ambiguous.mark_ambiguous("two candidate faces");
    let imported = EntityRef {
        kind: EntityRefKind::Edge,
        origin: Origin::Imported {
            import: "import-1".into(),
            slot: 1,
        },
        descriptor: "edge on datum".into(),
        resolution: EntityResolution::Resolved,
    };
    model.features[1].source_refs = vec![resolved, invalidated, ambiguous, imported];
    let document = to_v3_document(&ProjectId::from_string("p"), &model);
    let reopened = from_v3_document(&document).unwrap();
    assert_eq!(reopened.imports, model.imports);
    assert_eq!(
        reopened.features[1].source_refs,
        model.features[1].source_refs
    );
    assert_eq!(model_fingerprint(&reopened), model_fingerprint(&model));
}

#[test]
fn definition_integrity_old_documents_without_reference_fields_still_open() {
    let mut document = to_v3_document(&ProjectId::from_string("p"), &sample_model());
    document.as_object_mut().unwrap().remove("imports");
    for feature in document["features"].as_array_mut().unwrap() {
        feature.as_object_mut().unwrap().remove("source_refs");
    }
    let reopened = from_v3_document(&document).unwrap();
    assert!(reopened.imports.is_empty());
    assert!(reopened.features.iter().all(|f| f.source_refs.is_empty()));
}

#[test]
fn definition_integrity_malformed_persisted_references_are_rejected() {
    let document = to_v3_document(&ProjectId::from_string("p"), &sample_model());
    for value in [serde_json::json!({}), serde_json::json!([{"kind": "face"}])] {
        let mut broken = document.clone();
        broken["features"][1]["source_refs"] = value;
        assert!(
            from_v3_document(&broken).is_err(),
            "malformed source_refs must not disappear"
        );
    }
    let mut broken = document;
    broken["imports"] = serde_json::json!({});
    assert!(from_v3_document(&broken).is_err());
}

#[test]
fn definition_integrity_reference_dependency_survives_save_and_suppression() {
    let mut model = sample_model();
    model.features.truncate(2);
    model.features[1].inputs.clear();
    model.features[1]
        .source_refs
        .push(EntityRef::generated(fid("f1"), "body", 0, "source"));
    model.features[0].authored_index = 5;
    model.features[1].authored_index = 0;
    for candidate in [
        model.clone(),
        from_v3_document(&to_v3_document(&ProjectId::from_string("p"), &model)).unwrap(),
    ] {
        assert_eq!(
            deterministic_order(&candidate).unwrap(),
            vec![fid("f1"), fid("f2")]
        );
        let mut suppressed = candidate;
        suppressed.features[0].suppressed = true;
        let plan = build_plan(&suppressed).unwrap();
        assert_eq!(plan.blocked, vec![fid("f2")]);
        assert!(plan.order.is_empty());
    }
}

#[test]
fn definition_integrity_typed_tool_dependency_orders_and_blocks_after_reopen() {
    let mut model = sample_model();
    model.features.truncate(1);
    model.features[0].authored_index = 9;
    let mut boolean = Feature::new(fid("cut"), FeatureKind::BooleanBody);
    boolean.parameters.insert(
        "kind".into(),
        ParameterValue::boolean(BooleanKind::Subtract),
    );
    boolean
        .parameters
        .insert("tool".into(), ParameterValue::feature_ref(fid("f1")));
    model.features.push(boolean);
    for mut candidate in [
        model.clone(),
        from_v3_document(&to_v3_document(&ProjectId::from_string("p"), &model)).unwrap(),
    ] {
        assert_eq!(
            deterministic_order(&candidate).unwrap(),
            vec![fid("f1"), fid("cut")]
        );
        candidate.features[0].suppressed = true;
        let plan = build_plan(&candidate).unwrap();
        assert_eq!(plan.blocked, vec![fid("cut")]);
        assert!(plan.order.is_empty());
    }
}

#[test]
fn definition_integrity_missing_and_self_dependencies_fail_visibly() {
    let mut model = sample_model();
    model.features.truncate(1);
    model.features[0]
        .parameters
        .insert("tool".into(), ParameterValue::feature_ref(fid("missing")));
    assert!(matches!(
        deterministic_order(&model),
        Err(ModelError::ReferenceInvalidated(_))
    ));
    model.features[0]
        .parameters
        .insert("tool".into(), ParameterValue::feature_ref(fid("f1")));
    assert!(matches!(
        deterministic_order(&model),
        Err(ModelError::DependencyCycle(_))
    ));
}

fn fid(s: &str) -> FeatureId {
    FeatureId::from_string(s.to_string())
}
fn pid(s: &str) -> ParameterId {
    ParameterId::from_string(s.to_string())
}

/// A generalized model: import + box + cylinder + translate, with a parameter alias.
fn sample_model() -> Model {
    let mut model = Model::new(ModelId::from_string("model-1"));

    // Model-level parameters, including an alias.
    model.parameters.push(Parameter {
        id: pid("p_len"),
        name: "length".into(),
        unit: "mm".into(),
        value: ParameterValue::literal(120.0),
    });
    model.parameters.push(Parameter {
        id: pid("p_alias"),
        name: "half".into(),
        unit: "mm".into(),
        value: ParameterValue::alias(pid("p_len")),
    });

    // f1: import step (source).
    let mut f1 = Feature::new(
        fid("f1"),
        FeatureKind::ImportStep {
            path: "m:/h.stp".into(),
        },
    );
    f1.authored_index = 0;

    // f2: box, uses an aliased parameter for dx.
    let mut f2 = Feature::new(fid("f2"), FeatureKind::PrimitiveBox);
    f2.authored_index = 1;
    let mut p2 = BTreeMap::new();
    p2.insert("dx_mm".into(), ParameterValue::alias(pid("p_alias")));
    p2.insert("dy_mm".into(), ParameterValue::literal(60.0));
    p2.insert("dz_mm".into(), ParameterValue::literal(20.0));
    f2.parameters = p2;
    f2.inputs.push(crate::model::FeatureInput {
        source_feature: fid("f1"),
        slot: "body".into(),
        body_key: None,
    });

    // f3: cylinder, depends on f2.
    let mut f3 = Feature::new(fid("f3"), FeatureKind::PrimitiveCylinder);
    f3.authored_index = 2;
    let mut p3 = BTreeMap::new();
    p3.insert("r_mm".into(), ParameterValue::literal(10.0));
    p3.insert("h_mm".into(), ParameterValue::literal(40.0));
    f3.parameters = p3;
    f3.inputs.push(crate::model::FeatureInput {
        source_feature: fid("f2"),
        slot: "body".into(),
        body_key: None,
    });

    // f4: translate, depends on f3.
    let mut f4 = Feature::new(fid("f4"), FeatureKind::TranslateBody);
    f4.authored_index = 3;
    let mut p4 = BTreeMap::new();
    p4.insert("dx_mm".into(), ParameterValue::literal(0.0));
    p4.insert("dy_mm".into(), ParameterValue::literal(0.0));
    p4.insert("dz_mm".into(), ParameterValue::literal(100.0));
    f4.parameters = p4;
    f4.inputs.push(crate::model::FeatureInput {
        source_feature: fid("f3"),
        slot: "body".into(),
        body_key: None,
    });

    model.features.push(f1);
    model.features.push(f2);
    model.features.push(f3);
    model.features.push(f4);
    model
}

#[test]
fn f1_multi_feature_model_creation() {
    let model = sample_model();
    assert_eq!(model.features.len(), 4);
    // Generalized: kinds are kernel primitives, not products.
    assert!(matches!(model.features[1].kind, FeatureKind::PrimitiveBox));
    assert!(matches!(
        model.features[2].kind,
        FeatureKind::PrimitiveCylinder
    ));
}

#[test]
fn f1_deterministic_regeneration_order() {
    let model = sample_model();
    let a = deterministic_order(&model).unwrap();
    let b = deterministic_order(&model).unwrap();
    assert_eq!(a, b, "order must be reproducible");
    // f1 (import) has no dependencies and lowest authored_index → first.
    assert_eq!(a[0], fid("f1"));
    assert_eq!(a, vec![fid("f1"), fid("f2"), fid("f3"), fid("f4")]);
}

#[test]
fn f1_persistent_feature_ids_survive_round_trip() {
    let model = sample_model();
    let doc = to_v3_document(&ProjectId::from_string("proj-1"), &model);
    let text = serde_json::to_string(&doc).unwrap();
    let back: Value = serde_json::from_str(&text).unwrap();
    let restored = from_v3_document(&back).unwrap();
    // IDs preserved exactly.
    let ids: Vec<_> = restored.features.iter().map(|f| f.id.clone()).collect();
    assert_eq!(ids, vec![fid("f1"), fid("f2"), fid("f3"), fid("f4")]);
}

#[test]
fn f1_save_reopen_equivalence() {
    let model = sample_model();
    let fp_before = model_fingerprint(&model);
    let doc = to_v3_document(&ProjectId::from_string("proj-1"), &model);
    let text = serde_json::to_string(&doc).unwrap();
    let back: Value = serde_json::from_str(&text).unwrap();
    let restored = from_v3_document(&back).unwrap();
    let fp_after = model_fingerprint(&restored);
    assert_eq!(fp_before, fp_after, "fingerprint stable across save/reopen");
    // Definition-equivalent canonical forms match byte-for-byte.
    assert_eq!(
        model_definition_canonical(&model),
        model_definition_canonical(&restored)
    );
}

#[test]
fn f1_parameter_alias_resolution() {
    let model = sample_model();
    // f2.dx_mm aliases p_alias -> p_len = 120.0
    let f2 = model.features.iter().find(|f| f.id == fid("f2")).unwrap();
    let dx = resolve_role(&model, &f2.id, &f2.parameters, "dx_mm").unwrap();
    assert_eq!(dx, 120.0);
}

#[test]
fn f1_alias_cycle_rejected() {
    let mut model = Model::new(ModelId::from_string("m"));
    model.parameters.push(Parameter {
        id: pid("a"),
        name: "a".into(),
        unit: "mm".into(),
        value: ParameterValue::alias(pid("b")),
    });
    model.parameters.push(Parameter {
        id: pid("b"),
        name: "b".into(),
        unit: "mm".into(),
        value: ParameterValue::alias(pid("a")),
    });
    let err = resolve_parameter(&model, &ParameterValue::alias(pid("a"))).unwrap_err();
    assert!(matches!(err, ModelError::AliasCycle(_)));
}

#[test]
fn f1_nonfinite_parameter_rejected() {
    let model = Model::new(ModelId::from_string("m"));
    let err = resolve_parameter(&model, &ParameterValue::literal(f64::NAN)).unwrap_err();
    assert!(matches!(err, ModelError::NotFinite));
    let err2 = resolve_parameter(&model, &ParameterValue::literal(f64::INFINITY)).unwrap_err();
    assert!(matches!(err2, ModelError::NotFinite));
}

#[test]
fn f1_dependency_cycle_detected() {
    let mut model = Model::new(ModelId::from_string("m"));
    let mut a = Feature::new(fid("a"), FeatureKind::PrimitiveBox);
    a.authored_index = 0;
    a.inputs.push(crate::model::FeatureInput {
        source_feature: fid("b"),
        slot: "x".into(),
        body_key: None,
    });
    let mut b = Feature::new(fid("b"), FeatureKind::PrimitiveBox);
    b.authored_index = 1;
    b.inputs.push(crate::model::FeatureInput {
        source_feature: fid("a"),
        slot: "x".into(),
        body_key: None,
    });
    model.features.push(a);
    model.features.push(b);
    assert!(deterministic_order(&model).is_err());
}

#[test]
fn f1_suppression_excludes_and_blocks() {
    let mut model = sample_model();
    // Suppress f2; f3 and f4 depend on it (transitively) and must be blocked.
    model
        .features
        .iter_mut()
        .find(|f| f.id == fid("f2"))
        .unwrap()
        .suppressed = true;
    let plan = build_plan(&model).unwrap();
    assert!(plan.order.contains(&fid("f1")));
    assert!(!plan.order.contains(&fid("f2")));
    // f3 and f4 are blocked (depend on suppressed f2).
    assert!(plan.blocked.contains(&fid("f3")));
    assert!(plan.blocked.contains(&fid("f4")));
    assert!(!plan
        .intents
        .iter()
        .any(|(id, _)| *id == fid("f3") || *id == fid("f4")));
}

#[test]
fn f1_regeneration_plan_builds_ordered_intents() {
    let model = sample_model();
    let plan = build_plan(&model).unwrap();
    assert_eq!(plan.order, vec![fid("f1"), fid("f2"), fid("f3"), fid("f4")]);
    // Four intents, first is an import, rest are operations.
    assert_eq!(plan.intents.len(), 4);
    assert!(matches!(
        plan.intents[0].1,
        crate::model::regenerate::ExecutionIntent::ImportStep { .. }
    ));
    // f2 resolves dx_mm via alias to 120.0.
    if let crate::model::regenerate::ExecutionIntent::Operation(
        crate::plan::PlannedOperation::CreateBox { dx_mm, .. },
    ) = &plan.intents[1].1
    {
        assert_eq!(*dx_mm, 120.0);
    } else {
        panic!("f2 must be a box operation");
    }
}

#[test]
fn f1_entity_ref_resolution_visibility() {
    // A reference that points at a removed feature must resolve to Invalidated, not
    // silently disappear.
    let mut r = EntityRef::generated(fid("f2"), "body", 0, "body-0");
    r.invalidate("source feature f2 no longer present");
    assert!(matches!(r.resolution, EntityResolution::Invalidated { .. }));
    let mut r2 = EntityRef::generated(fid("f2"), "body", 0, "body-0");
    r2.mark_ambiguous("two candidates match descriptor");
    assert!(matches!(r2.resolution, EntityResolution::Ambiguous { .. }));
}

/// The feature-kind set must stay generic: kernel primitives and kernel
/// operations only, never a product. This is asserted over the REAL enum rather
/// than a hand-written list, so a product-specific kind cannot be added without
/// tripping it.
#[test]
fn f1_no_product_specific_feature_kinds() {
    let serialized: Vec<String> = FeatureKind::all()
        .iter()
        .map(|k| {
            serde_json::to_value(k).unwrap()["kind"]
                .as_str()
                .unwrap()
                .to_string()
        })
        .collect();

    for forbidden in [
        "gearbox", "motor", "pump", "bracket", "flange", "gear", "shaft", "demo",
    ] {
        assert!(
            !serialized.iter().any(|k| k.contains(forbidden)),
            "feature kinds must not name a product; found {forbidden:?} in {serialized:?}"
        );
    }
}

/// Every feature kind that claims a session operation must name one the worker
/// actually advertises. A kind pointing at an unimplemented op would be a promise
/// stored in a data structure.
#[test]
fn every_feature_kind_maps_to_an_advertised_worker_operation() {
    let advertised = crate::geometry::protocol::supported_capabilities();
    for kind in FeatureKind::all() {
        match kind.session_op() {
            // Import is a file read, not a session op. Work planes and work axes
            // are reference geometry (no geometry produced). Draft angle is
            // resolved by the kernel's own BRep path. A cut-extrude and its
            // rotational counterpart the revolve-cut are COMPOUND kernel
            // sequences — profile tool, then boolean against the named target —
            // so they deliberately name no single worker RPC.
            None => assert!(
                matches!(
                    kind,
                    FeatureKind::ImportStep { .. }
                        | FeatureKind::DraftAngle
                        | FeatureKind::WorkPlane
                        | FeatureKind::WorkAxis
                        |                     FeatureKind::CutExtrude
                        | FeatureKind::RevolveCutPath
                        // Assembly kinds are applied by the assembly kernel
                        // against `AssemblyModel`; they are recorded here for
                        // the feature tree and never dispatch a worker RPC.
                        | FeatureKind::InsertComponent { .. }
                        | FeatureKind::MateCoincident { .. }
                        | FeatureKind::MateParallel { .. }
                        | FeatureKind::MatePerpendicular { .. }
                        | FeatureKind::MateDistance { .. }
                        | FeatureKind::MateAngle { .. }
                        | FeatureKind::MateFixed { .. }
                        | FeatureKind::MateLock { .. }
                        | FeatureKind::MateConcentric { .. }
                        | FeatureKind::MateSymmetric { .. }
                        | FeatureKind::MateWidth { .. }
                ),
                "only import_step, draft_angle, work_plane, work_axis, cut_extrude, \
                 revolve_cut_path, and the assembly kinds may have no session \
                 operation, got {kind:?}"
            ),
            Some(op) => assert!(
                advertised.iter().any(|c| c == op),
                "feature kind {kind:?} names operation {op:?}, which the worker does not advertise: {advertised:?}"
            ),
        }
    }
}

/// Every kind must survive the v3 document round trip, or a saved model silently
/// loses features on reopen.
#[test]
fn every_feature_kind_round_trips_through_the_v3_document() {
    let project = ProjectId::from_string("p-kinds");
    for kind in FeatureKind::all() {
        let mut model = Model::new(ModelId::from_string("m-kinds"));
        model
            .features
            .push(Feature::new(FeatureId::from_string("f-1"), kind.clone()));

        let doc = to_v3_document(&project, &model);
        let restored = from_v3_document(&doc).expect("a v3 document must deserialize");

        assert_eq!(
            restored.features[0].kind, kind,
            "feature kind must survive save/reopen unchanged"
        );
    }
}

#[test]
fn assembly_mate_identity_survives_the_v3_document() {
    let face = |component: &str, face_id: u64, normal: [f64; 3]| crate::assembly::FaceRef {
        component: crate::assembly::ComponentId::new(component),
        face_id,
        face_key: Some(format!("{component}-{face_id}")),
        normal: Some(normal),
    };
    let kinds = vec![
        FeatureKind::InsertComponent {
            feature_id: "f-body".into(),
        },
        FeatureKind::MateDistance {
            face_a: face("a", 3, [0.0, 0.0, 1.0]),
            face_b: face("b", 9, [1.0, 0.0, 0.0]),
            distance_mm: 12.5,
        },
        FeatureKind::MateAngle {
            face_a: face("a", 4, [0.0, 1.0, 0.0]),
            face_b: face("b", 10, [0.0, 0.0, -1.0]),
            angle_rad: 0.75,
        },
    ];

    let project = ProjectId::from_string("p-mates");
    let mut model = Model::new(ModelId::from_string("m-mates"));
    for (index, kind) in kinds.iter().enumerate() {
        model.features.push(Feature::new(
            FeatureId::from_string(format!("f-{index}")),
            kind.clone(),
        ));
    }

    let doc = to_v3_document(&project, &model);
    let restored =
        from_v3_document(&doc).expect("a v3 document with assembly features must deserialize");

    // Compares faces, normals and distances: a reopened mate must point at the
    // same two faces, not at whatever the feature id happened to be.
    assert_eq!(
        restored
            .features
            .iter()
            .map(|feature| feature.kind.clone())
            .collect::<Vec<_>>(),
        kinds
    );
}

// ---------------------------------------------------------------------------
// The document loop: a modelled part must survive save → reopen → re-plan.
//
// This is the test that separates "we have modelling operations" from "we have a
// parametric model". Everything else in the modelling work is a prerequisite for
// it. A drilled, filleted plate is authored as five features, written to a v3
// document, read back, and re-planned — and the resulting operations, the model
// fingerprint, and the approval parameter hashes must all be identical.
// ---------------------------------------------------------------------------

use crate::model::{BooleanKind, EdgeSetValue, ProfileValue};
use crate::plan::PlannedOperation;

/// Author the part: extrude a 100×60 plate 10 mm, drill it with a cylinder, cut,
/// then round the top rim.
fn drilled_and_filleted_plate() -> Model {
    let mut model = Model::new(ModelId::from_string("m-plate"));

    let mut plate = Feature::new(
        FeatureId::from_string("f-plate"),
        FeatureKind::ExtrudeProfile,
    );
    plate.authored_index = 0;
    plate.parameters.insert(
        "profile".into(),
        ParameterValue::profile(ProfileValue::Polygon {
            points_mm: vec![
                [0.0, 0.0, 0.0],
                [100.0, 0.0, 0.0],
                [100.0, 60.0, 0.0],
                [0.0, 60.0, 0.0],
            ],
        }),
    );
    plate
        .parameters
        .insert("dx_mm".into(), ParameterValue::literal(0.0));
    plate
        .parameters
        .insert("dy_mm".into(), ParameterValue::literal(0.0));
    plate
        .parameters
        .insert("dz_mm".into(), ParameterValue::literal(10.0));

    let mut drill = Feature::new(
        FeatureId::from_string("f-drill"),
        FeatureKind::PrimitiveCylinder,
    );
    drill.authored_index = 1;
    drill
        .parameters
        .insert("r_mm".into(), ParameterValue::literal(4.0));
    drill
        .parameters
        .insert("h_mm".into(), ParameterValue::literal(30.0));

    let mut cut = Feature::new(FeatureId::from_string("f-cut"), FeatureKind::BooleanBody);
    cut.authored_index = 2;
    cut.parameters.insert(
        "kind".into(),
        ParameterValue::boolean(BooleanKind::Subtract),
    );
    cut.parameters.insert(
        "tool".into(),
        ParameterValue::feature_ref(FeatureId::from_string("f-drill")),
    );

    let mut rim = Feature::new(FeatureId::from_string("f-rim"), FeatureKind::FilletEdges);
    rim.authored_index = 3;
    rim.parameters
        .insert("radius_mm".into(), ParameterValue::literal(2.0));
    rim.parameters.insert(
        "edges".into(),
        ParameterValue::edge_set(EdgeSetValue::AtZ {
            z_mm: 10.0,
            tol_mm: 1e-6,
        }),
    );

    model.features = vec![plate, drill, cut, rim];
    model
}

#[test]
fn a_modelled_part_survives_save_reopen_and_replan() {
    let authored = drilled_and_filleted_plate();
    let project = ProjectId::from_string("p-plate");

    // Plan it as authored.
    let before = build_plan(&authored).expect("the authored part must plan");
    assert_eq!(
        before.order.len(),
        4,
        "all four features must be executable"
    );
    assert!(before.blocked.is_empty());

    // Save → reopen.
    let doc = to_v3_document(&project, &authored);
    let reopened = from_v3_document(&doc).expect("the document must reopen");

    // The definition fingerprint must be identical, or "saved model" means nothing.
    assert_eq!(
        model_fingerprint(&authored),
        model_fingerprint(&reopened),
        "the model fingerprint must survive save/reopen"
    );

    // Re-plan from the reopened document and compare operation-for-operation.
    let after = build_plan(&reopened).expect("the reopened part must plan");
    assert_eq!(before.intents.len(), after.intents.len());
    for ((id_a, intent_a), (id_b, intent_b)) in before.intents.iter().zip(after.intents.iter()) {
        assert_eq!(id_a, id_b, "feature order must be deterministic");
        match (intent_a, intent_b) {
            (ExecutionIntent::Operation(a), ExecutionIntent::Operation(b)) => {
                assert_eq!(a, b, "the planned operation must be identical after reopen");
                // The approval parameter hash is what a token binds. If it differs,
                // an approval granted before saving would not authorize the
                // reopened plan — silent re-approval churn.
                assert_eq!(
                    a.geometry_params_hash(),
                    b.geometry_params_hash(),
                    "the approval parameter hash must survive save/reopen"
                );
            }
            (a, b) => panic!("intent kind changed across reopen: {a:?} vs {b:?}"),
        }
    }
}

#[test]
fn the_replanned_part_carries_the_authored_geometry() {
    let model = drilled_and_filleted_plate();
    let plan = build_plan(&model).expect("plan");
    let ops: Vec<&PlannedOperation> = plan
        .intents
        .iter()
        .filter_map(|(_, i)| match i {
            ExecutionIntent::Operation(op) => Some(op),
            _ => None,
        })
        .collect();

    assert!(matches!(
        ops[0],
        PlannedOperation::ExtrudeProfile { vector_mm, .. } if vector_mm[2] == 10.0
    ));
    assert!(matches!(
        ops[1],
        PlannedOperation::CreateCylinder { r_mm, h_mm } if *r_mm == 4.0 && *h_mm == 30.0
    ));
    assert!(matches!(
        ops[2],
        PlannedOperation::BooleanActive { kind: BooleanKind::Subtract, tool_feature }
            if tool_feature == "f-drill"
    ));
    assert!(matches!(
        ops[3],
        PlannedOperation::FilletActive { radius_mm, edges: EdgeSetValue::AtZ { z_mm, .. } }
            if *radius_mm == 2.0 && *z_mm == 10.0
    ));
}

/// A boolean naming a tool feature that does not exist is an invalidated
/// reference, reported by name — never a silently skipped cut.
#[test]
fn a_dangling_tool_reference_fails_by_name() {
    let mut model = drilled_and_filleted_plate();
    model.features.retain(|f| f.id.0 != "f-drill");
    let error = build_plan(&model)
        .expect_err("a cut whose tool body is gone must not plan")
        .to_string();
    assert!(
        error.contains("REFERENCE_INVALIDATED") && error.contains("f-drill"),
        "the error must name the missing tool: {error}"
    );
}

/// A role bound to the wrong value kind must report the type mismatch, not fail
/// somewhere deep inside scalar resolution.
#[test]
fn a_mistyped_parameter_role_reports_the_mismatch() {
    let mut model = drilled_and_filleted_plate();
    let rim = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-rim")
        .unwrap();
    // Bind "edges" to a number instead of an edge set.
    rim.parameters
        .insert("edges".into(), ParameterValue::literal(3.0));

    let error = build_plan(&model)
        .expect_err("a mistyped role must not plan")
        .to_string();
    assert!(
        error.contains("edge_set") && error.contains("literal"),
        "the error must name both the expected and actual kinds: {error}"
    );
}

/// An impossible profile must be rejected when the document is READ, not silently
/// carried until someone tries to regenerate it.
#[test]
fn a_document_carrying_an_invalid_profile_is_rejected_on_open() {
    let mut doc = to_v3_document(&ProjectId::from_string("p"), &drilled_and_filleted_plate());
    // Corrupt the plate's profile down to two points — not a face.
    doc["features"][0]["parameters"]["profile"]["value"]["points_mm"] =
        serde_json::json!([[0.0, 0.0, 0.0], [1.0, 0.0, 0.0]]);

    let error = from_v3_document(&doc)
        .expect_err("a two-point polygon must be refused at open")
        .to_string();
    assert!(
        error.contains("PROFILE_POINT_COUNT"),
        "the error must name the profile defect: {error}"
    );
}

// ===========================================================================
// Regeneration orchestration tests (P1-A)
// ===========================================================================

use crate::approval::ApprovalAuthority;
use crate::model::regenerate::regenerate_model;

/// TEST A — native v3 dependent-operation regeneration.
///
/// Construct a model with CreateBox → TranslateActive, round-trip through v3
/// serialization, and regenerate from scratch. Assert real measured geometry.
#[test]
fn regeneration_v3_box_translate_preserves_geometry() {
    let mut model = Model::new(ModelId::from_string("m-regen-box"));

    // Feature 1: CreateBox 100×50×30
    let mut box_f = Feature::new(fid("f-box"), FeatureKind::PrimitiveBox);
    box_f.authored_index = 0;
    box_f
        .parameters
        .insert("dx_mm".into(), ParameterValue::literal(100.0));
    box_f
        .parameters
        .insert("dy_mm".into(), ParameterValue::literal(50.0));
    box_f
        .parameters
        .insert("dz_mm".into(), ParameterValue::literal(30.0));

    // Feature 2: TranslateActive (0, 25, 0) — shifts center Y by +25
    let mut tx = Feature::new(fid("f-tx"), FeatureKind::TranslateBody);
    tx.authored_index = 1;
    tx.parameters
        .insert("dx_mm".into(), ParameterValue::literal(0.0));
    tx.parameters
        .insert("dy_mm".into(), ParameterValue::literal(25.0));
    tx.parameters
        .insert("dz_mm".into(), ParameterValue::literal(0.0));
    tx.inputs.push(crate::model::FeatureInput {
        source_feature: fid("f-box"),
        slot: "body".into(),
        body_key: None,
    });

    model.features = vec![box_f, tx];

    // Round-trip through v3 serialization.
    let project = ProjectId::from_string("p-regen");
    let doc_json = to_v3_document(&project, &model);
    let json_str = serde_json::to_string(&doc_json).expect("serialize to JSON string");
    let parsed = serde_json::from_str::<serde_json::Value>(&json_str).expect("parse JSON");
    let reopened = from_v3_document(&parsed).expect("deserialize v3 document");

    // Regenerate from the reopened model.
    let authority = ApprovalAuthority::generate();
    let result = regenerate_model(&reopened, &authority).expect("regeneration must succeed");

    // Active body must exist.
    let active = result
        .document
        .active_body()
        .expect("regeneration must produce an active body");

    // 100×50×30 box → 150000 mm³
    assert!(
        (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
        "volume must be 150000 mm³, got {}",
        active.shape.volume_mm3
    );

    // Geometry must be watertight.
    assert!(
        active.shape.is_watertight,
        "regenerated body must be watertight"
    );

    // After translate (0, 25, 0): original center was (50, 25, 15),
    // translated center must be (50, 50, 15).
    assert!(
        (active.shape.center_mm[0] - 50.0).abs() < 0.1,
        "center X must be ~50, got {}",
        active.shape.center_mm[0]
    );
    assert!(
        (active.shape.center_mm[1] - 50.0).abs() < 0.1,
        "center Y must be ~50, got {}",
        active.shape.center_mm[1]
    );
    assert!(
        (active.shape.center_mm[2] - 15.0).abs() < 0.1,
        "center Z must be ~15, got {}",
        active.shape.center_mm[2]
    );

    // Feature attribution must be preserved.
    assert_eq!(
        active.feature_id.as_deref(),
        Some("f-tx"),
        "the active body must be attributed to the translate feature"
    );

    // The translate operation replaces the box body (same document body ID),
    // so there is no separate box body in the document. This is by design:
    // stateful operations transform the active body in place.
}

/// TEST B — stateful modelling replay through v3 round-trip.
///
/// Uses ExtrudeProfile → FilletEdges to exercise the replay bridge through the
/// full v3 serialize → deserialize → regenerate path with real OCCT geometry.
/// The fillet modifies the active body's edges, proving the stateful session
/// worker is invoked correctly.
#[test]
fn regeneration_v3_stateful_modelling_replay() {
    let mut model = Model::new(ModelId::from_string("m-stateful"));

    // Feature 1: ExtrudeProfile — extrude a 100×60 rectangle 10mm up.
    let mut plate = Feature::new(fid("f-plate"), FeatureKind::ExtrudeProfile);
    plate.authored_index = 0;
    plate.parameters.insert(
        "profile".into(),
        ParameterValue::profile(ProfileValue::Polygon {
            points_mm: vec![
                [0.0, 0.0, 0.0],
                [100.0, 0.0, 0.0],
                [100.0, 60.0, 0.0],
                [0.0, 60.0, 0.0],
            ],
        }),
    );
    plate
        .parameters
        .insert("dx_mm".into(), ParameterValue::literal(0.0));
    plate
        .parameters
        .insert("dy_mm".into(), ParameterValue::literal(0.0));
    plate
        .parameters
        .insert("dz_mm".into(), ParameterValue::literal(10.0));

    // Feature 2: FilletEdges — round all edges with radius 2mm.
    let mut fillet = Feature::new(fid("f-fillet"), FeatureKind::FilletEdges);
    fillet.authored_index = 1;
    fillet
        .parameters
        .insert("radius_mm".into(), ParameterValue::literal(2.0));
    fillet
        .parameters
        .insert("edges".into(), ParameterValue::edge_set(EdgeSetValue::All));

    model.features = vec![plate, fillet];

    // Round-trip through v3.
    let project = ProjectId::from_string("p-stateful");
    let doc_json = to_v3_document(&project, &model);
    let reopened = from_v3_document(&doc_json).expect("reopen v3 document");

    // Regenerate.
    let authority = ApprovalAuthority::generate();
    let result =
        regenerate_model(&reopened, &authority).expect("stateful regeneration must succeed");

    let active = result
        .document
        .active_body()
        .expect("regenerated model must have an active body");

    // The plate is 100×60×10 = 60000 mm³. After a 2mm fillet on all edges,
    // volume is slightly reduced (edges are rounded). Valid range: 58000–60000.
    assert!(
        active.shape.volume_mm3 > 58_000.0 && active.shape.volume_mm3 < 60_000.0,
        "filleted plate volume must be in 58000–60000 mm³, got {}",
        active.shape.volume_mm3
    );

    assert!(
        active.shape.is_watertight,
        "filleted plate must be watertight"
    );

    // The active body must be attributed to the fillet feature.
    assert_eq!(
        active.feature_id.as_deref(),
        Some("f-fillet"),
        "the active body must be attributed to the fillet feature"
    );

    // Both features must have produced bodies.
    let feature_ids: Vec<Option<&str>> = result
        .document
        .bodies
        .iter()
        .map(|b| b.feature_id.as_deref())
        .collect();
    assert!(
        feature_ids.contains(&Some("f-plate")),
        "extrude body must exist"
    );
    assert!(
        feature_ids.contains(&Some("f-fillet")),
        "fillet body must exist"
    );
}

/// TEST C — fail-closed on missing required import.
///
/// `regenerate_model` must return `Err` when a required STEP import cannot be
/// read. Callers must never receive a partially regenerated document.
#[test]
fn regeneration_missing_import_fails_closed() {
    let mut model = Model::new(ModelId::from_string("m-fail"));

    let mut imp = Feature::new(
        fid("f-import"),
        FeatureKind::ImportStep {
            path: "M:/nonexistent/path/definitely-not-here.step".into(),
        },
    );
    imp.authored_index = 0;

    model.features = vec![imp];

    let authority = ApprovalAuthority::generate();
    let err = regenerate_model(&model, &authority)
        .expect_err("missing import must fail closed, not return partial result");

    let msg = err.to_string();
    assert!(
        msg.contains("f-import"),
        "error must name the failing feature: {msg}"
    );
    assert!(
        msg.contains("cannot read"),
        "error must mention the file read failure: {msg}"
    );
}

/// TEST D — mid-chain fail-closed: valid geometry → required failing import.
///
/// A model with a working CreateBox followed by a missing ImportStep must return
/// `Err`, proving that earlier successful geometry does not leak a partial
/// `RegenerationResult` to the caller.
#[test]
fn regeneration_mid_chain_failure_fails_closed() {
    let mut model = Model::new(ModelId::from_string("m-midchain"));

    // Feature 1: valid CreateBox — geometry will succeed.
    let mut box_f = Feature::new(fid("f-box"), FeatureKind::PrimitiveBox);
    box_f.authored_index = 0;
    box_f
        .parameters
        .insert("dx_mm".into(), ParameterValue::literal(50.0));
    box_f
        .parameters
        .insert("dy_mm".into(), ParameterValue::literal(30.0));
    box_f
        .parameters
        .insert("dz_mm".into(), ParameterValue::literal(20.0));

    // Feature 2: missing import — will fail.
    let mut imp = Feature::new(
        fid("f-import"),
        FeatureKind::ImportStep {
            path: "M:/no/such/file.step".into(),
        },
    );
    imp.authored_index = 1;

    model.features = vec![box_f, imp];

    let authority = ApprovalAuthority::generate();
    let err = regenerate_model(&model, &authority).expect_err("mid-chain failure must fail closed");

    let msg = err.to_string();
    assert!(
        msg.contains("f-import"),
        "error must name the failing feature, not the successful one: {msg}"
    );
}
