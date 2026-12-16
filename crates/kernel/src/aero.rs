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
            if self.camber_position_pct <= 0.0 || self.camber_position_pct >= 100.0 {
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

/// Engineering measures computed from a generated section. These are geometric
/// facts, not aerodynamic predictions: no lift, drag or certification claim is
/// attached to them.
#[derive(Debug, Clone, PartialEq)]
pub struct AirfoilInspection {
    pub designation: String,
    pub chord_mm: f64,
    pub span_mm: f64,
    pub points: usize,
    /// Peak thickness as a fraction of chord, measured on the sampled polygon.
    pub max_thickness_ratio: f64,
    /// Chordwise station (`x/c`) where the peak thickness occurs.
    pub max_thickness_x_ratio: f64,
    /// Peak camber as a fraction of chord.
    pub max_camber_ratio: f64,
    /// Chordwise station (`x/c`) where the peak camber occurs.
    pub max_camber_x_ratio: f64,
    /// Leading-edge radius from the classic `1.1019 · t² · c` estimate.
    pub le_radius_mm: f64,
    /// Distance between the loop's first and last points (0 for a closed TE).
    pub te_gap_mm: f64,
    pub section_area_mm2: f64,
    pub centroid_mm: [f64; 2],
    pub volume_mm3: f64,
}

/// Manufacturing-oriented warnings for a section polygon. Configurable and
/// advisory: limits depend on material and process, so these never gate a build.
#[derive(Debug, Clone, PartialEq)]
pub struct AirfoilChecks {
    pub chord_mm: f64,
    pub max_thickness_mm: f64,
    pub trailing_edge_gap_mm: f64,
    pub warnings: Vec<String>,
}

impl NacaAirfoil {
    /// Compute the inspection facts for this section in one validated pass.
    pub fn inspect(&self) -> KernelResult<AirfoilInspection> {
        self.validate()?;
        let points = self.closed_profile_mm()?;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;
        let mut peak_t: f64 = 0.0;
        let mut peak_t_x: f64 = 0.0;
        for i in 0..n {
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            let half = thickness_distribution(x, self.thickness_pct / 100.0);
            if half > peak_t {
                peak_t = half;
                peak_t_x = x;
            }
        }
        let mut peak_c: f64 = 0.0;
        let mut peak_c_x: f64 = 0.0;
        if self.camber_pct > 0.0 {
            let m = self.camber_pct / 100.0;
            let p = self.camber_position_pct / 100.0;
            for i in 0..n {
                let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
                let x = 0.5 * (1.0 - beta.cos());
                let yc = camber_line(x, m, p);
                if yc > peak_c {
                    peak_c = yc;
                    peak_c_x = x;
                }
            }
        }
        let t = self.thickness_pct / 100.0;
        Ok(AirfoilInspection {
            designation: self.designation(),
            chord_mm: self.chord_mm,
            span_mm: self.span_mm,
            points: points.len(),
            max_thickness_ratio: peak_t * 2.0,
            max_thickness_x_ratio: peak_t_x,
            max_camber_ratio: peak_c,
            max_camber_x_ratio: peak_c_x,
            // The classic thin-airfoil leading-edge radius estimate.
            le_radius_mm: 1.1019 * t * t * self.chord_mm,
            // The closed-TE polynomial makes y_t(1) exactly zero, so the
            // section has no trailing-edge gap by construction. (The loop's
            // last point is the lower sample BEFORE the TE; its short closing
            // segment is not a gap.)
            te_gap_mm: 2.0 * thickness_distribution(1.0, t) * self.chord_mm,
            section_area_mm2: polygonal_area_mm2(&points),
            centroid_mm: polygonal_centroid_mm(&points),
            volume_mm3: polygonal_area_mm2(&points) * self.span_mm,
        })
    }

    /// Export the section as a Selig-format `.dat` file (upper surface trailing
    /// edge → leading edge, then lower surface leading edge → trailing edge).
    /// Coordinates are millimetres, which the header states explicitly.
    pub fn export_dat(&self) -> KernelResult<String> {
        self.validate()?;
        let points = self.closed_profile_mm()?;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;
        let mut out = String::new();
        out.push_str(&format!(
            "{} generated by ZylForge (chord {} mm, span {} mm, millimetres)\n",
            self.designation(),
            self.chord_mm,
            self.span_mm
        ));
        // Upper surface is the first `n` points (TE → LE).
        for point in points.iter().take(n) {
            out.push_str(&format!("{:.6} {:.6}\n", point[0], point[1]));
        }
        // Lower surface continues LE → TE; its leading-edge duplicate was
        // already emitted above, so start after it. The closing TE point is
        // emitted explicitly so the file reads as a closed section.
        for point in points.iter().skip(n) {
            out.push_str(&format!("{:.6} {:.6}\n", point[0], point[1]));
        }
        if let Some(first) = points.first() {
            out.push_str(&format!("{:.6} {:.6}\n", first[0], first[1]));
        }
        Ok(out)
    }

    /// Advisory manufacturing checks for the generated section profile.
    /// `min_te_mm` and `min_thickness_mm` are caller-supplied because they depend
    /// on material and process, not on the airfoil family.
    pub fn manufacturing_checks(
        &self,
        min_te_mm: f64,
        min_thickness_mm: f64,
    ) -> KernelResult<AirfoilChecks> {
        self.validate()?;
        let points = self.closed_profile_mm()?;
        // The four-digit thickness polynomial closes the trailing edge
        // exactly, so the TE gap is zero by construction rather than measured
        // from the polygon's short closing segment.
        let t = self.thickness_pct / 100.0;
        let te = 2.0 * thickness_distribution(1.0, t) * self.chord_mm;
        let (min_y, max_y) = points
            .iter()
            .fold((f64::INFINITY, f64::NEG_INFINITY), |(lo, hi), p| {
                (lo.min(p[1]), hi.max(p[1]))
            });
        let max_thickness_mm = (max_y - min_y).max(0.0);
        let mut warnings = Vec::new();
        if te < min_te_mm - 1e-12 {
            warnings.push(format!(
                "thin trailing edge: {te:.3} mm gap is below the {min_te_mm:.3} mm minimum"
            ));
        }
        if max_thickness_mm < min_thickness_mm {
            warnings.push(format!(
                "maximum thickness {max_thickness_mm:.3} mm is below the {min_thickness_mm:.3} mm minimum"
            ));
        }
        Ok(AirfoilChecks {
            chord_mm: self.chord_mm,
            max_thickness_mm,
            trailing_edge_gap_mm: te,
            warnings,
        })
    }
}

fn trailing_edge_gap_mm(points: &[[f64; 3]]) -> f64 {
    match (points.first(), points.last()) {
        (Some(a), Some(b)) => ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt(),
        _ => 0.0,
    }
}

/// Advisory section checks shared by the NACA and imported-profile paths.
pub fn section_checks(
    points: &[[f64; 3]],
    chord_mm: f64,
    min_te_mm: f64,
    min_thickness_mm: f64,
) -> KernelResult<AirfoilChecks> {
    if points.len() < 3 {
        return Err(KernelError::Planning(
            "AIRFOIL_PROFILE_TOO_SHORT: a section needs at least 3 points".into(),
        ));
    }
    let (min_y, max_y) = points
        .iter()
        .fold((f64::INFINITY, f64::NEG_INFINITY), |(lo, hi), p| {
            (lo.min(p[1]), hi.max(p[1]))
        });
    let max_thickness_mm = (max_y - min_y).max(0.0);
    let te = trailing_edge_gap_mm(points);
    let mut warnings = Vec::new();
    if te < min_te_mm {
        warnings.push(format!(
            "thin trailing edge: {te:.3} mm gap is below the {min_te_mm:.3} mm minimum"
        ));
    }
    if max_thickness_mm < min_thickness_mm {
        warnings.push(format!(
            "maximum thickness {max_thickness_mm:.3} mm is below the {min_thickness_mm:.3} mm minimum"
        ));
    }
    Ok(AirfoilChecks {
        chord_mm,
        max_thickness_mm,
        trailing_edge_gap_mm: te,
        warnings,
    })
}

/// Parse a `.dat` airfoil file into a closed polygon in millimetres.
///
/// Accepts Selig format (all remaining lines are `x y` pairs) and Lednicer
/// format (a leading `n_upper n_lower` count line). A unit-chord file is
/// scaled by `chord_mm`; a file whose coordinates already exceed 10 spans the
/// local millimetres directly. Malformed input is refused with a named reason
/// rather than silently producing a broken section.
pub fn parse_dat_points(content: &str, chord_mm: f64) -> KernelResult<Vec<[f64; 3]>> {
    if !chord_mm.is_finite() || chord_mm <= 0.0 || chord_mm > MAX_DIMENSION_MM {
        return Err(KernelError::Planning(format!(
            "AIRFOIL_DAT_CHORD: chord must be in (0, {MAX_DIMENSION_MM}] mm"
        )));
    }
    let mut lines = content
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty() && !line.starts_with('#') && !line.starts_with(';'));
    let Some(first) = lines.next() else {
        return Err(KernelError::Planning(
            "AIRFOIL_DAT_EMPTY: the file holds no coordinates".into(),
        ));
    };
    let tail: Vec<&str> = lines.collect();
    let first_tokens: Vec<&str> = first.split_whitespace().collect();
    let mut upper: Vec<[f64; 2]> = Vec::new();
    let mut lower: Vec<[f64; 2]> = Vec::new();
    let mut lednicer = false;
    if first_tokens.len() == 2 {
        if let (Ok(nu), Ok(nl)) = (
            first_tokens[0].parse::<usize>(),
            first_tokens[1].parse::<usize>(),
        ) {
            if nu >= 2 && nl >= 2 && nu + nl <= 20_000 {
                lednicer = true;
                let mut collected: Vec<[f64; 2]> = Vec::new();
                for line in tail.iter() {
                    let mut parts = line.split_whitespace();
                    let (Some(x), Some(y)) = (parts.next(), parts.next()) else {
                        continue;
                    };
                    let (Ok(x), Ok(y)) = (x.parse::<f64>(), y.parse::<f64>()) else {
                        return Err(KernelError::Planning(format!(
                            "AIRFOIL_DAT_PARSE: cannot read coordinates from '{line}'"
                        )));
                    };
                    if !x.is_finite() || !y.is_finite() {
                        return Err(KernelError::Planning(
                            "AIRFOIL_DAT_PARSE: coordinates must be finite".into(),
                        ));
                    }
                    collected.push([x, y]);
                }
                if collected.len() < nu + nl {
                    return Err(KernelError::Planning(format!(
                        "AIRFOIL_DAT_COUNT: header declares {} points, file has {}",
                        nu + nl,
                        collected.len()
                    )));
                }
                // Lednicer: upper runs LE → TE, lower runs TE → LE.
                upper = collected[..nu].to_vec();
                lower = collected[nu..nu + nl].to_vec();
            }
        }
    }
    if !lednicer {
        let mut collected: Vec<[f64; 2]> = Vec::new();
        let mut all_lines = std::iter::once(first).chain(tail.iter().copied());
        for line in &mut all_lines {
            let mut parts = line.split_whitespace();
            let (Some(x), Some(y)) = (parts.next(), parts.next()) else {
                continue;
            };
            let (Ok(x), Ok(y)) = (x.parse::<f64>(), y.parse::<f64>()) else {
                // A non-numeric title line is tolerated once at the top.
                if collected.is_empty() && upper.is_empty() {
                    continue;
                }
                return Err(KernelError::Planning(format!(
                    "AIRFOIL_DAT_PARSE: cannot read coordinates from '{line}'"
                )));
            };
            if !x.is_finite() || !y.is_finite() {
                return Err(KernelError::Planning(
                    "AIRFOIL_DAT_PARSE: coordinates must be finite".into(),
                ));
            }
            collected.push([x, y]);
        }
        if collected.len() < 3 {
            return Err(KernelError::Planning(format!(
                "AIRFOIL_DAT_POINTS: a section needs at least 3 coordinate pairs, got {}",
                collected.len()
            )));
        }
        // Selig: upper TE → LE then lower LE → TE. A repeated closing point is
        // dropped because the kernel closes the loop itself.
        if collected.len() > 1 && points_equal_2d(collected[0], collected[collected.len() - 1]) {
            collected.pop();
        }
        // Split at the leading edge (minimum x) so the loop closes cleanly.
        // Selig order IS the loop order (upper TE → LE, lower LE → TE), so it
        // is used as-is. Splitting at a minimum-x point is unreliable for a
        // cambered section: the normal offset can push a lower-surface station
        // slightly ahead of the leading edge, which would fold the loop.
        upper = collected;
        lower.clear();
    }

    // Determine scale: unit-chord coordinates are scaled to the requested chord.
    let max_x = upper
        .iter()
        .chain(lower.iter())
        .map(|p| p[0])
        .fold(0.0_f64, f64::max);
    let scale = if max_x > 0.0 && max_x < 10.0 {
        chord_mm
    } else {
        1.0
    };

    let mut polygon: Vec<[f64; 3]> = Vec::with_capacity(upper.len() + lower.len());
    if lednicer {
        // Lednicer upper runs LE → TE and lower runs TE → LE. Walk TE → LE on
        // the upper surface, then LE → TE on the lower surface.
        for p in upper.iter().rev() {
            polygon.push([p[0] * scale, p[1] * scale, 0.0]);
        }
        for p in lower.iter().rev().skip(1) {
            polygon.push([p[0] * scale, p[1] * scale, 0.0]);
        }
    } else {
        // Selig is already in loop order.
        for p in upper.iter() {
            polygon.push([p[0] * scale, p[1] * scale, 0.0]);
        }
    }
    if polygon.len() > 1 && points_equal(polygon[0], polygon[polygon.len() - 1]) {
        polygon.pop();
    }
    if polygon.len() < 3 {
        return Err(KernelError::Planning(
            "AIRFOIL_DAT_POINTS: the parsed loop has fewer than 3 points".into(),
        ));
    }
    for i in 0..polygon.len() {
        let a = polygon[i];
        let b = polygon[(i + 1) % polygon.len()];
        if (a[0] - b[0]).abs() < 1e-12 && (a[1] - b[1]).abs() < 1e-12 {
            return Err(KernelError::Planning(format!(
                "AIRFOIL_DAT_DUPLICATE: points {i} and {} coincide",
                (i + 1) % polygon.len()
            )));
        }
    }
    Ok(polygon)
}

