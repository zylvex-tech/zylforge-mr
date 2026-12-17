//! Planned mate operations — constrain two placed components.

use crate::assembly::{AssemblyModel, ComponentId, FaceRef, MateConstraint};
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Record a mate constraint between two component instances, authored from an
/// approved plan.
///
/// Like insert, this is a pure mutation of the assembly document — the mate
/// is a constraint record, not geometry. Resolution and solving happen in the
/// assembly solver; this function only records the intent the user approved.
pub fn add_mate(plan: &OperationPlan, doc: &mut AssemblyModel) -> KernelResult<()> {
    let operation = &plan.operation;
    let constraint = match operation {
        PlannedOperation::MateCoincident { face_a, face_b } => MateConstraint::Coincident {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
        },
        PlannedOperation::MateParallel { face_a, face_b } => MateConstraint::Parallel {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
        },
        PlannedOperation::MatePerpendicular { face_a, face_b } => MateConstraint::Perpendicular {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
        },
        PlannedOperation::MateDistance {
            face_a,
            face_b,
            distance_mm,
        } => MateConstraint::Distance {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            distance_mm: *distance_mm,
        },
        PlannedOperation::MateAngle {
            face_a,
            face_b,
            angle_rad,
        } => MateConstraint::Angle {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            angle_rad: *angle_rad,
        },
        // Phase 1 mate kinds: same record path, same component-existence
        // check below, so a new kind cannot skip validation.
        PlannedOperation::MateFixed { component } => MateConstraint::Fixed {
            component: ComponentId::new(component.clone()),
        },
        PlannedOperation::MateLock {
            face_a,
            face_b,
            offset_mm,
        } => MateConstraint::Lock {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            offset_mm: *offset_mm,
        },
        PlannedOperation::MateConcentric { face_a, face_b } => MateConstraint::Concentric {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
        },
        PlannedOperation::MateSymmetric {
            face_a,
            face_b,
            plane,
        } => MateConstraint::Symmetric {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            plane: plane.clone(),
        },
        PlannedOperation::MateWidth {
            tab_a,
            tab_b,
            center,
        } => MateConstraint::Width {
            tab_a: tab_a.clone(),
            tab_b: tab_b.clone(),
            center: center.clone(),
        },
        other => {
            return Err(KernelError::Planning(format!(
                "add_mate requires a mate plan, got {other:?}"
            )))
        }
    };

    // A mate that names a component the assembly does not hold can never be
    // resolved or solved; refusing it at plan time keeps dangling constraints
    // out of the document instead of letting them surface as silent misses in
    // the solver.
    let named: Vec<&ComponentId> = match &constraint {
        MateConstraint::Coincident { face_a, face_b }
        | MateConstraint::Parallel { face_a, face_b }
        | MateConstraint::Perpendicular { face_a, face_b }
        | MateConstraint::Distance { face_a, face_b, .. }
        | MateConstraint::Angle { face_a, face_b, .. }
        | MateConstraint::Lock { face_a, face_b, .. }
        | MateConstraint::Concentric { face_a, face_b } => {
            vec![&face_a.component, &face_b.component]
        }
        MateConstraint::Symmetric {
            face_a,
            face_b,
            plane,
        } => vec![&face_a.component, &face_b.component, &plane.component],
        MateConstraint::Width {
            tab_a,
            tab_b,
            center,
        } => vec![&tab_a.component, &tab_b.component, &center.component],
        MateConstraint::Fixed { component } => vec![component],
    };
    for comp in named {
        if doc.get_component(comp).is_none() {
            return Err(KernelError::Planning(format!(
                "mate references component '{}' which is not in the assembly",
                comp.0
            )));
        }
    }

    doc.add_constraint(constraint);
    Ok(())
}

/// Build a plan for a coincident mate between two face references.
pub fn plan_mate_coincident(
    component_a: String,
    face_a_id: u64,
    face_a_key: Option<String>,
    component_b: String,
    face_b_id: u64,
    face_b_key: Option<String>,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: face_a_key,
        normal: None,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: face_b_key,
        normal: None,
    };
    let operation = PlannedOperation::MateCoincident { face_a, face_b };
    OperationPlan::for_operation(operation, request)
}

