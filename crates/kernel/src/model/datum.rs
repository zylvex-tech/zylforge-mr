//! D1.5 — the principal datum/reference system: a deterministic, always-present
//! virtual reference layer that every model implicitly owns (origin, three
//! principal planes, three principal axes).
//!
//! # Why virtual, not stored features
//!
//! The datums are DERIVED, never persisted as `Feature`s: their ids, names,
//! orientations and frames are pure functions of this module. That gives every
//! model — fresh, loaded from a pre-D1.5 document, or hand-written — the same
//! reference system with zero migration, keeps `session_model.features`
//! semantics untouched (a model with no authored features still reports an
//! empty feature list), and makes reconstruction after reopen automatic: the
//! datums are recomputed, not restored.
//!
//! # Reference semantics
//!
//! A `ParameterValue::FeatureRef` whose target is a datum id is a FIRST-CLASS
//! reference: the dependency graph validates it (always resolvable — the datum
//! layer is a deterministic constant) and serialisation persists the datum id
//! verbatim, so a sketch supported on `datum-plane-xy` survives save/reopen
//! and re-resolves deterministically after regeneration.
//!
//! # Orientation convention (right-handed, preserved from CAD-013)
//!
//! * `datum-plane-xy` — the CAD-013 base plane: u = +X, v = +Y, n = +Z.
//! * `datum-plane-xz` — u = +X, v = +Z, n = −Y.
//! * `datum-plane-yz` — u = +Y, v = +Z, n = +X.
//! * Axes pass through the origin along their named direction.

use super::workplane::WorkPlaneFrame;
use super::{Model, ModelError, ModelResult};

/// The origin datum: the model point (0, 0, 0).
pub const DATUM_ORIGIN_ID: &str = "datum-origin";
/// Principal planes.
pub const DATUM_PLANE_XY_ID: &str = "datum-plane-xy";
pub const DATUM_PLANE_XZ_ID: &str = "datum-plane-xz";
pub const DATUM_PLANE_YZ_ID: &str = "datum-plane-yz";
/// Principal axes.
pub const DATUM_AXIS_X_ID: &str = "datum-axis-x";
pub const DATUM_AXIS_Y_ID: &str = "datum-axis-y";
pub const DATUM_AXIS_Z_ID: &str = "datum-axis-z";

/// What kind of reference entity a datum is, with its exact geometry.
#[derive(Debug, Clone, PartialEq)]
pub enum DatumKind {
    /// The model origin (0, 0, 0).
    Origin,
    /// A principal plane: normal and in-plane basis (u, v), right-handed.
    Plane {
        normal: [f64; 3],
        u: [f64; 3],
        v: [f64; 3],
    },
    /// A principal axis through the origin.
    Axis { direction: [f64; 3] },
}

/// One principal datum: stable id, display name, exact geometry.
#[derive(Debug, Clone, PartialEq)]
pub struct Datum {
    pub id: &'static str,
    pub name: &'static str,
    pub kind: DatumKind,
}

const X: [f64; 3] = [1.0, 0.0, 0.0];
const Y: [f64; 3] = [0.0, 1.0, 0.0];
const Z: [f64; 3] = [0.0, 0.0, 1.0];
const ORIGIN: [f64; 3] = [0.0, 0.0, 0.0];

/// The seven principal datums, in canonical (tree-display) order.
///
/// Deterministic: the same call always yields the same datums in the same
/// order — this function is the single authority for datum identity.
pub fn principal_datums() -> Vec<Datum> {
    vec![
        Datum {
            id: DATUM_ORIGIN_ID,
            name: "Origin",
            kind: DatumKind::Origin,
        },
        Datum {
            id: DATUM_PLANE_XY_ID,
            name: "XY Plane",
            kind: DatumKind::Plane {
                normal: Z,
                u: X,
                v: Y,
            },
        },
        Datum {
            id: DATUM_PLANE_XZ_ID,
            name: "XZ Plane",
            kind: DatumKind::Plane {
                normal: [0.0, -1.0, 0.0],
                u: X,
                v: Z,
            },
        },
        Datum {
            id: DATUM_PLANE_YZ_ID,
            name: "YZ Plane",
            kind: DatumKind::Plane {
                normal: X,
                u: Y,
                v: Z,
            },
        },
        Datum {
            id: DATUM_AXIS_X_ID,
            name: "X Axis",
            kind: DatumKind::Axis { direction: X },
        },
        Datum {
            id: DATUM_AXIS_Y_ID,
            name: "Y Axis",
            kind: DatumKind::Axis { direction: Y },
        },
        Datum {
            id: DATUM_AXIS_Z_ID,
            name: "Z Axis",
            kind: DatumKind::Axis { direction: Z },
        },
    ]
}

