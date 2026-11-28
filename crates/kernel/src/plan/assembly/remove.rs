//! Planned remove operations — take a component out of the assembly.

use crate::assembly::ComponentId;
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Remove a component from an assembly from an already-approved plan.
///
/// Like insert, this is a pure mutation of the assembly document: no geometry
/// is built here and no approval is issued here. The component must exist — a
/// removal that silently did nothing would let the UI report a state the kernel
/// never reached — and every mate that named it is dropped with it.
pub fn remove_component(
    plan: &OperationPlan,
    doc: &mut crate::assembly::AssemblyModel,
) -> KernelResult<usize> {
    let component_id = match &plan.operation {
        PlannedOperation::RemoveComponent { component_id } => component_id.clone(),
        other => {
            return Err(KernelError::Planning(format!(
                "remove_component requires a RemoveComponent plan, got {other:?}"
            )))
        }
    };

    let id = ComponentId::new(component_id);
    doc.remove_component(&id).map_err(|()| {
        KernelError::Planning(format!("component '{}' is not in the assembly", id.0))
    })
}

/// Build a plan that removes a placed component by id.
pub fn plan_remove_component(component_id: String, request: String) -> OperationPlan {
    OperationPlan::for_operation(PlannedOperation::RemoveComponent { component_id }, request)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{AssemblyModel, ComponentInstance, FaceRef, MateConstraint};

    fn doc_with_two_components() -> (AssemblyModel, ComponentId, ComponentId) {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("base", "Base", "feature-base"));
        doc.add_component(ComponentInstance::new("cover", "Cover", "feature-cover"));
        (doc, ComponentId::new("base"), ComponentId::new("cover"))
    }

    #[test]
    fn remove_component_drops_the_part_and_every_mate_that_named_it() {
        let (mut doc, base, cover) = doc_with_two_components();
        doc.add_constraint(MateConstraint::Coincident {
            face_a: FaceRef::transient(base.clone(), 1),
            face_b: FaceRef::transient(cover.clone(), 1),
        });
        doc.add_constraint(MateConstraint::Parallel {
            face_a: FaceRef::transient(cover.clone(), 2),
            face_b: FaceRef::transient(cover.clone(), 3),
        });

        let plan = plan_remove_component("cover".into(), "remove cover".into());
        let dropped = remove_component(&plan, &mut doc).expect("remove must succeed");
        assert_eq!(dropped, 2, "both mates named the removed part");

        assert_eq!(doc.components.len(), 1);
        assert_eq!(doc.components[0].id, base);
        assert!(
            doc.constraints.is_empty(),
            "the mate naming the removed part must not outlive it, and neither may \
             a mate left between two faces of the part that is gone"
        );
    }

    #[test]
    fn remove_component_refuses_a_component_that_is_not_placed() {
        let (mut doc, _, _) = doc_with_two_components();
        let plan = plan_remove_component("ghost".into(), "remove ghost".into());
        let err = remove_component(&plan, &mut doc).unwrap_err();
        assert!(
            err.to_string().contains("is not in the assembly"),
            "the refusal must name the real cause, got {err}"
        );
        assert_eq!(doc.components.len(), 2, "a failed remove changes nothing");
    }

    #[test]
    fn remove_component_cannot_be_run_from_a_non_remove_plan() {
        let plan = OperationPlan::for_operation(
            PlannedOperation::InsertComponent {
                feature_id: "bracket".into(),
                placement: None,
                fixed: false,
            },
            "this is not a remove plan",
        );
        let mut doc = AssemblyModel::new();
        let err = remove_component(&plan, &mut doc).unwrap_err();
        assert!(
            err.to_string()
                .contains("remove_component requires a RemoveComponent plan"),
            "expected a typed planning error, got {err}"
        );
    }
}
