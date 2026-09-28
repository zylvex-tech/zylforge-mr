//! End-to-end v2 session tests against the REAL `zylforge-step-parser --session`
//! worker subprocess. These are the F2 acceptance evidence: a real worker session
//! executes the supported operations (create_box / create_cylinder / transform),
//! survives per-request errors, and the kernel client contains child crashes.
//!
//! The binary-under-test is `CARGO_BIN_EXE_zylforge-step-parser`, which Cargo
//! sets for this crate's own binary. The kernel's `SessionClient` spawns it with
//! `--session` and drives the negotiated NDJSON protocol.

use serde_json::json;
use zylforge_kernel::geometry::isolated_parser::{
    locate_step_parser_binary, STEP_PARSER_PROTOCOL_VERSION,
};
use zylforge_kernel::geometry::occt_ffi::{BooleanOp, EdgeSelection, SketchProfile};
use zylforge_kernel::geometry::session::SessionClient;

fn parser_bin() -> std::path::PathBuf {
    // Prefer the binary Cargo built for this crate; fall back to the locator so
    // the suite also works when invoked from the kernel workspace.
    let via_env = std::env::var_os("CARGO_BIN_EXE_zylforge-step-parser")
        .map(std::path::PathBuf::from)
        .filter(|p| p.is_file());
    via_env
        .or_else(locate_step_parser_binary)
        .expect("zylforge-step-parser binary must be built before running session tests")
}

// PR1: a real worker session negotiates and creates a box with the correct volume.
#[test]
fn pr1_real_session_create_box() {
    let mut session = SessionClient::start(Some(&parser_bin()))
        .expect("v2 session must start against the real worker");
    let data = session
        .create_box(100.0, 50.0, 20.0)
        .expect("create_box must succeed over the session");
    assert!(
        (data.volume_mm3 - 100_000.0).abs() < 1e-6,
        "box volume must be measured by OCCT, got {}",
        data.volume_mm3
    );
    assert_eq!(data.face_count, 6);
    assert_eq!(data.edge_count, 12);
    assert!(data.is_watertight, "protocol shape must be watertight");
    session.close().expect("session close must succeed");
}

// PR2: cylinder volume is measured by OCCT (V = π r² h).
#[test]
fn pr2_real_session_create_cylinder() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    let data = session.create_cylinder(10.0, 20.0).unwrap();
    let expected = std::f64::consts::PI * 10.0 * 10.0 * 20.0; // ~6283.185
    assert!(
        (data.volume_mm3 - expected).abs() < 1e-3,
        "cylinder volume must be π r² h, got {}",
        data.volume_mm3
    );
    session.close().unwrap();
}

// PR3: transform translates the active shape (no file round trip in-session).
#[test]
fn pr3_real_session_transform_chains() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    let box_data = session.create_box(100.0, 50.0, 20.0).unwrap();
    let before = box_data.center_mm[0];
    assert!(
        (before - 50.0).abs() < 1e-6,
        "box center x before = {before}"
    );

    let moved = session.transform(10.0, 0.0, 0.0).unwrap();
    assert!(
        (moved.center_mm[0] - 60.0).abs() < 1e-6,
        "translated center x = {}",
        moved.center_mm[0]
    );
    assert!(
        (moved.volume_mm3 - box_data.volume_mm3).abs() < 1e-6,
        "volume preserved under translation"
    );
    session.close().unwrap();
}

// PR4: an unknown op returns a recoverable error and the session keeps serving.
#[test]
fn pr4_real_session_unknown_op_recoverable() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    let err = session
        .request_raw("frobnicate", json!({}))
        .expect_err("unknown op must error");
    assert!(
        err.to_string().contains("PROTOCOL_UNKNOWN_OP"),
        "error must be structured, got: {err}"
    );
    // Session still alive: a valid op right after must succeed.
    let data = session.create_box(10.0, 10.0, 10.0).unwrap();
    assert!((data.volume_mm3 - 1000.0).abs() < 1e-6);
    session.close().unwrap();
}

