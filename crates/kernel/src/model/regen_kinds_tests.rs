//! Per-`FeatureKind` geometry-asserting regeneration tests (G1-02).
//!
//! Closes the matrix row "graph replay equals original geometry": every feature
//! kind that produces geometry is replayed from a **persisted v3 document** and
//! asserted on MEASURED geometry — not merely on plan success. Boolean goes
//! first, per the board item.
//!
//! Assertion discipline:
//! * **Analytic kinds** assert closed-form volumes/centres (primitives, booleans,
//!   patterns, scale, transforms, extrude, revolve via Pappus, loft via frustum).
//! * **Bounded kinds** assert defensible ranges where the kernel legitimately
//!   changes volume (fillet/chamfer/offset/shell) or where a parameter contract
//!   is documented as incomplete (HoleBody — the replay bridge ignores
//!   `position` and `direction`, `plan/mod.rs`, see the hole arm).
//! * **Conditional kinds** mirror the honesty pattern of
//!   `p10_draftangle_executes_through_replay_bridge`: DraftAngle may succeed or
//!   fail gracefully on incompatible geometry, but must never stub-error.
//!   ShellBody is dual-outcome for a different reason: its `face_0` parameter
//!   persists a raw face id that is stale on the next regen (G1-02 finding —
//!   see the test), so regen may fail CLOSED on staleness or, if ids line up,
//!   must measure the hollowed solid.
//! * **Metadata kinds** (WorkPlane/WorkAxis) assert replay produces **no body**
//!   and leaves measured geometry untouched.
//!
//! Every test round-trips through `to_v3_document`/`from_v3_document` first, so
//! the assertions run against regeneration from persisted state — the only path
//! production uses.

use super::*;
use crate::approval::ApprovalAuthority;
use crate::model::regenerate::{regenerate_model, RegenerationResult};
use crate::model::serde_v3::{from_v3_document, to_v3_document};
use crate::model::ProjectId;
use std::f64::consts::{PI, TAU};
use std::path::Path;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

fn fid(s: &str) -> FeatureId {
    FeatureId::from_string(s)
}

fn lit(n: f64) -> ParameterValue {
    ParameterValue::literal(n)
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

fn box_feature(id: &str, index: usize, dx: f64, dy: f64, dz: f64) -> Feature {
    feature(
        id,
        FeatureKind::PrimitiveBox,
        index,
        &[("dx_mm", lit(dx)), ("dy_mm", lit(dy)), ("dz_mm", lit(dz))],
    )
}

fn model(features: Vec<Feature>) -> Model {
    let mut m = Model::new(ModelId::from_string("m-regen-kind"));
    m.features = features;
    m
}

/// Regenerate from the persisted v3 document (the production reopen path).
fn regenerate(model: &Model) -> RegenerationResult {
    let doc = to_v3_document(&ProjectId::from_string("p-regen-kind"), model);
    let reopened = from_v3_document(&doc).expect("v3 document must reopen");
    let authority = ApprovalAuthority::generate();
    regenerate_model(&reopened, &authority).expect("regeneration must succeed")
}

/// (volume, centre, watertight, face_count) of the regenerated active body.
fn active_geometry(m: &Model) -> (f64, [f64; 3], bool, usize) {
    let result = regenerate(m);
    let active = result
        .document
        .active_body()
        .expect("regenerated model must have an active body");
    (
        active.shape.volume_mm3,
        active.shape.center_mm,
        active.shape.is_watertight,
        active.shape.face_count,
    )
}

fn assert_volume_near(actual: f64, expected: f64, rel_tol: f64, what: &str) {
    let tolerance = expected.abs() * rel_tol;
    assert!(
        (actual - expected).abs() <= tolerance,
        "{what}: expected {expected} ±{rel_tol} ({}..{}), got {actual}",
        expected - tolerance,
        expected + tolerance,
    );
}

fn assert_centre_near(actual: [f64; 3], expected: [f64; 3], tol: f64, what: &str) {
    for axis in 0..3 {
        assert!(
            (actual[axis] - expected[axis]).abs() <= tol,
            "{what}: centre axis {axis} expected {} ±{tol}, got {}",
            expected[axis],
            actual[axis],
        );
    }
}

const PLATE: f64 = 60_000.0; // 100×60×10 mm reference plate

// ===========================================================================
// BooleanBody (headline, per the board: "Boolean regen unasserted")
// ===========================================================================

/// The cut: 100×60×10 plate minus a Ø8 cylinder drilled clean through the
/// middle (tool translated to plate centre and 2 mm proud of both faces, so
/// no coplanar-face coincidence can cheat the volume).
///
/// Asserts BOTH authoring orders — plate-first (natural) and tool-first —
/// replay to the SAME closed-form solid. Active-body selection is the entire
/// subtlety of model-level booleans: the document's active body is the cut
/// target, and creating the tool body steals activation.
#[test]
fn regen_boolean_subtract_replays_the_cut_in_either_authoring_order() {
    let expected = PLATE - PI * 4.0f64.powi(2) * 10.0; // 59497.345 mm³

    // Natural order: plate first, tool second, cut last.
    let natural = model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-cyl",
            FeatureKind::PrimitiveCylinder,
            1,
            &[("r_mm", lit(4.0)), ("h_mm", lit(14.0))],
        ),
        feature(
            "f-tx",
            FeatureKind::TranslateBody,
            2,
            &[
                ("dx_mm", lit(50.0)),
                ("dy_mm", lit(30.0)),
                ("dz_mm", lit(-2.0)),
            ],
        ),
        feature(
            "f-cut",
            FeatureKind::BooleanBody,
            3,
            &[
                ("kind", ParameterValue::boolean(BooleanKind::Subtract)),
                ("tool", ParameterValue::feature_ref(fid("f-tx"))),
            ],
        ),
    ]);

    // Tool-first order: the same bodies authored in the other sequence.
    let tool_first = model(vec![
        feature(
            "f-cyl",
            FeatureKind::PrimitiveCylinder,
            0,
            &[("r_mm", lit(4.0)), ("h_mm", lit(14.0))],
        ),
        feature(
            "f-tx",
            FeatureKind::TranslateBody,
            1,
            &[
                ("dx_mm", lit(50.0)),
                ("dy_mm", lit(30.0)),
                ("dz_mm", lit(-2.0)),
            ],
        ),
        box_feature("f-box", 2, 100.0, 60.0, 10.0),
        feature(
            "f-cut",
            FeatureKind::BooleanBody,
            3,
            &[
                ("kind", ParameterValue::boolean(BooleanKind::Subtract)),
                ("tool", ParameterValue::feature_ref(fid("f-tx"))),
            ],
        ),
    ]);

    let (v_natural, _, wt_natural, _) = active_geometry(&natural);
    let (v_tool_first, _, wt_tool_first, _) = active_geometry(&tool_first);

    assert_volume_near(v_natural, expected, 0.01, "natural-order subtract");
    assert_volume_near(v_tool_first, expected, 0.01, "tool-first subtract");
    assert!(
        (v_natural - v_tool_first).abs() <= expected * 0.001,
        "graph replay must not depend on authoring order: natural {v_natural} vs tool-first {v_tool_first}"
    );
    assert!(
        wt_natural && wt_tool_first,
        "the cut solid must stay watertight in both orders"
    );
}

