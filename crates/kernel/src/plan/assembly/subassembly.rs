//! Planned sub-assembly organisation — create a named group and place a
//! component in it.
//!
//! Groups are hierarchy, not geometry: the components remain at the top level
//! and the solver, interference and mass-properties paths keep seeing one flat
//! set. What changes is the document's organisation, which is exactly what the
//! operation is allowed to mutate.

use crate::assembly::{AssemblyModel, ComponentId};
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Create a named sub-assembly group from an approved plan.
pub fn create_sub_assembly(plan: &OperationPlan, doc: &mut AssemblyModel) -> KernelResult<()> {
    let (id, name, parent, rigid) = match &plan.operation {
        PlannedOperation::CreateSubAssembly {
            id,
            name,
            parent,
            rigid,
        } => (id.clone(), name.clone(), parent.clone(), *rigid),
        other => {
            return Err(KernelError::Planning(format!(
                "create_sub_assembly requires a CreateSubAssembly plan, got {other:?}"
            )))
        }
    };
    doc.add_sub_assembly(id.clone(), name, parent)
        .map_err(KernelError::Planning)?;
    if rigid {
        // The group was just created, so the id exists; a false return here
        // would be a bug, not a user error.
        doc.set_sub_assembly_rigid(&id, true);
    }
    Ok(())
}

/// Build a plan that creates a sub-assembly group.
pub fn plan_create_sub_assembly(
    id: String,
    name: String,
    parent: Option<String>,
    rigid: bool,
    request: String,
) -> OperationPlan {
    OperationPlan::for_operation(
        PlannedOperation::CreateSubAssembly {
            id,
            name,
            parent,
            rigid,
        },
        request,
    )
}

/// Assign a component to a sub-assembly group from an approved plan.
pub fn assign_component_to_sub_assembly(
    plan: &OperationPlan,
    doc: &mut AssemblyModel,
) -> KernelResult<()> {
    let (component_id, group_id) = match &plan.operation {
        PlannedOperation::AssignComponentToSubAssembly {
            component_id,
            group_id,
        } => (component_id.clone(), group_id.clone()),
        other => {
            return Err(KernelError::Planning(format!(
                "assign_component_to_sub_assembly requires an \
                 AssignComponentToSubAssembly plan, got {other:?}"
            )))
        }
    };
    doc.assign_component_to_group(&ComponentId::new(component_id), &group_id)
        .map_err(KernelError::Planning)
}

/// Build a plan that assigns a component to a sub-assembly group.
pub fn plan_assign_component_to_sub_assembly(
    component_id: String,
    group_id: String,
    request: String,
) -> OperationPlan {
    OperationPlan::for_operation(
        PlannedOperation::AssignComponentToSubAssembly {
            component_id,
            group_id,
        },
        request,
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::ComponentInstance;

    #[test]
    fn create_and_assign_groups_a_component() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));

        let create = plan_create_sub_assembly(
            "drive".into(),
            "Drive Train".into(),
            None,
            false,
            "group".into(),
        );
        create_sub_assembly(&create, &mut doc).expect("create");
        let assign =
            plan_assign_component_to_sub_assembly("a".into(), "drive".into(), "assign".into());
        assign_component_to_sub_assembly(&assign, &mut doc).expect("assign");

        assert_eq!(doc.sub_assemblies.len(), 1);
        assert_eq!(doc.sub_assemblies[0].component_ids.len(), 1);
        assert_eq!(doc.sub_assembly_tree(), vec![("drive".to_string(), 0)]);
    }

    #[test]
    fn create_refuses_duplicate_id() {
        let mut doc = AssemblyModel::new();
        let create = plan_create_sub_assembly("g".into(), "G".into(), None, false, "group".into());
        create_sub_assembly(&create, &mut doc).expect("first");
        let err = create_sub_assembly(&create, &mut doc).unwrap_err();
        assert!(err.to_string().contains("already exists"));
    }

    #[test]
    fn assign_refuses_unknown_group() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        let assign =
            plan_assign_component_to_sub_assembly("a".into(), "missing".into(), "assign".into());
        let err = assign_component_to_sub_assembly(&assign, &mut doc).unwrap_err();
        assert!(err.to_string().contains("does not exist"));
    }

    #[test]
    fn rigid_creation_marks_the_group() {
        let mut doc = AssemblyModel::new();
        let create = plan_create_sub_assembly("g".into(), "G".into(), None, true, "group".into());
        create_sub_assembly(&create, &mut doc).expect("create");
        assert!(doc.sub_assemblies[0].rigid);

        // A flexible creation leaves the flag off - and a plan JSON without the
        // field (older plans) still deserializes to a flexible group.
        let flexible =
            plan_create_sub_assembly("h".into(), "H".into(), None, false, "group".into());
        create_sub_assembly(&flexible, &mut doc).expect("create");
        assert!(!doc.sub_assemblies[1].rigid);

        let legacy: PlannedOperation =
            serde_json::from_str(r#"{"op":"create_sub_assembly","id":"k","name":"K"}"#).unwrap();
        assert!(matches!(
            legacy,
            PlannedOperation::CreateSubAssembly { rigid: false, .. }
        ));
    }

    #[test]
    fn nested_group_reports_depth() {
        let mut doc = AssemblyModel::new();
        doc.add_sub_assembly("root", "Root", None).unwrap();
        doc.add_sub_assembly("child", "Child", Some("root".into()))
            .unwrap();
        assert_eq!(
            doc.sub_assembly_tree(),
            vec![("root".to_string(), 0), ("child".to_string(), 1)]
        );
    }
}
