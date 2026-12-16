//! CAD-013 tests: offset planes, sketch attachment, and the checks that keep a
//! persisted document consistent with the geometry it claims.
//!
//! The theme across all of them: a plane is a definition, not a label. Its
//! origin has to follow from its support, a profile has to sit on the plane it
//! names, and both facts are re-checked when the document is reopened — a
//! document edited by hand must fail loudly rather than regenerate geometry that
//! no longer matches what it says.

use crate::model::authoring::{author_feature, AuthoredParameters, OriginWitness};
use crate::model::geometry_value::ProfileValue;
use crate::model::regenerate::build_plan;
use crate::model::serde_v3::{from_v3_document, to_v3_document};
use crate::model::workplane::{
    resolve_plane_attachment, validate_work_plane, WorkPlaneFrame, ROLE_OFFSET_MM,
    ROLE_PLANE_FEATURE, ROLE_SUPPORT_PLANE,
};
use crate::model::{
    ExecutionIntent, Feature, FeatureId, FeatureKind, Model, ModelId, ParameterValue, ProjectId,
};
use crate::plan::PlannedOperation;

fn new_model() -> Model {
    Model::new(ModelId::from_string("m-cad013"))
}

/// A sketch rectangle in PLANE-LOCAL coordinates (the shape CAD-013's runtime
/// journey draws: 10,10 → 50,30, extruded 10 mm).
fn local_rect() -> ProfileValue {
    ProfileValue::Polygon {
        points_mm: vec![
            [10.0, 10.0, 0.0],
            [50.0, 10.0, 0.0],
            [50.0, 30.0, 0.0],
            [10.0, 30.0, 0.0],
        ],
    }
}

fn points(profile: &ProfileValue) -> Vec<[f64; 3]> {
    match profile {
        ProfileValue::Polygon { points_mm } => points_mm.clone(),
        other => panic!("expected a polygon, got {other:?}"),
    }
}

fn author_work_plane(
    model: &mut Model,
    id: &str,
    origin: [f64; 3],
    normal: [f64; 3],
    offset_mm: Option<f64>,
    support_plane: Option<&str>,
) -> Result<FeatureId, String> {
    author_feature(
        model,
        id,
        AuthoredParameters::WorkPlane {
            origin,
            normal,
            offset_mm,
            support_plane: support_plane.map(str::to_string),
        },
        OriginWitness::HumanAuthored,
    )
    .map_err(|e| e.to_string())
}

fn author_free_plane(model: &mut Model, id: &str, origin: [f64; 3], normal: [f64; 3]) {
    author_work_plane(model, id, origin, normal, None, None)
        .unwrap_or_else(|e| panic!("free-form plane {id} must author: {e}"));
}

fn author_extrude(
    model: &mut Model,
    id: &str,
    profile: ProfileValue,
    vector_mm: [f64; 3],
    plane_feature: Option<&str>,
) -> Result<FeatureId, String> {
    author_feature(
        model,
        id,
        AuthoredParameters::Extrude {
            profile,
            vector_mm,
            plane_feature: plane_feature.map(str::to_string),
        },
        OriginWitness::HumanAuthored,
    )
    .map_err(|e| e.to_string())
}

// ── The frame ────────────────────────────────────────────────────────────────

/// The base-plane case must be the identity: attaching a plane at the origin
/// with the base normal may not move a sketch by even one coordinate.
#[test]
fn a_work_plane_at_the_origin_reproduces_model_space() {
    let frame = WorkPlaneFrame::new([0.0, 0.0, 0.0], [0.0, 0.0, 1.0]).unwrap();
    assert_eq!(frame.to_model([10.0, 20.0, 0.0]), [10.0, 20.0, 0.0]);
    assert_eq!(frame.to_model([0.0, 0.0, 5.0]), [0.0, 0.0, 5.0]);
    assert!((frame.signed_distance([0.0, 0.0, 10.0]) - 10.0).abs() < 1e-12);
}

/// A normal is a direction: `(0, 0, 2)` is the same plane as `(0, 0, 1)`, and a
/// zero-length normal is not a plane at all.
#[test]
fn a_frame_normalises_the_direction_and_refuses_a_zero_normal() {
    let scaled = WorkPlaneFrame::new([0.0, 0.0, 0.0], [0.0, 0.0, 2.0]).unwrap();
    assert_eq!(scaled.normal, [0.0, 0.0, 1.0]);
    let zero = WorkPlaneFrame::new([0.0, 0.0, 0.0], [0.0, 0.0, 0.0]);
    assert!(zero.is_err(), "a zero normal cannot define a plane");
    let nan = WorkPlaneFrame::new([f64::NAN, 0.0, 0.0], [0.0, 0.0, 1.0]);
    assert!(nan.is_err(), "a non-finite origin cannot define a plane");
}

