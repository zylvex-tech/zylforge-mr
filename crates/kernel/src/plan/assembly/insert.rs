//! Planned insert/rename/remove-mate operations — mutate the assembly document.

use crate::assembly::ComponentInstance;
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Insert a component into an assembly from an already-approved plan.
///
/// The assembly model itself is plain data — insert is a pure mutation of the
/// assembly document. Placement and grounding are part of the approved intent:
/// `placement` (when `Some`) sets the 4×4 transform, and `fixed` grounds the
/// instance so the solver treats it as an anchor.
///
/// Grounding policy: when the assembly holds no fixed component yet, the kernel
/// grounds the first inserted instance automatically, so an assembly can never
/// be left floating with nothing to solve against. An explicit `fixed: true`
/// always wins; an explicit `fixed: false` is honoured once a ground exists.
pub fn insert_component(
    plan: &OperationPlan,
    doc: &mut crate::assembly::AssemblyModel,
) -> KernelResult<()> {
    let (feature_id, placement, fixed) = match &plan.operation {
        PlannedOperation::InsertComponent {
            feature_id,
            placement,
            fixed,
        } => (feature_id.clone(), *placement, *fixed),
        other => {
            return Err(KernelError::Planning(format!(
                "insert_component requires an InsertComponent plan, got {other:?}"
            )))
        }
    };

    // Grounding policy: auto-ground the first instance when nothing is fixed yet.
    let has_fixed = doc.components.iter().any(|c| c.fixed);
    let grounded = fixed || !has_fixed;

    let id = uuid::Uuid::new_v4().to_string();
    let mut instance = ComponentInstance::new(
        id.clone(),
        format!("inserted:{feature_id}:{}", &id[..8]),
        feature_id.clone(),
    );
    if let Some(m) = placement {
        instance.transform = m;
    }
    instance.fixed = grounded;
    doc.add_component(instance);
    Ok(())
}

/// Build a plan that inserts an existing feature's body into the assembly.
pub fn plan_insert_component(
    feature_id: String,
    placement: Option<[[f64; 4]; 4]>,
    fixed: bool,
    request: String,
) -> OperationPlan {
    let operation = PlannedOperation::InsertComponent {
        feature_id,
        placement,
        fixed,
    };
    OperationPlan::for_operation(operation, request)
}

/// Rename a placed component instance from an already-approved plan.
pub fn rename_component(
    plan: &OperationPlan,
    doc: &mut crate::assembly::AssemblyModel,
) -> KernelResult<()> {
    let (component_id, new_name) = match &plan.operation {
        PlannedOperation::RenameComponentInstance {
            component_id,
            new_name,
        } => (component_id.clone(), new_name.clone()),
        other => {
            return Err(KernelError::Planning(format!(
                "rename_component requires a RenameComponentInstance plan, got {other:?}"
            )))
        }
    };
    let id = crate::assembly::ComponentId::new(component_id);
    let comp = doc.get_component_mut(&id).ok_or_else(|| {
        KernelError::Planning(format!("component '{}' is not in the assembly", id.0))
    })?;
    comp.name = new_name;
    Ok(())
}

/// Build a plan that renames a placed component instance.
pub fn plan_rename_component(
    component_id: String,
    new_name: String,
    request: String,
) -> OperationPlan {
    OperationPlan::for_operation(
        PlannedOperation::RenameComponentInstance {
            component_id,
            new_name,
        },
        request,
    )
}

/// Remove a single mate by index from an already-approved plan.
pub fn remove_mate(
    plan: &OperationPlan,
    doc: &mut crate::assembly::AssemblyModel,
) -> KernelResult<()> {
    let index = match &plan.operation {
        PlannedOperation::RemoveMate { mate_index } => *mate_index,
        other => {
            return Err(KernelError::Planning(format!(
                "remove_mate requires a RemoveMate plan, got {other:?}"
            )))
        }
    };
    if index >= doc.constraints.len() {
        return Err(KernelError::Planning(format!(
            "mate index {} is out of range ({} mates)",
            index,
            doc.constraints.len()
        )));
    }
    doc.constraints.remove(index);
    Ok(())
}

/// Build a plan that removes a mate by index.
pub fn plan_remove_mate(mate_index: usize, request: String) -> OperationPlan {
    OperationPlan::for_operation(PlannedOperation::RemoveMate { mate_index }, request)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{AssemblyModel, ComponentInstance};

    #[test]
    fn insert_component_adds_the_referenced_feature_as_an_instance() {
        let mut doc = AssemblyModel::new();
        let plan = plan_insert_component(
            "bracket-a".into(),
            None,
            false,
            "insert bracket-a into assembly".into(),
        );
        insert_component(&plan, &mut doc).expect("insert must succeed");
        assert_eq!(doc.components.len(), 1);
        assert_eq!(doc.components[0].feature_id, "bracket-a");
        // Grounding policy: first instance is grounded.
        assert!(
            doc.components[0].fixed,
            "first inserted instance must be auto-grounded"
        );
    }

    #[test]
    fn insert_component_applies_placement_and_explicit_fixed() {
        let mut doc = AssemblyModel::new();
        // Seed a grounded component so auto-ground doesn't override.
        let mut base = ComponentInstance::new("base", "Base", "fbase");
        base.fixed = true;
        doc.add_component(base);
        let placement = [
            [1.0, 0.0, 0.0, 0.0],
            [0.0, 1.0, 0.0, 0.0],
            [0.0, 0.0, 1.0, 0.0],
            [5.0, 6.0, 7.0, 1.0],
        ];
        let plan =
            plan_insert_component("bracket-b".into(), Some(placement), true, "insert".into());
        insert_component(&plan, &mut doc).expect("insert must succeed");
        assert_eq!(doc.components[1].transform, placement);
        assert!(doc.components[1].fixed);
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
            err.to_string()
                .contains("insert_component requires an InsertComponent plan"),
            "expected a typed planning error, got {err}"
        );
    }

    #[test]
    fn rename_component_renames_in_place() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "Old", "fa"));
        let plan = plan_rename_component("a".into(), "New".into(), "rename".into());
        rename_component(&plan, &mut doc).expect("rename must succeed");
        assert_eq!(doc.components[0].name, "New");
    }

    #[test]
    fn rename_component_refuses_missing() {
        let mut doc = AssemblyModel::new();
        let plan = plan_rename_component("ghost".into(), "X".into(), "rename".into());
        let err = rename_component(&plan, &mut doc).unwrap_err();
        assert!(err.to_string().contains("is not in the assembly"));
    }

    #[test]
    fn remove_mate_drops_by_index() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        doc.add_component(ComponentInstance::new("b", "B", "fb"));
        // seed a constraint via mate module? use doc directly
        doc.constraints
            .push(crate::assembly::MateConstraint::Coincident {
                face_a: crate::assembly::FaceRef::transient(
                    crate::assembly::ComponentId::new("a"),
                    1,
                ),
                face_b: crate::assembly::FaceRef::transient(
                    crate::assembly::ComponentId::new("b"),
                    2,
                ),
            });
        assert_eq!(doc.constraints.len(), 1);
        let plan = plan_remove_mate(0, "remove mate".into());
        remove_mate(&plan, &mut doc).expect("remove must succeed");
        assert!(doc.constraints.is_empty());
    }

    #[test]
    fn remove_mate_refuses_out_of_range() {
        let mut doc = AssemblyModel::new();
        let plan = plan_remove_mate(0, "remove mate".into());
        let err = remove_mate(&plan, &mut doc).unwrap_err();
        assert!(err.to_string().contains("out of range"));
    }
}