/// A cut-extrude is deliberately not a BooleanBody relabel: it owns its closed
/// cutting profile and its extrusion vector, while naming the body feature it
/// removes material from.  Replay after the v3 persistence round-trip must
/// therefore produce the measured pocket, not an independent tool body.
#[test]
fn regen_cut_extrude_replays_a_profile_bound_pocket_after_reopen() {
    let pocket = model(vec![
        box_feature("f-plate", 0, 100.0, 60.0, 10.0),
        feature(
            "f-pocket",
            FeatureKind::CutExtrude,
            1,
            &[
                ("target", ParameterValue::feature_ref(fid("f-plate"))),
                (
                    "profile",
                    ParameterValue::profile(ProfileValue::Polygon {
                        points_mm: vec![
                            [40.0, 20.0, -2.0],
                            [60.0, 20.0, -2.0],
                            [60.0, 40.0, -2.0],
                            [40.0, 40.0, -2.0],
                        ],
                    }),
                ),
                ("dx_mm", lit(0.0)),
                ("dy_mm", lit(0.0)),
                ("dz_mm", lit(14.0)),
            ],
        ),
    ]);

    let (volume, _, watertight, faces) = active_geometry(&pocket);
    assert_volume_near(volume, PLATE - 4_000.0, 0.01, "20x20 through pocket");
    assert!(watertight, "cut-extrude result must stay watertight");
    assert!(faces > 6, "the pocket must create real interior faces, got {faces}");
}

/// Union of two overlapping boxes at the origin corner:
/// 100×60×10 ∪ 20×20×20 with a 20×20×10 overlap = 64000 mm³ exactly.
#[test]
fn regen_boolean_union_measures_the_merged_solid() {
    let natural = model(vec![
        box_feature("f-box1", 0, 100.0, 60.0, 10.0),
        box_feature("f-box2", 1, 20.0, 20.0, 20.0),
        feature(
            "f-join",
            FeatureKind::BooleanBody,
            2,
            &[
                ("kind", ParameterValue::boolean(BooleanKind::Union)),
                ("tool", ParameterValue::feature_ref(fid("f-box2"))),
            ],
        ),
    ]);
    let (volume, _, watertight, _) = active_geometry(&natural);
    assert_volume_near(volume, 64_000.0, 0.01, "union of overlapping boxes");
    assert!(watertight, "union solid must be watertight");
}

/// Intersection of the same two boxes keeps only the 20×20×10 overlap = 4000 mm³.
#[test]
fn regen_boolean_intersect_measures_only_the_overlap() {
    let natural = model(vec![
        box_feature("f-box1", 0, 100.0, 60.0, 10.0),
        box_feature("f-box2", 1, 20.0, 20.0, 20.0),
        feature(
            "f-keep",
            FeatureKind::BooleanBody,
            2,
            &[
                ("kind", ParameterValue::boolean(BooleanKind::Intersect)),
                ("tool", ParameterValue::feature_ref(fid("f-box2"))),
            ],
        ),
    ]);
    let (volume, _, watertight, _) = active_geometry(&natural);
    assert_volume_near(volume, 4_000.0, 0.01, "intersection overlap");
    assert!(watertight, "intersection solid must be watertight");
}

// ===========================================================================
// Primitives
// ===========================================================================

#[test]
fn regen_primitive_box_measures_exact_volume() {
    let (volume, centre, watertight, faces) = active_geometry(&model(vec![box_feature(
        "f-box", 0, 10.0, 20.0, 30.0,
    )]));
    assert_volume_near(volume, 6_000.0, 0.001, "10×20×30 box");
    assert_centre_near(centre, [5.0, 10.0, 15.0], 0.05, "box centre");
    assert!(watertight, "box must be watertight");
    assert_eq!(faces, 6, "box has exactly six faces");
}

#[test]
fn regen_primitive_cylinder_measures_pi_r2_h() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-cyl",
        FeatureKind::PrimitiveCylinder,
        0,
        &[("r_mm", lit(10.0)), ("h_mm", lit(20.0))],
    )]));
    assert_volume_near(volume, PI * 100.0 * 20.0, 0.01, "Ø20×20 cylinder");
    assert!(watertight, "cylinder must be watertight");
}

#[test]
fn regen_primitive_sphere_measures_four_thirds_pi_r3() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-sphere",
        FeatureKind::PrimitiveSphere,
        0,
        &[("r_mm", lit(10.0))],
    )]));
    assert_volume_near(volume, 4.0 / 3.0 * PI * 1_000.0, 0.01, "r=10 sphere");
    assert!(watertight, "sphere must be watertight");
}

#[test]
fn regen_primitive_cone_measures_frustum_volume() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-cone",
        FeatureKind::PrimitiveCone,
        0,
        &[("r1_mm", lit(10.0)), ("r2_mm", lit(4.0)), ("h_mm", lit(20.0))],
    )]));
    // V = π·h/3·(r1² + r1·r2 + r2²)
    let expected = PI * 20.0 / 3.0 * (100.0 + 40.0 + 16.0);
    assert_volume_near(volume, expected, 0.01, "cone r1=10 r2=4 h=20");
    assert!(watertight, "cone must be watertight");
}

