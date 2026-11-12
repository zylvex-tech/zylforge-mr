//! v2 NDJSON session protocol for the isolated `zylforge-step-parser` worker.
//!
//! WIRE CONTRACT (line-delimited JSON over stdin/stdout):
//! ```text
//!   client → hello    {"type":"hello","protocol":2,"client":"kernel","capabilities":[]}
//!   server → ready    {"type":"ready","protocol":2,"capabilities":["create_box",...],"max_frame_bytes":16777216,"server":"zylforge-step-parser"}
//!   client → request  {"type":"request","id":"op-1","op":"create_box","params":{"dx_mm":100,"dy_mm":50,"dz_mm":20}}
//!   server → result   {"type":"result","id":"op-1","data":<ShapeData>,"slot":"slot-0"}
//!   server → error    {"type":"error","id":"op-1","code":"OP_INVALID_PARAMS","message":"..."}
//!   server → fatal    {"type":"fatal","code":"PROTOCOL_VERSION_UNSUPPORTED","message":"..."}
//! ```
//!
//! DESIGN PRINCIPLES (CAD-01 master directive, F2 authorization):
//! - *Negotiated protocol version*: the client announces the version it wants;
//!   the server only accepts its exact supported version. Any mismatch is
//!   **fail-closed** — the server emits `fatal` and exits rather than silently
//!   downgrading. v1 (the positional CLI) is a separate, untouched surface.
//! - *Explicit operation IDs*: every `request` carries a caller-chosen `id`; the
//!   matching `result`/`error` echoes it, so request/response stay ordered and
//!   correlate even under pipelining.
//! - *Typed parameters*: each operation names a `params` object deserialized
//!   into a strongly-typed struct server-side; malformed params are a structured
//!   `OP_INVALID_PARAMS` error, not a panic.
//! - *Bounded frames*: every frame is a single line capped at `MAX_FRAME_BYTES`.
//!   The reader refuses to buffer beyond that, so a buggy/abusive client cannot
//!   exhaust memory. The bound is advertised in `ready`.
//! - *Capability advertisement*: `ready` lists the operations this worker
//!   actually implements, so the client can fail fast on unsupported ops.
//! - *Structured errors*: every error carries a stable `code` (see
//!   [`WorkerError`]) plus a human-readable `message`.
//! - *Ordered request/response*: the server answers each `request` in arrival
//!   order; per-request errors are recoverable (the session keeps running).
//!
//! This module is pure data + negotiation logic. The I/O framing and the
//! in-process session server/client live in [`crate::geometry::session`].

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::isolated_parser::ShapeData;

/// The only protocol version this implementation speaks. Bump only when the
/// wire contract changes incompatibly; negotiation is exact-match (fail-closed).
pub const PROTOCOL_VERSION: u32 = 2;

/// Maximum bytes of a single NDJSON frame (input or output). Reading past this
/// bound is refused before any unbounded allocation occurs.
pub const MAX_FRAME_BYTES: usize = 16 * 1024 * 1024;

pub const CAP_CREATE_BOX: &str = "create_box";
pub const CAP_CREATE_CYLINDER: &str = "create_cylinder";
pub const CAP_TRANSFORM: &str = "transform";
pub const CAP_EXTRUDE: &str = "extrude";
pub const CAP_BOOLEAN: &str = "boolean";
pub const CAP_FILLET: &str = "fillet";
pub const CAP_CHAMFER: &str = "chamfer";
pub const CAP_LOFT: &str = "loft";
pub const CAP_SWEEP: &str = "sweep";
/// Helical sweep spine (`sweep_helix`): executed by `execute_op` in
/// `session.rs` but absent from this list until 2026-11-11 — an
/// advertised-vs-implemented drift (the worker ran it while claiming not to
/// support it). Kept adjacent to `CAP_SWEEP` because the two share a spine.
pub const CAP_SWEEP_HELIX: &str = "sweep_helix";
pub const CAP_REVOLVE: &str = "revolve";
pub const CAP_IMPORT_STEP: &str = "import_step";
pub const CAP_IMPORT_STEP_MULTI: &str = "import_step_multi";
pub const CAP_SERIALIZE: &str = "serialize";
pub const CAP_HOLE: &str = "hole";
pub const CAP_SHELL: &str = "shell";
pub const CAP_RECT_PATTERN: &str = "rect_pattern";
pub const CAP_CIRC_PATTERN: &str = "circ_pattern";
pub const CAP_MIRROR: &str = "mirror";
pub const CAP_SPHERE: &str = "sphere";
pub const CAP_CONE: &str = "cone";
pub const CAP_TORUS: &str = "torus";
pub const CAP_SCALE: &str = "scale";
pub const CAP_ROTATE: &str = "rotate";
pub const CAP_OFFSET: &str = "offset";
pub const CAP_SEW: &str = "sew";
pub const CAP_CLEAN: &str = "clean";
pub const CAP_DRAFT_ANGLE: &str = "draft_angle";
pub const CAP_CONVERT: &str = "convert";
pub const CAP_SWEEP_SPLINE: &str = "sweep_spline";
pub const CAP_BSPLINE_SOLID: &str = "bspline_solid";
pub const CAP_OFFSET_FACE: &str = "offset_face";