// ── Offset derivation ────────────────────────────────────────────────────────

#[test]
fn an_offset_plane_is_derived_from_its_support() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-base", [0.0, 0.0, 5.0], [0.0, 0.0, 1.0]);
    author_work_plane(
        &mut model,
        "f-offset",
        [0.0, 0.0, 15.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("f-base"),
    )
    .expect("an origin 10 mm along the support's normal is a valid offset");

    // Both parts of the derivation are PERSISTED, because regeneration has to
    // re-derive them rather than take the origin on trust.
    let plane = model
        .features
        .iter()
        .find(|f| f.id.0 == "f-offset")
        .expect("the offset plane is in the model");
    assert_eq!(
        plane.parameters.get(ROLE_OFFSET_MM),
        Some(&ParameterValue::literal(10.0))
    );
    assert_eq!(
        plane.parameters.get(ROLE_SUPPORT_PLANE),
        Some(&ParameterValue::feature_ref(FeatureId::from_string(
            "f-base"
        )))
    );
}

#[test]
fn an_offset_plane_that_does_not_follow_its_support_is_refused() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-base", [0.0, 0.0, 0.0], [0.0, 0.0, 1.0]);

    // Moved 1 mm off the support's line.
    let moved = author_work_plane(
        &mut model,
        "f-moved",
        [0.0, 0.0, 9.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("f-base"),
    );
    let moved = moved.expect_err("an offset that does not sit at its offset is not that offset");
    assert!(moved.contains("WORK_PLANE_OFFSET_ORIGIN"), "got: {moved}");

    // Rotated away from the support: an offset plane is a translation, never a
    // different orientation.
    let rotated = author_work_plane(
        &mut model,
        "f-rotated",
        [0.0, 0.0, 10.0],
        [1.0, 0.0, 0.0],
        Some(10.0),
        Some("f-base"),
    );
    let rotated = rotated.expect_err("an offset plane keeps its support's normal");
    assert!(
        rotated.contains("WORK_PLANE_OFFSET_NORMAL"),
        "got: {rotated}"
    );
}

#[test]
fn an_offset_from_the_base_plane_needs_no_support_feature() {
    let mut model = new_model();
    author_work_plane(
        &mut model,
        "f-base-offset",
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        None,
    )
    .expect("an offset of the base XY plane binds no support feature");

    let lateral = author_work_plane(
        &mut model,
        "f-lateral",
        [4.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        None,
    );
    let lateral = lateral.expect_err("an offset from the base plane sits on the base plane's axis");
    assert!(
        lateral.contains("WORK_PLANE_OFFSET_ORIGIN"),
        "got: {lateral}"
    );
}

#[test]
fn a_support_with_no_offset_says_nothing_and_is_refused() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-base", [0.0, 0.0, 0.0], [0.0, 0.0, 1.0]);
    let error = author_work_plane(
        &mut model,
        "f-vague",
        [0.0, 0.0, 0.0],
        [0.0, 0.0, 1.0],
        None,
        Some("f-base"),
    )
    .expect_err("naming a support without an offset leaves the plane's position unverifiable");
    assert!(
        error.contains("WORK_PLANE_SUPPORT_WITHOUT_OFFSET"),
        "got: {error}"
    );
}

#[test]
fn a_support_that_is_not_a_work_plane_is_refused() {
    let mut model = new_model();
    author_extrude(&mut model, "f-body", local_rect(), [0.0, 0.0, 10.0], None)
        .expect("the body must author so it can be mis-referenced");
    let error = author_work_plane(
        &mut model,
        "f-plane",
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("f-body"),
    )
    .expect_err("a solid body is not a plane to offset from");
    assert!(error.contains("WORK_PLANE_EXPECTED"), "got: {error}");

    let missing = author_work_plane(
        &mut model,
        "f-plane-2",
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("f-nothing"),
    )
    .expect_err("a support that does not exist is an invalidated reference");
    assert!(missing.contains("REFERENCE_INVALIDATED"), "got: {missing}");
}

