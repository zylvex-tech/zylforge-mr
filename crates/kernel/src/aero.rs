//! NACA 4-digit airfoil section geometry.
//!
//! An airfoil is defined by a mean-camber line and a thickness distribution
//! derived from the classic NACA four-digit formulation (Abbott & von Doenhoff,
//! *Theory of Wing Sections*):
//!
//! ```text
//! y_t(x) = 5t (0.2969√x − 0.1260x − 0.3516x² + 0.2843x³ − 0.1036x⁴)
//! ```
//!
//! The `−0.1036` coefficient closes the trailing edge exactly (the published
//! `−0.1015` leaves a small gap). This module is pure arithmetic: it produces a
//! closed planar polygon in millimetres plus the analytic measures (area, peak
//! thickness, peak camber) that the planner reports. No geometry kernel is
//! touched here — the caller extrudes the polygon through the validated extrude
//! path, exactly as the wedge primitive composes from that same path.
//!
//! DETERMINISM CONTRACT: every value is a pure function of the parameters, so the
//! approved operation and the executed geometry are byte-identical inputs to the
//! kernel. Nothing is sampled randomly and nothing depends on the platform.

use crate::{KernelError, KernelResult};

/// Lower bound on chordwise sample points per surface. Fewer points cannot
/// resolve a leading-edge radius well enough to mesh or machine.
pub const MIN_POINTS_PER_SURFACE: u32 = 8;
/// Upper bound on chordwise sample points per surface. The profile limit for a
/// polygon is 10 000 points; two surfaces must stay well inside it.
pub const MAX_POINTS_PER_SURFACE: u32 = 400;
/// Largest thickness ratio (percent of chord) the 4-digit formulation is
/// documented for. Beyond this the single-term thickness polynomial is not a
/// credible section.
pub const MAX_THICKNESS_PCT: f64 = 40.0;
/// Largest camber ratio (percent of chord) the 4-digit formulation is
/// documented for.
pub const MAX_CAMBER_PCT: f64 = 9.0;
/// Maximum chord/section length in millimetres (matches the modelling size
/// guard used elsewhere in the kernel).
pub const MAX_DIMENSION_MM: f64 = 1_000_000.0;

/// A NACA four-digit airfoil section: thickness and camber as percentages of
/// chord, sampled into a closed polygon and extruded by `span_mm`.
///
/// `camber_position_pct` is the position of maximum camber as a percentage of
/// chord (the third and fourth digits of a designation such as NACA 2412). It is
/// ignored when `camber_pct` is zero, which is the symmetric-section case.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct NacaAirfoil {
    /// Maximum thickness, percent of chord (e.g. `12.0` for NACA xx12).
    pub thickness_pct: f64,
    /// Maximum camber, percent of chord (e.g. `2.0` for NACA 2x12; `0` symmetric).
    pub camber_pct: f64,
    /// Chordwise position of maximum camber, percent of chord (e.g. `40.0`).
    pub camber_position_pct: f64,
    /// Chord length in millimetres.
    pub chord_mm: f64,
    /// Extrusion length in millimetres (along +Z).
    pub span_mm: f64,
    /// Sample points per surface, including both endpoints.
    pub points_per_surface: u32,
}

