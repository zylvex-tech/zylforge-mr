//! Wave-B feature-history hardening tests (B11).
//!
//! The directive: ZylForge must demonstrate a genuine parametric dependency
//! chain. The canonical model here is
//!
//!   base plate (extrude) → work plane (offset) → attached extrude (on the plane)
//!   → cut extrude (into the plate)
//!
//! and the tests stress the chain the way a user would: edit an upstream
//! dimension, suppress a parent, delete a parent, reopen the document. The
//! assertions are on MEASURED geometry after a v3 round trip, and the honesty
//! contract is fail-closed: a parent failure blocks its dependents (or the whole
//! regeneration), it never silently produces wrong geometry.

use super::*;
use crate::approval::ApprovalAuthority;
use crate::model::parameter::resolve_role;
use crate::model::regenerate::{build_plan, regenerate_model};
use crate::model::serde_v3::{from_v3_document, to_v3_document};

fn lit(n: f64) -> ParameterValue {
    ParameterValue::literal(n)
}

fn fid(s: &str) -> FeatureId {
    FeatureId::from_string(s)
}

fn feature(
    id: &str,
    kind: FeatureKind,
    authored_index: usize,
    params: &[(&str, ParameterValue)],
) -> Feature {
    let mut f = Feature::new(fid(id), kind);
    f.authored_index = authored_index;
    for (role, value) in params {
        f.parameters.insert((*role).to_string(), value.clone());
    }
    f
}

fn history_model(plate_dz: f64) -> Model {
    // The canonical chain. The plate spans z 0..plate_dz; the offset plane sits
    // at z = 30 (INDEPENDENT of the plate height); the attached extrude draws a
    // small pad ON that plane; the cut removes a pocket from the plate's top.
    let mut m = Model::new(ModelId::from_string("m-history"));
    m.features = vec![
        feature(
            "f-plate",
            FeatureKind::ExtrudeProfile,
            0,
            &[
                (
                    "profile",
                    ParameterValue::profile(crate::model::ProfileValue::Polygon {
                        points_mm: vec![
                            [0.0, 0.0, 0.0],
                            [100.0, 0.0, 0.0],
                            [100.0, 60.0, 0.0],
                            [0.0, 60.0, 0.0],
                        ],
                    }),
                ),
                ("dx_mm", lit(0.0)),
                ("dy_mm", lit(0.0)),
                ("dz_mm", lit(plate_dz)),
            ],
        ),
        feature(
            "f-plane",
            FeatureKind::WorkPlane,
            1,
            &[
                ("origin_x", lit(0.0)),
                ("origin_y", lit(0.0)),
                ("origin_z", lit(30.0)),
                ("normal_x", lit(0.0)),
                ("normal_y", lit(0.0)),
                ("normal_z", lit(1.0)),
                // An offset derivation, so the plane is a DERIVED definition.
                ("offset_mm", lit(30.0)),
            ],
        ),
        feature(
            "f-pad",
            FeatureKind::ExtrudeProfile,
            2,
            &[
                (
                    "profile",
                    // Already baked onto the plane at z=30 by CAD-013's plan-time
                    // resolution: an attached profile is persisted in MODEL space.
                    ParameterValue::profile(crate::model::ProfileValue::Polygon {
                        points_mm: vec![
                            [40.0, 20.0, 30.0],
                            [60.0, 20.0, 30.0],
                            [60.0, 40.0, 30.0],
                            [40.0, 40.0, 30.0],
                        ],
                    }),
                ),
                ("dx_mm", lit(0.0)),
                ("dy_mm", lit(0.0)),
                ("dz_mm", lit(5.0)),
                ("plane_feature", ParameterValue::feature_ref(fid("f-plane"))),
            ],
        ),
        feature(
            "f-pocket",
            FeatureKind::CutExtrude,
            3,
            &[
                ("target", ParameterValue::feature_ref(fid("f-plate"))),
                (
                    "profile",
                    ParameterValue::profile(crate::model::ProfileValue::Polygon {
                        points_mm: vec![
                            [10.0, 10.0, 10.0],
                            [30.0, 10.0, 10.0],
                            [30.0, 30.0, 10.0],
                            [10.0, 30.0, 10.0],
                        ],
                    }),
                ),
                ("dx_mm", lit(0.0)),
                ("dy_mm", lit(0.0)),
                ("dz_mm", lit(-6.0)),
            ],
        ),
    ];
    m
}

fn regenerate(model: &Model) -> crate::plan::GeometryDocument {
    let doc = to_v3_document(&ProjectId::from_string("p-history"), model);
    let reopened = from_v3_document(&doc).expect("v3 document must reopen");
    let authority = ApprovalAuthority::generate();
    regenerate_model(&reopened, &authority)
        .expect("regeneration must succeed")
        .document
}