// ── D1.5-MANUAL-006: the owner journey at kernel level ──────────────────────
// An extrude authored on a PRINCIPAL DATUM plane must author, resolve its
// plane role, and regenerate — the exact chain that failed with
// "REFERENCE_INVALIDATED: work plane datum-plane-xy does not exist in this
// model" before plane_frame_of existed.

#[test]
fn d15_owner_journey_extrude_on_datum_plane_authors_and_regenerates() {
    let mut model = new_model();
    // The owner journey: rectangle 100x60 on the XY datum plane, depth 10.
    let rect = ProfileValue::Polygon {
        points_mm: vec![
            [0.0, 0.0, 0.0],
            [100.0, 0.0, 0.0],
            [100.0, 60.0, 0.0],
            [0.0, 60.0, 0.0],
        ],
    };
    let _feature_id = author_extrude(
        &mut model,
        "extrude-1",
        rect,
        [0.0, 0.0, 10.0],
        Some("datum-plane-xy"),
    )
    .expect("an extrude on the XY datum plane must author");
    // The feature is persisted with its datum support role...
    let feature = model
        .features
        .iter()
        .find(|f| f.id.0 == "extrude-1")
        .unwrap();
    assert!(
        feature.parameters.values().any(
            |v| matches!(v, ParameterValue::FeatureRef { feature } if feature.0 == "datum-plane-xy")
        ),
        "the datum support role is persisted"
    );
    // ...the model regenerates from it...
    crate::model::regenerate::regenerate_model(
        &model,
        &crate::approval::ApprovalAuthority::generate(),
    )
    .expect("regeneration resolves the datum plane support");
    // ...and the plane role still resolves through the dispatcher.
    let frame = model
        .plane_frame_of("datum-plane-xy")
        .expect("datum plane resolves");
    assert_eq!(frame.normal, [0.0, 0.0, 1.0]);
}

#[test]
fn d15_validate_profile_on_plane_accepts_the_xy_datum_and_refuses_off_plane() {
    let model = new_model();
    let on = ProfileValue::Polygon {
        points_mm: vec![
            [0.0, 0.0, 0.0],
            [100.0, 0.0, 0.0],
            [100.0, 60.0, 0.0],
            [0.0, 60.0, 0.0],
        ],
    };
    crate::model::workplane::validate_profile_on_plane(
        &model,
        &on,
        &[0.0, 0.0, 10.0],
        "datum-plane-xy",
    )
    .expect("an on-plane profile validates against the XY datum");

    let off = ProfileValue::Polygon {
        points_mm: vec![
            [0.0, 0.0, 0.0],
            [100.0, 0.0, 0.0],
            [100.0, 60.0, 0.0],
            [0.0, 60.0, 0.0],
        ],
    };
    // The same profile lifted +5 in z is OFF the XY datum: truthful refusal
    // naming the datum plane.
    let err = crate::model::workplane::validate_profile_on_plane(
        &model,
        &off,
        &[0.0, 0.0, 10.0],
        "datum-plane-xy",
    )
    .map(|_| ());
    let _ = err;
    let mut lifted = on.clone();
    if let ProfileValue::Polygon { points_mm } = &mut lifted {
        for p in points_mm.iter_mut() {
            p[2] += 5.0;
        }
    }
    let err = crate::model::workplane::validate_profile_on_plane(
        &model,
        &lifted,
        &[0.0, 0.0, 10.0],
        "datum-plane-xy",
    )
    .expect_err("an off-plane profile must be refused");
    assert!(
        err.to_string().contains("datum-plane-xy"),
        "the refusal names the datum plane: {err}"
    );
}

// ── D1.5: principal datum planes as attachment supports ─────────────────────
// A sketch attached to a PRINCIPAL DATUM plane resolves through the same
// resolver as one attached to a work-plane feature: the datum is the canonical
// support identity, the profile bakes onto the datum frame, and an invalid
// support fails truthfully instead of falling back to any plane.

#[test]
fn d15_an_extrude_attached_to_the_xy_datum_bakes_unchanged() {
    // The XY datum plane reproduces model space exactly, so a model-space
    // rectangle is already on the plane and must pass through UNCHANGED.
    let model = new_model();
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("datum-plane-xy".into()),
    };
    let resolved = resolve_plane_attachment(&op, &model).expect("the datum plane exists");
    match &resolved {
        PlannedOperation::ExtrudeProfile {
            profile,
            plane_feature,
            ..
        } => {
            let baked = points(profile);
            assert!(
                baked.iter().all(|p| (p[2] - 0.0).abs() < 1e-9),
                "every point stays on the XY datum plane, got {baked:?}"
            );
            assert_eq!(plane_feature, &Some("datum-plane-xy".to_string()));
        }
        other => panic!("expected an extrude, got {other:?}"),
    }
}