#[test]
fn regen_primitive_torus_measures_ring_volume() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-torus",
        FeatureKind::PrimitiveTorus,
        0,
        &[("r_major_mm", lit(20.0)), ("r_minor_mm", lit(5.0))],
    )]));
    // V = 2π²·R·r²
    let expected = 2.0 * PI.powi(2) * 20.0 * 25.0;
    assert_volume_near(volume, expected, 0.01, "torus R=20 r=5");
    assert!(watertight, "torus must be watertight");
}

// ===========================================================================
// Rigid transforms
// ===========================================================================

#[test]
fn regen_translate_body_shifts_centre_and_preserves_volume() {
    let (volume, centre, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-tx",
            FeatureKind::TranslateBody,
            1,
            &[("dx_mm", lit(5.0)), ("dy_mm", lit(0.0)), ("dz_mm", lit(2.0))],
        ),
    ]));
    assert_volume_near(volume, PLATE, 0.001, "translated plate volume");
    assert_centre_near(centre, [55.0, 30.0, 7.0], 0.1, "translated centre");
    assert!(watertight, "translated solid must stay watertight");
}

#[test]
fn regen_rotate_body_preserves_volume_and_moves_centre() {
    let (volume, centre, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-rot",
            FeatureKind::RotateBody,
            1,
            &[
                ("origin_x", lit(0.0)),
                ("origin_y", lit(0.0)),
                ("origin_z", lit(0.0)),
                ("axis_dx", lit(0.0)),
                ("axis_dy", lit(0.0)),
                ("axis_dz", lit(1.0)),
                ("angle_rad", lit(TAU / 4.0)),
            ],
        ),
    ]));
    assert_volume_near(volume, PLATE, 0.001, "rotated plate volume");
    // Right-hand 90° about +Z maps (x, y) → (−y, x): plate centre (50,30,5) → (−30,50,5).
    assert_centre_near(centre, [-30.0, 50.0, 5.0], 0.1, "rotated centre");
    assert!(watertight, "rotated solid must stay watertight");
}

#[test]
fn regen_mirror_body_preserves_volume_and_mirrors_centre() {
    let (volume, centre, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-mirror",
            FeatureKind::MirrorBody,
            1,
            &[
                ("origin_x", lit(55.0)),
                ("origin_y", lit(0.0)),
                ("origin_z", lit(0.0)),
                ("normal_x", lit(1.0)),
                ("normal_y", lit(0.0)),
                ("normal_z", lit(0.0)),
            ],
        ),
    ]));
    assert_volume_near(volume, PLATE, 0.001, "mirrored plate volume");
    // Mirror about x = 55 sends x → 110 − x; plate centre (50,30,5) → (60,30,5).
    assert_centre_near(centre, [60.0, 30.0, 5.0], 0.1, "mirrored centre");
    assert!(watertight, "mirrored solid must stay watertight");
}

#[test]
fn regen_scale_body_scales_volume_by_factor_cubed() {
    let (volume, centre, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature("f-scale", FeatureKind::ScaleBody, 1, &[("factor", lit(2.0))]),
    ]));
    assert_volume_near(volume, PLATE * 8.0, 0.01, "2× scale → 8× volume");
    assert_centre_near(centre, [100.0, 60.0, 10.0], 0.1, "scaled centre");
    assert!(watertight, "scaled solid must stay watertight");
}

// ===========================================================================
// Section-based modelling
// ===========================================================================

#[test]
fn regen_extrude_profile_measures_prism_volume() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-plate",
        FeatureKind::ExtrudeProfile,
        0,
        &[
            (
                "profile",
                ParameterValue::profile(ProfileValue::Polygon {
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
    )]));
    assert_volume_near(volume, PLATE, 0.001, "extruded 100×60×10 prism");
    assert!(watertight, "extruded prism must be watertight");
}

/// SKETCH-007 (Gate 8): a lone ellipse profile extrudes through the real
/// OCCT path as a high-resolution (64-gon) prism. Closed-form target
/// π·a·b·h = π·30·12·10 ≈ 11309.73 mm³; the 64-gon polygonal approximation
/// is within ~0.16% of the true ellipse area, so a 1% tolerance proves the
/// real geometry without overfitting the discretisation.
#[test]
fn regen_extrude_ellipse_profile_measures_near_pi_ab_h() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-ell",
        FeatureKind::ExtrudeProfile,
        0,
        &[
            (
                "profile",
                ParameterValue::profile(ProfileValue::Ellipse {
                    a_mm: 30.0,
                    b_mm: 12.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                }),
            ),
            ("dx_mm", lit(0.0)),
            ("dy_mm", lit(0.0)),
            ("dz_mm", lit(10.0)),
        ],
    )]));
    let target = PI * 30.0 * 12.0 * 10.0;
    assert_volume_near(volume, target, 0.01, "extruded 30×12 ellipse ×10");
    assert!(watertight, "extruded ellipse prism must be watertight");
}

#[test]
fn regen_loft_sections_measures_frustum_volume() {
    // Ruled loft of a 20×20 square (z=0) to a 40×40 square (z=30):
    // V = h/3·(A1 + √(A1·A2) + A2) = 10·(400 + 800 + 1600) = 28000 mm³.
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-loft",
        FeatureKind::LoftSections,
        0,
        &[
            (
                "section_0",
                ParameterValue::profile(ProfileValue::Polygon {
                    points_mm: vec![
                        [-10.0, -10.0, 0.0],
                        [10.0, -10.0, 0.0],
                        [10.0, 10.0, 0.0],
                        [-10.0, 10.0, 0.0],
                    ],
                }),
            ),
            (
                "section_1",
                ParameterValue::profile(ProfileValue::Polygon {
                    points_mm: vec![
                        [-20.0, -20.0, 30.0],
                        [20.0, -20.0, 30.0],
                        [20.0, 20.0, 30.0],
                        [-20.0, 20.0, 30.0],
                    ],
                }),
            ),
            ("ruled", lit(1.0)),
        ],
    )]));
    assert_volume_near(volume, 28_000.0, 0.01, "ruled loft frustum");
    assert!(watertight, "loft solid must be watertight");
}