/// Sum of every body's volume in the regenerated document. The chain's features
/// are separate bodies (an extrude creates a body; it does not union), so the
/// honest whole-model measure is the total — which is exactly what the BOM and
/// mass properties would report.
fn total_volume(doc: &crate::plan::GeometryDocument) -> f64 {
    doc.bodies.iter().map(|b| b.shape.volume_mm3).sum()
}

/// Editing an UPSTREAM dimension (the plate height 10 → 20) regenerates every
/// downstream feature predictably. The document honestly retains every feature's
/// body — plate, pad on its plane, and the cut RESULT as its own body (the
/// pre-cut plate stays until explicitly deleted) — so the whole-model measure is
/// plate + pad + (plate − pocket). The assertion pins the upstream edit's exact
/// propagation: only the plate-derived bodies grow, by exactly the slab.
#[test]
fn editing_an_upstream_dimension_regenerates_the_chain_predictably() {
    let base = regenerate(&history_model(10.0));
    let pocket = 20.0 * 20.0 * 6.0;
    let volume_before = total_volume(&base);

    let edited = regenerate(&history_model(20.0));
    let volume_after = total_volume(&edited);

    let expected = |plate: f64| plate + 20.0 * 20.0 * 5.0 + (plate - pocket);
    assert!(
        (volume_before - expected(100.0 * 60.0 * 10.0)).abs() < 1.0,
        "chain volume at plate height 10: got {volume_before}"
    );
    assert!(
        (volume_after - expected(100.0 * 60.0 * 20.0)).abs() < 1.0,
        "chain volume at plate height 20: got {volume_after}"
    );
    // Growing the plate grows BOTH plate-derived bodies by exactly the slab.
    assert!(
        (volume_after - volume_before - 2.0 * 100.0 * 60.0 * 10.0).abs() < 1.0,
        "growing the plate must add exactly two slabs (body + cut result), got delta {}",
        volume_after - volume_before
    );
}

/// The same model regenerates to the SAME measured geometry twice —
/// deterministic regeneration is the contract the evidence system rests on.
#[test]
fn regeneration_is_deterministic_across_runs() {
    let model = history_model(12.0);
    let first = regenerate(&model);
    let second = regenerate(&model);
    assert!((total_volume(&first) - total_volume(&second)).abs() < 1e-6);
    let a = first.active_body().expect("active body");
    let b = second.active_body().expect("active body");
    assert_eq!(a.shape.face_count, b.shape.face_count);
    for axis in 0..3 {
        assert!((a.shape.center_mm[axis] - b.shape.center_mm[axis]).abs() < 1e-9);
    }
    assert_eq!(
        a.topology_digest, b.topology_digest,
        "topology digest is stable"
    );
}

/// Suppressing the work plane BLOCKS the attached extrude — the dependency is
/// explicit (persisted as a feature reference) so a suppressed parent can never
/// silently produce a dependent whose justification vanished. The plate and the
/// pocket (which do not depend on the plane) still plan.
#[test]
fn suppressing_a_parent_blocks_its_dependents_not_the_whole_chain() {
    let mut model = history_model(10.0);
    let plane = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-plane")
        .unwrap();
    plane.suppressed = true;

    let plan = build_plan(&model).expect("a plan with a blocked dependent still builds");
    assert!(
        plan.blocked.contains(&fid("f-pad")),
        "the attached extrude must be blocked by its suppressed plane, blocked={:?}",
        plan.blocked
    );
    assert!(plan.order.contains(&fid("f-plate")));
    assert!(plan.order.contains(&fid("f-pocket")));
    assert!(
        !plan.order.contains(&fid("f-pad")),
        "a blocked feature must not appear in the execution order"
    );
}

/// Deleting a parent's definition is impossible to fake: a cut whose target no
/// longer exists must fail the plan loudly, never regenerate the cut against
/// nothing (which would silently re-add the removed material).
#[test]
fn a_missing_parent_fails_the_plan_instead_of_regenerating_blindly() {
    let mut model = history_model(10.0);
    // Remove the plate entirely; the pocket now names a target that is gone.
    model.features.retain(|f| f.id.0 != "f-plate");

    let error = build_plan(&model).expect_err("a cut with a missing target must not plan");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED")
            || error.to_string().contains("does not exist"),
        "got: {error}"
    );
}

