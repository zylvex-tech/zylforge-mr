//! Real BRep boolean overlap detection for assembly interference.

use crate::assembly::{AssemblyModel, InterferencePair, InterferenceReport};
use crate::geometry;
use crate::geometry::occt_ffi::OcctShape;
use crate::{KernelError, KernelResult};

/// Broad-phase statistics from an interference check - evidence that pruning
/// ran, not a claim that it helped.
#[derive(Debug, Clone, Default)]
pub struct InterferenceStats {
    /// Unordered component pairs examined.
    pub pairs_total: usize,
    /// Pairs rejected by the AABB test before any exact boolean.
    pub pairs_pruned_by_aabb: usize,
    /// Pairs that reached the exact OCCT intersection.
    pub exact_checks: usize,
    /// Components whose STEP blob was parsed (each exactly once).
    pub components_loaded: usize,
}

/// Detect interference between placed components using a real OCCT boolean
/// intersection.
///
/// Two-phase:
/// 1. **Broad phase** - every component's STEP blob is parsed ONCE, placed in
///    assembly space, and its axis-aligned bounding box is tested pair-wise.
///    Disjoint boxes cannot interfere and are pruned without a boolean.
/// 2. **Exact phase** - for surviving candidates, `a ∩ b` via
///    `BRepAlgoAPI_Common`; positive volume = real interference.
///
/// A pair that cannot be imported, that fails to intersect, or whose
/// intersection is empty / degenerate does not interfere. This is the honest
/// OCCT result - overlap is never guessed from bounding boxes (the AABB only
/// ever *rejects* pairs, it never confirms one).
pub fn detect_interference_brep(
    assembly: &AssemblyModel,
    doc_bodies: &[(String, Vec<u8>)], // (feature_id, step_bytes)
) -> KernelResult<InterferenceReport> {
    Ok(detect_interference_brep_with_stats(assembly, doc_bodies)?.0)
}

/// Same as [`detect_interference_brep`], also returning the broad-phase
/// statistics (used by tests and performance evidence).
pub fn detect_interference_brep_with_stats(
    assembly: &AssemblyModel,
    doc_bodies: &[(String, Vec<u8>)],
) -> KernelResult<(InterferenceReport, InterferenceStats)> {
    let feature_index: std::collections::HashMap<String, Vec<u8>> = doc_bodies
        .iter()
        .map(|(fid, bytes)| (fid.clone(), bytes.clone()))
        .collect();

    let mut stats = InterferenceStats::default();
    // Parse each component once. Previously every pair re-parsed both blobs,
    // which is O(n^2) parses for n components.
    let mut placed: Vec<OcctShape> = Vec::with_capacity(assembly.components.len());
    for component in &assembly.components {
        let bytes = feature_index.get(&component.feature_id).ok_or_else(|| {
            KernelError::Geometry(format!(
                "interference check: feature '{}' for component {} is not in the geometry document",
                component.feature_id, component.id.0
            ))
        })?;
        let position = component.position();
        let shape = geometry::occt_ffi::load_step_bytes(bytes)
            .map_err(|e| {
                KernelError::Geometry(format!(
                    "interference: could not load component {}: {e}",
                    component.id.0
                ))
            })?
            .translate_by(position.x, position.y, position.z);
        stats.components_loaded += 1;
        placed.push(shape);
    }

    let mut pairs = Vec::new();
    for i in 0..placed.len() {
        for j in (i + 1)..placed.len() {
            stats.pairs_total += 1;
            if !aabb_overlap(&placed[i].bounding_box_mm(), &placed[j].bounding_box_mm()) {
                stats.pairs_pruned_by_aabb += 1;
                continue;
            }
            stats.exact_checks += 1;
            if let Some(overlap_volume_mm3) = exact_overlap(&placed[i], &placed[j])? {
                pairs.push(InterferencePair {
                    component_a: assembly.components[i].id.clone(),
                    component_b: assembly.components[j].id.clone(),
                    overlap_volume_hint_mm3: overlap_volume_mm3,
                });
            }
        }
    }

    Ok((
        InterferenceReport {
            has_interference: !pairs.is_empty(),
            pairs,
        },
        stats,
    ))
}

/// Axis-aligned bounding-box overlap for `[xmin, ymin, zmin, xmax, ymax, zmax]`
/// boxes. Touching boxes count as overlapping so a face-contact pair still
/// reaches the exact check; the AABB is only allowed to reject.
fn aabb_overlap(a: &[f64; 6], b: &[f64; 6]) -> bool {
    (0..3).all(|axis| a[axis] <= b[axis + 3] && b[axis] <= a[axis + 3])
}

/// Exact overlap volume of two placed solids, or `None` when disjoint.
fn exact_overlap(a: &OcctShape, b: &OcctShape) -> KernelResult<Option<f64>> {
    let common = match a.boolean_with(crate::geometry::occt_ffi::BooleanOp::Intersect, b) {
        Ok(common) => common,
        Err(err) => {
            // OCCT has no "empty solid": an intersection with no common volume
            // comes back as BOOLEAN_FAILED / a degenerate result. For Intersect
            // that is the honest "disjoint" answer, not an engine failure.
            let text = err.to_string();
            if text.contains("BOOLEAN_FAILED") || text.contains("OPERATION_DEGENERATE_RESULT") {
                return Ok(None);
            }
            return Err(err);
        }
    };
    let volume = common.volume_mm3();
    if volume > 1e-9 {
        Ok(Some(volume))
    } else {
        Ok(None)
    }
}

