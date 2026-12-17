//! CAD-01 engineering model — the authoritative, generalized feature document.
//!
//! This module is the runtime equivalent of `04_FEATURE_DOCUMENT_MODEL.md` and
//! `05_TOPOLOGICAL_IDENTITY_DESIGN.md`. It defines the in-memory representation
//! of an engineering model **independently of any specific geometry kernel or
//! product**. Geometry execution is delegated to [`crate::plan::PlannedOperation`];
//! this module never builds OCCT shapes.
//!
//! CAD-01 authority rules enforced here:
//!   * No product-specific hardcoding (no gearbox/motor/pump/demo geometry).
//!   * `FeatureKind` covers only kernel primitives (box, cylinder, translate) and
//!     an import step — it is NOT a product.
//!   * All identifiers are stable UUIDs; ordering is deterministic via
//!     `(authored_index, id_bytes)`, never by hash or insertion accident.
//!   * `generated_refs` is a DERIVED summary (`DerivedTopologySummary`), never a
//!     persisted full `EntityRef` list (ratified X1).

use crate::assembly::{ComponentId, FaceRef};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use thiserror::Error;
use uuid::Uuid;

pub mod authoring;
pub mod canonical;
pub mod capability;
pub mod datum;
pub mod geometry_value;
pub mod graph;
pub mod parameter;
pub mod persistence;
pub mod provenance;
pub mod reference;
pub mod regenerate;
pub mod serde_v3;
pub mod workplane;

#[cfg(test)]
mod workplane_tests;

pub use authoring::{author_feature, parameters_of_operation, AuthoredParameters, OriginWitness};
pub use canonical::{canonical_json, model_definition_canonical, model_fingerprint};
pub use geometry_value::{BooleanKind, EdgeSetValue, ProfileValue};
pub use parameter::resolve_parameter;
pub use provenance::{
    evaluate_submission, feature_origin, issue_attestation, provenance_origin_of,
    verify_attestation, AssistTier, AttestationVerdict, FeatureOrigin, PolicyBreach,
    ProvenanceSummary, SubmissionAttestation, SubmissionEvaluation,
};
pub use reference::{DerivedTopologySummary, EntityRef, EntityRefKind, EntityResolution, Origin};
pub use regenerate::{ExecutionIntent, RegenerationPlan};

/// Stable, opaque identifier newtypes. `serde(transparent)` keeps them on disk as
/// plain strings while giving the type system a persistent-entity distinction.
macro_rules! id_newtype {
    ($name:ident) => {
        #[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
        #[serde(transparent)]
        pub struct $name(pub String);

        impl $name {
            /// Generate a fresh random UUID-backed identifier.
            pub fn new() -> Self {
                $name(Uuid::new_v4().to_string())
            }
            /// Construct from an explicit string (used by tests and deserialization).
            pub fn from_string(s: impl Into<String>) -> Self {
                $name(s.into())
            }
        }

        impl Default for $name {
            fn default() -> Self {
                $name::new()
            }
        }

        impl std::fmt::Display for $name {
            fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
                write!(f, "{}", self.0)
            }
        }
    };
}

id_newtype!(ProjectId);
id_newtype!(ModelId);
id_newtype!(FeatureId);
id_newtype!(ParameterId);

/// A typed model error for the engineering model layer.
#[derive(Debug, Error, PartialEq)]
pub enum ModelError {
    #[error("PARAMETER_ALIAS_CYCLE: parameter {0} participates in an alias cycle")]
    AliasCycle(ParameterId),
    #[error("PARAMETER_NOT_FOUND: referenced parameter {0} does not exist")]
    ParameterNotFound(ParameterId),
    #[error("PARAMETER_NOT_FINITE: a literal parameter value is not finite")]
    NotFinite,
    #[error("DEPENDENCY_CYCLE: features form a cycle through: {0}")]
    DependencyCycle(String),
    #[error("REFERENCE_INVALIDATED: {0}")]
    ReferenceInvalidated(String),
    #[error("REFERENCE_AMBIGUOUS: {0}")]
    ReferenceAmbiguous(String),
    #[error("UNRESOLVED_PARAMETER: feature {0} role {1} could not be resolved")]
    UnresolvedParameter(FeatureId, String),
    #[error("V3_SCHEMA: {0}")]
    V3Schema(String),
    #[error("PARAMETER_INVALID: {0}")]
    Invalid(String),
}

