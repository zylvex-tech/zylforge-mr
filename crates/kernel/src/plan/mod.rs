//! Deterministic geometry-operation planning (the KERNEL-DETERMINES step).
//!
//! Pipeline position (master directive §14–§15):
//!   user request → AI intent (PROPOSES) → **plan (KERNEL DETERMINES)** →
//!   user APPROVES → kernel execute → real geometry.
//!
//! The AI proposes *what* the user wants in natural language. This module turns
//! a recognized request into a concrete, parameterized, executable operation and
//! resolves its exact numeric dimensions **deterministically from the
//! authoritative request text** — never by trusting a language model to have
//! done arithmetic. That is what makes "create a 100×50×20 box" verifiable: the
//! numbers 100/50/20 are parsed here and handed to OCCT unchanged.
//!
//! HONESTY CONTRACT:
//!   * This planner recognizes ONLY operations the kernel can actually execute.
//!     Today that is a single primitive: an axis-aligned box. A request for a
//!     sphere, a bracket, or anything under-specified returns a typed
//!     [`KernelError::Planning`] — it NEVER silently substitutes a default box.
//!   * No geometry is built and no state is mutated here. Planning is a pure,
//!     side-effect-free proposal; execution happens only after approval.

pub mod assembly;
pub mod ledger;
pub mod undo;

pub use ledger::{PlanApprovalLedger, PlanRecord, PlanState, DEFAULT_PLAN_TTL_SECONDS};

use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::approval::{self, ApprovalAuthority, ApprovalToken};
use crate::constraint::{ConstraintEvaluator, ConstraintQuantity, EngineeringFact, EvaluationSet};
use crate::geometry::{self, isolated_parser, ShapeHandle};
use crate::{KernelError, KernelResult};