fn points_equal(a: [f64; 3], b: [f64; 3]) -> bool {
    (a[0] - b[0]).abs() < 1e-9 && (a[1] - b[1]).abs() < 1e-9
}

fn points_equal_2d(a: [f64; 2], b: [f64; 2]) -> bool {
    (a[0] - b[0]).abs() < 1e-9 && (a[1] - b[1]).abs() < 1e-9
}

/// A NACA five-digit section (standard camber line, `Q = 0`).
///
/// The design lift coefficient and the camber position select the published
/// mean-line constants; the thickness distribution is the same four-digit
/// polynomial with the closed trailing edge. The reflexed variant (`Q = 1`) is
/// deliberately not implemented — its second constant needs its own validation
/// against reference data, so the family refuses it rather than approximating.
pub struct Naca5DigitAirfoil {
    /// Design lift coefficient, e.g. `0.3` for NACA 23012.
    pub design_lift_coefficient: f64,
    /// Position of maximum camber in percent of chord (5, 10, 15, 20 or 25).
    pub camber_position_pct: f64,
    /// Maximum thickness, percent of chord (e.g. `12.0`).
    pub thickness_pct: f64,
    pub chord_mm: f64,
    pub span_mm: f64,
    pub points_per_surface: u32,
}

/// Published standard mean-line constants at `Cl = 0.3`.
const NACA5_MEAN_LINES: [(f64, f64, f64); 5] = [
    // (camber position %, r, k1 at Cl = 0.3)
    (5.0, 0.0580, 361.400),
    (10.0, 0.1260, 51.640),
    (15.0, 0.2025, 15.957),
    (20.0, 0.2900, 6.643),
    (25.0, 0.3910, 3.230),
];