pub type ModelResult<T> = Result<T, ModelError>;

/// A model-level named parameter. Its `value` may be a literal number or an alias
/// to another parameter (resolved at feature-build time).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Parameter {
    pub id: ParameterId,
    pub name: String,
    #[serde(default = "default_unit")]
    pub unit: String,
    pub value: ParameterValue,
}

fn default_unit() -> String {
    "mm".to_string()
}

/// A feature parameter binding.
///
/// Scalars are `Literal` or `Alias` (a reference to a model-level named
/// parameter). Non-scalar engineering inputs — a sketch profile, an edge set, a
/// boolean kind, a reference to the feature supplying a tool body — are their own
/// variants rather than being smuggled through strings, so the canonicalizer and
/// the approval binding cover them structurally.
///
/// (Forward-compatible `Expression`/`Derived` variants remain intentionally absent
/// from CAD-01; they are a documented future extension, rejected-on-read.)
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ParameterValue {
    Literal {
        number: f64,
    },
    Alias {
        source: ParameterId,
    },
    /// A closed planar sketch profile.
    Profile {
        value: geometry_value::ProfileValue,
    },
    /// A durable, geometric edge selection.
    EdgeSet {
        value: geometry_value::EdgeSetValue,
    },
    /// Which boolean to perform.
    Boolean {
        kind: geometry_value::BooleanKind,
    },
    /// The feature whose body is consumed as the tool of a boolean. Features
    /// reference FEATURES; only a live session references transient slots.
    FeatureRef {
        feature: FeatureId,
    },
}

impl ParameterValue {
    pub fn literal(number: f64) -> Self {
        ParameterValue::Literal { number }
    }
    pub fn alias(source: ParameterId) -> Self {
        ParameterValue::Alias { source }
    }
    pub fn profile(value: geometry_value::ProfileValue) -> Self {
        ParameterValue::Profile { value }
    }
    pub fn edge_set(value: geometry_value::EdgeSetValue) -> Self {
        ParameterValue::EdgeSet { value }
    }
    pub fn boolean(kind: geometry_value::BooleanKind) -> Self {
        ParameterValue::Boolean { kind }
    }
    pub fn feature_ref(feature: FeatureId) -> Self {
        ParameterValue::FeatureRef { feature }
    }

    /// Whether this binding resolves to a number. Used to give a caller asking for
    /// a scalar a precise error instead of a type mismatch deep in resolution.
    pub fn is_scalar(&self) -> bool {
        matches!(
            self,
            ParameterValue::Literal { .. } | ParameterValue::Alias { .. }
        )
    }

    /// A short kind name for error messages.
    pub fn kind_name(&self) -> &'static str {
        match self {
            ParameterValue::Literal { .. } => "literal",
            ParameterValue::Alias { .. } => "alias",
            ParameterValue::Profile { .. } => "profile",
            ParameterValue::EdgeSet { .. } => "edge_set",
            ParameterValue::Boolean { .. } => "boolean",
            ParameterValue::FeatureRef { .. } => "feature_ref",
        }
    }
}