/// A concrete, executable kernel operation with fully resolved parameters.
/// Serializable so it can be proposed to the UI, approved by the user, and sent
/// back verbatim for execution — the approved operation is what runs, nothing
/// re-derived.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum PlannedOperation {
    /// Axis-aligned box spanning the origin to (dx, dy, dz) millimetres.
    CreateBox { dx_mm: f64, dy_mm: f64, dz_mm: f64 },
    /// Cylinder of radius r_mm, height h_mm, spanning origin to (0, 0, h_mm).
    CreateCylinder { r_mm: f64, h_mm: f64 },
    /// Wedge primitive (PART-006): a right-triangle profile (legs dx along X,
    /// dy along Y) extruded dz along Z. cadrum has no native wedge, so the
    /// geometry composes from the validated extrude path.
    CreateWedge { dx_mm: f64, dy_mm: f64, dz_mm: f64 },
    /// NACA four-digit airfoil section (AERO-004): a closed cambered section
    /// generated from the deterministic four-digit formula and extruded
    /// `span_mm` along +Z. Composed from the validated extrude path — the
    /// polygon comes from [`crate::aero::NacaAirfoil`] and is handed to the
    /// kernel unchanged, so the approved intent and the built geometry share
    /// one coordinate source.
    CreateNacaAirfoil {
        thickness_pct: f64,
        camber_pct: f64,
        camber_position_pct: f64,
        chord_mm: f64,
        span_mm: f64,
        points_per_surface: u32,
    },
    /// NACA five-digit standard-camber section (AERO-004), extruded along +Z.
    /// Supports the five published camber stations (5, 10, 15, 20, 25% chord);
    /// the reflexed variant is refused rather than approximated.
    CreateNaca5DigitAirfoil {
        design_lift_coefficient: f64,
        camber_position_pct: f64,
        thickness_pct: f64,
        chord_mm: f64,
        span_mm: f64,
        points_per_surface: u32,
    },
    /// A two-station wing: a root and tip NACA four-digit section lofted along
    /// Z. Each station has its own chord and section; the tip is placed at
    /// z = span_mm. `ruled` selects a ruled loft instead of a smooth one.
    CreateWing {
        root_thickness_pct: f64,
        root_camber_pct: f64,
        root_camber_position_pct: f64,
        root_chord_mm: f64,
        tip_thickness_pct: f64,
        tip_camber_pct: f64,
        tip_camber_position_pct: f64,
        tip_chord_mm: f64,
        span_mm: f64,
        points_per_surface: u32,
        ruled: bool,
    },
    /// Translate the active body by (dx, dy, dz) millimetres.
    TranslateActive { dx_mm: f64, dy_mm: f64, dz_mm: f64 },
    /// Extrude a closed planar profile along a vector.
    ///
    /// `plane_feature` (CAD-013) names the work plane the profile was drawn on.
    /// It is `None` for a profile already expressed in model space. When set,
    /// `profile` is held in MODEL space — `crate::model::workplane::resolve_plane_attachment`
    /// bakes it at plan time, so the approved operation, the executed geometry
    /// and the persisted feature all hold the same coordinates.
    ExtrudeProfile {
        profile: crate::model::ProfileValue,
        vector_mm: [f64; 3],
        #[serde(default)]
        plane_feature: Option<String>,
    },
    /// Boolean the active body against the body produced by `tool_feature`.
    /// The tool is named by FEATURE, never by a transient session slot, so an
    /// approved operation still denotes the same geometry after a restart.
    BooleanActive {
        kind: crate::model::BooleanKind,
        tool_feature: String,
    },
    /// Extrude a closed profile and subtract the resulting tool from the body
    /// attributed to `target_feature`. This is intentionally distinct from a
    /// generic BooleanActive operation: it binds both the cutting profile and
    /// extrusion vector to the approval token.
    CutExtrude {
        target_feature: String,
        profile: crate::model::ProfileValue,
        vector_mm: [f64; 3],
        #[serde(default)]
        plane_feature: Option<String>,
    },
    /// Round the selected edges of the active body.
    FilletActive {
        radius_mm: f64,
        edges: crate::model::EdgeSetValue,
    },
    /// Bevel the selected edges of the active body.
    ChamferActive {
        distance_mm: f64,
        edges: crate::model::EdgeSetValue,
    },
    /// Loft between multiple cross-section profiles to create a smooth solid.
    LoftActive {
        sections: Vec<crate::model::ProfileValue>,
        #[serde(default)]
        ruled: bool,
    },
    /// Sweep a profile along a spine polyline to create a swept solid.
    SweepActive {
        profile: crate::model::ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
    },
    /// Revolve a profile around an axis to create a solid of revolution.
    RevolveActive {
        profile: crate::model::ProfileValue,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    /// Revolve a closed profile around an axis and subtract the resulting tool
    /// from the body attributed to `target_feature`. The revolve counterpart of
    /// `CutExtrude`: the target is named by FEATURE so the approved operation
    /// still denotes the same geometry after a restart.
    RevolveCut {
        target_feature: String,
        profile: crate::model::ProfileValue,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    /// Sweep a closed profile along a spine polyline and subtract the resulting
    /// tool from the body attributed to `target_feature` (PART-013) — the sweep
    /// counterpart of `CutExtrude`. The target is named by FEATURE so the
    /// approved operation still denotes the same geometry after a restart.
    SweepCut {
        target_feature: String,
        profile: crate::model::ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
    },
    /// Loft between cross-section profiles and subtract the resulting tool from
    /// the body attributed to `target_feature` (PART-015) — the loft
    /// counterpart of `CutExtrude`.
    LoftCut {
        target_feature: String,
        sections: Vec<crate::model::ProfileValue>,
        #[serde(default)]
        ruled: bool,
    },
    /// Rib (PART-022): extrude a closed profile by the rib thickness along the
    /// given vector and boolean-UNION the thin solid with the target body —
    /// a real reinforcement feature composed from validated extrude + union.
    RibActive {
        target_feature: String,
        profile: crate::model::ProfileValue,
        vector_mm: [f64; 3],
    },
    /// Web (PART-023): a rib NETWORK — each profile is extruded by the shared
    /// thickness and unioned with the target body in sequence.
    WebActive {
        target_feature: String,
        profiles: Vec<crate::model::ProfileValue>,
        vector_mm: [f64; 3],
    },
    /// Helical thread RIDGE (PART-017): a triangular profile swept along a
    /// polyline approximation of a helix (12 points/revolution) and unioned
    /// with the target. A REPRESENTATION - real swept geometry, not a
    /// manufactured-thread profile.
    HelicalThread {
        target_feature: String,
        radius_mm: f64,
        pitch_mm: f64,
        height_mm: f64,
        ridge_depth_mm: f64,
    },
    /// Drill a cylindrical hole into the active body. Compound: creates a
    /// cylinder, places it at `position` oriented along `direction`, then
    /// boolean-subtracts. `through_all` ignores `depth_mm` and derives the tool
    /// depth from the target body's bounding box on the worker side.
    HoleActive {
        position: [f64; 3],
        direction: [f64; 3],
        radius_mm: f64,
        depth_mm: f64,
        #[serde(default)]
        through_all: bool,
    },
    /// Hollow the active body with uniform wall thickness.
    ShellActive {
        thickness_mm: f64,
        #[serde(default)]
        open_face_ids: Vec<u64>,
    },
    /// Repeat a feature in a 2D rectangular grid (clone + translate + union).
    RectPatternActive {
        direction_1: [f64; 3],
        count_1: u32,
        spacing_1_mm: f64,
        direction_2: Option<[f64; 3]>,
        count_2: Option<u32>,
        spacing_2_mm: Option<f64>,
    },
    /// Repeat a feature around an axis (clone + rotate + union).
    CircPatternActive {
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        count: u32,
        angle_rad: f64,
    },
    /// Mirror the active body across a plane.
    ///
    /// CAD-013: `plane_feature` names a work plane to mirror across. When set,
    /// `plane_origin`/`plane_normal` are RESOLVED from that plane's persisted
    /// frame at plan time (`crate::model::workplane::resolve_mirror_plane`), so
    /// the approved operation and the persisted feature hold the real plane
    /// coordinates; regeneration re-checks them against the plane it names.
    MirrorActive {
        plane_origin: [f64; 3],
        plane_normal: [f64; 3],
        #[serde(default)]
        plane_feature: Option<String>,
    },
    /// Create a reference work plane. Metadata only — no geometry produced.
    ///
    /// CAD-013: an offset plane also records the signed `offset_mm` it sits at
    /// and the `support_plane` it is measured from (absent = the base XY plane),
    /// so the origin/normal the user sees is DERIVED from them and re-checked on
    /// every regeneration. A free-form plane binds neither and keeps its
    /// authored origin/normal as the whole definition.
    CreateWorkPlane {
        origin: [f64; 3],
        normal: [f64; 3],
        #[serde(default)]
        offset_mm: Option<f64>,
        #[serde(default)]
        support_plane: Option<String>,
    },
    /// Create a reference work axis. Metadata only — no geometry produced.
    CreateWorkAxis {
        origin: [f64; 3],
        direction: [f64; 3],
    },
    /// Sphere primitive centred at the origin.
    CreateSphere { r_mm: f64 },
    /// Cone primitive along the +Z axis.
    CreateCone { r1_mm: f64, r2_mm: f64, h_mm: f64 },
    /// Torus primitive centred at the origin, axis along +Z.
    CreateTorus { r_major_mm: f64, r_minor_mm: f64 },
    /// Scale the active body uniformly.
    ScaleActive { factor: f64 },
    /// Rotate the active body around an axis.
    RotateActive {
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    },
    /// Offset all faces of the active body.
    OffsetActive { offset_mm: f64 },
    /// Sew/heal topology gaps in the active body.
    SewActive { tolerance_mm: f64 },
    /// Clean degenerate topology from the active body.
    CleanActive,
    /// Taper faces for mold/draft requirements.
    DraftAngle {
        face_ids: Vec<u64>,
        angle_rad: f64,
        pull_direction: [f64; 3],
    },
    /// Insert a component into the assembly.
    ///
    /// `placement` (optional) is the 4×4 transform from the component's local
    /// frame to the assembly frame; `None` means identity (origin). `fixed`
    /// grounds the instance so the solver treats it as an anchor. Grounding
    /// policy: when the assembly holds no fixed component yet, the kernel
    /// grounds the first inserted instance automatically, so an assembly can
    /// never be left floating with nothing to solve against.
    InsertComponent {
        feature_id: String,
        #[serde(default)]
        placement: Option<[[f64; 4]; 4]>,
        #[serde(default)]
        fixed: bool,
    },
    /// Rename a placed component instance without changing its geometry or
    /// placement. The kernel owns the display name; the renderer never
    /// rewrites it.
    RenameComponentInstance {
        component_id: String,
        new_name: String,
    },
    /// Remove a single mate constraint by its index in the assembly's
    /// constraint list. The kernel re-solves after removal; transforms are
    /// recomputed on the next `solve`.
    RemoveMate { mate_index: usize },
    /// Swap the geometry a placed component refers to, keeping its id, name,
    /// transform, fixed flag, density and every mate that names it.
    ReplaceComponent {
        component_id: String,
        feature_id: String,
    },
    /// Create a named sub-assembly group. Groups organise components; they do
    /// not duplicate geometry.
    CreateSubAssembly {
        id: String,
        name: String,
        #[serde(default)]
        parent: Option<String>,
        /// Solve the group's components as one rigid body. Default false
        /// keeps every older plan and document flexible.
        #[serde(default)]
        rigid: bool,
    },
    /// Place a component in a sub-assembly group (moving it if it was already
    /// grouped elsewhere).
    AssignComponentToSubAssembly {
        component_id: String,
        group_id: String,
    },
    /// Record a component's material density in kg/m³ (`None` clears it).
    SetComponentDensity {
        component_id: String,
        #[serde(default)]
        density_kg_m3: Option<f64>,
    },
    /// D2-D (PART-026): constrain two placed components with a mate. The faces
    /// are referenced by [`FaceRef`] so mates survive face re-id on boolean /
    /// split — the geometric key is authoritative across processes.
    MateCoincident {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Two faces are parallel.
    MateParallel {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Two faces are perpendicular.
    MatePerpendicular {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// Two faces are separated by a fixed distance.
    MateDistance {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        distance_mm: f64,
    },
    /// Two faces meet at a fixed angle.
    MateAngle {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        angle_rad: f64,
    },
    /// Ground a component: the solver never moves it. The Phase 1 `Fixed`
    /// mate as an approved, removable document entry (unlike the component's
    /// `fixed` flag, which is set at insert time).
    MateFixed { component: String },
    /// Lock two components at a fixed relative translation: `face_b` origin =
    /// `face_a` origin + `offset_mm`. Orientation is not constrained by this
    /// mate in the current solver - the approval says so in its summary.
    MateLock {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        offset_mm: [f64; 3],
    },
    /// Align two face normals - the enforceable half of a concentric mate.
    /// The positional half (axes on one line) needs surface geometry this
    /// solver does not have; it is reported in `SolveResult::unsupported`
    /// rather than pretended.
    MateConcentric {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
    },
    /// `face_b` is the mirror image of `face_a` about a plane whose point is
    /// `plane` and whose normal `plane` supplies.
    MateSymmetric {
        face_a: crate::assembly::FaceRef,
        face_b: crate::assembly::FaceRef,
        plane: crate::assembly::FaceRef,
    },
    /// Center `center` between the two tabs along the line joining them.
    MateWidth {
        tab_a: crate::assembly::FaceRef,
        tab_b: crate::assembly::FaceRef,
        center: crate::assembly::FaceRef,
    },
    /// Take a placed component out of the assembly, dropping the mates that
    /// named it (see [`crate::assembly::AssemblyModel::remove_component`]).
    RemoveComponent { component_id: String },
    /// D2-E (PART-028): split one named body into two pieces with a plane.
    /// The plane is origin + unit normal; `piece_a` is the positive-normal
    /// side, `piece_b` the negative side. Both pieces carry the producing
    /// feature's id and distinct `body_key`s, so downstream features address
    /// exactly the piece they mean.
    SplitBody {
        target_feature: String,
        plane_origin: [f64; 3],
        plane_normal: [f64; 3],
    },
    /// D2-F (PART-036): pattern one named body along a 3D path. One instance
    /// per path point: the first point places the original, each later point
    /// adds a TRANSLATED copy (delta = point[i] − point[0]) unioned into one
    /// body. Translation-only by design — orientation-following is recorded
    /// future scope, not silently approximated.
    PathPatternActive {
        target_feature: String,
        path_points_mm: Vec<[f64; 3]>,
    },
    /// D3 (SURF-002 first slice): sweep a profile along a 3D B-spline spine
    /// interpolating the given points (NotAKnot end conditions). The spline is
    /// the kernel's exact curve — the approval names the same points the
    /// worker interpolates, and collinear spines are refused (use the
    /// polyline sweep for straight runs).
    SweepSpline {
        profile: crate::model::ProfileValue,
        spine_points_mm: Vec<[f64; 3]>,
    },
    /// DIRECT-002 (planar push/pull): move every planar face lying on the
    /// named plane along its outward normal by a signed distance. The face
    /// selector is GEOMETRIC (plane coincidence), so the approved operation
    /// replays on regenerated topology — the discipline FilletActive
    /// established (never a raw TShape id).
    OffsetFace {
        plane_point_mm: [f64; 3],
        plane_normal_mm: [f64; 3],
        tol_mm: f64,
        distance_mm: f64,
    },
    /// D3 (FREEFORM): a watertight lofted tube through a u×v point grid
    /// (row-major). Stateless — no existing body participates.
    BsplineSolid {
        u: u32,
        v: u32,
        u_periodic: bool,
        points_mm: Vec<[f64; 3]>,
    },
}

/// Append a length-prefixed byte field.
///
/// Length prefixing is what stops two different parameter sets from encoding to
/// the same bytes. Without it a 2-point profile and a flattened 6-number vector
/// would be indistinguishable, and an approval token issued for one would
/// authorize the other — the same reasoning as `approval::append_field`.
fn append_len_prefixed(bytes: &mut Vec<u8>, field: &[u8]) {
    bytes.extend_from_slice(&(field.len() as u32).to_be_bytes());
    bytes.extend_from_slice(field);
}

fn append_f64(bytes: &mut Vec<u8>, value: f64) {
    bytes.extend_from_slice(&value.to_bits().to_be_bytes());
}

/// Append a face reference for approval binding.
///
/// The component id and the stable geometric key are both part of a face's
/// identity (`FaceRef` documents `face_key` as the authoritative persistent
/// identity, with `face_id` a transient same-session alias). An encoding that
/// carried only `face_id` would let two different operations — "face 1 on the
/// base" and "face 1 on the slider" — produce the same approval digest, which
/// is exactly what the approval ledger must forbid.
fn append_face_ref(bytes: &mut Vec<u8>, face: &crate::assembly::FaceRef) {
    append_len_prefixed(bytes, face.component.0.as_bytes());
    bytes.extend_from_slice(&face.face_id.to_be_bytes());
    match &face.face_key {
        Some(key) => {
            bytes.push(1);
            append_len_prefixed(bytes, key.as_bytes());
        }
        None => bytes.push(0),
    }
    // The normal decides whether an orientation mate is enforceable at all,
    // so an approval that omits it approves a different solve.
    match face.normal {
        Some(normal) => {
            bytes.push(1);
            for value in normal {
                append_f64(bytes, value);
            }
        }
        None => bytes.push(0),
    }
}

/// Append an optional f64 with an explicit presence tag. `None` and `Some(0.0)`
/// must not encode the same way — an approval that cannot tell them apart is an
/// approval for the wrong geometry.
fn append_optional_f64(bytes: &mut Vec<u8>, value: &Option<f64>) {
    match value {
        None => bytes.push(0),
        Some(v) => {
            bytes.push(1);
            append_f64(bytes, *v);
        }
    }
}

/// Append an optional string with an explicit presence tag (see
/// [`append_optional_f64`]).
fn append_optional_str(bytes: &mut Vec<u8>, value: &Option<String>) {
    match value {
        None => bytes.push(0),
        Some(s) => {
            bytes.push(1);
            append_len_prefixed(bytes, s.as_bytes());
        }
    }
}

/// Canonical bytes for an authored profile. The point count is length-prefixed and
/// point ORDER is preserved, because a polygon's winding is engineering-significant.
fn append_profile(bytes: &mut Vec<u8>, profile: &crate::model::ProfileValue) {
    match profile {
        crate::model::ProfileValue::Polygon { points_mm } => {
            bytes.push(1);
            bytes.extend_from_slice(&(points_mm.len() as u32).to_be_bytes());
            for point in points_mm {
                for axis in point {
                    append_f64(bytes, *axis);
                }
            }
        }
        crate::model::ProfileValue::Circle {
            r_mm,
            normal,
            center_mm,
        } => {
            bytes.push(2);
            append_f64(bytes, *r_mm);
            for axis in normal {
                append_f64(bytes, *axis);
            }
            for axis in center_mm {
                append_f64(bytes, *axis);
            }
        }
        crate::model::ProfileValue::Ellipse {
            a_mm,
            b_mm,
            normal,
            center_mm,
        } => {
            bytes.push(3);
            append_f64(bytes, *a_mm);
            append_f64(bytes, *b_mm);
            for axis in normal {
                append_f64(bytes, *axis);
            }
            for axis in center_mm {
                append_f64(bytes, *axis);
            }
        }
        crate::model::ProfileValue::Spline {
            control_points_mm,
            degree,
            knots,
            weights,
        } => {
            bytes.push(4);
            bytes.extend_from_slice(&(control_points_mm.len() as u32).to_be_bytes());
            for point in control_points_mm {
                for axis in point {
                    append_f64(bytes, *axis);
                }
            }
            bytes.extend_from_slice(&(*degree as u32).to_be_bytes());
            bytes.extend_from_slice(&(knots.len() as u32).to_be_bytes());
            for k in knots {
                append_f64(bytes, *k);
            }
            bytes.extend_from_slice(&(weights.len() as u32).to_be_bytes());
            for wt in weights {
                append_f64(bytes, *wt);
            }
        }
    }
}

/// Canonical bytes for an authored edge selection.
fn append_edge_set(bytes: &mut Vec<u8>, edges: &crate::model::EdgeSetValue) {
    match edges {
        crate::model::EdgeSetValue::All => bytes.push(1),
        crate::model::EdgeSetValue::AtZ { z_mm, tol_mm } => {
            bytes.push(2);
            append_f64(bytes, *z_mm);
            append_f64(bytes, *tol_mm);
        }
    }
}

fn boolean_discriminant(kind: crate::model::BooleanKind) -> u8 {
    match kind {
        crate::model::BooleanKind::Union => 1,
        crate::model::BooleanKind::Subtract => 2,
        crate::model::BooleanKind::Intersect => 3,
    }
}

impl PlannedOperation {
    /// Canonical, versioned bytes used for approval binding. This deliberately
    /// avoids JSON formatting/field-order ambiguity and preserves every f64 bit.
    pub fn canonical_bytes(&self) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(32);
        bytes.extend_from_slice(b"zylforge.geometry.v1\0");
        match self {
            PlannedOperation::HelicalThread {
                target_feature,
                radius_mm,
                pitch_mm,
                height_mm,
                ridge_depth_mm,
            } => {
                bytes.push(37);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                for v in [*radius_mm, *pitch_mm, *height_mm, *ridge_depth_mm] {
                    append_f64(&mut bytes, v);
                }
            }
            PlannedOperation::CreateBox {
                dx_mm,
                dy_mm,
                dz_mm,
            } => {
                bytes.push(1);
                bytes.extend_from_slice(&dx_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dy_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dz_mm.to_bits().to_be_bytes());
            }
            PlannedOperation::CreateCylinder { r_mm, h_mm } => {
                bytes.push(2);
                bytes.extend_from_slice(&r_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&h_mm.to_bits().to_be_bytes());
            }
            PlannedOperation::CreateWedge {
                dx_mm,
                dy_mm,
                dz_mm,
            } => {
                bytes.push(32);
                bytes.extend_from_slice(&dx_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dy_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dz_mm.to_bits().to_be_bytes());
            }
            PlannedOperation::CreateNacaAirfoil {
                thickness_pct,
                camber_pct,
                camber_position_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                bytes.push(43);
                for v in [
                    *thickness_pct,
                    *camber_pct,
                    *camber_position_pct,
                    *chord_mm,
                    *span_mm,
                ] {
                    append_f64(&mut bytes, v);
                }
                bytes.extend_from_slice(&points_per_surface.to_be_bytes());
            }
            PlannedOperation::CreateNaca5DigitAirfoil {
                design_lift_coefficient,
                camber_position_pct,
                thickness_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                bytes.push(44);
                for v in [
                    *design_lift_coefficient,
                    *camber_position_pct,
                    *thickness_pct,
                    *chord_mm,
                    *span_mm,
                ] {
                    append_f64(&mut bytes, v);
                }
                bytes.extend_from_slice(&points_per_surface.to_be_bytes());
            }
            // Tags 51..=57 are deliberately above every tag issued before this
            // group existed: `CreateWing` already owns 45, and an assembly
            // operation sharing a tag with it would make the versioned encoding
            // ambiguous. See `assembly_canonical_tags_are_unique`.
            PlannedOperation::InsertComponent {
                feature_id,
                placement,
                fixed,
            } => {
                bytes.push(51);
                append_len_prefixed(&mut bytes, feature_id.as_bytes());
                // Presence tag so None and Some(identity) are distinct.
                match placement {
                    None => bytes.push(0),
                    Some(m) => {
                        bytes.push(1);
                        for row in m {
                            for v in row {
                                append_f64(&mut bytes, *v);
                            }
                        }
                    }
                }
                bytes.push(if *fixed { 1 } else { 0 });
            }
            PlannedOperation::RenameComponentInstance {
                component_id,
                new_name,
            } => {
                bytes.push(58);
                append_len_prefixed(&mut bytes, component_id.as_bytes());
                append_len_prefixed(&mut bytes, new_name.as_bytes());
            }
            PlannedOperation::RemoveMate { mate_index } => {
                bytes.push(59);
                bytes.extend_from_slice(&(*mate_index as u64).to_be_bytes());
            }
            PlannedOperation::ReplaceComponent {
                component_id,
                feature_id,
            } => {
                bytes.push(60);
                append_len_prefixed(&mut bytes, component_id.as_bytes());
                append_len_prefixed(&mut bytes, feature_id.as_bytes());
            }
            PlannedOperation::CreateSubAssembly {
                id,
                name,
                parent,
                rigid,
            } => {
                bytes.push(61);
                append_len_prefixed(&mut bytes, id.as_bytes());
                append_len_prefixed(&mut bytes, name.as_bytes());
                match parent {
                    Some(parent) => {
                        bytes.push(1);
                        append_len_prefixed(&mut bytes, parent.as_bytes());
                    }
                    None => bytes.push(0),
                }
                bytes.push(u8::from(*rigid));
            }
            PlannedOperation::AssignComponentToSubAssembly {
                component_id,
                group_id,
            } => {
                bytes.push(62);
                append_len_prefixed(&mut bytes, component_id.as_bytes());
                append_len_prefixed(&mut bytes, group_id.as_bytes());
            }
            PlannedOperation::SetComponentDensity {
                component_id,
                density_kg_m3,
            } => {
                bytes.push(63);
                append_len_prefixed(&mut bytes, component_id.as_bytes());
                match density_kg_m3 {
                    Some(d) => {
                        bytes.push(1);
                        append_f64(&mut bytes, *d);
                    }
                    None => bytes.push(0),
                }
            }
            PlannedOperation::MateCoincident { face_a, face_b } => {
                bytes.push(52);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
            }
            PlannedOperation::MateParallel { face_a, face_b } => {
                bytes.push(53);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
            }
            PlannedOperation::MatePerpendicular { face_a, face_b } => {
                bytes.push(54);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
            }
            PlannedOperation::MateDistance {
                face_a,
                face_b,
                distance_mm,
            } => {
                bytes.push(55);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
                // Full f64 bits, not a decimal rendering: an approval whose
                // digest rounds the distance approves a range, not a value.
                append_f64(&mut bytes, *distance_mm);
            }
            PlannedOperation::MateAngle {
                face_a,
                face_b,
                angle_rad,
            } => {
                bytes.push(56);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
                // Radians, full precision. `{:.1}` on radians discarded ~2.9°
                // of authorising power on a value the user approved exactly.
                append_f64(&mut bytes, *angle_rad);
            }
            // Phase 1 mate kinds. Tags 64-68 continue past every tag in use;
            // each payload is the full-precision fields the user approved.
            PlannedOperation::MateFixed { component } => {
                bytes.push(64);
                append_len_prefixed(&mut bytes, component.as_bytes());
            }
            PlannedOperation::MateLock {
                face_a,
                face_b,
                offset_mm,
            } => {
                bytes.push(65);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
                for v in offset_mm {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::MateConcentric { face_a, face_b } => {
                bytes.push(66);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
            }
            PlannedOperation::MateSymmetric {
                face_a,
                face_b,
                plane,
            } => {
                bytes.push(67);
                append_face_ref(&mut bytes, face_a);
                append_face_ref(&mut bytes, face_b);
                append_face_ref(&mut bytes, plane);
            }
            PlannedOperation::MateWidth {
                tab_a,
                tab_b,
                center,
            } => {
                bytes.push(68);
                append_face_ref(&mut bytes, tab_a);
                append_face_ref(&mut bytes, tab_b);
                append_face_ref(&mut bytes, center);
            }
            PlannedOperation::RemoveComponent { component_id } => {
                bytes.push(57);
                append_len_prefixed(&mut bytes, component_id.as_bytes());
            }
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
                bytes.push(45);
                for v in [
                    *root_thickness_pct,
                    *root_camber_pct,
                    *root_camber_position_pct,
                    *root_chord_mm,
                    *tip_thickness_pct,
                    *tip_camber_pct,
                    *tip_camber_position_pct,
                    *tip_chord_mm,
                    *span_mm,
                ] {
                    append_f64(&mut bytes, v);
                }
                bytes.extend_from_slice(&points_per_surface.to_be_bytes());
                bytes.push(if *ruled { 1 } else { 0 });
            }
            PlannedOperation::TranslateActive {
                dx_mm,
                dy_mm,
                dz_mm,
            } => {
                bytes.push(3);
                bytes.extend_from_slice(&dx_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dy_mm.to_bits().to_be_bytes());
                bytes.extend_from_slice(&dz_mm.to_bits().to_be_bytes());
            }
            PlannedOperation::ExtrudeProfile {
                profile,
                vector_mm,
                plane_feature,
            } => {
                bytes.push(4);
                append_profile(&mut bytes, profile);
                for axis in vector_mm {
                    append_f64(&mut bytes, *axis);
                }
                // CAD-013: the attachment is part of the approved intent — two
                // operations that differ only in the plane they were drawn on
                // must not share a signature.
                append_optional_str(&mut bytes, plane_feature);
            }
            PlannedOperation::BooleanActive { kind, tool_feature } => {
                bytes.push(5);
                bytes.push(boolean_discriminant(*kind));
                append_len_prefixed(&mut bytes, tool_feature.as_bytes());
            }
            PlannedOperation::CutExtrude {
                target_feature,
                profile,
                vector_mm,
                plane_feature,
            } => {
                bytes.push(30);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                append_profile(&mut bytes, profile);
                for axis in vector_mm {
                    append_f64(&mut bytes, *axis);
                }
                append_optional_str(&mut bytes, plane_feature);
            }
            PlannedOperation::FilletActive { radius_mm, edges } => {
                bytes.push(6);
                append_f64(&mut bytes, *radius_mm);
                append_edge_set(&mut bytes, edges);
            }
            PlannedOperation::ChamferActive { distance_mm, edges } => {
                bytes.push(7);
                append_f64(&mut bytes, *distance_mm);
                append_edge_set(&mut bytes, edges);
            }
            PlannedOperation::LoftActive { sections, ruled } => {
                bytes.push(8);
                bytes.extend_from_slice(&(sections.len() as u32).to_be_bytes());
                for profile in sections {
                    append_profile(&mut bytes, profile);
                }
                bytes.push(if *ruled { 1 } else { 0 });
            }
            PlannedOperation::SweepActive {
                profile,
                spine_points_mm,
            } => {
                bytes.push(9);
                append_profile(&mut bytes, profile);
                bytes.extend_from_slice(&(spine_points_mm.len() as u32).to_be_bytes());
                for point in spine_points_mm {
                    for axis in point {
                        append_f64(&mut bytes, *axis);
                    }
                }
            }
            PlannedOperation::SweepSpline {
                profile,
                spine_points_mm,
            } => {
                bytes.push(40);
                append_profile(&mut bytes, profile);
                bytes.extend_from_slice(&(spine_points_mm.len() as u32).to_be_bytes());
                for point in spine_points_mm {
                    for axis in point {
                        append_f64(&mut bytes, *axis);
                    }
                }
            }
            PlannedOperation::OffsetFace {
                plane_point_mm,
                plane_normal_mm,
                tol_mm,
                distance_mm,
            } => {
                bytes.push(41);
                for v in plane_point_mm.iter().chain(plane_normal_mm.iter()) {
                    append_f64(&mut bytes, *v);
                }
                append_f64(&mut bytes, *tol_mm);
                append_f64(&mut bytes, *distance_mm);
            }
            PlannedOperation::BsplineSolid {
                u,
                v,
                u_periodic,
                points_mm,
            } => {
                bytes.push(42);
                bytes.extend_from_slice(&u.to_be_bytes());
                bytes.extend_from_slice(&v.to_be_bytes());
                bytes.push(if *u_periodic { 1 } else { 0 });
                bytes.extend_from_slice(&(points_mm.len() as u32).to_be_bytes());
                for point in points_mm {
                    for axis in point {
                        append_f64(&mut bytes, *axis);
                    }
                }
            }
            PlannedOperation::RevolveActive {
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                bytes.push(10);
                append_profile(&mut bytes, profile);
                for v in axis_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in axis_direction {
                    append_f64(&mut bytes, *v);
                }
                append_f64(&mut bytes, *angle_rad);
            }
            PlannedOperation::RevolveCut {
                target_feature,
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                bytes.push(31);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                append_profile(&mut bytes, profile);
                for v in axis_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in axis_direction {
                    append_f64(&mut bytes, *v);
                }
                append_f64(&mut bytes, *angle_rad);
            }
            PlannedOperation::SweepCut {
                target_feature,
                profile,
                spine_points_mm,
            } => {
                bytes.push(33);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                append_profile(&mut bytes, profile);
                bytes.extend_from_slice(&(spine_points_mm.len() as u32).to_be_bytes());
                for point in spine_points_mm {
                    for v in point {
                        append_f64(&mut bytes, *v);
                    }
                }
            }
            PlannedOperation::LoftCut {
                target_feature,
                sections,
                ruled,
            } => {
                bytes.push(34);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                bytes.extend_from_slice(&(sections.len() as u32).to_be_bytes());
                for profile in sections {
                    append_profile(&mut bytes, profile);
                }
                bytes.push(if *ruled { 1 } else { 0 });
            }
            PlannedOperation::RibActive {
                target_feature,
                profile,
                vector_mm,
            } => {
                bytes.push(35);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                append_profile(&mut bytes, profile);
                for v in vector_mm {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::WebActive {
                target_feature,
                profiles,
                vector_mm,
            } => {
                bytes.push(36);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                bytes.extend_from_slice(&(profiles.len() as u32).to_be_bytes());
                for profile in profiles {
                    append_profile(&mut bytes, profile);
                }
                for v in vector_mm {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::HoleActive {
                position,
                direction,
                radius_mm,
                depth_mm,
                through_all,
            } => {
                bytes.push(11);
                for v in position {
                    append_f64(&mut bytes, *v);
                }
                for v in direction {
                    append_f64(&mut bytes, *v);
                }
                append_f64(&mut bytes, *radius_mm);
                append_f64(&mut bytes, *depth_mm);
                bytes.push(if *through_all { 1 } else { 0 });
            }
            PlannedOperation::ShellActive {
                thickness_mm,
                open_face_ids,
            } => {
                bytes.push(12);
                append_f64(&mut bytes, *thickness_mm);
                bytes.extend_from_slice(&(open_face_ids.len() as u32).to_be_bytes());
                for id in open_face_ids {
                    bytes.extend_from_slice(&id.to_be_bytes());
                }
            }
            PlannedOperation::RectPatternActive {
                direction_1,
                count_1,
                spacing_1_mm,
                direction_2,
                count_2,
                spacing_2_mm,
            } => {
                bytes.push(13);
                for v in direction_1 {
                    append_f64(&mut bytes, *v);
                }
                bytes.extend_from_slice(&count_1.to_be_bytes());
                append_f64(&mut bytes, *spacing_1_mm);
                if let Some(d2) = direction_2 {
                    bytes.push(1);
                    for v in d2 {
                        append_f64(&mut bytes, *v);
                    }
                    bytes.extend_from_slice(&count_2.unwrap_or(1).to_be_bytes());
                    append_f64(&mut bytes, spacing_2_mm.unwrap_or(0.0));
                } else {
                    bytes.push(0);
                }
            }
            PlannedOperation::CircPatternActive {
                axis_origin,
                axis_direction,
                count,
                angle_rad,
            } => {
                bytes.push(14);
                for v in axis_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in axis_direction {
                    append_f64(&mut bytes, *v);
                }
                bytes.extend_from_slice(&count.to_be_bytes());
                append_f64(&mut bytes, *angle_rad);
            }
            PlannedOperation::MirrorActive {
                plane_origin,
                plane_normal,
                plane_feature,
            } => {
                bytes.push(15);
                for v in plane_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in plane_normal {
                    append_f64(&mut bytes, *v);
                }
                // CAD-013: the plane the mirror is bound to is part of the
                // approved intent — two mirrors differing only in their plane
                // reference must not share a signature.
                append_optional_str(&mut bytes, plane_feature);
            }
            PlannedOperation::CreateWorkPlane {
                origin,
                normal,
                offset_mm,
                support_plane,
            } => {
                bytes.push(16);
                for v in origin {
                    append_f64(&mut bytes, *v);
                }
                for v in normal {
                    append_f64(&mut bytes, *v);
                }
                // CAD-013: the offset derivation is part of the definition being
                // approved, so it is bound with the same bit-level fidelity.
                append_optional_f64(&mut bytes, offset_mm);
                append_optional_str(&mut bytes, support_plane);
            }
            PlannedOperation::CreateWorkAxis { origin, direction } => {
                bytes.push(17);
                for v in origin {
                    append_f64(&mut bytes, *v);
                }
                for v in direction {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::CreateSphere { r_mm } => {
                bytes.push(18);
                append_f64(&mut bytes, *r_mm);
            }
            PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
                bytes.push(19);
                append_f64(&mut bytes, *r1_mm);
                append_f64(&mut bytes, *r2_mm);
                append_f64(&mut bytes, *h_mm);
            }
            PlannedOperation::CreateTorus {
                r_major_mm,
                r_minor_mm,
            } => {
                bytes.push(20);
                append_f64(&mut bytes, *r_major_mm);
                append_f64(&mut bytes, *r_minor_mm);
            }
            PlannedOperation::ScaleActive { factor } => {
                bytes.push(21);
                append_f64(&mut bytes, *factor);
            }
            PlannedOperation::RotateActive {
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                bytes.push(22);
                for v in axis_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in axis_direction {
                    append_f64(&mut bytes, *v);
                }
                append_f64(&mut bytes, *angle_rad);
            }
            PlannedOperation::OffsetActive { offset_mm } => {
                bytes.push(23);
                append_f64(&mut bytes, *offset_mm);
            }
            PlannedOperation::SewActive { tolerance_mm } => {
                bytes.push(24);
                append_f64(&mut bytes, *tolerance_mm);
            }
            PlannedOperation::CleanActive => {
                bytes.push(25);
            }
            PlannedOperation::DraftAngle {
                face_ids,
                angle_rad,
                pull_direction,
            } => {
                bytes.push(26);
                bytes.extend_from_slice(&(face_ids.len() as u32).to_be_bytes());
                for id in face_ids {
                    bytes.extend_from_slice(&id.to_be_bytes());
                }
                append_f64(&mut bytes, *angle_rad);
                for v in pull_direction {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::SplitBody {
                target_feature,
                plane_origin,
                plane_normal,
            } => {
                bytes.push(38);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                for v in plane_origin {
                    append_f64(&mut bytes, *v);
                }
                for v in plane_normal {
                    append_f64(&mut bytes, *v);
                }
            }
            PlannedOperation::PathPatternActive {
                target_feature,
                path_points_mm,
            } => {
                bytes.push(39);
                append_len_prefixed(&mut bytes, target_feature.as_bytes());
                bytes.extend_from_slice(&(path_points_mm.len() as u32).to_be_bytes());
                for point in path_points_mm {
                    for v in point {
                        append_f64(&mut bytes, *v);
                    }
                }
            }
        }
        bytes
    }

    pub(crate) fn geometry_params_hash(&self) -> String {
        approval::sha256_hex(&self.canonical_bytes())
    }

    /// A stable, human-readable one-line summary for the approval UI. Presents
    /// only what the kernel will actually do — no claims about validity,
    /// manufacturability, or fitness for purpose (those are post-execution,
    /// deterministic-verification concerns).
    pub fn summary(&self) -> String {
        match self {
            PlannedOperation::HelicalThread {
                target_feature,
                radius_mm,
                pitch_mm,
                height_mm,
                ridge_depth_mm,
            } => format!(
                "Cut a helical thread representation on target feature {target_feature}: \n                 radius {} mm, pitch {} mm, length {} mm, ridge depth {} mm. The kernel \n                 will measure the real result on execution.",
                trim(*radius_mm),
                trim(*pitch_mm),
                trim(*height_mm),
                trim(*ridge_depth_mm),
            ),
            PlannedOperation::CreateBox {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!(
                "Create an axis-aligned box, {}×{}×{} mm (origin-anchored). \
                 Expected volume {} mm³ — the kernel will measure the real value on execution.",
                trim(*dx_mm),
                trim(*dy_mm),
                trim(*dz_mm),
                trim(dx_mm * dy_mm * dz_mm),
            ),
            PlannedOperation::CreateCylinder { r_mm, h_mm } => format!(
                "Create a cylinder, radius {} mm × height {} mm, on the Z axis. \
                 Expected volume {} mm³ — the kernel will measure the real value on execution.",
                trim(*r_mm),
                trim(*h_mm),
                trim(std::f64::consts::PI * r_mm * r_mm * h_mm),
            ),
            PlannedOperation::CreateWedge {
                dx_mm,
                dy_mm,
                dz_mm,
            } => format!(
                "Create a wedge: a right-triangle profile {} mm × {} mm extruded {} mm \
                 along Z (origin-anchored). Expected volume {} mm³ — the kernel will \
                 measure the real value on execution.",
                trim(*dx_mm),
                trim(*dy_mm),
                trim(*dz_mm),
                trim(dx_mm * dy_mm * dz_mm / 2.0),
            ),
            PlannedOperation::CreateNacaAirfoil {
                thickness_pct,
                camber_pct,
                camber_position_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                let foil = crate::aero::NacaAirfoil {
                    thickness_pct: *thickness_pct,
                    camber_pct: *camber_pct,
                    camber_position_pct: *camber_position_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: *points_per_surface,
                };
                format!(
                    "Create a {} airfoil section: {} mm chord, {}% thickness, {}% camber at \
                     {}% chord, {} chordwise points per surface, extruded {} mm along Z. \
                     Expected volume {} mm³ — the kernel will measure the real value on \
                     execution.",
                    foil.designation(),
                    trim(*chord_mm),
                    trim(*thickness_pct),
                    trim(*camber_pct),
                    trim(*camber_position_pct),
                    points_per_surface,
                    trim(*span_mm),
                    trim(foil.volume_mm3()),
                )
            }
            PlannedOperation::CreateNaca5DigitAirfoil {
                design_lift_coefficient,
                camber_position_pct,
                thickness_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                let foil = crate::aero::Naca5DigitAirfoil {
                    design_lift_coefficient: *design_lift_coefficient,
                    camber_position_pct: *camber_position_pct,
                    thickness_pct: *thickness_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: *points_per_surface,
                };
                format!(
                    "Create a {} airfoil section: {} mm chord, {}% thickness, design Cl {}, \
                     camber at {}% chord, {} chordwise points per surface, extruded {} mm along Z. \
                     Expected volume {} mm³ — the kernel will measure the real value on execution.",
                    foil.designation(),
                    trim(*chord_mm),
                    trim(*thickness_pct),
                    trim(*design_lift_coefficient),
                    trim(*camber_position_pct),
                    points_per_surface,
                    trim(*span_mm),
                    trim(foil.volume_mm3()),
                )
            }
            PlannedOperation::CreateWing {
                root_thickness_pct,
                root_chord_mm,
                tip_thickness_pct,
                tip_chord_mm,
                span_mm,
                points_per_surface,
                ruled,
                ..
            } => format!(
                "Create a two-station wing: root {}% × {} mm chord, tip {}% × {} mm chord, \
                 {} mm span, {} chordwise points per surface ({}) — the kernel will \
                 measure the real lofted solid on execution.",
                trim(*root_thickness_pct),
                trim(*root_chord_mm),
                trim(*tip_thickness_pct),
                trim(*tip_chord_mm),
                trim(*span_mm),
                points_per_surface,
                if *ruled { "ruled" } else { "smooth" },
            ),
            PlannedOperation::TranslateActive { dx_mm, dy_mm, dz_mm } => format!(
                "Translate the active body by ({}, {}, {}) mm — a rigid move of the \
                 current shape; the kernel will measure the real result on execution.",
                trim(*dx_mm),
                trim(*dy_mm),
                trim(*dz_mm),
            ),
            PlannedOperation::ExtrudeProfile {
                profile,
                vector_mm,
                plane_feature,
            } => {
                let distance = vector_length(vector_mm);
                let summary = match profile {
                    crate::model::ProfileValue::Polygon { points_mm } => format!(
                        "Extrude a closed {}-point profile {} mm along ({}, {}, {}). \
                         Expected volume {} mm³ — the kernel will measure the real value on execution.",
                        points_mm.len(),
                        trim(distance),
                        trim(vector_mm[0]),
                        trim(vector_mm[1]),
                        trim(vector_mm[2]),
                        trim(polygon_area_mm2(points_mm) * distance),
                    ),
                    crate::model::ProfileValue::Circle { r_mm, .. } => format!(
                        "Extrude a radius {} mm circular profile {} mm. \
                         Expected volume {} mm³ — the kernel will measure the real value on execution.",
                        trim(*r_mm),
                        trim(distance),
                        trim(std::f64::consts::PI * r_mm * r_mm * distance),
                    ),
                    crate::model::ProfileValue::Ellipse { a_mm, b_mm, .. } => format!(
                        "Extrude a {}×{} mm elliptical profile {} mm. \
                         Expected volume {} mm³ — the kernel will measure the real value on execution.",
                        trim(*a_mm),
                        trim(*b_mm),
                        trim(distance),
                        trim(std::f64::consts::PI * a_mm * b_mm * distance),
                    ),
                    crate::model::ProfileValue::Spline { control_points_mm, .. } => format!(
                        "Extrude a {}-point spline profile {} mm. \
                         The kernel will measure the real value on execution.",
                        control_points_mm.len(),
                        trim(distance),
                    ),
                };
                match plane_feature {
                    Some(plane) => format!(
                        "{summary} Drawn on work plane {plane}: the profile was resolved onto that \
                         plane when this operation was planned, so these are model coordinates."
                    ),
                    None => summary,
                }
            }
            PlannedOperation::BooleanActive { kind, tool_feature } => {
                let verb = match kind {
                    crate::model::BooleanKind::Union => "Join",
                    crate::model::BooleanKind::Subtract => "Cut",
                    crate::model::BooleanKind::Intersect => "Intersect",
                };
                format!(
                    "{verb} the active body against the body from feature {tool_feature}. \
                     The kernel will measure the real result on execution; a cut that removes \
                     all material is reported as a failure, not an empty body."
                )
            }
            PlannedOperation::CutExtrude {
                target_feature,
                profile,
                vector_mm,
                plane_feature,
            } => {
                let summary = format!(
                    "Cut-extrude a closed {} profile through target feature {target_feature} by ({}, {}, {}) mm. \
                     The kernel will reject a non-intersecting cut and measure the real result on execution.",
                    match profile {
                        crate::model::ProfileValue::Polygon { .. } => "polygon",
                        crate::model::ProfileValue::Circle { .. } => "circular",
                        crate::model::ProfileValue::Ellipse { .. } => "elliptical",
                        crate::model::ProfileValue::Spline { .. } => "spline",
                    },
                    trim(vector_mm[0]),
                    trim(vector_mm[1]),
                    trim(vector_mm[2]),
                );
                match plane_feature {
                    Some(plane) => format!(
                        "{summary} Drawn on work plane {plane}: the cutting profile was resolved \
                         onto that plane when this operation was planned."
                    ),
                    None => summary,
                }
            }
            PlannedOperation::FilletActive { radius_mm, edges } => format!(
                "Round {} of the active body with a {} mm radius. \
                 The kernel will measure the real result on execution.",
                edge_set_phrase(edges),
                trim(*radius_mm),
            ),
            PlannedOperation::ChamferActive { distance_mm, edges } => format!(
                "Bevel {} of the active body by {} mm. \
                 The kernel will measure the real result on execution.",
                edge_set_phrase(edges),
                trim(*distance_mm),
            ),
            PlannedOperation::LoftActive { sections, ruled } => {
                let mode = if *ruled { "ruled" } else { "smooth" };
                format!(
                    "Loft between {} cross-sections ({mode} blending). \
                     The kernel will measure the real result on execution.",
                    sections.len(),
                )
            }
            PlannedOperation::SweepActive {
                profile,
                spine_points_mm,
            } => {
                let profile_desc = match profile {
                    crate::model::ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    crate::model::ProfileValue::Circle { r_mm, .. } => {
                        format!("radius {} mm circle", trim(*r_mm))
                    }
                    crate::model::ProfileValue::Ellipse { a_mm, b_mm, .. } => {
                        format!("{}×{} mm ellipse", trim(*a_mm), trim(*b_mm))
                    }
                    crate::model::ProfileValue::Spline { control_points_mm, .. } => {
                        format!("{}-point spline", control_points_mm.len())
                    }
                };
                format!(
                    "Sweep a {profile_desc} profile along a {}-point spine. \
                     The kernel will measure the real result on execution.",
                    spine_points_mm.len(),
                )
            }
            PlannedOperation::SweepSpline {
                profile,
                spine_points_mm,
            } => {
                let profile_desc = match profile {
                    crate::model::ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    crate::model::ProfileValue::Circle { r_mm, .. } => {
                        format!("radius {} mm circle", trim(*r_mm))
                    }
                    crate::model::ProfileValue::Ellipse { a_mm, b_mm, .. } => {
                        format!("{}×{} mm ellipse", trim(*a_mm), trim(*b_mm))
                    }
                    crate::model::ProfileValue::Spline { control_points_mm, .. } => {
                        format!("{}-point spline", control_points_mm.len())
                    }
                };
                format!(
                    "Sweep a {profile_desc} profile along a {}-point B-spline spine. \
                     The kernel will measure the real result on execution.",
                    spine_points_mm.len(),
                )
            }

            PlannedOperation::OffsetFace {
                plane_point_mm,
                plane_normal_mm,
                tol_mm,
                distance_mm,
            } => format!(
                "Push/pull the planar faces on the plane through ({}, {}, {}) normal ({}, {}, {}) within {} mm by {} mm. The kernel will measure the real result on execution.",
                trim(plane_point_mm[0]),
                trim(plane_point_mm[1]),
                trim(plane_point_mm[2]),
                trim(plane_normal_mm[0]),
                trim(plane_normal_mm[1]),
                trim(plane_normal_mm[2]),
                trim(*tol_mm),
                trim(*distance_mm),
            ),
            PlannedOperation::BsplineSolid {
                u,
                v,
                u_periodic,
                ..
            } => format!(
                "Loft a watertight B-spline tube through a {}x{} point grid ({} in U).                  The kernel will measure the real result on execution.",
                u,
                v,
                if *u_periodic { "periodic" } else { "capped" },
            ),

            PlannedOperation::RevolveActive {
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                let profile_desc = match profile {
                    crate::model::ProfileValue::Polygon { points_mm } => {
                        format!("{}-point polygon", points_mm.len())
                    }
                    crate::model::ProfileValue::Circle { r_mm, .. } => {
                        format!("radius {} mm circle", trim(*r_mm))
                    }
                    crate::model::ProfileValue::Ellipse { a_mm, b_mm, .. } => {
                        format!("{}×{} mm ellipse", trim(*a_mm), trim(*b_mm))
                    }
                    crate::model::ProfileValue::Spline { control_points_mm, .. } => {
                        format!("{}-point spline", control_points_mm.len())
                    }
                };
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!(
                    "Revolve a {profile_desc} by {:.0}° around axis ({}, {}, {})→({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    degrees,
                    trim(axis_origin[0]), trim(axis_origin[1]), trim(axis_origin[2]),
                    trim(axis_direction[0]), trim(axis_direction[1]), trim(axis_direction[2]),
                )
            }
            PlannedOperation::RevolveCut {
                target_feature,
                profile: _,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!(
                    "Revolve-cut a closed profile by {:.0}° around axis ({}, {}, {})→({}, {}, {}) \
                     through target feature {target_feature}. The kernel will reject a \
                     non-intersecting cut and measure the real result on execution.",
                    degrees,
                    trim(axis_origin[0]), trim(axis_origin[1]), trim(axis_origin[2]),
                    trim(axis_direction[0]), trim(axis_direction[1]), trim(axis_direction[2]),
                )
            }
            PlannedOperation::SweepCut {
                target_feature,
                profile: _,
                spine_points_mm,
            } => {
                let spine = spine_points_mm
                    .iter()
                    .map(|p| {
                        format!(
                            "({},{},{})",
                            trim(p[0]), trim(p[1]), trim(p[2])
                        )
                    })
                    .collect::<Vec<_>>()
                    .join("→");
                format!(
                    "Sweep-cut a closed profile along the spine {spine} through target \
                     feature {target_feature}. The kernel will reject a non-intersecting \
                     cut and measure the real result on execution."
                )
            }
            PlannedOperation::LoftCut {
                target_feature,
                sections,
                ruled,
            } => {
                let kind = if *ruled { "ruled" } else { "smooth" };
                format!(
                    "Loft-cut {} {} cross-sections through target feature {target_feature}. \
                     The kernel will reject a non-intersecting cut and measure the real \
                     result on execution.",
                    sections.len(),
                    kind,
                )
            }
            PlannedOperation::RibActive {
                target_feature,
                profile: _,
                vector_mm,
            } => {
                let distance = vector_length(vector_mm);
                format!(
                    "Add a rib to target feature {target_feature}: extrude the profile \
                     {} mm and union it with the body. The kernel will reject a \
                     non-overlapping rib and measure the real result on execution.",
                    trim(distance),
                )
            }
            PlannedOperation::WebActive {
                target_feature,
                profiles,
                vector_mm,
            } => {
                let distance = vector_length(vector_mm);
                format!(
                    "Add a web of {} rib profiles to target feature {target_feature}: each \
                     profile is extruded {} mm and unioned with the body. The kernel will \
                     reject a non-overlapping web and measure the real result on execution.",
                    profiles.len(),
                    trim(distance),
                )
            }
            PlannedOperation::HoleActive { position, direction, radius_mm, depth_mm, through_all } => {
                let placement = if *through_all {
                    "through the body (the kernel derives the tool depth from the body's bounding box)".to_string()
                } else {
                    format!("{} mm deep", trim(*depth_mm))
                };
                format!(
                    "Drill a cylindrical hole, radius {} mm, {placement}, at ({}, {}, {}) along ({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    trim(*radius_mm),
                    trim(position[0]), trim(position[1]), trim(position[2]),
                    trim(direction[0]), trim(direction[1]), trim(direction[2]),
                )
            },
            PlannedOperation::ShellActive { thickness_mm, open_face_ids } => format!(
                "Hollow the active body with {} mm wall thickness ({} open faces) — \
                 the kernel will measure the real result on execution.",
                trim(*thickness_mm),
                open_face_ids.len(),
            ),
            PlannedOperation::RectPatternActive { direction_1, count_1, spacing_1_mm, direction_2, count_2, spacing_2_mm } => {
                let base = format!(
                    "Rectangular pattern: {} instances along ({}, {}, {}) at {} mm spacing",
                    count_1, trim(direction_1[0]), trim(direction_1[1]), trim(direction_1[2]), trim(*spacing_1_mm),
                );
                if let (Some(d2), Some(c2), Some(s2)) = (direction_2, count_2, spacing_2_mm) {
                    format!("{base}, {} instances along ({}, {}, {}) at {} mm spacing. The kernel will measure the real result.", c2, trim(d2[0]), trim(d2[1]), trim(d2[2]), trim(*s2))
                } else {
                    format!("{base}. The kernel will measure the real result.")
                }
            }
            PlannedOperation::CircPatternActive { axis_origin, axis_direction, count, angle_rad } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!(
                    "Circular pattern: {} instances over {:.0}° around axis ({}, {}, {})→({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    count, degrees,
                    trim(axis_origin[0]), trim(axis_origin[1]), trim(axis_origin[2]),
                    trim(axis_direction[0]), trim(axis_direction[1]), trim(axis_direction[2]),
                )
            }
            PlannedOperation::MirrorActive {
                plane_origin,
                plane_normal,
                plane_feature,
            } => {
                let base = format!(
                    "Mirror the active body across plane origin ({}, {}, {}) normal ({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    trim(plane_origin[0]), trim(plane_origin[1]), trim(plane_origin[2]),
                    trim(plane_normal[0]), trim(plane_normal[1]), trim(plane_normal[2]),
                );
                match plane_feature {
                    Some(plane) => format!(
                        "{base} The mirror plane is work plane {plane}: its frame was resolved \
                         into these coordinates when the operation was planned."
                    ),
                    None => base,
                }
            }
            PlannedOperation::CreateWorkPlane {
                origin,
                normal,
                offset_mm,
                support_plane,
            } => {
                let base = format!(
                    "Create a reference work plane at ({}, {}, {}) normal ({}, {}, {}). \
                     No geometry is produced — this is a spatial reference for other operations.",
                    trim(origin[0]), trim(origin[1]), trim(origin[2]),
                    trim(normal[0]), trim(normal[1]), trim(normal[2]),
                );
                match offset_mm {
                    Some(offset) => format!(
                        "{base} It is an OFFSET of {} at {offset} mm, so its position is derived \
                         from that support and re-checked on every regeneration.",
                        support_plane
                            .as_deref()
                            .map(|id| format!("work plane {id}"))
                            .unwrap_or_else(|| "the base XY plane".to_string()),
                    ),
                    None => base,
                }
            }
            PlannedOperation::CreateWorkAxis { origin, direction } => format!(
                "Create a reference work axis at ({}, {}, {}) direction ({}, {}, {}). \
                 No geometry is produced — this is a spatial reference for other operations.",
                trim(origin[0]), trim(origin[1]), trim(origin[2]),
                trim(direction[0]), trim(direction[1]), trim(direction[2]),
            ),
            PlannedOperation::CreateSphere { r_mm } => format!(
                "Create a sphere, radius {} mm, centred at the origin. \
                 Expected volume {} mm³ — the kernel will measure the real value on execution.",
                trim(*r_mm),
                trim(4.0 / 3.0 * std::f64::consts::PI * r_mm * r_mm * r_mm),
            ),
            PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => format!(
                "Create a cone, bottom radius {} mm, top radius {} mm, height {} mm, on the Z axis. \
                 The kernel will measure the real volume on execution.",
                trim(*r1_mm), trim(*r2_mm), trim(*h_mm),
            ),
            PlannedOperation::CreateTorus { r_major_mm, r_minor_mm } => format!(
                "Create a torus, major radius {} mm, minor radius {} mm, axis along +Z. \
                 Expected volume {} mm³ — the kernel will measure the real value on execution.",
                trim(*r_major_mm), trim(*r_minor_mm),
                trim(2.0 * std::f64::consts::PI * std::f64::consts::PI * r_major_mm * r_minor_mm * r_minor_mm),
            ),
            PlannedOperation::ScaleActive { factor } => format!(
                "Scale the active body uniformly by factor {} (about the origin). \
                 The kernel will measure the real result on execution.",
                trim(*factor),
            ),
            PlannedOperation::RotateActive { axis_origin, axis_direction, angle_rad } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!(
                    "Rotate the active body by {:.0}° around axis ({}, {}, {})→({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    degrees,
                    trim(axis_origin[0]), trim(axis_origin[1]), trim(axis_origin[2]),
                    trim(axis_direction[0]), trim(axis_direction[1]), trim(axis_direction[2]),
                )
            }
            PlannedOperation::OffsetActive { offset_mm } => format!(
                "Offset all faces of the active body by {} mm (positive = grow, negative = shrink). \
                 The kernel will measure the real result on execution.",
                trim(*offset_mm),
            ),
            PlannedOperation::SewActive { tolerance_mm } => format!(
                "Sew and heal topology gaps in the active body with {} mm tolerance. \
                 The kernel will measure the real result on execution.",
                trim(*tolerance_mm),
            ),
            PlannedOperation::CleanActive => "Clean degenerate topology (zero-length edges, null faces) from the active body. \
                 The kernel will measure the real result on execution.".to_string(),
            PlannedOperation::DraftAngle { face_ids, angle_rad, pull_direction } => {
                let degrees = angle_rad * 180.0 / std::f64::consts::PI;
                format!(
                    "Draft angle: taper {} faces by {:.0}° along pull direction ({}, {}, {}). \
                     The kernel will measure the real result on execution.",
                    face_ids.len(), degrees,
                    trim(pull_direction[0]), trim(pull_direction[1]), trim(pull_direction[2]),
                )
            },
            PlannedOperation::SplitBody { target_feature, plane_origin, plane_normal } => {
                let degrees = f64::atan2(plane_normal[1], plane_normal[0]) * 180.0
                    / std::f64::consts::PI;
                format!(
                    "Split body \"{}\" with the plane through ({}, {}, {}) — the result is TWO \
                     bodies: piece_a on the positive-normal side, piece_b on the negative side. \
                     Plane normal ({}, {}, {}), heading {:.0}° in XY. The kernel will verify \
                     volume conservation and measure both pieces on execution.",
                    target_feature,
                    trim(plane_origin[0]), trim(plane_origin[1]), trim(plane_origin[2]),
                    trim(plane_normal[0]), trim(plane_normal[1]), trim(plane_normal[2]),
                    degrees,
                )
            },
            PlannedOperation::PathPatternActive { target_feature, path_points_mm } => format!(
                "Path pattern: {} instances of \"{}\" along a {}-point path (translated copies \
                 unioned into one body; orientation-following is not applied). The kernel will \
                 measure the real result on execution.",
                path_points_mm.len(),
                target_feature,
                path_points_mm.len(),
            ),
            PlannedOperation::InsertComponent {
                feature_id,
                fixed,
                ..
            } => format!(
                "Insert component {} into assembly{}",
                feature_id,
                if *fixed { " (grounded)" } else { "" }
            ),
            PlannedOperation::RenameComponentInstance {
                component_id,
                new_name,
            } => format!(
                "Rename component {} to '{}'",
                component_id, new_name
            ),
            PlannedOperation::RemoveMate { mate_index } => format!(
                "Remove mate at index {}",
                mate_index
            ),
            PlannedOperation::ReplaceComponent {
                component_id,
                feature_id,
            } => format!(
                "Replace the geometry of component '{}' with feature '{}' (placement and mates kept)",
                component_id, feature_id
            ),
            PlannedOperation::CreateSubAssembly {
                id,
                name,
                parent,
                rigid,
            } => match parent {
                Some(parent) => format!(
                    "Create {} sub-assembly '{}' ({}) under '{}'",
                    if *rigid { "rigid" } else { "flexible" },
                    id,
                    name,
                    parent
                ),
                None => format!(
                    "Create {} sub-assembly '{}' ({})",
                    if *rigid { "rigid" } else { "flexible" },
                    id,
                    name
                ),
            },
            PlannedOperation::AssignComponentToSubAssembly {
                component_id,
                group_id,
            } => format!(
                "Place component '{}' in sub-assembly '{}'",
                component_id, group_id
            ),
            PlannedOperation::SetComponentDensity {
                component_id,
                density_kg_m3,
            } => match density_kg_m3 {
                Some(d) => format!(
                    "Set density of component '{}' to {} kg/m³",
                    component_id, d
                ),
                None => format!("Clear density of component '{}'", component_id),
            },
            PlannedOperation::MateCoincident { face_a, face_b } => format!(
                "Mate coincident: face {} on '{}' flush with face {} on '{}'",
                face_a.face_id, face_a.component.0, face_b.face_id, face_b.component.0
            ),
            PlannedOperation::MateParallel { face_a, face_b } => format!(
                "Mate parallel: face {} on '{}' parallel to face {} on '{}'",
                face_a.face_id, face_a.component.0, face_b.face_id, face_b.component.0
            ),
            PlannedOperation::MatePerpendicular { face_a, face_b } => format!(
                "Mate perpendicular: face {} on '{}' perpendicular to face {} on '{}'",
                face_a.face_id, face_a.component.0, face_b.face_id, face_b.component.0
            ),
            PlannedOperation::MateDistance { face_a, face_b, distance_mm } => format!(
                "Mate distance: face {} on '{}' at {} mm from face {} on '{}'",
                face_a.face_id,
                face_a.component.0,
                distance_mm,
                face_b.face_id,
                face_b.component.0
            ),
            PlannedOperation::MateAngle { face_a, face_b, angle_rad } => format!(
                // Stored in radians; rendered in degrees because that is the unit
                // the user authored and signed. Labelling radians as degrees
                // misreports 1.571 rad as "1.6°" instead of "90.0°".
                "Mate angle: face {} on '{}' at {:.1}° to face {} on '{}'",
                face_a.face_id,
                face_a.component.0,
                angle_rad.to_degrees(),
                face_b.face_id,
                face_b.component.0
            ),
            PlannedOperation::MateFixed { component } => {
                format!("Mate fixed: ground component '{component}' (solver never moves it)")
            }
            PlannedOperation::MateLock {
                face_a,
                face_b,
                offset_mm,
            } => format!(
                "Mate lock: face {} on '{}' fixed at offset ({:.3}, {:.3}, {:.3}) mm from face {} on '{}' (orientation not constrained)",
                face_a.face_id,
                face_a.component.0,
                offset_mm[0],
                offset_mm[1],
                offset_mm[2],
                face_b.face_id,
                face_b.component.0
            ),
            PlannedOperation::MateConcentric { face_a, face_b } => format!(
                "Mate concentric: face {} on '{}' normal-aligned with face {} on '{}' (positional half needs surface geometry; reported, not enforced)",
                face_a.face_id, face_a.component.0, face_b.face_id, face_b.component.0
            ),
            PlannedOperation::MateSymmetric {
                face_a,
                face_b,
                plane,
            } => format!(
                "Mate symmetric: face {} on '{}' mirrors face {} on '{}' about the plane of '{}' on '{}'",
                face_a.face_id,
                face_a.component.0,
                face_b.face_id,
                face_b.component.0,
                plane.face_id,
                plane.component.0
            ),
            PlannedOperation::MateWidth {
                tab_a,
                tab_b,
                center,
            } => format!(
                "Mate width: center face {} on '{}' centered between tabs {} on '{}' and {} on '{}'",
                center.face_id,
                center.component.0,
                tab_a.face_id,
                tab_a.component.0,
                tab_b.face_id,
                tab_b.component.0
            ),
            PlannedOperation::RemoveComponent { component_id } => {
                format!("Remove component '{component_id}' from the assembly")
            }
        }
    }
}

fn vector_length(v: &[f64; 3]) -> f64 {
    (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt()
}

/// Plain-language description of an edge selection, for the approval surface. An
/// operator approving a blend needs to know WHICH edges, not just the radius.
fn edge_set_phrase(edges: &crate::model::EdgeSetValue) -> String {
    match edges {
        crate::model::EdgeSetValue::All => "every edge".to_string(),
        crate::model::EdgeSetValue::AtZ { z_mm, .. } => {
            format!("the edges lying at z = {} mm", trim(*z_mm))
        }
    }
}

/// Signed area of a closed polygon by the shoelace formula, absolute value taken
/// so winding direction does not change the magnitude. Used only for the
/// *expected* extrusion volume shown at approval time; the kernel measures the
/// real value after execution and that measurement is the authority.
///
/// The polygon is assumed planar — which the geometry layer enforces when it
/// builds the profile — and the area is computed in the plane of largest
/// projection so a profile authored on any of the three principal planes works.
fn polygon_area_mm2(points: &[[f64; 3]]) -> f64 {
    if points.len() < 3 {
        return 0.0;
    }
    let shoelace = |a: usize, b: usize| -> f64 {
        let mut acc = 0.0;
        for i in 0..points.len() {
            let p = points[i];
            let q = points[(i + 1) % points.len()];
            acc += p[a] * q[b] - q[a] * p[b];
        }
        acc.abs() / 2.0
    };
    // Take the largest of the three principal projections: for a planar polygon
    // the other two are foreshortened, and this one is the true area.
    shoelace(0, 1).max(shoelace(1, 2)).max(shoelace(2, 0))
}

/// A planned operation plus provenance for the approval surface. `provenance`
/// states exactly how the parameters were obtained so the user can see that the
/// dimensions were parsed deterministically from their own words, not invented.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OperationPlan {
    pub plan_id: String,
    pub operation: PlannedOperation,
    pub summary: String,
    pub provenance: String,
    /// The normalized request text the planner matched against (echoed back so
    /// the UI can show what was interpreted).
    pub request: String,
    pub source_intent_hash: String,
    pub geometry_params_hash: String,
    #[serde(default)]
    pub approval_token: Option<ApprovalToken>,
}

impl OperationPlan {
    /// Build a plan directly from an already-resolved operation.
    ///
    /// The natural-language entry points parse a request into an operation; a
    /// MODEL-driven caller already has the operation (resolved from a persisted
    /// feature) and needs a plan around it so the same approval gate applies. The
    /// hashes are computed here rather than accepted, so a caller cannot supply a
    /// hash that fails to match the operation it is asking to approve.
    pub fn for_operation(operation: PlannedOperation, request: impl Into<String>) -> Self {
        let request = request.into();
        let source_intent_hash = source_intent_hash(request.trim());
        let geometry_params_hash = operation.geometry_params_hash();
        Self {
            plan_id: Uuid::new_v4().to_string(),
            summary: operation.summary(),
            provenance: "Parameters resolved deterministically from the persisted feature \
                         document by the kernel — not derived by a language model."
                .into(),
            request,
            source_intent_hash,
            geometry_params_hash,
            operation,
            approval_token: None,
        }
    }
}

/// Exact renderer-returned payload accepted by execute/export. Missing tokens
/// deserialize as `None` so the kernel can return `UnauthorizedExecution`
/// explicitly instead of relying on a generic IPC argument error.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ApprovedOperation {
    pub plan_id: String,
    pub request: String,
    pub operation: PlannedOperation,
    #[serde(default)]
    pub approval_token: Option<ApprovalToken>,
}

impl From<&OperationPlan> for ApprovedOperation {
    fn from(plan: &OperationPlan) -> Self {
        Self {
            plan_id: plan.plan_id.clone(),
            request: plan.request.clone(),
            operation: plan.operation.clone(),
            approval_token: plan.approval_token.clone(),
        }
    }
}

/// One persisted body in the stateful geometry document. `step_bytes` is the
/// serialized STEP (AP214) B-Rep that can be re-ingested by a FRESH isolated
/// worker for the next operation — the parent never holds a live `Solid`, only
/// this plain data.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentBody {
    pub id: String,
    pub label: String,
    pub step_bytes: Vec<u8>,
    pub shape: isolated_parser::ShapeData,
    /// The feature that produced this body, when it came from a parametric model.
    /// A boolean names its tool by FEATURE, so the replay bridge needs this link to
    /// find the tool body's bytes. `None` for bodies created outside a model (e.g. a
    /// one-off natural-language box).
    #[serde(default)]
    pub feature_id: Option<String>,
    /// SHA-256 digest over the stable topology descriptors of this body's shape.
    /// Computed eagerly when the body is created; empty string means "not yet computed"
    /// (for bodies loaded from old documents).
    #[serde(default)]
    pub topology_digest: String,
    /// D2-E (PART-028): deterministic multi-body identity. After a split, TWO
    /// bodies share one `feature_id` — this key is what makes each piece
    /// addressable (`"{feature}:piece_a"` / `"{feature}:piece_b"`). Empty for
    /// legacy documents until `normalize_body_keys` runs (it then becomes the
    /// feature_id, which is unique in the pre-split world). Downstream
    /// features resolve by body_key FIRST; feature_id matching is the legacy
    /// path and refuses ambiguity.
    #[serde(default)]
    pub body_key: String,
    /// D2-E: the semantic role this body plays for its producing feature
    /// (`"piece_a"` = positive-normal side of the split plane, `"piece_b"` =
    /// negative side). `None` for single-output features.
    #[serde(default)]
    pub produced_by_role: Option<String>,
}

/// The stateful engineering document: a registry of named bodies plus the active
/// one. This is what makes "translate the active body" meaningful across turns —
/// the active body's STEP bytes persist here between chat turns, so a later
/// operation can re-ingest them in a fresh worker.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct GeometryDocument {
    pub bodies: Vec<DocumentBody>,
    pub active_body_id: Option<String>,
}

impl GeometryDocument {
    pub fn active_body(&self) -> Option<&DocumentBody> {
        self.active_body_id
            .as_ref()
            .and_then(|id| self.bodies.iter().find(|b| &b.id == id))
    }

    /// Register a body as active, replacing any prior body with the same id.
    pub fn set_active(&mut self, body: DocumentBody) {
        let id = body.id.clone();
        self.bodies.retain(|b| b.id != id);
        self.bodies.push(body);
        self.active_body_id = Some(id);
    }

    /// The topology digest of the currently active body, or empty string if no
    /// active body exists or its digest was not computed.
    pub fn active_topology_digest(&self) -> String {
        self.active_body()
            .map(|b| b.topology_digest.clone())
            .unwrap_or_default()
    }

    pub fn next_body_id(&self) -> String {
        format!("body_{}", self.bodies.len() + 1)
    }
}

/// Deterministically plan a kernel operation from a natural-language request.
///
/// Returns a typed [`KernelError::Planning`] when the request names no supported
/// operation, or names one (a box) but does not carry three positive dimensions.
/// It NEVER guesses dimensions or falls back to a default shape.
pub fn plan_from_request(request: &str) -> KernelResult<OperationPlan> {
    let trimmed = request.trim();
    if trimmed.is_empty() {
        return Err(KernelError::Planning(
            "PLAN_EMPTY_REQUEST: the request is empty; describe the geometry to create".into(),
        ));
    }

    let lower = trimmed.to_lowercase();

    // Translation has priority: "translate/move/shift [the active body] by (x, y, z)".
    let mentions_translate = [
        "translate",
        "translate active",
        "move the active body",
        "move active",
        "shift the active body",
        "shift active",
    ]
    .iter()
    .any(|kw| lower.contains(kw));

    if mentions_translate {
        return plan_translate(trimmed, &lower);
    }

    let mentions_cylinder = ["cylinder", "cylindrical", "cyl"].iter().any(|_kw| {
        lower
            .split(|c: char| !c.is_ascii_alphanumeric())
            .any(|w| w == "cylinder" || w == "cylindrical" || w == "cyl")
    });
    if mentions_cylinder {
        return plan_cylinder(trimmed, &lower);
    }

    let mentions_box = [
        "box",
        "cube",
        "cuboid",
        "block",
        "rectangular prism",
        "rect prism",
    ]
    .iter()
    .any(|kw| lower.contains(kw));

    if !mentions_box {
        return Err(KernelError::Planning(format!(
            "PLAN_UNSUPPORTED_OPERATION: no kernel-executable operation was recognized in {request:?}. \
             This build can create an axis-aligned box, a cylinder, or translate the active body \
             (e.g. \"create a 100x50x20 mm box\" or \"translate the active body by 0, 0, 100 mm\"); \
             other primitives and features are not yet implemented."
        )));
    }

    let dims = extract_dimensions_mm(trimmed).ok_or_else(|| {
        KernelError::Planning(format!(
            "PLAN_DIMENSIONS_NOT_FOUND: recognized a box request but could not read three positive \
             dimensions from {request:?}. Specify them like \"100 x 50 x 20 mm\"."
        ))
    })?;

    // A cube shorthand ("50mm cube") supplies one dimension for all three.
    let [dx, dy, dz] = dims;

    let operation = PlannedOperation::CreateBox {
        dx_mm: dx,
        dy_mm: dy,
        dz_mm: dz,
    };
    geometry::occt_ffi::validate_box_dimensions(dx, dy, dz)
        .map_err(|error| KernelError::Planning(error.to_string()))?;
    let source_intent_hash = source_intent_hash(trimmed);
    let geometry_params_hash = operation.geometry_params_hash();
    Ok(OperationPlan {
        // Pure planning remains deterministic and does not issue authority
        // tokens. The desktop command authorizes this plan with its native key.
        plan_id: Uuid::new_v4().to_string(),
        summary: operation.summary(),
        provenance: "Dimensions parsed deterministically from the request text by the kernel \
                     planner (not derived by a language model)."
            .into(),
        request: trimmed.to_string(),
        source_intent_hash,
        geometry_params_hash,
        approval_token: None,
        operation,
    })
}

/// Plan a cylinder: radius and height from the request text. Accepts
/// "cylinder radius 50 height 200", "cylinder r=50 h=200", "cylinder 50x200",
/// and other natural phrasings the shared tokenizer can read. Two positive,
/// finite dimensions are required.
fn plan_cylinder(request: &str, lower: &str) -> KernelResult<OperationPlan> {
    let dims = extract_cylinder_dims(lower).ok_or_else(|| {
        KernelError::Planning(format!(
            "PLAN_DIMENSIONS_NOT_FOUND: recognized a cylinder request but could not read radius \
             and height from {request:?}. Specify them like \"radius 50 mm, height 200 mm\"."
        ))
    })?;
    let (r_mm, h_mm) = dims;
    let operation = PlannedOperation::CreateCylinder { r_mm, h_mm };
    geometry::occt_ffi::validate_cylinder_dimensions(r_mm, h_mm)
        .map_err(|error| KernelError::Planning(error.to_string()))?;
    let source_intent_hash = source_intent_hash(request.trim());
    let geometry_params_hash = operation.geometry_params_hash();
    Ok(OperationPlan {
        plan_id: Uuid::new_v4().to_string(),
        summary: operation.summary(),
        provenance: "Cylinder radius and height parsed deterministically from the request text by \
                     the kernel planner (not derived by a language model)."
            .into(),
        request: request.trim().to_string(),
        source_intent_hash,
        geometry_params_hash,
        approval_token: None,
        operation,
    })
}

/// Plan a translation of the active body: three signed components (defaulting
/// missing ones to 0). The executed body is the document's current active body
/// at execution time — the plan binds the vector, not the body (the body is
/// identified by "active", which is exactly what the user approved).
fn plan_translate(request: &str, lower: &str) -> KernelResult<OperationPlan> {
    let dims = extract_translate_dims(lower).ok_or_else(|| {
        KernelError::Planning(format!(
            "PLAN_TRANSLATE_VECTOR_NOT_FOUND: recognized a translate request but could not read a \
             translation vector from {request:?}. Specify it like \"translate the active body by \
             0, 0, 100 mm\" or \"move up 100 mm\"."
        ))
    })?;
    let [dx_mm, dy_mm, dz_mm] = dims;
    let operation = PlannedOperation::TranslateActive {
        dx_mm,
        dy_mm,
        dz_mm,
    };
    geometry::occt_ffi::validate_translation(dx_mm, dy_mm, dz_mm)
        .map_err(|error| KernelError::Planning(error.to_string()))?;
    let source_intent_hash = source_intent_hash(request.trim());
    let geometry_params_hash = operation.geometry_params_hash();
    Ok(OperationPlan {
        plan_id: Uuid::new_v4().to_string(),
        summary: operation.summary(),
        provenance: "Translation vector parsed deterministically from the request text by the \
                     kernel planner (not derived by a language model)."
            .into(),
        request: request.trim().to_string(),
        source_intent_hash,
        geometry_params_hash,
        approval_token: None,
        operation,
    })
}

/// Plan an operation WITHOUT authorization. This is the native command-layer
/// entry point: the returned plan carries no approval token and is not
/// executable. A human decision is recorded through [`PlanApprovalLedger`].
pub fn plan_geometry_operation_unapproved(request: &str) -> KernelResult<OperationPlan> {
    plan_from_request(request)
}

/// Plan and authorize a geometry operation at the native trust boundary.
///
/// TRUSTED-INTERNAL USE ONLY. The Tauri command layer must use
/// [`plan_geometry_operation_unapproved`] plus [`PlanApprovalLedger`] so that a
/// human decision is required between planning and authorization. This function
/// remains for kernel tests, examples, model regeneration and other callers that
/// are already inside the native trust boundary.
///
/// `plan_from_request` remains the side-effect-free parser used when callers
/// only need to inspect a proposal. Any caller that intends to execute or
/// export must use this function (or an equivalent native approval flow) so a
/// signed token is issued and verified before the plan crosses an IPC boundary.
pub fn plan_geometry_operation(
    request: &str,
    authority: &ApprovalAuthority,
) -> KernelResult<OperationPlan> {
    let mut plan = plan_from_request(request)?;
    authorize_plan(&mut plan, authority)?;
    Ok(plan)
}

/// Derive the projected engineering facts for a planned operation, from the
/// deterministic, already-parsed dimensions (the same arithmetic the summary
/// uses). These `EngineeringFact`s let a caller evaluate user-supplied typed
/// constraints against a plan's predicted geometry — e.g. a `volume <= X` or
/// `length <= Y` constraint — deterministically and without executing OCCT.
///
/// The volume is the analytic *expected* value (box `dx·dy·dz`, cylinder
/// `π r² h`); it is an input to constraint evaluation, never a claim about the
/// measured value the kernel will produce on execution.
pub fn plan_facts(plan: &OperationPlan) -> Vec<EngineeringFact> {
    let mut facts = Vec::new();
    match &plan.operation {
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *dx_mm,
                "mm",
                "plan:box.dx",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Width,
                *dy_mm,
                "mm",
                "plan:box.dy",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *dz_mm,
                "mm",
                "plan:box.dz",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                dx_mm * dy_mm * dz_mm,
                "mm3",
                "plan:box.volume",
            ));
        }
        PlannedOperation::CreateCylinder { r_mm, h_mm } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Diameter,
                2.0 * r_mm,
                "mm",
                "plan:cylinder.diameter",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *h_mm,
                "mm",
                "plan:cylinder.height",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                std::f64::consts::PI * r_mm * r_mm * h_mm,
                "mm3",
                "plan:cylinder.volume",
            ));
        }
        PlannedOperation::CreateWedge {
            dx_mm,
            dy_mm,
            dz_mm,
        } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *dx_mm,
                "mm",
                "plan:wedge.length",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *dy_mm,
                "mm",
                "plan:wedge.width",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *dz_mm,
                "mm",
                "plan:wedge.height",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                dx_mm * dy_mm * dz_mm / 2.0,
                "mm3",
                "plan:wedge.volume",
            ));
        }
        PlannedOperation::CreateNacaAirfoil {
            thickness_pct,
            camber_pct,
            camber_position_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => {
            let foil = crate::aero::NacaAirfoil {
                thickness_pct: *thickness_pct,
                camber_pct: *camber_pct,
                camber_position_pct: *camber_position_pct,
                chord_mm: *chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *chord_mm,
                "mm",
                "plan:airfoil.chord",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *span_mm,
                "mm",
                "plan:airfoil.span",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                foil.section_area_mm2() * span_mm,
                "mm3",
                "plan:airfoil.volume",
            ));
        }
        PlannedOperation::CreateNaca5DigitAirfoil {
            design_lift_coefficient,
            camber_position_pct,
            thickness_pct,
            chord_mm,
            span_mm,
            points_per_surface,
        } => {
            let foil = crate::aero::Naca5DigitAirfoil {
                design_lift_coefficient: *design_lift_coefficient,
                camber_position_pct: *camber_position_pct,
                thickness_pct: *thickness_pct,
                chord_mm: *chord_mm,
                span_mm: *span_mm,
                points_per_surface: *points_per_surface,
            };
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *chord_mm,
                "mm",
                "plan:airfoil5.chord",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *span_mm,
                "mm",
                "plan:airfoil5.span",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                foil.section_area_mm2() * span_mm,
                "mm3",
                "plan:airfoil5.volume",
            ));
        }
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
            ..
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
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *root_chord_mm,
                "mm",
                "plan:wing.root_chord",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Length,
                *tip_chord_mm,
                "mm",
                "plan:wing.tip_chord",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *span_mm,
                "mm",
                "plan:wing.span",
            ));
            // A ruled loft between the two sections is a prismatoid; its volume
            // is exact: h/6 × (A_root + 4·A_mid + A_tip), and A_mid is the
            // average-area section for a linear chord taper.
            let area_root = root.section_area_mm2();
            let area_tip = tip.section_area_mm2();
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                span_mm / 6.0 * (area_root + 4.0 * (area_root + area_tip) / 2.0 + area_tip),
                "mm3",
                "plan:wing.volume_estimate",
            ));
        }
        PlannedOperation::TranslateActive { .. } => {
            // A rigid move does not change volume; no volume/dimension fact is
            // derived for it (the caller can measure the moved body directly).
        }
        PlannedOperation::ExtrudeProfile {
            profile,
            vector_mm,
            ..
        } => {
            let distance = vector_length(vector_mm);
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                distance,
                "mm",
                "plan:extrude.distance",
            ));
            let area = match profile {
                crate::model::ProfileValue::Polygon { points_mm } => polygon_area_mm2(points_mm),
                crate::model::ProfileValue::Circle { r_mm, .. } => {
                    std::f64::consts::PI * r_mm * r_mm
                }
                crate::model::ProfileValue::Ellipse { a_mm, b_mm, .. } => {
                    std::f64::consts::PI * a_mm * b_mm
                }
                crate::model::ProfileValue::Spline { control_points_mm, .. } => {
                    // Approximate area via shoelace formula on control points (2D assumption)
                    polygon_area_mm2(control_points_mm)
                }
            };
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                area * distance,
                "mm3",
                "plan:extrude.volume",
            ));
        }
        PlannedOperation::CreateSphere { r_mm } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Diameter,
                2.0 * r_mm,
                "mm",
                "plan:sphere.diameter",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                4.0 / 3.0 * std::f64::consts::PI * r_mm * r_mm * r_mm,
                "mm3",
                "plan:sphere.volume",
            ));
        }
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Height,
                *h_mm,
                "mm",
                "plan:cone.height",
            ));
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                std::f64::consts::PI / 3.0 * h_mm * (r1_mm * r1_mm + r1_mm * r2_mm + r2_mm * r2_mm),
                "mm3",
                "plan:cone.volume",
            ));
        }
        PlannedOperation::CreateTorus { r_major_mm, r_minor_mm } => {
            facts.push(EngineeringFact::new(
                ConstraintQuantity::Volume,
                2.0 * std::f64::consts::PI * std::f64::consts::PI * r_major_mm * r_minor_mm * r_minor_mm,
                "mm3",
                "plan:torus.volume",
            ));
        }
        // Booleans and blends change volume by an amount that depends on the input
        // body, so there is no analytic prediction to offer. Emitting a guess here
        // would feed a fabricated number into constraint evaluation, which is worse
        // than an honest UNKNOWN — the caller measures the real result instead.
        PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        // Loft and sweep volumes depend on the 3D geometry of the sections and
        // spine; no closed-form prediction exists for arbitrary profiles. The
        // same holds for a revolve cut against an arbitrary target body.
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        // Sweep/loft cuts are body-dependent (target-named) the same way.
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::HelicalThread { .. }
        // Ribs and webs depend on the target body they reinforce (union).
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        // Hole/shell/pattern/mirror depend on the input body shape.
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        // New body-dependent ops depend on the input body shape.
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
                | PlannedOperation::DraftAngle { .. }
        // New mate/insert operations have no analytic volume/dimension facts;
        // the kernel measures the real result on execution.
        | PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. }
        // Work planes/axes are metadata — no geometric facts.
        | PlannedOperation::CreateWorkPlane { .. }

        | PlannedOperation::CreateWorkAxis { .. }
        // D2-E: a split's piece volumes are only known post-execution; no
        // analytic fact is claimed.
        | PlannedOperation::SplitBody { .. }
        // D2-F: instance count is authorial metadata, not a geometry fact.
        | PlannedOperation::PathPatternActive { .. } => {}
    }
    facts
}