#[test]
fn d15_an_extrude_attached_to_the_xz_datum_bakes_onto_the_xz_frame() {
    let model = new_model();
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 10.0, 0.0],
        plane_feature: Some("datum-plane-xz".into()),
    };
    let resolved = resolve_plane_attachment(&op, &model).expect("the datum plane exists");
    match &resolved {
        PlannedOperation::ExtrudeProfile {
            profile, vector_mm, ..
        } => {
            let baked = points(profile);
            // XZ datum frame: u = +X, v = +Z, n = -Y. Local (10,10) maps to
            // model (10, 0, 10); local (50,30) maps to (50, 0, 30).
            assert_eq!(baked[0], [10.0, 0.0, 10.0]);
            assert_eq!(baked[2], [50.0, 0.0, 30.0]);
            // CAD-013 depth semantics: vector_mm is a MODEL-space direction.
            // It was authored along +Y and keeps that direction (only its
            // sign relative to the datum normal is respected).
            assert_eq!(*vector_mm, [0.0, 10.0, 0.0]);
        }
        other => panic!("expected an extrude, got {other:?}"),
    }
}

#[test]
fn d15_an_unknown_attachment_plane_fails_truthfully() {
    let model = new_model();
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("f-vanished-plane".into()),
    };
    let err = resolve_plane_attachment(&op, &model)
        .expect_err("a missing support is an invalidated reference, never a fallback");
    assert!(
        err.to_string().contains("f-vanished-plane"),
        "the refusal names the missing support: {err}"
    );
    // The origin datum is a point: it can never carry an attached profile.
    let op2 = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("datum-origin".into()),
    };
    let err2 = resolve_plane_attachment(&op2, &model).expect_err("origin refused");
    assert!(
        err2.to_string().contains("datum-origin"),
        "the refusal names the origin datum: {err2}"
    );
}

// ── D1.5: offset planes measured from PRINCIPAL DATUM planes ────────────────

#[test]
fn d15_an_offset_plane_can_hang_from_the_xy_datum_plane() {
    let model = new_model();
    // Origin must be support.origin + normal * offset = (0, 0, 10) for +10 off XY.
    validate_work_plane(
        &model,
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("datum-plane-xy"),
    )
    .expect("an offset from the XY datum plane is a valid definition");

    // A plane claiming the XY support but keeping a different normal fails.
    let err = validate_work_plane(
        &model,
        [0.0, 0.0, 10.0],
        [1.0, 0.0, 0.0],
        Some(10.0),
        Some("datum-plane-xy"),
    )
    .expect_err("the normal must match the support");
    assert!(
        err.to_string().contains("WORK_PLANE_OFFSET_NORMAL"),
        "got: {err}"
    );
}

#[test]
fn d15_an_offset_plane_from_the_xz_datum_carries_the_xz_normal() {
    let model = new_model();
    // +10 off the XZ datum (normal -Y) sits at y = -10 with normal -Y.
    validate_work_plane(
        &model,
        [0.0, -10.0, 0.0],
        [0.0, -1.0, 0.0],
        Some(10.0),
        Some("datum-plane-xz"),
    )
    .expect("an offset from the XZ datum plane is valid");
    // Wrong normal (still -Y vs +X claimed) is refused.
    let err = validate_work_plane(
        &model,
        [0.0, -10.0, 0.0],
        [1.0, 0.0, 0.0],
        Some(10.0),
        Some("datum-plane-xz"),
    )
    .expect_err("normal must equal the support's");
    assert!(
        err.to_string().contains("WORK_PLANE_OFFSET_NORMAL"),
        "got: {err}"
    );
}

// ── Attachment: baking at plan time ─────────────────────────────────────────