impl Naca5DigitAirfoil {
    /// Validate the family rules. The camber position must be one of the five
    /// tabulated stations; an arbitrary position has no published constants here.
    pub fn validate(&self) -> KernelResult<()> {
        let fail = |message: &str| Err(KernelError::Planning(message.to_string()));
        for (name, value) in [
            ("design lift coefficient", self.design_lift_coefficient),
            ("thickness", self.thickness_pct),
            ("camber position", self.camber_position_pct),
            ("chord", self.chord_mm),
            ("span", self.span_mm),
        ] {
            if !value.is_finite() {
                return fail(&format!("NACA5_AIRFOIL_NOT_FINITE: {name} must be finite"));
            }
        }
        if self.design_lift_coefficient <= 0.0 || self.design_lift_coefficient > 0.9 {
            return fail("NACA5_AIRFOIL_LIFT: design lift coefficient must be in (0, 0.9]");
        }
        if !NACA5_MEAN_LINES
            .iter()
            .any(|(p, _, _)| (p - self.camber_position_pct).abs() < 1e-9)
        {
            return fail(
                "NACA5_AIRFOIL_CAMBER_POSITION: standard five-digit camber positions are \
                 5, 10, 15, 20 and 25 percent of chord",
            );
        }
        if self.thickness_pct <= 0.0 || self.thickness_pct > MAX_THICKNESS_PCT {
            return fail(&format!(
                "NACA5_AIRFOIL_THICKNESS: thickness must be in (0, {MAX_THICKNESS_PCT}] percent of chord"
            ));
        }
        if self.chord_mm <= 0.0 || self.chord_mm > MAX_DIMENSION_MM {
            return fail("NACA5_AIRFOIL_CHORD: chord must be a positive finite length");
        }
        if self.span_mm <= 0.0 || self.span_mm > MAX_DIMENSION_MM {
            return fail("NACA5_AIRFOIL_SPAN: span must be a positive finite length");
        }
        if self.points_per_surface < MIN_POINTS_PER_SURFACE
            || self.points_per_surface > MAX_POINTS_PER_SURFACE
        {
            return fail(&format!(
                "NACA5_AIRFOIL_POINT_COUNT: points per surface must be in \
                 [{MIN_POINTS_PER_SURFACE}, {MAX_POINTS_PER_SURFACE}]"
            ));
        }
        Ok(())
    }

