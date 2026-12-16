//! CAD-013 — true work planes: a persisted, verifiable plane definition, its
//! orthonormal frame, and the sketch-attachment contract that binds a profile to
//! the plane it was drawn on.
//!
//! Three things are persisted:
//!
//! 1. **The plane itself** — `origin` (a point on the plane) and `normal`, stored
//!    as the feature's `origin_*` / `normal_*` roles, exactly as before CAD-013.
//! 2. **The offset derivation** — an offset plane additionally records
//!    [`ROLE_OFFSET_MM`], plus [`ROLE_SUPPORT_PLANE`] when it is measured from
//!    another work plane rather than the base XY plane. The plane is then
//!    *derived*: its origin must be `support.origin + support.normal * offset_mm`
//!    and its normal must be the support's normal. The derivation is checked when
//!    the feature is authored and re-checked on every regeneration, so a document
//!    whose plane was edited by hand fails loudly instead of silently drifting
//!    away from the geometry it supports.
//! 3. **The attachment** — a feature carrying the [`ROLE_PLANE_FEATURE`] role (an
//!    extrude or a cut-extrude) declares that the profile it persists was
//!    expressed in that plane's local coordinates. [`resolve_plane_attachment`]
//!    bakes it into model space once, at plan time, so the approved operation,
//!    the executed geometry and the stored feature all hold the same coordinates;
//!    regeneration re-checks that the stored profile still lies on its plane.
//!
//! Sketch-local coordinates map as
//! `model = origin + x * u + y * v + z * normal`, where `(u, v)` is the frame's
//! orthonormal basis. The basis prefers the projection of world +X, so a plane at
//! the origin with a +Z normal reproduces model space exactly — attaching one
//! changes nothing.

use crate::model::geometry_value::ProfileValue;
use crate::model::parameter::{resolve_optional_feature_ref_role, resolve_optional_role};
use crate::model::{Feature, FeatureId, FeatureKind, Model, ModelError, ModelResult};
use crate::plan::PlannedOperation;

/// Plane-membership tolerance, in millimetres. Persisted profiles round-trip
/// through JSON bit-exactly, so this only has to absorb the arithmetic of the
/// frame transform itself.
pub const PLANE_TOL_MM: f64 = 1e-6;

/// The role an offset plane records its signed offset under.
pub const ROLE_OFFSET_MM: &str = "offset_mm";
/// The role naming the work plane an offset is measured from. Absent means the
/// base XY plane.
pub const ROLE_SUPPORT_PLANE: &str = "support_plane";
/// The role naming the work plane a persisted profile was drawn on.
pub const ROLE_PLANE_FEATURE: &str = "plane_feature";

fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