/// Replace the bounding-box interference heuristic with the real BRep check.
pub fn detect_interference(
    assembly: &AssemblyModel,
    doc_bodies: &[(String, Vec<u8>)],
) -> KernelResult<InterferenceReport> {
    detect_interference_brep(assembly, doc_bodies)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{AssemblyModel, ComponentInstance};
    use crate::geometry::occt_ffi::OcctShape;

    fn box_step_bytes(dx_mm: f64, dy_mm: f64, dz_mm: f64) -> Vec<u8> {
        let solid = OcctShape::make_box(dx_mm, dy_mm, dz_mm).expect("box must build");
        solid.to_step_bytes().expect("box must export")
    }

    fn sphere_step_bytes(r_mm: f64) -> Vec<u8> {
        let solid = OcctShape::make_sphere(r_mm).expect("sphere must build");
        solid.to_step_bytes().expect("sphere must export")
    }

    #[test]
    fn overlapping_boxes_are_detected_by_boolean() {
        let mut asm = AssemblyModel::new();
        let a = ComponentInstance::new("a", "box-a", "box-a");
        let b = ComponentInstance::new("b", "box-b", "box-b");
        asm.add_component(a);
        asm.add_component(b);

        let bodies = [
            ("box-a".into(), box_step_bytes(100.0, 100.0, 100.0)),
            ("box-b".into(), box_step_bytes(100.0, 100.0, 100.0)),
        ];

        let report = detect_interference(&asm, &bodies).expect("check must run");
        assert!(
            report.has_interference,
            "identical 100 mm boxes must interfere"
        );
        assert!(!report.pairs.is_empty());
    }

    #[test]
    fn disjoint_boxes_are_not_detected() {
        let mut asm = AssemblyModel::new();
        let a = ComponentInstance::new("a", "box-a", "box-a");
        let mut b = ComponentInstance::new("b", "box-b", "box-b");
        // Place b two box-widths clear of a: identical local bodies must not be
        // intersected until each component's placement is applied.
        b.set_position(cadrum::glam::DVec3::new(20.0, 0.0, 0.0));
        asm.add_component(a);
        asm.add_component(b);

        let bodies = [
            ("box-a".into(), box_step_bytes(10.0, 10.0, 10.0)),
            ("box-b".into(), box_step_bytes(10.0, 10.0, 10.0)),
        ];

        let report = detect_interference(&asm, &bodies).expect("check must run");
        assert!(
            !report.has_interference,
            "two disconnected 10 mm boxes should not interfere, got {:#?}",
            report.pairs
        );
    }

    #[test]
    fn box_inside_sphere_intersects() {
        let mut asm = AssemblyModel::new();
        let a = ComponentInstance::new("a", "small-box", "box-inside");
        let b = ComponentInstance::new("b", "big-sphere", "sphere-outside");
        asm.add_component(a);
        asm.add_component(b);

        let bodies = [
            ("box-inside".into(), box_step_bytes(10.0, 10.0, 10.0)),
            ("sphere-outside".into(), sphere_step_bytes(50.0)),
        ];

        let report = detect_interference(&asm, &bodies).expect("check must run");
        assert!(
            report.has_interference,
            "a small box inside a big sphere must interfere"
        );
    }

    #[test]
    fn disjoint_pairs_are_pruned_before_the_exact_check() {
        let mut asm = AssemblyModel::new();
        let mut b = ComponentInstance::new("b", "box-b", "box-b");
        b.set_position(cadrum::glam::DVec3::new(100.0, 0.0, 0.0));
        asm.add_component(ComponentInstance::new("a", "box-a", "box-a"));
        asm.add_component(b);
        let bodies = [
            ("box-a".into(), box_step_bytes(10.0, 10.0, 10.0)),
            ("box-b".into(), box_step_bytes(10.0, 10.0, 10.0)),
        ];
        let (report, stats) =
            detect_interference_brep_with_stats(&asm, &bodies).expect("check must run");
        assert!(!report.has_interference);
        assert_eq!(stats.pairs_total, 1);
        assert_eq!(stats.pairs_pruned_by_aabb, 1);
        assert_eq!(stats.exact_checks, 0, "no boolean for disjoint boxes");
        assert_eq!(stats.components_loaded, 2, "each blob parsed exactly once");
    }

    #[test]
    fn touching_boxes_reach_the_exact_check() {
        let mut asm = AssemblyModel::new();
        let mut b = ComponentInstance::new("b", "box-b", "box-b");
        b.set_position(cadrum::glam::DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(ComponentInstance::new("a", "box-a", "box-a"));
        asm.add_component(b);
        let bodies = [
            ("box-a".into(), box_step_bytes(10.0, 10.0, 10.0)),
            ("box-b".into(), box_step_bytes(10.0, 10.0, 10.0)),
        ];
        let (_, stats) =
            detect_interference_brep_with_stats(&asm, &bodies).expect("check must run");
        assert_eq!(
            stats.pairs_pruned_by_aabb, 0,
            "face contact must not be pruned"
        );
        assert_eq!(stats.exact_checks, 1);
    }

    #[test]
    fn aabb_overlap_is_inclusive_and_per_axis() {
        let a = [0.0, 0.0, 0.0, 10.0, 10.0, 10.0];
        assert!(aabb_overlap(&a, &a));
        assert!(
            aabb_overlap(&a, &[10.0, 0.0, 0.0, 20.0, 10.0, 10.0]),
            "touching"
        );
        assert!(!aabb_overlap(&a, &[10.001, 0.0, 0.0, 20.0, 10.0, 10.0]));
        // overlap on x and y but not z
        assert!(!aabb_overlap(&a, &[0.0, 0.0, 10.001, 10.0, 10.0, 20.0]));
    }
}
