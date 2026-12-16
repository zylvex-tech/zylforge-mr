//! Assembly persistence: a versioned, validated document envelope.
//!
//! The session assembly is plain data, but it must not be trusted just because
//! it round-trips through JSON: a saved document can name a component that does
//! not exist, repeat an id, or nest a group under a missing parent. Loading
//! validates those invariants first, so a corrupt file is refused with a reason
//! instead of becoming a silently broken session.

use super::AssemblyModel;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

/// Current assembly-document schema version.
pub const ASSEMBLY_DOCUMENT_SCHEMA: u32 = 1;

/// Max components accepted from a saved document (10,000 is far above any real
/// assembly and bounds the validation work a hostile file can request).
pub const MAX_PERSISTED_COMPONENTS: usize = 10_000;

/// Versioned wrapper written to a project file under the `assembly` key.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyDocument {
    pub schema_version: u32,
    pub assembly: AssemblyModel,
}

/// Wrap an assembly in the current document envelope.
pub fn to_document(assembly: &AssemblyModel) -> AssemblyDocument {
    AssemblyDocument {
        schema_version: ASSEMBLY_DOCUMENT_SCHEMA,
        assembly: assembly.clone(),
    }
}

/// Serialize an assembly to the versioned envelope.
pub fn to_json(assembly: &AssemblyModel) -> Result<String, String> {
    serde_json::to_string(&to_document(assembly))
        .map_err(|e| format!("could not serialize assembly document: {e}"))
}

/// Parse and validate an assembly document.
pub fn from_json(document: &str) -> Result<AssemblyModel, String> {
    let parsed: AssemblyDocument = serde_json::from_str(document)
        .map_err(|_| "assembly document is not valid JSON".to_string())?;
    if parsed.schema_version != ASSEMBLY_DOCUMENT_SCHEMA {
        return Err(format!(
            "unsupported assembly document schema {} (expected {})",
            parsed.schema_version, ASSEMBLY_DOCUMENT_SCHEMA
        ));
    }
    validate(&parsed.assembly)?;
    Ok(parsed.assembly)
}