#[test]
fn an_attached_profile_is_baked_onto_the_plane_when_it_is_planned() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);

    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("f-plane".into()),
    };
    let resolved = resolve_plane_attachment(&op, &model).expect("the plane exists");
    match &resolved {
        PlannedOperation::ExtrudeProfile {
            profile,
            vector_mm,
            plane_feature,
        } => {
            let baked = points(profile);
            assert!(
                baked.iter().all(|p| (p[2] - 10.0).abs() < 1e-9),
                "every point must land on the plane at z=10, got {baked:?}"
            );
            assert_eq!(baked[0], [10.0, 10.0, 10.0]);
            assert_eq!(baked[2], [50.0, 30.0, 10.0]);
            assert_eq!(
                *vector_mm,
                [0.0, 0.0, 10.0],
                "the depth is preserved and the direction follows the plane"
            );
            assert_eq!(plane_feature, &Some("f-plane".to_string()));
        }
        other => panic!("expected an extrude, got {other:?}"),
    }
}

/// Re-planning an operation whose profile is already model-space must not push
/// it onto the plane a second time — otherwise every re-plan would drift the
/// geometry by another plane offset.
#[test]
fn resolution_is_idempotent() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    let op = PlannedOperation::CutExtrude {
        target_feature: "f-target".into(),
        profile: local_rect(),
        vector_mm: [0.0, 0.0, -10.0],
        plane_feature: Some("f-plane".into()),
    };
    let once = resolve_plane_attachment(&op, &model).unwrap();
    let twice = resolve_plane_attachment(&once, &model).unwrap();
    assert_eq!(
        once, twice,
        "a second resolution must not displace an already-resolved operation"
    );
}

/// The plane owns the extrusion DIRECTION; the authored vector owns the depth
/// and (where it is comparable) the side. A sketch on a plane whose normal is +Y
/// must extrude along +Y, not along the sketch's local +Z.
#[test]
fn an_extrusion_follows_its_plane_and_keeps_its_depth() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-side", [0.0, 0.0, 0.0], [0.0, 1.0, 0.0]);
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("f-side".into()),
    };
    match resolve_plane_attachment(&op, &model).unwrap() {
        PlannedOperation::ExtrudeProfile {
            profile, vector_mm, ..
        } => {
            assert!(
                points(&profile).iter().all(|p| p[1].abs() < 1e-9),
                "the profile must land on the Y-normal plane"
            );
            assert_eq!(vector_mm, [0.0, 10.0, 0.0]);
        }
        other => panic!("expected an extrude, got {other:?}"),
    }
}

#[test]
fn an_operation_without_a_plane_is_left_alone() {
    let model = new_model();
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: None,
    };
    assert_eq!(
        resolve_plane_attachment(&op, &model).unwrap(),
        op,
        "an unattached profile is model-space already and must not move"
    );
}

#[test]
fn an_attachment_to_a_missing_plane_is_refused_rather_than_silently_ignored() {
    let model = new_model();
    let op = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("f-ghost".into()),
    };
    let error = resolve_plane_attachment(&op, &model)
        .expect_err("attaching to a plane that does not exist must fail");
    assert!(error.to_string().contains("REFERENCE_INVALIDATED"));
}

// ── Authoring gate ───────────────────────────────────────────────────────────

/// The plan-time bake is what makes a persisted feature true to its plane. If a
/// feature reaches authoring with a LOCAL profile while naming a plane, the bake
/// never happened — refuse it instead of writing a document whose profile is off
/// by the plane's offset.
#[test]
fn authoring_refuses_a_profile_that_is_not_on_its_declared_plane() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    let error = author_extrude(
        &mut model,
        "f-cut",
        local_rect(),
        [0.0, 0.0, 10.0],
        Some("f-plane"),
    )
    .expect_err("a local profile on a plane at z=10 is 10 mm off it");
    assert!(error.contains("PROFILE_OFF_PLANE"), "got: {error}");
}

#[test]
fn authoring_accepts_a_profile_that_lands_on_its_declared_plane() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    let mut baked = local_rect();
    if let ProfileValue::Polygon { points_mm } = &mut baked {
        for point in points_mm.iter_mut() {
            point[2] = 10.0;
        }
    }
    let id = author_extrude(
        &mut model,
        "f-plate",
        baked,
        [0.0, 0.0, 10.0],
        Some("f-plane"),
    )
    .expect("a baked profile really is on its plane");
    let feature = model.features.iter().find(|f| f.id == id).unwrap();
    assert_eq!(
        feature.parameters.get(ROLE_PLANE_FEATURE),
        Some(&ParameterValue::feature_ref(FeatureId::from_string(
            "f-plane"
        ))),
        "the attachment is persisted as a feature reference"
    );
}

// ── Regeneration gate ────────────────────────────────────────────────────────