/// Operations this worker advertises. Keep in sync with `execute_op` in
/// `session.rs`; an advertised-but-unimplemented op is a protocol bug.
pub fn supported_capabilities() -> Vec<String> {
    vec![
        CAP_CREATE_BOX.to_string(),
        CAP_CREATE_CYLINDER.to_string(),
        CAP_TRANSFORM.to_string(),
        CAP_EXTRUDE.to_string(),
        CAP_BOOLEAN.to_string(),
        CAP_FILLET.to_string(),
        CAP_CHAMFER.to_string(),
        CAP_LOFT.to_string(),
        CAP_SWEEP.to_string(),
        CAP_SWEEP_HELIX.to_string(),
        CAP_REVOLVE.to_string(),
        CAP_IMPORT_STEP.to_string(),
        CAP_IMPORT_STEP_MULTI.to_string(),
        CAP_SERIALIZE.to_string(),
        CAP_HOLE.to_string(),
        CAP_SHELL.to_string(),
        CAP_RECT_PATTERN.to_string(),
        CAP_CIRC_PATTERN.to_string(),
        CAP_MIRROR.to_string(),
        CAP_SPHERE.to_string(),
        CAP_CONE.to_string(),
        CAP_TORUS.to_string(),
        CAP_SCALE.to_string(),
        CAP_ROTATE.to_string(),
        CAP_OFFSET.to_string(),
        CAP_SEW.to_string(),
        CAP_CLEAN.to_string(),
        CAP_DRAFT_ANGLE.to_string(),
        CAP_CONVERT.to_string(),
        CAP_SWEEP_SPLINE.to_string(),
        CAP_BSPLINE_SOLID.to_string(),
        CAP_OFFSET_FACE.to_string(),
    ]
}

/// Structured worker error taxonomy. `code()` is the stable wire string; the
/// message is human-readable detail. Recoverable per-request faults use
/// `PROTOCOL_*`/`OP_*` codes carried on `error`; unrecoverable session faults
/// use `fatal`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum WorkerError {
    ProtocolVersionUnsupported { requested: u32 },
    ProtocolInvalidFrame,
    ProtocolMalformedMessage { detail: String },
    ProtocolUnknownOp { op: String },
    OpInvalidParams { detail: String },
    OpExecutionFailed { detail: String },
    SessionAborted,
}

impl WorkerError {
    pub fn code(&self) -> &'static str {
        match self {
            WorkerError::ProtocolVersionUnsupported { .. } => "PROTOCOL_VERSION_UNSUPPORTED",
            WorkerError::ProtocolInvalidFrame => "PROTOCOL_INVALID_FRAME",
            WorkerError::ProtocolMalformedMessage { .. } => "PROTOCOL_MALFORMED_MESSAGE",
            WorkerError::ProtocolUnknownOp { .. } => "PROTOCOL_UNKNOWN_OP",
            WorkerError::OpInvalidParams { .. } => "OP_INVALID_PARAMS",
            WorkerError::OpExecutionFailed { .. } => "OP_EXECUTION_FAILED",
            WorkerError::SessionAborted => "SESSION_ABORTED",
        }
    }

    pub fn message(&self) -> String {
        match self {
            WorkerError::ProtocolVersionUnsupported { requested } => format!(
                "protocol version {requested} is not supported; this worker only speaks v{PROTOCOL_VERSION} (fail-closed)"
            ),
            WorkerError::ProtocolInvalidFrame => {
                format!("frame exceeded the {MAX_FRAME_BYTES}-byte bounded limit")
            }
            WorkerError::ProtocolMalformedMessage { detail } => detail.clone(),
            WorkerError::ProtocolUnknownOp { op } => format!("unknown operation: {op}"),
            WorkerError::OpInvalidParams { detail } => detail.clone(),
            WorkerError::OpExecutionFailed { detail } => detail.clone(),
            WorkerError::SessionAborted => "session aborted".to_string(),
        }
    }
}