fn cross(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

fn scale(a: [f64; 3], k: f64) -> [f64; 3] {
    [a[0] * k, a[1] * k, a[2] * k]
}

fn add(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

fn sub(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

fn length(a: [f64; 3]) -> f64 {
    dot(a, a).sqrt()
}

fn all_finite(values: &[f64]) -> bool {
    values.iter().all(|v| v.is_finite())
}

/// An orthonormal frame of a work plane in model space.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct WorkPlaneFrame {
    /// A point on the plane.
    pub origin: [f64; 3],
    /// Unit normal (local +z).
    pub normal: [f64; 3],
    /// Unit in-plane axis (local +x).
    pub u: [f64; 3],
    /// Unit in-plane axis (local +y).
    pub v: [f64; 3],
}

impl WorkPlaneFrame {
    /// Build the frame of a plane through `origin` with direction `normal`.
    ///
    /// The normal is normalised — a direction, not a length, is what defines a
    /// plane — and the in-plane basis prefers the projection of world +X so that
    /// the base plane maps identically: local `(x, y)` stays model `(x, y)`.
    pub fn new(origin: [f64; 3], normal: [f64; 3]) -> ModelResult<Self> {
        if !all_finite(&origin) || !all_finite(&normal) {
            return Err(ModelError::V3Schema(
                "WORK_PLANE_NOT_FINITE: a work plane needs finite origin and normal components"
                    .into(),
            ));
        }
        let len = length(normal);
        if len <= 1e-12 {
            return Err(ModelError::V3Schema(
                "WORK_PLANE_NORMAL_ZERO: a work plane normal must have a non-zero length".into(),
            ));
        }
        let n = scale(normal, 1.0 / len);
        let mut u = sub([1.0, 0.0, 0.0], scale(n, dot(n, [1.0, 0.0, 0.0])));
        if length(u) <= 1e-9 {
            u = sub([0.0, 1.0, 0.0], scale(n, dot(n, [0.0, 1.0, 0.0])));
        }
        if length(u) <= 1e-9 {
            return Err(ModelError::V3Schema(
                "WORK_PLANE_BASIS_UNDEFINED: no in-plane axis could be derived from this normal"
                    .into(),
            ));
        }
        let u = scale(u, 1.0 / length(u));
        let v = cross(n, u);
        Ok(WorkPlaneFrame {
            origin,
            normal: n,
            u,
            v,
        })
    }

    /// The base XY plane: the support every offset is measured from when no
    /// `support_plane` feature is named.
    pub fn base_xy() -> Self {
        WorkPlaneFrame {
            origin: [0.0, 0.0, 0.0],
            normal: [0.0, 0.0, 1.0],
            u: [1.0, 0.0, 0.0],
            v: [0.0, 1.0, 0.0],
        }
    }

    /// Map a plane-local point into model space.
    pub fn to_model(&self, local: [f64; 3]) -> [f64; 3] {
        add(
            add(
                add(self.origin, scale(self.u, local[0])),
                scale(self.v, local[1]),
            ),
            scale(self.normal, local[2]),
        )
    }

    /// Signed distance of a model-space point from the plane, along the normal.
    pub fn signed_distance(&self, point: [f64; 3]) -> f64 {
        dot(sub(point, self.origin), self.normal)
    }
}

/// The offset derivation of a work plane, read back from its persisted roles.
///
/// `offset_mm` absent means the plane is free-form: an authored origin/normal
/// with no support to be derived from — exactly what a document written before
/// CAD-013 contains, and still valid.
#[derive(Debug, Clone, PartialEq)]
pub struct WorkPlaneDerivation {
    pub offset_mm: f64,
    /// The support plane's feature id; `None` means the base XY plane.
    pub support_plane: Option<String>,
}

impl Model {
    /// The frame of a persisted work-plane feature.
    pub fn work_plane_frame(&self, feature_id: &str) -> ModelResult<WorkPlaneFrame> {
        let feature = self.work_plane_feature(feature_id)?;
        let origin = [
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "origin_x",
            )?,
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "origin_y",
            )?,
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "origin_z",
            )?,
        ];
        let normal = [
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "normal_x",
            )?,
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "normal_y",
            )?,
            crate::model::parameter::resolve_role(
                self,
                &feature.id,
                &feature.parameters,
                "normal_z",
            )?,
        ];
        WorkPlaneFrame::new(origin, normal)
    }

    /// D1.5: resolve a plane reference to its frame — a PRINCIPAL DATUM plane
    /// (deterministic virtual reference, present in every model; see
    /// `model::datum`) or a persisted work-plane feature. THE single dispatch
    /// point for plane references in authoring, regeneration and attachment:
    /// the D1.5-MANUAL-006 defect was exactly a plane reference
    /// (`datum-plane-xy`) reaching `work_plane_feature` — which only knows
    /// persisted features — and failing as ReferenceInvalidated.
    pub fn plane_frame_of(&self, plane_id: &str) -> ModelResult<WorkPlaneFrame> {
        if crate::model::datum::is_datum_plane_id(plane_id) {
            return crate::model::datum::datum_plane_frame(plane_id);
        }
        if plane_id == crate::model::datum::DATUM_ORIGIN_ID {
            return Err(ModelError::ReferenceInvalidated(
                "datum-origin is a point, not a plane: it cannot carry a profile or attach a feature"
                    .into(),
            ));
        }
        self.work_plane_frame(plane_id)
    }

    /// Fetch a feature and prove it really is a work plane. A reference that
    /// points at a body (or at nothing) is reported as such, not as a missing
    /// plane.
    pub fn work_plane_feature(&self, feature_id: &str) -> ModelResult<&Feature> {
        let feature = self
            .features
            .iter()
            .find(|f| f.id.0 == feature_id)
            .ok_or_else(|| {
                ModelError::ReferenceInvalidated(format!(
                    "work plane {feature_id} does not exist in this model"
                ))
            })?;
        if feature.kind != FeatureKind::WorkPlane {
            return Err(ModelError::V3Schema(format!(
                "WORK_PLANE_EXPECTED: feature {feature_id} is not a work plane, so nothing can be \
                 attached to it"
            )));
        }
        Ok(feature)
    }
}

