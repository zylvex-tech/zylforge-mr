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
use crate::model::parameter::resolve_role;
use crate::model::regenerate::{build_plan, regenerate_model};
use crate::model::serde_v3::{from_v3_document, to_v3_document};
use crate::approval::ApprovalAuthority;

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
                (
                    "plane_feature",
                    ParameterValue::feature_ref(fid("f-plane")),
                ),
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
    assert_eq!(a.topology_digest, b.topology_digest, "topology digest is stable");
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

    let error = build_plan(&model)
        .err()
        .expect("a cut with a missing target must not plan");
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
