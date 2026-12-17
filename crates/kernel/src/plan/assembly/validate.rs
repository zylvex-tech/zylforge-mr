//! Plan-time validation for assembly operations.
//!
//! Execution already refuses a bad operation, but refusing only after the user
//! has approved it means the approval dialog described something the kernel was
//! never going to do. This check runs before the plan is registered, against the
//! assembly document the operation will mutate, and returns the same typed
//! refusals the execute path would.

use crate::assembly::{AssemblyModel, ComponentId};
use crate::plan::PlannedOperation;

fn component_exists(doc: &AssemblyModel, id: &str) -> Result<(), String> {
    if doc.get_component(&ComponentId::new(id)).is_none() {
        return Err(format!("component '{id}' is not in the assembly"));
    }
    Ok(())
}

fn check_faces(
    doc: &AssemblyModel,
    face_a: &crate::assembly::FaceRef,
    face_b: &crate::assembly::FaceRef,
) -> Result<(), String> {
    component_exists(doc, &face_a.component.0)?;
    component_exists(doc, &face_b.component.0)?;
    if face_a.component == face_b.component {
        return Err(format!(
            "a mate must relate two different components, not '{}' to itself",
            face_a.component.0
        ));
    }
    Ok(())
}

fn finite_transform(m: &[[f64; 4]; 4]) -> Result<(), String> {
    if m.iter().any(|row| row.iter().any(|v| !v.is_finite())) {
        return Err("placement transform contains a non-finite value".into());
    }
    Ok(())
}