/// The generalized set of feature kinds the CAD-01 foundation understands. These
/// are KERNEL PRIMITIVES AND OPERATIONS, not products — there is no
/// gearbox/motor/pump kind, and there never will be one here.
///
/// Every variant maps 1:1 onto an operation the geometry kernel actually
/// implements and the v2 session worker actually advertises. A kind with no
/// executable operation behind it would be a promise in a data structure, which
/// is worse than an absent feature.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum FeatureKind {
    /// Import an external STEP file as the model source.
    ImportStep { path: String },
    /// Axis-aligned box primitive.
    PrimitiveBox,
    /// Cylinder primitive.
    PrimitiveCylinder,
    /// Rigid translation of the active body.
    TranslateBody,
    /// Extrude a closed planar profile along a vector. This is what makes
    /// arbitrary prismatic parts possible; box and cylinder are special cases.
    /// Parameters carry the profile; the solid is always derived, never stored.
    ExtrudeProfile,
    /// Boolean between two bodies. `Subtract` is how holes, pockets and slots
    /// exist at all.
    BooleanBody,
    /// A bounded profile extrusion subtracted from an explicitly referenced body.
    /// Regeneration performs a real OCCT extrusion followed by subtraction.
    CutExtrude,
    /// Round selected edges.
    FilletEdges,
    /// Bevel selected edges.
    ChamferEdges,
    /// Loft between multiple cross-section profiles.
    LoftSections,
    /// Sweep a profile along a spine polyline.
    SweepPath,
    /// DIRECT-002: push/pull the planar faces lying on a named plane.
    OffsetFacePlanar,
    /// D3 (FREEFORM): watertight lofted B-spline tube through a point grid.
    BsplineTube,
    /// Revolve a profile around an axis by a given angle.
    RevolvePath,
    /// Revolve a closed profile around an axis and subtract the tool from an
    /// explicitly referenced target body. The revolve counterpart of CutExtrude:
    /// regeneration performs a real OCCT revolve followed by subtraction against
    /// the body the target feature produced.
    RevolveCutPath,
    /// Wedge primitive (PART-006): a right-triangle prism. cadrum has no
    /// native wedge; the geometry composes from the validated extrude path.
    WedgeBody,
    /// NACA four-digit airfoil section extruded along +Z (AERO-004). The
    /// parameters are the designation inputs, so the section is editable in the
    /// feature tree instead of being frozen as a one-off polygon extrude.
    NacaAirfoil,
    /// NACA five-digit standard-camber section extruded along +Z.
    Naca5DigitAirfoil,
    /// Sweep a profile along a spine and subtract the tool from an explicitly
    /// referenced target body (PART-013). The sweep counterpart of CutExtrude.
    SweepCutPath,
    /// Loft between cross-sections and subtract the tool from an explicitly
    /// referenced target body (PART-015). The loft counterpart of CutExtrude.
    LoftCutSections,
    /// Helical thread RIDGE (PART-017): a triangular profile swept along a
    /// polyline approximation of a helix and unioned with the referenced
    /// target body. A representation, not a manufactured thread.
    HelicalThreadRidge,
    /// Split one named body into two pieces with a plane (PART-028, D2-E).
    /// Produces TWO bodies addressed by body_key (`:piece_a` / `:piece_b`).
    SplitBody,
    /// Pattern one named body along a 3D path (PART-036, D2-F): translated
    /// copies per path point, unioned into one body.
    PathPattern,
    /// Rib (PART-022): extrude a profile to its thickness and union the thin
    /// solid with the referenced target body.
    RibBody,
    /// Web (PART-023): a rib network — each profile is extruded to the shared
    /// thickness and unioned with the referenced target body in sequence.
    WebNetwork,
    /// Drill a cylindrical hole through or into a body. Implemented as a
    /// positioned cylinder boolean-subtracted from the active body.
    HoleBody,
    /// Hollow a solid body with a uniform wall thickness. Uses OCCT's
    /// `BRepOffsetAPI_MakeThickSolid`; open faces define the shell opening.
    ShellBody,
    /// Taper faces for mold/draft requirements.
    /// Implemented via BRepOffsetAPI_DraftAngle in the cadrum C++ bridge.
    DraftAngle,
    /// Repeat a feature in a 2D rectangular grid. Implemented as clone +
    /// translate + boolean union per instance.
    RectPattern,
    /// Repeat a feature around an axis. Implemented as clone + rotate +
    /// boolean union per instance.
    CircPattern,
    /// Mirror a body across a plane. Delegates to cadrum's `Solid::mirror`
    /// which uses `BRepBuilderAPI_Transform` + `gp_Trsf::SetMirror`.
    MirrorBody,
    /// A reference work plane defined by origin + normal. Metadata only —
    /// no session worker operation, no geometry produced. Used by other
    /// operations (hole, mirror, pattern) as a spatial reference.
    WorkPlane,
    /// A reference work axis defined by origin + direction. Metadata only —
    /// no session worker operation, no geometry produced.
    WorkAxis,
    /// Sphere primitive centred at the origin.
    PrimitiveSphere,
    /// Cone primitive along the +Z axis.
    PrimitiveCone,
    /// Torus primitive centred at the origin, axis along +Z.
    PrimitiveTorus,
    /// Uniform scale of the active body.
    ScaleBody,
    /// Rotation of the active body around an axis.
    RotateBody,
    /// Offset all faces of the active body.
    OffsetBody,
    /// Sew/heal topology gaps in the active body.
    SewBody,
    /// Clean degenerate topology from the active body.
    CleanBody,
    /// Insert a component into an assembly.
    InsertComponent { feature_id: String },
    /// Mate coincident: two faces become coincident.
    MateCoincident {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Mate parallel: two faces remain parallel.
    MateParallel {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Mate perpendicular: two faces are perpendicular.
    MatePerpendicular {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Mate distance: two faces at a fixed distance.
    MateDistance {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        distance_mm: f64,
    },
    /// Mate angle: two faces at a given angle.
    MateAngle {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        angle_rad: f64,
    },
    /// Mate fixed: ground a component so the solver never moves it (Phase 1).
    MateFixed { component: String },
    /// Mate lock: two faces held at a fixed relative translation. Orientation
    /// is not constrained by this mate in the current solver.
    MateLock {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        offset_mm: [f64; 3],
    },
    /// Mate concentric: face-normal alignment (the enforceable half; the
    /// positional half needs surface geometry the solver does not have).
    MateConcentric {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Mate symmetric: one face is the mirror image of another about a plane.
    MateSymmetric {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        plane: crate::assembly::FaceRef,
    },
    /// Mate width: a center face sits at the midpoint between two tabs.
    MateWidth {
        tab_a: crate::assembly::FaceRef,
        tab_b: crate::assembly::FaceRef,
        center: crate::assembly::FaceRef,
    },
}

impl FeatureKind {
    /// The v2 session operation that evaluates this feature, or `None` for kinds
    /// resolved outside the session protocol (import is a file read).
    ///
    /// Keeping this next to the enum is what stops the model and the worker from
    /// drifting: a new kind with no operation name fails the consistency test.
    pub fn session_op(&self) -> Option<&'static str> {
        match self {
            FeatureKind::ImportStep { .. } => None,
            FeatureKind::PrimitiveBox => Some("create_box"),
            FeatureKind::PrimitiveCylinder => Some("create_cylinder"),
            FeatureKind::TranslateBody => Some("transform"),
            FeatureKind::ExtrudeProfile => Some("extrude"),
            FeatureKind::BooleanBody => Some("boolean"),
            // A cut-extrude is a compound session sequence (extrude + boolean),
            // rather than one worker RPC name.
            FeatureKind::CutExtrude => None,
            FeatureKind::FilletEdges => Some("fillet"),
            FeatureKind::ChamferEdges => Some("chamfer"),
            FeatureKind::LoftSections => Some("loft"),
            FeatureKind::SweepPath => Some("sweep"),
            FeatureKind::OffsetFacePlanar => Some("offset_face"),
            FeatureKind::BsplineTube => Some("bspline_solid"),
            FeatureKind::RevolvePath => Some("revolve"),
            // A revolve-cut is likewise compound: revolve + boolean.
            FeatureKind::RevolveCutPath => None,
            // The wedge composes extrude; sweep/loft cuts are compound
            // (sweep/loft + boolean).
            FeatureKind::WedgeBody => Some("extrude"),
            // The airfoil generates its section polygon from designation
            // parameters and extrudes it through the same extrude path.
            FeatureKind::NacaAirfoil => Some("extrude"),
            FeatureKind::Naca5DigitAirfoil => Some("extrude"),
            FeatureKind::SweepCutPath => None,
            FeatureKind::LoftCutSections => None,
            // The thread ridge is compound: helical sweep + union.
            FeatureKind::HelicalThreadRidge => None,
            // A split is executed by its own two-boolean executor, not one
            // worker op.
            FeatureKind::SplitBody => None,
            // A path pattern is an import-copy + translate + union fold.
            FeatureKind::PathPattern => None,
            // Ribs/webs are compound: extrude + boolean union per profile.
            FeatureKind::RibBody => None,
            FeatureKind::WebNetwork => None,
            FeatureKind::HoleBody => Some("hole"),
            FeatureKind::ShellBody => Some("shell"),
            FeatureKind::DraftAngle => Some("draft_angle"),
            FeatureKind::RectPattern => Some("rect_pattern"),
            FeatureKind::CircPattern => Some("circ_pattern"),
            FeatureKind::MirrorBody => Some("mirror"),
            FeatureKind::WorkPlane => None,
            FeatureKind::WorkAxis => None,
            FeatureKind::PrimitiveSphere => Some("sphere"),
            FeatureKind::PrimitiveCone => Some("cone"),
            FeatureKind::PrimitiveTorus => Some("torus"),
            FeatureKind::ScaleBody => Some("scale"),
            FeatureKind::RotateBody => Some("rotate"),
            FeatureKind::OffsetBody => Some("offset"),
            FeatureKind::SewBody => Some("sew"),
            FeatureKind::CleanBody => Some("clean"),
            // Assembly operations change `AssemblyModel`, not the worker's
            // geometry session. They are recorded in the feature tree so an
            // approved assembly change is visible and auditable, but naming a
            // worker RPC here would be a promise the worker cannot keep.
            FeatureKind::InsertComponent { .. } => None,
            FeatureKind::MateCoincident { .. } => None,
            FeatureKind::MateParallel { .. } => None,
            FeatureKind::MatePerpendicular { .. } => None,
            FeatureKind::MateDistance { .. } => None,
            FeatureKind::MateAngle { .. } => None,
            FeatureKind::MateFixed { .. } => None,
            FeatureKind::MateLock { .. } => None,
            FeatureKind::MateConcentric { .. } => None,
            FeatureKind::MateSymmetric { .. } => None,
            FeatureKind::MateWidth { .. } => None,
        }
    }

    /// Every kind, for exhaustiveness checks in tests and UI enumeration.
    pub fn all() -> Vec<FeatureKind> {
        vec![
            FeatureKind::ImportStep {
                path: String::new(),
            },
            FeatureKind::PrimitiveBox,
            FeatureKind::PrimitiveCylinder,
            FeatureKind::TranslateBody,
            FeatureKind::ExtrudeProfile,
            FeatureKind::NacaAirfoil,
            FeatureKind::Naca5DigitAirfoil,
            FeatureKind::BooleanBody,
            FeatureKind::CutExtrude,
            FeatureKind::FilletEdges,
            FeatureKind::ChamferEdges,
            FeatureKind::LoftSections,
            FeatureKind::SweepPath,
            FeatureKind::OffsetFacePlanar,
            FeatureKind::BsplineTube,
            FeatureKind::RevolvePath,
            FeatureKind::RevolveCutPath,
            FeatureKind::HoleBody,
            FeatureKind::ShellBody,
            FeatureKind::DraftAngle,
            FeatureKind::RectPattern,
            FeatureKind::CircPattern,
            FeatureKind::MirrorBody,
            FeatureKind::WorkPlane,
            FeatureKind::WorkAxis,
            FeatureKind::PrimitiveSphere,
            FeatureKind::PrimitiveCone,
            FeatureKind::PrimitiveTorus,
            FeatureKind::ScaleBody,
            FeatureKind::RotateBody,
            FeatureKind::OffsetBody,
            FeatureKind::SewBody,
            FeatureKind::CleanBody,
            FeatureKind::InsertComponent {
                feature_id: String::new(),
            },
            FeatureKind::MateCoincident {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
            },
            FeatureKind::MateParallel {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
            },
            FeatureKind::MatePerpendicular {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
            },
            FeatureKind::MateDistance {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
                distance_mm: 0.0,
            },
            FeatureKind::MateAngle {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
                angle_rad: 0.0,
            },
            FeatureKind::MateFixed {
                component: String::new(),
            },
            FeatureKind::MateLock {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
                offset_mm: [0.0; 3],
            },
            FeatureKind::MateConcentric {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
            },
            FeatureKind::MateSymmetric {
                face_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                face_b: FaceRef::transient(ComponentId::new(String::new()), 2),
                plane: FaceRef::transient(ComponentId::new(String::new()), 3),
            },
            FeatureKind::MateWidth {
                tab_a: FaceRef::transient(ComponentId::new(String::new()), 1),
                tab_b: FaceRef::transient(ComponentId::new(String::new()), 2),
                center: FaceRef::transient(ComponentId::new(String::new()), 3),
            },
        ]
    }
}

/// The five-state lifecycle of a feature (independent of the `suppressed` flag).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum FeatureState {
    #[default]
    Authored,
    Queued,
    Evaluating,
    Evaluated,
    Failed,
}

/// A typed, explicit feature error (only present when `state == Failed`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FeatureError {
    pub code: String,
    pub message: String,
}

