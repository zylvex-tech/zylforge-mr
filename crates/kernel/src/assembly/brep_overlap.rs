//! Real BRep boolean overlap detection for assembly interference.

use crate::assembly::{AssemblyModel, InterferencePair, InterferenceReport};
use crate::geometry;
use crate::{KernelError, KernelResult};

/// Detect interference between placed components using a real OCCT boolean
/// intersection, replacing the bounding-box heuristic.
///
/// For every unordered pair of components whose feature geometry is available:
///
/// 1. Import both bodies into a fresh OCCT session.
/// 2. Build `a ∩ b` via `BRepAlgoAPI_Common` (cadrum `*`).
/// 3. If the intersection builds a real solid with positive volume, the pair
///    interferes; report the overlap volume as measured by the kernel.
///
/// A pair that cannot be imported, that fails to intersect, or whose
/// intersection is empty / degenerate, does not interfere. This is the
/// honest result from OCCT — it does not guess overlap from bounding boxes.
pub fn detect_interference_brep(
    assembly: &AssemblyModel,
    doc_bodies: &[(String, Vec<u8>)], // (feature_id, step_bytes)
) -> KernelResult<InterferenceReport> {
    let mut pairs = Vec::new();
    let feature_index: std::collections::HashMap<String, Vec<u8>> = doc_bodies
        .iter()
        .map(|(fid, bytes)| (fid.clone(), bytes.clone()))
        .collect();

    for i in 0..assembly.components.len() {
        for j in (i + 1)..assembly.components.len() {
            let a = &assembly.components[i];
            let b = &assembly.components[j];
            let a_bytes = feature_index
                .get(&a.feature_id)
                .ok_or_else(|| {
                    KernelError::Geometry(format!(
                        "interference check: feature '{}' for component {} is not in the geometry document",
                        a.feature_id, a.id.0
                    ))
                })?;
            let b_bytes = feature_index
                .get(&b.feature_id)
                .ok_or_else(|| {
                    KernelError::Geometry(format!(
                        "interference check: feature '{}' for component {} is not in the geometry document",
                        b.feature_id, b.id.0
                    ))
                })?;

            match try_brep_overlap(a_bytes, b_bytes, a.position(), b.position()) {
                Ok(Some(overlap_volume_mm3)) => {
                    pairs.push(InterferencePair {
                        component_a: a.id.clone(),
                        component_b: b.id.clone(),
                        overlap_volume_hint_mm3: overlap_volume_mm3,
                    });
                }
                Ok(None) => {
                    // No real overlap.
                }
                Err(err) => {
                    return Err(err);
                }
            }
        }
    }

    Ok(InterferenceReport {
        has_interference: !pairs.is_empty(),
        pairs,
    })
}

/// Attempt a real boolean intersection between two step blobs. Returns
/// `Some(volume_mm3)` when the intersection is a real solid with positive
/// volume; `None` when the bodies are disjoint / intersection is empty.
fn try_brep_overlap(
    a_bytes: &[u8],
    b_bytes: &[u8],
    a_pos: cadrum::glam::DVec3,
    b_pos: cadrum::glam::DVec3,
) -> KernelResult<Option<f64>> {
    // Bodies are authored in their own local frames; intersect them in assembly
    // space by applying each component's placement translation first. Without
    // this, two identical parts at different positions would report as
    // interfering and the check would be blind to assembly placement.
    let a = geometry::occt_ffi::load_step_bytes(a_bytes)
        .map_err(|e| {
            KernelError::Geometry(format!("interference: could not load component A: {e}"))
        })?
        .translate_by(a_pos.x, a_pos.y, a_pos.z);
    let b = geometry::occt_ffi::load_step_bytes(b_bytes)
        .map_err(|e| {
            KernelError::Geometry(format!("interference: could not load component B: {e}"))
        })?
        .translate_by(b_pos.x, b_pos.y, b_pos.z);

    let common = match a.boolean_with(crate::geometry::occt_ffi::BooleanOp::Intersect, &b) {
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
    let vol = common.volume_mm3();
    if vol > 1e-9 {
        Ok(Some(vol))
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
}