#[test]
fn regen_sweep_path_measures_straight_prism_volume() {
    // Circle r=2 swept 50 mm along +Z: V = π·4·50 ≈ 628.32 mm³.
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-sweep",
        FeatureKind::SweepPath,
        0,
        &[
            (
                "profile",
                ParameterValue::profile(ProfileValue::Circle {
                    r_mm: 2.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                }),
            ),
            ("spine_0_x", lit(0.0)),
            ("spine_0_y", lit(0.0)),
            ("spine_0_z", lit(0.0)),
            ("spine_1_x", lit(0.0)),
            ("spine_1_y", lit(0.0)),
            ("spine_1_z", lit(50.0)),
        ],
    )]));
    assert_volume_near(volume, PI * 4.0 * 50.0, 0.015, "straight sweep volume");
    assert!(watertight, "sweep solid must be watertight");
}

#[test]
fn regen_revolve_path_measures_pappus_torus_slice() {
    // 10×10 rectangle at radius 15 (x: 10..20) revolved 360° about +Z:
    // Pappus: V = A·2π·R̄ = 100·2π·15 ≈ 9424.78 mm³.
    let (volume, _, watertight, _) = active_geometry(&model(vec![feature(
        "f-revolve",
        FeatureKind::RevolvePath,
        0,
        &[
            (
                "profile",
                ParameterValue::profile(ProfileValue::Polygon {
                    points_mm: vec![
                        [10.0, 0.0, 0.0],
                        [20.0, 0.0, 0.0],
                        [20.0, 0.0, 10.0],
                        [10.0, 0.0, 10.0],
                    ],
                }),
            ),
            ("axis_ox", lit(0.0)),
            ("axis_oy", lit(0.0)),
            ("axis_oz", lit(0.0)),
            ("axis_dx", lit(0.0)),
            ("axis_dy", lit(0.0)),
            ("axis_dz", lit(1.0)),
            ("angle_rad", lit(TAU)),
        ],
    )]));
    assert_volume_near(volume, 100.0 * TAU * 15.0, 0.015, "revolved ring volume");
    assert!(watertight, "revolve solid must be watertight");
}

/// RevolveCutPath: the rotational counterpart of CutExtrude. A 100×100×20 plate
/// is revolve-cut by a ring (rectangle r: 25..35 from the axis, z: −5..15
/// revolved 360° about the vertical axis at the plate centre). The tool is
/// proud of the plate below and stops 5 mm above the bottom face, so the result
/// is an annular GROOVE and the plate stays ONE solid — a through ring would
/// legitimately split it into an island plus a frame (two solids), which the
/// boolean layer correctly rejects. Removed volume = π·(35²−25²)·15 ≈
/// 28274.33 mm³ (Pappus). A cut against the WRONG body would remove a
/// different volume, so this pin also proves the target is honoured.
#[test]
fn regen_revolve_cut_removes_the_revolved_tool_from_its_target() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![
        box_feature("f-target", 0, 100.0, 100.0, 20.0),
        feature(
            "f-revolve-cut",
            FeatureKind::RevolveCutPath,
            1,
            &[
                (
                    "target",
                    ParameterValue::feature_ref(fid("f-target")),
                ),
                (
                    "profile",
                    ParameterValue::profile(ProfileValue::Polygon {
                        points_mm: vec![
                            [75.0, 50.0, -5.0],
                            [85.0, 50.0, -5.0],
                            [85.0, 50.0, 15.0],
                            [75.0, 50.0, 15.0],
                        ],
                    }),
                ),
                ("axis_ox", lit(50.0)),
                ("axis_oy", lit(50.0)),
                ("axis_oz", lit(0.0)),
                ("axis_dx", lit(0.0)),
                ("axis_dy", lit(0.0)),
                ("axis_dz", lit(1.0)),
                ("angle_rad", lit(TAU)),
            ],
        ),
    ]));
    let groove = PI * (35.0 * 35.0 - 25.0 * 25.0) * 15.0;
    assert_volume_near(
        volume,
        100.0 * 100.0 * 20.0 - groove,
        0.015,
        "plate with a revolve-cut annular groove",
    );
    assert!(watertight, "revolve-cut result must stay watertight");
}

// ===========================================================================
// Material removal / modification
// ===========================================================================

/// HoleBody carves material from the active body AT THE REQUESTED PLACEMENT.
/// The replay bridge places the tool cylinder at `position` oriented along
/// `direction`, so the removed volume is exactly the tool's intersection with
/// the plate: a Ø8 tool entered 2 mm below the plate and 14 mm deep cuts a
/// clean through-hole of π·4²·10 ≈ 502.65 mm³. A tool left at the origin (the
/// pre-fix behaviour) would instead quarter-bite the plate corner ≈ 125.7 mm³,
/// which this volume pin rules out.
#[test]
fn regen_hole_body_carves_material_at_the_requested_position() {
    let (volume, _, watertight, faces) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-hole",
            FeatureKind::HoleBody,
            1,
            &[
                ("pos_x", lit(50.0)),
                ("pos_y", lit(30.0)),
                ("pos_z", lit(-2.0)),
                ("dir_x", lit(0.0)),
                ("dir_y", lit(0.0)),
                ("dir_z", lit(1.0)),
                ("radius_mm", lit(4.0)),
                ("depth_mm", lit(14.0)),
            ],
        ),
    ]));
    assert_volume_near(
        volume,
        PLATE - PI * 16.0 * 10.0,
        0.01,
        "plate with a correctly placed through-hole",
    );
    assert!(
        faces > 6,
        "the drilled plate must have more than the 6 original faces, got {faces}"
    );
    assert!(watertight, "drilled plate must stay watertight");
}

/// `through_all` ignores the authored depth and derives the tool depth from the
/// target body's bounding box, so a hole entered at the bottom face always
/// exits the top — even when the authored depth is garbage.
#[test]
fn regen_hole_through_all_exits_the_far_side_regardless_of_authored_depth() {
    let (volume, _, _, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-hole",
            FeatureKind::HoleBody,
            1,
            &[
                ("pos_x", lit(50.0)),
                ("pos_y", lit(30.0)),
                ("pos_z", lit(0.0)),
                ("dir_x", lit(0.0)),
                ("dir_y", lit(0.0)),
                ("dir_z", lit(1.0)),
                ("radius_mm", lit(4.0)),
                ("depth_mm", lit(0.5)),
                ("through_all", lit(1.0)),
            ],
        ),
    ]));
    assert_volume_near(
        volume,
        PLATE - PI * 16.0 * 10.0,
        0.01,
        "through-all hole removes the full through volume",
    );
}