/// TRUE when the id names a principal datum (origin, plane, or axis).
pub fn is_datum_id(id: &str) -> bool {
    matches!(
        id,
        DATUM_ORIGIN_ID
            | DATUM_PLANE_XY_ID
            | DATUM_PLANE_XZ_ID
            | DATUM_PLANE_YZ_ID
            | DATUM_AXIS_X_ID
            | DATUM_AXIS_Y_ID
            | DATUM_AXIS_Z_ID
    )
}

/// TRUE when the id names one of the three principal PLANES (a valid sketch
/// support).
pub fn is_datum_plane_id(id: &str) -> bool {
    matches!(
        id,
        DATUM_PLANE_XY_ID | DATUM_PLANE_XZ_ID | DATUM_PLANE_YZ_ID
    )
}

/// The frame of a principal datum plane.
///
/// Fails with a typed error for axis/origin ids — an axis is not a plane and
/// the failure must say so rather than guessing.
pub fn datum_plane_frame(id: &str) -> ModelResult<WorkPlaneFrame> {
    match id {
        DATUM_PLANE_XY_ID => Ok(WorkPlaneFrame::base_xy()),
        DATUM_PLANE_XZ_ID => Ok(WorkPlaneFrame {
            origin: ORIGIN,
            normal: [0.0, -1.0, 0.0],
            u: X,
            v: Z,
        }),
        DATUM_PLANE_YZ_ID => Ok(WorkPlaneFrame {
            origin: ORIGIN,
            normal: X,
            u: Y,
            v: Z,
        }),
        DATUM_ORIGIN_ID => Err(ModelError::ReferenceInvalidated(
            "datum-origin is a point, not a plane: it cannot support a sketch".into(),
        )),
        other => Err(ModelError::ReferenceInvalidated(format!(
            "'{other}' is not a principal datum plane"
        ))),
    }
}

/// The direction of a principal datum axis.
///
/// Fails with a typed error for plane/origin ids — a plane is not an axis.
pub fn datum_axis_direction(id: &str) -> ModelResult<[f64; 3]> {
    match id {
        DATUM_AXIS_X_ID => Ok(X),
        DATUM_AXIS_Y_ID => Ok(Y),
        DATUM_AXIS_Z_ID => Ok(Z),
        other => Err(ModelError::ReferenceInvalidated(format!(
            "'{other}' is not a principal datum axis"
        ))),
    }
}

/// Resolve a sketch/feature SUPPORT reference to a concrete plane frame.
///
/// Accepts either a principal datum plane (virtual, always present) or the id
/// of a persisted work-plane feature (CAD-013). An origin id is refused with
/// a typed reason — a point cannot support a planar sketch.
pub fn support_plane_frame(model: &Model, support: &str) -> ModelResult<WorkPlaneFrame> {
    if is_datum_plane_id(support) {
        return datum_plane_frame(support);
    }
    if support == DATUM_ORIGIN_ID {
        return Err(ModelError::ReferenceInvalidated(
            "datum-origin is a point, not a plane: it cannot support a sketch".into(),
        ));
    }
    model.work_plane_frame(support)
}