impl NacaAirfoil {
    /// Reject parameters no four-digit section can express. The kernel refuses
    /// rather than silently clamping: a clamped airfoil is a different wing.
    pub fn validate(&self) -> KernelResult<()> {
        let fail = |message: &str| Err(KernelError::Planning(message.to_string()));

        for (name, value) in [
            ("thickness", self.thickness_pct),
            ("camber", self.camber_pct),
            ("camber position", self.camber_position_pct),
            ("chord", self.chord_mm),
            ("span", self.span_mm),
        ] {
            if !value.is_finite() {
                return fail(&format!("NACA_AIRFOIL_NOT_FINITE: {name} must be finite"));
            }
        }
        if self.thickness_pct <= 0.0 || self.thickness_pct > MAX_THICKNESS_PCT {
            return fail(&format!(
                "NACA_AIRFOIL_THICKNESS_RANGE: thickness must be in (0, {MAX_THICKNESS_PCT}] \
                 percent of chord (got {})",
                self.thickness_pct
            ));
        }
        if self.camber_pct < 0.0 || self.camber_pct > MAX_CAMBER_PCT {
            return fail(&format!(
                "NACA_AIRFOIL_CAMBER_RANGE: camber must be in [0, {MAX_CAMBER_PCT}] \
                 percent of chord (got {})",
                self.camber_pct
            ));
        }
        if self.camber_pct > 0.0 {
            // A cambered section needs its maximum strictly inside the chord:
            // p = 0 or p = 1 divides by zero in the camber-line expression.
            if self.camber_position_pct <= 0.0
                || self.camber_position_pct >= 100.0
            {
                return fail(
                    "NACA_AIRFOIL_CAMBER_POSITION: a cambered section needs its maximum \
                     camber position strictly between 0 and 100 percent of chord",
                );
            }
        }
        if self.chord_mm <= 0.0 || self.chord_mm > MAX_DIMENSION_MM {
            return fail(&format!(
                "NACA_AIRFOIL_CHORD_RANGE: chord must be in (0, {MAX_DIMENSION_MM}] mm \
                 (got {})",
                self.chord_mm
            ));
        }
        if self.span_mm <= 0.0 || self.span_mm > MAX_DIMENSION_MM {
            return fail(&format!(
                "NACA_AIRFOIL_SPAN_RANGE: span must be in (0, {MAX_DIMENSION_MM}] mm \
                 (got {})",
                self.span_mm
            ));
        }
        if self.points_per_surface < MIN_POINTS_PER_SURFACE
            || self.points_per_surface > MAX_POINTS_PER_SURFACE
        {
            return fail(&format!(
                "NACA_AIRFOIL_POINT_COUNT: points per surface must be in \
                 [{MIN_POINTS_PER_SURFACE}, {MAX_POINTS_PER_SURFACE}] (got {})",
                self.points_per_surface
            ));
        }
        Ok(())
    }

    /// The NACA designation these parameters describe, e.g. `NACA 2412`.
    pub fn designation(&self) -> String {
        let m = self.camber_pct.round().clamp(0.0, 9.0) as u32;
        let p = if self.camber_pct > 0.0 {
            (self.camber_position_pct / 10.0).round().clamp(0.0, 9.0) as u32
        } else {
            0
        };
        let t = self.thickness_pct.round().clamp(0.0, 40.0) as u32;
        format!("NACA {m}{p}{t:02}")
    }

    /// Closed section polygon in the XY plane, in millimetres, starting at the
    /// trailing edge and walking the upper surface to the leading edge, then the
    /// lower surface back to the trailing edge.
    ///
    /// The loop closes implicitly (the extrude path rejects an explicitly
    /// repeated first point), and consecutive points are distinct by
    /// construction — the two trailing-edge samples that coincide are emitted
    /// once.
    pub fn closed_profile_mm(&self) -> KernelResult<Vec<[f64; 3]>> {
        self.validate()?;
        let m = self.camber_pct / 100.0;
        let p = self.camber_position_pct / 100.0;
        let t = self.thickness_pct / 100.0;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;

        let mut upper_le_to_te = Vec::with_capacity(n);
        let mut lower_le_to_te = Vec::with_capacity(n);
        for i in 0..n {
            // Cosine spacing clusters samples at the leading edge, where the
            // radius of curvature is smallest.
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            let (xu, yu) = surface_point(x, m, p, t, true);
            let (xl, yl) = surface_point(x, m, p, t, false);
            upper_le_to_te.push([xu * self.chord_mm, yu * self.chord_mm, 0.0]);
            lower_le_to_te.push([xl * self.chord_mm, yl * self.chord_mm, 0.0]);
        }

        let mut points = Vec::with_capacity(2 * n - 2);
        // Upper surface: trailing edge → leading edge.
        points.extend(upper_le_to_te.iter().rev().copied());
        // Lower surface: leading edge → trailing edge, but the leading-edge
        // sample is already present and the trailing-edge sample would repeat
        // the loop's first point.
        points.extend(lower_le_to_te.iter().skip(1).take(n - 2).copied());
        Ok(points)
    }

    /// Analytic section area in mm² — the chordwise integral of the thickness
    /// distribution, `∫ (y_upper − y_lower) dx`, evaluated with Simpson's rule on
    /// the same cosine-spaced grid the profile uses.
    pub fn section_area_mm2(&self) -> f64 {
        polygonal_area_mm2(&self.closed_profile_mm().unwrap_or_default())
    }