/// Read a feature's offset derivation, if it has one.
pub fn work_plane_derivation(
    model: &Model,
    feature_id: &FeatureId,
) -> ModelResult<Option<WorkPlaneDerivation>> {
    let feature = model
        .features
        .iter()
        .find(|f| &f.id == feature_id)
        .ok_or_else(|| {
            ModelError::ReferenceInvalidated(format!(
                "work plane {feature_id} does not exist in this model"
            ))
        })?;
    let offset = resolve_optional_role(model, &feature.id, &feature.parameters, ROLE_OFFSET_MM)?;
    let support = resolve_optional_feature_ref_role(
        model,
        &feature.id,
        &feature.parameters,
        ROLE_SUPPORT_PLANE,
    )?;
    Ok(offset.map(|offset_mm| WorkPlaneDerivation {
        offset_mm,
        support_plane: support.map(|id| id.0),
    }))
}

/// The support frame an offset is measured from: the named work plane, or the
/// base XY plane when `support_plane` is absent.
fn support_frame(model: &Model, support_plane: Option<&str>) -> ModelResult<WorkPlaneFrame> {
    match support_plane {
        // D1.5: an offset may be measured from a PRINCIPAL DATUM plane — the
        // deterministic virtual reference layer (model::datum) — not only from
        // a persisted work-plane feature.
        Some(id) if crate::model::datum::is_datum_plane_id(id) => {
            crate::model::datum::datum_plane_frame(id)
        }
        Some(id) => model.work_plane_frame(id),
        None => Ok(WorkPlaneFrame::base_xy()),
    }
}

/// Check a work-plane definition against the plane it is derived from.
///
/// Called at plan time — so the failure is visible before anything is approved —
/// and again at authoring time, so an inconsistent plane can never be persisted.
pub fn validate_work_plane(
    model: &Model,
    origin: [f64; 3],
    normal: [f64; 3],
    offset_mm: Option<f64>,
    support_plane: Option<&str>,
) -> ModelResult<()> {
    let plane = WorkPlaneFrame::new(origin, normal)?;
    let Some(offset) = offset_mm else {
        // A support with no offset says nothing about where the plane is; refuse
        // it rather than persist a role that can never be re-checked.
        if support_plane.is_some() {
            return Err(ModelError::V3Schema(
                "WORK_PLANE_SUPPORT_WITHOUT_OFFSET: a work plane that names a support must also \
                 record the offset it sits at"
                    .into(),
            ));
        }
        return Ok(()); // free-form plane: origin and normal are the whole definition
    };
    if !offset.is_finite() {
        return Err(ModelError::V3Schema(
            "WORK_PLANE_OFFSET_NOT_FINITE: an offset plane needs a finite offset".into(),
        ));
    }
    let support = support_frame(model, support_plane)?;
    // An offset plane is a PURE translation of its support: same orientation …
    if dot(plane.normal, support.normal) < 1.0 - 1e-9 {
        return Err(ModelError::V3Schema(format!(
            "WORK_PLANE_OFFSET_NORMAL: an offset plane keeps its support's normal ({}, {}, {}); \
             this plane's normal ({}, {}, {}) is not an offset of it",
            support.normal[0],
            support.normal[1],
            support.normal[2],
            plane.normal[0],
            plane.normal[1],
            plane.normal[2],
        )));
    }
    // … displaced exactly `offset_mm` along it.
    let expected = add(support.origin, scale(support.normal, offset));
    let delta = sub(plane.origin, expected);
    if length(delta) > PLANE_TOL_MM {
        return Err(ModelError::V3Schema(format!(
            "WORK_PLANE_OFFSET_ORIGIN: an offset of {offset} mm from {} must sit at ({}, {}, {}), \
             not ({}, {}, {})",
            support_plane.unwrap_or("the base XY plane"),
            expected[0],
            expected[1],
            expected[2],
            plane.origin[0],
            plane.origin[1],
            plane.origin[2],
        )));
    }
    Ok(())
}

