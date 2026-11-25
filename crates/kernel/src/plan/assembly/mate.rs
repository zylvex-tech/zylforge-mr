//! Planned mate operations — constrain two placed components.

use crate::assembly::{
    self, AssemblyModel, ComponentId, FaceRef, MateConstraint,
};
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Record a mate constraint between two component instances, authored from an
/// approved plan.
///
/// Like insert, this is a pure mutation of the assembly document — the mate
/// is a constraint record, not geometry. Resolution and solving happen in the
/// assembly solver; this function only records the intent the user approved.
pub fn add_mate(
    plan: &OperationPlan,
    doc: &mut AssemblyModel,
) -> KernelResult<()> {
    let operation = &plan.operation;
    let (face_a, face_b, constraint) = match operation {
        PlannedOperation::MateCoincident { face_a, face_b } => {
            (face_a.clone(), face_b.clone(), MateConstraint::Coincident { face_a, face_b })
        }
        PlannedOperation::MateParallel { face_a, face_b } => {
            (face_a.clone(), face_b.clone(), MateConstraint::Parallel { face_a, face_b })
        }
        PlannedOperation::MatePerpendicular { face_a, face_b } => {
            (face_a.clone(), face_b.clone(), MateConstraint::Perpendicular { face_a, face_b })
        }
        PlannedOperation::MateDistance { face_a, face_b, distance_mm } => {
            (face_a.clone(), face_b.clone(), MateConstraint::Distance { face_a, face_b, distance_mm: *distance_mm })
        }
        PlannedOperation::MateAngle { face_a, face_b, angle_rad } => {
            (face_a.clone(), face_b.clone(), MateConstraint::Angle { face_a, face_b, angle_rad: *angle_rad })
        }
        other => {
            return Err(KernelError::Planning(format!(
                "add_mate requires a mate plan, got {other:?}"
            )))
        }
    };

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
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: face_b_key,
    };
    let operation = PlannedOperation::MateCoincident { face_a, face_b };
    OperationPlan::for_operation(operation, request)
}

/// Build a plan for a distance mate.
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
    };
    let face_b = FaceRef {
        component: ComponentId::new(component_b),
        face_id: face_b_id,
        face_key: face_b_key,
    };
    let operation = PlannedOperation::MateDistance { face_a, face_b, distance_mm };
    OperationPlan::for_operation(operation, request)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::AssemblyModel;

    #[test]
    fn mate_coincident_records_a_constraint() {
        let mut doc = AssemblyModel::new();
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
        let plan = plan_mate_distance(
            "base".into(),
            10,
            None,
            "slider".into(),
            20,
            None,
            "place slider 50 mm from base".into(),
        )
        .replace_distance(50.0);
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
            PlannedOperation::CreateBox { dx_mm: 1.0, dy_mm: 1.0, dz_mm: 1.0 },
            "not a mate".into(),
        );
        let mut doc = AssemblyModel::new();
        let err = add_mate(&plan, &mut doc).unwrap_err();
        assert!(
            err.to_string().contains("add_mate requires a mate plan"),
            "expected a typed planning error, got {err}"
        );
    }
}

trait PlanExt {
    fn replace_distance(self, distance_mm: f64) -> Self;
}

impl PlanExt for OperationPlan {
    fn replace_distance(mut self, distance_mm: f64) -> Self {
        if let PlannedOperation::MateDistance { ref mut distance_mm: d, .. } = self.operation {
            *d = distance_mm;
        }
        self
    }
}
