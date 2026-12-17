//! Authoring features into a persisted student model.
//!
//! This is the N3 capture point. Everything before it — `FeatureOrigin`,
//! `ProvenanceSummary`, assist tiers, `SubmissionAttestation` — could record,
//! evaluate, sign and verify authorship, but **nothing wrote it**. Features were
//! executed as one-off approved operations and the authorship machinery sat idle.
//!
//! The rule that makes the record trustworthy: **origin is stamped by the code path
//! that knows how the feature came to exist, not chosen freely by the caller.** A
//! student can pick "human authored" for work the assistant proposed — that is an
//! honesty question, and no software can adjudicate it. But the DISTINCTION between
//! "the human typed the parameters" and "the assistant proposed and the human
//! accepted" is not a matter of opinion: the application knows which happened, so it
//! stamps it, and the student is never given the chance to mislabel that part.
//!
//! The supported entry point is [`author_feature`]: given a model, an operation, and
//! how it came to be authored, it appends a well-formed feature with a stable id, a
//! deterministic authored index, provenance from the origin witness, and (for
//! booleans) a validated tool reference.

use crate::assembly::FaceRef;
use crate::model::geometry_value::{BooleanKind, EdgeSetValue, ProfileValue};
use crate::model::provenance::FeatureOrigin;
use crate::model::workplane::{ROLE_OFFSET_MM, ROLE_PLANE_FEATURE, ROLE_SUPPORT_PLANE};
use crate::model::{
    Feature, FeatureId, FeatureInput, FeatureKind, Model, ModelError, ModelResult, ParameterValue,
};
use crate::plan::PlannedOperation;

/// Witness to how a feature came to exist. Constructed by the code path that
/// observed the authorship, never parsed from user input.
///
/// `Unrecorded` is deliberately not constructible here: a feature that reaches the
/// model through this module always carries a definite origin, and the only way to
/// get `Unrecorded` into a document is to bypass authoring entirely — which the
/// evaluation layer already treats as non-compliant.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OriginWitness {
    /// A human supplied the parameters directly in the authoring UI.
    HumanAuthored,
    /// An assistant proposed the parameters and the human accepted them unchanged.
    AiProposedAccepted,
    /// An assistant proposed and the human then changed at least one parameter.
    AiProposedEdited,
    /// The feature arrived with an imported file.
    Imported,
}

impl OriginWitness {
    /// The origin this witness records.
    pub fn origin(self) -> FeatureOrigin {
        match self {
            OriginWitness::HumanAuthored => FeatureOrigin::HumanAuthored,
            OriginWitness::AiProposedAccepted => FeatureOrigin::AiProposedAccepted,
            OriginWitness::AiProposedEdited => FeatureOrigin::AiProposedEdited,
            OriginWitness::Imported => FeatureOrigin::Imported,
        }
    }

    /// A short human-readable provenance string stored on the feature.
    fn label(self) -> &'static str {
        match self {
            OriginWitness::HumanAuthored => "authored in the modelling workspace by the student",
            OriginWitness::AiProposedAccepted => "proposed by the assistant and accepted unchanged",
            OriginWitness::AiProposedEdited => {
                "proposed by the assistant, then edited by the student"
            }
            OriginWitness::Imported => "arrived with an imported model file",
        }
    }
}

