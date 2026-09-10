//! Deterministic, provenance-bound engineering measurements.
//!
//! A [`MeasurementResult`] records not just a value but WHERE it came from: the
//! kind, the entities involved, the kernel, the deterministic method, unit,
//! tolerance, whether it was validated, and when it was produced. It is
//! deliberately NOT a bare `f64` — a measurement that could eventually inform
//! FEA/CAM/manufacturing must be auditable.
//!
//! Every function here is PURE and OCCT-free: it operates on the plain,
//! already-measured kernel data (real edge endpoints/lengths, solid
//! volume/area/bbox that OCCT produced). Nothing is fabricated. A measurement
//! that cannot be backed by real geometry — e.g. the radius of a curve, for
//! which cadrum 0.8.16 exposes no curve-type FFI — is intentionally NOT
//! provided rather than guessed.

use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

use crate::geometry::EdgeData;

/// Identifies the kernel + adapter that produced a measurement.
pub const KERNEL_ID: &str = "OCCT 8.0.0 (cadrum 0.8.16)";

/// Default straightness tolerance (mm) for deciding whether an edge is linear
/// enough to define a direction for an angle measurement.
pub const LINEAR_EDGE_TOLERANCE_MM: f64 = 1e-6;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MeasurementKind {
    Volume,
    SurfaceArea,
    BoundingDimensions,
    EdgeLength,
    FaceBoundaryEdges,
    PointToPointDistance,
    EdgeAngle,
}

/// A reference to the geometry a measurement was taken from. IDs are strings at
/// this boundary so a u64 OCCT identifier never crosses through a lossy JS
/// number.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "entity", rename_all = "snake_case")]
pub enum EntityRef {
    Solid,
    Face { id: String },
    Edge { id: String },
    Point { mm: [f64; 3] },
}

/// A measured value. Different measurements have different shapes; this keeps
/// each one typed rather than flattening everything to a scalar.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "shape", rename_all = "snake_case")]
pub enum MeasurementValue {
    Scalar { value: f64 },
    Vector3 { value: [f64; 3] },
    Count { value: u64 },
}

/// A typed, machine-readable measurement failure (never a fake value).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MeasurementError {
    pub code: String,
    pub message: String,
}

impl MeasurementError {
    fn new(code: &str, message: impl Into<String>) -> Self {
        Self {
            code: code.to_string(),
            message: message.into(),
        }
    }
}

/// A measurement plus its full provenance.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MeasurementResult {
    pub kind: MeasurementKind,
    pub entities: Vec<EntityRef>,
    pub value: MeasurementValue,
    pub unit: String,
    /// Absolute tolerance of the deterministic method (mm, deg, …). 0 = exact.
    pub tolerance: f64,
    pub method: String,
    pub kernel: String,
    /// Source geometry revision (e.g. STEP SHA-256 fingerprint) when known.
    pub geometry_revision: Option<String>,
    /// Whether this is a deterministically valid measurement of real geometry.
    pub validated: bool,
    pub generated_at_unix_ms: u128,
}

fn now_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
}

#[allow(clippy::too_many_arguments)]
fn result(
    kind: MeasurementKind,
    entities: Vec<EntityRef>,
    value: MeasurementValue,
    unit: &str,
    tolerance: f64,
    method: &str,
    revision: Option<String>,
    validated: bool,
) -> MeasurementResult {
    MeasurementResult {
        kind,
        entities,
        value,
        unit: unit.to_string(),
        tolerance,
        method: method.to_string(),
        kernel: KERNEL_ID.to_string(),
        geometry_revision: revision,
        validated,
        generated_at_unix_ms: now_ms(),
    }
}

// ---- Existing real measurements, wrapped with provenance --------------------

