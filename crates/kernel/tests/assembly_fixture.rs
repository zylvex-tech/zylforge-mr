//! End-to-end assembly fixture: the reference-product acceptance path.
//!
//! This is the single executable definition of "assembly works" that the
//! capability registry cites for ASM-004/ASM-010. It exercises the same public
//! surface the desktop commands use — approved plans in, assembly document out —
//! so a change that breaks the IPC path breaks this test rather than only the
//! UI.
//!
//! Coverage:
//!   1. three components inserted from `InsertComponent` plans,
//!   2. all five mate kinds recorded from `Mate*` plans,
//!   3. the positional solver converges and reports DOF,
//!   4. orientation mates are reported as unsupported, not silently satisfied,
//!   5. the document survives a JSON round trip (the desktop's session shape),
//!   6. interference reports nothing for bodies that were never imported.

use zylforge_kernel::assembly::{
    detect_interference, AssemblyModel, ComponentId, FaceRef, MateConstraint,
};
use zylforge_kernel::plan::assembly::{insert, mate};
use zylforge_kernel::plan::{OperationPlan, PlannedOperation};

/// Build an `OperationPlan` the way the planner does: an operation plus the
/// user's request text, ready for approval.
fn plan(operation: PlannedOperation, request: &str) -> OperationPlan {
    OperationPlan::for_operation(operation, request.to_string())
}

fn face(component: &ComponentId, face_id: u64) -> FaceRef {
    FaceRef::transient(component.clone(), face_id)
}

#[test]
fn assembly_fixture_inserts_mates_solves_and_persists() {
    let mut doc = AssemblyModel::new();

    // 1. Insert the three parts of the fixture, each against a feature that
    //    supplies its geometry. `insert` mints the component id, so it is read
    //    back from the document rather than assumed.
    for feature in ["base-plate", "bracket", "cover"] {
        let p = insert::plan_insert_component(
            feature.to_string(),
            None,
            false,
            format!("insert {feature}"),
        );
        insert::insert_component(&p, &mut doc).expect("insert must succeed");
    }
    assert_eq!(doc.components.len(), 3, "three components inserted");

    let base = doc.components[0].id.clone();
    let bracket = doc.components[1].id.clone();
    let cover = doc.components[2].id.clone();

    // The base is the ground; the other two are free, placed apart so the
    // mates have something to actually correct. Positions are written straight
    // into the transform so this fixture depends only on the kernel's public
    // surface (no direct glam dependency in an integration test).
    doc.get_component_mut(&base).expect("base exists").fixed = true;
    {
        let b = doc.get_component_mut(&bracket).expect("bracket exists");
        b.transform[3][0] = 100.0;
    }
    {
        let c = doc.get_component_mut(&cover).expect("cover exists");
        c.transform[3][2] = 60.0;
    }

    // 2. All five mate kinds, recorded from approved plans only.
    let mates = [
        PlannedOperation::MateCoincident {
            face_a: face(&base, 1),
            face_b: face(&bracket, 1),
        },
        PlannedOperation::MateDistance {
            face_a: face(&bracket, 2),
            face_b: face(&cover, 1),
            distance_mm: 15.0,
        },
        PlannedOperation::MateParallel {
            face_a: face(&base, 2),
            face_b: face(&cover, 2),
        },
        PlannedOperation::MatePerpendicular {
            face_a: face(&base, 3),
            face_b: face(&bracket, 2),
        },
        PlannedOperation::MateAngle {
            face_a: face(&base, 1),
            face_b: face(&cover, 1),
            angle_rad: std::f64::consts::FRAC_PI_2,
        },
    ];
    for operation in mates {
        let p = plan(operation, "mate the fixture");
        mate::add_mate(&p, &mut doc).expect("mate must succeed");
    }
    assert_eq!(doc.constraints.len(), 5, "five mates recorded");
    assert!(matches!(
        doc.constraints[0],
        MateConstraint::Coincident { .. }
    ));

    // 3. Solve. Two free components = 6 translational DOF, minus the two
    //    scalar rows (coincident + distance) the positional solver enforces.
    let result = doc.solve(500, 0.01);
    assert!(
        result.converged,
        "the positional mates must converge: {result:?}"
    );
    assert_eq!(result.dof, 4, "6 free - 2 enforced rows: {result:?}");

    // 4. The three orientation mates are named, not quietly dropped.
    assert_eq!(
        result.unsupported,
        vec![
            "parallel".to_string(),
            "perpendicular".to_string(),
            "angle".to_string()
        ],
        "orientation mates must be reported as unsupported"
    );

    // The coincident mate actually moved the bracket onto the base.
    let base_pos = doc.get_component(&base).expect("base").position().length();
    let bracket_pos = doc
        .get_component(&bracket)
        .expect("bracket")
        .position()
        .length();
    assert!(base_pos < 1e-9, "the fixed base must not move");
    assert!(
        bracket_pos < 0.05,
        "coincident must bring the bracket to the base, got {bracket_pos}"
    );

    // 5. The document is the session's persisted shape: JSON must round-trip
    //    without losing components or constraints (the desktop keeps exactly
    //    this value in `AppState::assembly`).
    let json = serde_json::to_string(&doc).expect("assembly serializes");
    let restored: AssemblyModel = serde_json::from_str(&json).expect("assembly deserializes");
    assert_eq!(restored.components.len(), doc.components.len());
    assert_eq!(restored.constraints.len(), doc.constraints.len());
    assert_eq!(restored.positional_dof(), doc.positional_dof());

    // 6. Interference is honest about what it knows. These components reference
    //    features whose STEP bytes were never imported, so overlap cannot be
    //    proven either way. The check must say so — naming the missing feature —
    //    rather than reporting a clean bill of health from bounding boxes.
    let err = detect_interference(&doc, &[])
        .expect_err("an unimported component must not report as interference-free");
    let message = err.to_string();
    assert!(
        message.contains("is not in the geometry document"),
        "the error must name the real cause, got: {message}"
    );

    // An empty assembly is vacuously free of interference, and that is a fact
    // about the model — not a guess.
    let empty = detect_interference(&AssemblyModel::new(), &[])
        .expect("an empty assembly needs no geometry");
    assert!(!empty.has_interference);
    assert!(empty.pairs.is_empty());
}