/// The hole direction is honoured: entering from ABOVE along −Z must remove the
/// same through volume as entering from below along +Z. A tool that stayed +Z
/// oriented would drill upward from z=12 and remove nothing.
#[test]
fn regen_hole_direction_is_honoured() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-hole",
            FeatureKind::HoleBody,
            1,
            &[
                ("pos_x", lit(50.0)),
                ("pos_y", lit(30.0)),
                ("pos_z", lit(12.0)),
                ("dir_x", lit(0.0)),
                ("dir_y", lit(0.0)),
                ("dir_z", lit(-1.0)),
                ("radius_mm", lit(4.0)),
                ("depth_mm", lit(14.0)),
            ],
        ),
    ]));
    assert_volume_near(
        volume,
        PLATE - PI * 16.0 * 10.0,
        0.01,
        "hole entered along −Z from above",
    );
    assert!(watertight, "drilled plate must stay watertight");
}

#[test]
fn regen_fillet_edges_reduces_volume_within_bounds() {
    // 2 mm fillet on all edges of the plate: volume drops by roughly the edge
    // rounding but the solid stays closed (same bound TEST B established).
    let (volume, _, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-fillet",
            FeatureKind::FilletEdges,
            1,
            &[
                ("radius_mm", lit(2.0)),
                ("edges", ParameterValue::edge_set(EdgeSetValue::All)),
            ],
        ),
    ]));
    assert!(
        volume > 58_000.0 && volume < PLATE,
        "filleted plate volume must be in 58000..60000, got {volume}"
    );
    assert!(watertight, "filleted plate must stay watertight");
}

#[test]
fn regen_chamfer_edges_reduces_volume_within_bounds() {
    // 2 mm chamfer on all edges removes ≈ d²/2 per unit edge length
    // (680 mm total edge length ≈ 1360 mm³ minus corner corrections).
    let (volume, _, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-chamfer",
            FeatureKind::ChamferEdges,
            1,
            &[
                ("distance_mm", lit(2.0)),
                ("edges", ParameterValue::edge_set(EdgeSetValue::All)),
            ],
        ),
    ]));
    assert!(
        volume > 57_500.0 && volume < 59_900.0,
        "chamfered plate volume must be in 57500..59900, got {volume}"
    );
    assert!(watertight, "chamfered plate must stay watertight");
}

/// ShellBody hollows the plate behind an open face. The open-face parameter
/// persists a RAW kernel face id (`face_0`), and face ids are minted per shape
/// instance — explicitly NOT a durable reference (the ratified identity design
/// requires geometric selections, exactly what `EdgeSetValue` does for edges),
/// and the resolver error itself prescribes the remedy: "the original face
/// data [must be] stored alongside the ID at authoring time".
///
/// DEFECT (G1-02 finding): ShellBody cannot survive save → reopen → regen —
/// the authored id is stale in the next regeneration, so resolution fails
/// CLOSED naming the stale id (the correct fail-safe: never shell the wrong
/// face). Open-face selection must become geometric (or face data must be
/// persisted with the id) before shell features can round-trip; tracked on the
/// board. This test pins the honest dual outcome: fail-closed on staleness, or
/// — if face ids ever line up — a correctly measured hollow solid.
#[test]
fn regen_shell_body_fails_closed_on_a_stale_face_id_instead_of_shelling_blind() {
    // Authoring pass: measure the plate the user would have picked a face on.
    let base = model(vec![box_feature("f-box", 0, 100.0, 60.0, 10.0)]);
    let picked_face = {
        let result = regenerate(&base);
        result
            .document
            .active_body()
            .expect("plate must regenerate")
            .shape
            .faces[0]
            .id
    };
    eprintln!("regen_kinds: shell authored face id = {picked_face}");

    let shelled = model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-shell",
            FeatureKind::ShellBody,
            1,
            &[
                ("thickness_mm", lit(2.0)),
                ("face_0", lit(picked_face as f64)),
            ],
        ),
    ]);
    let reopened = {
        let doc = to_v3_document(&ProjectId::from_string("p-regen-kind"), &shelled);
        from_v3_document(&doc).expect("v3 document must reopen")
    };
    let authority = ApprovalAuthority::generate();
    match regenerate_model(&reopened, &authority) {
        Ok(result) => {
            // Face ids lined up this run: the hollow must still measure right —
            // 2 mm walls leave ≈14500..17000 mm³ regardless of opened face.
            let active = result
                .document
                .active_body()
                .expect("a successful shell must leave an active body");
            eprintln!(
                "regen_kinds: shell branch = SUCCEEDED (face ids lined up), volume {}",
                active.shape.volume_mm3
            );
            assert!(
                active.shape.volume_mm3 > 14_000.0 && active.shape.volume_mm3 < 18_000.0,
                "2 mm-walled hollow plate must be in 14000..18000, got {}",
                active.shape.volume_mm3
            );
            assert!(
                active.shape.face_count >= 10,
                "hollowing must add inner walls (outer + inner + rim), got {}",
                active.shape.face_count
            );
            assert!(
                active.shape.is_watertight,
                "the wall material must form a closed solid"
            );
        }
        Err(err) => {
            let msg = err.to_string();
            eprintln!("regen_kinds: shell branch = fail-closed (stale face id): {msg}");
            assert!(
                msg.contains("stale"),
                "failure must be the face-id staleness guard (fail closed, never shell \
                 the wrong face), got: {msg}"
            );
        }
    }
}