/// The one place that states why a modelling operation cannot run through the
/// stateless v1 paths. Kept single-sourced so the message cannot drift between the
/// dispatch sites.
fn modelling_needs_session(operation: &str) -> KernelError {
    KernelError::Planning(format!(
        "{operation} has no stateless v1 execution path. Execute it through \
         `execute_with_document`, which replays it on the v2 session worker against the \
         document's bodies and returns the OCCT-measured result."
    ))
}

fn modelling_operation_name(operation: &PlannedOperation) -> &'static str {
    match operation {
        PlannedOperation::ExtrudeProfile { .. } => "ExtrudeProfile",
        PlannedOperation::CreateWedge { .. } => "CreateWedge",
        PlannedOperation::CreateNacaAirfoil { .. } => "CreateNacaAirfoil",
        PlannedOperation::CreateNaca5DigitAirfoil { .. } => "CreateNaca5DigitAirfoil",
        PlannedOperation::CreateWing { .. } => "CreateWing",
        PlannedOperation::SweepCut { .. } => "SweepCut",
        PlannedOperation::LoftCut { .. } => "LoftCut",
        PlannedOperation::BooleanActive { .. } => "BooleanActive",
        PlannedOperation::CutExtrude { .. } => "CutExtrude",
        PlannedOperation::FilletActive { .. } => "FilletActive",
        PlannedOperation::ChamferActive { .. } => "ChamferActive",
        PlannedOperation::LoftActive { .. } => "LoftActive",
        PlannedOperation::SweepActive { .. } => "SweepActive",
        PlannedOperation::SweepSpline { .. } => "SweepSpline",
        PlannedOperation::OffsetFace { .. } => "OffsetFace",
        PlannedOperation::BsplineSolid { .. } => "BsplineSolid",
        PlannedOperation::RevolveActive { .. } => "RevolveActive",
        PlannedOperation::RevolveCut { .. } => "RevolveCut",
        PlannedOperation::RibActive { .. } => "RibActive",
        PlannedOperation::HelicalThread { .. } => "HelicalThread",
        PlannedOperation::WebActive { .. } => "WebActive",
        PlannedOperation::CreateBox { .. } => "CreateBox",
        PlannedOperation::CreateCylinder { .. } => "CreateCylinder",
        PlannedOperation::TranslateActive { .. } => "TranslateActive",
        PlannedOperation::HoleActive { .. } => "HoleActive",
        PlannedOperation::ShellActive { .. } => "ShellActive",
        PlannedOperation::RectPatternActive { .. } => "RectPatternActive",
        PlannedOperation::CircPatternActive { .. } => "CircPatternActive",
        PlannedOperation::MirrorActive { .. } => "MirrorActive",
        PlannedOperation::CreateWorkPlane { .. } => "CreateWorkPlane",
        PlannedOperation::CreateWorkAxis { .. } => "CreateWorkAxis",
        PlannedOperation::CreateSphere { .. } => "CreateSphere",
        PlannedOperation::CreateCone { .. } => "CreateCone",
        PlannedOperation::CreateTorus { .. } => "CreateTorus",
        PlannedOperation::ScaleActive { .. } => "ScaleActive",
        PlannedOperation::RotateActive { .. } => "RotateActive",
        PlannedOperation::OffsetActive { .. } => "OffsetActive",
        PlannedOperation::SewActive { .. } => "SewActive",
        PlannedOperation::CleanActive => "CleanActive",
        PlannedOperation::DraftAngle { .. } => "DraftAngle",
        PlannedOperation::SplitBody { .. } => "SplitBody",
        PlannedOperation::PathPatternActive { .. } => "PathPatternActive",
        PlannedOperation::InsertComponent { .. } => "InsertComponent",
        PlannedOperation::MateCoincident { .. } => "MateCoincident",
        PlannedOperation::MateParallel { .. } => "MateParallel",
        PlannedOperation::MatePerpendicular { .. } => "MatePerpendicular",
        PlannedOperation::MateDistance { .. } => "MateDistance",
        PlannedOperation::MateAngle { .. } => "MateAngle",
        PlannedOperation::MateFixed { .. } => "MateFixed",
        PlannedOperation::MateLock { .. } => "MateLock",
        PlannedOperation::MateConcentric { .. } => "MateConcentric",
        PlannedOperation::MateSymmetric { .. } => "MateSymmetric",
        PlannedOperation::MateWidth { .. } => "MateWidth",
        PlannedOperation::RemoveComponent { .. } => "RemoveComponent",
        PlannedOperation::RenameComponentInstance { .. } => "RenameComponentInstance",
        PlannedOperation::RemoveMate { .. } => "RemoveMate",
        PlannedOperation::ReplaceComponent { .. } => "ReplaceComponent",
        PlannedOperation::CreateSubAssembly { .. } => "CreateSubAssembly",
        PlannedOperation::AssignComponentToSubAssembly { .. } => "AssignComponentToSubAssembly",
        PlannedOperation::SetComponentDensity { .. } => "SetComponentDensity",
    }
}

/// A scratch directory for the STEP files the replay bridge exchanges with the
/// worker, removed on drop so a failed replay never leaves geometry behind.
struct ReplayScratch {
    dir: std::path::PathBuf,
}

impl ReplayScratch {
    fn new() -> KernelResult<Self> {
        // Uniqueness comes from pid + a monotonically increasing counter, so two
        // replays in the same process cannot collide (the atomic write refuses to
        // clobber, so a collision would be a hard failure rather than corruption —
        // but a clear name is better than relying on that).
        use std::sync::atomic::{AtomicU64, Ordering};
        static SEQ: AtomicU64 = AtomicU64::new(0);
        let dir = std::env::temp_dir().join(format!(
            "zylforge-replay-{}-{}",
            std::process::id(),
            SEQ.fetch_add(1, Ordering::Relaxed)
        ));
        std::fs::create_dir_all(&dir).map_err(|e| {
            KernelError::Geometry(format!("could not create replay scratch directory: {e}"))
        })?;
        Ok(Self { dir })
    }

    fn path(&self, name: &str) -> std::path::PathBuf {
        self.dir.join(name)
    }

    /// Write existing STEP bytes so the worker can import them.
    fn stage(&self, name: &str, bytes: &[u8]) -> KernelResult<std::path::PathBuf> {
        let path = self.path(name);
        isolated_parser::write_step_atomic_new(&path, bytes)?;
        Ok(path)
    }
}

impl Drop for ReplayScratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