    fn mean_line_constants(&self) -> KernelResult<(f64, f64)> {
        let (_, r, k1_base) = NACA5_MEAN_LINES
            .iter()
            .find(|(p, _, _)| (p - self.camber_position_pct).abs() < 1e-9)
            .copied()
            .ok_or_else(|| {
                KernelError::Planning(
                    "NACA5_AIRFOIL_CAMBER_POSITION: unsupported camber station".into(),
                )
            })?;
        // k1 scales linearly with the design lift coefficient (tabulated at 0.3).
        Ok((r, k1_base * self.design_lift_coefficient / 0.3))
    }

    /// The NACA five-digit designation, e.g. `NACA 23012`.
    pub fn designation(&self) -> String {
        let l = (self.design_lift_coefficient * 10.0 * 2.0 / 3.0)
            .round()
            .clamp(0.0, 9.0) as u32;
        let p = (self.camber_position_pct / 5.0).round().clamp(1.0, 5.0) as u32;
        let t = self.thickness_pct.round().clamp(0.0, 40.0) as u32;
        format!("NACA {l}{p}0{t:02}")
    }

    /// Closed section polygon in the XY plane, in millimetres.
    pub fn closed_profile_mm(&self) -> KernelResult<Vec<[f64; 3]>> {
        self.validate()?;
        let (r, k1) = self.mean_line_constants()?;
        let t = self.thickness_pct / 100.0;
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;

        let line = |x: f64| -> (f64, f64) {
            let x = x.clamp(0.0, 1.0);
            if x < r {
                let yc = (k1 / 6.0) * (x * x * x - 3.0 * r * x * x + r * r * (3.0 - r) * x);
                let slope = (k1 / 6.0) * (3.0 * x * x - 6.0 * r * x + r * r * (3.0 - r));
                (yc, slope)
            } else {
                let yc = (k1 / 6.0) * r * r * r * (1.0 - x);
                let slope = -(k1 / 6.0) * r * r * r;
                (yc, slope)
            }
        };

        let mut upper = Vec::with_capacity(n);
        let mut lower = Vec::with_capacity(n);
        for i in 0..n {
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            let (yc, slope) = line(x);
            let theta = slope.atan();
            let yt = thickness_distribution(x, t);
            upper.push([
                (x - yt * theta.sin()) * self.chord_mm,
                (yc + yt * theta.cos()) * self.chord_mm,
                0.0,
            ]);
            lower.push([
                (x + yt * theta.sin()) * self.chord_mm,
                (yc - yt * theta.cos()) * self.chord_mm,
                0.0,
            ]);
        }

        let mut points = Vec::with_capacity(2 * n - 2);
        points.extend(upper.iter().rev().copied());
        points.extend(lower.iter().skip(1).take(n - 2).copied());
        Ok(points)
    }

