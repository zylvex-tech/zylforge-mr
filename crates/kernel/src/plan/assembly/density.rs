//! Planned density assignment — the input mass properties need.
//!
//! Density is engineering data, not a renderer decoration: it is recorded on
//! the component by an approved operation and used verbatim by
//! [`crate::assembly::AssemblyModel::mass_properties`]. No default density is
//! invented for a component the user never set one on.

use crate::assembly::{AssemblyModel, ComponentId};
use crate::plan::{OperationPlan, PlannedOperation};
use crate::{KernelError, KernelResult};

/// Set (or clear, with `None`) a component's material density in kg/m³.
pub fn set_component_density(plan: &OperationPlan, doc: &mut AssemblyModel) -> KernelResult<()> {
    let (component_id, density) = match &plan.operation {
        PlannedOperation::SetComponentDensity {
            component_id,
            density_kg_m3,
        } => (component_id.clone(), *density_kg_m3),
        other => {
            return Err(KernelError::Planning(format!(
                "set_component_density requires a SetComponentDensity plan, got {other:?}"
            )))
        }
    };
    if let Some(d) = density {
        if !d.is_finite() || d <= 0.0 {
            return Err(KernelError::Planning(format!(
                "density must be a positive finite number, got {d}"
            )));
        }
    }
    let id = ComponentId::new(component_id);
    let component = doc.get_component_mut(&id).ok_or_else(|| {
        KernelError::Planning(format!("component '{}' is not in the assembly", id.0))
    })?;
    component.density_kg_m3 = density;
    Ok(())
}

/// Build a plan that sets a component's density.
pub fn plan_set_component_density(
    component_id: String,
    density_kg_m3: Option<f64>,
    request: String,
) -> OperationPlan {
    OperationPlan::for_operation(
        PlannedOperation::SetComponentDensity {
            component_id,
            density_kg_m3,
        },
        request,
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::ComponentInstance;

    #[test]
    fn sets_and_clears_density() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));

        let set = plan_set_component_density("a".into(), Some(2700.0), "set".into());
        set_component_density(&set, &mut doc).expect("set");
        assert_eq!(doc.components[0].density_kg_m3, Some(2700.0));

        let clear = plan_set_component_density("a".into(), None, "clear".into());
        set_component_density(&clear, &mut doc).expect("clear");
        assert_eq!(doc.components[0].density_kg_m3, None);
    }

    #[test]
    fn refuses_non_positive_density() {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        for bad in [0.0, -1.0, f64::NAN] {
            let plan = plan_set_component_density("a".into(), Some(bad), "set".into());
            let err = set_component_density(&plan, &mut doc).unwrap_err();
            assert!(err.to_string().contains("positive finite"));
        }
    }

    #[test]
    fn refuses_missing_component() {
        let mut doc = AssemblyModel::new();
        let plan = plan_set_component_density("ghost".into(), Some(1000.0), "set".into());
        let err = set_component_density(&plan, &mut doc).unwrap_err();
        assert!(err.to_string().contains("is not in the assembly"));
    }
}