/// Resolve a plane ATTACHMENT reference (CAD-013 `plane_feature`) to its
/// frame. Accepts principal datum planes and CAD-013 work-plane features —
/// the one resolver every plane-consuming operation (extrude, cut-extrude)
/// goes through, so a sketch attached to a datum plane and one attached to a
/// work plane are indistinguishable downstream. The origin datum refuses with
/// a typed reason (a point carries no profile), and an unknown id fails
/// truthfully instead of silently falling back to any plane.
pub fn attachment_plane_frame(model: &Model, plane: &str) -> ModelResult<WorkPlaneFrame> {
    if is_datum_plane_id(plane) {
        return datum_plane_frame(plane);
    }
    if plane == DATUM_ORIGIN_ID {
        return Err(ModelError::ReferenceInvalidated(
            "datum-origin is a point, not a plane: it cannot carry an attached profile".into(),
        ));
    }
    model.work_plane_frame(plane)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn assert_orthonormal_plane(normal: [f64; 3], u: [f64; 3], v: [f64; 3]) {
        let dot = |a: [f64; 3], b: [f64; 3]| a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        let cross = |a: [f64; 3], b: [f64; 3]| {
            [
                a[1] * b[2] - a[2] * b[1],
                a[2] * b[0] - a[0] * b[2],
                a[0] * b[1] - a[1] * b[0],
            ]
        };
        for axis in [normal, u, v] {
            assert!((dot(axis, axis) - 1.0).abs() < 1e-12, "unit length");
        }
        assert!(
            dot(u, v).abs() < 1e-12 && dot(normal, u).abs() < 1e-12 && dot(normal, v).abs() < 1e-12,
            "orthogonal"
        );
        let n2 = cross(u, v);
        for i in 0..3 {
            assert!((n2[i] - normal[i]).abs() < 1e-12, "right-handed u x v = n");
        }
    }

    /// Determinism is the datum contract: the same call, twice, identical.
    #[test]
    fn d15_principal_datums_are_deterministic() {
        assert_eq!(principal_datums(), principal_datums());
        assert_eq!(principal_datums().len(), 7);
        let ids: Vec<&str> = principal_datums().iter().map(|d| d.id).collect();
        for id in ids {
            assert!(is_datum_id(id));
        }
        assert!(!is_datum_id("f-some-feature"));
        assert!(!is_datum_id("datum-plane-ab"));
    }

    /// Every principal plane is orthonormal, right-handed, and anchored at the
    /// model origin, with the documented orientation convention.
    #[test]
    fn d15_principal_plane_frames_are_orthonormal_and_conventional() {
        for d in principal_datums() {
            if let DatumKind::Plane { normal, u, v } = d.kind {
                assert_orthonormal_plane(normal, u, v);
                let frame = datum_plane_frame(d.id).expect("plane resolves");
                assert_eq!(frame.origin, ORIGIN);
                assert_eq!(frame.normal, normal);
                assert_eq!(frame.u, u);
                assert_eq!(frame.v, v);
            }
        }
        // The base XY plane must reproduce model space exactly (CAD-013 rule):
        // local (x, y) is model (x, y).
        let xy = datum_plane_frame(DATUM_PLANE_XY_ID).unwrap();
        assert_eq!(xy.to_model([30.0, 40.0, 0.0]), [30.0, 40.0, 0.0]);
    }

    /// Datum planes resolve to frames; the origin refuses with a typed reason
    /// (a point cannot support a sketch); unknown ids are never guessed.
    #[test]
    fn d15_datum_plane_resolution_fails_truthfully() {
        assert!(datum_plane_frame(DATUM_PLANE_XY_ID).is_ok());
        let err = datum_plane_frame(DATUM_ORIGIN_ID).expect_err("origin is not a plane");
        assert!(
            err.to_string().contains("datum-origin"),
            "the refusal names the datum: {err}"
        );
        let err = datum_plane_frame("f-not-a-datum").expect_err("unknown refused");
        assert!(err.to_string().contains("f-not-a-datum"));
        // Axes resolve as AXES, not planes.
        assert!(datum_axis_direction(DATUM_AXIS_X_ID).is_ok());
        let err = datum_axis_direction(DATUM_PLANE_XY_ID).expect_err("plane is not an axis");
        assert!(err.to_string().contains(DATUM_PLANE_XY_ID));
    }

    /// The support resolver accepts datum planes and CAD-013 work-plane
    /// features, and refuses the origin datum truthfully.
    #[test]
    fn d15_support_plane_resolution_accepts_datums_and_work_planes() {
        use super::super::{Feature, FeatureId, FeatureKind};
        let mut model = Model::new(super::super::ModelId::from_string("m-d15"));
        let mut plane = Feature::new(FeatureId::from_string("wp-1"), FeatureKind::WorkPlane);
        plane.parameters.insert(
            "origin_x".into(),
            super::super::ParameterValue::Literal { number: 0.0 },
        );
        plane.parameters.insert(
            "origin_y".into(),
            super::super::ParameterValue::Literal { number: 0.0 },
        );
        plane.parameters.insert(
            "origin_z".into(),
            super::super::ParameterValue::Literal { number: 10.0 },
        );
        plane.parameters.insert(
            "normal_x".into(),
            super::super::ParameterValue::Literal { number: 0.0 },
        );
        plane.parameters.insert(
            "normal_y".into(),
            super::super::ParameterValue::Literal { number: 0.0 },
        );
        plane.parameters.insert(
            "normal_z".into(),
            super::super::ParameterValue::Literal { number: 1.0 },
        );
        model.features.push(plane);

        // Datum plane resolves.
        let f = super::support_plane_frame(&model, DATUM_PLANE_XY_ID).expect("datum resolves");
        assert_eq!(f.normal, Z);
        // Work-plane feature resolves through the same resolver.
        let f2 = super::support_plane_frame(&model, "wp-1").expect("work plane resolves");
        assert_eq!(f2.origin, [0.0, 0.0, 10.0]);
        // Origin datum refuses truthfully.
        let err =
            super::support_plane_frame(&model, DATUM_ORIGIN_ID).expect_err("origin is a point");
        assert!(err.to_string().contains("datum-origin"));
    }

    /// A FeatureRef parameter targeting a principal datum is a VALID
    /// reference: derive_dependencies resolves it (no error, no phantom edge
    /// to a non-existent feature), while a non-datum missing target still
    /// fails truthfully — the pre-D1.5 contract is preserved.
    #[test]
    fn d15_datum_feature_refs_resolve_in_the_dependency_graph() {
        use super::super::graph;
        use super::super::{Feature, FeatureId, FeatureKind, Model, ModelId, ParameterValue};
        let mut model = Model::new(ModelId::from_string("m-d15-graph"));

        // A sketch-like feature supported on the XY datum plane via FeatureRef.
        let mut sketch = Feature::new(FeatureId::from_string("sketch-1"), FeatureKind::WorkPlane);
        sketch.parameters.insert(
            "support_plane".into(),
            ParameterValue::FeatureRef {
                feature: FeatureId::from_string(DATUM_PLANE_XY_ID),
            },
        );
        model.features.push(sketch);

        let deps = graph::derive_dependencies(&model).expect("datum ref resolves");
        // The datum is a virtual root: validated, but no ordering edge.
        assert!(
            deps.values().all(|v| v.is_empty()),
            "datum refs contribute no dependency edges"
        );

        // A NON-datum missing reference still fails truthfully.
        let mut bad = Feature::new(FeatureId::from_string("sketch-2"), FeatureKind::WorkPlane);
        bad.parameters.insert(
            "support_plane".into(),
            ParameterValue::FeatureRef {
                feature: FeatureId::from_string("f-vanished"),
            },
        );
        model.features.push(bad);
        let err = graph::derive_dependencies(&model).expect_err("missing ref fails");
        assert!(err.to_string().contains("f-vanished"));
    }

    /// A datum reference persisted in a feature parameter survives a full
    /// serde round trip of the MODEL — reopen re-resolves it deterministically
    /// because resolution is a pure function of the datum constants.
    #[test]
    fn d15_datum_reference_survives_model_serialization() {
        use super::super::{Feature, FeatureId, FeatureKind, Model, ModelId, ParameterValue};
        let mut model = Model::new(ModelId::from_string("m-d15-serde"));
        let mut sketch = Feature::new(
            FeatureId::from_string("sketch-on-xy"),
            FeatureKind::WorkPlane,
        );
        sketch.parameters.insert(
            "support_plane".into(),
            ParameterValue::FeatureRef {
                feature: FeatureId::from_string(DATUM_PLANE_XY_ID),
            },
        );
        model.features.push(sketch);

        let json = serde_json::to_string(&model).expect("model serializes");
        assert!(json.contains(DATUM_PLANE_XY_ID), "datum id persisted");
        let back: Model = serde_json::from_str(&json).expect("model deserializes");
        let param = back.features[0]
            .parameters
            .get("support_plane")
            .cloned()
            .expect("support parameter survives");
        match param {
            ParameterValue::FeatureRef { feature } => {
                assert_eq!(feature.0, DATUM_PLANE_XY_ID);
            }
            other => panic!("unexpected parameter: {other:?}"),
        }
        // And the graph resolves the reloaded reference.
        assert!(super::super::graph::derive_dependencies(&back).is_ok());
    }
}