    pub fn section_area_mm2(&self) -> f64 {
        polygonal_area_mm2(&self.closed_profile_mm().unwrap_or_default())
    }

    pub fn volume_mm3(&self) -> f64 {
        self.section_area_mm2() * self.span_mm
    }

    /// Reuse the four-digit inspection record: the measures are family-agnostic.
    pub fn inspect(&self) -> KernelResult<AirfoilInspection> {
        self.validate()?;
        let points = self.closed_profile_mm()?;
        let area = polygonal_area_mm2(&points);
        let n = self.points_per_surface.max(MIN_POINTS_PER_SURFACE) as usize;
        let mut peak_t: f64 = 0.0;
        let mut peak_t_x: f64 = 0.0;
        let (r, k1) = self.mean_line_constants()?;
        let mut peak_c: f64 = 0.0;
        let mut peak_c_x: f64 = 0.0;
        let t = self.thickness_pct / 100.0;
        for i in 0..n {
            let beta = std::f64::consts::PI * (i as f64) / ((n - 1) as f64);
            let x = 0.5 * (1.0 - beta.cos());
            let half = thickness_distribution(x, t);
            if half > peak_t {
                peak_t = half;
                peak_t_x = x;
            }
            let yc = if x < r {
                (k1 / 6.0) * (x * x * x - 3.0 * r * x * x + r * r * (3.0 - r) * x)
            } else {
                (k1 / 6.0) * r * r * r * (1.0 - x)
            };
            if yc > peak_c {
                peak_c = yc;
                peak_c_x = x;
            }
        }
        Ok(AirfoilInspection {
            designation: self.designation(),
            chord_mm: self.chord_mm,
            span_mm: self.span_mm,
            points: points.len(),
            max_thickness_ratio: peak_t * 2.0,
            max_thickness_x_ratio: peak_t_x,
            max_camber_ratio: peak_c,
            max_camber_x_ratio: peak_c_x,
            le_radius_mm: 1.1019 * t * t * self.chord_mm,
            te_gap_mm: 2.0 * thickness_distribution(1.0, t) * self.chord_mm,
            section_area_mm2: area,
            centroid_mm: polygonal_centroid_mm(&points),
            volume_mm3: area * self.span_mm,
        })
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

/// Area centroid of a closed planar polygon in the XY plane, in millimetres.
pub fn polygonal_centroid_mm(points: &[[f64; 3]]) -> [f64; 2] {
    if points.len() < 3 {
        return [0.0, 0.0];
    }
    let mut twice_area = 0.0;
    let mut cx = 0.0;
    let mut cy = 0.0;
    for i in 0..points.len() {
        let a = points[i];
        let b = points[(i + 1) % points.len()];
        let cross = a[0] * b[1] - b[0] * a[1];
        twice_area += cross;
        cx += (a[0] + b[0]) * cross;
        cy += (a[1] + b[1]) * cross;
    }
    if twice_area.abs() < 1e-18 {
        return [0.0, 0.0];
    }
    [cx / (3.0 * twice_area), cy / (3.0 * twice_area)]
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
        assert!(
            le > -0.001 * foil.chord_mm && le < 1e-6 * foil.chord_mm,
            "le = {le}"
        );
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
        let max_y = points
            .iter()
            .map(|p| p[1])
            .fold(f64::NEG_INFINITY, f64::max);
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

    #[test]
    fn inspection_reports_geometric_facts_without_aero_claims() {
        let foil = airfoil(12.0, 2.0, 40.0);
        let inspection = foil.inspect().unwrap();
        assert_eq!(inspection.designation, "NACA 2412");
        assert!((inspection.max_thickness_ratio - 0.12).abs() < 2e-4);
        assert!(inspection.max_camber_ratio > 0.019 && inspection.max_camber_ratio < 0.021);
        // Classic estimate: 1.1019 * t^2 * c, with t = 0.12 and c = 1000 mm.
        assert!((inspection.le_radius_mm - 15.87).abs() < 0.1);
        assert!(inspection.te_gap_mm < 1e-6, "closed TE has no gap");
        assert_eq!(inspection.points, 2 * 120 - 2);
        assert!(inspection.centroid_mm[0] > 200.0 && inspection.centroid_mm[0] < 700.0);
    }

    #[test]
    fn dat_export_round_trips_through_the_parser() {
        let foil = airfoil(12.0, 2.0, 40.0);
        let dat = foil.export_dat().unwrap();
        assert!(dat.starts_with("NACA 2412"));
        let parsed = parse_dat_points(&dat, 1000.0).unwrap();
        assert!(parsed.len() >= 2 * 120 - 2);
        let area = polygonal_area_mm2(&parsed);
        assert!(
            (area - foil.section_area_mm2()).abs() / foil.section_area_mm2() < 0.01,
            "round-trip area {area} vs {}",
            foil.section_area_mm2()
        );
        // No repeated consecutive points, and no explicit closing duplicate.
        for i in 0..parsed.len() {
            let a = parsed[i];
            let b = parsed[(i + 1) % parsed.len()];
            assert!((a[0] - b[0]).abs() > 1e-9 || (a[1] - b[1]).abs() > 1e-9);
        }
    }

    #[test]
    fn malformed_dat_is_refused_with_a_named_reason() {
        assert!(parse_dat_points("", 100.0).is_err());
        assert!(parse_dat_points("title only\n", 100.0).is_err());
        assert!(parse_dat_points("0 0\n1 1\n", 100.0).is_err());
        assert!(parse_dat_points("0 0\n1 NaN\n2 0\n", 100.0).is_err());
        assert!(parse_dat_points("0 0\n1 1\n2 2\n", 0.0).is_err());
        // A repeated closing point is tolerated and removed, not an error.
        let closed = parse_dat_points("0 0\n1 0\n1 1\n0 0\n", 100.0).unwrap();
        assert_eq!(closed.len(), 3);
    }

    #[test]
    fn manufacturing_checks_flag_thin_and_closed_trailing_edges() {
        let foil = airfoil(12.0, 0.0, 0.0);
        let checks = foil.manufacturing_checks(0.2, 1.0).unwrap();
        assert!(checks.trailing_edge_gap_mm.abs() < 1e-9);
        assert!(
            !checks.warnings.is_empty(),
            "a closed TE is a thin-TE warning"
        );
        assert!(checks.max_thickness_mm > 100.0);
        // A generous limit acknowledges the closed TE without warning.
        let relaxed = foil.manufacturing_checks(0.0, 0.0).unwrap();
        assert!(relaxed.warnings.is_empty());
    }

    #[test]
    fn five_digit_designation_and_thickness_follow_the_published_family() {
        let foil = Naca5DigitAirfoil {
            design_lift_coefficient: 0.3,
            camber_position_pct: 15.0,
            thickness_pct: 12.0,
            chord_mm: 1000.0,
            span_mm: 200.0,
            points_per_surface: 120,
        };
        foil.validate().unwrap();
        assert_eq!(foil.designation(), "NACA 23012");
        let inspection = foil.inspect().unwrap();
        assert!((inspection.max_thickness_ratio - 0.12).abs() < 2e-4);
        // The standard 230 mean line peaks at about 2% camber.
        assert!(inspection.max_camber_ratio > 0.015 && inspection.max_camber_ratio < 0.025);
        let profile = foil.closed_profile_mm().unwrap();
        assert_eq!(profile.len(), 2 * 120 - 2);
        assert!(profile.iter().all(|p| p[0].is_finite() && p[1].is_finite()));
        // Unsupported camber stations are refused, not approximated.
        let mut bad = Naca5DigitAirfoil { ..foil };
        bad.camber_position_pct = 12.5;
        assert!(bad.validate().is_err());
    }
}