/// DraftAngle mirrors the documented honesty pattern of the existing replay
/// op test: on compatible (draftable) geometry it succeeds and preserves a
/// sane solid; on incompatible geometry it may fail gracefully — but it must
/// never return the old stub error, and a successful draft must still measure.
#[test]
fn regen_draft_angle_never_stub_errors_and_measures_when_it_succeeds() {
    let base = model(vec![box_feature("f-box", 0, 100.0, 60.0, 10.0)]);
    let picked_face = {
        let result = regenerate(&base);
        result
            .document
            .active_body()
            .expect("plate must regenerate")
            .shape
            .faces[0]
            .id
    };
    eprintln!("regen_kinds: draft authored face id = {picked_face}");

    let drafted = model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-draft",
            FeatureKind::DraftAngle,
            1,
            &[
                ("face_0", lit(picked_face as f64)),
                ("angle_rad", lit(0.1)),
                ("pull_dir_x", lit(0.0)),
                ("pull_dir_y", lit(0.0)),
                ("pull_dir_z", lit(1.0)),
            ],
        ),
    ]);

    let reopened = {
        let doc = to_v3_document(&ProjectId::from_string("p-regen-kind"), &drafted);
        from_v3_document(&doc).expect("v3 document must reopen")
    };
    let authority = ApprovalAuthority::generate();
    match regenerate_model(&reopened, &authority) {
        Ok(result) => {
            eprintln!("regen_kinds: draft branch = SUCCEEDED");
            let active = result
                .document
                .active_body()
                .expect("a successful draft must leave an active body");
            let volume = active.shape.volume_mm3;
            assert!(
                volume > 50_000.0 && volume < 70_000.0,
                "drafted plate must stay a plausible solid, got {volume}"
            );
            assert!(active.shape.is_watertight, "drafted solid must stay watertight");
        }
        Err(err) => {
            let msg = err.to_string();
            eprintln!("regen_kinds: draft branch = graceful failure: {msg}");
            assert!(
                !msg.contains("not implemented in this build"),
                "DraftAngle must not be a stub: {msg}"
            );
            assert!(
                msg.contains("f-draft"),
                "a graceful failure must still name the failing feature: {msg}"
            );
        }
    }
}

// ===========================================================================
// Patterns
// ===========================================================================

/// RectPattern: a 3×2 grid of 10 mm cubes, face-touching (spacing = cube size)
/// so the per-instance union yields ONE connected solid — the worker rejects
/// compound results ("Expected exactly one resulting Solid, got N"), and
/// `count_2` must be ≥ 2 (`PATTERN_COUNT_TOO_LOW`). Instance 0 is the original
/// (occt_ffi.rs): 6 cubes → 6000 mm³, equal cubes mean centre (15, 10, 5).
#[test]
fn regen_rect_pattern_measures_every_instance() {
    let (volume, centre, _, _) = active_geometry(&model(vec![
        box_feature("f-cube", 0, 10.0, 10.0, 10.0),
        feature(
            "f-rect",
            FeatureKind::RectPattern,
            1,
            &[
                ("dir1_x", lit(1.0)),
                ("dir1_y", lit(0.0)),
                ("dir1_z", lit(0.0)),
                ("count_1", lit(3.0)),
                ("spacing_1", lit(10.0)),
                ("dir2_x", lit(0.0)),
                ("dir2_y", lit(1.0)),
                ("dir2_z", lit(0.0)),
                ("count_2", lit(2.0)),
                ("spacing_2", lit(10.0)),
            ],
        ),
    ]));
    assert_volume_near(volume, 6_000.0, 0.01, "3×2 face-touching rect grid");
    // Equal cubes at x = 5/15/25, y = 5/15 share the mean centre.
    assert_centre_near(centre, [15.0, 10.0, 5.0], 0.5, "rect pattern centre");
}

/// CircPattern: four 10 mm cubes at the origin rotated in 90° steps (angle_rad
/// is the TOTAL spread, instances at i/count — occt_ffi.rs `circular_pattern`)
/// around +Z. Adjacent quadrant copies share a full face, so the per-instance
/// union yields ONE connected solid: 4000 mm³, mean centre (0, 0, 5) on the axis.
#[test]
fn regen_circ_pattern_measures_every_instance() {
    let (volume, centre, _, _) = active_geometry(&model(vec![
        box_feature("f-cube", 0, 10.0, 10.0, 10.0),
        feature(
            "f-circ",
            FeatureKind::CircPattern,
            1,
            &[
                ("origin_x", lit(0.0)),
                ("origin_y", lit(0.0)),
                ("origin_z", lit(0.0)),
                ("axis_dx", lit(0.0)),
                ("axis_dy", lit(0.0)),
                ("axis_dz", lit(1.0)),
                ("count", lit(4.0)),
                ("angle_rad", lit(TAU)),
            ],
        ),
    ]));
    assert_volume_near(volume, 4_000.0, 0.01, "4-instance circular pattern");
    // Four equal quadrant copies balance on the axis: mean centre (0, 0, 5).
    assert_centre_near(centre, [0.0, 0.0, 5.0], 0.5, "circ pattern centre");
}

// ===========================================================================
// Offsetting / topology repair
// ===========================================================================

#[test]
fn regen_offset_body_grows_the_plate() {
    let (volume, _, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-offset",
            FeatureKind::OffsetBody,
            1,
            &[("offset_mm", lit(1.0))],
        ),
    ]));
    // Outward offset grows the solid, but OCCT rounds convex edges, so the
    // result sits strictly between the original and the sharp-corner bound
    // (102×62×12 = 76008).
    assert!(
        volume > 61_000.0 && volume < 76_008.0,
        "1 mm outward offset must grow the plate below the sharp bound, got {volume}"
    );
    assert!(watertight, "offset solid must stay watertight");
}

#[test]
fn regen_sew_body_preserves_healthy_geometry() {
    // The sew op is proxied to clean() in the worker (documented PARTIAL:
    // tolerance_mm is accepted but unused) — on an already-valid box the
    // measured solid must be untouched.
    let (volume, _, watertight, faces) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature(
            "f-sew",
            FeatureKind::SewBody,
            1,
            &[("tolerance_mm", lit(0.01))],
        ),
    ]));
    assert_volume_near(volume, PLATE, 0.005, "sewn plate volume");
    assert!(watertight, "sewn plate must be watertight");
    assert_eq!(faces, 6, "sewing a healthy box must not split faces");
}

#[test]
fn regen_clean_body_preserves_healthy_geometry() {
    let (volume, _, watertight, faces) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 60.0, 10.0),
        feature("f-clean", FeatureKind::CleanBody, 1, &[]),
    ]));
    assert_volume_near(volume, PLATE, 0.005, "cleaned plate volume");
    assert!(watertight, "cleaned plate must be watertight");
    assert_eq!(faces, 6, "cleaning a healthy box must not split faces");
}

// ===========================================================================
// Metadata kinds (no geometry) + import
// ===========================================================================