/// Build a plan for a distance mate.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_distance(
    component_a: String,
    face_a_id: u64,
    face_a_key: Option<String>,
    component_b: String,
    face_b_id: u64,
    face_b_key: Option<String>,
    distance_mm: f64,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: face_a_key,
        normal: None,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: face_b_key,
        normal: None,
    };
    let operation = PlannedOperation::MateDistance {
        face_a,
        face_b,
        distance_mm,
    };
    OperationPlan::for_operation(operation, request)
}

/// Build a plan for a parallel mate. Optional normals let the solver enforce
/// the orientation instead of reporting it unsupported.
pub fn plan_mate_parallel(
    component_a: String,
    face_a_id: u64,
    face_a_normal: Option<[f64; 3]>,
    component_b: String,
    face_b_id: u64,
    face_b_normal: Option<[f64; 3]>,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: face_a_normal,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: face_b_normal,
    };
    OperationPlan::for_operation(PlannedOperation::MateParallel { face_a, face_b }, request)
}

/// Build a plan for a perpendicular mate.
pub fn plan_mate_perpendicular(
    component_a: String,
    face_a_id: u64,
    face_a_normal: Option<[f64; 3]>,
    component_b: String,
    face_b_id: u64,
    face_b_normal: Option<[f64; 3]>,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: face_a_normal,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: face_b_normal,
    };
    OperationPlan::for_operation(
        PlannedOperation::MatePerpendicular { face_a, face_b },
        request,
    )
}

/// Build a plan for an angle mate.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_angle(
    component_a: String,
    face_a_id: u64,
    face_a_normal: Option<[f64; 3]>,
    component_b: String,
    face_b_id: u64,
    face_b_normal: Option<[f64; 3]>,
    angle_rad: f64,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: face_a_normal,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: face_b_normal,
    };
    OperationPlan::for_operation(
        PlannedOperation::MateAngle {
            face_a,
            face_b,
            angle_rad,
        },
        request,
    )
}

/// Build a plan that grounds one component (Phase 1 `Fixed` mate).
pub fn plan_mate_fixed(component: String, request: String) -> OperationPlan {
    OperationPlan::for_operation(PlannedOperation::MateFixed { component }, request)
}

/// Build a plan for a lock mate: two faces held at a fixed relative
/// translation. Orientation is not constrained by this mate.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_lock(
    component_a: String,
    face_a_id: u64,
    component_b: String,
    face_b_id: u64,
    offset_mm: [f64; 3],
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: None,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: None,
    };
    OperationPlan::for_operation(
        PlannedOperation::MateLock {
            face_a,
            face_b,
            offset_mm,
        },
        request,
    )
}

/// Build a plan for a concentric mate. Normals are carried when known: with
/// them the solver enforces axis alignment; without it the mate is reported
/// unsupported rather than silently skipped.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_concentric(
    component_a: String,
    face_a_id: u64,
    face_a_normal: Option<[f64; 3]>,
    component_b: String,
    face_b_id: u64,
    face_b_normal: Option<[f64; 3]>,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: face_a_normal,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: face_b_normal,
    };
    OperationPlan::for_operation(PlannedOperation::MateConcentric { face_a, face_b }, request)
}

/// Build a plan for a symmetric mate: `face_b` mirrors `face_a` about the
/// plane whose point/normal `plane` supplies.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_symmetric(
    component_a: String,
    face_a_id: u64,
    component_b: String,
    face_b_id: u64,
    plane_component: String,
    plane_face_id: u64,
    request: String,
) -> OperationPlan {
    let face_a = FaceRef {
        component: ComponentId::new(component_a),
        face_id: face_a_id,
        face_key: None,
        normal: None,
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: None,
        normal: None,
    };
    let plane = FaceRef {
        component: ComponentId::new(plane_component),
        face_id: plane_face_id,
        face_key: None,
        normal: None,
    };
    OperationPlan::for_operation(
        PlannedOperation::MateSymmetric {
            face_a,
            face_b,
            plane,
        },
        request,
    )
}