/// Which body/feature a feature consumes as input.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FeatureInput {
    pub source_feature: FeatureId,
    pub slot: String,
    /// PART-028 prep: explicit body-key for multi-body features. When set, the
    /// downstream feature targets the body with this exact key (e.g. a specific
    /// split piece). When absent, resolution falls back to feature_id matching.
    #[serde(default)]
    pub body_key: Option<String>,
}

/// Provenance of a feature (origin + timestamp). Excluded from the model
/// fingerprint (timestamps are not definition-significant).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct FeatureProvenance {
    #[serde(default)]
    pub origin: String,
    #[serde(default)]
    pub at: String,
}

/// A single feature of the engineering model.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Feature {
    pub id: FeatureId,
    pub kind: FeatureKind,
    /// Role → parameter binding (Literal or Alias).
    #[serde(default)]
    pub parameters: BTreeMap<String, ParameterValue>,
    #[serde(default)]
    pub inputs: Vec<FeatureInput>,
    #[serde(default)]
    pub source_refs: Vec<EntityRef>,
    /// DERIVED summary only (count + digest); full EntityRefs are recomputed on
    /// regeneration (ratified X1). Never persisted as a full EntityRef list.
    #[serde(default)]
    pub generated_refs: DerivedTopologySummary,
    #[serde(default)]
    pub state: FeatureState,
    #[serde(default)]
    pub error: Option<FeatureError>,
    #[serde(default)]
    pub suppressed: bool,
    #[serde(default)]
    pub provenance: FeatureProvenance,
    /// Authoring order; used as the primary tie-break for deterministic ordering.
    #[serde(default)]
    pub authored_index: usize,
}