/// Read an optional `plane_feature` role out of a persisted feature.
pub fn plane_of(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, crate::model::ParameterValue>,
) -> ModelResult<Option<FeatureId>> {
    resolve_optional_feature_ref_role(model, feature_id, parameters, ROLE_PLANE_FEATURE)
}

/// Read an optional `offset_mm` role out of a persisted feature.
pub fn offset_of(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, crate::model::ParameterValue>,
) -> ModelResult<Option<f64>> {
    resolve_optional_role(model, feature_id, parameters, ROLE_OFFSET_MM)
}

/// Read an optional `support_plane` role out of a persisted feature.
pub fn support_of(
    model: &Model,
    feature_id: &FeatureId,
    parameters: &std::collections::BTreeMap<String, crate::model::ParameterValue>,
) -> ModelResult<Option<String>> {
    Ok(
        resolve_optional_feature_ref_role(model, feature_id, parameters, ROLE_SUPPORT_PLANE)?
            .map(|id| id.0),
    )
}

/// Re-verify a persisted plane during regeneration: the definition still derives
/// from its support, and the support still precedes it in the feature list.
pub fn verify_work_plane(model: &Model, plane_id: &FeatureId) -> ModelResult<()> {
    let frame = model.work_plane_frame(&plane_id.0)?;
    let derivation = work_plane_derivation(model, plane_id)?;
    if let Some(derivation) = derivation {
        validate_work_plane(
            model,
            frame.origin,
            frame.normal,
            Some(derivation.offset_mm),
            derivation.support_plane.as_deref(),
        )?;
        if let Some(support) = derivation.support_plane.as_deref() {
            // A support must come first so regeneration resolves it
            // deterministically; a document reordered by hand is not.
            let plane_index = model.features.iter().position(|f| &f.id == plane_id);
            let support_index = model.features.iter().position(|f| f.id.0 == support);
            if let (Some(p), Some(s)) = (plane_index, support_index) {
                if s >= p {
                    return Err(ModelError::ReferenceInvalidated(format!(
                        "WORK_PLANE_SUPPORT_ORDER: work plane {plane_id} is derived from \
                         {support}, which appears after it (index {s} >= {p}); a support must be \
                         authored first so regeneration can resolve it deterministically"
                    )));
                }
            }
        }
    }
    Ok(())
}

/// Validate a profile's placement against the plane it is attached to.
///
/// Used when a feature is authored — the bake must already have happened — and
/// when a saved document is regenerated: the persisted profile must still lie on
/// the plane it declares.
pub fn validate_profile_on_plane(
    model: &Model,
    profile: &ProfileValue,
    vector_mm: &[f64; 3],
    plane_id: &str,
) -> ModelResult<()> {
    let frame = model.plane_frame_of(plane_id)?;
    let off_plane = |point: [f64; 3], what: &str| -> ModelResult<()> {
        let distance = frame.signed_distance(point).abs();
        if distance > PLANE_TOL_MM {
            return Err(ModelError::V3Schema(format!(
                "PROFILE_OFF_PLANE: {what} is {distance} mm from work plane {plane_id}; the \
                 profile does not lie on the plane it declares"
            )));
        }
        Ok(())
    };
    match profile {
        ProfileValue::Polygon { points_mm } => {
            for (index, point) in points_mm.iter().enumerate() {
                off_plane(*point, &format!("polygon point {index}"))?;
            }
        }
        ProfileValue::Circle {
            normal, center_mm, ..
        }
        | ProfileValue::Ellipse {
            normal, center_mm, ..
        } => {
            off_plane(*center_mm, "profile centre")?;
            let len = length(*normal);
            if len > 1e-12 && (dot(*normal, frame.normal).abs() / len) < 1.0 - 1e-9 {
                return Err(ModelError::V3Schema(format!(
                    "PROFILE_NORMAL_OFF_PLANE: the profile's normal ({}, {}, {}) is not aligned \
                     with work plane {plane_id}'s normal ({}, {}, {})",
                    normal[0],
                    normal[1],
                    normal[2],
                    frame.normal[0],
                    frame.normal[1],
                    frame.normal[2],
                )));
            }
        }
        ProfileValue::Spline {
            control_points_mm, ..
        } => {
            for (index, point) in control_points_mm.iter().enumerate() {
                off_plane(*point, &format!("spline control point {index}"))?;
            }
        }
    }
    // The extrusion runs along the plane's normal: a persisted vector that has
    // drifted off that axis means the stored feature no longer matches the plane
    // it claims.
    let depth = length(*vector_mm);
    if depth > 0.0 && dot(*vector_mm, frame.normal).abs() < depth * (1.0 - 1e-9) {
        return Err(ModelError::V3Schema(format!(
            "VECTOR_OFF_PLANE: the extrusion vector ({}, {}, {}) is not along work plane \
             {plane_id}'s normal ({}, {}, {})",
            vector_mm[0],
            vector_mm[1],
            vector_mm[2],
            frame.normal[0],
            frame.normal[1],
            frame.normal[2],
        )));
    }
    Ok(())
}