/// The parameters a feature carries, as authored. Built from a planned operation so
/// the SAME parameters that were approved for execution are persisted as the
/// definition — an approval that does not match the stored feature is a defect this
/// construction makes impossible.
#[derive(Debug, Clone, PartialEq)]
pub enum AuthoredParameters {
    Extrude {
        profile: ProfileValue,
        vector_mm: [f64; 3],
        /// CAD-013: the work plane this profile was drawn on. `profile` is
        /// persisted in MODEL space (baked at plan time), and this reference is
        /// what lets regeneration prove it still lies on the plane it declares.
        plane_feature: Option<String>,
    },
    Cylinder {
        r_mm: f64,
        h_mm: f64,
    },
    Box {
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    },
    Translate {
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    },
    Boolean {
        kind: BooleanKind,
        tool_feature: String,
    },
    /// A bounded extrusion subtracted from an explicitly referenced target body.
    /// Unlike a generic boolean, the cutting tool is derived from this feature's
    /// persisted profile and vector at regeneration time.
    CutExtrude {
        target_feature: String,
        profile: ProfileValue,
        vector_mm: [f64; 3],
        /// CAD-013: the work plane this profile was drawn on — see the `Extrude`
        /// variant.
        plane_feature: Option<String>,
    },
    Fillet {
        radius_mm: f64,
        edges: EdgeSetValue,
    },
    Chamfer {
        distance_mm: f64,
        edges: EdgeSetValue,
    },
    Loft {
        sections: Vec<ProfileValue>,
        ruled: bool,
    },
    Sweep {
        profile: ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
        /// D3 (SURF-002): true = the spine is a 3D B-spline through the points
        /// (kernel NotAKnot curve), false = polyline segments. Persisted so
        /// regeneration rebuilds the SAME spine kind the user approved.
        spine_spline: bool,
    },
    /// DIRECT-002: push/pull the planar faces on a named plane.
    OffsetFace {
        plane_point_mm: [f64; 3],
        plane_normal_mm: [f64; 3],
        tol_mm: f64,
        distance_mm: f64,
    },
    /// D3 (FREEFORM): watertight lofted tube through a u×v grid (row-major).
    BsplineTube {
        u: u32,
        v: u32,
        u_periodic: bool,
        points_mm: Vec<[f64; 3]>,
    },
    Revolve {
        profile: ProfileValue,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    RevolveCut {
        target_feature: String,
        profile: ProfileValue,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    /// AERO-004: a NACA four-digit section, stored as the designation inputs
    /// rather than a frozen polygon, so thickness, camber, chord and span stay
    /// editable in the feature tree.
    NacaAirfoil {
        thickness_pct: f64,
        camber_pct: f64,
        camber_position_pct: f64,
        chord_mm: f64,
        span_mm: f64,
        points_per_surface: u32,
    },
    /// AERO-004: a NACA five-digit standard-camber section, stored as its
    /// designation inputs so the tree stays parametric.
    Naca5DigitAirfoil {
        design_lift_coefficient: f64,
        camber_position_pct: f64,
        thickness_pct: f64,
        chord_mm: f64,
        span_mm: f64,
        points_per_surface: u32,
    },
    /// PART-006: the wedge primitive — right-triangle profile (legs dx, dy)
    /// extruded dz along Z. Geometry composes from the validated extrude path.
    Wedge {
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    },
    /// PART-013: sweep a closed profile along a spine polyline and subtract
    /// the tool from the named target body.
    SweepCut {
        target_feature: String,
        profile: ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
    },
    /// PART-015: loft between cross-sections and subtract the tool from the
    /// named target body.
    LoftCut {
        target_feature: String,
        sections: Vec<ProfileValue>,
        ruled: bool,
    },
    /// PART-022: rib — extrude a closed profile to its thickness and union
    /// the thin solid with the named target body.
    Rib {
        target_feature: String,
        profile: ProfileValue,
        vector_mm: [f64; 3],
    },
    /// PART-023: web — a rib network; each profile is extruded to the shared
    /// thickness and unioned with the named target body in sequence.
    Web {
        target_feature: String,
        profiles: Vec<ProfileValue>,
        vector_mm: [f64; 3],
    },
    /// PART-017: helical thread RIDGE representation — a triangular profile
    /// swept along a polyline approximation of a helix and unioned with the
    /// named target body. Real swept geometry; not a manufactured-thread
    /// profile (no flank angles/tolerances/classes).
    HelicalThread {
        target_feature: String,
        radius_mm: f64,
        pitch_mm: f64,
        height_mm: f64,
        ridge_depth_mm: f64,
    },
    /// Split one named body into two pieces with a plane (PART-028, D2-E).
    /// piece_a is the positive-normal side, piece_b the negative side; both
    /// are addressed downstream by body_key.
    Split {
        target_feature: String,
        plane_origin: [f64; 3],
        plane_normal: [f64; 3],
    },
    /// Pattern one named body along a 3D path (PART-036, D2-F): one instance
    /// per path point (first = original), translated copies unioned.
    PathPattern {
        target_feature: String,
        path_points_mm: Vec<[f64; 3]>,
    },
    Hole {
        position: [f64; 3],
        direction: [f64; 3],
        radius_mm: f64,
        depth_mm: f64,
        /// Ignore `depth_mm` and derive the tool depth from the target body's
        /// bounding box so the hole always exits the far side.
        through_all: bool,
    },
    Shell {
        thickness_mm: f64,
        open_face_ids: Vec<u64>,
    },
    RectPattern {
        direction_1: [f64; 3],
        count_1: u32,
        spacing_1_mm: f64,
        direction_2: Option<[f64; 3]>,
        count_2: Option<u32>,
        spacing_2_mm: Option<f64>,
    },
    CircPattern {
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        count: u32,
        angle_rad: f64,
    },
    Mirror {
        plane_origin: [f64; 3],
        plane_normal: [f64; 3],
        /// CAD-013: when set, the plane coordinates above were RESOLVED from
        /// this work plane's persisted frame at plan time, and regeneration
        /// re-checks them against it. `None` keeps an explicit plane.
        plane_feature: Option<String>,
    },
    WorkPlane {
        origin: [f64; 3],
        normal: [f64; 3],
        /// CAD-013: when set, the plane is a DERIVED offset of its support
        /// (`origin = support.origin + support.normal * offset_mm`,
        /// `normal = support.normal`), re-checked at every regeneration.
        /// `None` is a free-form plane — what a pre-CAD-013 document holds.
        offset_mm: Option<f64>,
        /// CAD-013: the work plane the offset is measured from; `None` with
        /// `offset_mm` set means the base XY plane.
        support_plane: Option<String>,
    },
    WorkAxis {
        origin: [f64; 3],
        direction: [f64; 3],
    },
    Sphere {
        r_mm: f64,
    },
    Cone {
        r1_mm: f64,
        r2_mm: f64,
        h_mm: f64,
    },
    Torus {
        r_major_mm: f64,
        r_minor_mm: f64,
    },
    Scale {
        factor: f64,
    },
    Rotate {
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    Offset {
        offset_mm: f64,
    },
    Sew {
        tolerance_mm: f64,
    },
    Clean,
    InsertComponent {
        feature_id: String,
    },
    MateCoincident {
        face_a: FaceRef,
        face_b: FaceRef,
    },
    MateParallel {
        face_a: FaceRef,
        face_b: FaceRef,
    },
    MatePerpendicular {
        face_a: FaceRef,
        face_b: FaceRef,
    },
    MateDistance {
        face_a: FaceRef,
        face_b: FaceRef,
        distance_mm: f64,
    },
    MateAngle {
        face_a: FaceRef,
        face_b: FaceRef,
        angle_rad: f64,
    },
    MateFixed {
        component: String,
    },
    MateLock {
        face_a: FaceRef,
        face_b: FaceRef,
        offset_mm: [f64; 3],
    },
    MateConcentric {
        face_a: FaceRef,
        face_b: FaceRef,
    },
    MateSymmetric {
        face_a: FaceRef,
        face_b: FaceRef,
        plane: FaceRef,
    },
    MateWidth {
        tab_a: FaceRef,
        tab_b: FaceRef,
        center: FaceRef,
    },
    DraftAngle {
        face_ids: Vec<u64>,
        angle_rad: f64,
        pull_direction: [f64; 3],
    },
}

impl AuthoredParameters {
    /// The feature kind these parameters produce.
    pub fn kind(&self) -> FeatureKind {
        match self {
            AuthoredParameters::Extrude { .. } => FeatureKind::ExtrudeProfile,
            AuthoredParameters::Cylinder { .. } => FeatureKind::PrimitiveCylinder,
            AuthoredParameters::Box { .. } => FeatureKind::PrimitiveBox,
            AuthoredParameters::Translate { .. } => FeatureKind::TranslateBody,
            AuthoredParameters::Boolean { .. } => FeatureKind::BooleanBody,
            AuthoredParameters::CutExtrude { .. } => FeatureKind::CutExtrude,
            AuthoredParameters::Fillet { .. } => FeatureKind::FilletEdges,
            AuthoredParameters::Chamfer { .. } => FeatureKind::ChamferEdges,
            AuthoredParameters::Loft { .. } => FeatureKind::LoftSections,
            AuthoredParameters::Sweep { .. } => FeatureKind::SweepPath,
            AuthoredParameters::OffsetFace { .. } => FeatureKind::OffsetFacePlanar,
            AuthoredParameters::BsplineTube { .. } => FeatureKind::BsplineTube,
            AuthoredParameters::Revolve { .. } => FeatureKind::RevolvePath,
            AuthoredParameters::RevolveCut { .. } => FeatureKind::RevolveCutPath,
            AuthoredParameters::NacaAirfoil { .. } => FeatureKind::NacaAirfoil,
            AuthoredParameters::Naca5DigitAirfoil { .. } => FeatureKind::Naca5DigitAirfoil,
            AuthoredParameters::Wedge { .. } => FeatureKind::WedgeBody,
            AuthoredParameters::SweepCut { .. } => FeatureKind::SweepCutPath,
            AuthoredParameters::LoftCut { .. } => FeatureKind::LoftCutSections,
            AuthoredParameters::Rib { .. } => FeatureKind::RibBody,
            AuthoredParameters::Web { .. } => FeatureKind::WebNetwork,
            AuthoredParameters::HelicalThread { .. } => FeatureKind::HelicalThreadRidge,
            AuthoredParameters::Split { .. } => FeatureKind::SplitBody,
            AuthoredParameters::PathPattern { .. } => FeatureKind::PathPattern,
            AuthoredParameters::Hole { .. } => FeatureKind::HoleBody,
            AuthoredParameters::Shell { .. } => FeatureKind::ShellBody,
            AuthoredParameters::RectPattern { .. } => FeatureKind::RectPattern,
            AuthoredParameters::CircPattern { .. } => FeatureKind::CircPattern,
            AuthoredParameters::Mirror { .. } => FeatureKind::MirrorBody,
            AuthoredParameters::WorkPlane { .. } => FeatureKind::WorkPlane,
            AuthoredParameters::WorkAxis { .. } => FeatureKind::WorkAxis,
            AuthoredParameters::Sphere { .. } => FeatureKind::PrimitiveSphere,
            AuthoredParameters::Cone { .. } => FeatureKind::PrimitiveCone,
            AuthoredParameters::Torus { .. } => FeatureKind::PrimitiveTorus,
            AuthoredParameters::Scale { .. } => FeatureKind::ScaleBody,
            AuthoredParameters::Rotate { .. } => FeatureKind::RotateBody,
            AuthoredParameters::Offset { .. } => FeatureKind::OffsetBody,
            AuthoredParameters::Sew { .. } => FeatureKind::SewBody,
            AuthoredParameters::Clean => FeatureKind::CleanBody,
            AuthoredParameters::InsertComponent { feature_id } => FeatureKind::InsertComponent {
                feature_id: feature_id.clone(),
            },
            AuthoredParameters::MateCoincident { face_a, face_b } => FeatureKind::MateCoincident {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
            AuthoredParameters::MateParallel { face_a, face_b } => FeatureKind::MateParallel {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
            AuthoredParameters::MatePerpendicular { face_a, face_b } => {
                FeatureKind::MatePerpendicular {
                    face_a: face_a.clone(),
                    face_b: face_b.clone(),
                }
            }
            AuthoredParameters::MateDistance {
                face_a,
                face_b,
                distance_mm,
            } => FeatureKind::MateDistance {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                distance_mm: *distance_mm,
            },
            AuthoredParameters::MateAngle {
                face_a,
                face_b,
                angle_rad,
            } => FeatureKind::MateAngle {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                angle_rad: *angle_rad,
            },
            AuthoredParameters::MateFixed { component } => FeatureKind::MateFixed {
                component: component.clone(),
            },
            AuthoredParameters::MateLock {
                face_a,
                face_b,
                offset_mm,
            } => FeatureKind::MateLock {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                offset_mm: *offset_mm,
            },
            AuthoredParameters::MateConcentric { face_a, face_b } => FeatureKind::MateConcentric {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            },
            AuthoredParameters::MateSymmetric {
                face_a,
                face_b,
                plane,
            } => FeatureKind::MateSymmetric {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
                plane: plane.clone(),
            },
            AuthoredParameters::MateWidth {
                tab_a,
                tab_b,
                center,
            } => FeatureKind::MateWidth {
                tab_a: tab_a.clone(),
                tab_b: tab_b.clone(),
                center: center.clone(),
            },
            AuthoredParameters::DraftAngle { .. } => FeatureKind::DraftAngle,
        }
    }

    /// The role→binding map the feature persists.
    fn parameters(self) -> Vec<(String, ParameterValue)> {
        let lit = |v: f64| ParameterValue::literal(v);
        match self {
            AuthoredParameters::Rib {
                target_feature,
                profile,
                vector_mm,
            } => vec![
                (
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                ),
                ("profile".into(), ParameterValue::profile(profile)),
                ("vec_x".into(), lit(vector_mm[0])),
                ("vec_y".into(), lit(vector_mm[1])),
                ("vec_z".into(), lit(vector_mm[2])),
            ],
            AuthoredParameters::Web {
                target_feature,
                profiles,
                vector_mm,
            } => {
                let mut params = vec![(
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                )];
                for (i, profile) in profiles.into_iter().enumerate() {
                    params.push((format!("profile_{i}"), ParameterValue::profile(profile)));
                }
                params.push(("vec_x".into(), lit(vector_mm[0])));
                params.push(("vec_y".into(), lit(vector_mm[1])));
                params.push(("vec_z".into(), lit(vector_mm[2])));
                params
            }
            AuthoredParameters::HelicalThread {
                target_feature,
                radius_mm,
                pitch_mm,
                height_mm,
                ridge_depth_mm,
            } => vec![
                (
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                ),
                ("radius_mm".into(), lit(radius_mm)),
                ("pitch_mm".into(), lit(pitch_mm)),
                ("height_mm".into(), lit(height_mm)),
                ("ridge_depth_mm".into(), lit(ridge_depth_mm)),
            ],
            AuthoredParameters::Split {
                target_feature,
                plane_origin,
                plane_normal,
            } => vec![
                (
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                ),
                ("plane_origin_x".into(), lit(plane_origin[0])),
                ("plane_origin_y".into(), lit(plane_origin[1])),
                ("plane_origin_z".into(), lit(plane_origin[2])),
                ("plane_normal_x".into(), lit(plane_normal[0])),
                ("plane_normal_y".into(), lit(plane_normal[1])),
                ("plane_normal_z".into(), lit(plane_normal[2])),
            ],
            AuthoredParameters::PathPattern {
                target_feature,
                path_points_mm,
            } => {
                let mut params = vec![(
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                )];
                for (index, point) in path_points_mm.iter().enumerate() {
                    params.push((format!("path_{index}_x"), lit(point[0])));
                    params.push((format!("path_{index}_y"), lit(point[1])));
                    params.push((format!("path_{index}_z"), lit(point[2])));
                }
                params
            }
            AuthoredParameters::Extrude {
                profile,
                vector_mm,
                plane_feature,
            } => {
                let mut params = vec![
                    ("profile".into(), ParameterValue::profile(profile)),
                    ("dx_mm".into(), lit(vector_mm[0])),
                    ("dy_mm".into(), lit(vector_mm[1])),
                    ("dz_mm".into(), lit(vector_mm[2])),
                ];
                // CAD-013: the attachment is an OPTIONAL role — a feature that
                // does not name a plane binds nothing, which is exactly what an
                // older document contains.
                if let Some(plane) = plane_feature {
                    params.push((
                        ROLE_PLANE_FEATURE.into(),
                        ParameterValue::feature_ref(FeatureId::from_string(plane)),
                    ));
                }
                params
            }
            AuthoredParameters::Cylinder { r_mm, h_mm } => {
                vec![("r_mm".into(), lit(r_mm)), ("h_mm".into(), lit(h_mm))]
            }
            AuthoredParameters::Box {
                dx_mm,
                dy_mm,
                dz_mm,
            } => vec![
                ("dx_mm".into(), lit(dx_mm)),
                ("dy_mm".into(), lit(dy_mm)),
                ("dz_mm".into(), lit(dz_mm)),
            ],
            AuthoredParameters::Translate {
                dx_mm,
                dy_mm,
                dz_mm,
            } => vec![
                ("dx_mm".into(), lit(dx_mm)),
                ("dy_mm".into(), lit(dy_mm)),
                ("dz_mm".into(), lit(dz_mm)),
            ],
            AuthoredParameters::Boolean { kind, tool_feature } => vec![
                ("kind".into(), ParameterValue::boolean(kind)),
                (
                    "tool".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(tool_feature)),
                ),
            ],
            AuthoredParameters::CutExtrude {
                target_feature,
                profile,
                vector_mm,
                plane_feature,
            } => {
                let mut params = vec![
                    (
                        "target".into(),
                        ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                    ),
                    ("profile".into(), ParameterValue::profile(profile)),
                    ("dx_mm".into(), lit(vector_mm[0])),
                    ("dy_mm".into(), lit(vector_mm[1])),
                    ("dz_mm".into(), lit(vector_mm[2])),
                ];
                if let Some(plane) = plane_feature {
                    params.push((
                        ROLE_PLANE_FEATURE.into(),
                        ParameterValue::feature_ref(FeatureId::from_string(plane)),
                    ));
                }
                params
            }
            AuthoredParameters::Fillet { radius_mm, edges } => vec![
                ("radius_mm".into(), lit(radius_mm)),
                ("edges".into(), ParameterValue::edge_set(edges)),
            ],
            AuthoredParameters::Chamfer { distance_mm, edges } => vec![
                ("distance_mm".into(), lit(distance_mm)),
                ("edges".into(), ParameterValue::edge_set(edges)),
            ],
            AuthoredParameters::Loft { sections, ruled } => {
                let mut params = Vec::new();
                for (i, section) in sections.into_iter().enumerate() {
                    params.push((format!("section_{i}"), ParameterValue::profile(section)));
                }
                params.push(("ruled".into(), lit(if ruled { 1.0 } else { 0.0 })));
                params
            }
            AuthoredParameters::Sweep {
                profile,
                spine_points_mm,
                spine_spline,
            } => {
                let mut params = vec![("profile".into(), ParameterValue::profile(profile))];
                for (i, point) in spine_points_mm.into_iter().enumerate() {
                    params.push((format!("spine_{i}_x"), lit(point[0])));
                    params.push((format!("spine_{i}_y"), lit(point[1])));
                    params.push((format!("spine_{i}_z"), lit(point[2])));
                }
                if spine_spline {
                    params.push(("spine_kind".into(), lit(1.0)));
                }
                params
            }
            AuthoredParameters::OffsetFace {
                plane_point_mm,
                plane_normal_mm,
                tol_mm,
                distance_mm,
            } => {
                let mut params = Vec::new();
                for (name, v) in [
                    ("plane_px", plane_point_mm[0]),
                    ("plane_py", plane_point_mm[1]),
                    ("plane_pz", plane_point_mm[2]),
                    ("plane_nx", plane_normal_mm[0]),
                    ("plane_ny", plane_normal_mm[1]),
                    ("plane_nz", plane_normal_mm[2]),
                ] {
                    params.push((name.into(), lit(v)));
                }
                params.push(("tol_mm".into(), lit(tol_mm)));
                params.push(("distance_mm".into(), lit(distance_mm)));
                params
            }
            AuthoredParameters::BsplineTube {
                u,
                v,
                u_periodic,
                points_mm,
            } => {
                let mut params = Vec::new();
                params.push(("grid_u".into(), lit(u as f64)));
                params.push(("grid_v".into(), lit(v as f64)));
                if u_periodic {
                    params.push(("u_periodic".into(), lit(1.0)));
                }
                for (i, point) in points_mm.iter().enumerate() {
                    params.push((format!("pt_{i}_x"), lit(point[0])));
                    params.push((format!("pt_{i}_y"), lit(point[1])));
                    params.push((format!("pt_{i}_z"), lit(point[2])));
                }
                params
            }
            AuthoredParameters::Revolve {
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => vec![
                ("profile".into(), ParameterValue::profile(profile)),
                ("axis_ox".into(), lit(axis_origin[0])),
                ("axis_oy".into(), lit(axis_origin[1])),
                ("axis_oz".into(), lit(axis_origin[2])),
                ("axis_dx".into(), lit(axis_direction[0])),
                ("axis_dy".into(), lit(axis_direction[1])),
                ("axis_dz".into(), lit(axis_direction[2])),
                ("angle_rad".into(), lit(angle_rad)),
            ],
            AuthoredParameters::RevolveCut {
                target_feature,
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                let params = vec![
                    (
                        "target".into(),
                        ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                    ),
                    ("profile".into(), ParameterValue::profile(profile)),
                    ("axis_ox".into(), lit(axis_origin[0])),
                    ("axis_oy".into(), lit(axis_origin[1])),
                    ("axis_oz".into(), lit(axis_origin[2])),
                    ("axis_dx".into(), lit(axis_direction[0])),
                    ("axis_dy".into(), lit(axis_direction[1])),
                    ("axis_dz".into(), lit(axis_direction[2])),
                    ("angle_rad".into(), lit(angle_rad)),
                ];
                params
            }
            AuthoredParameters::NacaAirfoil {
                thickness_pct,
                camber_pct,
                camber_position_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => vec![
                ("thickness_pct".into(), lit(thickness_pct)),
                ("camber_pct".into(), lit(camber_pct)),
                ("camber_position_pct".into(), lit(camber_position_pct)),
                ("chord_mm".into(), lit(chord_mm)),
                ("span_mm".into(), lit(span_mm)),
                ("points_per_surface".into(), lit(points_per_surface as f64)),
            ],
            AuthoredParameters::Naca5DigitAirfoil {
                design_lift_coefficient,
                camber_position_pct,
                thickness_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => vec![
                (
                    "design_lift_coefficient".into(),
                    lit(design_lift_coefficient),
                ),
                ("camber_position_pct".into(), lit(camber_position_pct)),
                ("thickness_pct".into(), lit(thickness_pct)),
                ("chord_mm".into(), lit(chord_mm)),
                ("span_mm".into(), lit(span_mm)),
                ("points_per_surface".into(), lit(points_per_surface as f64)),
            ],
            AuthoredParameters::Wedge {
                dx_mm,
                dy_mm,
                dz_mm,
            } => vec![
                ("dx_mm".into(), lit(dx_mm)),
                ("dy_mm".into(), lit(dy_mm)),
                ("dz_mm".into(), lit(dz_mm)),
            ],
            AuthoredParameters::SweepCut {
                target_feature,
                profile,
                spine_points_mm,
            } => {
                let mut params = vec![
                    (
                        "target".into(),
                        ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                    ),
                    ("profile".into(), ParameterValue::profile(profile)),
                ];
                for (i, point) in spine_points_mm.iter().enumerate() {
                    params.push((format!("spine_{i}_x"), lit(point[0])));
                    params.push((format!("spine_{i}_y"), lit(point[1])));
                    params.push((format!("spine_{i}_z"), lit(point[2])));
                }
                params
            }
            AuthoredParameters::LoftCut {
                target_feature,
                sections,
                ruled,
            } => {
                let mut params = vec![(
                    "target".into(),
                    ParameterValue::feature_ref(FeatureId::from_string(target_feature)),
                )];
                for (i, section) in sections.iter().enumerate() {
                    params.push((
                        format!("section_{i}"),
                        ParameterValue::profile(section.clone()),
                    ));
                }
                params.push(("ruled".into(), lit(if ruled { 1.0 } else { 0.0 })));
                params
            }
            AuthoredParameters::Hole {
                position,
                direction,
                radius_mm,
                depth_mm,
                through_all,
            } => vec![
                ("pos_x".into(), lit(position[0])),
                ("pos_y".into(), lit(position[1])),
                ("pos_z".into(), lit(position[2])),
                ("dir_x".into(), lit(direction[0])),
                ("dir_y".into(), lit(direction[1])),
                ("dir_z".into(), lit(direction[2])),
                ("radius_mm".into(), lit(radius_mm)),
                ("depth_mm".into(), lit(depth_mm)),
                (
                    "through_all".into(),
                    lit(if through_all { 1.0 } else { 0.0 }),
                ),
            ],
            AuthoredParameters::Shell {
                thickness_mm,
                open_face_ids,
            } => {
                let mut params = vec![("thickness_mm".into(), lit(thickness_mm))];
                for (i, id) in open_face_ids.iter().enumerate() {
                    params.push((format!("face_{i}"), lit(*id as f64)));
                }
                params
            }
            AuthoredParameters::RectPattern {
                direction_1,
                count_1,
                spacing_1_mm,
                direction_2,
                count_2,
                spacing_2_mm,
            } => {
                let mut params = vec![
                    ("dir1_x".into(), lit(direction_1[0])),
                    ("dir1_y".into(), lit(direction_1[1])),
                    ("dir1_z".into(), lit(direction_1[2])),
                    ("count_1".into(), lit(count_1 as f64)),
                    ("spacing_1".into(), lit(spacing_1_mm)),
                ];
                if let Some(d2) = direction_2 {
                    params.push(("dir2_x".into(), lit(d2[0])));
                    params.push(("dir2_y".into(), lit(d2[1])));
                    params.push(("dir2_z".into(), lit(d2[2])));
                    params.push(("count_2".into(), lit(count_2.unwrap_or(1) as f64)));
                    params.push(("spacing_2".into(), lit(spacing_2_mm.unwrap_or(0.0))));
                }
                params
            }
            AuthoredParameters::CircPattern {
                axis_origin,
                axis_direction,
                count,
                angle_rad,
            } => vec![
                ("origin_x".into(), lit(axis_origin[0])),
                ("origin_y".into(), lit(axis_origin[1])),
                ("origin_z".into(), lit(axis_origin[2])),
                ("axis_dx".into(), lit(axis_direction[0])),
                ("axis_dy".into(), lit(axis_direction[1])),
                ("axis_dz".into(), lit(axis_direction[2])),
                ("count".into(), lit(count as f64)),
                ("angle_rad".into(), lit(angle_rad)),
            ],
            AuthoredParameters::Mirror {
                plane_origin,
                plane_normal,
                plane_feature,
            } => {
                let mut params = vec![
                    ("origin_x".into(), lit(plane_origin[0])),
                    ("origin_y".into(), lit(plane_origin[1])),
                    ("origin_z".into(), lit(plane_origin[2])),
                    ("normal_x".into(), lit(plane_normal[0])),
                    ("normal_y".into(), lit(plane_normal[1])),
                    ("normal_z".into(), lit(plane_normal[2])),
                ];
                if let Some(plane) = plane_feature {
                    params.push((
                        ROLE_PLANE_FEATURE.into(),
                        ParameterValue::feature_ref(FeatureId::from_string(plane)),
                    ));
                }
                params
            }
            AuthoredParameters::WorkPlane {
                origin,
                normal,
                offset_mm,
                support_plane,
            } => {
                let mut params = vec![
                    ("origin_x".into(), lit(origin[0])),
                    ("origin_y".into(), lit(origin[1])),
                    ("origin_z".into(), lit(origin[2])),
                    ("normal_x".into(), lit(normal[0])),
                    ("normal_y".into(), lit(normal[1])),
                    ("normal_z".into(), lit(normal[2])),
                ];
                // CAD-013: the offset derivation, when the plane has one. The
                // origin/normal above stay the geometric truth; these two roles
                // record WHERE they came from so regeneration can re-check them.
                if let Some(offset) = offset_mm {
                    params.push((ROLE_OFFSET_MM.into(), lit(offset)));
                }
                if let Some(support) = support_plane {
                    params.push((
                        ROLE_SUPPORT_PLANE.into(),
                        ParameterValue::feature_ref(FeatureId::from_string(support)),
                    ));
                }
                params
            }
            AuthoredParameters::WorkAxis { origin, direction } => vec![
                ("origin_x".into(), lit(origin[0])),
                ("origin_y".into(), lit(origin[1])),
                ("origin_z".into(), lit(origin[2])),
                ("dir_dx".into(), lit(direction[0])),
                ("dir_dy".into(), lit(direction[1])),
                ("dir_dz".into(), lit(direction[2])),
            ],
            AuthoredParameters::Sphere { r_mm } => vec![("r_mm".into(), lit(r_mm))],
            AuthoredParameters::Cone { r1_mm, r2_mm, h_mm } => vec![
                ("r1_mm".into(), lit(r1_mm)),
                ("r2_mm".into(), lit(r2_mm)),
                ("h_mm".into(), lit(h_mm)),
            ],
            AuthoredParameters::Torus {
                r_major_mm,
                r_minor_mm,
            } => vec![
                ("r_major_mm".into(), lit(r_major_mm)),
                ("r_minor_mm".into(), lit(r_minor_mm)),
            ],
            AuthoredParameters::Scale { factor } => vec![("factor".into(), lit(factor))],
            AuthoredParameters::Rotate {
                axis_origin,
                axis_direction,
                angle_rad,
            } => vec![
                ("origin_x".into(), lit(axis_origin[0])),
                ("origin_y".into(), lit(axis_origin[1])),
                ("origin_z".into(), lit(axis_origin[2])),
                ("axis_dx".into(), lit(axis_direction[0])),
                ("axis_dy".into(), lit(axis_direction[1])),
                ("axis_dz".into(), lit(axis_direction[2])),
                ("angle_rad".into(), lit(angle_rad)),
            ],
            AuthoredParameters::Offset { offset_mm } => vec![("offset_mm".into(), lit(offset_mm))],
            AuthoredParameters::Sew { tolerance_mm } => {
                vec![("tolerance_mm".into(), lit(tolerance_mm))]
            }
            AuthoredParameters::Clean => vec![],
            AuthoredParameters::InsertComponent { feature_id } => vec![(
                "feature_id".into(),
                ParameterValue::feature_ref(FeatureId::from_string(feature_id)),
            )],
            AuthoredParameters::MateCoincident { face_a, face_b } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
            ],
            AuthoredParameters::MateParallel { face_a, face_b } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
            ],
            AuthoredParameters::MatePerpendicular { face_a, face_b } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
            ],
            AuthoredParameters::MateDistance {
                face_a,
                face_b,
                distance_mm,
            } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
                ("distance_mm".into(), ParameterValue::literal(distance_mm)),
            ],
            AuthoredParameters::MateAngle {
                face_a,
                face_b,
                angle_rad,
            } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
                ("angle_rad".into(), ParameterValue::literal(angle_rad)),
            ],
            // Phase 1 mates. The grounded component / face refs live on the
            // KIND (that is what regeneration reads, see feature_intent);
            // parameters carry the numeric payload the panel edits.
            AuthoredParameters::MateFixed { .. } => vec![],
            AuthoredParameters::MateLock {
                face_a,
                face_b,
                offset_mm,
            } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
                ("offset_x".into(), lit(offset_mm[0])),
                ("offset_y".into(), lit(offset_mm[1])),
                ("offset_z".into(), lit(offset_mm[2])),
            ],
            AuthoredParameters::MateConcentric { face_a, face_b } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
            ],
            AuthoredParameters::MateSymmetric {
                face_a,
                face_b,
                plane,
            } => vec![
                (
                    "face_a".into(),
                    ParameterValue::literal(face_a.face_id as f64),
                ),
                (
                    "face_b".into(),
                    ParameterValue::literal(face_b.face_id as f64),
                ),
                (
                    "plane".into(),
                    ParameterValue::literal(plane.face_id as f64),
                ),
            ],
            AuthoredParameters::MateWidth {
                tab_a,
                tab_b,
                center,
            } => vec![
                (
                    "tab_a".into(),
                    ParameterValue::literal(tab_a.face_id as f64),
                ),
                (
                    "tab_b".into(),
                    ParameterValue::literal(tab_b.face_id as f64),
                ),
                (
                    "center".into(),
                    ParameterValue::literal(center.face_id as f64),
                ),
            ],
            AuthoredParameters::DraftAngle {
                face_ids,
                angle_rad,
                pull_direction,
            } => {
                let mut params = vec![
                    ("angle_rad".into(), lit(angle_rad)),
                    ("pull_dir_x".into(), lit(pull_direction[0])),
                    ("pull_dir_y".into(), lit(pull_direction[1])),
                    ("pull_dir_z".into(), lit(pull_direction[2])),
                ];
                for (i, id) in face_ids.iter().enumerate() {
                    params.push((format!("face_{i}"), lit(*id as f64)));
                }
                params
            }
        }
    }