// PR5: crash containment — killing the worker turns the next call into a clean
// error (never a parent panic) — and the v1 CLI path is still intact.
#[test]
fn pr5_real_session_crash_containment_and_v1_intact() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    session.kill().expect("killing the worker must be safe");
    let err = session
        .create_box(10.0, 10.0, 10.0)
        .expect_err("call after worker death must be a clean error, not a panic");
    assert!(
        err.to_string().contains("session"),
        "error must be a structured session error, got: {err}"
    );

    // v1 path unchanged: the positional CLI still emits exactly one v1 message.
    assert_eq!(
        STEP_PARSER_PROTOCOL_VERSION, 1,
        "v1 protocol version constant must remain 1"
    );
    let bin = parser_bin();
    let out = std::process::Command::new(&bin)
        .arg("--create-box")
        .arg("100")
        .arg("50")
        .arg("20")
        .output()
        .expect("v1 binary must run");
    assert!(out.status.success(), "v1 create-box must exit 0");
    let stdout = String::from_utf8_lossy(&out.stdout);
    let v1: serde_json::Value =
        serde_json::from_str(stdout.trim()).expect("v1 output must be a single JSON object");
    assert_eq!(v1["ok"], "true", "v1 ok must be the string \"true\"");
    assert!(
        (v1["data"]["volume_mm3"].as_f64().unwrap() - 100_000.0).abs() < 1e-6,
        "v1 box volume unchanged"
    );
}

// ---------------------------------------------------------------------------
// PR6–PR9: the modelling operations, over a REAL worker session. These are the
// difference between a primitive viewer and a CAD tool — a part that cannot be
// expressed as a single primitive, built end-to-end over NDJSON.
// ---------------------------------------------------------------------------

// PR6: extrude an L-section over the session. Cross-section 40x10 + 10x20 =
// 600 mm², extruded 100 mm → 60 000 mm³, worked out by hand.
#[test]
fn pr6_real_session_extrude_l_beam() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    let profile = SketchProfile::Polygon {
        points_mm: vec![
            [0.0, 0.0, 0.0],
            [40.0, 0.0, 0.0],
            [40.0, 10.0, 0.0],
            [10.0, 10.0, 0.0],
            [10.0, 30.0, 0.0],
            [0.0, 30.0, 0.0],
        ],
    };
    let data = session
        .extrude(&profile, [0.0, 0.0, 100.0])
        .expect("extrude must succeed over the session");
    assert!(
        (data.volume_mm3 - 60_000.0).abs() < 0.01,
        "L-beam volume must be 60000 mm^3, got {}",
        data.volume_mm3
    );
    assert_eq!(data.face_count, 8, "an L-section prism has 8 faces");
    assert!(data.is_watertight);
    session.close().unwrap();
}

// PR7: a drilled plate over the session. Two slots, one boolean subtract, and the
// volume must equal 100x60x10 minus one Ø8 through-hole.
#[test]
fn pr7_real_session_boolean_subtract_drills_a_hole() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();

    session.create_box(100.0, 60.0, 10.0).expect("plate");
    let plate_slot = session.active_slot().expect("plate slot").to_string();

    session.create_cylinder(4.0, 30.0).expect("drill");
    session
        .transform(50.0, 30.0, -10.0)
        .expect("position drill");
    let drill_slot = session.active_slot().expect("drill slot").to_string();

    let drilled = session
        .boolean(BooleanOp::Subtract, &drill_slot, Some(&plate_slot))
        .expect("through-hole cut must succeed over the session");

    let expected = 60_000.0 - std::f64::consts::PI * 16.0 * 10.0;
    assert!(
        (drilled.volume_mm3 - expected).abs() < 0.5,
        "drilled plate must measure ~{expected:.2} mm^3, got {}",
        drilled.volume_mm3
    );
    assert!(drilled.is_watertight, "a drilled plate is still closed");
    assert!(
        drilled.face_count > 6,
        "the hole must add faces, got {}",
        drilled.face_count
    );
    session.close().unwrap();
}