/// Strongly-typed parameter objects. Deserialized from each request's `params`
/// so the kernel enforces shape at the boundary instead of trusting raw JSON.
#[derive(Debug, Clone, Deserialize)]
pub struct BoxParams {
    pub dx_mm: f64,
    pub dy_mm: f64,
    pub dz_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CylinderParams {
    pub r_mm: f64,
    pub h_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TransformParams {
    pub dx_mm: f64,
    pub dy_mm: f64,
    pub dz_mm: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Extrude a closed planar profile along a vector. The profile is authored data:
/// it is what the feature document persists, and the solid is derived from it.
#[derive(Debug, Clone, Deserialize)]
pub struct ExtrudeParams {
    pub profile: super::occt_ffi::SketchProfile,
    pub vector_mm: [f64; 3],
}

/// A boolean between two in-session slots.
///
/// `tool_slot` is REQUIRED and `target_slot` defaults to the active slot. Making
/// the tool implicit would let a cut depend on request ordering, which quietly
/// makes the model irreproducible — the opposite of what a feature document is for.
#[derive(Debug, Clone, Deserialize)]
pub struct BooleanParams {
    pub op: super::occt_ffi::BooleanOp,
    pub tool_slot: String,
    #[serde(default)]
    pub target_slot: Option<String>,
}

/// Fillet or chamfer. One shape, one size, one edge selection; the op itself
/// distinguishes round from bevel.
#[derive(Debug, Clone, Deserialize)]
pub struct BlendParams {
    /// Fillet radius or chamfer distance, in millimetres.
    pub size_mm: f64,
    pub edges: super::occt_ffi::EdgeSelection,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Loft between multiple cross-section profiles. Each profile is positioned at
/// its authored3D coordinates; the kernel builds a solid by interpolating
/// between the sections.
#[derive(Debug, Clone, Deserialize)]
pub struct LoftParams {
    pub sections: Vec<super::occt_ffi::SketchProfile>,
    #[serde(default)]
    pub ruled: bool,
}

/// SURF-002: sweep along a REAL OCCT helix edge (radius/pitch/height).
#[derive(Debug, Clone, Deserialize)]
pub struct SweepHelixParams {
    pub profile: crate::geometry::occt_ffi::SketchProfile,
    pub radius_mm: f64,
    pub pitch_mm: f64,
    pub height_mm: f64,
}

/// Sweep a profile along a spine path. The spine is a polyline of3D points;
/// the profile is swept from the first point to the last.
#[derive(Debug, Clone, Deserialize)]
pub struct SweepParams {
    pub profile: super::occt_ffi::SketchProfile,
    pub spine_points_mm: Vec<[f64; 3]>,
}

/// D3 (SURF-002): sweep a profile along a 3D B-spline spine interpolating
/// the given points (NotAKnot end conditions). The worker builds the spline
/// with the kernel's exact curve — no JS re-derivation.
#[derive(Debug, Clone, Deserialize)]
pub struct SweepSplineParams {
    pub profile: super::occt_ffi::SketchProfile,
    pub spine_points_mm: Vec<[f64; 3]>,
}

/// D3 (FREEFORM): a watertight lofted tube through a u×v point grid — the
/// kernel interpolates a tensor-product B-spline surface (V periodic, U
/// optionally periodic) through the rows and sews it into a closed solid.
/// `points_mm` is row-major: index i*v + j for (i in 0..u, j in 0..v).
#[derive(Debug, Clone, Deserialize)]
pub struct BsplineSolidParams {
    pub u: usize,
    pub v: usize,
    #[serde(default)]
    pub u_periodic: bool,
    pub points_mm: Vec<[f64; 3]>,
}

/// DIRECT-002: push/pull the planar faces lying on the named plane.
#[derive(Debug, Clone, Deserialize)]
pub struct OffsetFaceParams {
    pub plane_point_mm: [f64; 3],
    pub plane_normal_mm: [f64; 3],
    pub tol_mm: f64,
    pub distance_mm: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Revolve a profile around an axis by a given angle.
#[derive(Debug, Clone, Deserialize)]
pub struct RevolveParams {
    pub profile: super::occt_ffi::SketchProfile,
    pub axis_origin: [f64; 3],
    pub axis_direction: [f64; 3],
    pub angle_rad: f64,
}

/// Drill a cylindrical hole into the active body. Compound: creates a cylinder
/// at `position` along `direction`, then boolean-subtracts from `input_slot`.
#[derive(Debug, Clone, Deserialize)]
pub struct HoleParams {
    pub position: [f64; 3],
    pub direction: [f64; 3],
    pub radius_mm: f64,
    pub depth_mm: f64,
    /// When true, `depth_mm` is ignored and the tool depth is derived from the
    /// target body's bounding box so the hole always exits the far side.
    #[serde(default)]
    pub through_all: bool,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Hollow the active body with uniform wall thickness. `open_face_ids` selects
/// which faces become the shell opening; when empty, the body is sealed.
#[derive(Debug, Clone, Deserialize)]
pub struct ShellParams {
    pub thickness_mm: f64,
    #[serde(default)]
    pub open_face_ids: Vec<u64>,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Repeat a feature in a 2D rectangular grid (clone + translate + union).
#[derive(Debug, Clone, Deserialize)]
pub struct RectPatternParams {
    pub direction_1: [f64; 3],
    pub count_1: u32,
    pub spacing_1_mm: f64,
    #[serde(default)]
    pub direction_2: Option<[f64; 3]>,
    #[serde(default)]
    pub count_2: Option<u32>,
    #[serde(default)]
    pub spacing_2_mm: Option<f64>,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Repeat a feature around an axis (clone + rotate + union).
#[derive(Debug, Clone, Deserialize)]
pub struct CircPatternParams {
    pub axis_origin: [f64; 3],
    pub axis_direction: [f64; 3],
    pub count: u32,
    pub angle_rad: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Mirror the active body across a plane defined by origin + normal.
#[derive(Debug, Clone, Deserialize)]
pub struct MirrorParams {
    pub plane_origin: [f64; 3],
    pub plane_normal: [f64; 3],
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Load an existing STEP file into a session slot.
///
/// This is what lets a persisted document body re-enter a session: the parent
/// never holds a `Solid`, so it hands the worker a path and gets back a slot. It is
/// the input half of the replay bridge.
#[derive(Debug, Clone, Deserialize)]
pub struct ImportStepParams {
    pub path: String,
}

/// Serialize a slot's solid to a STEP file on disk.
///
/// The output half of the replay bridge. Bytes go to a file rather than inline in
/// a frame: a STEP body is unbounded in principle, frames are capped at 16 MiB, and
/// the atomic no-clobber write already exists for the v1 export verbs. The reply
/// carries the byte count and the path so the parent can read and verify.
#[derive(Debug, Clone, Deserialize)]
pub struct SerializeParams {
    pub path: String,
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Parameters for the universal format-conversion op (`convert`, DATA-008).
///
/// The worker loads `from_path` with the requested reader, re-measures the
/// geometry, serializes it to `to_path` in the requested writer, and returns
/// the measured shape data. All OCCT work stays in the child process; the
/// write is atomic and refuses to overwrite an existing target.
#[derive(Debug, Clone, Deserialize)]
pub struct ConvertParams {
    pub from_path: String,
    pub to_path: String,
    /// Reader id: "step" or "iges".
    pub source: String,
    /// Writer id: "step", "iges", "stl", "obj", "gltf", "dxf", "svg", or "3mf".
    pub target: String,
    /// Name stamped into the exported file's header/title block.
    #[serde(default)]
    pub name: Option<String>,
    /// SVG-only output dimensions in pixels.
    #[serde(default = "default_svg_width")]
    pub svg_width: f64,
    #[serde(default = "default_svg_height")]
    pub svg_height: f64,
}

fn default_svg_width() -> f64 {
    800.0
}

fn default_svg_height() -> f64 {
    600.0
}

#[derive(Debug, Clone, Deserialize)]
pub struct SphereParams {
    pub r_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ConeParams {
    pub r1_mm: f64,
    pub r2_mm: f64,
    pub h_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TorusParams {
    pub r_major_mm: f64,
    pub r_minor_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ScaleParams {
    pub factor: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RotateParams {
    pub axis_origin: [f64; 3],
    pub axis_direction: [f64; 3],
    pub angle_rad: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct OffsetParams {
    pub offset_mm: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SewParams {
    pub tolerance_mm: f64,
    #[serde(default)]
    pub input_slot: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CleanParams {
    #[serde(default)]
    pub input_slot: Option<String>,
}

/// Parameters for draft_angle operation.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DraftAngleParams {
    /// TShape address of each face to draft.
    pub face_tshape_ids: Vec<u64>,
    /// Pull direction [x, y, z].
    pub pull_direction: [f64; 3],
    /// Draft angle in radians.
    pub angle_rad: f64,
    /// Neutral plane origin [x, y, z].
    pub neutral_plane_origin: [f64; 3],
    /// Neutral plane normal [x, y, z].
    pub neutral_plane_normal: [f64; 3],
    #[serde(default)]
    pub input_slot: Option<String>,
}

// ---------------------------------------------------------------------------
// Client → server messages
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ClientMessage {
    Hello(ClientHello),
    Request(Request),
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ClientHello {
    pub protocol: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub client: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub capabilities: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Request {
    pub id: String,
    pub op: String,
    pub params: Value,
}

impl Request {
    pub fn new(id: impl Into<String>, op: impl Into<String>, params: Value) -> Self {
        Self {
            id: id.into(),
            op: op.into(),
            params,
        }
    }
}

// ---------------------------------------------------------------------------
// Server → client messages
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
#[allow(clippy::large_enum_variant)]
pub enum ServerMessage {
    Ready(ServerReady),
    Result(ResponseResult),
    MultiResult(ResponseMultiResult),
    Error(ServerError),
    Fatal(ServerFatal),
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ServerReady {
    pub protocol: u32,
    pub capabilities: Vec<String>,
    pub max_frame_bytes: usize,
    #[serde(default)]
    pub server: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResponseResult {
    pub id: String,
    pub data: ShapeData,
    /// Transient in-session slot the resulting shape was stored under. The
    /// client may reference it in a later `transform` `input_slot`. Slot IDs are
    /// worker-internal and never persisted (transient by CAD-01 design).
    pub slot: String,
}

/// Single body entry in a multi-body response.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MultiBodyEntry {
    pub index: u32,
    pub data: ShapeData,
    pub slot: String,
}

/// Result for `import_step_multi`: all bodies found in a STEP file, each in
/// its own transient slot.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResponseMultiResult {
    pub id: String,
    pub bodies: Vec<MultiBodyEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ServerError {
    #[serde(default)]
    pub id: Option<String>,
    pub code: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ServerFatal {
    pub code: String,
    pub message: String,
}

impl ServerError {
    pub fn from_worker(id: Option<String>, err: &WorkerError) -> Self {
        Self {
            id,
            code: err.code().to_string(),
            message: err.message(),
        }
    }
}

impl ServerFatal {
    pub fn from_worker(err: &WorkerError) -> Self {
        Self {
            code: err.code().to_string(),
            message: err.message(),
        }
    }
}

/// Fail-closed negotiation: accept only the exact supported version. Returns the
/// `ready` payload on success; the mismatched-version error otherwise.
pub fn negotiate(hello: &ClientHello) -> Result<ServerReady, WorkerError> {
    if hello.protocol != PROTOCOL_VERSION {
        return Err(WorkerError::ProtocolVersionUnsupported {
            requested: hello.protocol,
        });
    }
    Ok(ServerReady {
        protocol: PROTOCOL_VERSION,
        capabilities: supported_capabilities(),
        max_frame_bytes: MAX_FRAME_BYTES,
        server: "zylforge-step-parser".to_string(),
    })
}