impl Feature {
    pub fn new(id: FeatureId, kind: FeatureKind) -> Self {
        Feature {
            id,
            kind,
            parameters: BTreeMap::new(),
            inputs: Vec::new(),
            source_refs: Vec::new(),
            generated_refs: DerivedTopologySummary::default(),
            state: FeatureState::Authored,
            error: None,
            suppressed: false,
            provenance: FeatureProvenance::default(),
            authored_index: 0,
        }
    }
}

/// An imported source file referenced by the model.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ModelImport {
    pub id: String,
    pub path: String,
    #[serde(default)]
    pub fingerprint: Option<serde_json::Value>,
}

/// The engineering model: the authoritative parametric definition.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Model {
    pub id: ModelId,
    #[serde(default)]
    pub parameters: Vec<Parameter>,
    #[serde(default)]
    pub features: Vec<Feature>,
    #[serde(default)]
    pub imports: Vec<ModelImport>,
}

impl Model {
    pub fn new(id: ModelId) -> Self {
        Model {
            id,
            parameters: Vec::new(),
            features: Vec::new(),
            imports: Vec::new(),
        }
    }

    /// Reorder a feature to a new position in the authoring order (PART-040).
    ///
    /// Re-sequences every `authored_index` so the features vec reads as the
    /// new order with the named feature at `new_index`. Dependency validity
    /// is the CALLER's responsibility: `build_plan` re-checks it after the
    /// reorder, and a violation blocks the moved feature (matching the
    /// suppression-blocking semantics already tested).
    ///
    /// Refused when `feature_id` is unknown or `new_index` is out of range.
    pub fn reorder_feature(
        &mut self,
        feature_id: &FeatureId,
        new_index: usize,
    ) -> Result<(), ModelError> {
        let feature_count = self.features.len();
        if new_index >= feature_count {
            return Err(ModelError::V3Schema(format!(
                "REORDER_INDEX_OUT_OF_RANGE: new_index {new_index} is out of range for \
                 {feature_count} features"
            )));
        }
        let feature = self
            .features
            .iter_mut()
            .find(|f| &f.id == feature_id)
            .ok_or_else(|| {
                ModelError::V3Schema(format!(
                    "REORDER_FEATURE_NOT_FOUND: no feature '{feature_id}' in this model"
                ))
            })?;
        let current = feature.authored_index;
        if current == new_index {
            return Ok(());
        }
        // Remove the feature from its current vec position, then insert it at
        // the new vec position, then re-sequence authored_index to 0..n.
        let removed = self.features.remove(current);
        let insert_at = new_index.min(self.features.len());
        self.features.insert(insert_at, removed);
        for (i, f) in self.features.iter_mut().enumerate() {
            f.authored_index = i;
        }
        Ok(())
    }