// PR10: the REPLAY BRIDGE. An approved parametric operation is executed against a
// document, the worker measures the result, and the new body's STEP bytes come back
// so the next operation can consume them. This is what makes a saved model
// executable rather than merely re-plannable.
#[test]
fn pr10_replay_bridge_builds_a_part_through_the_document() {
    use zylforge_kernel::approval::ApprovalAuthority;
    use zylforge_kernel::model::{BooleanKind, EdgeSetValue, ProfileValue};
    use zylforge_kernel::plan::{
        authorize_plan, execute_feature_with_document, ApprovedOperation, GeometryDocument,
        OperationPlan, PlannedOperation,
    };

    let authority = ApprovalAuthority::generate();
    let mut doc = GeometryDocument::default();

    // Helper: wrap an operation in a plan, authorize it, and execute it as a feature.
    let run = |operation: PlannedOperation, feature: &str, doc: &mut GeometryDocument| {
        let mut plan = OperationPlan::for_operation(operation, "replay-bridge test");
        authorize_plan(&mut plan, &authority).expect("plan must authorize");
        let approved = ApprovedOperation::from(&plan);
        execute_feature_with_document(&approved, &authority, doc, feature)
    };

    // 1. Extrude a 100x60 plate 10 mm — stateless, no input body.
    let plate = run(
        PlannedOperation::ExtrudeProfile {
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
        },
        "f-plate",
        &mut doc,
    )
    .expect("the plate must extrude through the replay bridge");
    assert!(
        (plate.volume_mm3 - 60_000.0).abs() < 0.01,
        "plate volume must be 60000 mm^3, got {}",
        plate.volume_mm3
    );
    assert!(
        !doc.active_body().unwrap().step_bytes.is_empty(),
        "the bridge must return STEP bytes so the next operation can consume them"
    );

    // 2. A drill cylinder, positioned. These go through the existing v1 paths and
    //    must still be attributed to their feature so the boolean can find them.
    run(
        PlannedOperation::CreateCylinder {
            r_mm: 4.0,
            h_mm: 30.0,
        },
        "f-drill-raw",
        &mut doc,
    )
    .expect("drill must create");
    run(
        PlannedOperation::TranslateActive {
            dx_mm: 50.0,
            dy_mm: 30.0,
            dz_mm: -10.0,
        },
        "f-drill",
        &mut doc,
    )
    .expect("drill must position");

    // 3. Make the plate active again, then cut it with the drill BY FEATURE NAME.
    doc.active_body_id = Some(
        doc.bodies
            .iter()
            .find(|b| b.feature_id.as_deref() == Some("f-plate"))
            .expect("the plate body must still be in the document")
            .id
            .clone(),
    );
    let drilled = run(
        PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-drill".into(),
        },
        "f-cut",
        &mut doc,
    )
    .expect("the cut must replay through the session");

    let expected = 60_000.0 - std::f64::consts::PI * 16.0 * 10.0;
    assert!(
        (drilled.volume_mm3 - expected).abs() < 0.5,
        "drilled plate must measure ~{expected:.2} mm^3, got {}",
        drilled.volume_mm3
    );
    assert!(drilled.is_watertight);

    // 4. Round the top rim of the drilled plate.
    let part = run(
        PlannedOperation::FilletActive {
            radius_mm: 2.0,
            edges: EdgeSetValue::AtZ {
                z_mm: 10.0,
                tol_mm: 1e-6,
            },
        },
        "f-rim",
        &mut doc,
    )
    .expect("the fillet must replay through the session");
    assert!(
        part.volume_mm3 < drilled.volume_mm3,
        "rounding the rim removes material: {} vs {}",
        part.volume_mm3,
        drilled.volume_mm3
    );
    assert!(part.is_watertight);
}