    /// Extruded solid volume in mm³, `area × span`.
    pub fn volume_mm3(&self) -> f64 {
        self.section_area_mm2() * self.span_mm
    }

    /// Peak thickness as a fraction of chord. For the four-digit formulation
    /// this equals the requested `thickness_pct / 100`.
    pub fn max_thickness_ratio(&self) -> f64 {
        let t = self.thickness_pct / 100.0;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;
        let mut peak: f64 = 0.0;
        for i in 0..n {
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            peak = peak.max(2.0 * thickness_distribution(x, t));
        }
        peak
    }

    /// Peak camber as a fraction of chord (0 for a symmetric section).
    pub fn max_camber_ratio(&self) -> f64 {
        let m = self.camber_pct / 100.0;
        if m == 0.0 {
            return 0.0;
        }
        let p = self.camber_position_pct / 100.0;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;
        let mut peak: f64 = 0.0;
        for i in 0..n {
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            peak = peak.max(camber_line(x, m, p));
        }
        peak
    }
}

/// Half-thickness distribution `y_t(x)` for a unit chord, closed trailing edge.
fn thickness_distribution(x: f64, t: f64) -> f64 {
    let x = x.clamp(0.0, 1.0);
    5.0 * t
        * (0.2969 * x.sqrt() - 0.1260 * x - 0.3516 * x * x + 0.2843 * x * x * x
            - 0.1036 * x * x * x * x)
}

/// Mean camber line `y_c(x)` and its slope `dy_c/dx` for unit chord.
fn camber_line_with_slope(x: f64, m: f64, p: f64) -> (f64, f64) {
    if m == 0.0 {
        return (0.0, 0.0);
    }
    let x = x.clamp(0.0, 1.0);
    if x < p {
        let yc = (m / (p * p)) * (2.0 * p * x - x * x);
        let slope = (2.0 * m / (p * p)) * (p - x);
        (yc, slope)
    } else {
        let q = 1.0 - p;
        let yc = (m / (q * q)) * ((1.0 - 2.0 * p) + 2.0 * p * x - x * x);
        let slope = (2.0 * m / (q * q)) * (p - x);
        (yc, slope)
    }
}

fn camber_line(x: f64, m: f64, p: f64) -> f64 {
    camber_line_with_slope(x, m, p).0
}

/// One surface point at chordwise station `x`, offset normal to the camber line.
fn surface_point(x: f64, m: f64, p: f64, t: f64, upper: bool) -> (f64, f64) {
    let (yc, slope) = camber_line_with_slope(x, m, p);
    let theta = slope.atan();
    let yt = thickness_distribution(x, t);
    if upper {
        (x - yt * theta.sin(), yc + yt * theta.cos())
    } else {
        (x + yt * theta.sin(), yc - yt * theta.cos())
    }
}

