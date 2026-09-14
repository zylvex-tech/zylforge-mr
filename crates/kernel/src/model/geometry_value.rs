//! Non-scalar engineering parameter values: sketch profiles and edge sets.
//!
//! These are the authored, persistent descriptions of *what the engineer asked
//! for*. They are deliberately KERNEL-AGNOSTIC — no OCCT, no cadrum, no
//! `occt_ffi` type appears here — because the model layer describes engineering
//! intent and the geometry layer is responsible for mapping that intent onto a
//! specific kernel. `crate::geometry` converts these into its own execution types.
//!
//! Everything here must survive the canonicalization contract in
//! [`crate::model::canonical`]: deterministic field order, integers preserved,
//! non-finite values rejected. That is what allows an approval token to bind a
//! profile as tightly as it already binds three box dimensions.

use serde::{Deserialize, Serialize};

use crate::model::{ModelError, ModelResult};

/// Bounds shared with the geometry layer's profile policy. Duplicated as a
/// model-level guard so an invalid profile is rejected at authoring time, not only
/// at the native boundary.
pub const MIN_PROFILE_POINTS: usize = 3;
pub const MAX_PROFILE_POINTS: usize = 10_000;

/// A closed planar sketch profile, as authored.
fn default_center() -> [f64; 3] {
    [0.0, 0.0, 0.0]
}

fn default_degree() -> usize {
    3
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "profile", rename_all = "snake_case")]
pub enum ProfileValue {
    /// Closed polygon through these points in order. The loop closes implicitly;
    /// repeating the first point is an error, not a convenience.
    Polygon { points_mm: Vec<[f64; 3]> },
    /// Circle of `r_mm` in the plane with this normal, centred on `center_mm`.
    Circle {
        r_mm: f64,
        normal: [f64; 3],
        #[serde(default = "default_center")]
        center_mm: [f64; 3],
    },
    /// Ellipse with semi-major `a_mm` and semi-minor `b_mm` in the plane with
    /// this normal, centred on `center_mm`. The major axis is along the first
    /// basis vector of the plane (Gate 8).
    Ellipse {
        a_mm: f64,
        b_mm: f64,
        normal: [f64; 3],
        #[serde(default = "default_center")]
        center_mm: [f64; 3],
    },
    /// B-spline curve through control points with weights for NURBS.
    /// `degree` is the spline degree (typically 3 for cubic).
    /// `knots` is the knot vector; `weights` are per-control-point weights
    /// (all 1.0 for uniform B-spline). The curve is closed if the first and
    /// last control points coincide (Gate 8).
    Spline {
        control_points_mm: Vec<[f64; 3]>,
        #[serde(default = "default_degree")]
        degree: usize,
        #[serde(default)]
        knots: Vec<f64>,
        #[serde(default)]
        weights: Vec<f64>,
    },
}

impl ProfileValue {
    /// Validate an authored profile. Mirrors the geometry layer's checks so a bad
    /// profile cannot be persisted into a document and only fail years later on
    /// regeneration.
    pub fn validate(&self) -> ModelResult<()> {
        match self {
            ProfileValue::Polygon { points_mm } => {
                if points_mm.len() < MIN_PROFILE_POINTS || points_mm.len() > MAX_PROFILE_POINTS {
                    return Err(ModelError::V3Schema(format!(
                        "PROFILE_POINT_COUNT: a polygon profile needs {MIN_PROFILE_POINTS}..={MAX_PROFILE_POINTS} points (got {})",
                        points_mm.len()
                    )));
                }
                if points_mm
                    .iter()
                    .any(|p| p.iter().any(|value| !value.is_finite()))
                {
                    return Err(ModelError::NotFinite);
                }
                Ok(())
            }
            ProfileValue::Circle {
                r_mm,
                normal,
                center_mm,
            } => {
                if !r_mm.is_finite()
                    || normal.iter().any(|value| !value.is_finite())
                    || center_mm.iter().any(|value| !value.is_finite())
                {
                    return Err(ModelError::NotFinite);
                }
                if *r_mm <= 0.0 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_RADIUS_INVALID: circle radius must be positive".into(),
                    ));
                }
                let magnitude =
                    (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]).sqrt();
                if magnitude < 1e-9 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_NORMAL_DEGENERATE: circle plane normal must be non-zero".into(),
                    ));
                }
                Ok(())
            }
            ProfileValue::Ellipse {
                a_mm,
                b_mm,
                normal,
                center_mm,
            } => {
                if !a_mm.is_finite()
                    || !b_mm.is_finite()
                    || normal.iter().any(|value| !value.is_finite())
                    || center_mm.iter().any(|value| !value.is_finite())
                {
                    return Err(ModelError::NotFinite);
                }
                if *a_mm <= 0.0 || *b_mm <= 0.0 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_ELLIPSE_AXES: both semi-axes must be positive".into(),
                    ));
                }
                let magnitude =
                    (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]).sqrt();
                if magnitude < 1e-9 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_NORMAL_DEGENERATE: ellipse plane normal must be non-zero".into(),
                    ));
                }
                Ok(())
            }
            ProfileValue::Spline {
                control_points_mm,
                degree,
                knots,
                weights,
            } => {
                if control_points_mm.len() < 2 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_SPLINE_TOO_FEW_POINTS: spline needs at least 2 control points"
                            .into(),
                    ));
                }
                if control_points_mm
                    .iter()
                    .any(|p| p.iter().any(|v| !v.is_finite()))
                {
                    return Err(ModelError::NotFinite);
                }
                if *degree == 0 || *degree > 10 {
                    return Err(ModelError::V3Schema(
                        "PROFILE_SPLINE_DEGREE: degree must be 1..=10".into(),
                    ));
                }
                if !knots.is_empty() && knots.iter().any(|k| !k.is_finite()) {
                    return Err(ModelError::NotFinite);
                }
                if !weights.is_empty() && weights.iter().any(|w| !w.is_finite() || *w <= 0.0) {
                    return Err(ModelError::V3Schema(
                        "PROFILE_SPLINE_WEIGHTS: weights must be positive finite numbers".into(),
                    ));
                }
                Ok(())
            }
        }
    }
}

/// Which edges an operation applies to, as authored.
///
/// `Ids` is deliberately absent. Kernel topology ids are transient — a forensic
/// audit confirmed they move with address-space layout on every process — so an
/// id set is meaningful for one in-session request and must never be persisted as
/// an engineering reference. Authored selections are therefore geometric, which is
/// also what makes them survive regeneration.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "edges", rename_all = "snake_case")]
pub enum EdgeSetValue {
    /// Every edge of the body.
    All,
    /// Edges lying on the plane z = `z_mm`, within `tol_mm`. This is how "the top
    /// face" is expressed durably.
    AtZ { z_mm: f64, tol_mm: f64 },
}

impl EdgeSetValue {
    pub fn validate(&self) -> ModelResult<()> {
        match self {
            EdgeSetValue::All => Ok(()),
            EdgeSetValue::AtZ { z_mm, tol_mm } => {
                if !z_mm.is_finite() || !tol_mm.is_finite() {
                    return Err(ModelError::NotFinite);
                }
                if *tol_mm <= 0.0 {
                    return Err(ModelError::V3Schema(
                        "EDGE_SELECTION_TOLERANCE: AtZ tolerance must be positive".into(),
                    ));
                }
                Ok(())
            }
        }
    }
}

/// Which boolean an authored feature performs.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BooleanKind {
    Union,
    Subtract,
    Intersect,
}