/// Check the invariants a persisted assembly must satisfy.
pub fn validate(assembly: &AssemblyModel) -> Result<(), String> {
    if assembly.components.len() > MAX_PERSISTED_COMPONENTS {
        return Err(format!(
            "assembly has {} components, exceeds the {} component limit",
            assembly.components.len(),
            MAX_PERSISTED_COMPONENTS
        ));
    }

    let mut ids = HashSet::new();
    for component in &assembly.components {
        if component.id.0.trim().is_empty() {
            return Err("assembly contains a component with an empty id".into());
        }
        if !ids.insert(component.id.clone()) {
            return Err(format!(
                "assembly repeats component id '{}'",
                component.id.0
            ));
        }
        if component.feature_id.trim().is_empty() {
            return Err(format!(
                "component '{}' has an empty feature id",
                component.id.0
            ));
        }
        for row in &component.transform {
            if row.iter().any(|v| !v.is_finite()) {
                return Err(format!(
                    "component '{}' has a non-finite transform",
                    component.id.0
                ));
            }
        }
        if let Some(density) = component.density_kg_m3 {
            // A measured mass computed from a non-positive density would be a
            // real number with no physical meaning.
            if !density.is_finite() || density <= 0.0 {
                return Err(format!(
                    "component '{}' has an invalid density ({density})",
                    component.id.0
                ));
            }
        }
    }

    for (index, constraint) in assembly.constraints.iter().enumerate() {
        let faces: Vec<&super::FaceRef> = match constraint {
            super::MateConstraint::Coincident { face_a, face_b }
            | super::MateConstraint::Parallel { face_a, face_b }
            | super::MateConstraint::Perpendicular { face_a, face_b }
            | super::MateConstraint::Distance { face_a, face_b, .. }
            | super::MateConstraint::Angle { face_a, face_b, .. }
            | super::MateConstraint::Lock { face_a, face_b, .. }
            | super::MateConstraint::Concentric { face_a, face_b } => vec![face_a, face_b],
            super::MateConstraint::Symmetric {
                face_a,
                face_b,
                plane,
            } => vec![face_a, face_b, plane],
            super::MateConstraint::Width {
                tab_a,
                tab_b,
                center,
            } => vec![tab_a, tab_b, center],
            super::MateConstraint::Fixed { component } => {
                if !ids.contains(component) {
                    return Err(format!(
                        "mate {index} references component '{}' which is not in the assembly",
                        component.0
                    ));
                }
                continue;
            }
        };
        let primary_a = faces[0];
        let primary_b = faces[1];
        for face in faces {
            if !ids.contains(&face.component) {
                return Err(format!(
                    "mate {index} references component '{}' which is not in the assembly",
                    face.component.0
                ));
            }
            if let Some(normal) = face.normal {
                if normal.iter().any(|v| !v.is_finite()) {
                    return Err(format!("mate {index} has a non-finite face normal"));
                }
            }
        }
        if primary_a.component == primary_b.component {
            return Err(format!(
                "mate {index} constrains component '{}' to itself",
                primary_a.component.0
            ));
        }
        match constraint {
            super::MateConstraint::Distance { distance_mm, .. } if !distance_mm.is_finite() => {
                return Err(format!("mate {index} has a non-finite distance"))
            }
            super::MateConstraint::Angle { angle_rad, .. } if !angle_rad.is_finite() => {
                return Err(format!("mate {index} has a non-finite angle"))
            }
            _ => {}
        }
    }

    let mut pattern_ids = HashSet::new();
    for (index, pattern) in assembly.patterns.iter().enumerate() {
        if pattern.id.trim().is_empty() {
            return Err(format!("pattern {index} has an empty id"));
        }
        if !pattern_ids.insert(pattern.id.clone()) {
            return Err(format!("assembly repeats pattern id '{}'", pattern.id));
        }
        if !ids.contains(&pattern.seed) {
            return Err(format!(
                "pattern {index} ('{}') seeds component '{}' which is not in the assembly",
                pattern.id, pattern.seed.0
            ));
        }
        match &pattern.kind {
            super::PatternKind::Linear {
                direction_mm,
                spacing_mm,
                ..
            } => {
                if direction_mm.iter().any(|v| !v.is_finite()) || !spacing_mm.is_finite() {
                    return Err(format!("pattern {index} has a non-finite linear parameter"));
                }
            }
            super::PatternKind::Circular {
                axis,
                center_mm,
                total_angle_rad,
                ..
            } => {
                if axis.iter().chain(center_mm.iter()).any(|v| !v.is_finite())
                    || !total_angle_rad.is_finite()
                {
                    return Err(format!(
                        "pattern {index} has a non-finite circular parameter"
                    ));
                }
            }
        }
    }

    let mut mirror_ids = HashSet::new();
    for (index, mirror) in assembly.mirrors.iter().enumerate() {
        if mirror.id.trim().is_empty() {
            return Err(format!("mirror {index} has an empty id"));
        }
        if !mirror_ids.insert(mirror.id.clone()) {
            return Err(format!("assembly repeats mirror id '{}'", mirror.id));
        }
        if mirror
            .plane_point_mm
            .iter()
            .chain(mirror.plane_normal.iter())
            .any(|v| !v.is_finite())
            || mirror.plane_normal.iter().all(|v| v.abs() <= 1e-12)
        {
            return Err(format!("mirror {index} has a non-finite or zero plane"));
        }
        for source in &mirror.sources {
            if !ids.contains(source) {
                return Err(format!(
                    "mirror {index} ('{}') sources component '{}' which is not in the assembly",
                    mirror.id, source.0
                ));
            }
        }
    }

    let mut group_ids = HashSet::new();
    for group in &assembly.sub_assemblies {
        if group.id.trim().is_empty() {
            return Err("assembly contains a sub-assembly with an empty id".into());
        }
        if !group_ids.insert(group.id.clone()) {
            return Err(format!("assembly repeats sub-assembly id '{}'", group.id));
        }
    }
    for group in &assembly.sub_assemblies {
        if let Some(parent) = &group.parent {
            if !group_ids.contains(parent) {
                return Err(format!(
                    "sub-assembly '{}' names missing parent '{}'",
                    group.id, parent
                ));
            }
            if parent == &group.id {
                return Err(format!("sub-assembly '{}' is its own parent", group.id));
            }
        }
        for component in &group.component_ids {
            if !ids.contains(component) {
                return Err(format!(
                    "sub-assembly '{}' names component '{}' which is not in the assembly",
                    group.id, component.0
                ));
            }
        }
    }

    // A component belongs to at most one group, so the tree is a partition.
    let mut assigned = HashSet::new();
    for group in &assembly.sub_assemblies {
        for component in &group.component_ids {
            if !assigned.insert(component.clone()) {
                return Err(format!(
                    "component '{}' is assigned to more than one sub-assembly",
                    component.0
                ));
            }
        }
    }

    // Refuse parent cycles: every group must reach a root within n steps.
    for group in &assembly.sub_assemblies {
        let mut seen = HashSet::new();
        let mut cursor = Some(group.id.clone());
        let mut hops = 0;
        while let Some(id) = cursor {
            if !seen.insert(id.clone()) {
                return Err(format!("sub-assembly hierarchy contains a cycle at '{id}'"));
            }
            hops += 1;
            if hops > assembly.sub_assemblies.len() + 1 {
                return Err("sub-assembly hierarchy is too deep".into());
            }
            cursor = assembly
                .sub_assemblies
                .iter()
                .find(|g| g.id == id)
                .and_then(|g| g.parent.clone());
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{ComponentId, ComponentInstance, FaceRef, MateConstraint};

    fn simple() -> AssemblyModel {
        let mut doc = AssemblyModel::new();
        doc.add_component(ComponentInstance::new("a", "A", "fa"));
        doc.add_component(ComponentInstance::new("b", "B", "fb"));
        doc
    }

    #[test]
    fn round_trip_preserves_components_mates_and_groups() {
        let mut doc = simple();
        doc.constraints.push(MateConstraint::Coincident {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });
        doc.add_sub_assembly("sub-1", "Sub", None).unwrap();
        doc.assign_component_to_group(&ComponentId::new("a"), "sub-1")
            .unwrap();

        let json = to_json(&doc).expect("serialize");
        let restored = from_json(&json).expect("deserialize");
        assert_eq!(restored.components.len(), 2);
        assert_eq!(restored.constraints.len(), 1);
        assert_eq!(restored.sub_assemblies.len(), 1);
        assert_eq!(restored.canonical_bytes(), doc.canonical_bytes());
    }

    #[test]
    fn refuses_unsupported_schema() {
        let json = serde_json::json!({
            "schema_version": 99,
            "assembly": { "components": [], "constraints": [], "sub_assemblies": [] }
        })
        .to_string();
        let err = from_json(&json).unwrap_err();
        assert!(err.contains("unsupported assembly document schema"));
    }

    #[test]
    fn refuses_duplicate_component_ids() {
        let mut doc = simple();
        doc.add_component(ComponentInstance::new("a", "A2", "f2"));
        let err = validate(&doc).unwrap_err();
        assert!(err.contains("repeats component id"));
    }

    #[test]
    fn refuses_a_non_positive_density() {
        let mut doc = simple();
        doc.components[0].density_kg_m3 = Some(-1.0);
        let err = validate(&doc).unwrap_err();
        assert!(err.contains("invalid density"));
    }

    #[test]
    fn refuses_a_non_finite_mate_value() {
        let mut doc = simple();
        doc.constraints.push(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            distance_mm: f64::INFINITY,
        });
        let err = validate(&doc).unwrap_err();
        assert!(err.contains("non-finite distance"));
    }

    #[test]
    fn refuses_mate_naming_missing_component() {
        let mut doc = simple();
        doc.constraints.push(MateConstraint::Parallel {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("ghost"), 2),
        });
        let err = validate(&doc).unwrap_err();
        assert!(err.contains("not in the assembly"));
    }

    #[test]
    fn refuses_group_under_missing_parent() {
        let mut doc = simple();
        doc.add_sub_assembly("sub-1", "Sub", Some("nope".into()))
            .unwrap_err();
    }

    #[test]
    fn refuses_component_assigned_to_two_groups() {
        let mut doc = simple();
        doc.add_sub_assembly("g1", "G1", None).unwrap();
        doc.add_sub_assembly("g2", "G2", None).unwrap();
        doc.assign_component_to_group(&ComponentId::new("a"), "g1")
            .unwrap();
        // Move, not duplicate: assignment is a partition.
        doc.assign_component_to_group(&ComponentId::new("a"), "g2")
            .unwrap();
        let g2 = doc.sub_assemblies.iter().find(|g| g.id == "g2").unwrap();
        assert_eq!(g2.component_ids.len(), 1);
        let g1 = doc.sub_assemblies.iter().find(|g| g.id == "g1").unwrap();
        assert!(g1.component_ids.is_empty());
    }
}