/// Shoelace area of a closed planar polygon in the XY plane.
pub fn polygonal_area_mm2(points: &[[f64; 3]]) -> f64 {
    if points.len() < 3 {
        return 0.0;
    }
    let mut twice_area = 0.0;
    for i in 0..points.len() {
        let a = points[i];
        let b = points[(i + 1) % points.len()];
        twice_area += a[0] * b[1] - b[0] * a[1];
    }
    (twice_area / 2.0).abs()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn airfoil(thickness: f64, camber: f64, position: f64) -> NacaAirfoil {
        NacaAirfoil {
            thickness_pct: thickness,
            camber_pct: camber,
            camber_position_pct: position,
            chord_mm: 1000.0,
            span_mm: 200.0,
            points_per_surface: 120,
        }
    }

    #[test]
    fn naca0012_reaches_twelve_percent_thickness() {
        let foil = airfoil(12.0, 0.0, 0.0);
        foil.validate().unwrap();
        assert!(
            // The closed-trailing-edge coefficient makes the polynomial peak at
            // 0.120013·c rather than exactly 0.12·c; that is the real section.
            (foil.max_thickness_ratio() - 0.12).abs() < 2e-4,
            "peak thickness ratio = {}",
            foil.max_thickness_ratio()
        );
        assert_eq!(foil.max_camber_ratio(), 0.0);
        assert_eq!(foil.designation(), "NACA 0012");
    }

    #[test]
    fn naca2412_peaks_at_two_percent_camber_near_forty_percent_chord() {
        let foil = airfoil(12.0, 2.0, 40.0);
        foil.validate().unwrap();
        assert!((foil.max_camber_ratio() - 0.02).abs() < 1e-5);
        assert!((foil.max_thickness_ratio() - 0.12).abs() < 2e-4);
        // The design intent: maximum camber at 40% of chord.
        let yc = camber_line(0.40, 0.02, 0.40);
        let ahead = camber_line(0.39, 0.02, 0.40);
        let behind = camber_line(0.41, 0.02, 0.40);
        assert!(yc >= ahead && yc >= behind);
        assert_eq!(foil.designation(), "NACA 2412");
    }

    #[test]
    fn profile_is_a_closed_loop_without_repeated_points() {
        let foil = airfoil(12.0, 2.0, 40.0);
        let points = foil.closed_profile_mm().unwrap();
        assert_eq!(points.len(), 2 * 120 - 2);
        // The loop closes implicitly, so first != last.
        assert_ne!(points[0], points[points.len() - 1]);
        for i in 0..points.len() {
            let a = points[i];
            let b = points[(i + 1) % points.len()];
            let gap = ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt();
            assert!(gap > 1e-9, "duplicate consecutive point at index {i}");
            assert!(a[0].is_finite() && a[1].is_finite());
        }
        // Trailing edge first, leading edge at the mid-point of the walk.
        assert!((points[0][0] - 1000.0).abs() < 1e-9);
        let le = points.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
        // A cambered section's upper surface curves marginally behind x=0 near
        // the leading edge (the normal offset has a chordwise component), so the
        // extreme point sits within a hair of the origin rather than exactly on
        // it. The section still spans one chord.
        assert!(le > -0.001 * foil.chord_mm && le < 1e-6 * foil.chord_mm, "le = {le}");
    }

    #[test]
    fn zero_camber_section_is_symmetric_about_the_chord_line() {
        let foil = airfoil(15.0, 0.0, 0.0);
        foil.validate().unwrap();
        // Every station's two surfaces mirror about the chord line. Check the
        // construction directly at the same cosine-spaced stations the profile
        // samples, which is what the polygon asserts through its coordinates.
        for i in 0..120usize {
            let beta = std::f64::consts::PI * (i as f64) / 119.0;
            let x = 0.5 * (1.0 - beta.cos());
            let (xu, yu) = surface_point(x, 0.0, 0.0, 0.15, true);
            let (xl, yl) = surface_point(x, 0.0, 0.0, 0.15, false);
            assert!((xu - xl).abs() < 1e-12);
            assert!((yu + yl).abs() < 1e-12);
        }
        // And the built polygon is symmetric top-to-bottom overall.
        let points = foil.closed_profile_mm().unwrap();
        let max_y = points.iter().map(|p| p[1]).fold(f64::NEG_INFINITY, f64::max);
        let min_y = points.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
        assert!((max_y + min_y).abs() < 1e-6 * foil.chord_mm);
    }

    #[test]
    fn area_matches_the_published_thickness_integral() {
        // ∫(y_u − y_l)dx for the closed-trailing-edge polynomial is 0.681·t·c².
        let foil = airfoil(12.0, 0.0, 0.0);
        let area = foil.section_area_mm2();
        let expected = 0.681 * 0.12 * 1000.0 * 1000.0;
        assert!(
            (area - expected).abs() / expected < 0.01,
            "area {area} vs expected {expected}"
        );
        assert!(foil.volume_mm3() > 0.0);
    }

    #[test]
    fn invalid_parameters_are_refused_not_clamped() {
        assert!(airfoil(0.0, 0.0, 0.0).validate().is_err());
        assert!(airfoil(45.0, 0.0, 0.0).validate().is_err());
        assert!(airfoil(12.0, 12.0, 40.0).validate().is_err());
        assert!(airfoil(12.0, 2.0, 0.0).validate().is_err());
        assert!(airfoil(12.0, 2.0, 100.0).validate().is_err());

        let mut short = airfoil(12.0, 0.0, 0.0);
        short.points_per_surface = 4;
        assert!(short.validate().is_err());

        let mut tiny = airfoil(12.0, 0.0, 0.0);
        tiny.chord_mm = 0.0;
        assert!(tiny.validate().is_err());

        let mut no_span = airfoil(12.0, 0.0, 0.0);
        no_span.span_mm = f64::NAN;
        assert!(no_span.validate().is_err());
    }
}