/// Validate an assembly operation against the document it targets.
///
/// Non-assembly operations are accepted here: they are validated by the
/// modelling path and must not be rejected twice.
pub fn validate_operation(operation: &PlannedOperation, doc: &AssemblyModel) -> Result<(), String> {
    match operation {
        PlannedOperation::InsertComponent {
            feature_id,
            placement,
            ..
        } => {
            if feature_id.trim().is_empty() {
                return Err("insert requires a non-empty feature id".into());
            }
            if let Some(m) = placement {
                finite_transform(m)?;
            }
        }
        PlannedOperation::RenameComponentInstance {
            component_id,
            new_name,
        } => {
            component_exists(doc, component_id)?;
            if new_name.trim().is_empty() {
                return Err("component name must not be empty".into());
            }
        }
        PlannedOperation::RemoveComponent { component_id } => {
            component_exists(doc, component_id)?;
        }
        PlannedOperation::ReplaceComponent {
            component_id,
            feature_id,
        } => {
            component_exists(doc, component_id)?;
            if feature_id.trim().is_empty() {
                return Err("replacement feature id must not be empty".into());
            }
        }
        PlannedOperation::RemoveMate { mate_index } => {
            if *mate_index >= doc.constraints.len() {
                return Err(format!(
                    "mate index {} is out of range ({} mates)",
                    mate_index,
                    doc.constraints.len()
                ));
            }
        }
        PlannedOperation::MateCoincident { face_a, face_b }
        | PlannedOperation::MateParallel { face_a, face_b }
        | PlannedOperation::MatePerpendicular { face_a, face_b }
        | PlannedOperation::MateDistance { face_a, face_b, .. }
        | PlannedOperation::MateAngle { face_a, face_b, .. }
        | PlannedOperation::MateConcentric { face_a, face_b } => {
            check_faces(doc, face_a, face_b)?;
            if let PlannedOperation::MateDistance { distance_mm, .. } = operation {
                if !distance_mm.is_finite() || *distance_mm < 0.0 {
                    return Err("mate distance must be a non-negative finite number".into());
                }
            }
            if let PlannedOperation::MateAngle { angle_rad, .. } = operation {
                if !angle_rad.is_finite() {
                    return Err("mate angle must be finite".into());
                }
            }
        }
        PlannedOperation::MateLock {
            face_a,
            face_b,
            offset_mm,
        } => {
            check_faces(doc, face_a, face_b)?;
            if offset_mm.iter().any(|v| !v.is_finite()) {
                return Err("mate lock offset must be three finite numbers".into());
            }
        }
        PlannedOperation::MateFixed { component } => {
            if component.trim().is_empty() {
                return Err("mate fixed requires a component id".into());
            }
            component_exists(doc, component)?;
        }
        PlannedOperation::MateSymmetric {
            face_a,
            face_b,
            plane,
        } => {
            check_faces(doc, face_a, face_b)?;
            component_exists(doc, &plane.component.0)?;
        }
        PlannedOperation::MateWidth {
            tab_a,
            tab_b,
            center,
        } => {
            check_faces(doc, tab_a, tab_b)?;
            component_exists(doc, &center.component.0)?;
        }
        PlannedOperation::CreateSubAssembly {
            id, name, parent, ..
        } => {
            if id.trim().is_empty() {
                return Err("sub-assembly id must not be empty".into());
            }
            if name.trim().is_empty() {
                return Err("sub-assembly name must not be empty".into());
            }
            if doc.sub_assemblies.iter().any(|g| g.id == *id) {
                return Err(format!("sub-assembly '{id}' already exists"));
            }
            if let Some(parent) = parent {
                if !doc.sub_assemblies.iter().any(|g| g.id == *parent) {
                    return Err(format!("parent sub-assembly '{parent}' does not exist"));
                }
            }
        }
        PlannedOperation::AssignComponentToSubAssembly {
            component_id,
            group_id,
        } => {
            component_exists(doc, component_id)?;
            if !doc.sub_assemblies.iter().any(|g| g.id == *group_id) {
                return Err(format!("sub-assembly '{group_id}' does not exist"));
            }
        }
        PlannedOperation::SetComponentDensity {
            component_id,
            density_kg_m3,
        } => {
            component_exists(doc, component_id)?;
            if let Some(d) = density_kg_m3 {
                if !d.is_finite() || *d <= 0.0 {
                    return Err(format!("density must be a positive finite number, got {d}"));
                }
            }
        }
        _ => {}
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{ComponentInstance, FaceRef};

    fn plan(op: PlannedOperation) -> PlannedOperation {
        op
    }

    fn doc() -> AssemblyModel {
        let mut d = AssemblyModel::new();
        d.add_component(ComponentInstance::new("a", "A", "fa"));
        d.add_component(ComponentInstance::new("b", "B", "fb"));
        d
    }

    #[test]
    fn accepts_valid_insert_and_mate() {
        let d = doc();
        assert!(validate_operation(
            &plan(PlannedOperation::InsertComponent {
                feature_id: "new".into(),
                placement: None,
                fixed: false,
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateCoincident {
                face_a: FaceRef::transient(ComponentId::new("a"), 1),
                face_b: FaceRef::transient(ComponentId::new("b"), 2),
            }),
            &d
        )
        .is_ok());
    }

    #[test]
    fn refuses_mate_naming_missing_component() {
        let d = doc();
        let err = validate_operation(
            &plan(PlannedOperation::MateParallel {
                face_a: FaceRef::transient(ComponentId::new("a"), 1),
                face_b: FaceRef::transient(ComponentId::new("ghost"), 2),
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("not in the assembly"));
    }

    #[test]
    fn refuses_mate_of_a_component_to_itself() {
        let d = doc();
        let err = validate_operation(
            &plan(PlannedOperation::MateCoincident {
                face_a: FaceRef::transient(ComponentId::new("a"), 1),
                face_b: FaceRef::transient(ComponentId::new("a"), 2),
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("two different components"));
    }

    #[test]
    fn refuses_remove_mate_out_of_range() {
        let d = doc();
        let err = validate_operation(&plan(PlannedOperation::RemoveMate { mate_index: 3 }), &d)
            .unwrap_err();
        assert!(err.contains("out of range"));
    }

    #[test]
    fn refuses_duplicate_sub_assembly_and_unknown_group() {
        let mut d = doc();
        d.add_sub_assembly("g", "G", None).unwrap();
        let err = validate_operation(
            &plan(PlannedOperation::CreateSubAssembly {
                id: "g".into(),
                name: "G2".into(),
                parent: None,
                rigid: false,
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("already exists"));

        let err = validate_operation(
            &plan(PlannedOperation::AssignComponentToSubAssembly {
                component_id: "a".into(),
                group_id: "missing".into(),
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("does not exist"));
    }

    /// The five Phase 1 mate kinds validate exactly like the original five:
    /// the components must exist, the two face refs must name different
    /// components, and every numeric payload must be finite. A kind that
    /// skipped these checks would let the approval dialog describe a mate the
    /// execute path refuses.
    #[test]
    fn phase1_mates_validate_like_the_original_five() {
        let d = doc();
        let face = |c: &str, id: u64| FaceRef::transient(ComponentId::new(c), id);

        // Grounding needs an existing component.
        assert!(validate_operation(
            &plan(PlannedOperation::MateFixed {
                component: "a".into()
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateFixed {
                component: "ghost".into()
            }),
            &d
        )
        .is_err());
        assert!(validate_operation(
            &plan(PlannedOperation::MateFixed {
                component: "  ".into()
            }),
            &d
        )
        .is_err());

        // Lock: faces must exist and be different components; the offset must
        // be three finite numbers.
        assert!(validate_operation(
            &plan(PlannedOperation::MateLock {
                face_a: face("a", 1),
                face_b: face("b", 2),
                offset_mm: [1.0, -2.0, 3.5],
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateLock {
                face_a: face("a", 1),
                face_b: face("b", 2),
                offset_mm: [f64::NAN, 0.0, 0.0],
            }),
            &d
        )
        .is_err());
        assert!(validate_operation(
            &plan(PlannedOperation::MateLock {
                face_a: face("a", 1),
                face_b: face("ghost", 2),
                offset_mm: [0.0; 3],
            }),
            &d
        )
        .is_err());

        // Concentric rides the same face-pair rules as Coincident.
        assert!(validate_operation(
            &plan(PlannedOperation::MateConcentric {
                face_a: face("a", 1),
                face_b: face("b", 2),
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateConcentric {
                face_a: face("a", 1),
                face_b: face("a", 2),
            }),
            &d
        )
        .is_err());

        // Symmetric: the mirrored pair must differ AND the plane component
        // must exist (the plane may live on either of the two parts - a
        // mid-plane on component A is the normal way to author this).
        assert!(validate_operation(
            &plan(PlannedOperation::MateSymmetric {
                face_a: face("a", 1),
                face_b: face("b", 2),
                plane: face("a", 9),
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateSymmetric {
                face_a: face("a", 1),
                face_b: face("b", 2),
                plane: face("ghost", 9),
            }),
            &d
        )
        .is_err());

        // Width: same rules for the tab pair and the center component.
        assert!(validate_operation(
            &plan(PlannedOperation::MateWidth {
                tab_a: face("a", 1),
                tab_b: face("b", 2),
                center: face("b", 3),
            }),
            &d
        )
        .is_ok());
        assert!(validate_operation(
            &plan(PlannedOperation::MateWidth {
                tab_a: face("a", 1),
                tab_b: face("ghost", 2),
                center: face("a", 3),
            }),
            &d
        )
        .is_err());
    }

    #[test]
    fn refuses_bad_density_and_empty_replacement() {
        let d = doc();
        let err = validate_operation(
            &plan(PlannedOperation::SetComponentDensity {
                component_id: "a".into(),
                density_kg_m3: Some(-5.0),
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("positive finite"));

        let err = validate_operation(
            &plan(PlannedOperation::ReplaceComponent {
                component_id: "a".into(),
                feature_id: " ".into(),
            }),
            &d,
        )
        .unwrap_err();
        assert!(err.contains("must not be empty"));
    }
}
