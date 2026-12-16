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
}