/// WorkPlane and WorkAxis are metadata-only: replay must skip them without
/// producing bodies, and the measured plate must pass through untouched.
#[test]
fn regen_metadata_kinds_produce_no_geometry_and_leave_the_plate_intact() {
    let (volume, _, watertight, bodies) = {
        let m = model(vec![
            box_feature("f-box", 0, 100.0, 60.0, 10.0),
            feature(
                "f-plane",
                FeatureKind::WorkPlane,
                1,
                &[
                    ("origin_x", lit(0.0)),
                    ("origin_y", lit(0.0)),
                    ("origin_z", lit(0.0)),
                    ("normal_x", lit(0.0)),
                    ("normal_y", lit(0.0)),
                    ("normal_z", lit(1.0)),
                ],
            ),
            feature(
                "f-axis",
                FeatureKind::WorkAxis,
                2,
                &[
                    ("origin_x", lit(0.0)),
                    ("origin_y", lit(0.0)),
                    ("origin_z", lit(0.0)),
                    ("dir_dx", lit(0.0)),
                    ("dir_dy", lit(0.0)),
                    ("dir_dz", lit(1.0)),
                ],
            ),
        ]);
        let result = regenerate(&m);
        let active = result
            .document
            .active_body()
            .expect("the plate must remain the active body");
        (
            active.shape.volume_mm3,
            active.shape.center_mm,
            active.shape.is_watertight,
            result.document.bodies.len(),
        )
    };
    assert_volume_near(volume, PLATE, 0.001, "plate with metadata features");
    assert!(watertight, "plate must stay watertight");
    assert_eq!(
        bodies, 1,
        "WorkPlane/WorkAxis must not produce document bodies"
    );
}

/// ImportStep success path: the tracked sample asset imports and measures as
/// the box its filename declares.
#[test]
fn regen_import_step_measures_the_sample_asset() {
    let sample = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../assets/models/box_10x20x30.step");
    assert!(
        sample.is_file(),
        "sample asset missing: {}",
        sample.display()
    );
    let (volume, _, watertight, faces) = active_geometry(&model(vec![feature(
        "f-import",
        FeatureKind::ImportStep {
            path: sample.to_string_lossy().into_owned(),
        },
        0,
        &[],
    )]));
    assert_volume_near(volume, 6_000.0, 0.01, "imported 10×20×30 box");
    assert!(watertight, "imported box must be watertight");
    assert_eq!(faces, 6, "imported box has six faces");
}

// ===========================================================================
// D2-E / PART-028: SplitBody
// ===========================================================================

/// SplitBody (PART-028): a 100×80×20 box split by the z=10 plane (normal +Z)
/// must regenerate into TWO addressable bodies — piece_a (positive side,
/// 100×80×10 = 80000 mm³) and piece_b (negative side, 80000 mm³) — replacing
/// the target, conserving volume exactly, and stamping the deterministic
/// body_keys downstream features reference. This is the acceptance test the
/// design plan names `d2e_split_produces_two_addressable_bodies` plus
/// `d2e_split_roles_deterministic` and `d2e_split_volume_conservation`.
#[test]
fn regen_split_body_produces_two_addressable_pieces() {
    let split = feature(
        "f-split",
        FeatureKind::SplitBody,
        1,
        &[
            ("target", ParameterValue::feature_ref(fid("f-box"))),
            ("plane_origin_x", lit(0.0)),
            ("plane_origin_y", lit(0.0)),
            ("plane_origin_z", lit(10.0)),
            ("plane_normal_x", lit(0.0)),
            ("plane_normal_y", lit(0.0)),
            ("plane_normal_z", lit(1.0)),
        ],
    );
    let result = regenerate(&model(vec![
        box_feature("f-box", 0, 100.0, 80.0, 20.0),
        split,
    ]));
    let doc = &result.document;

    // The target is REPLACED by its two pieces (three bodies would
    // double-count the volume).
    assert_eq!(doc.bodies.len(), 2, "split must leave exactly two bodies");
    let piece_a = doc
        .bodies
        .iter()
        .find(|b| b.body_key == "f-split:piece_a")
        .expect("piece_a body_key must exist");
    let piece_b = doc
        .bodies
        .iter()
        .find(|b| b.body_key == "f-split:piece_b")
        .expect("piece_b body_key must exist");

    // Deterministic roles, both attributed to the split feature.
    assert_eq!(piece_a.produced_by_role.as_deref(), Some("piece_a"));
    assert_eq!(piece_b.produced_by_role.as_deref(), Some("piece_b"));
    assert_eq!(piece_a.feature_id.as_deref(), Some("f-split"));
    assert_eq!(piece_b.feature_id.as_deref(), Some("f-split"));

    // Closed-form halves: the z=10 plane bisects the 20 mm box exactly.
    assert_volume_near(piece_a.shape.volume_mm3, 80_000.0, 0.005, "split piece_a");
    assert_volume_near(piece_b.shape.volume_mm3, 80_000.0, 0.005, "split piece_b");
    // Volume conservation: the pieces sum to the original 160000 mm³.
    assert_volume_near(
        piece_a.shape.volume_mm3 + piece_b.shape.volume_mm3,
        160_000.0,
        0.01,
        "split volume conservation",
    );
    assert!(piece_a.shape.is_watertight && piece_b.shape.is_watertight);

    // piece_a is the active body (deterministic positive-side-first rule).
    let active = doc.active_body().expect("active body after split");
    assert_eq!(active.body_key, "f-split:piece_a");

    // Both pieces carry real STEP bytes a later operation can re-ingest.
    assert!(!piece_a.step_bytes.is_empty() && !piece_b.step_bytes.is_empty());
}