/// Is every point of this profile already on the plane? A profile that is
/// already on its plane is in MODEL space — baking it again would displace it a
/// second time, and this is what makes resolution idempotent.
fn profile_on_plane(profile: &ProfileValue, frame: &WorkPlaneFrame) -> bool {
    let on = |p: [f64; 3]| frame.signed_distance(p).abs() <= PLANE_TOL_MM;
    match profile {
        ProfileValue::Polygon { points_mm } => points_mm.iter().copied().all(on),
        ProfileValue::Circle { center_mm, .. } | ProfileValue::Ellipse { center_mm, .. } => {
            on(*center_mm)
        }
        ProfileValue::Spline {
            control_points_mm, ..
        } => control_points_mm.iter().copied().all(on),
    }
}

/// Express a plane-local profile in model space.
///
/// A profile's circle/ellipse normal is itself plane-local (the sketch plane's
/// +z), so on the way out it becomes the plane's normal — the same rule as for
/// points, applied uniformly: **when `plane_feature` is set, the profile is read
/// as plane-local coordinates.**
fn bake_profile(profile: &ProfileValue, frame: &WorkPlaneFrame) -> ProfileValue {
    let map = |p: [f64; 3]| frame.to_model(p);
    match profile {
        ProfileValue::Polygon { points_mm } => ProfileValue::Polygon {
            points_mm: points_mm.iter().copied().map(map).collect(),
        },
        ProfileValue::Circle {
            r_mm,
            normal: _local_normal,
            center_mm,
        } => ProfileValue::Circle {
            r_mm: *r_mm,
            normal: frame.normal,
            center_mm: map(*center_mm),
        },
        ProfileValue::Ellipse {
            a_mm,
            b_mm,
            normal: _local_normal,
            center_mm,
        } => ProfileValue::Ellipse {
            a_mm: *a_mm,
            b_mm: *b_mm,
            normal: frame.normal,
            center_mm: map(*center_mm),
        },
        ProfileValue::Spline {
            control_points_mm,
            degree,
            knots,
            weights,
        } => ProfileValue::Spline {
            control_points_mm: control_points_mm.iter().copied().map(map).collect(),
            degree: *degree,
            knots: knots.clone(),
            weights: weights.clone(),
        },
    }
}

/// The extrusion direction of an attached profile is the plane's own normal; the
/// authored vector supplies the depth, and its sign — when it has a comparable
/// direction — selects the side. A vector with nothing to compare simply
/// extrudes along +normal.
fn bake_vector(vector_mm: [f64; 3], frame: &WorkPlaneFrame) -> [f64; 3] {
    let depth = length(vector_mm);
    let sign = if dot(vector_mm, frame.normal) < 0.0 {
        -1.0
    } else {
        1.0
    };
    scale(frame.normal, depth * sign)
}

/// Resolve a mirror operation's work-plane reference against the session model.
///
/// CAD-013: a mirror may name a work plane instead of an explicit origin/normal.
/// The plane's persisted frame IS the mirror plane, so this bakes the frame into
/// `plane_origin`/`plane_normal` at plan time — the approval, the executed
/// transform and the persisted feature all carry the real plane coordinates, and
/// regeneration can re-check the persisted mirror against the plane it names.
/// An operation without `plane_feature` is returned unchanged.
pub fn resolve_mirror_plane(
    operation: &PlannedOperation,
    model: &Model,
) -> ModelResult<PlannedOperation> {
    let PlannedOperation::MirrorActive {
        // The authored coordinates are REPLACED by the plane's frame below;
        // they are matched only to rebuild the operation shape.
        plane_origin: _,
        plane_normal: _,
        plane_feature,
    } = operation
    else {
        return Ok(operation.clone());
    };
    let Some(plane) = plane_feature else {
        return Ok(operation.clone());
    };
    let frame = model.work_plane_frame(plane)?;
    Ok(PlannedOperation::MirrorActive {
        plane_origin: frame.origin,
        plane_normal: frame.normal,
        plane_feature: plane_feature.clone(),
    })
}