/// Solid volume (mm³) — measured by OCCT `GProp`.
pub fn solid_volume(volume_mm3: f64, revision: Option<String>) -> MeasurementResult {
    result(
        MeasurementKind::Volume,
        vec![EntityRef::Solid],
        MeasurementValue::Scalar { value: volume_mm3 },
        "mm^3",
        0.0,
        "OCCT GProp volume of the solid",
        revision,
        volume_mm3.is_finite() && volume_mm3 > 0.0,
    )
}

/// Total surface area (mm²) — measured by OCCT `GProp`.
pub fn surface_area(area_mm2: f64, revision: Option<String>) -> MeasurementResult {
    result(
        MeasurementKind::SurfaceArea,
        vec![EntityRef::Solid],
        MeasurementValue::Scalar { value: area_mm2 },
        "mm^2",
        0.0,
        "OCCT GProp surface area of the solid",
        revision,
        area_mm2.is_finite() && area_mm2 > 0.0,
    )
}

/// Axis-aligned bounding-box dimensions (dx, dy, dz mm) from `[xmin..zmax]`.
pub fn bounding_dimensions(bbox_mm: [f64; 6], revision: Option<String>) -> MeasurementResult {
    let dims = [
        bbox_mm[3] - bbox_mm[0],
        bbox_mm[4] - bbox_mm[1],
        bbox_mm[5] - bbox_mm[2],
    ];
    let validated = dims.iter().all(|d| d.is_finite() && *d > 0.0);
    result(
        MeasurementKind::BoundingDimensions,
        vec![EntityRef::Solid],
        MeasurementValue::Vector3 { value: dims },
        "mm",
        0.0,
        "axis-aligned bounding box (max − min) in model space",
        revision,
        validated,
    )
}

/// Edge length (mm) — from the OCCT tessellation at a fixed chord tolerance.
pub fn edge_length(edge: &EdgeData, revision: Option<String>) -> MeasurementResult {
    result(
        MeasurementKind::EdgeLength,
        vec![EntityRef::Edge {
            id: edge.id.to_string(),
        }],
        MeasurementValue::Scalar {
            value: edge.length_mm,
        },
        "mm",
        0.01,
        "OCCT edge approximation length at 0.01 mm chord tolerance",
        revision,
        edge.length_mm.is_finite() && edge.length_mm > 0.0,
    )
}

/// Number of boundary edges on a face (topology count, not a length).
pub fn face_boundary_edges(
    face_id: u64,
    boundary_edge_count: usize,
    revision: Option<String>,
) -> MeasurementResult {
    result(
        MeasurementKind::FaceBoundaryEdges,
        vec![EntityRef::Face {
            id: face_id.to_string(),
        }],
        MeasurementValue::Count {
            value: boundary_edge_count as u64,
        },
        "count",
        0.0,
        "count of boundary edges incident to the face (OCCT topology)",
        revision,
        true,
    )
}

// ---- New measurements: point distance + edge angle --------------------------

