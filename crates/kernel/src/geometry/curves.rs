//! Analytic curve generation (SURF-002 foundation).
//!
//! The helix the helical-thread feature sweeps along was previously generated
//! inline in the replay arm. It is now a public, tested kernel API so the
//! frontend, MCP and future surfacing features share ONE deterministic
//! definition with the thread geometry.
//!
//! REPRESENTATION HONESTY: these are dense POLYLINES, not OCCT B-spline or
//! helix curve entities — the vendored cadrum surface has no curve primitive
//! to hand back. A polyline with ≥12 points per revolution is the same
//! representation the thread feature ships; consumers are told exactly that
//! and never told "exact curve".

/// Minimum polyline density per revolution (the thread feature's density).
pub const HELIX_MIN_POINTS_PER_REV: usize = 4;
/// Maximum density per revolution — beyond this the polyline gains nothing
/// measurable and just costs memory.
pub const HELIX_MAX_POINTS_PER_REV: usize = 256;

/// Deterministic helix polyline on the +Z axis, starting at angle 0 on the
/// XY plane and climbing by `pitch_mm` per revolution until `height_mm`.
///
/// Points are `(r·cos θ, r·sin θ, z)` with θ advancing `2π / points_per_rev`
/// per point and z advancing `pitch_mm / points_per_rev`; the final point
/// lands exactly at the largest whole step not above `height_mm`.
///
/// Returns `KernelError::Planning` (typed) for non-positive radius/pitch/
/// height or an out-of-range density.
pub fn helix_polyline(
    radius_mm: f64,
    pitch_mm: f64,
    height_mm: f64,
    points_per_rev: usize,
) -> Result<Vec<[f64; 3]>, crate::KernelError> {
    if !(radius_mm.is_finite() && radius_mm > 0.0) {
        return Err(crate::KernelError::Planning(
            "HELIX_INVALID_RADIUS: the helix radius must be a positive finite number".into(),
        ));
    }
    if !(pitch_mm.is_finite() && pitch_mm > 0.0) {
        return Err(crate::KernelError::Planning(
            "HELIX_INVALID_PITCH: the helix pitch must be a positive finite number".into(),
        ));
    }
    if !(height_mm.is_finite() && height_mm > 0.0) {
        return Err(crate::KernelError::Planning(
            "HELIX_INVALID_HEIGHT: the helix height must be a positive finite number".into(),
        ));
    }
    if !(HELIX_MIN_POINTS_PER_REV..=HELIX_MAX_POINTS_PER_REV).contains(&points_per_rev) {
        return Err(crate::KernelError::Planning(format!(
            "HELIX_INVALID_DENSITY: points per revolution must be {HELIX_MIN_POINTS_PER_REV}..={HELIX_MAX_POINTS_PER_REV}, got {points_per_rev}"
        )));
    }

    let total_steps = ((height_mm / pitch_mm) * points_per_rev as f64).floor() as usize;
    let mut points = Vec::with_capacity(total_steps + 1);
    for i in 0..=total_steps {
        let revolutions = i as f64 / points_per_rev as f64;
        let angle = revolutions * std::f64::consts::TAU;
        let z = revolutions * pitch_mm;
        points.push([radius_mm * angle.cos(), radius_mm * angle.sin(), z]);
    }
    Ok(points)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Closed-form: every point sits exactly on the cylinder (constant
    /// radius), z advances exactly pitch/ppr per step, the angle advances
    /// exactly 2π/ppr, and the polyline covers height without exceeding it.
    #[test]
    fn helix_polyline_matches_its_closed_form() {
        let r = 10.0;
        let pitch = 4.0;
        let height = 10.0; // 2.5 turns
        let ppr = 12;
        let pts = helix_polyline(r, pitch, height, ppr).unwrap();
        // floor(2.5 * 12) = 30 steps -> 31 points, last z = 30/12*4 = 10.0.
        assert_eq!(pts.len(), 31);
        for (i, p) in pts.iter().enumerate() {
            let radius = (p[0] * p[0] + p[1] * p[1]).sqrt();
            assert!(
                (radius - r).abs() < 1e-9,
                "point {i} left the cylinder: radius {radius}"
            );
            let expected_z = (i as f64 / ppr as f64) * pitch;
            assert!((p[2] - expected_z).abs() < 1e-12, "point {i} z {}", p[2]);
            let expected_angle = (i as f64 / ppr as f64) * std::f64::consts::TAU;
            let expected_x = r * expected_angle.cos();
            assert!((p[0] - expected_x).abs() < 1e-9, "point {i} x {}", p[0]);
        }
        assert!(pts.last().unwrap()[2] <= height + 1e-12);
    }

    #[test]
    fn helix_polyline_refuses_invalid_parameters_typed() {
        assert!(helix_polyline(0.0, 4.0, 10.0, 12).is_err());
        assert!(helix_polyline(10.0, -4.0, 10.0, 12).is_err());
        assert!(helix_polyline(10.0, 4.0, 0.0, 12).is_err());
        assert!(helix_polyline(10.0, 4.0, 10.0, 2).is_err());
        assert!(helix_polyline(10.0, 4.0, 10.0, 1000).is_err());
        let msg = helix_polyline(10.0, 4.0, 10.0, 2).unwrap_err().to_string();
        assert!(msg.contains("HELIX_INVALID_DENSITY"), "got: {msg}");
    }

    /// The thread feature's 12-points-per-revolution approximation is exactly
    /// what this API produces — one definition, two consumers.
    #[test]
    fn helix_polyline_is_the_thread_representation() {
        let pts = helix_polyline(8.0, 2.0, 3.0, 12).unwrap();
        assert_eq!(pts.len(), 19); // floor(1.5 * 12) + 1
        assert!((pts[0][0] - 8.0).abs() < 1e-12 && pts[0][1].abs() < 1e-12);
    }
}