/// Splitting at a TANGENT plane (flush with the top face) must fail closed and
/// leave the caller's pre-split state untouched (the atomicity contract:
/// design `d2e_split_tangent_plane_refused` + `d2e_split_atomic_on_failure`).
/// The refusal surfaces from the boolean layer (the intersect has no common
/// volume) OR from the split's own degeneracy check — both are typed,
/// fail-closed, and mutate nothing.
#[test]
fn regen_split_tangent_plane_fails_closed_and_changes_nothing() {
    let doc = to_v3_document(
        &ProjectId::from_string("p-regen-kind"),
        &model(vec![
            box_feature("f-box", 0, 100.0, 80.0, 20.0),
            feature(
                "f-split",
                FeatureKind::SplitBody,
                1,
                &[
                    ("target", ParameterValue::feature_ref(fid("f-box"))),
                    ("plane_origin_x", lit(0.0)),
                    ("plane_origin_y", lit(0.0)),
                    // Exactly the top face: the positive-side tool touches but
                    // does not overlap the target — a degenerate split.
                    ("plane_origin_z", lit(20.0)),
                    ("plane_normal_x", lit(0.0)),
                    ("plane_normal_y", lit(0.0)),
                    ("plane_normal_z", lit(1.0)),
                ],
            ),
        ]),
    );
    let reopened = from_v3_document(&doc).expect("v3 document must reopen");
    let authority = ApprovalAuthority::generate();
    let err = regenerate_model(&reopened, &authority)
        .expect_err("a tangent split must fail closed");
    assert!(
        err.to_string().contains("BOOLEAN_FAILED")
            || err.to_string().contains("SPLIT_DEGENERATE_PIECE")
            || err.to_string().contains("SPLIT_"),
        "got: {err}"
    );
    // Fail-closed regeneration returns no document at all — the caller's
    // pre-split state is the unchanged source of truth by construction.
}

/// HelicalThread (PART-017) — a CONDITIONAL kind (the DraftAngle honesty
/// pattern). FORENSIC FINDING (2026-10-26, this test): sweeping the ridge
/// profile along the 12-points-per-revolution helix polyline FRAGMENTS on
/// the real worker for tight pitches (pitch 2: 3 solids; pitch 4 with depth
/// 0.6: 55 solids — the swept tool itself is not a single solid at the
/// polyline kinks). The op was authored and IPC/UI-wired in D2-D but never
/// runtime-proven; this test pins the TRUTH: regeneration either produces a
/// measured watertight threaded solid, or fails CLOSED with a typed error
/// naming the feature — never a stub-error, never a silent partial union.
#[test]
fn regen_helical_thread_is_real_or_fails_closed() {
    let doc = to_v3_document(
        &ProjectId::from_string("p-regen-kind"),
        &model(vec![
            feature(
                "f-cyl",
                FeatureKind::PrimitiveCylinder,
                0,
                &[("r_mm", lit(10.0)), ("h_mm", lit(30.0))],
            ),
            feature(
                "f-thread",
                FeatureKind::HelicalThreadRidge,
                1,
                &[
                    ("target", ParameterValue::feature_ref(fid("f-cyl"))),
                    ("radius_mm", lit(10.0)),
                    ("pitch_mm", lit(4.0)),
                    ("height_mm", lit(30.0)),
                    ("ridge_depth_mm", lit(0.6)),
                ],
            ),
        ]),
    );
    let reopened = from_v3_document(&doc).expect("v3 document must reopen");
    let authority = ApprovalAuthority::generate();
    match regenerate_model(&reopened, &authority) {
        Ok(result) => {
            let active = result
                .document
                .active_body()
                .expect("a successful thread leaves an active body");
            let cylinder = PI * 10.0 * 10.0 * 30.0;
            assert!(
                active.shape.volume_mm3 > cylinder,
                "a real ridge adds material: {} vs {cylinder}",
                active.shape.volume_mm3
            );
            assert!(active.shape.is_watertight, "a real thread stays watertight");
        }
        Err(err) => {
            let msg = err.to_string();
            assert!(
                !msg.contains("not implemented") && !msg.contains("stub"),
                "the thread must never stub: {msg}"
            );
            assert!(
                msg.contains("f-thread") || msg.contains("thread"),
                "a graceful failure still names the feature: {msg}"
            );
        }
    }
}

/// PathPattern (PART-036, D2-F): three FACE-TOUCHING copies of a 100×80×20
/// box along +X (path 0 → 100 → 200) union into ONE connected solid of
/// 300×80×20 = 480000 mm³. The worker rejects compound results, so the path
/// deliberately places each copy flush against the previous — and the
/// disjoint-path variant below proves THAT failure is typed, not a crash.
#[test]
fn regen_path_pattern_unions_touching_copies_into_one_solid() {
    let (volume, centre, watertight, _) = active_geometry(&model(vec![
        box_feature("f-box", 0, 100.0, 80.0, 20.0),
        feature(
            "f-path",
            FeatureKind::PathPattern,
            1,
            &[
                ("target", ParameterValue::feature_ref(fid("f-box"))),
                ("path_0_x", lit(0.0)),
                ("path_0_y", lit(0.0)),
                ("path_0_z", lit(0.0)),
                ("path_1_x", lit(100.0)),
                ("path_1_y", lit(0.0)),
                ("path_1_z", lit(0.0)),
                ("path_2_x", lit(200.0)),
                ("path_2_y", lit(0.0)),
                ("path_2_z", lit(0.0)),
            ],
        ),
    ]));
    assert_volume_near(volume, 300.0 * 80.0 * 20.0, 0.01, "three face-touching copies");
    assert!(watertight, "the unioned path pattern must stay watertight");
    // Centre of a uniform 300×80×20 bar: (150, 40, 10).
    assert!((centre[0] - 150.0).abs() < 0.5, "centre x: {}", centre[0]);
}

/// A DISJOINT path (copies that never touch) cannot union into one solid —
/// the worker's single-solid rule refuses it, and the refusal must surface
/// as a typed boolean failure (never a crash, never a silent partial union).
#[test]
fn regen_path_pattern_disjoint_copies_fail_typed() {
    let doc = to_v3_document(
        &ProjectId::from_string("p-regen-kind"),
        &model(vec![
            box_feature("f-box", 0, 100.0, 80.0, 20.0),
            feature(
                "f-path",
                FeatureKind::PathPattern,
                1,
                &[
                    ("target", ParameterValue::feature_ref(fid("f-box"))),
                    ("path_0_x", lit(0.0)),
                    ("path_0_y", lit(0.0)),
                    ("path_0_z", lit(0.0)),
                    // 500 mm away: the copy never touches the original.
                    ("path_1_x", lit(500.0)),
                    ("path_1_y", lit(0.0)),
                    ("path_1_z", lit(0.0)),
                ],
            ),
        ]),
    );
    let reopened = from_v3_document(&doc).expect("v3 document must reopen");
    let authority = ApprovalAuthority::generate();
    let err = regenerate_model(&reopened, &authority)
        .expect_err("disjoint path copies must fail closed");
    assert!(
        err.to_string().contains("BOOLEAN_FAILED")
            || err.to_string().contains("PATH_PATTERN"),
        "got: {err}"
    );
}