    /// A one-line summary for the model tree, naming what will be built. Volume is
    /// deliberately absent — only the kernel measures, and anything else would be a
    /// guess presented as a fact.
    pub fn label(&self) -> String {
        match self {
            AuthoredParameters::Rib {
                target_feature,
                vector_mm,
                ..
            } => format!(
                "Rib on {target_feature}, thickness {} mm",
                (vector_mm[0] * vector_mm[0]
                    + vector_mm[1] * vector_mm[1]
                    + vector_mm[2] * vector_mm[2])
                    .sqrt()
            ),
            AuthoredParameters::Web {
                target_feature,
                profiles,
                vector_mm,
            } => format!(
                "Web of {} ribs on {target_feature}, thickness {} mm",
                profiles.len(),
                (vector_mm[0] * vector_mm[0]
                    + vector_mm[1] * vector_mm[1]
                    + vector_mm[2] * vector_mm[2])
                    .sqrt()
            ),
            AuthoredParameters::HelicalThread {
                target_feature,
                radius_mm,
                pitch_mm,
                height_mm,
                ..
            } => format!(
                "Helical thread on {target_feature}: R{radius_mm} P{pitch_mm} L{height_mm} mm"
            ),
            AuthoredParameters::Split {
                target_feature,
                plane_origin,
                plane_normal,
            } => format!(
                "Split {target_feature} at ({}, {}, {}) normal ({}, {}, {})",
                plane_origin[0],
                plane_origin[1],
                plane_origin[2],
                plane_normal[0],
                plane_normal[1],
                plane_normal[2],
            ),
            AuthoredParameters::PathPattern {
                target_feature,
                path_points_mm,
            } => format!(
                "Path pattern of {target_feature} along {} points",
                path_points_mm.len()
            ),
            AuthoredParameters::Extrude {
                profile,
                vector_mm,
                plane_feature,
            } => {
                let distance = (vector_mm[0] * vector_mm[0]
                    + vector_mm[1] * vector_mm[1]
                    + vector_mm[2] * vector_mm[2])
                    .sqrt();
                let base = match profile {
                    ProfileValue::Polygon { points_mm } => {
                        format!(
                            "Extrude a {}-point profile {} mm",
                            points_mm.len(),
                            distance
                        )
                    }
                    ProfileValue::Circle { r_mm, .. } => {
                        format!("Extrude a {} mm circle {} mm", r_mm, distance)
                    }
                    ProfileValue::Ellipse { a_mm, b_mm, .. } => {
                        format!("Extrude a {}×{} mm ellipse {} mm", a_mm, b_mm, distance)
                    }
                    ProfileValue::Spline {
                        control_points_mm, ..
                    } => {
                        format!(
                            "Extrude a {}-point spline {} mm",
                            control_points_mm.len(),
                            distance
                        )
                    }
                };
                // The tree says where the profile was drawn when there is a
                // plane to name — attachment is a fact, not decoration.
                match plane_feature {
                    Some(plane) => format!("{base} on work plane {plane}"),
                    None => base,
                }
            }
            AuthoredParameters::Cylinder { r_mm, h_mm } => {
                format!("Cylinder r{r_mm} × {h_mm} mm")
            }
            AuthoredParameters::Box {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!("Box {dx_mm}×{dy_mm}×{dz_mm} mm"),
            AuthoredParameters::Translate {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!("Move by ({dx_mm}, {dy_mm}, {dz_mm}) mm"),
            AuthoredParameters::Boolean { kind, tool_feature } => {
                let verb = match kind {
                    BooleanKind::Union => "Join with",
                    BooleanKind::Subtract => "Cut with",
                    BooleanKind::Intersect => "Intersect with",
                };
                format!("{verb} {tool_feature}")
            }
            AuthoredParameters::CutExtrude {
                target_feature,
                vector_mm,
                ..
            } => format!(
                "Cut-extrude {target_feature} by ({}, {}, {}) mm",
                vector_mm[0], vector_mm[1], vector_mm[2]
            ),
            AuthoredParameters::Fillet { radius_mm, .. } => {
                format!("Fillet {radius_mm} mm")
            }
            AuthoredParameters::Chamfer { distance_mm, .. } => {
                format!("Chamfer {distance_mm} mm")
            }
            AuthoredParameters::Loft { sections, ruled } => {
                let mode = if *ruled { "ruled" } else { "smooth" };
                format!("Loft {} sections ({mode})", sections.len())
            }
            AuthoredParameters::Sweep {
                profile,
                spine_points_mm,
                spine_spline,
            } => {
                let desc = match profile {
                    ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    ProfileValue::Circle { r_mm, .. } => format!("r={r_mm}mm circle"),
                    ProfileValue::Ellipse { a_mm, b_mm, .. } => format!("{a_mm}×{b_mm}mm ellipse"),
                    ProfileValue::Spline {
                        control_points_mm, ..
                    } => {
                        format!("{}-point spline", control_points_mm.len())
                    }
                };
                let spine = if *spine_spline {
                    "B-spline path"
                } else {
                    "path"
                };
                format!("Sweep {desc} along {}-point {spine}", spine_points_mm.len())
            }
            AuthoredParameters::OffsetFace {
                plane_point_mm,
                distance_mm,
                ..
            } => format!(
                "Offset face on z-plane family through ({}, {}, {}) by {} mm",
                plane_point_mm[0], plane_point_mm[1], plane_point_mm[2], distance_mm
            ),
            AuthoredParameters::BsplineTube { u, v, .. } => {
                format!("B-spline tube through a {}x{} grid", u, v)
            }
            AuthoredParameters::Revolve {
                profile, angle_rad, ..
            } => {
                let desc = match profile {
                    ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    ProfileValue::Circle { r_mm, .. } => format!("r={r_mm}mm circle"),
                    ProfileValue::Ellipse { a_mm, b_mm, .. } => format!("{a_mm}×{b_mm}mm ellipse"),
                    ProfileValue::Spline {
                        control_points_mm, ..
                    } => {
                        format!("{}-point spline", control_points_mm.len())
                    }
                };
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!("Revolve {desc} {degrees:.0}°")
            }
            AuthoredParameters::RevolveCut {
                target_feature,
                angle_rad,
                ..
            } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!("Revolve-cut {target_feature} {degrees:.0}°")
            }
            AuthoredParameters::NacaAirfoil {
                thickness_pct,
                camber_pct,
                camber_position_pct,
                chord_mm,
                span_mm,
                ..
            } => {
                let designation = crate::aero::NacaAirfoil {
                    thickness_pct: *thickness_pct,
                    camber_pct: *camber_pct,
                    camber_position_pct: *camber_position_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: 8,
                }
                .designation();
                format!("{designation} section, {chord_mm} mm chord × {span_mm} mm span")
            }
            AuthoredParameters::Naca5DigitAirfoil {
                design_lift_coefficient,
                camber_position_pct,
                thickness_pct,
                chord_mm,
                span_mm,
                ..
            } => {
                let designation = crate::aero::Naca5DigitAirfoil {
                    design_lift_coefficient: *design_lift_coefficient,
                    camber_position_pct: *camber_position_pct,
                    thickness_pct: *thickness_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: 8,
                }
                .designation();
                format!("{designation} section, {chord_mm} mm chord × {span_mm} mm span")
            }
            AuthoredParameters::Wedge {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!("Wedge {dx_mm}×{dy_mm}×{dz_mm} mm"),
            AuthoredParameters::SweepCut {
                target_feature,
                spine_points_mm,
                ..
            } => format!(
                "Sweep-cut {target_feature} along {} spine points",
                spine_points_mm.len()
            ),
            AuthoredParameters::LoftCut {
                target_feature,
                sections,
                ruled,
            } => format!(
                "Loft-cut {target_feature} through {} {} sections",
                sections.len(),
                if *ruled { "ruled" } else { "smooth" }
            ),
            AuthoredParameters::Hole {
                radius_mm,
                depth_mm,
                through_all,
                ..
            } => {
                if *through_all {
                    format!("Hole r{radius_mm} through all")
                } else {
                    format!("Hole r{radius_mm} × {depth_mm} mm")
                }
            }
            AuthoredParameters::Shell {
                thickness_mm,
                open_face_ids,
            } => {
                format!(
                    "Shell {thickness_mm} mm wall ({} open faces)",
                    open_face_ids.len()
                )
            }
            AuthoredParameters::RectPattern {
                count_1, count_2, ..
            } => {
                let c2 = count_2.unwrap_or(1);
                format!("Rect Pattern {count_1}×{c2}")
            }
            AuthoredParameters::CircPattern {
                count, angle_rad, ..
            } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!("Circ Pattern {count}×{degrees:.0}°")
            }
            AuthoredParameters::Mirror { .. } => "Mirror".to_string(),
            AuthoredParameters::WorkPlane { .. } => "Work Plane".to_string(),
            AuthoredParameters::WorkAxis { .. } => "Work Axis".to_string(),
            AuthoredParameters::Sphere { r_mm } => format!("Sphere r{r_mm} mm"),
            AuthoredParameters::Cone { r1_mm, r2_mm, h_mm } => {
                format!("Cone r{r1_mm}→{r2_mm} × {h_mm} mm")
            }
            AuthoredParameters::Torus {
                r_major_mm,
                r_minor_mm,
            } => format!("Torus R{r_major_mm} r{r_minor_mm} mm"),
            AuthoredParameters::Scale { factor } => format!("Scale ×{factor}"),
            AuthoredParameters::Rotate { angle_rad, .. } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!("Rotate {degrees:.0}°")
            }
            AuthoredParameters::Offset { offset_mm } => format!("Offset {offset_mm} mm"),
            AuthoredParameters::Sew { tolerance_mm } => format!("Sew tol={tolerance_mm} mm"),
            AuthoredParameters::Clean => "Clean topology".to_string(),
            AuthoredParameters::InsertComponent { .. } => "Insert Component".to_string(),
            AuthoredParameters::MateCoincident { .. } => "Mate Coincident".to_string(),
            AuthoredParameters::MateParallel { .. } => "Mate Parallel".to_string(),
            AuthoredParameters::MatePerpendicular { .. } => "Mate Perpendicular".to_string(),
            AuthoredParameters::MateDistance { .. } => "Mate Distance".to_string(),
            AuthoredParameters::MateAngle { .. } => "Mate Angle".to_string(),
            AuthoredParameters::MateFixed { component } => format!("Mate Fixed ({component})"),
            AuthoredParameters::MateLock { .. } => "Mate Lock".to_string(),
            AuthoredParameters::MateConcentric { .. } => "Mate Concentric".to_string(),
            AuthoredParameters::MateSymmetric { .. } => "Mate Symmetric".to_string(),
            AuthoredParameters::MateWidth { .. } => "Mate Width".to_string(),
            AuthoredParameters::DraftAngle {
                face_ids,
                angle_rad,
                ..
            } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!("Draft Angle {degrees:.1}° ({} faces)", face_ids.len())
            }
        }
    }
}