/// The persisted attachment survives the reopen AND keeps verifying: the pad's
/// profile still lies on its plane after a save/reopen, and the plane's offset
/// derivation is still intact.
#[test]
fn the_chain_survives_save_reopen_with_its_dependencies_intact() {
    let doc = to_v3_document(&ProjectId::from_string("p-history"), &history_model(10.0));
    let reopened = from_v3_document(&doc).expect("the document must reopen");

    // The plane derivation is re-checkable on the reopened document.
    let plane = reopened
        .features
        .iter()
        .find(|f| f.id.0 == "f-plane")
        .expect("the plane survives the round trip");
    let offset = resolve_role(&reopened, &plane.id, &plane.parameters, "offset_mm")
        .expect("the offset derivation survives");
    assert_eq!(offset, 30.0);

    // The pad's plane reference survives as a feature reference.
    let pad = reopened
        .features
        .iter()
        .find(|f| f.id.0 == "f-pad")
        .expect("the pad survives the round trip");
    let plane_ref = crate::model::workplane::plane_of(&reopened, &pad.id, &pad.parameters)
        .expect("plane reference readable")
        .expect("the attachment survives");
    assert_eq!(plane_ref.0, "f-plane");

    // And the whole chain still plans after the reopen.
    build_plan(&reopened).expect("the reopened chain must plan");
}

// ---------------------------------------------------------------------------
// Wave C torture tests: fan-out propagation and edit/regen cycle stability
// ---------------------------------------------------------------------------

fn pocket(id: &str, authored: usize, x0: f64, y0: f64, depth: f64) -> Feature {
    feature(
        id,
        FeatureKind::CutExtrude,
        authored,
        &[
            ("target", ParameterValue::feature_ref(fid("f-plate"))),
            (
                "profile",
                ParameterValue::profile(crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [x0, y0, 10.0],
                        [x0 + 20.0, y0, 10.0],
                        [x0 + 20.0, y0 + 20.0, 10.0],
                        [x0, y0 + 20.0, 10.0],
                    ],
                }),
            ),
            ("dx_mm", lit(0.0)),
            ("dy_mm", lit(0.0)),
            ("dz_mm", lit(-depth)),
        ],
    )
}

/// A wide fan-out torture: FOUR cuts all target the same plate. Editing the
/// plate height once must propagate to EVERY dependent — all five plate-derived
/// bodies (the plate itself plus each cut result) grow by exactly the slab, and
/// no cut may be blocked or silently skipped.
#[test]
fn a_wide_fan_of_dependents_all_replan_after_a_root_edit() {
    let mut m = Model::new(ModelId::from_string("m-fan"));
    m.features = vec![
        feature(
            "f-plate",
            FeatureKind::ExtrudeProfile,
            0,
            &[
                (
                    "profile",
                    ParameterValue::profile(crate::model::ProfileValue::Polygon {
                        points_mm: vec![
                            [0.0, 0.0, 0.0],
                            [100.0, 0.0, 0.0],
                            [100.0, 60.0, 0.0],
                            [0.0, 60.0, 0.0],
                        ],
                    }),
                ),
                ("dx_mm", lit(0.0)),
                ("dy_mm", lit(0.0)),
                ("dz_mm", lit(10.0)),
            ],
        ),
        pocket("f-cut-1", 1, 10.0, 10.0, 6.0),
        pocket("f-cut-2", 2, 40.0, 10.0, 4.0),
        pocket("f-cut-3", 3, 10.0, 35.0, 8.0),
        pocket("f-cut-4", 4, 40.0, 35.0, 5.0),
    ];

    // Planner: the plate is first, every cut is present, nothing is blocked.
    let plan = build_plan(&m).expect("the fan model must plan");
    assert_eq!(
        plan.order.first(),
        Some(&fid("f-plate")),
        "root must evaluate first"
    );
    assert!(
        plan.blocked.is_empty(),
        "fan-out must not block: {:?}",
        plan.blocked
    );
    for cut in ["f-cut-1", "f-cut-2", "f-cut-3", "f-cut-4"] {
        assert!(plan.order.contains(&fid(cut)), "{cut} must be in the order");
    }

    // Measured fan-out: total volume = 5 plate slabs − Σ pockets, and a root
    // height edit of +10 mm adds FIVE slabs (1 plate + 4 cut results).
    let before = regenerate(&m);
    let plate10 = 100.0 * 60.0 * 10.0;
    let pockets = 20.0 * 20.0 * (6.0 + 4.0 + 8.0 + 5.0);
    assert!(
        (total_volume(&before) - (5.0 * plate10 - pockets)).abs() < 1.0,
        "fan-out total at plate height 10: got {}",
        total_volume(&before)
    );

    let mut edited = m.clone();
    for f in edited.features.iter_mut() {
        if f.id.0 == "f-plate" {
            f.parameters.insert("dz_mm".into(), lit(20.0));
        }
    }
    let after = regenerate(&edited);
    let delta = total_volume(&after) - total_volume(&before);
    assert!(
        (delta - 5.0 * 100.0 * 60.0 * 10.0).abs() < 1.0,
        "a +10mm root edit must add exactly five slabs across the fan, got {delta}"
    );
}