/// Build a plan for a width mate: `center` sits at the midpoint between the
/// two tabs.
#[allow(clippy::too_many_arguments)]
pub fn plan_mate_width(
    tab_a_component: String,
    tab_a_id: u64,
    tab_b_component: String,
    tab_b_id: u64,
    center_component: String,
    center_id: u64,
    request: String,
) -> OperationPlan {
    let tab_a = FaceRef {
        component: ComponentId::new(tab_a_component),
        face_id: tab_a_id,
        face_key: None,
        normal: None,
    };
    let tab_b = FaceRef {
        component: ComponentId::new(tab_b_component),
        face_id: tab_b_id,
        face_key: None,
        normal: None,
    };
    let center = FaceRef {
        component: ComponentId::new(center_component),
        face_id: center_id,
        face_key: None,
        normal: None,
    };
    OperationPlan::for_operation(
        PlannedOperation::MateWidth {
            tab_a,
            tab_b,
            center,
        },
        request,
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{AssemblyModel, ComponentInstance};

    #[test]
    fn mate_coincident_records_a_constraint() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        doc.add_component(ComponentInstance::new("b", "B", "fb"));
        let plan = plan_mate_coincident(
            "a".into(),
            1,
            None,
            "b".into(),
            2,
            None,
            "mate face 1 on A to face 2 on B".into(),
        );
        add_mate(&plan, &mut doc).expect("mate must succeed");
        assert_eq!(doc.constraints.len(), 1);
        match &doc.constraints[0] {
            MateConstraint::Coincident { face_a, face_b } => {
                assert_eq!(face_a.component.0, "a");
                assert_eq!(face_b.component.0, "b");
            }
            other => panic!("expected Coincident, got {other:?}"),
        }
    }

    #[test]
    fn mate_distance_records_a_distance_constraint() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("base", "Base", "fbase"));
        doc.add_component(ComponentInstance::new("slider", "Slider", "fslider"));
        let plan = plan_mate_distance(
            "base".into(),
            10,
            None,
            "slider".into(),
            20,
            None,
            50.0,
            "place slider 50 mm from base".into(),
        );
        add_mate(&plan, &mut doc).expect("mate must succeed");
        assert_eq!(doc.constraints.len(), 1);
        match &doc.constraints[0] {
            MateConstraint::Distance { distance_mm, .. } => {
                assert_eq!(*distance_mm, 50.0);
            }
            other => panic!("expected Distance, got {other:?}"),
        }
    }

    #[test]
    fn mate_rejects_a_non_mate_plan() {
        let plan = OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 1.0,
                dy_mm: 1.0,
                dz_mm: 1.0,
            },
            "not a mate",
        );
        let mut doc = AssemblyModel::new();
        let err = add_mate(&plan, &mut doc).unwrap_err();
        assert!(
            err.to_string().contains("add_mate requires a mate plan"),
            "expected a typed planning error, got {err}"
        );
    }

    /// Every Phase 1 mate kind must record its constraint through the same
    /// approved path as the original five - a plan that parses but silently
    /// fails at add_mate would leave the UI offering a mate the kernel refuses.
    #[test]
    fn phase1_mates_record_their_constraints() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("base", "Base", "fbase"));
        doc.add_component(ComponentInstance::new("plate", "Plate", "fplate"));
        doc.add_component(ComponentInstance::new("pin", "Pin", "fpin"));

        // (plan, records-the-expected-constraint?, kind name)
        type MateCase = (OperationPlan, fn(&MateConstraint) -> bool, &'static str);
        let cases: Vec<MateCase> = vec![
            (
                plan_mate_fixed("base".into(), "ground the base".into()),
                |c| matches!(c, MateConstraint::Fixed { component } if component.0 == "base"),
                "Fixed",
            ),
            (
                plan_mate_lock(
                    "base".into(),
                    1,
                    "plate".into(),
                    2,
                    [10.0, 0.0, -5.0],
                    "hold the plate at an offset".into(),
                ),
                |c| matches!(c, MateConstraint::Lock { offset_mm, .. } if *offset_mm == [10.0, 0.0, -5.0]),
                "Lock",
            ),
            (
                plan_mate_concentric(
                    "base".into(),
                    1,
                    Some([0.0, 0.0, 1.0]),
                    "pin".into(),
                    2,
                    Some([0.0, 0.0, 1.0]),
                    "align the pin axis".into(),
                ),
                |c| matches!(c, MateConstraint::Concentric { .. }),
                "Concentric",
            ),
            (
                plan_mate_symmetric(
                    "plate".into(),
                    1,
                    "pin".into(),
                    2,
                    "base".into(),
                    9,
                    "mirror the pin about the base plane".into(),
                ),
                |c| matches!(c, MateConstraint::Symmetric { .. }),
                "Symmetric",
            ),
            (
                plan_mate_width(
                    "plate".into(),
                    1,
                    "pin".into(),
                    2,
                    "base".into(),
                    3,
                    "center the base between the tabs".into(),
                ),
                |c| matches!(c, MateConstraint::Width { .. }),
                "Width",
            ),
        ];

        for (plan, predicate, name) in cases {
            add_mate(&plan, &mut doc).unwrap_or_else(|e| panic!("{name} mate must record: {e}"));
            let last = doc
                .constraints
                .last()
                .unwrap_or_else(|| panic!("{name} mate recorded no constraint"));
            assert!(predicate(last), "{name}: wrong constraint {last:?}");
        }
        assert_eq!(doc.constraints.len(), 5);
    }

    /// A Phase 1 mate naming a component the assembly does not hold is
    /// refused at record time, exactly like the original five.
    #[test]
    fn phase1_mates_reject_unknown_components() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("base", "Base", "fbase"));

        let plans = vec![
            plan_mate_fixed("ghost".into(), "ground nothing".into()),
            plan_mate_lock("base".into(), 1, "ghost".into(), 2, [0.0; 3], "lock".into()),
            plan_mate_concentric(
                "base".into(),
                1,
                None,
                "ghost".into(),
                2,
                None,
                "concentric".into(),
            ),
            plan_mate_symmetric(
                "base".into(),
                1,
                "ghost".into(),
                2,
                "base".into(),
                3,
                "symmetric".into(),
            ),
            plan_mate_width(
                "base".into(),
                1,
                "ghost".into(),
                2,
                "base".into(),
                3,
                "width".into(),
            ),
        ];
        for plan in plans {
            let err = add_mate(&plan, &mut doc).expect_err("unknown component must be refused");
            assert!(
                err.to_string().contains("not in the assembly"),
                "expected a typed refusal, got {err}"
            );
        }
        assert!(
            doc.constraints.is_empty(),
            "no dangling mate may be recorded"
        );
    }

    /// The approved operation is what crosses the IPC boundary: the five new
    /// kinds must survive JSON round-trip under their snake_case tags.
    #[test]
    fn phase1_mate_plans_survive_json_round_trip() {
        let plans = vec![
            plan_mate_fixed("base".into(), "ground".into()),
            plan_mate_lock("a".into(), 1, "b".into(), 2, [1.0, 2.0, 3.0], "lock".into()),
            plan_mate_concentric(
                "a".into(),
                1,
                None,
                "b".into(),
                2,
                None,
                "concentric".into(),
            ),
            plan_mate_symmetric(
                "a".into(),
                1,
                "b".into(),
                2,
                "c".into(),
                3,
                "symmetric".into(),
            ),
            plan_mate_width("a".into(), 1, "b".into(), 2, "c".into(), 3, "width".into()),
        ];
        let expected = [
            "mate_fixed",
            "mate_lock",
            "mate_concentric",
            "mate_symmetric",
            "mate_width",
        ];
        for (plan, tag) in plans.into_iter().zip(expected) {
            let json = serde_json::to_string(&plan.operation).expect("serialize");
            assert!(
                json.contains(&format!("\"op\":\"{tag}\"")),
                "missing {tag} tag: {json}"
            );
            let back: PlannedOperation = serde_json::from_str(&json).expect("deserialize");
            assert_eq!(back, plan.operation, "{tag} must round-trip verbatim");
            // Provenance bytes must be stable across the round trip: the
            // approval digest is computed from canonical_bytes.
            assert_eq!(
                back.canonical_bytes(),
                plan.operation.canonical_bytes(),
                "{tag} canonical bytes must survive serialization"
            );
        }
    }
}