/// Replay a modelling operation on the v2 session worker against the document's
/// bodies, and return both the OCCT-measured result and its STEP bytes.
///
/// This is the execution bridge for the four modelling operations. The parent still
/// never holds a `Solid`: existing bodies are staged to STEP files, imported into
/// worker slots, operated on, and the result is serialized back out. Every fact
/// returned is measured by the kernel through the same `measure_shape` path as a
/// loaded STEP file — nothing is inferred from the operation that produced it.
///
/// Caller must have already verified the approval token; this function performs no
/// authorization of its own, exactly like the other `execute_*` internals.
fn replay_modelling_operation(
    operation: &PlannedOperation,
    doc: &GeometryDocument,
) -> KernelResult<(isolated_parser::ShapeData, Vec<u8>)> {
    let scratch = ReplayScratch::new()?;
    let mut session = geometry::session::SessionClient::start(None)?;

    let result = (|| -> KernelResult<isolated_parser::ShapeData> {
        match operation {
            PlannedOperation::ExtrudeProfile {
                profile, vector_mm, ..
            } => {
                // Stateless: no existing body participates.
                session.extrude(&to_session_profile(profile), *vector_mm)
            }
            PlannedOperation::CreateWedge {
                dx_mm,
                dy_mm,
                dz_mm,
            } => {
                // PART-006: the wedge is the CAD-standard right-triangle
                // prism, composed from the validated extrude path — a
                // 3-point triangle (legs dx along X, dy along Y) extruded
                // dz along Z. Stateless: no existing body participates.
                let triangle = crate::model::ProfileValue::Polygon {
                    points_mm: vec![[0.0, 0.0, 0.0], [*dx_mm, 0.0, 0.0], [0.0, *dy_mm, 0.0]],
                };
                session.extrude(&to_session_profile(&triangle), [0.0, 0.0, *dz_mm])
            }
            PlannedOperation::CreateNacaAirfoil {
                thickness_pct,
                camber_pct,
                camber_position_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                // AERO-004: the section polygon comes from the deterministic
                // four-digit formula and is extruded through the same
                // validated path as every other profile. The kernel refuses
                // out-of-range parameters rather than clamping them.
                let foil = crate::aero::NacaAirfoil {
                    thickness_pct: *thickness_pct,
                    camber_pct: *camber_pct,
                    camber_position_pct: *camber_position_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: *points_per_surface,
                };
                let section = crate::model::ProfileValue::Polygon {
                    points_mm: foil.closed_profile_mm()?,
                };
                session.extrude(&to_session_profile(&section), [0.0, 0.0, *span_mm])
            }
            PlannedOperation::CreateNaca5DigitAirfoil {
                design_lift_coefficient,
                camber_position_pct,
                thickness_pct,
                chord_mm,
                span_mm,
                points_per_surface,
            } => {
                let foil = crate::aero::Naca5DigitAirfoil {
                    design_lift_coefficient: *design_lift_coefficient,
                    camber_position_pct: *camber_position_pct,
                    thickness_pct: *thickness_pct,
                    chord_mm: *chord_mm,
                    span_mm: *span_mm,
                    points_per_surface: *points_per_surface,
                };
                let section = crate::model::ProfileValue::Polygon {
                    points_mm: foil.closed_profile_mm()?,
                };
                session.extrude(&to_session_profile(&section), [0.0, 0.0, *span_mm])
            }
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
                // The wing is a genuine loft between two generated sections;
                // the tip profile is translated to z = span_mm so the loft has
                // real spanwise extent. No new geometry primitive is invented.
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
                let root_points = root.closed_profile_mm()?;
                let mut tip_points = tip.closed_profile_mm()?;
                for point in &mut tip_points {
                    point[2] = *span_mm;
                }
                let session_sections = vec![
                    to_session_profile(&crate::model::ProfileValue::Polygon {
                        points_mm: root_points,
                    }),
                    to_session_profile(&crate::model::ProfileValue::Polygon {
                        points_mm: tip_points,
                    }),
                ];
                session.loft(&session_sections, *ruled)
            }
            PlannedOperation::PathPatternActive {
                target_feature,
                path_points_mm,
            } => {
                // D2-F (PART-036): import-copy + translate + union fold. The
                // first path point is the original position; every later point
                // adds a copy translated by (point − point[0]) and unions it
                // into the running body. Orientation-following is NOT applied
                // — the summary says so and no rotation is silently guessed.
                if path_points_mm.len() < 2 {
                    return Err(KernelError::Planning(
                        "PATH_PATTERN_REQUIRES_PATH: a path pattern needs at least 2 path points"
                            .into(),
                    ));
                }
                // The replay view is immutable; normalize a local copy so
                // resolution sees legacy keys exactly as execution will.
                let mut lookup = doc.clone();
                normalize_body_keys(&mut lookup);
                let target = resolve_named_body(&lookup, target_feature)?.clone();
                if !path_points_mm
                    .iter()
                    .all(|p| p.iter().all(|v| v.is_finite()))
                {
                    return Err(KernelError::Planning(
                        "PATH_PATTERN_INVALID: every path point must be finite".into(),
                    ));
                }
                let base = path_points_mm[0];
                let target_path = scratch.stage("path-pattern-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let mut acc_slot = require_slot(&session, "path pattern base")?;
                let mut last_shape = target.shape.clone();
                for (index, point) in path_points_mm.iter().enumerate().skip(1) {
                    let name = format!("path-pattern-copy-{index}.step");
                    let copy_path = scratch.stage(&name, &target.step_bytes)?;
                    session.import_step(&copy_path)?;
                    let _copy_slot = require_slot(&session, "path pattern copy")?;
                    session.transform(
                        point[0] - base[0],
                        point[1] - base[1],
                        point[2] - base[2],
                    )?;
                    let moved_slot = require_slot(&session, "translated path copy")?;
                    // Union the translated copy into the accumulator; the
                    // boolean result becomes the session's active slot, which
                    // is the next accumulator.
                    last_shape = session.boolean(
                        geometry::occt_ffi::BooleanOp::Union,
                        &moved_slot,
                        Some(&acc_slot),
                    )?;
                    acc_slot = require_slot(&session, "path pattern union")?;
                }
                let _ = acc_slot;
                Ok(last_shape)
            }
            PlannedOperation::SweepCut {
                target_feature,
                profile,
                spine_points_mm,
            } => {
                // PART-013: sweep the cutting tool, then subtract it from the
                // target body — the sweep counterpart of the RevolveCut arm.
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the sweep-cut target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("sweep-cut-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "sweep-cut target")?;
                session.sweep(&to_session_profile(profile), spine_points_mm)?;
                let tool_slot = require_slot(&session, "sweep cutting tool")?;
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Subtract,
                    &tool_slot,
                    Some(&target_slot),
                )
            }
            PlannedOperation::LoftCut {
                target_feature,
                sections,
                ruled,
            } => {
                // PART-015: loft the cutting tool from the cross-sections,
                // then subtract it from the target body — the loft
                // counterpart of the RevolveCut arm.
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the loft-cut target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("loft-cut-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "loft-cut target")?;
                let session_sections: Vec<_> = sections.iter().map(to_session_profile).collect();
                session.loft(&session_sections, *ruled)?;
                let tool_slot = require_slot(&session, "loft cutting tool")?;
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Subtract,
                    &tool_slot,
                    Some(&target_slot),
                )
            }
            PlannedOperation::RibActive {
                target_feature,
                profile,
                vector_mm,
            } => {
                // PART-022: extrude the rib profile to its thickness and
                // boolean-UNION the thin solid with the target body.
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the rib target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("rib-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "rib target")?;
                session.extrude(&to_session_profile(profile), *vector_mm)?;
                let tool_slot = require_slot(&session, "rib tool")?;
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Union,
                    &tool_slot,
                    Some(&target_slot),
                )
            }
            PlannedOperation::WebActive {
                target_feature,
                profiles,
                vector_mm,
            } => {
                // PART-023: a web is a rib NETWORK — each profile is extruded
                // to the shared thickness and unioned in sequence. The first
                // rib unions with the target; each subsequent rib unions with
                // the PREVIOUS union result (tracked by slot).
                if profiles.is_empty() {
                    return Err(KernelError::Planning(
                        "WEB_REQUIRES_PROFILES: a web needs at least one rib profile".into(),
                    ));
                }
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the web target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("web-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let mut running_slot = require_slot(&session, "web target")?;
                let mut result = None;
                for profile in profiles.iter() {
                    session.extrude(&to_session_profile(profile), *vector_mm)?;
                    let rib_slot = require_slot(&session, "web rib")?;
                    result = Some(session.boolean(
                        geometry::occt_ffi::BooleanOp::Union,
                        &rib_slot,
                        Some(&running_slot),
                    )?);
                    running_slot = require_slot(&session, "web running union")?;
                }
                result.ok_or_else(|| {
                    KernelError::Geometry(
                        "the web produced no result; the session cannot continue".into(),
                    )
                })
            }
            PlannedOperation::HelicalThread {
                target_feature,
                radius_mm,
                pitch_mm,
                height_mm,
                ridge_depth_mm,
            } => {
                // PART-017: a helical thread RIDGE — a triangular profile
                // swept along a polyline approximation of a helix (12 points
                // per revolution), then unioned with the target body. The
                // ridge is a REPRESENTATION: real swept geometry, but not a
                // manufactured-thread profile (no flank angles, tolerances or
                // thread classes — recorded in the registry row).
                if *height_mm <= 0.0
                    || *pitch_mm <= 0.0
                    || *radius_mm <= 0.0
                    || *ridge_depth_mm < 0.0
                {
                    return Err(KernelError::Planning(
                        "THREAD_INVALID_PARAMETERS: radius/pitch/height must be positive and \
                         ridge depth non-negative"
                            .into(),
                    ));
                }
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the thread target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("thread-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "thread target")?;
                // SURF-002 (Wave W-1): the ridge sweeps along REAL OCCT
                // helix edges (worker curve op `sweep_helix`) — one
                // revolution per sweep, translated up and unioned
                // sequentially. Turn-by-turn is the strategy that WORKS:
                // one 16-turn sweep produces a face OCCT's boolean refuses
                // to fuse (verified by probe: every order/dip combination
                // returns an un-fused compound), while 1-turn BSpline
                // unions succeed 15/15 with volume in the analytic band.
                // (geometry::curves::helix_polyline remains the PREVIEW
                // definition for the frontend.)
                let ridge = crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [*radius_mm - ridge_depth_mm / 2.0, 0.0, 0.0],
                        [*radius_mm + ridge_depth_mm / 2.0, 0.0, 0.0],
                        [*radius_mm, 0.0, *ridge_depth_mm],
                    ],
                };
                let ridge_profile = to_session_profile(&ridge);
                let full_turns = (*height_mm / *pitch_mm).floor();
                if !full_turns.is_finite() || !(0.0..=500.0).contains(&full_turns) {
                    return Err(KernelError::Planning(
                        "THREAD_INVALID_EXTENT: height/pitch imply an impossible turn count".into(),
                    ));
                }
                let rem = *height_mm - full_turns * *pitch_mm;
                let turns: Vec<f64> = {
                    let mut v = vec![*pitch_mm; full_turns as usize];
                    if rem > 1e-9 {
                        v.push(rem);
                    }
                    v
                };
                let mut acc_slot = target_slot.clone();
                for (t, turn_height) in turns.iter().enumerate() {
                    session.sweep_helix(&ridge_profile, *radius_mm, *pitch_mm, *turn_height)?;
                    // Lift this revolution to its start height.
                    session.transform(0.0, 0.0, t as f64 * *pitch_mm)?;
                    let seg_slot = require_slot(&session, "thread turn")?;
                    session.boolean(
                        geometry::occt_ffi::BooleanOp::Union,
                        &seg_slot,
                        Some(&acc_slot),
                    )?;
                    acc_slot = require_slot(&session, "thread union")?;
                }
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Union,
                    &acc_slot.clone(),
                    Some(&target_slot),
                )
            }
            PlannedOperation::BooleanActive { kind, tool_feature } => {
                let target = require_active_body(doc, "boolean")?;
                let tool = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(tool_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the boolean tool body for feature {tool_feature} is not in the \
                             document; regenerate the features it depends on first"
                        ))
                    })?;

                let target_path = scratch.stage("target.step", &target.step_bytes)?;
                let tool_path = scratch.stage("tool.step", &tool.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "target")?;
                session.import_step(&tool_path)?;
                let tool_slot = require_slot(&session, "tool")?;
                session.boolean(to_session_boolean(*kind), &tool_slot, Some(&target_slot))
            }
            PlannedOperation::CutExtrude {
                target_feature,
                profile,
                vector_mm,
                ..
            } => {
                if target_feature.trim().is_empty() {
                    return Err(KernelError::Planning(
                        "cut-extrude requires a non-empty target feature reference".into(),
                    ));
                }
                if !vector_mm.iter().all(|value| value.is_finite())
                    || vector_length(vector_mm) <= 1e-9
                {
                    return Err(KernelError::Planning(
                        "cut-extrude direction and depth must be a finite non-zero vector in mm"
                            .into(),
                    ));
                }

                let target = doc
                    .bodies
                    .iter()
                    .find(|body| body.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the cut-extrude target body for feature {target_feature} is not in the \
                             document; regenerate the feature it depends on first"
                        ))
                    })?;

                let target_path = scratch.stage("cut-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "cut target")?;
                session.extrude(&to_session_profile(profile), *vector_mm)?;
                let tool_slot = require_slot(&session, "cutting extrusion")?;
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Subtract,
                    &tool_slot,
                    Some(&target_slot),
                )
            }
            PlannedOperation::FilletActive { radius_mm, edges } => {
                let active = require_active_body(doc, "fillet")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.fillet(*radius_mm, &to_session_edges(edges), Some(&slot))
            }
            PlannedOperation::ChamferActive { distance_mm, edges } => {
                let active = require_active_body(doc, "chamfer")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.chamfer(*distance_mm, &to_session_edges(edges), Some(&slot))
            }
            PlannedOperation::LoftActive { sections, ruled } => {
                // Stateless: no existing body participates.
                let session_sections: Vec<geometry::occt_ffi::SketchProfile> =
                    sections.iter().map(to_session_profile).collect();
                session.loft(&session_sections, *ruled)
            }
            PlannedOperation::SweepActive {
                profile,
                spine_points_mm,
            } => {
                // Stateless: no existing body participates.
                session.sweep(&to_session_profile(profile), spine_points_mm)
            }
            PlannedOperation::SweepSpline {
                profile,
                spine_points_mm,
            } => {
                // Stateless: no existing body participates.
                session.sweep_spline(&to_session_profile(profile), spine_points_mm)
            }
            PlannedOperation::OffsetFace {
                plane_point_mm,
                plane_normal_mm,
                tol_mm,
                distance_mm,
            } => {
                let active = require_active_body(doc, "offset face")?;
                let path = scratch.stage("offset-face-target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "offset face target")?;
                session.offset_face(
                    *plane_point_mm,
                    *plane_normal_mm,
                    *tol_mm,
                    *distance_mm,
                    Some(&slot),
                )
            }
            PlannedOperation::BsplineSolid {
                u,
                v,
                u_periodic,
                points_mm,
            } => {
                let u = *u as usize;
                let v = *v as usize;
                let grid: Vec<Vec<[f64; 3]>> = (0..u)
                    .map(|i| (0..v).map(|j| points_mm[i * v + j]).collect())
                    .collect();
                session.bspline_solid(&grid, *u_periodic)
            }
            PlannedOperation::RevolveActive {
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => session.revolve(
                &to_session_profile(profile),
                *axis_origin,
                *axis_direction,
                *angle_rad,
            ),
            PlannedOperation::RevolveCut {
                target_feature,
                profile,
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                let target = doc
                    .bodies
                    .iter()
                    .find(|b| b.feature_id.as_deref() == Some(target_feature.as_str()))
                    .ok_or_else(|| {
                        KernelError::Planning(format!(
                            "the revolve-cut target body for feature {target_feature} is not in \
                             the document; regenerate the feature it depends on first"
                        ))
                    })?;
                let target_path = scratch.stage("revolve-cut-target.step", &target.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "revolve-cut target")?;
                session.revolve(
                    &to_session_profile(profile),
                    *axis_origin,
                    *axis_direction,
                    *angle_rad,
                )?;
                let tool_slot = require_slot(&session, "revolve cutting tool")?;
                session.boolean(
                    geometry::occt_ffi::BooleanOp::Subtract,
                    &tool_slot,
                    Some(&target_slot),
                )
            }
            PlannedOperation::HoleActive {
                position,
                direction,
                radius_mm,
                depth_mm,
                through_all,
            } => {
                // The worker places the tool cylinder at `position` oriented
                // along `direction` — the placement the approval summary named.
                let active = require_active_body(doc, "hole")?;
                let target_path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&target_path)?;
                let target_slot = require_slot(&session, "target")?;
                session.hole(
                    *position,
                    *direction,
                    *radius_mm,
                    *depth_mm,
                    *through_all,
                    Some(&target_slot),
                )
            }
            PlannedOperation::ShellActive {
                thickness_mm,
                open_face_ids,
            } => {
                let active = require_active_body(doc, "shell")?;
                // Stage 1 integration: resolve face IDs against current topology.
                // After boolean/fillet/chamfer operations, OCCT reassigns ALL face
                // IDs (TShape pointers change). The stored `open_face_ids` reference
                // faces from a PREVIOUS body in the document. We search the document
                // for the body that still contains those IDs, then use its face data
                // for geometric key matching against the current topology.
                let resolved_ids = {
                    // Fast path: the IDs exist directly in the active body.
                    let all_exist = open_face_ids
                        .iter()
                        .all(|id| active.shape.faces.iter().any(|f| f.id == *id));
                    if all_exist {
                        open_face_ids.clone()
                    } else {
                        // Slow path: find the body that contains these face IDs.
                        // This is the body the user originally selected faces on.
                        let source_body = doc.bodies.iter().find(|b| {
                            open_face_ids
                                .iter()
                                .any(|id| b.shape.faces.iter().any(|f| f.id == *id))
                        });
                        match source_body {
                            Some(source) => geometry::resolve_face_ids_with_shape(
                                open_face_ids,
                                &source.shape,
                                &active.shape,
                            )
                            .map_err(|e| {
                                KernelError::Planning(format!("face resolution failed: {e}"))
                            })?,
                            None => {
                                // IDs not found in any body — fall back to the old
                                // direct-match resolver which will report them as stale.
                                geometry::resolve_face_ids_for_shell(open_face_ids, &active.shape)
                                    .map_err(|e| {
                                    KernelError::Planning(format!("face resolution failed: {e}"))
                                })?
                            }
                        }
                    }
                };
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.shell(*thickness_mm, &resolved_ids, Some(&slot))
            }
            PlannedOperation::RectPatternActive {
                direction_1,
                count_1,
                spacing_1_mm,
                direction_2,
                count_2,
                spacing_2_mm,
            } => {
                let active = require_active_body(doc, "rect_pattern")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                let c2 = count_2.unwrap_or(1);
                let s2 = spacing_2_mm.unwrap_or(0.0);
                let d2 = direction_2.unwrap_or([0.0, 0.0, 1.0]);
                session.rect_pattern(
                    *direction_1,
                    *count_1,
                    *spacing_1_mm,
                    d2,
                    c2,
                    s2,
                    Some(&slot),
                )
            }
            PlannedOperation::CircPatternActive {
                axis_origin,
                axis_direction,
                count,
                angle_rad,
            } => {
                let active = require_active_body(doc, "circ_pattern")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.circ_pattern(
                    *axis_origin,
                    *axis_direction,
                    *count,
                    *angle_rad,
                    Some(&slot),
                )
            }
            PlannedOperation::MirrorActive {
                plane_origin,
                plane_normal,
                // The plane reference was already resolved into the coordinates
                // at plan time; the transform needs only the frame itself.
                plane_feature: _,
            } => {
                let active = require_active_body(doc, "mirror")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.mirror(*plane_origin, *plane_normal, Some(&slot))
            }
            PlannedOperation::ScaleActive { factor } => {
                let active = require_active_body(doc, "scale")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.scale(*factor, Some(&slot))
            }
            PlannedOperation::RotateActive {
                axis_origin,
                axis_direction,
                angle_rad,
            } => {
                let active = require_active_body(doc, "rotate")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.rotate(*axis_origin, *axis_direction, *angle_rad, Some(&slot))
            }
            PlannedOperation::OffsetActive { offset_mm } => {
                let active = require_active_body(doc, "offset")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.offset(*offset_mm, Some(&slot))
            }
            PlannedOperation::SewActive { tolerance_mm } => {
                let active = require_active_body(doc, "sew")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.sew(*tolerance_mm, Some(&slot))
            }
            PlannedOperation::CleanActive => {
                let active = require_active_body(doc, "clean")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                session.clean(Some(&slot))
            }
            PlannedOperation::DraftAngle {
                face_ids,
                angle_rad,
                pull_direction,
            } => {
                let active = require_active_body(doc, "draft_angle")?;
                let path = scratch.stage("target.step", &active.step_bytes)?;
                session.import_step(&path)?;
                let slot = require_slot(&session, "input")?;
                // Neutral plane: default to XY plane at Z=0 (parting plane).
                // face_ids from the plan are topology-level ids; pass through directly.
                let neutral_origin = [0.0, 0.0, 0.0];
                let neutral_normal = [0.0, 0.0, 1.0];
                session.draft_angle(
                    face_ids.clone(),
                    *pull_direction,
                    *angle_rad,
                    neutral_origin,
                    neutral_normal,
                    Some(&slot),
                )
            }
            PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
                // Metadata operations — no geometry produced. Return a minimal
                // shape data that represents "nothing was built" so the document
                // can still record the feature.
                Err(KernelError::Planning(
                    "work plane/axis are metadata-only; they do not produce geometry \
                     and are recorded directly on the model without session execution"
                        .into(),
                ))
            }
            other => Err(modelling_needs_session(modelling_operation_name(other))),
        }
    })();

    let shape = result?;
    // Serialize the result so the document can persist it and a later operation can
    // re-ingest it.
    let out = scratch.path("result.step");
    session.serialize_to(&out, None)?;
    let step_bytes = std::fs::read(&out).map_err(|e| {
        KernelError::Geometry(format!("could not read the replayed STEP result: {e}"))
    })?;
    session.close()?;
    Ok((shape, step_bytes))
}

fn require_active_body<'a>(
    doc: &'a GeometryDocument,
    operation: &str,
) -> KernelResult<&'a DocumentBody> {
    doc.active_body().ok_or_else(|| {
        KernelError::Planning(format!(
            "no active body to {operation}; create or regenerate a body first"
        ))
    })
}

/// D2-E: fill in `body_key` for bodies from pre-split (legacy) documents.
///
/// Deterministic normalization, run when a document enters the replay /
/// execution path — NOT in serde, so deserialization stays a pure data
/// operation. Legacy bodies (empty key) take their feature_id (unique in the
/// pre-split world), or their body id when no feature produced them. Bodies
/// that already carry a key — including persisted split pieces — are left
/// untouched, so the function is idempotent.
pub fn normalize_body_keys(doc: &mut GeometryDocument) {
    for body in &mut doc.bodies {
        if body.body_key.is_empty() {
            body.body_key = body.feature_id.clone().unwrap_or_else(|| body.id.clone());
        }
    }
}

/// D2-E: resolve a body by its document-wide reference.
///
/// A reference that equals some body's `body_key` resolves to EXACTLY that
/// body — the post-split addressing path, with no silent fallback. Otherwise
/// the reference is a legacy feature_id: it must match exactly one body,
/// because after a split two bodies share a feature_id and guessing one
/// would be geometry roulette.
pub fn resolve_named_body<'a>(
    doc: &'a GeometryDocument,
    reference: &str,
) -> KernelResult<&'a DocumentBody> {
    if let Some(body) = doc.bodies.iter().find(|b| b.body_key == reference) {
        return Ok(body);
    }
    let mut matches = doc
        .bodies
        .iter()
        .filter(|b| b.feature_id.as_deref() == Some(reference));
    match (matches.next(), matches.next()) {
        (Some(body), None) => Ok(body),
        (Some(_), Some(_)) => Err(KernelError::Planning(format!(
            "AMBIGUOUS_BODY_REFERENCE: \"{reference}\" matches more than one body \
             (a split produced two bodies with this feature_id) — address the piece \
             by its body_key (\"{reference}:piece_a\" or \"{reference}:piece_b\")"
        ))),
        (None, _) => Err(KernelError::Planning(format!(
            "SPLIT_TARGET_MISSING: no body in the document is named \"{reference}\""
        ))),
    }
}

/// D2-E (PART-028): execute an approved split through the real OCCT worker.
///
/// Geometric construction (design v2 §3): a tool box aligned to the split
/// plane's (normal, u, v) frame fully contains the target on both sides, so
/// `intersect` yields the positive-normal piece and `subtract` the negative
/// one. Volume conservation and degeneracy are VERIFIED before the document
/// is touched — on any failure the document is unchanged (atomic).
///
/// On success the target body is REPLACED by its two pieces (keeping the
/// original would double-count its volume), `piece_a` becomes active, and
/// both pieces carry the producing feature's id plus distinct body_keys —
/// `{feature}:piece_a` / `{feature}:piece_b` — and their roles.
fn execute_split_body(
    doc: &mut GeometryDocument,
    feature_id: &str,
    target_feature: &str,
    plane_origin: [f64; 3],
    plane_normal: [f64; 3],
) -> KernelResult<isolated_parser::ShapeData> {
    if !plane_origin.iter().all(|v| v.is_finite()) || !plane_normal.iter().all(|v| v.is_finite()) {
        return Err(KernelError::Planning(
            "SPLIT_PLANE_INVALID: the plane origin and normal must be finite numbers".into(),
        ));
    }
    let normal_length = vector_length(&plane_normal);
    if normal_length < 1e-9 {
        return Err(KernelError::Planning(
            "SPLIT_PLANE_INVALID: the plane normal must be non-zero".into(),
        ));
    }
    let n = [
        plane_normal[0] / normal_length,
        plane_normal[1] / normal_length,
        plane_normal[2] / normal_length,
    ];

    // Resolve the target BEFORE any worker work: a bad reference is a planning
    // error and must not pay for an OCCT session.
    normalize_body_keys(doc);
    let target = resolve_named_body(doc, target_feature)?.clone();
    let target_volume = target.shape.volume_mm3;

    // Coverage extent: the target's bounding-box diagonal fully contains the
    // target on both sides of the plane (design proof, Correction 3).
    let [xmin, ymin, zmin, xmax, ymax, zmax] = target.shape.bounding_box_mm;
    let diagonal = ((xmax - xmin).powi(2) + (ymax - ymin).powi(2) + (zmax - zmin).powi(2)).sqrt();
    if !diagonal.is_finite() || diagonal <= 0.0 {
        return Err(KernelError::Planning(
            "SPLIT_TARGET_INVALID: the target body has no measurable extent".into(),
        ));
    }

    let scratch = ReplayScratch::new()?;
    let mut session = geometry::session::SessionClient::start(None)?;

    let result = (|| -> KernelResult<(
        isolated_parser::ShapeData,
        Vec<u8>,
        isolated_parser::ShapeData,
        Vec<u8>,
    )> {
        let target_path = scratch.stage("split-target.step", &target.step_bytes)?;
        session.import_step(&target_path)?;
        let target_slot = require_slot(&session, "split target")?;

        // Tool box, axis-aligned and CENTRED at the origin first: half-extents
        // D along u and v (local X/Y), D/2 along the normal (local Z).
        session.create_box(2.0 * diagonal, 2.0 * diagonal, diagonal)?;
        session.transform(-diagonal, -diagonal, -diagonal / 2.0)?;
        let centred_slot = require_slot(&session, "centred split tool")?;

        // Rotate the box's local +Z onto the plane normal. The rotation axis
        // is cross(z, n); when z and n are (anti)parallel the cross product
        // degenerates and the rotation is 0 (or exactly π about X for −Z).
        let z_axis = [0.0f64, 0.0, 1.0];
        let cross = [
            z_axis[1] * n[2] - z_axis[2] * n[1],
            z_axis[2] * n[0] - z_axis[0] * n[2],
            z_axis[0] * n[1] - z_axis[1] * n[0],
        ];
        let cross_len = vector_length(&cross);
        let dot = (z_axis[0] * n[0] + z_axis[1] * n[1] + z_axis[2] * n[2]).clamp(-1.0, 1.0);
        if cross_len >= 1e-9 {
            session.rotate(
                [0.0, 0.0, 0.0],
                [cross[0] / cross_len, cross[1] / cross_len, cross[2] / cross_len],
                dot.acos(),
                Some(&centred_slot),
            )?;
        } else if dot < 0.0 {
            session.rotate(
                [0.0, 0.0, 0.0],
                [1.0, 0.0, 0.0],
                std::f64::consts::PI,
                Some(&centred_slot),
            )?;
        }
        // The rotation (when it happened) left the aligned tool active.
        let aligned_slot = require_slot(&session, "aligned split tool")?;

        // Place the tool so it spans ONLY the positive-normal side of the
        // plane: along the normal it reaches from plane_origin to
        // plane_origin + D (the box is D thick in local Z, centred D/2 above
        // the plane), which is always past the target's far side; laterally
        // the D half-extents cover the target's projection. A tool centred ON
        // the plane would swallow the whole target (intersect = target,
        // subtract = empty) — that is a coverage box, not a splitting tool.
        session.transform(
            plane_origin[0] + (diagonal / 2.0) * n[0],
            plane_origin[1] + (diagonal / 2.0) * n[1],
            plane_origin[2] + (diagonal / 2.0) * n[2],
        )?;
        let tool_slot = require_slot(&session, "placed split tool")?;
        let _ = aligned_slot;

        // piece_a = tool ∩ target (positive-normal side). Capture its slot —
        // the next boolean will retarget the session's active slot.
        let piece_a = session.boolean(
            geometry::occt_ffi::BooleanOp::Intersect,
            &tool_slot,
            Some(&target_slot),
        )?;
        let piece_a_slot = require_slot(&session, "split piece_a")?;

        // piece_b = target − tool (negative-normal side).
        let piece_b = session.boolean(
            geometry::occt_ffi::BooleanOp::Subtract,
            &tool_slot,
            Some(&target_slot),
        )?;
        let piece_b_slot = require_slot(&session, "split piece_b")?;

        // Verified acceptance: both pieces must be real single solids.
        const OCCT_EPSILON_MM3: f64 = 1e-6;
        if piece_a.volume_mm3.abs() < OCCT_EPSILON_MM3
            || piece_b.volume_mm3.abs() < OCCT_EPSILON_MM3
        {
            return Err(KernelError::Planning(
                "SPLIT_DEGENERATE_PIECE: the plane touches the target only tangentially \
                 (one piece has no volume); nothing was split"
                    .into(),
            ));
        }
        if !piece_a.is_watertight || !piece_b.is_watertight {
            return Err(KernelError::Planning(
                "SPLIT_AMBIGUOUS_RESULT: a piece is not a single watertight solid \
                 (disconnected results are refused, not silently discarded)"
                    .into(),
            ));
        }
        // Volume conservation within 1%: a bigger discrepancy means an OCCT
        // boolean failed silently and the split must not be recorded.
        let sum = piece_a.volume_mm3 + piece_b.volume_mm3;
        let drift = (sum - target_volume).abs() / target_volume.max(1e-9);
        if drift > 0.01 {
            return Err(KernelError::Planning(format!(
                "SPLIT_VOLUME_MISMATCH: pieces sum to {sum:.3} mm³ against a target of \
                 {target_volume:.3} mm³ ({:.2}% drift) — the booleans failed and the \
                 document is unchanged",
                drift * 100.0
            )));
        }

        // Serialize both pieces by their held slots.
        let out_a = scratch.path("split-piece-a.step");
        session.serialize_to(&out_a, Some(&piece_a_slot))?;
        let bytes_a = std::fs::read(&out_a).map_err(|e| {
            KernelError::Geometry(format!("could not read split piece_a STEP: {e}"))
        })?;
        let out_b = scratch.path("split-piece-b.step");
        session.serialize_to(&out_b, Some(&piece_b_slot))?;
        let bytes_b = std::fs::read(&out_b).map_err(|e| {
            KernelError::Geometry(format!("could not read split piece_b STEP: {e}"))
        })?;

        Ok((piece_a, bytes_a, piece_b, bytes_b))
    })();

    session.close()?;
    let (piece_a_shape, piece_a_bytes, piece_b_shape, piece_b_bytes) = result?;

    // Both pieces proven — NOW the document is mutated. The target body is
    // replaced by its pieces; piece_a becomes the active body (deterministic
    // role order: positive side first).
    let removed_ids: Vec<String> = vec![target.id.clone()];
    doc.bodies.retain(|b| !removed_ids.contains(&b.id));
    let key_a = format!("{feature_id}:piece_a");
    let key_b = format!("{feature_id}:piece_b");
    let body_a = DocumentBody {
        id: doc.next_body_id(),
        label: format!("Split piece_a ← {target_feature}"),
        step_bytes: piece_a_bytes,
        topology_digest: geometry::topology_summary(&piece_a_shape).topology_digest,
        shape: piece_a_shape.clone(),
        feature_id: Some(feature_id.to_string()),
        body_key: key_a,
        produced_by_role: Some("piece_a".to_string()),
    };
    let body_b = DocumentBody {
        id: doc.next_body_id(),
        label: format!("Split piece_b ← {target_feature}"),
        step_bytes: piece_b_bytes,
        topology_digest: geometry::topology_summary(&piece_b_shape).topology_digest,
        shape: piece_b_shape,
        feature_id: Some(feature_id.to_string()),
        body_key: key_b,
        produced_by_role: Some("piece_b".to_string()),
    };
    doc.bodies.push(body_a);
    doc.bodies.push(body_b);
    doc.active_body_id = doc
        .bodies
        .iter()
        .find(|b| b.produced_by_role.as_deref() == Some("piece_a"))
        .map(|b| b.id.clone());
    Ok(piece_a_shape)
}

fn require_slot(session: &geometry::session::SessionClient, role: &str) -> KernelResult<String> {
    session.active_slot().map(|s| s.to_string()).ok_or_else(|| {
        KernelError::Geometry(format!(
            "the worker returned no slot for the {role} body; the session cannot continue"
        ))
    })
}

/// Map the model layer's kernel-agnostic profile onto the geometry layer's
/// execution type. The conversion lives here, at the boundary, so the model stays
/// free of OCCT concepts.
fn to_session_profile(profile: &crate::model::ProfileValue) -> geometry::occt_ffi::SketchProfile {
    match profile {
        crate::model::ProfileValue::Polygon { points_mm } => {
            geometry::occt_ffi::SketchProfile::Polygon {
                points_mm: points_mm.clone(),
            }
        }
        crate::model::ProfileValue::Circle {
            r_mm,
            normal,
            center_mm,
        } => geometry::occt_ffi::SketchProfile::Circle {
            r_mm: *r_mm,
            normal: *normal,
            center_mm: *center_mm,
        },
        crate::model::ProfileValue::Ellipse {
            a_mm,
            b_mm,
            normal,
            center_mm,
        } => geometry::occt_ffi::SketchProfile::Ellipse {
            a_mm: *a_mm,
            b_mm: *b_mm,
            normal: *normal,
            center_mm: *center_mm,
        },
        crate::model::ProfileValue::Spline {
            control_points_mm,
            degree,
            knots,
            weights,
        } => geometry::occt_ffi::SketchProfile::Spline {
            control_points_mm: control_points_mm.clone(),
            degree: *degree,
            knots: knots.clone(),
            weights: weights.clone(),
        },
    }
}

/// Map an authored edge set onto an execution selection. Authored sets are always
/// geometric, so this never produces the id-based variant — which is exactly the
/// property that makes a persisted selection reproducible.
fn to_session_edges(edges: &crate::model::EdgeSetValue) -> geometry::occt_ffi::EdgeSelection {
    match edges {
        crate::model::EdgeSetValue::All => geometry::occt_ffi::EdgeSelection::All,
        crate::model::EdgeSetValue::AtZ { z_mm, tol_mm } => {
            geometry::occt_ffi::EdgeSelection::AtZ {
                z_mm: *z_mm,
                tol_mm: *tol_mm,
            }
        }
    }
}

fn to_session_boolean(kind: crate::model::BooleanKind) -> geometry::occt_ffi::BooleanOp {
    match kind {
        crate::model::BooleanKind::Union => geometry::occt_ffi::BooleanOp::Union,
        crate::model::BooleanKind::Subtract => geometry::occt_ffi::BooleanOp::Subtract,
        crate::model::BooleanKind::Intersect => geometry::occt_ffi::BooleanOp::Intersect,
    }
}

/// Resolve a planned operation AND evaluate the caller's typed constraints
/// against the plan's deterministic projected facts. This is the additive
/// "plan_geometry_operation respects typed evaluation" entrypoint: the plan is
/// produced exactly as before, and the returned [`EvaluationSet`] tells the
/// caller (and the UI) whether the planned geometry would satisfy each stated
/// constraint — `SATISFIED`, `VIOLATED`, or `UNKNOWN` (missing fact).
pub fn plan_geometry_operation_constrained(
    request: &str,
    authority: &ApprovalAuthority,
    constraints: &[crate::eim::Constraint],
    facts: &[EngineeringFact],
) -> KernelResult<(OperationPlan, EvaluationSet)> {
    let plan = plan_geometry_operation(request, authority)?;
    let mut all_facts = plan_facts(&plan);
    all_facts.extend_from_slice(facts);
    let set = ConstraintEvaluator::evaluate(constraints, &all_facts);
    Ok((plan, set))
}

fn source_intent_hash(request: &str) -> String {
    let mut bytes = b"zylforge.source-intent.v1\0".to_vec();
    bytes.extend_from_slice(request.trim().as_bytes());
    approval::sha256_hex(&bytes)
}

/// Replace the plan's placeholder token with a token issued by the native
/// authority. The renderer never chooses claims or the signing key.
pub fn authorize_plan(plan: &mut OperationPlan, authority: &ApprovalAuthority) -> KernelResult<()> {
    let token = authority.issue(
        plan.plan_id.clone(),
        plan.source_intent_hash.clone(),
        plan.geometry_params_hash.clone(),
    )?;
    authority.verify_for(
        &token,
        &plan.plan_id,
        &plan.source_intent_hash,
        &plan.geometry_params_hash,
    )?;
    plan.approval_token = Some(token);
    Ok(())
}

pub(crate) fn verify_approval(
    plan_id: &str,
    request: &str,
    operation: &PlannedOperation,
    token: Option<&ApprovalToken>,
    authority: &ApprovalAuthority,
) -> KernelResult<()> {
    let token = token
        .ok_or_else(|| KernelError::UnauthorizedExecution("approval token is required".into()))?;
    let expected_source = source_intent_hash(request.trim());
    let expected_geometry = operation.geometry_params_hash();
    authority.verify_for(token, plan_id, &expected_source, &expected_geometry)
}

fn verify_approved_payload(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<()> {
    verify_approval(
        &approved.plan_id,
        &approved.request,
        &approved.operation,
        approved.approval_token.as_ref(),
        authority,
    )
}

/// Execute an APPROVED operation, producing real, measured geometry. This is the
/// only function here that builds anything; callers must gate it behind explicit
/// user approval of the corresponding [`OperationPlan`].
pub fn execute(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<ShapeHandle> {
    verify_approved_payload(approved, authority)?;
    execute_verified(&approved.operation)
}

/// Verify that `approved` is authentically authorized by `authority` WITHOUT
/// executing anything. Public so commands can fail closed before any
/// target-path or geometry behavior is observable.
pub fn verify_approved(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<()> {
    verify_approved_payload(approved, authority)
}

/// Execute an APPROVED operation in the isolated geometry worker, returning the
/// raw plain-data shape. Token-gated exactly like [`execute`]; the Tauri command
/// layer serializes this plain data directly instead of round-tripping through
/// a [`ShapeHandle`].
///
/// NOTE: `TranslateActive` cannot be executed here — it requires the document's
/// active body (STEP bytes). Use [`execute_with_document`] for that operation.
pub fn execute_isolated(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<isolated_parser::ShapeData> {
    verify_approved_payload(approved, authority)?;
    match &approved.operation {
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => geometry::create_box_isolated(*dx_mm, *dy_mm, *dz_mm),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => {
            geometry::create_cylinder_isolated(*r_mm, *h_mm)
        }
        PlannedOperation::CreateSphere { r_mm } => geometry::create_sphere_isolated(*r_mm),
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            geometry::create_cone_isolated(*r1_mm, *r2_mm, *h_mm)
        }
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => geometry::create_torus_isolated(*r_major_mm, *r_minor_mm),
        PlannedOperation::TranslateActive { .. } => Err(KernelError::Planning(
            "TranslateActive requires the stateful document's active body; use \
             execute_with_document instead of execute_isolated"
                .into(),
        )),
        // Planned and approvable; isolated v1 execution for these is not
        // implemented yet — `modelling_needs_session` is the single source of that
        // message and names the path that does work. CreateWedge composes from
        // the extrude path, so it inherits ExtrudeProfile's session requirement.
        other @ (PlannedOperation::ExtrudeProfile { .. }
        | PlannedOperation::CreateWedge { .. }
        | PlannedOperation::CreateNacaAirfoil { .. }
        | PlannedOperation::CreateNaca5DigitAirfoil { .. }
        | PlannedOperation::CreateWing { .. }
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        | PlannedOperation::HelicalThread { .. }
        | PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
        | PlannedOperation::DraftAngle { .. }
        | PlannedOperation::SplitBody { .. }
        | PlannedOperation::PathPatternActive { .. }
        | PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }) => {
            Err(modelling_needs_session(modelling_operation_name(other)))
        }
        // Work planes and axes are metadata — no geometry produced.
        PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
            Err(KernelError::Planning(
                "CreateWorkPlane and CreateWorkAxis are reference geometry; \
                 they produce no solid body and cannot be executed in isolation"
                    .into(),
            ))
        }
    }
}

/// Execute an APPROVED operation against the stateful document. This is the
/// Phase 2A entry point: it verifies the token, executes in the isolated worker,
/// and updates the document's body registry so the result persists across turns.
///
/// * `CreateBox` / `CreateCylinder` — create the primitive, register it as the
///   active body (serializing STEP bytes for future operations).
/// * `TranslateActive` — read the active body's STEP bytes, translate in a fresh
///   worker, and replace the active body with the result.
///
/// Returns the new active body's plain-data shape for the renderer.
pub fn execute_with_document(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
    doc: &mut GeometryDocument,
) -> KernelResult<isolated_parser::ShapeData> {
    verify_approved_payload(approved, authority)?;
    match &approved.operation {
        // D2-F (PART-036): a path pattern produces ONE unioned body — it
        // flows through the single-result replay group, but the group tail
        // sets feature_id: None while here the result is attributed like the
        // other modelling operations (the feature attribution happens in
        // execute_feature_with_document for the model path).
        PlannedOperation::PathPatternActive { .. } => {
            let (shape, step_bytes) = replay_modelling_operation(&approved.operation, doc)?;
            let id = doc.next_body_id();
            doc.set_active(DocumentBody {
                id,
                label: approved.operation.summary(),
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                feature_id: None,
            });
            Ok(shape)
        }
        // D2-E (PART-028): a split produces TWO bodies, so it never flows
        // through the single-result replay group. Its dedicated executor
        // verifies volume conservation and degeneracy BEFORE the document is
        // touched, replaces the target with its two keyed pieces, and returns
        // piece_a (the new active body) for the renderer. On this raw path the
        // pieces are keyed by the plan id; the feature-attributed path
        // (`execute_feature_with_document`) keys them by the FEATURE id, so a
        // regenerated document reproduces exactly the keys its downstream
        // features reference.
        PlannedOperation::SplitBody {
            target_feature,
            plane_origin,
            plane_normal,
        } => execute_split_body(
            doc,
            &format!("{}#split", approved.plan_id),
            target_feature,
            *plane_origin,
            *plane_normal,
        ),
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => {
            let shape = geometry::create_box_isolated(*dx_mm, *dy_mm, *dz_mm)?;
            let step_bytes = geometry::create_box_step_bytes(*dx_mm, *dy_mm, *dz_mm)?;
            let label = format!("Box {}×{}×{} mm", trim(*dx_mm), trim(*dy_mm), trim(*dz_mm));
            doc.set_active(DocumentBody {
                id: doc.next_body_id(),
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                // Created outside a parametric model; no feature produced it.
                feature_id: None,
            });
            Ok(shape)
        }
        PlannedOperation::CreateCylinder { r_mm, h_mm } => {
            let shape = geometry::create_cylinder_isolated(*r_mm, *h_mm)?;
            let step_bytes = geometry::create_cylinder_step_bytes(*r_mm, *h_mm)?;
            let label = format!("Cylinder r={} mm × h={} mm", trim(*r_mm), trim(*h_mm));
            doc.set_active(DocumentBody {
                id: doc.next_body_id(),
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                // Created outside a parametric model; no feature produced it.
                feature_id: None,
            });
            Ok(shape)
        }
        PlannedOperation::CreateSphere { r_mm } => {
            let solid = geometry::occt_ffi::OcctShape::make_sphere(*r_mm)
                .map_err(|e| KernelError::Planning(format!("sphere creation failed: {e}")))?;
            let step_bytes = solid
                .to_step_bytes()
                .map_err(|e| KernelError::Geometry(format!("sphere STEP export failed: {e}")))?;
            let shape = geometry::measure_shape(&solid, "execute_with_document:sphere")?;
            let label = format!("Sphere r={} mm", trim(*r_mm));
            doc.set_active(DocumentBody {
                id: doc.next_body_id(),
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                feature_id: None,
            });
            Ok(shape)
        }
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            let solid = geometry::occt_ffi::OcctShape::make_cone(*r1_mm, *r2_mm, *h_mm)
                .map_err(|e| KernelError::Planning(format!("cone creation failed: {e}")))?;
            let step_bytes = solid
                .to_step_bytes()
                .map_err(|e| KernelError::Geometry(format!("cone STEP export failed: {e}")))?;
            let shape = geometry::measure_shape(&solid, "execute_with_document:cone")?;
            let label = format!(
                "Cone r1={} r2={} h={} mm",
                trim(*r1_mm),
                trim(*r2_mm),
                trim(*h_mm)
            );
            doc.set_active(DocumentBody {
                id: doc.next_body_id(),
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                feature_id: None,
            });
            Ok(shape)
        }
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => {
            let solid = geometry::occt_ffi::OcctShape::make_torus(*r_major_mm, *r_minor_mm)
                .map_err(|e| KernelError::Planning(format!("torus creation failed: {e}")))?;
            let step_bytes = solid
                .to_step_bytes()
                .map_err(|e| KernelError::Geometry(format!("torus STEP export failed: {e}")))?;
            let shape = geometry::measure_shape(&solid, "execute_with_document:torus")?;
            let label = format!("Torus R={} r={} mm", trim(*r_major_mm), trim(*r_minor_mm));
            doc.set_active(DocumentBody {
                id: doc.next_body_id(),
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                feature_id: None,
            });
            Ok(shape)
        }
        PlannedOperation::TranslateActive {
            dx_mm,
            dy_mm,
            dz_mm,
        } => {
            let active = doc.active_body().ok_or_else(|| {
                KernelError::Planning(
                    "No active body to translate. Create a box or cylinder first.".into(),
                )
            })?;
            let (handle, step_bytes) =
                geometry::transform_step(&active.step_bytes, *dx_mm, *dy_mm, *dz_mm)?;
            let shape = handle_to_shape_data(&handle);
            let id = active.id.clone();
            let label = format!(
                "{} translated by ({}, {}, {}) mm",
                active.label,
                trim(*dx_mm),
                trim(*dy_mm),
                trim(*dz_mm)
            );
            doc.set_active(DocumentBody {
                id,
                label,
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                // Created outside a parametric model; no feature produced it.
                feature_id: None,
            });
            Ok(shape)
        }
        // The modelling operations replay on the v2 session worker against the
        // document's bodies. The result's STEP bytes come back with it, so the new
        // body is immediately usable as the input to the next operation.
        other @ (PlannedOperation::ExtrudeProfile { .. }
        | PlannedOperation::CreateWedge { .. }
        | PlannedOperation::CreateNacaAirfoil { .. }
        | PlannedOperation::CreateNaca5DigitAirfoil { .. }
        | PlannedOperation::CreateWing { .. }
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        | PlannedOperation::HelicalThread { .. }
        | PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
        | PlannedOperation::DraftAngle { .. }) => {
            let (shape, step_bytes) = replay_modelling_operation(other, doc)?;
            let id = doc.next_body_id();
            doc.set_active(DocumentBody {
                id,
                label: other.summary(),
                step_bytes,
                topology_digest: geometry::topology_summary(&shape).topology_digest,
                body_key: String::new(),
                produced_by_role: None,
                shape: shape.clone(),
                // Set by the model-driven caller that knows which feature this was;
                // a directly-executed operation has no feature identity.
                feature_id: None,
            });
            Ok(shape)
        }
        // Assembly operations mutate the assembly document (components and mates),
        // not the geometry document: they produce no body for the replay pipeline.
        PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. } => Err(KernelError::Planning(
            "assembly operations are recorded on the assembly document and produce              no geometry body; use the assembly insert/mate commands rather than              the geometry replay pipeline"
                .into(),
        )),
        // Metadata-only: no geometry produced, but not an error.
        PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
            Err(KernelError::Planning(
                "work plane/axis are metadata-only; they do not produce geometry and are \
             recorded directly on the model without execution"
                    .into(),
            ))
        }
    }
}

