//! Planned component replacement — swap the geometry a placed part refers to
//! while keeping its identity, placement and mates.

use crate::assembly::{AssemblyModel, ComponentId};
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Replace the feature supplying a placed component's geometry.
///
/// The component id, display name, transform, fixed flag and density are all
/// preserved: this is a geometry swap, not a remove-and-insert. Every mate that
/// names the component keeps naming it, which is the point of the operation.
pub fn replace_component(plan: &OperationPlan, doc: &mut AssemblyModel) -> KernelResult<()> {
    let (component_id, feature_id) = match &plan.operation {
        PlannedOperation::ReplaceComponent {
            component_id,
            feature_id,
        } => (component_id.clone(), feature_id.clone()),
        other => {
            return Err(KernelError::Planning(format!(
                "replace_component requires a ReplaceComponent plan, got {other:?}"
            )))
        }
    };
    if feature_id.trim().is_empty() {
        return Err(KernelError::Planning(
            "replacement feature id must not be empty".into(),
        ));
    }
    let id = ComponentId::new(component_id);
    let component = doc.get_component_mut(&id).ok_or_else(|| {
        KernelError::Planning(format!("component '{}' is not in the assembly", id.0))
    })?;
    component.feature_id = feature_id;
    Ok(())
}

/// Build a plan that replaces a placed component's geometry.
pub fn plan_replace_component(
    component_id: String,
    feature_id: String,
    request: String,
) -> OperationPlan {
    OperationPlan::for_operation(
        PlannedOperation::ReplaceComponent {
            component_id,
            feature_id,
        },
        request,
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{ComponentInstance, FaceRef, MateConstraint};

    #[test]
    fn replacement_keeps_identity_placement_and_mates() {
        let mut doc = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "Bracket", "old-feature");
        a.transform[3][0] = 12.0;
        a.fixed = true;
        a.density_kg_m3 = Some(7850.0);
        doc.add_component(a);
        doc.add_component(ComponentInstance::new("b", "Base", "base"));
        doc.constraints.push(MateConstraint::Coincident {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });

        let plan = plan_replace_component("a".into(), "new-feature".into(), "replace".into());
        replace_component(&plan, &mut doc).expect("replace must succeed");

        let a = doc.get_component(&ComponentId::new("a")).expect("a exists");
        assert_eq!(a.feature_id, "new-feature");
        assert_eq!(a.name, "Bracket");
        assert_eq!(a.transform[3][0], 12.0);
        assert!(a.fixed);
        assert_eq!(a.density_kg_m3, Some(7850.0));
        assert_eq!(doc.constraints.len(), 1, "mates survive replacement");
    }

    #[test]
    fn replacement_refuses_missing_component() {
        let mut doc = AssemblyModel::new();
        let plan = plan_replace_component("ghost".into(), "f".into(), "replace".into());
        let err = replace_component(&plan, &mut doc).unwrap_err();
        assert!(err.to_string().contains("is not in the assembly"));
    }

    #[test]
    fn replacement_refuses_empty_feature() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        let plan = plan_replace_component("a".into(), "  ".into(), "replace".into());
        let err = replace_component(&plan, &mut doc).unwrap_err();
        assert!(err.to_string().contains("must not be empty"));
    }
}