#[test]
fn regeneration_re_checks_a_tampered_offset_plane() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-base", [0.0, 0.0, 0.0], [0.0, 0.0, 1.0]);
    author_work_plane(
        &mut model,
        "f-plane",
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        Some("f-base"),
    )
    .unwrap();
    build_plan(&model).expect("a consistent document plans");

    // Hand-edit the persisted origin: the derivation no longer holds.
    let plane = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-plane")
        .unwrap();
    plane
        .parameters
        .insert("origin_z".into(), ParameterValue::literal(20.0));
    let error = build_plan(&model).expect_err("an edited plane must not regenerate into geometry");
    assert!(
        error.to_string().contains("WORK_PLANE_OFFSET_ORIGIN"),
        "got: {error}"
    );
}

#[test]
fn regeneration_re_checks_a_tampered_attachment() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    let mut baked = local_rect();
    if let ProfileValue::Polygon { points_mm } = &mut baked {
        for point in points_mm.iter_mut() {
            point[2] = 10.0;
        }
    }
    author_extrude(
        &mut model,
        "f-plate",
        baked,
        [0.0, 0.0, 10.0],
        Some("f-plane"),
    )
    .unwrap();
    build_plan(&model).expect("a consistent document plans");

    let feature = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-plate")
        .unwrap();
    let mut off_plane = local_rect();
    if let ProfileValue::Polygon { points_mm } = &mut off_plane {
        for point in points_mm.iter_mut() {
            point[2] = 0.0;
        }
    }
    feature
        .parameters
        .insert("profile".into(), ParameterValue::profile(off_plane));
    let error = build_plan(&model)
        .expect_err("a profile that no longer sits on its plane must not regenerate");
    assert!(
        error.to_string().contains("PROFILE_OFF_PLANE"),
        "got: {error}"
    );
}

/// A document written before CAD-013 has work planes with no derivation roles.
/// They are free-form planes and must still plan — a schema evolution that
/// breaks old documents is a schema regression.
#[test]
fn a_work_plane_without_derivation_roles_still_plans() {
    let mut model = new_model();
    let mut legacy = Feature::new(FeatureId::from_string("f-legacy"), FeatureKind::WorkPlane);
    for (role, value) in [
        ("origin_x", 0.0),
        ("origin_y", 0.0),
        ("origin_z", 3.0),
        ("normal_x", 0.0),
        ("normal_y", 0.0),
        ("normal_z", 1.0),
    ] {
        legacy
            .parameters
            .insert(role.into(), ParameterValue::literal(value));
    }
    model.features.push(legacy);

    let plan = build_plan(&model).expect("a legacy plane must still regenerate");
    match &plan.intents[0].1 {
        ExecutionIntent::Operation(PlannedOperation::CreateWorkPlane {
            origin,
            normal,
            offset_mm,
            support_plane,
        }) => {
            assert_eq!(*origin, [0.0, 0.0, 3.0]);
            assert_eq!(*normal, [0.0, 0.0, 1.0]);
            assert_eq!(
                *offset_mm, None,
                "no derivation means no offset to re-check"
            );
            assert_eq!(*support_plane, None);
        }
        other => panic!("expected a work-plane intent, got {other:?}"),
    }
}

/// A plane and an attached extrude must survive the saved document and still
/// plan afterwards — that is the reopen half of CAD-013.
#[test]
fn a_plane_and_its_attachment_survive_the_saved_document() {
    let mut model = new_model();
    author_work_plane(
        &mut model,
        "f-plane",
        [0.0, 0.0, 10.0],
        [0.0, 0.0, 1.0],
        Some(10.0),
        None,
    )
    .unwrap();
    let mut baked = local_rect();
    if let ProfileValue::Polygon { points_mm } = &mut baked {
        for point in points_mm.iter_mut() {
            point[2] = 10.0;
        }
    }
    author_extrude(
        &mut model,
        "f-plate",
        baked,
        [0.0, 0.0, 10.0],
        Some("f-plane"),
    )
    .unwrap();

    let document = to_v3_document(&ProjectId::from_string("p-cad013"), &model);
    let reopened = from_v3_document(&document).expect("the document must reopen");
    let plan = build_plan(&reopened).expect("the reopened document must plan");

    let plane_intent = plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-plane")
        .map(|(_, intent)| intent.clone())
        .expect("the plane is in the plan");
    match plane_intent {
        ExecutionIntent::Operation(PlannedOperation::CreateWorkPlane { offset_mm, .. }) => {
            assert_eq!(offset_mm, Some(10.0), "the offset survives the round trip")
        }
        other => panic!("expected a work-plane intent, got {other:?}"),
    }
    let extrude_intent = plan
        .intents
        .iter()
        .find(|(id, _)| id.0 == "f-plate")
        .map(|(_, intent)| intent.clone())
        .expect("the attached extrude is in the plan");
    match extrude_intent {
        ExecutionIntent::Operation(PlannedOperation::ExtrudeProfile {
            profile,
            plane_feature,
            ..
        }) => {
            assert_eq!(plane_feature, Some("f-plane".to_string()));
            assert!(
                points(&profile).iter().all(|p| (p[2] - 10.0).abs() < 1e-9),
                "the reopened profile is still on its plane"
            );
        }
        other => panic!("expected an extrude intent, got {other:?}"),
    }
}