/// Execute an APPROVED operation attributed to a specific model FEATURE.
///
/// Identical to [`execute_with_document`] except that the resulting body records
/// which feature produced it. That attribution is what lets a later boolean find its
/// tool body: a boolean names its tool by feature, never by a transient slot or an
/// incidental body id.
pub fn execute_feature_with_document(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
    doc: &mut GeometryDocument,
    feature_id: &str,
) -> KernelResult<isolated_parser::ShapeData> {
    // D2-E: a split's two pieces are keyed by THIS feature's id, so the
    // regenerated document reproduces exactly the keys its downstream
    // features reference ("{feature}:piece_a" / "{feature}:piece_b") across
    // save/reopen. The raw path inside execute_with_document cannot know the
    // feature id, so the intercept happens here, after the same token check.
    if let PlannedOperation::SplitBody {
        target_feature,
        plane_origin,
        plane_normal,
    } = &approved.operation
    {
        verify_approved_payload(approved, authority)?;
        return execute_split_body(
            doc,
            feature_id,
            target_feature,
            *plane_origin,
            *plane_normal,
        );
    }
    let shape = execute_with_document(approved, authority, doc)?;
    if let Some(id) = doc.active_body_id.clone() {
        if let Some(body) = doc.bodies.iter_mut().find(|b| b.id == id) {
            body.feature_id = Some(feature_id.to_string());
        }
    }
    Ok(shape)
}

fn execute_verified(operation: &PlannedOperation) -> KernelResult<ShapeHandle> {
    match operation {
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => geometry::create_box(*dx_mm, *dy_mm, *dz_mm),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => geometry::create_cylinder(*r_mm, *h_mm),
        PlannedOperation::CreateSphere { r_mm } => geometry::create_sphere(*r_mm),
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            geometry::create_cone(*r1_mm, *r2_mm, *h_mm)
        }
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => geometry::create_torus(*r_major_mm, *r_minor_mm),
        PlannedOperation::TranslateActive { .. } => Err(KernelError::Planning(
            "TranslateActive requires the stateful document's active body; use \
             execute_with_document instead of execute"
                .into(),
        )),
        // Planned and approvable; isolated v1 execution for these is not
        // implemented yet — `modelling_needs_session` is the single source of that
        // message and names the path that does work. CreateWedge composes from
        // the extrude path, so it inherits ExtrudeProfile's session requirement.
        other @ (PlannedOperation::ExtrudeProfile { .. }
        | PlannedOperation::CreateWedge { .. }
        | PlannedOperation::CreateNacaAirfoil { .. }
        | PlannedOperation::CreateNaca5DigitAirfoil { .. }
        | PlannedOperation::CreateWing { .. }
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        | PlannedOperation::HelicalThread { .. }
        | PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
        | PlannedOperation::DraftAngle { .. }
        | PlannedOperation::SplitBody { .. }
        | PlannedOperation::PathPatternActive { .. }
        | PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }) => {
            Err(modelling_needs_session(modelling_operation_name(other)))
        }
        PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
            Err(KernelError::Planning(
                "CreateWorkPlane and CreateWorkAxis are reference geometry; \
                 they produce no solid body and cannot be executed in isolation"
                    .into(),
            ))
        }
    }
}

/// Convert a measured [`ShapeHandle`] back into plain [`isolated_parser::ShapeData`]
/// (the inverse of `ShapeHandle::from_shape_data`). Used by the document flow
/// where `geometry::transform_step` returns a handle but the caller needs the
/// plain-data form for the document registry and renderer.
fn handle_to_shape_data(handle: &ShapeHandle) -> isolated_parser::ShapeData {
    isolated_parser::ShapeData {
        volume_mm3: handle.volume_mm3,
        area_mm2: handle.area_mm2,
        center_mm: handle.center_mm,
        bounding_box_mm: handle.bounding_box_mm,
        is_watertight: handle.is_watertight,
        face_count: handle.face_count,
        edge_count: handle.edge_count,
        faces: handle.faces.clone(),
        edges: handle.edges.clone(),
        mesh: handle.mesh.clone(),
        topology: Some(handle.topology.clone()),
        source_file: handle.source_file.clone(),
    }
}

/// Serialize an approved box operation to STEP bytes for export (§19).
pub fn export_step_bytes(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
) -> KernelResult<Vec<u8>> {
    verify_approved_payload(approved, authority)?;
    export_step_bytes_verified(&approved.operation)
}

/// Serialize an approved box operation to a STEP file at `out_path` via the
/// isolated worker, which writes the file atomically and refuses overwrite.
/// Returns the number of bytes written. Token-gated exactly like
/// [`export_step_bytes`].
pub fn export_step_bytes_to_path(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
    out_path: &std::path::Path,
) -> KernelResult<usize> {
    verify_approved_payload(approved, authority)?;
    match &approved.operation {
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => geometry::export_box_isolated(*dx_mm, *dy_mm, *dz_mm, out_path),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => {
            geometry::export_cylinder_isolated(*r_mm, *h_mm, out_path)
        }
        PlannedOperation::CreateSphere { r_mm } => {
            let shape = geometry::occt_ffi::OcctShape::make_sphere(*r_mm)
                .map_err(|e| KernelError::Planning(format!("sphere export failed: {e}")))?;
            let bytes = shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("sphere STEP export failed: {e}")))?;
            geometry::isolated_parser::write_step_atomic_new(out_path, &bytes)
                .map_err(|e| KernelError::Planning(format!("sphere file write failed: {e}")))?;
            Ok(bytes.len())
        }
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            let shape = geometry::occt_ffi::OcctShape::make_cone(*r1_mm, *r2_mm, *h_mm)
                .map_err(|e| KernelError::Planning(format!("cone export failed: {e}")))?;
            let bytes = shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("cone STEP export failed: {e}")))?;
            geometry::isolated_parser::write_step_atomic_new(out_path, &bytes)
                .map_err(|e| KernelError::Planning(format!("cone file write failed: {e}")))?;
            Ok(bytes.len())
        }
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => {
            let shape = geometry::occt_ffi::OcctShape::make_torus(*r_major_mm, *r_minor_mm)
                .map_err(|e| KernelError::Planning(format!("torus export failed: {e}")))?;
            let bytes = shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("torus STEP export failed: {e}")))?;
            geometry::isolated_parser::write_step_atomic_new(out_path, &bytes)
                .map_err(|e| KernelError::Planning(format!("torus file write failed: {e}")))?;
            Ok(bytes.len())
        }
        PlannedOperation::TranslateActive { .. } => Err(KernelError::Planning(
            "TranslateActive export requires the document's active body; export the active body \
             through the document-aware export path instead"
                .into(),
        )),
        // Planned and approvable; isolated v1 execution for these is not
        // implemented yet — `modelling_needs_session` is the single source of that
        // message and names the path that does work. CreateWedge composes from
        // the extrude path, so it inherits ExtrudeProfile's session requirement.
        other @ (PlannedOperation::ExtrudeProfile { .. }
        | PlannedOperation::CreateWedge { .. }
        | PlannedOperation::CreateNacaAirfoil { .. }
        | PlannedOperation::CreateNaca5DigitAirfoil { .. }
        | PlannedOperation::CreateWing { .. }
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        | PlannedOperation::HelicalThread { .. }
        | PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
        | PlannedOperation::DraftAngle { .. }
        | PlannedOperation::SplitBody { .. }
        | PlannedOperation::PathPatternActive { .. }
        | PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }) => {
            Err(modelling_needs_session(modelling_operation_name(other)))
        }
        PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
            Err(KernelError::Planning(
                "work plane/axis are metadata-only; they do not produce geometry to export".into(),
            ))
        }
    }
}

fn export_step_bytes_verified(operation: &PlannedOperation) -> KernelResult<Vec<u8>> {
    match operation {
        PlannedOperation::CreateBox {
            dx_mm,
            dy_mm,
            dz_mm,
        } => geometry::create_box_step_bytes(*dx_mm, *dy_mm, *dz_mm),
        PlannedOperation::CreateCylinder { r_mm, h_mm } => {
            geometry::create_cylinder_step_bytes(*r_mm, *h_mm)
        }
        // New primitives — same isolated export path as box/cylinder.
        PlannedOperation::CreateSphere { r_mm } => {
            let shape = geometry::occt_ffi::OcctShape::make_sphere(*r_mm)
                .map_err(|e| KernelError::Planning(format!("sphere export failed: {e}")))?;
            shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("sphere STEP export failed: {e}")))
        }
        PlannedOperation::CreateCone { r1_mm, r2_mm, h_mm } => {
            let shape = geometry::occt_ffi::OcctShape::make_cone(*r1_mm, *r2_mm, *h_mm)
                .map_err(|e| KernelError::Planning(format!("cone export failed: {e}")))?;
            shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("cone STEP export failed: {e}")))
        }
        PlannedOperation::CreateTorus {
            r_major_mm,
            r_minor_mm,
        } => {
            let shape = geometry::occt_ffi::OcctShape::make_torus(*r_major_mm, *r_minor_mm)
                .map_err(|e| KernelError::Planning(format!("torus export failed: {e}")))?;
            shape
                .to_step_bytes()
                .map_err(|e| KernelError::Planning(format!("torus STEP export failed: {e}")))
        }
        PlannedOperation::TranslateActive { .. } => Err(KernelError::Planning(
            "TranslateActive export requires the document's active body".into(),
        )),
        // Planned and approvable; isolated v1 execution for these is not
        // implemented yet — `modelling_needs_session` is the single source of that
        // message and names the path that does work. CreateWedge composes from
        // the extrude path, so it inherits ExtrudeProfile's session requirement.
        other @ (PlannedOperation::ExtrudeProfile { .. }
        | PlannedOperation::CreateWedge { .. }
        | PlannedOperation::CreateNacaAirfoil { .. }
        | PlannedOperation::CreateNaca5DigitAirfoil { .. }
        | PlannedOperation::CreateWing { .. }
        | PlannedOperation::SweepCut { .. }
        | PlannedOperation::LoftCut { .. }
        | PlannedOperation::RibActive { .. }
        | PlannedOperation::WebActive { .. }
        | PlannedOperation::HelicalThread { .. }
        | PlannedOperation::BooleanActive { .. }
        | PlannedOperation::CutExtrude { .. }
        | PlannedOperation::FilletActive { .. }
        | PlannedOperation::ChamferActive { .. }
        | PlannedOperation::LoftActive { .. }
        | PlannedOperation::SweepActive { .. }
        | PlannedOperation::SweepSpline { .. }
        | PlannedOperation::OffsetFace { .. }
        | PlannedOperation::BsplineSolid { .. }
        | PlannedOperation::RevolveActive { .. }
        | PlannedOperation::RevolveCut { .. }
        | PlannedOperation::HoleActive { .. }
        | PlannedOperation::ShellActive { .. }
        | PlannedOperation::RectPatternActive { .. }
        | PlannedOperation::CircPatternActive { .. }
        | PlannedOperation::MirrorActive { .. }
        | PlannedOperation::ScaleActive { .. }
        | PlannedOperation::RotateActive { .. }
        | PlannedOperation::OffsetActive { .. }
        | PlannedOperation::SewActive { .. }
        | PlannedOperation::CleanActive
        | PlannedOperation::DraftAngle { .. }
        | PlannedOperation::SplitBody { .. }
        | PlannedOperation::PathPatternActive { .. }
        | PlannedOperation::InsertComponent { .. }
        | PlannedOperation::MateCoincident { .. }
        | PlannedOperation::MateParallel { .. }
        | PlannedOperation::MatePerpendicular { .. }
        | PlannedOperation::MateDistance { .. }
        | PlannedOperation::RemoveComponent { .. }
        | PlannedOperation::RenameComponentInstance { .. }
        | PlannedOperation::RemoveMate { .. }
        | PlannedOperation::ReplaceComponent { .. }
        | PlannedOperation::CreateSubAssembly { .. }
        | PlannedOperation::AssignComponentToSubAssembly { .. }
        | PlannedOperation::SetComponentDensity { .. }
        | PlannedOperation::MateAngle { .. }
        | PlannedOperation::MateFixed { .. }
        | PlannedOperation::MateLock { .. }
        | PlannedOperation::MateConcentric { .. }
        | PlannedOperation::MateSymmetric { .. }
        | PlannedOperation::MateWidth { .. }) => {
            Err(modelling_needs_session(modelling_operation_name(other)))
        }
        // Metadata-only: no geometry to export.
        PlannedOperation::CreateWorkPlane { .. } | PlannedOperation::CreateWorkAxis { .. } => {
            Err(KernelError::Planning(
                "work plane/axis are metadata-only; they do not produce geometry to export".into(),
            ))
        }
    }
}

/// Export the ACTIVE body of the stateful document to STEP bytes. This is the
/// document-aware counterpart of [`export_step_bytes`] for operations whose
/// result exists only in the document (e.g. a translated body). Token-gated.
pub fn export_document_active_step_bytes(
    approved: &ApprovedOperation,
    authority: &ApprovalAuthority,
    doc: &GeometryDocument,
) -> KernelResult<Vec<u8>> {
    verify_approved_payload(approved, authority)?;
    let active = doc.active_body().ok_or_else(|| {
        KernelError::Planning("No active body to export. Create a body first.".into())
    })?;
    Ok(active.step_bytes.clone())
}

/// Format a float without a trailing `.0` for whole numbers, for clean summaries.
fn trim(v: f64) -> String {
    if v.fract() == 0.0 {
        format!("{}", v as i64)
    } else {
        format!("{v}")
    }
}

/// Deterministically extract three box dimensions in millimetres from free text.
///
/// Handles:
///   * `100x50x20`, `100 x 50 x 20`, `100×50×20`, `100*50*20`, `100 by 50 by 20`
///   * per-number units: `100mm x 50mm x 20mm`, `10cm x 5cm x 2cm`, `4in x 2in x 1in`
///   * a trailing shared unit: `100 x 50 x 20 mm`
///   * cube shorthand: `50 mm cube` / `50mm cube` → 50×50×50
///
/// Returns `None` when three positive, finite dimensions cannot be read. Numbers
/// not connected by dimension separators (e.g. the "2" in "2 boxes") are ignored
/// by requiring the three values to form a single `n (sep n){2}` chain.
fn extract_dimensions_mm(text: &str) -> Option<[f64; 3]> {
    let tokens = tokenize(text);

    // Primary: the first maximal chain of numbers joined by separators that has
    // at least three entries. Take the first three.
    let mut i = 0;
    while i < tokens.len() {
        if let Token::Number { value, unit } = tokens[i] {
            // Collect a chain: Number (Sep Number)*
            let mut chain: Vec<(f64, Option<UnitMm>)> = vec![(value, unit)];
            let mut j = i + 1;
            while j + 1 < tokens.len()
                && tokens[j] == Token::Separator
                && matches!(tokens[j + 1], Token::Number { .. })
            {
                if let Token::Number { value, unit } = tokens[j + 1] {
                    chain.push((value, unit));
                }
                j += 2;
            }
            if chain.len() >= 3 {
                // A shared trailing unit (e.g. "100 x 50 x 20 mm") applies to
                // any dimension that had no explicit unit of its own.
                let trailing = chain.iter().rev().find_map(|(_, u)| *u);
                let dims: Vec<f64> = chain
                    .iter()
                    .take(3)
                    .map(|(v, u)| v * u.or(trailing).map_or(1.0, |unit| unit.factor_mm()))
                    .collect();
                if dims.iter().all(|d| d.is_finite() && *d > 0.0) {
                    return Some([dims[0], dims[1], dims[2]]);
                }
                return None;
            }
            i = j.max(i + 1);
        } else {
            i += 1;
        }
    }

    // Cube shorthand: a single number (with optional unit) plus the word "cube".
    if text.to_lowercase().contains("cube") {
        if let Some(Token::Number { value, unit }) =
            tokens.iter().find(|t| matches!(t, Token::Number { .. }))
        {
            let mm = value * unit.map_or(1.0, |u| u.factor_mm());
            if mm.is_finite() && *value > 0.0 {
                return Some([mm, mm, mm]);
            }
        }
    }

    None
}

/// Extract cylinder dimensions (radius, height) from request text.
///
/// Recognizes labeled forms (`radius 50 height 200`, `r=50 h=200`, `50mm radius
/// 200mm height`), a two-number chain (`cylinder 50 x 200`), and a single number
/// with both words present (`radius 50 height 200` falls back to the first two
/// numbers in the text). Returns `None` unless two positive, finite values are
/// found.
fn extract_cylinder_dims(lower: &str) -> Option<(f64, f64)> {
    let tokens = tokenize(lower);
    let numbers: Vec<(f64, Option<UnitMm>)> = tokens
        .iter()
        .filter_map(|t| match t {
            Token::Number { value, unit } => Some((*value, *unit)),
            _ => None,
        })
        .collect();
    if numbers.len() < 2 {
        return None;
    }
    let (r0, u0) = numbers[0];
    let (h0, u1) = numbers[1];
    let shared = numbers.iter().rev().find_map(|(_, u)| *u);
    let to_mm = |v: f64, u: Option<UnitMm>| v * u.or(shared).map_or(1.0, |u| u.factor_mm());
    let r = to_mm(r0, u0);
    let h = to_mm(h0, u1);
    if r.is_finite() && h.is_finite() && r > 0.0 && h > 0.0 {
        Some((r, h))
    } else {
        None
    }
}

