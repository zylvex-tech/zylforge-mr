//! Planned insert operations — place a component body into the assembly.

use crate::assembly::ComponentInstance;
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Insert a component into an assembly from an already-approved plan.
///
/// The assembly model itself is plain data — insert is a pure mutation of the
/// assembly document, the same discipline the planner uses elsewhere: no
/// geometry is built here, no approval is issued here. The assembly document
/// is the authority on which bodies are placed where; insert just records a
/// new placed instance against the feature that supplies its geometry.
pub fn insert_component(
    plan: &OperationPlan,
    doc: &mut crate::assembly::AssemblyModel,
) -> KernelResult<()> {
    let operation = &plan.operation;
    let feature_id = match operation {
        PlannedOperation::InsertComponent { feature_id, .. } => feature_id.clone(),
        other => {
            return Err(KernelError::Planning(format!(
                "insert_component requires an InsertComponent plan, got {other:?}"
            )))
        }
    };

    let id = uuid::Uuid::new_v4().to_string();
    // The display name keeps the feature id for provenance and a short id
    // suffix so two instances of the same feature are distinguishable in the
    // list instead of collapsing into one unreadable row.
    let instance = ComponentInstance::new(
        id.clone(),
        format!("inserted:{feature_id}:{}", &id[..8]),
        feature_id.clone(),
    );
    doc.add_component(instance);
    Ok(())
}

/// Build a plan that inserts an existing feature's body into the assembly.
pub fn plan_insert_component(
    feature_id: String,
    request: String,
) -> OperationPlan {
    let operation = PlannedOperation::InsertComponent { feature_id };
    OperationPlan::for_operation(operation, request)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::AssemblyModel;

    #[test]
    fn insert_component_adds_the_referenced_feature_as_an_instance() {
        let mut doc = AssemblyModel::new();
        let plan = plan_insert_component("bracket-a".into(), "insert bracket-a into assembly".into());
        insert_component(&plan, &mut doc).expect("insert must succeed");
        assert_eq!(doc.components.len(), 1);
        assert_eq!(doc.components[0].feature_id, "bracket-a");
    }

    #[test]
    fn insert_component_cannot_be_run_from_a_non_insert_plan() {
        let plan = OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 10.0,
                dy_mm: 10.0,
                dz_mm: 10.0,
            },
            "this is not an insert plan",
        );
        let mut doc = AssemblyModel::new();
        let err = insert_component(&plan, &mut doc).unwrap_err();
        assert!(
            err.to_string().contains("insert_component requires an InsertComponent plan"),
            "expected a typed planning error, got {err}"
        );
    }
}