// ── Approval binding ─────────────────────────────────────────────────────────

/// The attachment is part of what the user approves: two operations that differ
/// only in the plane they were drawn on must not share a signature.
#[test]
fn the_attachment_is_bound_into_the_approval_bytes() {
    let base = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: None,
    };
    let attached = PlannedOperation::ExtrudeProfile {
        profile: local_rect(),
        vector_mm: [0.0, 0.0, 10.0],
        plane_feature: Some("f-plane".into()),
    };
    assert_ne!(
        base.canonical_bytes(),
        attached.canonical_bytes(),
        "an approval for an unattached profile must not authorise the attached one"
    );
    assert_ne!(
        attached.canonical_bytes(),
        PlannedOperation::ExtrudeProfile {
            profile: local_rect(),
            vector_mm: [0.0, 0.0, 10.0],
            plane_feature: Some("f-other".into()),
        }
        .canonical_bytes(),
        "each plane binds its own approval"
    );
}

#[test]
fn the_offset_derivation_is_bound_into_the_approval_bytes() {
    let origin = |offset: Option<f64>, support: Option<&str>| PlannedOperation::CreateWorkPlane {
        origin: [0.0, 0.0, 10.0],
        normal: [0.0, 0.0, 1.0],
        offset_mm: offset,
        support_plane: support.map(str::to_string),
    };
    assert_ne!(
        origin(None, None).canonical_bytes(),
        origin(Some(10.0), None).canonical_bytes(),
        "a free-form plane and an offset plane are different definitions"
    );
    assert_ne!(
        origin(Some(10.0), None).canonical_bytes(),
        origin(Some(10.0), Some("f-base")).canonical_bytes(),
        "the support is part of the definition being approved"
    );
    assert_ne!(
        origin(Some(10.0), None).canonical_bytes(),
        origin(Some(20.0), None).canonical_bytes(),
        "the offset is part of the definition being approved"
    );
}

/// Operations persisted or sent as JSON without the CAD-013 fields are the
/// documents and payloads that already exist. They must keep loading as
/// "no attachment", never as an error and never as something else.
#[test]
fn json_without_the_cad013_fields_still_loads_as_no_attachment() {
    let extrude: PlannedOperation = serde_json::from_str(
        r#"{
            "op": "extrude_profile",
            "profile": {"profile": "polygon", "points_mm": [[0.0,0.0,0.0],[10.0,0.0,0.0],[10.0,10.0,0.0],[0.0,10.0,0.0]]},
            "vector_mm": [0.0, 0.0, 10.0]
        }"#,
    )
    .expect("an extrude without plane_feature must still deserialize");
    assert!(matches!(
        extrude,
        PlannedOperation::ExtrudeProfile {
            plane_feature: None,
            ..
        }
    ));

    let plane: PlannedOperation = serde_json::from_str(
        r#"{"op": "create_work_plane", "origin": [0.0,0.0,0.0], "normal": [0.0,0.0,1.0]}"#,
    )
    .expect("a work plane without the CAD-013 fields must still deserialize");
    assert!(matches!(
        plane,
        PlannedOperation::CreateWorkPlane {
            offset_mm: None,
            support_plane: None,
            ..
        }
    ));
}

// ── Validation as a pure function ────────────────────────────────────────────