/// Append an authored feature to a model, stamping its provenance.
///
/// * The feature id is caller-chosen so the rest of the document can reference it
///   (a boolean names its tool by feature). Duplicate ids are refused — a model with
///   two `f-drill`s is ambiguous in a way that must fail here rather than at
///   execution.
/// * `authored_index` is derived as `max(existing) + 1`, so the authoring order is
///   the deterministic tie-break the model layer already relies on.
/// * Timestamps are deliberately absent from what this writes: `provenance.at` is
///   definition-unstable and the canonicalizer strips it anyway, so it carries the
///   provenance LABEL (how the feature came to exist) rather than a clock reading.
pub fn author_feature(
    model: &mut Model,
    feature_id: impl Into<String>,
    parameters: AuthoredParameters,
    witness: OriginWitness,
) -> ModelResult<FeatureId> {
    let feature_id = feature_id.into();
    if feature_id.trim().is_empty() {
        return Err(ModelError::V3Schema(
            "FEATURE_ID_REQUIRED: a feature must have a non-empty id".into(),
        ));
    }
    if model.features.iter().any(|f| f.id.0 == feature_id) {
        return Err(ModelError::V3Schema(format!(
            "FEATURE_ID_DUPLICATE: {feature_id} already exists in this model"
        )));
    }

    // A boolean's tool must exist in THIS model at authoring time. Checking here
    // means a dangling reference can never enter a saved document; the regeneration
    // layer re-checks at plan time, but that failure mode (a document that only
    // breaks when re-planned) is far worse to debug than an immediate refusal.
    if let AuthoredParameters::Boolean { tool_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == tool_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "feature {tool_feature} does not exist in this model yet; author the tool \
                 body before the boolean that uses it"
            )));
        }
    }
    if let AuthoredParameters::CutExtrude { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "cut-extrude target feature {target_feature} does not exist in this model yet; \
                 author the target body before the cut"
            )));
        }
    }
    if let AuthoredParameters::RevolveCut { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "revolve-cut target feature {target_feature} does not exist in this model yet; \
                 author the target body before the revolve cut"
            )));
        }
    }
    // PART-013/015: the sweep/loft cut targets follow the same rule — a
    // dangling target can never enter a saved document.
    if let AuthoredParameters::SweepCut { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "sweep-cut target feature {target_feature} does not exist in this model yet; \
                 author the target body before the sweep cut"
            )));
        }
    }
    if let AuthoredParameters::LoftCut { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "loft-cut target feature {target_feature} does not exist in this model yet; \
                 author the target body before the loft cut"
            )));
        }
    }
    // PART-022/023: rib and web targets follow the same rule.
    if let AuthoredParameters::Rib { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "rib target feature {target_feature} does not exist in this model yet; \
                 author the target body before the rib"
            )));
        }
    }
    if let AuthoredParameters::Web { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "web target feature {target_feature} does not exist in this model yet; \
                 author the target body before the web"
            )));
        }
    }
    // PART-017: the thread target follows the same rule.
    if let AuthoredParameters::HelicalThread { target_feature, .. } = &parameters {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "thread target feature {target_feature} does not exist in this model yet; \
                 author the target body before the thread"
            )));
        }
    }
    // D2-E (PART-028): the split target must already exist, and the plane
    // must be finite with a non-zero normal - a bad plane is refused at
    // authoring, not discovered mid-replay.
    if let AuthoredParameters::Split {
        target_feature,
        plane_origin,
        plane_normal,
    } = &parameters
    {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "split target feature {target_feature} does not exist in this model yet; \
                 author the target body before the split"
            )));
        }
        if !plane_origin.iter().all(|v| v.is_finite())
            || !plane_normal.iter().all(|v| v.is_finite())
            || plane_normal.iter().map(|v| v * v).sum::<f64>() < 1e-18
        {
            // The typed NotFinite error carries the SPLIT_PLANE_INVALID prefix
            // context through this function's message wrapper.
            return Err(ModelError::NotFinite);
        }
    }
    // D2-F (PART-036): the path-pattern target must exist, and the path must
    // be >= 2 finite points — a one-point "path" is just the original body.
    if let AuthoredParameters::PathPattern {
        target_feature,
        path_points_mm,
    } = &parameters
    {
        if !model.features.iter().any(|f| &f.id.0 == target_feature) {
            return Err(ModelError::ReferenceInvalidated(format!(
                "path-pattern target feature {target_feature} does not exist in this model yet; author the target body before the pattern"
            )));
        }
        if path_points_mm.len() < 2 {
            return Err(ModelError::Invalid(
                "PATH_PATTERN_REQUIRES_PATH: a path pattern needs at least 2 path points".into(),
            ));
        }
        if !path_points_mm
            .iter()
            .all(|p| p.iter().all(|v| v.is_finite()))
        {
            return Err(ModelError::NotFinite);
        }
    }
    // CAD-013: a mirror bound to a work plane must name one that exists AND the
    // persisted plane coordinates must BE that plane's frame — otherwise the
    // document would claim a derivation it cannot re-check.
    if let AuthoredParameters::Mirror {
        plane_origin,
        plane_normal,
        plane_feature: Some(plane),
    } = &parameters
    {
        model.work_plane_feature(plane)?;
        crate::model::workplane::verify_mirror_on_plane(
            model,
            *plane_origin,
            *plane_normal,
            plane,
        )?;
    }

    // CAD-013: the work-plane facts only the model can check, refused HERE so a
    // document can never be written in a state regeneration would later fail on —
    // an offset that does not derive from its support, or a profile that does not
    // sit on the plane it names.
    match &parameters {
        AuthoredParameters::Naca5DigitAirfoil {
            design_lift_coefficient,
            camber_position_pct,
            thickness_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => crate::aero::Naca5DigitAirfoil {
            design_lift_coefficient: *design_lift_coefficient,
            camber_position_pct: *camber_position_pct,
            thickness_pct: *thickness_pct,
            chord_mm: *chord_mm,
            span_mm: *span_mm,
            points_per_surface: *points_per_surface,
        }
        .validate()
        .map_err(|error| ModelError::Invalid(error.to_string()))?,
        AuthoredParameters::NacaAirfoil {
            thickness_pct,
            camber_pct,
            camber_position_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => crate::aero::NacaAirfoil {
            thickness_pct: *thickness_pct,
            camber_pct: *camber_pct,
            camber_position_pct: *camber_position_pct,
            chord_mm: *chord_mm,
            span_mm: *span_mm,
            points_per_surface: *points_per_surface,
        }
        .validate()
        .map_err(|error| ModelError::Invalid(error.to_string()))?,
        AuthoredParameters::WorkPlane {
            origin,
            normal,
            offset_mm,
            support_plane,
        } => crate::model::workplane::validate_work_plane(
            model,
            *origin,
            *normal,
            *offset_mm,
            support_plane.as_deref(),
        )?,
        AuthoredParameters::Extrude {
            profile,
            vector_mm,
            plane_feature: Some(plane),
        }
        | AuthoredParameters::CutExtrude {
            profile,
            vector_mm,
            plane_feature: Some(plane),
            ..
        } => crate::model::workplane::validate_profile_on_plane(model, profile, vector_mm, plane)?,
        _ => {}
    }

    let next_index = model
        .features
        .iter()
        .map(|f| f.authored_index)
        .max()
        .map_or(0, |max| max + 1);

    let mut feature = Feature::new(
        FeatureId::from_string(feature_id.clone()),
        parameters.kind(),
    );
    feature.authored_index = next_index;

    // Record explicit input dependencies for operations that consume another feature.
    if let AuthoredParameters::Boolean {
        ref tool_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(tool_feature.clone()),
            slot: "tool".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::CutExtrude {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::RevolveCut {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::SweepCut {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::LoftCut {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::Rib {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::Web {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::HelicalThread {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    // D2-E: the split consumes its target; downstream features address the
    // PIECES by body_key ("{split_feature}:piece_a"), captured per downstream
    // feature, not here.
    if let AuthoredParameters::Split {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }
    if let AuthoredParameters::PathPattern {
        ref target_feature, ..
    } = parameters
    {
        feature.inputs.push(FeatureInput {
            source_feature: FeatureId::from_string(target_feature.clone()),
            slot: "target".into(),
            body_key: None,
        });
    }

    for (role, value) in parameters.parameters() {
        feature.parameters.insert(role, value);
    }
    feature.provenance.origin = witness.origin().as_str().to_string();
    feature.provenance.at = witness.label().to_string();
    model.features.push(feature);
    Ok(FeatureId::from_string(feature_id))
}

/// Derive the authored parameters from the operation that was approved and executed.
///
/// This is the bridge that keeps an approval and a stored feature in agreement: the
/// feature is built from the SAME operation the user approved, not re-derived from
/// input. Returns `None` for an import, which is a file-level event rather than an
/// authored feature.
pub fn parameters_of_operation(operation: &PlannedOperation) -> Option<AuthoredParameters> {
    match operation {
        PlannedOperation::CreateNaca5DigitAirfoil {
            design_lift_coefficient,
            camber_position_pct,
            thickness_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => Some(AuthoredParameters::Naca5DigitAirfoil {
            design_lift_coefficient: *design_lift_coefficient,
            camber_position_pct: *camber_position_pct,
            thickness_pct: *thickness_pct,
            chord_mm: *chord_mm,
            span_mm: *span_mm,
            points_per_surface: *points_per_surface,
        }),
        // AERO-004: a wing is a real loft between its two generated sections,
        // so the durable record is that loft — the same geometry the kernel
        // built, regenerable through the existing loft path.
        PlannedOperation::CreateWing {
            root_thickness_pct,
            root_camber_pct,
            root_camber_position_pct,
            root_chord_mm,
            tip_thickness_pct,
            tip_camber_pct,
            tip_camber_position_pct,
            tip_chord_mm,
            span_mm,
            points_per_surface,
            ruled,
        } => {
            let root = crate::aero::NacaAirfoil {
                thickness_pct: *root_thickness_pct,
                camber_pct: *root_camber_pct,
                camber_position_pct: *root_camber_position_pct,
                chord_mm: *root_chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            let tip = crate::aero::NacaAirfoil {
                thickness_pct: *tip_thickness_pct,
                camber_pct: *tip_camber_pct,
                camber_position_pct: *tip_camber_position_pct,
                chord_mm: *tip_chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            let root_points = root.closed_profile_mm().ok()?;
            let mut tip_points = tip.closed_profile_mm().ok()?;
            for point in &mut tip_points {
                point[2] = *span_mm;
            }
            Some(AuthoredParameters::Loft {
                sections: vec![
                    ProfileValue::Polygon {
                        points_mm: root_points,
                    },
                    ProfileValue::Polygon {
                        points_mm: tip_points,
                    },
                ],
                ruled: *ruled,
            })
        }
        // AERO-004: the durable record is the designation itself, so the
        // section stays parametric in the tree. Regeneration derives the same
        // section polygon through the same kernel generator.
        PlannedOperation::CreateNacaAirfoil {
            thickness_pct,
            camber_pct,
            camber_position_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => Some(AuthoredParameters::NacaAirfoil {
            thickness_pct: *thickness_pct,
            camber_pct: *camber_pct,
            camber_position_pct: *camber_position_pct,
            chord_mm: *chord_mm,
            span_mm: *span_mm,
            points_per_surface: *points_per_surface,
        }),
        PlannedOperation::HelicalThread {
            target_feature,
            radius_mm,
            pitch_mm,
            height_mm,
            ridge_depth_mm,
        } => Some(AuthoredParameters::HelicalThread {
            target_feature: target_feature.clone(),
            radius_mm: *radius_mm,
            pitch_mm: *pitch_mm,
            height_mm: *height_mm,
            ridge_depth_mm: *ridge_depth_mm,
        }),
        PlannedOperation::SplitBody {
            target_feature,
            plane_origin,
            plane_normal,
        } => Some(AuthoredParameters::Split {
            target_feature: target_feature.clone(),
            plane_origin: *plane_origin,
            plane_normal: *plane_normal,
        }),
        PlannedOperation::PathPatternActive {
            target_feature,
            path_points_mm,
        } => Some(AuthoredParameters::PathPattern {
            target_feature: target_feature.clone(),
            path_points_mm: path_points_mm.clone(),
        }),
        PlannedOperation::RibActive {
            target_feature,
            profile,
            vector_mm,
        } => Some(AuthoredParameters::Rib {
            target_feature: target_feature.clone(),
            profile: profile.clone(),
            vector_mm: *vector_mm,
        }),
        PlannedOperation::WebActive {
            target_feature,
            profiles,
            vector_mm,
        } => Some(AuthoredParameters::Web {
            target_feature: target_feature.clone(),
            profiles: profiles.clone(),
            vector_mm: *vector_mm,
        }),
        PlannedOperation::ExtrudeProfile {
            profile,
            vector_mm,
            plane_feature,
        } => Some(AuthoredParameters::Extrude {
            profile: profile.clone(),
            vector_mm: *vector_mm,
            plane_feature: plane_feature.clone(),
        }),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => Some(AuthoredParameters::Cylinder {
            r_mm: *r_mm,
            h_mm: *h_mm,
        }),
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => Some(AuthoredParameters::Box {
            dx_mm: *dx_mm,
            dy_mm: *dy_mm,
            dz_mm: *dz_mm,
        }),
        PlannedOperation::TranslateActive {
            dx_mm,
            dy_mm,
            dz_mm,
        } => Some(AuthoredParameters::Translate {
            dx_mm: *dx_mm,
            dy_mm: *dy_mm,
            dz_mm: *dz_mm,
        }),
        PlannedOperation::BooleanActive { kind, tool_feature } => {
            Some(AuthoredParameters::Boolean {
                kind: *kind,
                tool_feature: tool_feature.clone(),
            })
        }
        PlannedOperation::CutExtrude {
            target_feature,
            profile,
            vector_mm,
            plane_feature,
        } => Some(AuthoredParameters::CutExtrude {
            target_feature: target_feature.clone(),
            profile: profile.clone(),
            vector_mm: *vector_mm,
            plane_feature: plane_feature.clone(),
        }),
        PlannedOperation::FilletActive { radius_mm, edges } => Some(AuthoredParameters::Fillet {
            radius_mm: *radius_mm,
            edges: edges.clone(),
        }),
        PlannedOperation::ChamferActive { distance_mm, edges } => {
            Some(AuthoredParameters::Chamfer {
                distance_mm: *distance_mm,
                edges: edges.clone(),
            })
        }
        PlannedOperation::LoftActive { sections, ruled } => Some(AuthoredParameters::Loft {
            sections: sections.clone(),
            ruled: *ruled,
        }),
        PlannedOperation::SweepActive {
            profile,
            spine_points_mm,
        } => Some(AuthoredParameters::Sweep {
            profile: profile.clone(),
            spine_points_mm: spine_points_mm.clone(),
            spine_spline: false,
        }),
        PlannedOperation::SweepSpline {
            profile,
            spine_points_mm,
        } => Some(AuthoredParameters::Sweep {
            profile: profile.clone(),
            spine_points_mm: spine_points_mm.clone(),
            spine_spline: true,
        }),
        PlannedOperation::OffsetFace {
            plane_point_mm,
            plane_normal_mm,
            tol_mm,
            distance_mm,
        } => Some(AuthoredParameters::OffsetFace {
            plane_point_mm: *plane_point_mm,
            plane_normal_mm: *plane_normal_mm,
            tol_mm: *tol_mm,
            distance_mm: *distance_mm,
        }),
        PlannedOperation::BsplineSolid {
            u,
            v,
            u_periodic,
            points_mm,
        } => Some(AuthoredParameters::BsplineTube {
            u: *u,
            v: *v,
            u_periodic: *u_periodic,
            points_mm: points_mm.clone(),
        }),
        PlannedOperation::RevolveActive {
            profile,
            axis_origin,
            axis_direction,
            angle_rad,
        } => Some(AuthoredParameters::Revolve {
            profile: profile.clone(),
            axis_origin: *axis_origin,
            axis_direction: *axis_direction,
            angle_rad: *angle_rad,
        }),
        PlannedOperation::RevolveCut {
            target_feature,
            profile,
            axis_origin,
            axis_direction,
            angle_rad,
        } => Some(AuthoredParameters::RevolveCut {
            target_feature: target_feature.clone(),
            profile: profile.clone(),
            axis_origin: *axis_origin,
            axis_direction: *axis_direction,
            angle_rad: *angle_rad,
        }),
        PlannedOperation::CreateWedge {
            dx_mm,
            dy_mm,
            dz_mm,
        } => Some(AuthoredParameters::Wedge {
            dx_mm: *dx_mm,
            dy_mm: *dy_mm,
            dz_mm: *dz_mm,
        }),
        PlannedOperation::SweepCut {
            target_feature,
            profile,
            spine_points_mm,
        } => Some(AuthoredParameters::SweepCut {
            target_feature: target_feature.clone(),
            profile: profile.clone(),
            spine_points_mm: spine_points_mm.clone(),
        }),
        PlannedOperation::LoftCut {
            target_feature,
            sections,
            ruled,
        } => Some(AuthoredParameters::LoftCut {
            target_feature: target_feature.clone(),
            sections: sections.clone(),
            ruled: *ruled,
        }),
        PlannedOperation::HoleActive {
            position,
            direction,
            radius_mm,
            depth_mm,
            through_all,
        } => Some(AuthoredParameters::Hole {
            position: *position,
            direction: *direction,
            radius_mm: *radius_mm,
            depth_mm: *depth_mm,
            through_all: *through_all,
        }),
        PlannedOperation::ShellActive {
            thickness_mm,
            open_face_ids,
        } => Some(AuthoredParameters::Shell {
            thickness_mm: *thickness_mm,
            open_face_ids: open_face_ids.clone(),
        }),
        PlannedOperation::RectPatternActive {
            direction_1,
            count_1,
            spacing_1_mm,
            direction_2,
            count_2,
            spacing_2_mm,
        } => Some(AuthoredParameters::RectPattern {
            direction_1: *direction_1,
            count_1: *count_1,
            spacing_1_mm: *spacing_1_mm,
            direction_2: *direction_2,
            count_2: *count_2,
            spacing_2_mm: *spacing_2_mm,
        }),
        PlannedOperation::CircPatternActive {
            axis_origin,
            axis_direction,
            count,
            angle_rad,
        } => Some(AuthoredParameters::CircPattern {
            axis_origin: *axis_origin,
            axis_direction: *axis_direction,
            count: *count,
            angle_rad: *angle_rad,
        }),
        PlannedOperation::MirrorActive {
            plane_origin,
            plane_normal,
            plane_feature,
        } => Some(AuthoredParameters::Mirror {
            plane_origin: *plane_origin,
            plane_normal: *plane_normal,
            plane_feature: plane_feature.clone(),
        }),
        PlannedOperation::CreateWorkPlane {
            origin,
            normal,
            offset_mm,
            support_plane,
        } => Some(AuthoredParameters::WorkPlane {
            origin: *origin,
            normal: *normal,
            offset_mm: *offset_mm,
            support_plane: support_plane.clone(),
        }),
        PlannedOperation::CreateWorkAxis { origin, direction } => {
            Some(AuthoredParameters::WorkAxis {
                origin: *origin,
                direction: *direction,
            })
        }
        PlannedOperation::CreateSphere { r_mm } => Some(AuthoredParameters::Sphere { r_mm: *r_mm }),
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => Some(AuthoredParameters::Cone {
            r1_mm: *r1_mm,
            r2_mm: *r2_mm,
            h_mm: *h_mm,
        }),
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => Some(AuthoredParameters::Torus {
            r_major_mm: *r_major_mm,
            r_minor_mm: *r_minor_mm,
        }),
        PlannedOperation::ScaleActive { factor } => {
            Some(AuthoredParameters::Scale { factor: *factor })
        }
        PlannedOperation::RotateActive {
            axis_origin,
            axis_direction,
            angle_rad,
        } => Some(AuthoredParameters::Rotate {
            axis_origin: *axis_origin,
            axis_direction: *axis_direction,
            angle_rad: *angle_rad,
        }),
        PlannedOperation::OffsetActive { offset_mm } => Some(AuthoredParameters::Offset {
            offset_mm: *offset_mm,
        }),
        PlannedOperation::SewActive { tolerance_mm } => Some(AuthoredParameters::Sew {
            tolerance_mm: *tolerance_mm,
        }),
        PlannedOperation::CleanActive => Some(AuthoredParameters::Clean),
        PlannedOperation::DraftAngle {
            face_ids,
            angle_rad,
            pull_direction,
        } => Some(AuthoredParameters::DraftAngle {
            face_ids: face_ids.clone(),
            angle_rad: *angle_rad,
            pull_direction: *pull_direction,
        }),
        PlannedOperation::InsertComponent { feature_id, .. } => {
            Some(AuthoredParameters::InsertComponent {
                feature_id: feature_id.clone(),
            })
        }
        PlannedOperation::MateCoincident { face_a, face_b } => {
            Some(AuthoredParameters::MateCoincident {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            })
        }
        PlannedOperation::MateParallel { face_a, face_b } => {
            Some(AuthoredParameters::MateParallel {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            })
        }
        PlannedOperation::MatePerpendicular { face_a, face_b } => {
            Some(AuthoredParameters::MatePerpendicular {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            })
        }
        PlannedOperation::MateDistance {
            face_a,
            face_b,
            distance_mm,
        } => Some(AuthoredParameters::MateDistance {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            distance_mm: *distance_mm,
        }),
        PlannedOperation::MateAngle {
            face_a,
            face_b,
            angle_rad,
        } => Some(AuthoredParameters::MateAngle {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            angle_rad: *angle_rad,
        }),
        PlannedOperation::MateFixed { component } => Some(AuthoredParameters::MateFixed {
            component: component.clone(),
        }),
        PlannedOperation::MateLock {
            face_a,
            face_b,
            offset_mm,
        } => Some(AuthoredParameters::MateLock {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            offset_mm: *offset_mm,
        }),
        PlannedOperation::MateConcentric { face_a, face_b } => {
            Some(AuthoredParameters::MateConcentric {
                face_a: face_a.clone(),
                face_b: face_b.clone(),
            })
        }
        PlannedOperation::MateSymmetric {
            face_a,
            face_b,
            plane,
        } => Some(AuthoredParameters::MateSymmetric {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            plane: plane.clone(),
        }),
        PlannedOperation::MateWidth {
            tab_a,
            tab_b,
            center,
        } => Some(AuthoredParameters::MateWidth {
            tab_a: tab_a.clone(),
            tab_b: tab_b.clone(),
            center: center.clone(),
        }),
        // A removal changes the ASSEMBLY document, not the model's geometry: it
        // authors no regenerable feature, and the assembly document is the
        // record of it. Claiming one here would invent geometry history.
        PlannedOperation::RemoveComponent { .. } => None,
        // Rename and mate removal touch the assembly document only, never the
        // geometry model, so they author no regenerable feature either.
        PlannedOperation::RenameComponentInstance { .. } => None,
        PlannedOperation::RemoveMate { .. } => None,
        PlannedOperation::ReplaceComponent { .. } => None,
        PlannedOperation::CreateSubAssembly { .. } => None,
        PlannedOperation::AssignComponentToSubAssembly { .. } => None,
        PlannedOperation::SetComponentDensity { .. } => None,
    }
}

#[cfg(test)]
#[path = "authoring_tests.rs"]
mod tests;