/// Re-verify a persisted mirror against the work plane it claims to mirror
/// across. The persisted origin/normal must still BE that plane's frame — a
/// document edited by hand must fail loudly rather than mirror across geometry
/// the plane no longer describes.
pub fn verify_mirror_on_plane(
    model: &Model,
    origin: [f64; 3],
    normal: [f64; 3],
    plane_id: &str,
) -> ModelResult<()> {
    let frame = model.work_plane_frame(plane_id)?;
    let origin_delta = sub(origin, frame.origin);
    if length(origin_delta) > PLANE_TOL_MM {
        return Err(ModelError::V3Schema(format!(
            "MIRROR_OFF_PLANE: the mirror origin ({}, {}, {}) does not sit on work plane \
             {plane_id} (frame origin {}, {}, {})",
            origin[0], origin[1], origin[2], frame.origin[0], frame.origin[1], frame.origin[2],
        )));
    }
    let normal_len = length(normal);
    if normal_len < 1e-12
        || dot(normal, frame.normal) / (normal_len * length(frame.normal)) < 1.0 - 1e-9
    {
        return Err(ModelError::V3Schema(format!(
            "MIRROR_NORMAL_OFF_PLANE: the mirror normal ({}, {}, {}) is not the normal of work \
             plane {plane_id} ({}, {}, {})",
            normal[0], normal[1], normal[2], frame.normal[0], frame.normal[1], frame.normal[2],
        )));
    }
    Ok(())
}

/// Resolve a planned operation's work-plane meaning against the session model.
///
/// * `CreateWorkPlane` — the definition is checked against its support. Nothing
///   is rewritten: what the user approved is what gets persisted.
/// * `ExtrudeProfile` / `CutExtrude` carrying `plane_feature` — the profile is
///   baked from plane-local into model space and the vector is aligned to the
///   plane's normal, so the approval, the executed geometry and the persisted
///   feature all hold the same coordinates.
/// * everything else — returned unchanged.
///
/// Resolution is idempotent: a profile that already lies on its plane is left
/// alone, so re-planning an already-resolved operation cannot displace it twice.
pub fn resolve_plane_attachment(
    operation: &PlannedOperation,
    model: &Model,
) -> ModelResult<PlannedOperation> {
    match operation {
        PlannedOperation::CreateWorkPlane {
            origin,
            normal,
            offset_mm,
            support_plane,
        } => {
            validate_work_plane(
                model,
                *origin,
                *normal,
                *offset_mm,
                support_plane.as_deref(),
            )?;
            Ok(operation.clone())
        }
        PlannedOperation::ExtrudeProfile {
            profile,
            vector_mm,
            plane_feature,
        } => {
            let Some(plane) = plane_feature else {
                return Ok(operation.clone());
            };
            let frame = model.plane_frame_of(plane)?;
            let profile = if profile_on_plane(profile, &frame) {
                profile.clone()
            } else {
                bake_profile(profile, &frame)
            };
            Ok(PlannedOperation::ExtrudeProfile {
                profile,
                vector_mm: bake_vector(*vector_mm, &frame),
                plane_feature: plane_feature.clone(),
            })
        }
        PlannedOperation::CutExtrude {
            target_feature,
            profile,
            vector_mm,
            plane_feature,
        } => {
            let Some(plane) = plane_feature else {
                return Ok(operation.clone());
            };
            let frame = model.plane_frame_of(plane)?;
            let profile = if profile_on_plane(profile, &frame) {
                profile.clone()
            } else {
                bake_profile(profile, &frame)
            };
            Ok(PlannedOperation::CutExtrude {
                target_feature: target_feature.clone(),
                profile,
                vector_mm: bake_vector(*vector_mm, &frame),
                plane_feature: plane_feature.clone(),
            })
        }
        _ => Ok(operation.clone()),
    }
}