    /// Look up a model-level parameter by id.
    pub fn parameter(&self, id: &ParameterId) -> Option<&Parameter> {
        self.parameters.iter().find(|p| &p.id == id)
    }
}

/// Revision context — the persistent revision identity wrapping a model definition.
/// `created_at` is recorded but excluded from the definition fingerprint.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct RevisionContext {
    #[serde(default)]
    pub revision_id: String,
    #[serde(default)]
    pub parent_revision: Option<String>,
    #[serde(default)]
    pub model_fingerprint: Option<String>,
    #[serde(default)]
    pub created_at: Option<String>,
}

/// Verification is SEPARATE from the definition. The kernel measures facts here;
/// they are never the authoritative model and are excluded from the fingerprint.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DerivedVerificationState {
    #[serde(default)]
    pub model_fingerprint: Option<String>,
    #[serde(default)]
    pub features: Vec<FeatureVerification>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FeatureVerification {
    pub feature_id: FeatureId,
    pub topology_digest: String,
    #[serde(default)]
    pub facts: Vec<VerificationFact>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VerificationFact {
    pub quantity: String,
    pub value: f64,
    pub unit: String,
}

/// The top-level project, containing one or more models.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Project {
    pub id: ProjectId,
    pub name: String,
    #[serde(default)]
    pub models: Vec<Model>,
}

impl Project {
    pub fn new(id: ProjectId, name: impl Into<String>) -> Self {
        Project {
            id,
            name: name.into(),
            models: Vec::new(),
        }
    }
}

#[cfg(test)]
pub mod history_tests;
#[cfg(test)]
pub mod regen_kinds_tests;
#[cfg(test)]
pub mod tests;