fn sub(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
fn norm(a: [f64; 3]) -> f64 {
    dot(a, a).sqrt()
}
fn cross(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}
fn finite3(p: [f64; 3]) -> bool {
    p.iter().all(|v| v.is_finite())
}

/// Straight-line distance between two points in model space (mm).
pub fn point_to_point_distance(
    a: [f64; 3],
    b: [f64; 3],
) -> Result<MeasurementResult, MeasurementError> {
    if !finite3(a) || !finite3(b) {
        return Err(MeasurementError::new(
            "NON_FINITE_POINT",
            "distance requires two finite points",
        ));
    }
    let distance = norm(sub(a, b));
    Ok(result(
        MeasurementKind::PointToPointDistance,
        vec![EntityRef::Point { mm: a }, EntityRef::Point { mm: b }],
        MeasurementValue::Scalar { value: distance },
        "mm",
        0.0,
        "Euclidean distance between two model-space points",
        None,
        true,
    ))
}

/// Unit direction of a straight edge, or `None` if degenerate.
fn edge_direction(edge: &EdgeData) -> Option<[f64; 3]> {
    let d = sub(edge.end_mm, edge.start_mm);
    let n = norm(d);
    if n <= 1e-9 {
        None
    } else {
        Some([d[0] / n, d[1] / n, d[2] / n])
    }
}

/// Whether an edge is linear: not closed, non-degenerate, and every
/// approximation point lies within `tol` of the start→end line.
fn edge_is_linear(edge: &EdgeData, tol_mm: f64) -> bool {
    if edge.is_closed {
        return false;
    }
    let Some(dir) = edge_direction(edge) else {
        return false;
    };
    edge.polyline_mm.iter().all(|p| {
        // Distance from point to the line through start with unit direction dir.
        norm(cross(sub(*p, edge.start_mm), dir)) <= tol_mm
    })
}

/// Undirected angle (degrees, 0–90) between two straight edges. Only valid when
/// both edges are linear; a curved or closed edge yields a typed error rather
/// than a meaningless number.
pub fn edge_angle(
    a: &EdgeData,
    b: &EdgeData,
    tol_mm: f64,
) -> Result<MeasurementResult, MeasurementError> {
    if !edge_is_linear(a, tol_mm) || !edge_is_linear(b, tol_mm) {
        return Err(MeasurementError::new(
            "NON_LINEAR_EDGE",
            "angle is only defined between two straight edges; a selected edge is curved or closed",
        ));
    }
    let (Some(da), Some(db)) = (edge_direction(a), edge_direction(b)) else {
        return Err(MeasurementError::new(
            "DEGENERATE_EDGE",
            "angle requires two edges with a well-defined direction",
        ));
    };
    // Undirected line angle: independent of each edge's start→end orientation.
    let cos = dot(da, db).abs().clamp(-1.0, 1.0);
    let degrees = cos.acos().to_degrees();
    Ok(result(
        MeasurementKind::EdgeAngle,
        vec![
            EntityRef::Edge {
                id: a.id.to_string(),
            },
            EntityRef::Edge {
                id: b.id.to_string(),
            },
        ],
        MeasurementValue::Scalar { value: degrees },
        "deg",
        1e-6,
        "undirected angle between two straight-edge directions",
        None,
        true,
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn straight_edge(id: u64, start: [f64; 3], end: [f64; 3]) -> EdgeData {
        EdgeData {
            id,
            start_mm: start,
            end_mm: end,
            is_closed: false,
            length_mm: norm(sub(end, start)),
            polyline_mm: vec![start, end],
        }
    }

    #[test]
    fn wrapped_solid_measurements_carry_value_unit_and_provenance() {
        let v = solid_volume(6000.0, Some("abc123".into()));
        assert_eq!(v.kind, MeasurementKind::Volume);
        assert_eq!(v.unit, "mm^3");
        assert_eq!(v.value, MeasurementValue::Scalar { value: 6000.0 });
        assert_eq!(v.kernel, KERNEL_ID);
        assert_eq!(v.geometry_revision.as_deref(), Some("abc123"));
        assert!(v.validated);

        let a = surface_area(2200.0, None);
        assert_eq!(a.unit, "mm^2");
        assert!(a.validated);

        let bbox = bounding_dimensions([0.0, 0.0, 0.0, 10.0, 20.0, 30.0], None);
        assert_eq!(
            bbox.value,
            MeasurementValue::Vector3 {
                value: [10.0, 20.0, 30.0]
            }
        );
        assert!(bbox.validated);

        let fbe = face_boundary_edges(7, 4, None);
        assert_eq!(fbe.value, MeasurementValue::Count { value: 4 });
        assert_eq!(fbe.entities, vec![EntityRef::Face { id: "7".into() }]);
    }

    #[test]
    fn degenerate_solid_measurements_are_flagged_not_hidden() {
        assert!(!solid_volume(0.0, None).validated);
        assert!(!surface_area(-1.0, None).validated);
        assert!(!bounding_dimensions([0.0; 6], None).validated);
    }

    #[test]
    fn edge_length_wraps_the_kernel_measured_length() {
        let edge = straight_edge(3, [0.0, 0.0, 0.0], [30.0, 0.0, 0.0]);
        let m = edge_length(&edge, None);
        assert_eq!(m.kind, MeasurementKind::EdgeLength);
        assert_eq!(m.value, MeasurementValue::Scalar { value: 30.0 });
        assert_eq!(m.entities, vec![EntityRef::Edge { id: "3".into() }]);
        assert!(m.validated);
    }

    #[test]
    fn point_distance_is_euclidean_and_rejects_non_finite() {
        let m = point_to_point_distance([0.0, 0.0, 0.0], [3.0, 4.0, 0.0]).unwrap();
        assert_eq!(m.value, MeasurementValue::Scalar { value: 5.0 });
        assert!(m.validated);
        assert_eq!(
            point_to_point_distance([f64::NAN, 0.0, 0.0], [1.0, 1.0, 1.0])
                .unwrap_err()
                .code,
            "NON_FINITE_POINT"
        );
    }

    #[test]
    fn edge_angle_is_orientation_independent_for_straight_edges() {
        let x = straight_edge(1, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0]);
        let y = straight_edge(2, [0.0, 0.0, 0.0], [0.0, 10.0, 0.0]);
        let perp = edge_angle(&x, &y, LINEAR_EDGE_TOLERANCE_MM).unwrap();
        match perp.value {
            MeasurementValue::Scalar { value } => assert!((value - 90.0).abs() < 1e-6),
            _ => panic!("expected scalar"),
        }

        // Reversed direction gives the same undirected angle (0°, parallel).
        let x_rev = straight_edge(3, [10.0, 0.0, 0.0], [0.0, 0.0, 0.0]);
        let para = edge_angle(&x, &x_rev, LINEAR_EDGE_TOLERANCE_MM).unwrap();
        match para.value {
            MeasurementValue::Scalar { value } => assert!(value.abs() < 1e-6),
            _ => panic!("expected scalar"),
        }
    }

    #[test]
    fn edge_angle_refuses_curved_or_closed_edges_instead_of_faking_a_value() {
        let straight = straight_edge(1, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0]);
        let mut closed = straight_edge(2, [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]);
        closed.is_closed = true;
        closed.polyline_mm = vec![[0.0, 0.0, 0.0], [5.0, 5.0, 0.0], [0.0, 0.0, 0.0]];
        assert_eq!(
            edge_angle(&straight, &closed, LINEAR_EDGE_TOLERANCE_MM)
                .unwrap_err()
                .code,
            "NON_LINEAR_EDGE"
        );

        // A curved (non-colinear polyline) open edge is also rejected.
        let curved = EdgeData {
            id: 4,
            start_mm: [0.0, 0.0, 0.0],
            end_mm: [10.0, 0.0, 0.0],
            is_closed: false,
            length_mm: 12.0,
            polyline_mm: vec![[0.0, 0.0, 0.0], [5.0, 3.0, 0.0], [10.0, 0.0, 0.0]],
        };
        assert!(edge_angle(&straight, &curved, LINEAR_EDGE_TOLERANCE_MM).is_err());
    }

    #[test]
    fn measurement_results_round_trip_through_json_without_nan() {
        let results = vec![
            solid_volume(6000.0, Some("rev".into())),
            bounding_dimensions([0.0, 0.0, 0.0, 10.0, 20.0, 30.0], None),
            point_to_point_distance([0.0, 0.0, 0.0], [3.0, 4.0, 0.0]).unwrap(),
        ];
        // serde_json refuses NaN/Infinity; a clean round-trip proves every value
        // is finite and the contract is wire-safe.
        let json = serde_json::to_string(&results).expect("must serialize");
        let restored: Vec<MeasurementResult> = serde_json::from_str(&json).unwrap();
        assert_eq!(restored, results);
    }
}