// PR11: a boolean whose tool body is not in the document must fail by name rather
// than silently cutting nothing.
#[test]
fn pr11_replay_bridge_reports_a_missing_tool_body_by_name() {
    use zylforge_kernel::approval::ApprovalAuthority;
    use zylforge_kernel::model::BooleanKind;
    use zylforge_kernel::plan::{
        authorize_plan, execute_with_document, ApprovedOperation, GeometryDocument, OperationPlan,
        PlannedOperation,
    };

    let authority = ApprovalAuthority::generate();
    let mut doc = GeometryDocument::default();

    let mut make = OperationPlan::for_operation(
        PlannedOperation::CreateBox {
            dx_mm: 20.0,
            dy_mm: 20.0,
            dz_mm: 20.0,
        },
        "make a body",
    );
    authorize_plan(&mut make, &authority).unwrap();
    execute_with_document(&ApprovedOperation::from(&make), &authority, &mut doc).unwrap();

    let mut cut = OperationPlan::for_operation(
        PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-nonexistent".into(),
        },
        "cut with a missing tool",
    );
    authorize_plan(&mut cut, &authority).unwrap();
    let error = execute_with_document(&ApprovedOperation::from(&cut), &authority, &mut doc)
        .expect_err("a cut with no tool body must fail")
        .to_string();
    assert!(
        error.contains("f-nonexistent"),
        "the error must name the missing tool feature: {error}"
    );
}

#[test]
fn pr8_real_session_fillet_and_chamfer() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();
    let cube = session.create_box(20.0, 20.0, 20.0).expect("cube");
    let cube_slot = session.active_slot().expect("cube slot").to_string();

    let rounded = session
        .fillet(3.0, &EdgeSelection::All, Some(&cube_slot))
        .expect("fillet must succeed over the session");
    assert!(
        rounded.volume_mm3 < cube.volume_mm3,
        "rounding removes material: {} vs {}",
        rounded.volume_mm3,
        cube.volume_mm3
    );
    assert!(rounded.is_watertight);

    let beveled = session
        .chamfer(
            3.0,
            &EdgeSelection::AtZ {
                z_mm: 20.0,
                tol_mm: 1e-6,
            },
            Some(&cube_slot),
        )
        .expect("chamfer must succeed over the session");
    assert!(
        beveled.volume_mm3 < cube.volume_mm3 && beveled.volume_mm3 > rounded.volume_mm3,
        "bevelling 4 top edges removes less than rounding all 12: cube {} chamfer {} fillet {}",
        cube.volume_mm3,
        beveled.volume_mm3,
        rounded.volume_mm3
    );
    session.close().unwrap();
}

// PR9: a full part in one session — plate, drill, cut, fillet the rim — then
// prove a bad modelling request stays RECOVERABLE and the session continues.
#[test]
fn pr9_real_session_builds_a_part_and_survives_a_bad_operation() {
    let mut session = SessionClient::start(Some(&parser_bin())).unwrap();

    session.create_box(60.0, 40.0, 8.0).expect("plate");
    let plate_slot = session.active_slot().unwrap().to_string();
    session.create_cylinder(5.0, 24.0).expect("drill");
    session.transform(30.0, 20.0, -8.0).expect("position");
    let drill_slot = session.active_slot().unwrap().to_string();
    let drilled = session
        .boolean(BooleanOp::Subtract, &drill_slot, Some(&plate_slot))
        .expect("cut");
    let drilled_slot = session.active_slot().unwrap().to_string();

    // An impossible fillet is a recoverable error, not a dead session.
    let err = session
        .fillet(500.0, &EdgeSelection::All, Some(&drilled_slot))
        .expect_err("a 500 mm round on an 8 mm plate must fail");
    assert!(
        err.to_string().contains("BLEND") || err.to_string().contains("OPERATION_"),
        "expected a typed blend failure, got: {err}"
    );

    // Same session, sane radius: the part completes.
    let part = session
        .fillet(
            2.0,
            &EdgeSelection::AtZ {
                z_mm: 8.0,
                tol_mm: 1e-6,
            },
            Some(&drilled_slot),
        )
        .expect("the session must still work after a failed operation");
    assert!(part.is_watertight);
    assert!(
        part.volume_mm3 < drilled.volume_mm3,
        "filleting the rim removes material"
    );
    session.close().unwrap();
}