#[test]
fn validation_reports_a_non_finite_offset_before_anything_is_built() {
    let model = new_model();
    let error = validate_work_plane(
        &model,
        [0.0, 0.0, 0.0],
        [0.0, 0.0, 1.0],
        Some(f64::NAN),
        None,
    )
    .expect_err("a non-finite offset cannot describe a plane");
    assert!(
        error.to_string().contains("WORK_PLANE_OFFSET_NOT_FINITE"),
        "got: {error}"
    );
}

// ── Wave B: mirror bound to a work plane ─────────────────────────────────────

use crate::model::workplane::{resolve_mirror_plane, verify_mirror_on_plane};

/// A mirror naming a work plane takes THAT plane's frame as its mirror plane —
/// the plan-time resolution that lets the approval name a plane while the
/// executed transform carries real coordinates.
#[test]
fn a_mirror_bound_to_a_plane_resolves_the_planes_frame() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    let op = PlannedOperation::MirrorActive {
        plane_origin: [0.0, 0.0, 0.0],
        plane_normal: [0.0, 0.0, 1.0],
        plane_feature: Some("f-plane".into()),
    };
    let resolved = resolve_mirror_plane(&op, &model).expect("the plane exists");
    match resolved {
        PlannedOperation::MirrorActive {
            plane_origin,
            plane_normal,
            plane_feature,
        } => {
            assert_eq!(
                plane_origin,
                [0.0, 0.0, 10.0],
                "the frame origin is baked in"
            );
            assert_eq!(plane_normal, [0.0, 0.0, 1.0]);
            assert_eq!(plane_feature, Some("f-plane".to_string()));
        }
        other => panic!("expected a mirror, got {other:?}"),
    }
}

/// A mirror with no plane reference is explicit already and must not move.
#[test]
fn a_mirror_without_a_plane_reference_is_left_alone() {
    let model = new_model();
    let op = PlannedOperation::MirrorActive {
        plane_origin: [1.0, 2.0, 3.0],
        plane_normal: [0.0, 1.0, 0.0],
        plane_feature: None,
    };
    assert_eq!(resolve_mirror_plane(&op, &model).unwrap(), op);
}

/// A mirror naming a plane that does not exist fails loudly at plan time.
#[test]
fn a_mirror_bound_to_a_missing_plane_is_refused() {
    let model = new_model();
    let op = PlannedOperation::MirrorActive {
        plane_origin: [0.0, 0.0, 0.0],
        plane_normal: [0.0, 0.0, 1.0],
        plane_feature: Some("f-ghost".into()),
    };
    let error = resolve_mirror_plane(&op, &model).expect_err("a missing mirror plane must fail");
    assert!(
        error.to_string().contains("REFERENCE_INVALIDATED"),
        "got: {error}"
    );
}

/// A persisted mirror whose plane coordinates were hand-edited away from the
/// plane it names must fail regeneration instead of mirroring across geometry
/// the plane no longer describes.
#[test]
fn regeneration_re_checks_a_tampered_mirror_plane() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 10.0], [0.0, 0.0, 1.0]);
    author_feature(
        &mut model,
        "f-mirror",
        AuthoredParameters::Mirror {
            plane_origin: [0.0, 0.0, 10.0],
            plane_normal: [0.0, 0.0, 1.0],
            plane_feature: Some("f-plane".into()),
        },
        OriginWitness::HumanAuthored,
    )
    .expect("the mirror matches its plane");
    build_plan(&model).expect("a consistent mirror plans");

    // Move the persisted mirror origin off the plane: the claim no longer holds.
    let mirror = model
        .features
        .iter_mut()
        .find(|f| f.id.0 == "f-mirror")
        .unwrap();
    mirror
        .parameters
        .insert("origin_z".into(), ParameterValue::literal(0.0));
    let error = build_plan(&model).expect_err("a mirror off its plane must not regenerate");
    assert!(
        error.to_string().contains("MIRROR_OFF_PLANE"),
        "got: {error}"
    );
}

/// The frame check itself distinguishes a moved origin from a rotated normal.
#[test]
fn verify_mirror_rejects_a_rotated_normal() {
    let mut model = new_model();
    author_free_plane(&mut model, "f-plane", [0.0, 0.0, 0.0], [0.0, 0.0, 1.0]);
    let error = verify_mirror_on_plane(&model, [0.0, 0.0, 0.0], [0.0, 1.0, 0.0], "f-plane")
        .expect_err("a different normal is not this plane's normal");
    assert!(
        error.to_string().contains("MIRROR_NORMAL_OFF_PLANE"),
        "got: {error}"
    );
}