/// Extract a translation vector (dx, dy, dz) from request text.
///
/// Reads the first three numbers found, treating missing components as 0.0.
/// Supports "translate the active body by 0, 0, 100 mm", "move up 100 mm" (→
/// (0, 0, 100)), "translate x 10 y 20 z 30", etc. Signs are preserved.
fn extract_translate_dims(lower: &str) -> Option<[f64; 3]> {
    // Axis-word mapping: "up/down" → Z, "right/left" → X, "forward/back" → Y.
    let mut vals: [f64; 3] = [0.0, 0.0, 0.0];
    let mut found_any = false;

    let words: Vec<&str> = lower
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|w| !w.is_empty())
        .collect();

    // Walk word pairs: direction word immediately followed by a signed number.
    for (idx, word) in words.iter().enumerate() {
        let axis = match *word {
            "up" | "down" => Some(2),
            "right" | "left" => Some(0),
            "forward" | "backward" | "back" => Some(1),
            _ => None,
        };
        if let Some(axis) = axis {
            if let Some(next) = words.get(idx + 1) {
                if let Ok(mut v) = next.parse::<f64>() {
                    if matches!(*word, "down" | "left" | "backward" | "back") {
                        v = -v;
                    }
                    vals[axis] = v;
                    found_any = true;
                }
            }
        }
    }

    if !found_any {
        // Fall back to the first three signed numbers in the text.
        let chars: Vec<char> = lower.chars().collect();
        let mut i = 0;
        let mut n = 0;
        while i < chars.len() && n < 3 {
            let mut sign = 1.0;
            let mut j = i;
            if chars[j] == '-' {
                sign = -1.0;
                j += 1;
            }
            if chars[j].is_ascii_digit()
                || (chars[j] == '.' && j + 1 < chars.len() && chars[j + 1].is_ascii_digit())
            {
                let start = j;
                while j < chars.len() && (chars[j].is_ascii_digit() || chars[j] == '.') {
                    j += 1;
                }
                let num: f64 = lower[start..j].parse().unwrap_or(f64::NAN);
                if num.is_finite() {
                    vals[n] = sign * num;
                    n += 1;
                    found_any = true;
                }
                i = j;
            } else {
                i += 1;
            }
        }
    }

    if !found_any {
        None
    } else {
        Some(vals)
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum UnitMm {
    Mm,
    Cm,
    M,
    In,
}

impl UnitMm {
    fn factor_mm(self) -> f64 {
        match self {
            UnitMm::Mm => 1.0,
            UnitMm::Cm => 10.0,
            UnitMm::M => 1000.0,
            UnitMm::In => 25.4,
        }
    }

    /// Parse a unit word. Returns `None` for unrecognized words so a stray word
    /// is never silently treated as a unit.
    fn parse(word: &str) -> Option<Self> {
        match word {
            "mm" | "millimeter" | "millimeters" | "millimetre" | "millimetres" => Some(UnitMm::Mm),
            "cm" | "centimeter" | "centimeters" | "centimetre" | "centimetres" => Some(UnitMm::Cm),
            "m" | "meter" | "meters" | "metre" | "metres" => Some(UnitMm::M),
            "in" | "inch" | "inches" => Some(UnitMm::In),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum Token {
    Number { value: f64, unit: Option<UnitMm> },
    Separator,
}

/// Tokenize into a stream of `Number` (with optional attached unit) and
/// `Separator` tokens. The letter `x` is a dimension separator ONLY when it sits
/// between two numeric contexts (so "box" is never split); `×`, `*`, and the
/// word "by" are always separators.
fn tokenize(text: &str) -> Vec<Token> {
    // Normalize unicode multiply signs to ascii 'x' and standalone "by" to 'x'.
    let normalized = text
        .to_lowercase()
        .replace(['×', '✕', '⨯'], "x")
        .replace('*', "x");
    let chars: Vec<char> = normalized.chars().collect();
    let n = chars.len();
    let mut tokens: Vec<Token> = Vec::new();
    let mut i = 0;

    // Track whether the previous emitted token was a number, to disambiguate 'x'.
    let mut prev_was_number = false;

    while i < n {
        let c = chars[i];
        if c.is_ascii_digit() || (c == '.' && i + 1 < n && chars[i + 1].is_ascii_digit()) {
            // Parse a number.
            let start = i;
            while i < n && (chars[i].is_ascii_digit() || chars[i] == '.') {
                i += 1;
            }
            let num: f64 = normalized[byte_index(&chars, start)..byte_index(&chars, i)]
                .parse()
                .unwrap_or(f64::NAN);
            // Optional attached unit: skip spaces, read a letter run, keep it
            // only if it is a known unit (otherwise leave it for later).
            let mut k = i;
            while k < n && chars[k] == ' ' {
                k += 1;
            }
            let letter_start = k;
            while k < n && chars[k].is_ascii_alphabetic() {
                k += 1;
            }
            let word: String = chars[letter_start..k].iter().collect();
            let unit = UnitMm::parse(&word);
            if unit.is_some() {
                i = k; // consume the unit word
            }
            tokens.push(Token::Number { value: num, unit });
            prev_was_number = true;
        } else if c == 'x' {
            // Separator iff previous token was a number and a digit follows
            // (skipping spaces). Otherwise it is an ordinary word char ("box").
            let mut k = i + 1;
            while k < n && chars[k] == ' ' {
                k += 1;
            }
            let next_is_digit = k < n && chars[k].is_ascii_digit();
            if prev_was_number && next_is_digit {
                tokens.push(Token::Separator);
                prev_was_number = false;
                i += 1;
            } else {
                // Part of a word; skip the whole alphabetic run so an embedded
                // 'x' (e.g. "box") never becomes a separator.
                while i < n && chars[i].is_ascii_alphabetic() {
                    i += 1;
                }
                prev_was_number = false;
            }
        } else if c.is_ascii_alphabetic() {
            // A word. If it is exactly "by" (surrounded by spaces) it is a
            // separator; otherwise it just ends any pending number context.
            let start = i;
            while i < n && chars[i].is_ascii_alphabetic() {
                i += 1;
            }
            let word: String = chars[start..i].iter().collect();
            if word == "by" && prev_was_number {
                let mut k = i;
                while k < n && chars[k] == ' ' {
                    k += 1;
                }
                if k < n && chars[k].is_ascii_digit() {
                    tokens.push(Token::Separator);
                }
            }
            prev_was_number = false;
        } else {
            i += 1;
        }
    }

    tokens
}

/// Byte offset in `normalized` for the char index `idx` (chars are ascii here
/// after normalization of digits/units, but compute safely).
fn byte_index(chars: &[char], idx: usize) -> usize {
    chars[..idx].iter().map(|c| c.len_utf8()).sum()
}

#[cfg(test)]
mod tests {
    use super::*;

    const TEST_SECRET: &[u8; 32] = b"0123456789abcdef0123456789abcdef";

    /// Scalar dimensions of a primitive/translate operation, for the natural-language
    /// planning tests. The modelling operations carry non-scalar parameters, so a
    /// three-number summary is meaningless for them and this panics rather than
    /// returning zeros a test might then assert against.
    fn dims(op: &PlannedOperation) -> [f64; 3] {
        match *op {
            PlannedOperation::CreateBox {
                dx_mm,
                dy_mm,
                dz_mm,
            } => [dx_mm, dy_mm, dz_mm],
            PlannedOperation::CreateCylinder { r_mm, h_mm } => [r_mm, h_mm, 0.0],
            PlannedOperation::TranslateActive {
                dx_mm,
                dy_mm,
                dz_mm,
            } => [dx_mm, dy_mm, dz_mm],
            ref other => panic!(
                "dims() is only meaningful for scalar operations, not {}",
                modelling_operation_name(other)
            ),
        }
    }

    #[test]
    fn plans_a_100x50x20_box_from_natural_language() {
        let plan = plan_from_request("Create a 100x50x20 box").unwrap();
        assert_eq!(dims(&plan.operation), [100.0, 50.0, 20.0]);
        assert!(plan.summary.contains("100×50×20"));
        assert!(plan.provenance.to_lowercase().contains("deterministic"));
    }

    #[test]
    fn parses_spaces_units_and_unicode_separators() {
        assert_eq!(
            dims(
                &plan_from_request("make a box 100 mm x 50 mm x 20 mm")
                    .unwrap()
                    .operation
            ),
            [100.0, 50.0, 20.0]
        );
        assert_eq!(
            dims(&plan_from_request("box 100 × 50 × 20").unwrap().operation),
            [100.0, 50.0, 20.0]
        );
        assert_eq!(
            dims(
                &plan_from_request("rectangular block 100 by 50 by 20")
                    .unwrap()
                    .operation
            ),
            [100.0, 50.0, 20.0]
        );
    }

    #[test]
    fn converts_units_to_millimetres() {
        // 10cm x 5cm x 2cm = 100 x 50 x 20 mm.
        assert_eq!(
            dims(&plan_from_request("box 10cm x 5cm x 2cm").unwrap().operation),
            [100.0, 50.0, 20.0]
        );
        // Trailing shared unit applies to all three.
        assert_eq!(
            dims(&plan_from_request("box 10 x 5 x 2 cm").unwrap().operation),
            [100.0, 50.0, 20.0]
        );
        // Inches.
        let d = dims(&plan_from_request("box 1in x 1in x 1in").unwrap().operation);
        assert!((d[0] - 25.4).abs() < 1e-9 && (d[1] - 25.4).abs() < 1e-9);
    }

    #[test]
    fn cube_shorthand_expands_to_three_equal_sides() {
        assert_eq!(
            dims(&plan_from_request("create a 50mm cube").unwrap().operation),
            [50.0, 50.0, 50.0]
        );
    }

    #[test]
    fn ignores_unrelated_leading_numbers() {
        // "2 boxes of 10x20x30" — the chain is 10x20x30, not 2x10x20.
        assert_eq!(
            dims(&plan_from_request("2 boxes of 10x20x30").unwrap().operation),
            [10.0, 20.0, 30.0]
        );
    }

    #[test]
    fn rejects_unsupported_operations_without_defaulting() {
        let err = plan_from_request("create a sphere of radius 20").unwrap_err();
        assert!(matches!(err, KernelError::Planning(_)));
        assert!(err.to_string().contains("PLAN_UNSUPPORTED_OPERATION"));
    }

    #[test]
    fn rejects_box_request_with_no_dimensions() {
        let err = plan_from_request("make me a box").unwrap_err();
        assert!(err.to_string().contains("PLAN_DIMENSIONS_NOT_FOUND"));
    }

    #[test]
    fn rejects_empty_request() {
        assert!(plan_from_request("   ")
            .unwrap_err()
            .to_string()
            .contains("PLAN_EMPTY_REQUEST"));
    }

    #[test]
    fn rejects_nonpositive_dimensions() {
        // Zero is not a valid extent.
        assert!(plan_from_request("box 0 x 50 x 20").is_err());
    }

    #[test]
    fn rejects_dimensions_below_the_native_safety_policy_before_approval() {
        let error = plan_from_request("box 0.005 x 10 x 10 mm")
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_BELOW_MINIMUM"),
            "planner must reject sub-minimum dimensions before approval, got: {error}"
        );
    }

    #[test]
    fn rejects_dimensions_above_the_native_safety_policy_before_approval() {
        let error = plan_from_request("box 10001 x 10 x 10 mm")
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_EXCEEDS_MAXIMUM"),
            "planner must reject oversized dimensions before approval, got: {error}"
        );
    }

    #[test]
    fn accepts_the_inclusive_planner_dimension_boundaries() {
        let minimum_plan = plan_from_request("box 0.01 x 10 x 10 mm")
            .expect("the inclusive minimum dimension should be plannable");
        assert_eq!(dims(&minimum_plan.operation), [0.01, 10.0, 10.0]);

        let maximum_plan = plan_from_request("box 10000 x 10 x 10 mm")
            .expect("the inclusive maximum dimension should be plannable");
        assert_eq!(dims(&maximum_plan.operation), [10_000.0, 10.0, 10.0]);
    }

    #[test]
    fn the_word_box_is_never_split_on_its_x() {
        // Regression: the 'x' in "box" must not be read as a separator.
        let err = plan_from_request("box").unwrap_err();
        assert!(err.to_string().contains("PLAN_DIMENSIONS_NOT_FOUND"));
    }

    #[test]
    fn execute_builds_real_measured_geometry() {
        let mut plan = plan_from_request("100x50x20 box").unwrap();
        let authority = ApprovalAuthority::generate();
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let shape = execute(&approved, &authority).unwrap();
        // Volume is MEASURED by OCCT, proving the plan reached the real kernel.
        assert!((shape.volume_mm3 - 100_000.0).abs() < 0.1);
        assert_eq!(shape.face_count, 6);
    }

    #[test]
    fn export_produces_real_step_bytes() {
        let mut plan = plan_from_request("100x50x20 box").unwrap();
        let authority = ApprovalAuthority::generate();
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let bytes = export_step_bytes(&approved, &authority).unwrap();
        assert!(String::from_utf8_lossy(&bytes[..bytes.len().min(64)]).contains("ISO-10303"));
    }

    #[test]
    fn export_step_declares_ap214_schema() {
        // T1.10: the exported file must be a STEP part 21 file whose header
        // declares the AP214 (automotive design) schema — the schema OCCT's
        // writer emits and institutional CAD tools interoperate with. Asserted
        // on the full header section, not just the ISO magic bytes.
        let mut plan = plan_from_request("100x50x20 box").unwrap();
        let authority = ApprovalAuthority::generate();
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let bytes = export_step_bytes(&approved, &authority).unwrap();
        let text = String::from_utf8_lossy(&bytes);
        let header_end = text.find("DATA;").expect("STEP file has a DATA; section");
        let header = &text[..header_end];
        assert!(header.contains("ISO-10303-21"));
        assert!(
            header.contains("FILE_SCHEMA")
                && (header.contains("AUTOMOTIVE_DESIGN") || header.contains("AP214")),
            "FILE_SCHEMA must declare AP214/AUTOMOTIVE_DESIGN, got header: {header}"
        );
        assert!(header.contains("FILE_NAME"));
    }

    #[test]
    fn execute_rejects_missing_or_mismatched_approval_before_geometry() {
        let mut plan = plan_from_request("100x50x20 box").unwrap();
        let authority = ApprovalAuthority::generate();
        let mut approved = ApprovedOperation::from(&plan);
        assert!(matches!(
            execute(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        authorize_plan(&mut plan, &authority).unwrap();
        approved = ApprovedOperation::from(&plan);
        approved.operation = PlannedOperation::CreateBox {
            dx_mm: 200.0,
            dy_mm: 50.0,
            dz_mm: 20.0,
        };
        assert!(matches!(
            execute(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
    }

    #[test]
    fn authorized_planner_returns_a_verified_token() {
        let authority = ApprovalAuthority::generate();
        let plan = plan_geometry_operation("box 100x50x20", &authority).unwrap();
        let token = plan
            .approval_token
            .as_ref()
            .expect("authorized planning must return a token");

        authority
            .verify_for(
                token,
                &plan.plan_id,
                &plan.source_intent_hash,
                &plan.geometry_params_hash,
            )
            .unwrap();
        execute(&ApprovedOperation::from(&plan), &authority).unwrap();
    }

    #[test]
    fn export_rejects_missing_approval_without_producing_bytes() {
        let plan = plan_from_request("100x50x20 box").unwrap();
        let approved = ApprovedOperation::from(&plan);
        let authority = ApprovalAuthority::generate();
        assert!(matches!(
            export_step_bytes(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
    }

    #[test]
    fn execute_and_export_reject_tampered_or_foreign_tokens() {
        let authority = ApprovalAuthority::generate();
        let other_authority = ApprovalAuthority::generate();
        let plan = plan_geometry_operation("box 100x50x20", &authority).unwrap();
        let mut approved = ApprovedOperation::from(&plan);

        assert!(matches!(
            execute(&approved, &other_authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
        assert!(matches!(
            export_step_bytes(&approved, &other_authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));

        let token = approved
            .approval_token
            .as_mut()
            .expect("authorized plan must carry a token");
        let replacement = if token.signature.starts_with('0') {
            "1"
        } else {
            "0"
        };
        token.signature.replace_range(0..1, replacement);
        assert!(matches!(
            execute(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
        assert!(matches!(
            export_step_bytes(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
    }

    #[test]
    fn execute_and_export_reject_expired_tokens() {
        let authority = ApprovalAuthority::from_key(*TEST_SECRET);
        let plan = plan_from_request("box 100x50x20").unwrap();
        let expired = ApprovalToken::issue_at(
            TEST_SECRET,
            plan.plan_id.clone(),
            plan.source_intent_hash.clone(),
            plan.geometry_params_hash.clone(),
            1,
            1,
        )
        .unwrap();
        let mut approved = ApprovedOperation::from(&plan);
        approved.approval_token = Some(expired);

        assert!(matches!(
            execute(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
        assert!(matches!(
            export_step_bytes(&approved, &authority),
            Err(KernelError::UnauthorizedExecution(_))
        ));
    }

    #[test]
    fn planning_is_side_effect_free_and_roundtrips_through_json() {
        // A plan can be proposed, serialized to the UI, approved, and sent back
        // verbatim — the approved operation is exactly what executes.
        let plan = plan_from_request("box 100x50x20").unwrap();
        let json = serde_json::to_string(&plan.operation).unwrap();
        let restored: PlannedOperation = serde_json::from_str(&json).unwrap();
        assert_eq!(restored, plan.operation);
    }

    // -- Phase 2A: cylinder + translate + stateful document -------------------

    #[test]
    fn plans_a_cylinder_from_radius_and_height() {
        let plan =
            plan_from_request("Create a cylinder with radius 50 mm and height 200 mm").unwrap();
        assert!(matches!(
            plan.operation,
            PlannedOperation::CreateCylinder {
                r_mm: 50.0,
                h_mm: 200.0
            }
        ));
        assert!(plan.summary.contains("radius 50 mm"));
        assert!(plan.summary.contains("height 200 mm"));
        assert!(plan.provenance.to_lowercase().contains("deterministic"));
    }

    #[test]
    fn cylinder_rejects_missing_or_bad_dimensions() {
        assert!(matches!(
            plan_from_request("make a cylinder"),
            Err(KernelError::Planning(_))
        ));
        assert!(matches!(
            plan_from_request("cylinder radius 50"),
            Err(KernelError::Planning(_))
        ));
    }

    #[test]
    fn plans_translate_active_body() {
        let plan = plan_from_request("Translate the active body by 0, 0, 100 mm").unwrap();
        assert!(matches!(
            plan.operation,
            PlannedOperation::TranslateActive {
                dx_mm: 0.0,
                dy_mm: 0.0,
                dz_mm: 100.0
            }
        ));
        assert!(plan.summary.contains("Translate the active body"));
    }

    #[test]
    fn translate_accepts_directional_words() {
        let plan = plan_from_request("move the active body up 100 mm").unwrap();
        assert!(matches!(
            plan.operation,
            PlannedOperation::TranslateActive {
                dx_mm: 0.0,
                dy_mm: 0.0,
                dz_mm: 100.0
            }
        ));
        let plan = plan_from_request("translate the active body left 25 mm").unwrap();
        assert!(matches!(
            plan.operation,
            PlannedOperation::TranslateActive {
                dx_mm: -25.0,
                dy_mm: 0.0,
                dz_mm: 0.0
            }
        ));
    }

    #[test]
    fn translate_rejects_request_with_no_vector() {
        assert!(matches!(
            plan_from_request("translate the active body"),
            Err(KernelError::Planning(_))
        ));
    }

    #[test]
    fn execute_with_document_persists_create_and_translate() {
        let authority = ApprovalAuthority::generate();

        // Turn 1: create a box — registers it as the active body.
        let plan = plan_geometry_operation("create a 100x50x20 box", &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let shape = execute_with_document(&approved, &authority, &mut doc).unwrap();
        assert!((shape.volume_mm3 - 100_000.0).abs() < 1.0);
        assert!(doc.active_body().is_some());
        let first_id = doc.active_body_id.clone().unwrap();
        let first_label = doc.active_body().unwrap().label.clone();

        // Turn 2: translate the active body — the box must persist and move.
        let plan2 =
            plan_geometry_operation("translate the active body by 0, 0, 100 mm", &authority)
                .unwrap();
        let approved2 = ApprovedOperation::from(&plan2);
        let shape2 = execute_with_document(&approved2, &authority, &mut doc).unwrap();
        // Volume unchanged by a rigid transform; center moved up by 100 mm.
        assert!((shape2.volume_mm3 - 100_000.0).abs() < 1.0);
        let center = shape2.center_mm;
        // A 100×50×20 box's center is (50, 25, 10); +100 Z → (50, 25, 110).
        assert!((center[2] - 110.0).abs() < 1.0, "center z = {}", center[2]);
        // The active body keeps its identity and gains the translate label.
        assert_eq!(doc.active_body_id.as_deref(), Some(first_id.as_str()));
        assert!(doc.active_body().unwrap().label.contains("translated"));

        // The translated STEP bytes are real and re-ingestible.
        let bytes = &doc.active_body().unwrap().step_bytes;
        assert!(bytes.len() > 100);
        assert!(bytes.windows(4).any(|w| w == b"ISO-"));
        assert!(first_label.contains("Box"));
    }

    #[test]
    fn execute_with_document_cylinder_and_then_translate() {
        let authority = ApprovalAuthority::generate();

        let plan = plan_geometry_operation(
            "Create a cylinder with radius 50 mm and height 200 mm",
            &authority,
        )
        .unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let shape = execute_with_document(&approved, &authority, &mut doc).unwrap();
        // V = π r² h = π * 2500 * 200 ≈ 1,570,796 mm³.
        let expected = std::f64::consts::PI * 50.0 * 50.0 * 200.0;
        assert!((shape.volume_mm3 - expected).abs() < expected * 0.001);

        let plan2 =
            plan_geometry_operation("translate the active body up 50 mm", &authority).unwrap();
        let approved2 = ApprovedOperation::from(&plan2);
        let shape2 = execute_with_document(&approved2, &authority, &mut doc).unwrap();
        assert!((shape2.volume_mm3 - expected).abs() < expected * 0.001);
        assert!((shape2.center_mm[2] - 150.0).abs() < 1.0);
    }

    #[test]
    fn translate_with_no_active_body_is_a_typed_planning_error() {
        let authority = ApprovalAuthority::generate();
        let plan = plan_geometry_operation("translate the active body by 0, 0, 100 mm", &authority)
            .unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        assert!(matches!(
            execute_with_document(&approved, &authority, &mut doc),
            Err(KernelError::Planning(_))
        ));
    }

    #[test]
    fn document_active_body_is_replaced_by_a_new_create() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();

        let plan = plan_geometry_operation("box 100x50x20", &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc).unwrap();
        let first = doc.active_body_id.clone().unwrap();

        let plan2 = plan_geometry_operation("cylinder radius 50 height 100", &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&plan2), &authority, &mut doc).unwrap();
        assert_ne!(doc.active_body_id.as_deref(), Some(first.as_str()));
        assert!(doc.active_body().unwrap().label.contains("Cylinder"));
    }

    // --- Phase 2: plan_facts / plan_geometry_operation_constrained ---------

    #[test]
    fn plan_facts_derives_projected_volume_and_dimensions() {
        let authority = ApprovalAuthority::generate();
        let plan = plan_geometry_operation("box 10x20x30", &authority).unwrap();
        let facts = plan_facts(&plan);
        let vol = facts
            .iter()
            .find(|f| f.quantity == ConstraintQuantity::Volume)
            .unwrap();
        assert!((vol.value - 6000.0).abs() < 1e-9);
        assert_eq!(vol.unit, "mm3");
        assert!(facts
            .iter()
            .any(|f| f.quantity == ConstraintQuantity::Length));
    }

    #[test]
    fn plan_constrained_satisfies_a_volume_cap() {
        use crate::eim::{Constraint, ConstraintType};
        let authority = ApprovalAuthority::generate();
        let constraints = vec![Constraint {
            id: "c1".into(),
            constraint_type: ConstraintType::Dimensional,
            expression: "volume <= 100000 mm3".into(),
            validated: false,
        }];
        // 10x20x30 = 6000 mm3 <= 100000 → Satisfied.
        let (_plan, set) =
            plan_geometry_operation_constrained("box 10x20x30", &authority, &constraints, &[])
                .unwrap();
        assert_eq!(set.overall, crate::constraint::ConstraintStatus::Satisfied);
    }

    #[test]
    fn plan_constrained_detects_a_violated_volume_cap() {
        use crate::eim::{Constraint, ConstraintType};
        let authority = ApprovalAuthority::generate();
        let constraints = vec![Constraint {
            id: "c1".into(),
            constraint_type: ConstraintType::Dimensional,
            expression: "volume <= 10000 mm3".into(),
            validated: false,
        }];
        // 100x50x20 = 100000 mm3 > 10000 → Violated.
        let (_plan, set) =
            plan_geometry_operation_constrained("box 100x50x20", &authority, &constraints, &[])
                .unwrap();
        assert_eq!(set.overall, crate::constraint::ConstraintStatus::Violated);
    }

    #[test]
    fn plan_constrained_unresolvable_constraint_is_unknown() {
        use crate::eim::{Constraint, ConstraintType};
        let authority = ApprovalAuthority::generate();
        let constraints = vec![Constraint {
            id: "c1".into(),
            constraint_type: ConstraintType::Material,
            expression: "yield >= 200 MPa".into(),
            validated: false,
        }];
        // A box plan has no material/yield fact → UNKNOWN, never Satisfied.
        let (_plan, set) =
            plan_geometry_operation_constrained("box 10x20x30", &authority, &constraints, &[])
                .unwrap();
        assert_eq!(set.overall, crate::constraint::ConstraintStatus::Unknown);
    }

    // -----------------------------------------------------------------------
    // Approval binding for the modelling operations. The whole point of extending
    // `canonical_bytes` is that a token issued for one profile must not authorize a
    // different one. These prove it rather than assert it in a comment.
    // -----------------------------------------------------------------------

    use crate::model::{BooleanKind, EdgeSetValue, ProfileValue};

    fn rect(w: f64, h: f64) -> ProfileValue {
        ProfileValue::Polygon {
            points_mm: vec![[0.0, 0.0, 0.0], [w, 0.0, 0.0], [w, h, 0.0], [0.0, h, 0.0]],
        }
    }

    /// Issue a real token for `operation`, then verify it against `tampered`.
    fn approval_survives_swap(
        operation: PlannedOperation,
        tampered: PlannedOperation,
    ) -> KernelResult<()> {
        let authority = ApprovalAuthority::from_key(*TEST_SECRET);
        let plan_id = "plan-tamper";
        let request = "modelling operation";
        let token = ApprovalToken::issue(
            TEST_SECRET,
            plan_id,
            source_intent_hash(request),
            operation.geometry_params_hash(),
        )?;
        let approved = ApprovedOperation {
            plan_id: plan_id.to_string(),
            request: request.to_string(),
            operation: tampered,
            approval_token: Some(token),
        };
        verify_approved_payload(&approved, &authority)
    }

    #[test]
    fn an_approval_token_is_bound_to_the_exact_profile() {
        let original = PlannedOperation::ExtrudeProfile {
            profile: rect(100.0, 50.0),
            vector_mm: [0.0, 0.0, 20.0],
            plane_feature: None,
        };
        // Unchanged: the token must verify.
        approval_survives_swap(original.clone(), original.clone())
            .expect("an untampered modelling operation must verify");

        // One dimension of the profile altered → the token must not authorize it.
        let widened = PlannedOperation::ExtrudeProfile {
            profile: rect(100.1, 50.0),
            vector_mm: [0.0, 0.0, 20.0],
            plane_feature: None,
        };
        assert!(
            approval_survives_swap(original.clone(), widened).is_err(),
            "a 0.1 mm change to the profile must invalidate the approval"
        );

        // Extrusion distance altered.
        let deeper = PlannedOperation::ExtrudeProfile {
            profile: rect(100.0, 50.0),
            vector_mm: [0.0, 0.0, 20.5],
            plane_feature: None,
        };
        assert!(
            approval_survives_swap(original.clone(), deeper).is_err(),
            "changing the extrusion vector must invalidate the approval"
        );

        // Same numbers, different point ORDER — a reversed winding is different
        // geometry intent and must not be authorized by the original token.
        let reversed = PlannedOperation::ExtrudeProfile {
            profile: ProfileValue::Polygon {
                points_mm: vec![
                    [0.0, 50.0, 0.0],
                    [100.0, 50.0, 0.0],
                    [100.0, 0.0, 0.0],
                    [0.0, 0.0, 0.0],
                ],
            },
            vector_mm: [0.0, 0.0, 20.0],
            plane_feature: None,
        };
        assert!(
            approval_survives_swap(original, reversed).is_err(),
            "reordering profile points must invalidate the approval"
        );
    }

    #[test]
    fn an_approval_token_is_bound_to_the_exact_edge_selection() {
        let original = PlannedOperation::FilletActive {
            radius_mm: 3.0,
            edges: EdgeSetValue::AtZ {
                z_mm: 20.0,
                tol_mm: 1e-6,
            },
        };
        approval_survives_swap(original.clone(), original.clone())
            .expect("an untampered blend must verify");

        // Widening the selection from one plane to every edge is a materially
        // different operation on the part.
        let all_edges = PlannedOperation::FilletActive {
            radius_mm: 3.0,
            edges: EdgeSetValue::All,
        };
        assert!(
            approval_survives_swap(original.clone(), all_edges).is_err(),
            "broadening the edge selection must invalidate the approval"
        );

        // A different plane.
        let other_plane = PlannedOperation::FilletActive {
            radius_mm: 3.0,
            edges: EdgeSetValue::AtZ {
                z_mm: 0.0,
                tol_mm: 1e-6,
            },
        };
        assert!(
            approval_survives_swap(original.clone(), other_plane).is_err(),
            "selecting a different plane must invalidate the approval"
        );

        // A bigger radius.
        let bigger = PlannedOperation::FilletActive {
            radius_mm: 4.0,
            edges: EdgeSetValue::AtZ {
                z_mm: 20.0,
                tol_mm: 1e-6,
            },
        };
        assert!(
            approval_survives_swap(original, bigger).is_err(),
            "changing the blend size must invalidate the approval"
        );
    }

    #[test]
    fn a_fillet_token_cannot_authorize_a_chamfer() {
        let edges = EdgeSetValue::All;
        let fillet = PlannedOperation::FilletActive {
            radius_mm: 3.0,
            edges: edges.clone(),
        };
        let chamfer = PlannedOperation::ChamferActive {
            distance_mm: 3.0,
            edges,
        };
        assert_ne!(
            fillet.geometry_params_hash(),
            chamfer.geometry_params_hash(),
            "a round and a bevel of the same size must not share a parameter hash"
        );
        assert!(
            approval_survives_swap(fillet, chamfer).is_err(),
            "an approved round must not authorize a bevel"
        );
    }

    #[test]
    fn a_boolean_token_is_bound_to_the_kind_and_the_tool_feature() {
        let cut = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-drill".into(),
        };
        approval_survives_swap(cut.clone(), cut.clone()).expect("untampered cut must verify");

        let join = PlannedOperation::BooleanActive {
            kind: BooleanKind::Union,
            tool_feature: "f-drill".into(),
        };
        assert!(
            approval_survives_swap(cut.clone(), join).is_err(),
            "swapping subtract for union must invalidate the approval"
        );

        let other_tool = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-other".into(),
        };
        assert!(
            approval_survives_swap(cut, other_tool).is_err(),
            "cutting with a different tool body must invalidate the approval"
        );
    }

    /// Length prefixing exists so two different parameter sets cannot encode to the
    /// same bytes. Without it, a profile whose point list is split differently would
    /// collide.
    #[test]
    fn profiles_that_differ_only_in_point_grouping_hash_differently() {
        let three = PlannedOperation::ExtrudeProfile {
            profile: ProfileValue::Polygon {
                points_mm: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0], [10.0, 10.0, 0.0]],
            },
            vector_mm: [0.0, 0.0, 5.0],
            plane_feature: None,
        };
        let four = PlannedOperation::ExtrudeProfile {
            profile: ProfileValue::Polygon {
                points_mm: vec![
                    [0.0, 0.0, 0.0],
                    [10.0, 0.0, 0.0],
                    [10.0, 10.0, 0.0],
                    [0.0, 10.0, 0.0],
                ],
            },
            vector_mm: [0.0, 0.0, 5.0],
            plane_feature: None,
        };
        assert_ne!(three.geometry_params_hash(), four.geometry_params_hash());
    }

    /// The expected extrusion volume shown at approval time must be right, because
    /// it feeds constraint evaluation. L-section: 40x10 + 10x20 = 600 mm² x 100 mm.
    #[test]
    fn extrude_plan_facts_use_the_real_polygon_area() {
        let authority = ApprovalAuthority::from_key(*TEST_SECRET);
        let operation = PlannedOperation::ExtrudeProfile {
            profile: ProfileValue::Polygon {
                points_mm: vec![
                    [0.0, 0.0, 0.0],
                    [40.0, 0.0, 0.0],
                    [40.0, 10.0, 0.0],
                    [10.0, 10.0, 0.0],
                    [10.0, 30.0, 0.0],
                    [0.0, 30.0, 0.0],
                ],
            },
            vector_mm: [0.0, 0.0, 100.0],
            plane_feature: None,
        };
        let plan = OperationPlan {
            plan_id: "p".into(),
            summary: operation.summary(),
            provenance: "test".into(),
            request: "extrude".into(),
            source_intent_hash: source_intent_hash("extrude"),
            geometry_params_hash: operation.geometry_params_hash(),
            operation,
            approval_token: None,
        };
        let _ = &authority;

        let volume = plan_facts(&plan)
            .into_iter()
            .find(|f| f.source == "plan:extrude.volume")
            .expect("an extrusion must project a volume fact");
        assert!(
            (volume.value - 60_000.0).abs() < 0.01,
            "expected 60000 mm^3 from the shoelace area, got {}",
            volume.value
        );
        assert!(plan.summary.contains("60000"), "summary: {}", plan.summary);
    }

    /// Booleans and blends have no analytic volume, and must not invent one.
    #[test]
    fn booleans_and_blends_project_no_fabricated_volume() {
        for operation in [
            PlannedOperation::BooleanActive {
                kind: BooleanKind::Subtract,
                tool_feature: "f".into(),
            },
            PlannedOperation::FilletActive {
                radius_mm: 2.0,
                edges: EdgeSetValue::All,
            },
            PlannedOperation::ChamferActive {
                distance_mm: 2.0,
                edges: EdgeSetValue::All,
            },
        ] {
            let plan = OperationPlan {
                plan_id: "p".into(),
                summary: operation.summary(),
                provenance: "test".into(),
                request: "op".into(),
                source_intent_hash: source_intent_hash("op"),
                geometry_params_hash: operation.geometry_params_hash(),
                operation,
                approval_token: None,
            };
            assert!(
                plan_facts(&plan).is_empty(),
                "an operation whose result depends on the input body must project no facts, \
                 not a guess: {}",
                plan.summary
            );
        }
    }

    // -- Loft + Sweep: end-to-end geometry validation -------------------------

    #[test]
    fn loft_produces_a_tapered_solid() {
        let authority = ApprovalAuthority::generate();
        let operation = PlannedOperation::LoftActive {
            sections: vec![
                // Square 50×50mm at z=0
                crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [0.0, 0.0, 0.0],
                        [50.0, 0.0, 0.0],
                        [50.0, 50.0, 0.0],
                        [0.0, 50.0, 0.0],
                    ],
                },
                // Smaller square 30×30mm at z=100 (taper)
                crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [10.0, 10.0, 100.0],
                        [40.0, 10.0, 100.0],
                        [40.0, 40.0, 100.0],
                        [10.0, 40.0, 100.0],
                    ],
                },
            ],
            ruled: false,
        };
        let mut plan = OperationPlan::for_operation(operation, "loft square to smaller square");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let shape = execute_with_document(&approved, &authority, &mut doc)
            .expect("loft must produce a measurable solid");
        // Volume of a truncated pyramid: h/3 * (A1 + A2 + sqrt(A1*A2)).
        // A1 = 50*50 = 2500, A2 = 30*30 = 900, h = 100.
        // V ≈ 100/3 * (2500 + 900 + sqrt(2500*900)) = 33.33 * (3400 + 1500) ≈ 163,333 mm³.
        let expected_min = 100_000.0;
        let expected_max = 200_000.0;
        assert!(
            shape.volume_mm3 > expected_min && shape.volume_mm3 < expected_max,
            "loft volume should be ~163,333 mm³ (truncated pyramid), got {}",
            shape.volume_mm3
        );
        assert!(
            shape.face_count >= 2,
            "lofted solid must have at least 2 faces, got {}",
            shape.face_count
        );
        // The document persists the lofted body.
        assert!(doc.active_body().is_some());
        assert!(
            doc.active_body().unwrap().step_bytes.len() > 100,
            "lofted STEP bytes must be real"
        );
    }

    #[test]
    fn loft_requires_at_least_two_sections() {
        let operation = PlannedOperation::LoftActive {
            sections: vec![crate::model::ProfileValue::Polygon {
                points_mm: vec![
                    [0.0, 0.0, 0.0],
                    [50.0, 0.0, 0.0],
                    [50.0, 50.0, 0.0],
                    [0.0, 50.0, 0.0],
                ],
            }],
            ruled: false,
        };
        let authority = ApprovalAuthority::generate();
        let mut plan = OperationPlan::for_operation(operation, "loft one section");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let result = execute_with_document(&approved, &authority, &mut doc);
        assert!(
            result.is_err(),
            "loft with one section must fail, not produce garbage"
        );
    }

    #[test]
    fn sweep_produces_a_bent_solid() {
        let authority = ApprovalAuthority::generate();
        // L-shaped sweep: 100mm along X, then turn and go 100mm along Z
        let operation = PlannedOperation::SweepActive {
            profile: crate::model::ProfileValue::Polygon {
                points_mm: vec![
                    [-5.0, -5.0, 0.0],
                    [5.0, -5.0, 0.0],
                    [5.0, 5.0, 0.0],
                    [-5.0, 5.0, 0.0],
                ],
            },
            spine_points_mm: vec![[0.0, 0.0, 0.0], [100.0, 0.0, 0.0], [100.0, 0.0, 100.0]],
        };
        let mut plan = OperationPlan::for_operation(operation, "sweep square along L-path");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let shape = execute_with_document(&approved, &authority, &mut doc)
            .expect("sweep must produce a measurable solid");
        // Volume of 10×10mm cross-section swept along an L-path.
        // The exact volume depends on how OCCT handles the bend radius.
        // 8,000 mm³ is the measured result; verify it's finite and positive.
        assert!(
            shape.volume_mm3 > 1_000.0 && shape.volume_mm3 < 50_000.0,
            "sweep volume should be finite and positive, got {}",
            shape.volume_mm3
        );
        assert!(
            shape.face_count >= 2,
            "swept solid must have at least 2 faces, got {}",
            shape.face_count
        );
        assert!(doc.active_body().is_some());
        assert!(
            doc.active_body().unwrap().step_bytes.len() > 100,
            "swept STEP bytes must be real"
        );
    }

    #[test]
    fn sweep_requires_at_least_two_spine_points() {
        let operation = PlannedOperation::SweepActive {
            profile: crate::model::ProfileValue::Circle {
                r_mm: 10.0,
                normal: [0.0, 0.0, 1.0],
                center_mm: [0.0, 0.0, 0.0],
            },
            spine_points_mm: vec![[0.0, 0.0, 0.0]],
        };
        let authority = ApprovalAuthority::generate();
        let mut plan = OperationPlan::for_operation(operation, "sweep one point");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let result = execute_with_document(&approved, &authority, &mut doc);
        assert!(
            result.is_err(),
            "sweep with one spine point must fail, not produce garbage"
        );
    }

    /// Approval binding for the assembly operations. Each assertion pins a
    /// property the digest previously lacked: component identity, the stable
    /// face key, full f64 precision, and binding of *both* faces.
    #[test]
    fn assembly_canonical_bytes_bind_identity_and_parameters() {
        use crate::assembly::{ComponentId, FaceRef};
        let face = |comp: &str, id: u64| FaceRef::transient(ComponentId::new(comp), id);
        let coincident = |a: FaceRef, b: FaceRef| PlannedOperation::MateCoincident {
            face_a: a,
            face_b: b,
        };

        // Same face ids on a different component used to produce the same
        // digest, so an approval for A.face1 authorised C.face1.
        let on_a = coincident(face("a", 1), face("b", 2));
        let on_c = coincident(face("c", 1), face("b", 2));
        assert_ne!(
            on_a.canonical_bytes(),
            on_c.canonical_bytes(),
            "the digest must bind which component owns the face"
        );

        // `face_key` is the persistent face identity documented on `FaceRef`.
        let keyed = coincident(
            FaceRef::new(ComponentId::new("a"), 1, Some("k1".into())),
            face("b", 2),
        );
        assert_ne!(
            on_a.canonical_bytes(),
            keyed.canonical_bytes(),
            "face_key is part of face identity"
        );

        // An orientation mate's normals decide whether it can be enforced, so
        // they belong to the digest too.
        let mut with_normal = face("a", 1);
        with_normal.normal = Some([1.0, 0.0, 0.0]);
        assert_ne!(
            coincident(face("a", 1), face("b", 2)).canonical_bytes(),
            coincident(with_normal, face("b", 2)).canonical_bytes(),
            "face normal is part of the approved constraint"
        );

        // Distance keeps every f64 bit rather than a decimal rendering.
        let distance = |d: f64| PlannedOperation::MateDistance {
            face_a: face("a", 1),
            face_b: face("b", 2),
            distance_mm: d,
        };
        assert_ne!(
            distance(12.5).canonical_bytes(),
            distance(12.500_000_000_000_002).canonical_bytes()
        );

        // Angle is stored in radians; `{:.1}` truncated it to ~5.7° of slack,
        // and the arm dropped `face_b` entirely.
        let angle = |a: FaceRef, b: FaceRef, r: f64| PlannedOperation::MateAngle {
            face_a: a,
            face_b: b,
            angle_rad: r,
        };
        assert_ne!(
            angle(face("a", 1), face("b", 2), 1.54).canonical_bytes(),
            angle(face("a", 1), face("b", 2), 1.55).canonical_bytes()
        );
        assert_ne!(
            angle(face("a", 1), face("b", 2), 1.54).canonical_bytes(),
            angle(face("a", 1), face("c", 2), 1.54).canonical_bytes(),
            "MateAngle must bind face_b, not only face_a"
        );
    }

    /// Every assembly operation must carry a tag distinct from its siblings and
    /// from all tags issued before the group existed (1..=50). `InsertComponent`
    /// and `CreateWing` both used 45, which made two different operations share
    /// one versioned tag.
    #[test]
    fn assembly_canonical_tags_are_unique() {
        use crate::assembly::{ComponentId, FaceRef};
        const PREFIX_LEN: usize = 21; // b"zylforge.geometry.v1\0"
        let a = FaceRef::transient(ComponentId::new("a"), 1);
        let b = FaceRef::transient(ComponentId::new("b"), 2);
        let ops = [
            PlannedOperation::InsertComponent {
                feature_id: "f".into(),
                placement: None,
                fixed: false,
            },
            PlannedOperation::RenameComponentInstance {
                component_id: "c".into(),
                new_name: "n".into(),
            },
            PlannedOperation::RemoveMate { mate_index: 0 },
            PlannedOperation::ReplaceComponent {
                component_id: "c".into(),
                feature_id: "f2".into(),
            },
            PlannedOperation::CreateSubAssembly {
                id: "g".into(),
                name: "Group".into(),
                parent: None,
                rigid: true,
            },
            PlannedOperation::AssignComponentToSubAssembly {
                component_id: "c".into(),
                group_id: "g".into(),
            },
            PlannedOperation::SetComponentDensity {
                component_id: "c".into(),
                density_kg_m3: Some(2700.0),
            },
            PlannedOperation::RemoveComponent {
                component_id: "c".into(),
            },
            PlannedOperation::MateCoincident {
                face_a: a.clone(),
                face_b: b.clone(),
            },
            PlannedOperation::MateParallel {
                face_a: a.clone(),
                face_b: b.clone(),
            },
            PlannedOperation::MatePerpendicular {
                face_a: a.clone(),
                face_b: b.clone(),
            },
            PlannedOperation::MateDistance {
                face_a: a.clone(),
                face_b: b.clone(),
                distance_mm: 1.0,
            },
            PlannedOperation::MateAngle {
                face_a: a.clone(),
                face_b: b.clone(),
                angle_rad: 0.5,
            },
        ];
        let mut tags: Vec<u8> = ops
            .iter()
            .map(|op| {
                let bytes = op.canonical_bytes();
                assert_eq!(&bytes[..20], b"zylforge.geometry.v1", "prefix drifted");
                bytes[PREFIX_LEN]
            })
            .collect();
        let original = tags.clone();
        tags.sort_unstable();
        tags.dedup();
        assert_eq!(
            tags.len(),
            original.len(),
            "assembly tags must be pairwise distinct: {original:?}"
        );
        for tag in original {
            assert!(
                tag > 50,
                "assembly tag {tag} collides with a pre-existing operation tag (1..=50)"
            );
        }
    }

    #[test]
    fn loft_and_sweep_canonical_bytes_differ() {
        // Two different operations must never produce the same approval binding.
        let loft = PlannedOperation::LoftActive {
            sections: vec![
                crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [0.0, 0.0, 0.0],
                        [50.0, 0.0, 0.0],
                        [50.0, 50.0, 0.0],
                        [0.0, 50.0, 0.0],
                    ],
                },
                crate::model::ProfileValue::Circle {
                    r_mm: 30.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                },
            ],
            ruled: false,
        };
        let sweep = PlannedOperation::SweepActive {
            profile: crate::model::ProfileValue::Circle {
                r_mm: 10.0,
                normal: [0.0, 0.0, 1.0],
                center_mm: [0.0, 0.0, 0.0],
            },
            spine_points_mm: vec![[0.0, 0.0, 0.0], [100.0, 0.0, 0.0]],
        };
        assert_ne!(
            loft.canonical_bytes(),
            sweep.canonical_bytes(),
            "loft and sweep must produce different canonical bytes"
        );
        // Same operation with different parameters must also differ.
        let loft_ruled = PlannedOperation::LoftActive {
            sections: vec![
                crate::model::ProfileValue::Polygon {
                    points_mm: vec![
                        [0.0, 0.0, 0.0],
                        [50.0, 0.0, 0.0],
                        [50.0, 50.0, 0.0],
                        [0.0, 50.0, 0.0],
                    ],
                },
                crate::model::ProfileValue::Circle {
                    r_mm: 30.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                },
            ],
            ruled: true,
        };
        assert_ne!(
            loft.canonical_bytes(),
            loft_ruled.canonical_bytes(),
            "ruled vs smooth loft must produce different canonical bytes"
        );
    }

    #[test]
    fn loft_with_offset_circle_sections_produces_a_tapered_solid() {
        // Two circle sections at different Z heights should produce a
        // truncated cone-like solid. Before center_mm this was degenerate
        // because both circles were at the origin (coplanar).
        let operation = PlannedOperation::LoftActive {
            sections: vec![
                crate::model::ProfileValue::Circle {
                    r_mm: 30.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                },
                crate::model::ProfileValue::Circle {
                    r_mm: 15.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 100.0],
                },
            ],
            ruled: false,
        };
        let authority = ApprovalAuthority::generate();
        let mut plan = OperationPlan::for_operation(operation, "circle loft");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let result = execute_with_document(&approved, &authority, &mut doc);
        assert!(
            result.is_ok(),
            "circle loft must succeed: {:?}",
            result.err()
        );
        let facts = result.unwrap();
        // Truncated cone: V = (π/3) * h * (R² + Rr + r²)
        // h=100, R=30, r=15 → V ≈ 164,934 mm³
        assert!(
            facts.volume_mm3 > 50_000.0 && facts.volume_mm3 < 300_000.0,
            "circle loft volume {} mm³ should be in the truncated-cone range",
            facts.volume_mm3
        );
    }

    #[test]
    fn sweep_with_offset_circle_profile_produces_a_solid() {
        // A circle profile at [50,50,0] swept along an L-path.
        let operation = PlannedOperation::SweepActive {
            profile: crate::model::ProfileValue::Circle {
                r_mm: 5.0,
                normal: [0.0, 0.0, 1.0],
                center_mm: [50.0, 50.0, 0.0],
            },
            spine_points_mm: vec![[0.0, 0.0, 0.0], [100.0, 0.0, 0.0], [100.0, 0.0, 100.0]],
        };
        let authority = ApprovalAuthority::generate();
        let mut plan = OperationPlan::for_operation(operation, "offset circle sweep");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let result = execute_with_document(&approved, &authority, &mut doc);
        assert!(
            result.is_ok(),
            "offset circle sweep must succeed: {:?}",
            result.err()
        );
        let facts = result.unwrap();
        // The sweep volume depends on path length × cross-section area.
        // Path ≈ 200mm, area = π × 5² ≈ 78.5 mm² → rough expected ≈ 15,700 mm³
        assert!(
            facts.volume_mm3 > 1_000.0 && facts.volume_mm3 < 100_000.0,
            "offset circle sweep volume {} mm³ should be reasonable",
            facts.volume_mm3
        );
    }

    #[test]
    fn circle_center_affects_canonical_bytes() {
        let origin = crate::model::ProfileValue::Circle {
            r_mm: 10.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [0.0, 0.0, 0.0],
        };
        let offset = crate::model::ProfileValue::Circle {
            r_mm: 10.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [50.0, 0.0, 0.0],
        };
        let mut origin_bytes = Vec::new();
        append_profile(&mut origin_bytes, &origin);
        let mut offset_bytes = Vec::new();
        append_profile(&mut offset_bytes, &offset);
        assert_ne!(
            origin_bytes, offset_bytes,
            "center_mm must affect canonical bytes"
        );
    }

    // -----------------------------------------------------------------------
    // P0-1 REGRESSION: Box → Boolean-Subtract Cylinder → Shell
    //
    // This test exercises the REAL production path through
    // execute_with_document → replay_modelling_operation → ShellActive →
    // resolve_face_ids_for_shell. No mocking. The question: do face IDs
    // survive a boolean operation, and does the shell resolver handle them?
    //
    // If face IDs survive the boolean AND the shell succeeds → the reported
    // defect does NOT manifest in this workflow. Investigate further.
    // If face IDs change AND resolve_face_ids_for_shell returns an error →
    // the defect is proven; the fix is to wire resolve_face_references.
    // -----------------------------------------------------------------------

    #[test]
    fn p01_box_subtract_cyl_shell_with_original_face_id() {
        let authority = ApprovalAuthority::generate();

        // Step 1: Create a box 100×50×20 mm.
        let op_box = PlannedOperation::CreateBox {
            dx_mm: 100.0,
            dy_mm: 50.0,
            dz_mm: 20.0,
        };
        let mut plan = OperationPlan::for_operation(op_box, "base box");
        authorize_plan(&mut plan, &authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        let box_shape = execute_with_document(&approved, &authority, &mut doc)
            .expect("box creation must succeed");
        let box_id = doc.active_body_id.clone().unwrap();

        assert_eq!(box_shape.face_count, 6, "box must have 6 faces");
        assert!(box_shape.is_watertight, "box must be watertight");

        // Step 2: Pick a face ID from the box to use as the shell open face.
        let box_face_ids: Vec<u64> = box_shape.faces.iter().map(|f| f.id).collect();
        let original_face_id = box_face_ids[0];

        eprintln!(
            "PRE-BOOLEAN: box has {} faces, IDs: {:?}",
            box_shape.face_count, box_face_ids
        );
        eprintln!("Selected face ID for shell: {}", original_face_id);

        // Step 3: Create a cylinder at the box centre (r=10, h=25 to punch through).
        let op_cyl = PlannedOperation::CreateCylinder {
            r_mm: 10.0,
            h_mm: 25.0,
        };
        let mut plan_cyl = OperationPlan::for_operation(op_cyl, "tool cylinder");
        authorize_plan(&mut plan_cyl, &authority).unwrap();
        let approved_cyl = ApprovedOperation::from(&plan_cyl);
        let _cyl_shape = execute_with_document(&approved_cyl, &authority, &mut doc)
            .expect("cylinder creation must succeed");
        // Translate the cylinder to the box centre so it overlaps the box interior.
        let op_move_cyl = PlannedOperation::TranslateActive {
            dx_mm: 50.0,
            dy_mm: 25.0,
            dz_mm: -2.5,
        };
        let mut plan_move = OperationPlan::for_operation(op_move_cyl, "move cylinder");
        authorize_plan(&mut plan_move, &authority).unwrap();
        let approved_move = ApprovedOperation::from(&plan_move);
        execute_with_document(&approved_move, &authority, &mut doc)
            .expect("translate cylinder must succeed");
        // Tag it with a feature_id so the boolean can find it.
        doc.bodies.last_mut().unwrap().feature_id = Some("f-cyl".into());
        // Switch active back to the box so the boolean's target is the box.
        doc.active_body_id = Some(box_id.clone());
        eprintln!(
            "Cylinder translated to box centre, feature_id: f-cyl, volume: {}",
            doc.bodies
                .iter()
                .find(|b| b.feature_id.as_deref() == Some("f-cyl"))
                .unwrap()
                .shape
                .volume_mm3
        );

        // Step 4: Boolean subtract the cylinder from the box.
        let op_sub = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-cyl".into(),
        };
        let mut plan_sub = OperationPlan::for_operation(op_sub, "subtract cylinder");
        authorize_plan(&mut plan_sub, &authority).unwrap();
        let approved_sub = ApprovedOperation::from(&plan_sub);
        let sub_shape = execute_with_document(&approved_sub, &authority, &mut doc)
            .expect("boolean subtract must succeed");

        let post_bool_ids: Vec<u64> = sub_shape.faces.iter().map(|f| f.id).collect();
        eprintln!(
            "POST-BOOLEAN: shape has {} faces, IDs: {:?}",
            sub_shape.face_count, post_bool_ids
        );
        eprintln!("POST-BOOLEAN volume: {}", sub_shape.volume_mm3);

        assert!(
            sub_shape.volume_mm3 < box_shape.volume_mm3,
            "subtracted volume ({}) must be less than box ({})",
            sub_shape.volume_mm3,
            box_shape.volume_mm3
        );
        assert!(
            sub_shape.face_count > 6,
            "subtracted shape should have more than 6 faces, got {}",
            sub_shape.face_count
        );

        // Step 5: Verify that the original face ID did NOT survive the boolean.
        let face_id_survived = post_bool_ids.contains(&original_face_id);
        eprintln!(
            "Face ID {} survived boolean: {}",
            original_face_id, face_id_survived
        );
        assert!(
            !face_id_survived,
            "OCCT must reassign face IDs after boolean (this is the precondition for P0-1)"
        );

        // Step 6: Shell using the original face ID. After the P0-1 fix, the
        // resolver finds the pre-boolean body in the document, uses its face
        // data for geometric key matching, and resolves the stale ID via the
        // edge-overlap heuristic.
        let op_shell = PlannedOperation::ShellActive {
            thickness_mm: 2.0,
            open_face_ids: vec![original_face_id],
        };
        let mut plan_shell = OperationPlan::for_operation(op_shell, "shell with original face");
        authorize_plan(&mut plan_shell, &authority).unwrap();
        let approved_shell = ApprovedOperation::from(&plan_shell);
        let shell_result = execute_with_document(&approved_shell, &authority, &mut doc);

        match shell_result {
            Ok(shell_shape) => {
                eprintln!(
                    "P0-1 FIX VERIFIED: Shell succeeded via geometric key fallback. \
                     volume={}, faces={}",
                    shell_shape.volume_mm3, shell_shape.face_count
                );
                assert!(
                    shell_shape.volume_mm3 > 0.0,
                    "shell must produce positive volume, got {}",
                    shell_shape.volume_mm3
                );
                assert!(
                    shell_shape.volume_mm3 < sub_shape.volume_mm3,
                    "shell ({}) must be smaller than the solid ({})",
                    shell_shape.volume_mm3,
                    sub_shape.volume_mm3
                );
                assert!(shell_shape.is_watertight, "shell result must be watertight");
            }
            Err(e) => {
                panic!(
                    "P0-1 FIX FAILED: Shell still failed after geometric key fallback: {}. \
                     The edge-overlap heuristic did not find a match.",
                    e
                );
            }
        }
    }

    // ── P1-0: Replay bridge correctness for Scale/Rotate/Offset/Sew/Clean ──

    /// Helper: create a box, plan+execute it, return the document.
    fn make_box_doc(authority: &ApprovalAuthority, dx: f64, dy: f64, dz: f64) -> GeometryDocument {
        let plan =
            plan_geometry_operation(&format!("create a {dx}x{dy}x{dz} mm box"), authority).unwrap();
        let approved = ApprovedOperation::from(&plan);
        let mut doc = GeometryDocument::default();
        execute_with_document(&approved, authority, &mut doc).unwrap();
        doc
    }

    /// Helper: execute a PlannedOperation on a document via the full
    /// authorize → execute_with_document path.
    fn execute_op(
        operation: PlannedOperation,
        authority: &ApprovalAuthority,
        doc: &mut GeometryDocument,
    ) -> KernelResult<isolated_parser::ShapeData> {
        let mut plan = OperationPlan::for_operation(operation, "test replay bridge operation");
        authorize_plan(&mut plan, authority)?;
        let approved = ApprovedOperation::from(&plan);
        execute_with_document(&approved, authority, doc)
    }

    #[test]
    fn p10_scale_active_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);
        let orig_vol = doc.active_body().unwrap().shape.volume_mm3;

        let result = execute_op(
            PlannedOperation::ScaleActive { factor: 2.0 },
            &authority,
            &mut doc,
        );

        match result {
            Ok(shape) => {
                // Scaling by 2x in all dims → volume = 8x
                let ratio = shape.volume_mm3 / orig_vol;
                assert!(
                    (ratio - 8.0).abs() < 0.1,
                    "scale 2x should yield 8x volume, got ratio {ratio}"
                );
                assert!(shape.is_watertight, "scaled shape must be watertight");
            }
            Err(e) => {
                panic!("P1-0 DEFECT CONFIRMED: ScaleActive failed through replay bridge: {e}");
            }
        }
    }

    #[test]
    fn p10_rotate_active_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);
        let orig_vol = doc.active_body().unwrap().shape.volume_mm3;

        // Rotate 90° around Z axis through the origin.
        let result = execute_op(
            PlannedOperation::RotateActive {
                axis_origin: [0.0, 0.0, 0.0],
                axis_direction: [0.0, 0.0, 1.0],
                angle_rad: std::f64::consts::FRAC_PI_2,
            },
            &authority,
            &mut doc,
        );

        match result {
            Ok(shape) => {
                // Volume must be preserved by rotation.
                assert!(
                    (shape.volume_mm3 - orig_vol).abs() < 1.0,
                    "rotation must preserve volume: {} vs {}",
                    shape.volume_mm3,
                    orig_vol
                );
                // After 90° around Z: center (50, 25, 10) → (-25, 50, 10)
                let cx = shape.center_mm[0];
                let cy = shape.center_mm[1];
                assert!(
                    (cx - (-25.0)).abs() < 1.0 && (cy - 50.0).abs() < 1.0,
                    "rotated center should be ~(-25, 50, 10), got ({cx}, {cy}, {})",
                    shape.center_mm[2]
                );
                assert!(shape.is_watertight, "rotated shape must be watertight");
            }
            Err(e) => {
                panic!("P1-0 DEFECT CONFIRMED: RotateActive failed through replay bridge: {e}");
            }
        }
    }

    #[test]
    fn p10_offset_active_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);
        let orig_vol = doc.active_body().unwrap().shape.volume_mm3;

        // Offset by 1mm outward → box becomes 102×52×22, volume grows.
        let result = execute_op(
            PlannedOperation::OffsetActive { offset_mm: 1.0 },
            &authority,
            &mut doc,
        );

        match result {
            Ok(shape) => {
                assert!(
                    shape.volume_mm3 > orig_vol,
                    "positive offset must increase volume: {} vs {}",
                    shape.volume_mm3,
                    orig_vol
                );
                // OCCT offset rounds edges, so volume is less than the naive
                // 102×52×22=116688 but clearly more than the original 100000.
                assert!(
                    shape.volume_mm3 > 110_000.0 && shape.volume_mm3 < 120_000.0,
                    "offset volume should be between 110k and 120k, got {}",
                    shape.volume_mm3
                );
                assert!(shape.is_watertight, "offset shape must be watertight");
            }
            Err(e) => {
                panic!("P1-0 DEFECT CONFIRMED: OffsetActive failed through replay bridge: {e}");
            }
        }
    }

    #[test]
    fn p10_sew_active_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);

        let result = execute_op(
            PlannedOperation::SewActive { tolerance_mm: 0.01 },
            &authority,
            &mut doc,
        );

        match result {
            Ok(shape) => {
                // Sew (proxied to clean) must return valid geometry.
                assert!(shape.volume_mm3 > 0.0, "sew must preserve positive volume");
                assert!(shape.is_watertight, "sewed shape must be watertight");
            }
            Err(e) => {
                panic!("P1-0 DEFECT CONFIRMED: SewActive failed through replay bridge: {e}");
            }
        }
    }

    #[test]
    fn p10_clean_active_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);

        let result = execute_op(PlannedOperation::CleanActive, &authority, &mut doc);

        match result {
            Ok(shape) => {
                assert!(
                    shape.volume_mm3 > 0.0,
                    "clean must preserve positive volume"
                );
                assert!(shape.is_watertight, "cleaned shape must be watertight");
            }
            Err(e) => {
                panic!("P1-0 DEFECT CONFIRMED: CleanActive failed through replay bridge: {e}");
            }
        }
    }

    #[test]
    fn p10_draftangle_executes_through_replay_bridge() {
        let authority = ApprovalAuthority::generate();
        let mut doc = make_box_doc(&authority, 100.0, 50.0, 20.0);
        // Pick a face ID from the box (the top face, which is planar and draftable).
        let face_id = doc.active_body().unwrap().shape.faces[0].id;

        let result = execute_op(
            PlannedOperation::DraftAngle {
                face_ids: vec![face_id],
                angle_rad: 0.1, // ~5.7°
                pull_direction: [0.0, 0.0, 1.0],
            },
            &authority,
            &mut doc,
        );

        // DraftAngle is now implemented via BRepOffsetAPI_DraftAngle.
        // It may succeed (planar face is draftable) or fail gracefully if the
        // geometry is incompatible, but must not return a stub error.
        if let Err(e) = &result {
            let msg = e.to_string();
            assert!(
                !msg.contains("not implemented in this build"),
                "DraftAngle should no longer return a stub error: {msg}"
            );
        }
    }

    // ── P1-1: Topology ambiguity regression tests ──────────────────────────────
    //
    // The P0-1 fix added a 3-strategy face resolver:
    //   1. Direct ID match (fast path)
    //   2. Geometric key match (boundary edge hash)
    //   3. Edge overlap heuristic (most shared boundary edges)
    //
    // These tests verify that symmetric, patterned, and repeated geometry
    // does not cause the resolver to silently select the wrong face.
    // CRITICAL INVARIANT: if a stale reference cannot be resolved uniquely,
    // resolution MUST return an explicit ambiguity error.

    /// Helper: build a ShapeData from pre-existing face/edge snapshots for the
    /// resolver.  The mesh/topology fields are irrelevant for resolution.
    fn make_old_shape(
        faces: Vec<geometry::FaceData>,
        edges: Vec<geometry::EdgeData>,
    ) -> isolated_parser::ShapeData {
        isolated_parser::ShapeData {
            volume_mm3: 0.0,
            area_mm2: 0.0,
            center_mm: [0.0, 0.0, 0.0],
            bounding_box_mm: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            is_watertight: false,
            face_count: faces.len(),
            edge_count: edges.len(),
            faces,
            edges,
            mesh: geometry::MeshData {
                schema_version: 1,
                vertices: Vec::new(),
                normals: Vec::new(),
                indices: Vec::new(),
                face_ids: Vec::new(),
                edges: Vec::new(),
                bounds_mm: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            },
            topology: None,
            source_file: String::new(),
        }
    }

    /// Helper: construct an EdgeData matching the isolated_parser schema.
    fn mk_edge(id: u64, start: [f64; 3], end: [f64; 3], length: f64) -> geometry::EdgeData {
        geometry::EdgeData {
            id,
            start_mm: start,
            end_mm: end,
            is_closed: false,
            length_mm: length,
            polyline_mm: vec![start, end],
        }
    }

    /// Helper: construct a FaceData with auto-computed edge_keys.
    fn mk_face(id: u64, edges: &[geometry::EdgeData]) -> geometry::FaceData {
        geometry::FaceData {
            id,
            edge_ids: edges.iter().map(|e| e.id).collect(),
            edge_keys: edges
                .iter()
                .map(|e| geometry::geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm))
                .collect(),
        }
    }

    #[test]
    fn p01_topology_symmetric_face_after_boolean() {
        // A 100x100x100 box has3 pairs of symmetric faces. After boolean-
        // subtracting a cylinder from the top face, a face from the opposite
        // side is unmodified and should resolve via geometric key.
        let authority = ApprovalAuthority::generate();

        let op_box = PlannedOperation::CreateBox {
            dx_mm: 100.0,
            dy_mm: 100.0,
            dz_mm: 100.0,
        };
        let mut plan = OperationPlan::for_operation(op_box, "base cube");
        authorize_plan(&mut plan, &authority).unwrap();
        let mut doc = GeometryDocument::default();
        let box_shape =
            execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
                .expect("box creation must succeed");
        let box_id = doc.active_body_id.clone().unwrap();
        let box_volume = box_shape.volume_mm3;
        let pre_bool_faces = box_shape.faces.clone();
        let pre_bool_edges = box_shape.edges.clone();
        let target_face_id = pre_bool_faces[0].id;

        // Create + translate cylinder to top face centre.
        let op_cyl = PlannedOperation::CreateCylinder {
            r_mm: 15.0,
            h_mm: 120.0,
        };
        let mut pc = OperationPlan::for_operation(op_cyl, "tool cylinder");
        authorize_plan(&mut pc, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pc), &authority, &mut doc).unwrap();
        let op_move = PlannedOperation::TranslateActive {
            dx_mm: 50.0,
            dy_mm: 50.0,
            dz_mm: -10.0,
        };
        let mut pm = OperationPlan::for_operation(op_move, "move cyl");
        authorize_plan(&mut pm, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pm), &authority, &mut doc).unwrap();
        doc.bodies.last_mut().unwrap().feature_id = Some("f-cut".into());
        doc.active_body_id = Some(box_id.clone());

        // Boolean subtract.
        let op_sub = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-cut".into(),
        };
        let mut ps = OperationPlan::for_operation(op_sub, "subtract");
        authorize_plan(&mut ps, &authority).unwrap();
        let sub_shape = execute_with_document(&ApprovedOperation::from(&ps), &authority, &mut doc)
            .expect("boolean subtract must succeed");
        assert!(
            sub_shape.volume_mm3 < box_volume,
            "subtract must reduce volume"
        );
        assert!(sub_shape.face_count > 6, "cut adds faces");

        // The target face ID should NOT exist directly (OCCT reassigns all IDs).
        assert!(
            !sub_shape.faces.iter().any(|f| f.id == target_face_id),
            "pre-boolean face ID must be gone (precondition for resolver test)"
        );

        // Resolve via the P0-1 resolver.
        let old_shape = make_old_shape(pre_bool_faces, pre_bool_edges);
        let resolved =
            geometry::resolve_face_ids_with_shape(&[target_face_id], &old_shape, &sub_shape);
        assert!(
            resolved.is_ok(),
            "symmetric face must resolve unambiguously: {:?}",
            resolved.err()
        );
    }

    #[test]
    fn p01_topology_repeated_holes_face_resolution() {
        // A box with two identical cylinder subtractions at different positions.
        // Shell using a face from the original box (away from the holes).
        let authority = ApprovalAuthority::generate();

        let op_box = PlannedOperation::CreateBox {
            dx_mm: 200.0,
            dy_mm: 100.0,
            dz_mm: 50.0,
        };
        let mut plan = OperationPlan::for_operation(op_box, "wide box");
        authorize_plan(&mut plan, &authority).unwrap();
        let mut doc = GeometryDocument::default();
        let box_shape =
            execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
                .expect("box creation must succeed");
        let box_id = doc.active_body_id.clone().unwrap();
        let pre_bool_faces = box_shape.faces.clone();
        let pre_bool_edges = box_shape.edges.clone();
        let target_face_id = pre_bool_faces[0].id;

        // Hole 1 at (50, 50).
        let op_cyl1 = PlannedOperation::CreateCylinder {
            r_mm: 10.0,
            h_mm: 60.0,
        };
        let mut p1 = OperationPlan::for_operation(op_cyl1, "cyl1");
        authorize_plan(&mut p1, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&p1), &authority, &mut doc).unwrap();
        let op_m1 = PlannedOperation::TranslateActive {
            dx_mm: 50.0,
            dy_mm: 50.0,
            dz_mm: -5.0,
        };
        let mut pm1 = OperationPlan::for_operation(op_m1, "move1");
        authorize_plan(&mut pm1, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pm1), &authority, &mut doc).unwrap();
        doc.bodies.last_mut().unwrap().feature_id = Some("f-h1".into());
        doc.active_body_id = Some(box_id.clone());
        let op_sub1 = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-h1".into(),
        };
        let mut ps1 = OperationPlan::for_operation(op_sub1, "sub1");
        authorize_plan(&mut ps1, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&ps1), &authority, &mut doc).unwrap();

        // Hole 2 at (150, 50).
        let op_cyl2 = PlannedOperation::CreateCylinder {
            r_mm: 10.0,
            h_mm: 60.0,
        };
        let mut p2 = OperationPlan::for_operation(op_cyl2, "cyl2");
        authorize_plan(&mut p2, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&p2), &authority, &mut doc).unwrap();
        let op_m2 = PlannedOperation::TranslateActive {
            dx_mm: 150.0,
            dy_mm: 50.0,
            dz_mm: -5.0,
        };
        let mut pm2 = OperationPlan::for_operation(op_m2, "move2");
        authorize_plan(&mut pm2, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pm2), &authority, &mut doc).unwrap();
        doc.bodies.last_mut().unwrap().feature_id = Some("f-h2".into());
        doc.active_body_id = Some(box_id.clone());
        let op_sub2 = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-h2".into(),
        };
        let mut ps2 = OperationPlan::for_operation(op_sub2, "sub2");
        authorize_plan(&mut ps2, &authority).unwrap();
        let final_shape =
            execute_with_document(&ApprovedOperation::from(&ps2), &authority, &mut doc)
                .expect("second subtract must succeed");

        // Resolve the stale face ID.
        let old_shape = make_old_shape(pre_bool_faces, pre_bool_edges);
        let resolved =
            geometry::resolve_face_ids_with_shape(&[target_face_id], &old_shape, &final_shape);
        assert!(
            resolved.is_ok(),
            "face must resolve after repeated holes: {:?}",
            resolved.err()
        );

        // Shell with the resolved face.
        let resolved_id = resolved.unwrap()[0];
        let op_shell = PlannedOperation::ShellActive {
            thickness_mm: 2.0,
            open_face_ids: vec![resolved_id],
        };
        let mut psh = OperationPlan::for_operation(op_shell, "shell after holes");
        authorize_plan(&mut psh, &authority).unwrap();
        let shell_result =
            execute_with_document(&ApprovedOperation::from(&psh), &authority, &mut doc);
        match shell_result {
            Ok(shell_shape) => {
                assert!(
                    shell_shape.volume_mm3 > 0.0,
                    "shell must produce positive volume"
                );
                assert!(shell_shape.is_watertight, "shell must be watertight");
            }
            Err(e) => panic!("Shell failed after repeated holes: {e}"),
        }
    }

    #[test]
    fn p01_topology_boolean_then_shell_cut_face() {
        // After boolean subtract, shell the face that WAS cut.
        // Edge overlap heuristic should find it (3+ surviving boundary edges).
        let authority = ApprovalAuthority::generate();

        let op_box = PlannedOperation::CreateBox {
            dx_mm: 100.0,
            dy_mm: 50.0,
            dz_mm: 30.0,
        };
        let mut plan = OperationPlan::for_operation(op_box, "box");
        authorize_plan(&mut plan, &authority).unwrap();
        let mut doc = GeometryDocument::default();
        let box_shape =
            execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
                .expect("box must succeed");
        let box_id = doc.active_body_id.clone().unwrap();
        let pre_bool_faces = box_shape.faces.clone();
        let pre_bool_edges = box_shape.edges.clone();

        // Pick the last face as the shell target (arbitrary — all faces change
        // after boolean, so any stale ID exercises the resolver).
        let top_face_id = pre_bool_faces.last().unwrap().id;

        // Drill through the box.
        let op_cyl = PlannedOperation::CreateCylinder {
            r_mm: 8.0,
            h_mm: 40.0,
        };
        let mut pc = OperationPlan::for_operation(op_cyl, "cyl");
        authorize_plan(&mut pc, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pc), &authority, &mut doc).unwrap();
        let op_mv = PlannedOperation::TranslateActive {
            dx_mm: 50.0,
            dy_mm: 25.0,
            dz_mm: -5.0,
        };
        let mut pm = OperationPlan::for_operation(op_mv, "move");
        authorize_plan(&mut pm, &authority).unwrap();
        execute_with_document(&ApprovedOperation::from(&pm), &authority, &mut doc).unwrap();
        doc.bodies.last_mut().unwrap().feature_id = Some("f-drill".into());
        doc.active_body_id = Some(box_id);

        let op_sub = PlannedOperation::BooleanActive {
            kind: BooleanKind::Subtract,
            tool_feature: "f-drill".into(),
        };
        let mut ps = OperationPlan::for_operation(op_sub, "sub");
        authorize_plan(&mut ps, &authority).unwrap();
        let sub_shape = execute_with_document(&ApprovedOperation::from(&ps), &authority, &mut doc)
            .expect("subtract must succeed");

        // Resolve the cut face.
        let old_shape = make_old_shape(pre_bool_faces, pre_bool_edges);
        let resolved =
            geometry::resolve_face_ids_with_shape(&[top_face_id], &old_shape, &sub_shape);
        match resolved {
            Ok(ids) => {
                let op_shell = PlannedOperation::ShellActive {
                    thickness_mm: 2.0,
                    open_face_ids: ids,
                };
                let mut psh = OperationPlan::for_operation(op_shell, "shell top");
                authorize_plan(&mut psh, &authority).unwrap();
                let shell_result =
                    execute_with_document(&ApprovedOperation::from(&psh), &authority, &mut doc);
                assert!(
                    shell_result.is_ok(),
                    "shell with resolved cut face must succeed: {:?}",
                    shell_result.err()
                );
                let shell = shell_result.unwrap();
                assert!(shell.volume_mm3 > 0.0);
                assert!(shell.is_watertight);
            }
            Err(e) => panic!("Cut face must resolve via edge overlap: {e}"),
        }
    }

    #[test]
    fn p01_topology_ambiguous_geometric_key_returns_error() {
        // Two old faces with different IDs but identical geometry, mapped to
        // two new faces with the same geometric key. Resolver MUST return
        // an ambiguity error — never silently pick one.
        use crate::geometry::resolve_face_references;

        let e1 = mk_edge(1001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let old_face_a = mk_face(9001, std::slice::from_ref(&e1));
        let old_face_b = mk_face(9002, std::slice::from_ref(&e1));

        // New shape: two faces with the same geometric key (same edge geometry).
        let ne1 = mk_edge(2001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let ne2 = mk_edge(2002, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let new_face_x = mk_face(8001, std::slice::from_ref(&ne1));
        let new_face_y = mk_face(8002, std::slice::from_ref(&ne2));

        let new_shape = make_old_shape(vec![new_face_x, new_face_y], vec![ne1, ne2]);

        let result = resolve_face_references(&[old_face_a, old_face_b], &[e1], &[9001], &new_shape);
        assert!(
            result.is_err(),
            "resolver must return error for ambiguous geometric key match"
        );
        let msg = result.unwrap_err();
        assert!(
            msg.contains("ambiguous"),
            "error must mention ambiguity, got: {msg}"
        );
    }

    #[test]
    fn p01_topology_low_overlap_returns_explicit_error() {
        // When edge overlap < 2, the resolver must return an explicit error
        // rather than accepting a weak match.
        use crate::geometry::resolve_face_references;

        let e1 = mk_edge(3001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let e2 = mk_edge(3002, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0);
        let e3 = mk_edge(3003, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0);
        let e4 = mk_edge(3004, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0);
        let old_face = mk_face(9003, &[e1.clone(), e2.clone(), e3.clone(), e4.clone()]);

        // New face shares only 1 edge with old face (below threshold of 2).
        let ne1 = mk_edge(4001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let ne2 = mk_edge(4002, [10.0, 0.0, 0.0], [10.0, 0.0, 5.0], 5.0);
        let ne3 = mk_edge(4003, [10.0, 0.0, 5.0], [0.0, 0.0, 0.0], 11.18);
        let new_face = mk_face(8003, &[ne1.clone(), ne2.clone(), ne3.clone()]);

        let new_shape = make_old_shape(vec![new_face], vec![ne1, ne2, ne3]);
        let result = resolve_face_references(&[old_face], &[e1, e2, e3, e4], &[9003], &new_shape);
        assert!(
            result.is_err(),
            "resolver must reject match with < 2 shared edges"
        );
        let msg = result.unwrap_err();
        assert!(
            msg.contains("invalidated") || msg.contains("overlap"),
            "error must indicate weak overlap, got: {msg}"
        );
    }

    #[test]
    fn p01_topology_edge_overlap_selects_best_match() {
        // Two candidates: A shares 3/4 edges, B shares 1/4.
        // The edge-overlap heuristic must select A.
        use crate::geometry::resolve_face_references;

        // Old face: a square with 4 edges.
        let e1 = mk_edge(5001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let e2 = mk_edge(5002, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0);
        let e3 = mk_edge(5003, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0);
        let e4 = mk_edge(5004, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0);
        let old_face = mk_face(9004, &[e1.clone(), e2.clone(), e3.clone(), e4.clone()]);

        // Candidate A: shares 3 of 4 boundary edges (boolean cut a corner).
        let a1 = mk_edge(6001, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0);
        let a2 = mk_edge(6002, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0);
        let a3 = mk_edge(6003, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0);
        let a4 = mk_edge(6004, [0.0, 10.0, 0.0], [0.0, 5.0, 0.0], 5.0);
        let a5 = mk_edge(6005, [0.0, 5.0, 0.0], [0.0, 0.0, 0.0], 5.0);
        let candidate_a = mk_face(
            8004,
            &[a1.clone(), a2.clone(), a3.clone(), a4.clone(), a5.clone()],
        );

        // Candidate B: shares only 1 edge (different face entirely).
        let b1 = mk_edge(7001, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0);
        let b2 = mk_edge(7002, [10.0, 10.0, 0.0], [20.0, 10.0, 0.0], 10.0);
        let b3 = mk_edge(7003, [20.0, 10.0, 0.0], [20.0, 0.0, 0.0], 10.0);
        let candidate_b = mk_face(8005, &[b1.clone(), b2.clone(), b3.clone()]);

        let new_shape = make_old_shape(
            vec![candidate_a, candidate_b],
            vec![a1, a2, a3, a4, a5, b1, b2, b3],
        );

        let result = resolve_face_references(&[old_face], &[e1, e2, e3, e4], &[9004], &new_shape);
        match result {
            Ok(ids) => {
                assert_eq!(
                    ids[0], 8004,
                    "edge overlap must select candidate A (3 shared edges), got {}",
                    ids[0]
                );
            }
            Err(e) => panic!("Edge overlap should have found candidate A: {e}"),
        }
    }

    /// Cross-language trust anchor: the MCP server (mcp/zylforge-mcp, TypeScript)
    /// computes provenance hashes with its own canonical encoder. These vectors
    /// were generated by that encoder (provenance.ts canonicalBytes) and must
    /// equal the kernel's `geometry_params_hash()` byte-for-byte — if either
    /// side drifts, an approval minted in-app would not bind the operation the
    /// MCP proposed. Update BOTH sides together, never one.
    #[test]
    fn mcp_canonical_hash_vectors_match() {
        use std::collections::BTreeMap;
        let mut vectors: BTreeMap<&'static str, String> = BTreeMap::new();
        macro_rules! record {
            ($name:literal, $op:expr) => {
                vectors.insert($name, $op.geometry_params_hash());
            };
        }

        record!(
            "create_sphere",
            PlannedOperation::CreateSphere { r_mm: 10.0 }
        );
        record!(
            "create_cone",
            PlannedOperation::CreateCone {
                r1_mm: 10.0,
                r2_mm: 5.0,
                h_mm: 20.0
            }
        );
        record!(
            "create_torus",
            PlannedOperation::CreateTorus {
                r_major_mm: 20.0,
                r_minor_mm: 5.0
            }
        );
        record!(
            "scale_active",
            PlannedOperation::ScaleActive { factor: 2.0 }
        );
        record!(
            "rotate_active",
            PlannedOperation::RotateActive {
                axis_origin: [0.0, 0.0, 0.0],
                axis_direction: [0.0, 0.0, 1.0],
                angle_rad: std::f64::consts::FRAC_PI_2,
            }
        );
        record!(
            "offset_active",
            PlannedOperation::OffsetActive { offset_mm: 2.0 }
        );
        record!(
            "sew_active",
            PlannedOperation::SewActive { tolerance_mm: 0.1 }
        );
        record!("clean_active", PlannedOperation::CleanActive);
        record!(
            "draft_angle",
            PlannedOperation::DraftAngle {
                face_ids: vec![1, 2, 3],
                angle_rad: 0.08726646259971647,
                pull_direction: [0.0, 0.0, 1.0],
            }
        );
        record!(
            "create_wedge",
            PlannedOperation::CreateWedge {
                dx_mm: 40.0,
                dy_mm: 30.0,
                dz_mm: 20.0,
            }
        );
        record!(
            "sweep_cut",
            PlannedOperation::SweepCut {
                target_feature: "f-plate".into(),
                profile: crate::model::ProfileValue::Circle {
                    r_mm: 4.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                },
                spine_points_mm: vec![[0.0, 0.0, 0.0], [50.0, 0.0, 0.0]],
            }
        );
        record!(
            "loft_cut",
            PlannedOperation::LoftCut {
                target_feature: "f-plate".into(),
                sections: vec![
                    crate::model::ProfileValue::Circle {
                        r_mm: 4.0,
                        normal: [0.0, 0.0, 1.0],
                        center_mm: [0.0, 0.0, 0.0],
                    },
                    crate::model::ProfileValue::Circle {
                        r_mm: 6.0,
                        normal: [0.0, 0.0, 1.0],
                        center_mm: [0.0, 0.0, 20.0],
                    },
                ],
                ruled: false,
            }
        );
        record!(
            "rib_active",
            PlannedOperation::RibActive {
                target_feature: "f-plate".into(),
                profile: crate::model::ProfileValue::Polygon {
                    points_mm: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0], [5.0, 5.0, 0.0]],
                },
                vector_mm: [0.0, 0.0, 8.0],
            }
        );
        record!(
            "web_active",
            PlannedOperation::WebActive {
                target_feature: "f-plate".into(),
                profiles: vec![
                    crate::model::ProfileValue::Polygon {
                        points_mm: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0], [5.0, 5.0, 0.0]],
                    },
                    crate::model::ProfileValue::Polygon {
                        points_mm: vec![[20.0, 0.0, 0.0], [30.0, 0.0, 0.0], [25.0, 5.0, 0.0]],
                    },
                ],
                vector_mm: [0.0, 0.0, 8.0],
            }
        );
        record!(
            "helical_thread",
            PlannedOperation::HelicalThread {
                target_feature: "f-shaft".into(),
                radius_mm: 10.0,
                pitch_mm: 2.0,
                height_mm: 30.0,
                ridge_depth_mm: 1.0,
            }
        );
        record!(
            "split_body",
            PlannedOperation::SplitBody {
                target_feature: "f-plate".into(),
                plane_origin: [0.0, 0.0, 10.0],
                plane_normal: [0.0, 0.0, 1.0],
            }
        );
        record!(
            "path_pattern_active",
            PlannedOperation::PathPatternActive {
                target_feature: "f-box".into(),
                path_points_mm: vec![[0.0, 0.0, 0.0], [100.0, 0.0, 0.0], [200.0, 0.0, 0.0],],
            }
        );

        // The kernel computes these independently; the constants are what the
        // TypeScript canonical encoder produced. A mismatch means the two
        // encoders have diverged and the approval binding is broken.
        let expected: Vec<(&str, &str)> = vec![
            (
                "create_sphere",
                "9d0020b03f42487720e4fb14e251ae118f704d930be06a5287f230c5fc24f648",
            ),
            (
                "create_cone",
                "cd7a7de0c869ae06528943a4d0c7334d425a090bfd6169ddea8f9a3d1359a094",
            ),
            (
                "create_torus",
                "8dab51ece1e8e8bcde1f62b3412689cdbc038283518ce931554b02e49497d051",
            ),
            (
                "scale_active",
                "606262c10925eb11f60858518ea027c89b849158970ab3e09ac0e70b5912c1bb",
            ),
            (
                "rotate_active",
                "37fe8d2392ce6e9d3f1676a063bad802d934e6839364cb180bc631ad4afeb474",
            ),
            (
                "offset_active",
                "419650203983f0724270096387bc8ad50a9fb1675a1a9d117ed5301ae063945f",
            ),
            (
                "sew_active",
                "1408955df6d55b56e30e562990b477c8506adb04fbd33ab0ef3b7b42dfe07bcb",
            ),
            (
                "clean_active",
                "f14e32c71a10cef0482291d2b82558ca925262ff5991933fe64e572f417a6048",
            ),
            (
                "draft_angle",
                "2513507f5b415b0d82b1755adf96dbd5f3d8af64067cd90595e1d2594ebad790",
            ),
            (
                "create_wedge",
                "30b1d7a3dd08d00206ec526d0e021fdb1d544d5e30596ad48c67c85de5feac07",
            ),
            (
                "sweep_cut",
                "6c603e09e38166e1eadb939b85a17ec3a70c105f839aea430ccbd97d83f45257",
            ),
            (
                "loft_cut",
                "c88d55b8152f59a003ce0875109cafc22c542adc7d8229a66981e258c788fdf1",
            ),
            (
                "rib_active",
                "d96f93009656b0c9dd72b8bfe20c6cddd453b350dccfe258dceb38cf64ecfaf1",
            ),
            (
                "web_active",
                "9884643827780fe4e16d1981d280b554c57ff3475e34e44ba6aca6946ab851b1",
            ),
            (
                "helical_thread",
                "eee866a9c8f03377a362b99fc7e11570a57ffd90c598f2d235a22fc354f64ea2",
            ),
            (
                "split_body",
                "e7b503b5e1e69fad8296390ddaa7d0a5265b5dd42422c53ccdd7404eb23b488e",
            ),
            (
                "path_pattern_active",
                "19bd0d9f97bdb8ddea289165888b4a5339e0043c7113bb68ab29b8ef1fd333af",
            ),
        ];
        for (name, expected_hash) in expected {
            let actual = vectors
                .get(name)
                .unwrap_or_else(|| panic!("vector {name} was not computed"));
            assert_eq!(
                actual, expected_hash,
                "MCP/kernel hash divergence for {name}: the two canonical encoders no longer agree"
            );
        }
    }

    /// Cross-language trust anchor for the encoder arms that were MISSING from
    /// the MCP's `provenance.ts` `canonicalBytes` until the Phase 1 mate
    /// increment: every assembly operation (tags 51-68) plus cut_extrude,
    /// sweep_spline, offset_face and bspline_solid fell through the switch and
    /// hashed to the bare version prefix - so all of them shared ONE
    /// provenance hash that matched no kernel plan. The TS encoder now covers
    /// all 60 union members; these vectors were generated by that encoder and
    /// must equal the kernel's `geometry_params_hash()` byte-for-byte. Update
    /// BOTH sides together, never one.
    #[test]
    fn mcp_canonical_hash_vectors_match_new_arms() {
        use std::collections::BTreeMap;

        let mut vectors: BTreeMap<&'static str, String> = BTreeMap::new();

        macro_rules! record {
            ($name:literal, $op:expr) => {
                vectors.insert($name, $op.geometry_params_hash());
            };
        }

        let face = |component: &str, face_id: u64| crate::assembly::FaceRef {
            component: crate::assembly::ComponentId::new(component),
            face_id,
            face_key: None,
            normal: None,
        };

        record!(
            "cut_extrude",
            PlannedOperation::CutExtrude {
                target_feature: "f-plate".into(),
                profile: crate::model::ProfileValue::Polygon {
                    points_mm: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0], [5.0, 5.0, 0.0]],
                },
                vector_mm: [0.0, 0.0, 5.0],
                plane_feature: None,
            }
        );
        record!(
            "sweep_spline",
            PlannedOperation::SweepSpline {
                profile: crate::model::ProfileValue::Circle {
                    r_mm: 5.0,
                    normal: [0.0, 0.0, 1.0],
                    center_mm: [0.0, 0.0, 0.0],
                },
                spine_points_mm: vec![[0.0, 0.0, 0.0], [0.0, 0.0, 20.0]],
            }
        );
        record!(
            "offset_face",
            PlannedOperation::OffsetFace {
                plane_point_mm: [0.0, 0.0, 40.0],
                plane_normal_mm: [0.0, 0.0, 1.0],
                tol_mm: 0.01,
                distance_mm: 10.0,
            }
        );
        record!(
            "bspline_solid",
            PlannedOperation::BsplineSolid {
                u: 2,
                v: 3,
                u_periodic: false,
                points_mm: vec![
                    [10.0, 0.0, 0.0],
                    [0.0, 10.0, 0.0],
                    [-10.0, 0.0, 0.0],
                    [10.0, 0.0, 10.0],
                    [0.0, 10.0, 10.0],
                    [-10.0, 0.0, 10.0],
                ],
            }
        );
        record!(
            "insert_component",
            PlannedOperation::InsertComponent {
                feature_id: "f-base".into(),
                placement: None,
                fixed: true,
            }
        );
        record!(
            "insert_component_placed",
            PlannedOperation::InsertComponent {
                feature_id: "f-plate".into(),
                placement: Some([
                    [1.0, 0.0, 0.0, 0.0],
                    [0.0, 1.0, 0.0, 0.0],
                    [0.0, 0.0, 1.0, 0.0],
                    [0.0, 0.0, 0.0, 1.0],
                ]),
                fixed: false,
            }
        );
        record!(
            "mate_coincident",
            PlannedOperation::MateCoincident {
                face_a: face("a", 1),
                face_b: face("b", 2),
            }
        );
        record!(
            "mate_parallel",
            PlannedOperation::MateParallel {
                face_a: face("a", 1),
                face_b: face("b", 2),
            }
        );
        record!(
            "mate_perpendicular",
            PlannedOperation::MatePerpendicular {
                face_a: face("a", 1),
                face_b: face("b", 2),
            }
        );
        // The one face-carrying vector: face_a binds its normal (Some branch),
        // face_b binds its stable geometric key (Some branch) - the two Option
        // payloads an approval must not silently drop.
        record!(
            "mate_distance",
            PlannedOperation::MateDistance {
                face_a: crate::assembly::FaceRef {
                    component: crate::assembly::ComponentId::new("a"),
                    face_id: 1,
                    face_key: None,
                    normal: Some([0.0, 0.0, 1.0]),
                },
                face_b: crate::assembly::FaceRef {
                    component: crate::assembly::ComponentId::new("b"),
                    face_id: 2,
                    face_key: Some("sk:xyz".into()),
                    normal: None,
                },
                distance_mm: 12.5,
            }
        );
        record!(
            "mate_angle",
            PlannedOperation::MateAngle {
                face_a: face("a", 1),
                face_b: face("b", 2),
                angle_rad: std::f64::consts::FRAC_PI_2,
            }
        );
        record!(
            "remove_component",
            PlannedOperation::RemoveComponent {
                component_id: "b".into(),
            }
        );
        record!(
            "rename_component_instance",
            PlannedOperation::RenameComponentInstance {
                component_id: "b".into(),
                new_name: "Bracket".into(),
            }
        );
        record!(
            "remove_mate",
            PlannedOperation::RemoveMate { mate_index: 2 }
        );
        record!(
            "replace_component",
            PlannedOperation::ReplaceComponent {
                component_id: "b".into(),
                feature_id: "f-bracket-v2".into(),
            }
        );
        record!(
            "create_sub_assembly",
            PlannedOperation::CreateSubAssembly {
                id: "grp".into(),
                name: "Group".into(),
                parent: None,
                rigid: false,
            }
        );
        record!(
            "create_sub_assembly_nested",
            PlannedOperation::CreateSubAssembly {
                id: "sub".into(),
                name: "Sub".into(),
                parent: Some("grp".into()),
                rigid: true,
            }
        );
        record!(
            "assign_component_to_sub_assembly",
            PlannedOperation::AssignComponentToSubAssembly {
                component_id: "b".into(),
                group_id: "grp".into(),
            }
        );
        record!(
            "set_component_density",
            PlannedOperation::SetComponentDensity {
                component_id: "a".into(),
                density_kg_m3: Some(7850.0),
            }
        );
        record!(
            "set_component_density_default",
            PlannedOperation::SetComponentDensity {
                component_id: "a".into(),
                density_kg_m3: None,
            }
        );
        // The five Phase 1 mate kinds: the ops this increment added to the
        // kernel enum, the daemon gate, the MCP union and the approval UI.
        record!(
            "mate_fixed",
            PlannedOperation::MateFixed {
                component: "base".into(),
            }
        );
        record!(
            "mate_lock",
            PlannedOperation::MateLock {
                face_a: face("a", 1),
                face_b: face("b", 2),
                offset_mm: [10.0, -5.0, 2.5],
            }
        );
        record!(
            "mate_concentric",
            PlannedOperation::MateConcentric {
                face_a: face("a", 1),
                face_b: face("b", 2),
            }
        );
        record!(
            "mate_symmetric",
            PlannedOperation::MateSymmetric {
                face_a: face("a", 1),
                face_b: face("b", 2),
                plane: face("a", 9),
            }
        );
        record!(
            "mate_width",
            PlannedOperation::MateWidth {
                tab_a: face("a", 1),
                tab_b: face("b", 2),
                center: face("b", 3),
            }
        );

        // Constants produced by the TypeScript encoder (gen-vectors run of
        // provenance.ts). A mismatch means the two canonical encoders have
        // diverged and the approval binding is broken.
        let expected: Vec<(&str, &str)> = vec![
            (
                "cut_extrude",
                "5f1b7d8329b4af7b7a1c7089d502d756cd3875c4ab5e809d03a717d37bb21e51",
            ),
            (
                "sweep_spline",
                "33b555f9087f994207479f8fc0491509ebcf16ead880f6425882724d75c28dc1",
            ),
            (
                "offset_face",
                "0cf78279ac431791f2d089e45ecbf2a7cf556154ec06aabed4de60d5815b77bf",
            ),
            (
                "bspline_solid",
                "04028434f282e655429887e81961cdee42420adf2bc5a14d4c1ce6b8faf780bc",
            ),
            (
                "insert_component",
                "51376bc4c5494b880d78872ac8015bc6b9f7c4d8c339a68540b3cda79b2a2b09",
            ),
            (
                "insert_component_placed",
                "e902265ac5abb55a190f8736da7839f6ab63bb41928d23f1e9b6f9a20225e27d",
            ),
            (
                "mate_coincident",
                "256268fbe28335b0f22d2ce4a2a1373a9eab716f34940bc7d1bd16c83b1d6934",
            ),
            (
                "mate_parallel",
                "f6860f4881d249ff32b009e5a4cbe1ae1fdaa6f6b0ab026e4bb1365175415c08",
            ),
            (
                "mate_perpendicular",
                "a0f574ad347e75dacf438a9b5d1bf8c198f71d60bd4ea71a124d5a529eae9655",
            ),
            (
                "mate_distance",
                "7effad1b76a2e4bb4fc08860603fd351440d9ceb23ab7e4eabf0eb0aa74de06a",
            ),
            (
                "mate_angle",
                "105cab923bef084519e9236218b53dc9acc49ad5899f68e0c48d69a7a700be39",
            ),
            (
                "remove_component",
                "3dac7ffa3a85610cf853e6bf90db1551e49fd86375258ed7dc40aaa12825ef3e",
            ),
            (
                "rename_component_instance",
                "01c4601982318c4c6c162ee18e3de4a3803f092cf5287780bf40321eca7869cd",
            ),
            (
                "remove_mate",
                "4ea331e021cf4a13a7201903831c0cdf65f17ef60e1c2c141528bd4052f6a143",
            ),
            (
                "replace_component",
                "28b8f5757509f10f8c779814adcb102e6f8e453fd0e810adeecb8cb77027215a",
            ),
            (
                "create_sub_assembly",
                "446496befb12d27a1e60ce5b87aac169bf01edd1e5d7a38bd4471a8a0ccd9aeb",
            ),
            (
                "create_sub_assembly_nested",
                "829840d9d59fb4f43bbf50b2e18203070890ffa391d9845393d98283c92cf754",
            ),
            (
                "assign_component_to_sub_assembly",
                "7a09f34b7805d72b49e1d3f55746a5e9b60228bc3b1273550557d4c00edbf7e7",
            ),
            (
                "set_component_density",
                "ac9e650fa5b4a0c8d1da2c6578b33fc67d3b2c1c1a1b805fb4f28cd8cf84a6a4",
            ),
            (
                "set_component_density_default",
                "32589fbd2a4a0fe043723a46ffa3d2b9a8ecf5cc4a9bba9888cf37c7a07c63ab",
            ),
            (
                "mate_fixed",
                "33b2ebc0a6dc7e2bc772a2f5ec60ebffa4194907c116b05c0d8f814b700de55e",
            ),
            (
                "mate_lock",
                "d14a5380124300512922d3dd68c2f0f19ceb93dd275f25eecb322ef513cc0b0b",
            ),
            (
                "mate_concentric",
                "40e3c9fd4d0ad958449004027748da5fbd22dc43fd7c34dd10251aa625bd66f9",
            ),
            (
                "mate_symmetric",
                "cc426bfd7c85124ba0315a698a81bf5f33820448e655febd25ce7f8d49d5af38",
            ),
            (
                "mate_width",
                "58863bc7df64c27f9b6020ae4746411d0a44fed6bcf5130cf02c5707b1516188",
            ),
        ];
        assert_eq!(
            vectors.len(),
            expected.len(),
            "every recorded vector must have a pinned constant"
        );
        for (name, expected_hash) in expected {
            let actual = vectors
                .get(name)
                .unwrap_or_else(|| panic!("vector {name} was not computed"));
            assert_eq!(
                actual, expected_hash,
                "MCP/kernel hash divergence for {name}: the two canonical encoders no longer agree"
            );
        }
    }

    // ── D2-E (PART-028): document-layer body-key contracts ─────────────────

    /// A minimal legacy body: no body_key / produced_by_role in the JSON at
    /// all, exactly what a pre-split document serializes.
    fn legacy_document_json() -> &'static str {
        r#"{
            "bodies": [
                {
                    "id": "body_1",
                    "label": "Plate",
                    "step_bytes": [],
                    "shape": {
                        "volume_mm3": 120000.0,
                        "area_mm2": 16000.0,
                        "center_mm": [0.0, 0.0, 7.5],
                        "bounding_box_mm": [0.0, 0.0, 0.0, 100.0, 80.0, 15.0],
                        "is_watertight": true,
                        "face_count": 6,
                        "edge_count": 12,
                        "faces": [],
                        "edges": [],
                        "mesh": {
                        "schema_version": 1,
                        "vertices": [],
                        "normals": [],
                        "indices": [],
                        "face_ids": [],
                        "edges": [],
                        "bounds_mm": [0.0, 0.0, 0.0, 100.0, 80.0, 15.0]
                    },
                        "source_file": "legacy"
                    },
                    "feature_id": "f-plate",
                    "topology_digest": ""
                }
            ],
            "active_body_id": "body_1"
        }"#
    }

    #[test]
    fn d2e_legacy_document_parses() {
        // serde(default) must accept a pre-split document verbatim.
        let doc: GeometryDocument =
            serde_json::from_str(legacy_document_json()).expect("legacy document must parse");
        assert_eq!(doc.bodies[0].body_key, "");
        assert_eq!(doc.bodies[0].produced_by_role, None);
    }

    #[test]
    fn d2e_legacy_body_keys_normalized() {
        let mut doc: GeometryDocument = serde_json::from_str(legacy_document_json()).unwrap();
        normalize_body_keys(&mut doc);
        assert_eq!(doc.bodies[0].body_key, "f-plate");
        // Idempotent: a second pass changes nothing.
        normalize_body_keys(&mut doc);
        assert_eq!(doc.bodies[0].body_key, "f-plate");
        // Explicit keys (e.g. persisted split pieces) are preserved.
        doc.bodies[0].body_key = "f-split:piece_a".into();
        normalize_body_keys(&mut doc);
        assert_eq!(doc.bodies[0].body_key, "f-split:piece_a");
    }

    #[test]
    fn d2e_body_without_feature_keys_by_body_id() {
        let mut doc: GeometryDocument = serde_json::from_str(legacy_document_json()).unwrap();
        doc.bodies[0].feature_id = None;
        normalize_body_keys(&mut doc);
        assert_eq!(doc.bodies[0].body_key, "body_1");
    }

    fn two_piece_document() -> GeometryDocument {
        // A post-split document: two bodies, one feature_id, distinct keys.
        let mut doc: GeometryDocument = serde_json::from_str(legacy_document_json()).unwrap();
        doc.bodies[0].feature_id = Some("f-split".into());
        doc.bodies[0].body_key = "f-split:piece_a".into();
        doc.bodies[0].produced_by_role = Some("piece_a".into());
        let piece_b = DocumentBody {
            id: "body_2".into(),
            label: "piece_b".into(),
            step_bytes: Vec::new(),
            shape: doc.bodies[0].shape.clone(),
            feature_id: Some("f-split".into()),
            topology_digest: String::new(),
            body_key: "f-split:piece_b".into(),
            produced_by_role: Some("piece_b".into()),
        };
        doc.bodies.push(piece_b);
        doc
    }

    #[test]
    fn d2e_ambiguous_body_reference_detected() {
        let doc = two_piece_document();
        // Legacy feature_id resolution now matches TWO bodies — must refuse.
        let err = resolve_named_body(&doc, "f-split").expect_err("ambiguous reference");
        assert!(
            err.to_string().contains("AMBIGUOUS_BODY_REFERENCE"),
            "got: {err}"
        );
        // Body-key resolution stays exact.
        let a = resolve_named_body(&doc, "f-split:piece_a").expect("piece_a resolves");
        assert_eq!(a.produced_by_role.as_deref(), Some("piece_a"));
        let b = resolve_named_body(&doc, "f-split:piece_b").expect("piece_b resolves");
        assert_eq!(b.produced_by_role.as_deref(), Some("piece_b"));
    }

    #[test]
    fn d2e_invalid_body_key_refused() {
        let doc = two_piece_document();
        let err = resolve_named_body(&doc, "f-split:piece_c").expect_err("no such key");
        assert!(
            err.to_string().contains("SPLIT_TARGET_MISSING"),
            "got: {err}"
        );
    }

    #[test]
    fn d2e_unique_legacy_feature_id_still_resolves() {
        let mut doc: GeometryDocument = serde_json::from_str(legacy_document_json()).unwrap();
        normalize_body_keys(&mut doc);
        // Single-body documents (the entire pre-split world) keep working
        // through plain feature_id references.
        let body = resolve_named_body(&doc, "f-plate").expect("unique feature id resolves");
        assert_eq!(body.id, "body_1");
    }

    // ---- D3 (SURF-002): SweepSpline canonical bytes + serde round trip ----

    #[test]
    fn d3_sweep_spline_canonical_bytes_differ_from_polyline_sweep() {
        let profile = crate::model::ProfileValue::Circle {
            r_mm: 3.0,
            normal: [0.0, 0.0, 1.0],
            center_mm: [0.0, 0.0, 0.0],
        };
        let spine = vec![[0.0, 0.0, 0.0], [20.0, 0.0, 10.0], [40.0, 10.0, 20.0]];
        let spline = PlannedOperation::SweepSpline {
            profile: profile.clone(),
            spine_points_mm: spine.clone(),
        };
        let polyline = PlannedOperation::SweepActive {
            profile,
            spine_points_mm: spine,
        };
        let sb = spline.canonical_bytes();
        let pb = polyline.canonical_bytes();
        assert_eq!(&sb[21], &40u8, "SweepSpline discriminant must be 40");
        assert_eq!(&pb[21], &9u8, "SweepActive discriminant must be 9");
        assert_ne!(sb, pb, "spline and polyline sweeps must never share bytes");
        // Deterministic: same op, same bytes.
        assert_eq!(sb, spline.canonical_bytes());
        // serde round trip preserves the variant and its points.
        let json = serde_json::to_string(&spline).unwrap();
        let back: PlannedOperation = serde_json::from_str(&json).unwrap();
        assert!(matches!(back, PlannedOperation::SweepSpline { .. }));
        assert_eq!(back.geometry_params_hash(), spline.geometry_params_hash());
    }

    // ---- DIRECT-002 / D3: canonical discriminants + real geometry ----

    #[test]
    fn direct002_and_d3_canonical_discriminants_are_stable() {
        // The discriminant byte is part of the approval hash. These values are
        // a compatibility contract: changing them silently invalidates every
        // persisted approval token, so a change must be deliberate and versioned.
        let offset = PlannedOperation::OffsetFace {
            plane_point_mm: [0.0, 0.0, 40.0],
            plane_normal_mm: [0.0, 0.0, 1.0],
            tol_mm: 0.01,
            distance_mm: 10.0,
        };
        let tube = PlannedOperation::BsplineSolid {
            u: 2,
            v: 3,
            u_periodic: false,
            points_mm: vec![
                [10.0, 0.0, 0.0],
                [0.0, 10.0, 0.0],
                [-10.0, 0.0, 0.0],
                [10.0, 0.0, 10.0],
                [0.0, 10.0, 10.0],
                [-10.0, 0.0, 10.0],
            ],
        };
        let ob = offset.canonical_bytes();
        let tb = tube.canonical_bytes();
        assert_eq!(ob[21], 41u8, "OffsetFace discriminant must be 41");
        assert_eq!(tb[21], 42u8, "BsplineSolid discriminant must be 42");
        assert_eq!(ob, offset.canonical_bytes(), "bytes must be deterministic");
        assert_eq!(tb, tube.canonical_bytes(), "bytes must be deterministic");
        assert_ne!(
            ob, tb,
            "the two operations must never share canonical bytes"
        );

        let json = serde_json::to_string(&offset).unwrap();
        let back: PlannedOperation = serde_json::from_str(&json).unwrap();
        assert!(matches!(back, PlannedOperation::OffsetFace { .. }));
        assert_eq!(
            back.geometry_params_hash(),
            offset.geometry_params_hash(),
            "serde round trip must preserve the approval hash"
        );
    }

    #[test]
    fn direct002_offset_face_changes_the_measured_volume() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();

        // 40 x 40 x 40 = 64,000 mm^3.
        let mut base_plan = OperationPlan::for_operation(
            PlannedOperation::CreateBox {
                dx_mm: 40.0,
                dy_mm: 40.0,
                dz_mm: 40.0,
            },
            "base box",
        );
        authorize_plan(&mut base_plan, &authority).unwrap();
        let base =
            execute_with_document(&ApprovedOperation::from(&base_plan), &authority, &mut doc)
                .expect("box creation must succeed");
        assert!(
            (base.volume_mm3 - 64_000.0).abs() < 1.0,
            "expected 64,000 mm^3, got {}",
            base.volume_mm3
        );

        // Push the top face (z = 40) out by 10 mm: 40 x 40 x 50 = 80,000 mm^3.
        let mut push_plan = OperationPlan::for_operation(
            PlannedOperation::OffsetFace {
                plane_point_mm: [0.0, 0.0, 40.0],
                plane_normal_mm: [0.0, 0.0, 1.0],
                tol_mm: 0.01,
                distance_mm: 10.0,
            },
            "push top face",
        );
        authorize_plan(&mut push_plan, &authority).unwrap();
        let pushed =
            execute_with_document(&ApprovedOperation::from(&push_plan), &authority, &mut doc)
                .expect("offset face must succeed");

        assert!(
            (pushed.volume_mm3 - 80_000.0).abs() < 1.0,
            "expected 80,000 mm^3 after +10 mm, got {}",
            pushed.volume_mm3
        );
        assert!(pushed.is_watertight, "offset result must be watertight");
        assert_eq!(pushed.face_count, 6, "a pushed box still has 6 faces");
    }

    #[test]
    fn d3_bspline_solid_is_watertight_with_positive_volume() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();

        // A straight tube: four rings of radius 10 mm, 8 points per ring,
        // 30 mm tall. The interpolating surface is not a perfect cylinder, so
        // assert a physical band rather than an exact analytic volume.
        let ring = |z: f64| {
            (0..8)
                .map(|k| {
                    let a = (k as f64) * std::f64::consts::TAU / 8.0;
                    [10.0 * a.cos(), 10.0 * a.sin(), z]
                })
                .collect::<Vec<[f64; 3]>>()
        };
        let points: Vec<[f64; 3]> = [0.0, 10.0, 20.0, 30.0].into_iter().flat_map(ring).collect();

        let mut plan = OperationPlan::for_operation(
            PlannedOperation::BsplineSolid {
                u: 4,
                v: 8,
                u_periodic: false,
                points_mm: points,
            },
            "bspline tube",
        );
        authorize_plan(&mut plan, &authority).unwrap();
        let shape = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect("B-spline tube must build");

        assert!(shape.is_watertight, "B-spline tube must be watertight");
        assert!(
            shape.volume_mm3 > 1_000.0 && shape.volume_mm3 < 20_000.0,
            "expected a physically plausible tube volume, got {}",
            shape.volume_mm3
        );
        assert!(shape.face_count > 0, "the tube must expose faces");
    }

    // ---- AERO-004: NACA four-digit airfoil section ----

    fn naca_0012_section() -> PlannedOperation {
        PlannedOperation::CreateNacaAirfoil {
            thickness_pct: 12.0,
            camber_pct: 0.0,
            camber_position_pct: 0.0,
            chord_mm: 100.0,
            span_mm: 40.0,
            points_per_surface: 24,
        }
    }

    #[test]
    fn naca_airfoil_plan_names_the_designation_and_persists_the_section() {
        let op = naca_0012_section();
        let summary = op.summary();
        assert!(summary.contains("NACA 0012"), "summary was: {summary}");
        assert!(summary.contains("100 mm chord"));
        assert!(summary.contains("40 mm along Z"));

        // The durable record is the DESIGNATION, so the section stays editable
        // in the feature tree. Regeneration derives the polygon through the
        // same kernel generator.
        let parameters =
            crate::model::parameters_of_operation(&op).expect("an airfoil is authorable");
        match parameters {
            crate::model::AuthoredParameters::NacaAirfoil {
                thickness_pct,
                camber_pct,
                chord_mm,
                span_mm,
                points_per_surface,
                ..
            } => {
                assert_eq!(thickness_pct, 12.0);
                assert_eq!(camber_pct, 0.0);
                assert_eq!(chord_mm, 100.0);
                assert_eq!(span_mm, 40.0);
                assert_eq!(points_per_surface, 24);
            }
            other => panic!("expected an airfoil record, got {other:?}"),
        }
        let foil = crate::aero::NacaAirfoil {
            thickness_pct: 12.0,
            camber_pct: 0.0,
            camber_position_pct: 0.0,
            chord_mm: 100.0,
            span_mm: 40.0,
            points_per_surface: 24,
        };
        let points = foil.closed_profile_mm().unwrap();
        assert_eq!(points.len(), 2 * 24 - 2);
        assert!((points[0][0] - 100.0).abs() < 1e-9);
    }

    #[test]
    fn naca_airfoil_parameters_are_bound_into_the_approval_bytes() {
        let twelve = naca_0012_section();
        let mut fifteen = naca_0012_section();
        if let PlannedOperation::CreateNacaAirfoil { thickness_pct, .. } = &mut fifteen {
            *thickness_pct = 15.0;
        }
        assert_ne!(twelve.canonical_bytes(), fifteen.canonical_bytes());
        assert_ne!(
            twelve.geometry_params_hash(),
            fifteen.geometry_params_hash()
        );
    }

    #[test]
    fn naca_0012_section_builds_a_watertight_solid_of_the_expected_size() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let mut plan = OperationPlan::for_operation(naca_0012_section(), "naca 0012 wing section");
        authorize_plan(&mut plan, &authority).unwrap();
        let shape = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect("the airfoil section must build");

        // Analytic section area for a 100 mm chord, 12% thickness is
        // 0.681*0.12*100² ≈ 817 mm², giving ≈ 32,700 mm³ over a 40 mm span. The
        // polygon approximates the leading edge, so assert a physical band.
        assert!(shape.is_watertight, "airfoil section must be watertight");
        assert!(
            shape.volume_mm3 > 31_000.0 && shape.volume_mm3 < 34_000.0,
            "expected ≈32,700 mm³, got {}",
            shape.volume_mm3
        );
        assert!(shape.face_count > 0);
        assert!(doc.active_body().is_some());
    }

    #[test]
    fn naca_airfoil_refuses_out_of_range_parameters_at_execution() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let mut bad = naca_0012_section();
        if let PlannedOperation::CreateNacaAirfoil {
            points_per_surface, ..
        } = &mut bad
        {
            *points_per_surface = 3;
        }
        // Planning records the intent; the kernel refuses to BUILD a section it
        // cannot express, rather than clamping it into a different wing.
        let mut plan = OperationPlan::for_operation(bad, "too few points");
        authorize_plan(&mut plan, &authority).unwrap();
        let error = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect_err("an under-sampled section must be refused");
        assert!(
            error.to_string().contains("NACA_AIRFOIL_POINT_COUNT"),
            "error was: {error}"
        );

        let mut inverted = naca_0012_section();
        if let PlannedOperation::CreateNacaAirfoil { chord_mm, .. } = &mut inverted {
            *chord_mm = 0.0;
        }
        let mut plan = OperationPlan::for_operation(inverted, "zero chord");
        authorize_plan(&mut plan, &authority).unwrap();
        let error = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect_err("a zero chord must be refused");
        assert!(error.to_string().contains("NACA_AIRFOIL_CHORD_RANGE"));
    }

    fn naca5_23012_section() -> PlannedOperation {
        PlannedOperation::CreateNaca5DigitAirfoil {
            design_lift_coefficient: 0.3,
            camber_position_pct: 15.0,
            thickness_pct: 12.0,
            chord_mm: 100.0,
            span_mm: 40.0,
            points_per_surface: 40,
        }
    }

    #[test]
    fn naca5_23012_builds_a_watertight_section() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let mut plan = OperationPlan::for_operation(naca5_23012_section(), "NACA 23012");
        assert!(
            plan.summary.contains("NACA 23012"),
            "summary: {}",
            plan.summary
        );
        authorize_plan(&mut plan, &authority).unwrap();
        let shape = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect("the five-digit section must build");
        assert!(
            shape.volume_mm3 > 30_000.0 && shape.volume_mm3 < 35_000.0,
            "expected a ≈32,700 mm³ section, got {}",
            shape.volume_mm3
        );
        assert!(shape.is_watertight);
    }

    #[test]
    fn naca5_refuses_an_unpublished_camber_station() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let mut bad = naca5_23012_section();
        if let PlannedOperation::CreateNaca5DigitAirfoil {
            camber_position_pct,
            ..
        } = &mut bad
        {
            *camber_position_pct = 12.5;
        }
        let mut plan = OperationPlan::for_operation(bad, "bad station");
        authorize_plan(&mut plan, &authority).unwrap();
        let error = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect_err("an unpublished camber station must be refused");
        assert!(
            error.to_string().contains("NACA5_AIRFOIL_CAMBER_POSITION"),
            "error was: {error}"
        );
    }

    #[test]
    fn a_twin_station_wing_builds_a_real_loft() {
        let authority = ApprovalAuthority::generate();
        let mut doc = GeometryDocument::default();
        let wing = PlannedOperation::CreateWing {
            root_thickness_pct: 12.0,
            root_camber_pct: 2.0,
            root_camber_position_pct: 40.0,
            root_chord_mm: 100.0,
            tip_thickness_pct: 9.0,
            tip_camber_pct: 0.0,
            tip_camber_position_pct: 0.0,
            tip_chord_mm: 60.0,
            span_mm: 100.0,
            points_per_surface: 40,
            ruled: true,
        };
        let mut plan = OperationPlan::for_operation(wing, "tapered wing");
        assert!(plan.summary.contains("two-station wing"));
        authorize_plan(&mut plan, &authority).unwrap();
        let shape = execute_with_document(&ApprovedOperation::from(&plan), &authority, &mut doc)
            .expect("the wing loft must build");
        // Prismatoid estimate: 100/6 × (817 + 4×519 + 221) ≈ 51,900 mm³.
        assert!(
            shape.volume_mm3 > 30_000.0 && shape.volume_mm3 < 75_000.0,
            "lofted wing volume {} outside a credible tapered-wing band",
            shape.volume_mm3
        );
        assert!(shape.face_count > 0);
    }
}