/// Interleaved edit/regen cycles must return EXACTLY to the fresh-model volume
/// every time — no cumulative drift, no state leaking between regenerations.
/// The repeated 10 mm measurement is taken twice, at the start and after two
/// edit cycles away and back.
#[test]
fn repeated_edit_regen_cycles_return_exactly_to_the_fresh_volume() {
    let plate = |dz: f64| 100.0 * 60.0 * dz;
    let pad = 20.0 * 20.0 * 5.0;
    let pocket_v = 20.0 * 20.0 * 6.0;
    let expected = |dz: f64| plate(dz) + pad + (plate(dz) - pocket_v);

    let first_at_10 = total_volume(&regenerate(&history_model(10.0)));
    assert!((first_at_10 - expected(10.0)).abs() < 1.0);

    for dz in [20.0, 15.0, 20.0, 10.0, 30.0, 10.0] {
        let volume = total_volume(&regenerate(&history_model(dz)));
        assert!(
            (volume - expected(dz)).abs() < 1.0,
            "regeneration at dz={dz} drifted: got {volume}, expected {}",
            expected(dz)
        );
    }

    let last_at_10 = total_volume(&regenerate(&history_model(10.0)));
    assert!(
        (first_at_10 - last_at_10).abs() < 1e-9,
        "returning to dz=10 must reproduce the original volume exactly: {first_at_10} vs {last_at_10}"
    );
}

/// AERO-004: an airfoil is authored as the section-extrude it really builds, and
/// that record must regenerate the same solid through a saved-document round
/// trip. The reference is the direct build of the same planned operation.
#[test]
fn an_authored_airfoil_regenerates_the_solid_it_built() {
    let operation = crate::plan::PlannedOperation::CreateNacaAirfoil {
        thickness_pct: 12.0,
        camber_pct: 0.0,
        camber_position_pct: 0.0,
        chord_mm: 100.0,
        span_mm: 40.0,
        points_per_surface: 24,
    };
    let parameters = parameters_of_operation(&operation).expect("an airfoil must be authorable");

    let mut model = Model::new(ModelId::from_string("m-airfoil"));
    author_feature(
        &mut model,
        "f-airfoil",
        parameters,
        OriginWitness::HumanAuthored,
    )
    .expect("the airfoil feature must be recorded");

    // The durable record is the airfoil itself, not a frozen polygon: the
    // designation inputs are editable in the tree after reopening.
    let recorded = model
        .features
        .iter()
        .find(|f| f.id.0 == "f-airfoil")
        .unwrap();
    assert_eq!(recorded.kind, FeatureKind::NacaAirfoil);
    assert!(recorded.parameters.contains_key("thickness_pct"));
    assert!(recorded.parameters.contains_key("chord_mm"));

    let regenerated = total_volume(&regenerate(&model));

    // Reference: build the same planned operation directly, approved.
    use crate::plan::{authorize_plan, execute_with_document, ApprovedOperation, OperationPlan};
    let authority = ApprovalAuthority::generate();
    let mut plan = OperationPlan::for_operation(operation, "airfoil reference");
    authorize_plan(&mut plan, &authority).unwrap();
    let direct = execute_with_document(
        &ApprovedOperation::from(&plan),
        &authority,
        &mut crate::plan::GeometryDocument::default(),
    )
    .expect("the reference airfoil must build")
    .volume_mm3;

    assert!(
        (regenerated - direct).abs() < 1e-6,
        "the saved feature must regenerate the same solid: recorded {regenerated}, built {direct}"
    );
    assert!(
        regenerated > 31_000.0 && regenerated < 34_000.0,
        "expected a ≈32,700 mm³ section, got {regenerated}"
    );
}

/// AERO-004: editing the designation parameters of an authored airfoil changes
/// the regenerated solid. This is the proof that the feature is parametric in
/// the tree rather than a frozen polygon extrude.
#[test]
fn editing_an_authored_airfoil_thickness_changes_the_regenerated_solid() {
    let operation = crate::plan::PlannedOperation::CreateNacaAirfoil {
        thickness_pct: 12.0,
        camber_pct: 0.0,
        camber_position_pct: 0.0,
        chord_mm: 100.0,
        span_mm: 40.0,
        points_per_surface: 24,
    };
    let parameters = parameters_of_operation(&operation).unwrap();
    let mut model = Model::new(ModelId::from_string("m-airfoil-edit"));
    author_feature(
        &mut model,
        "f-airfoil",
        parameters,
        OriginWitness::HumanAuthored,
    )
    .unwrap();

    let before = total_volume(&regenerate(&model));
    let feature = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-airfoil")
        .unwrap();
    feature.parameters.insert("thickness_pct".into(), lit(20.0));
    let after = total_volume(&regenerate(&model));

    // A thicker section contains a larger area (roughly proportional to t).
    assert!(
        after > before * 1.4,
        "20% section must be materially larger than 12%: {before} -> {after}"
    );
}
