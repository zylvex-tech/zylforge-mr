//! v2 NDJSON session runtime: the in-process **server** loop (runs inside the
//! `zylforge-step-parser --session` child) and the kernel-side **client**
//! ([`SessionClient`]) that drives it.
//!
//! Both halves speak the contract in [`crate::geometry::protocol`]. The server
//! executes the kernel's *supported* operations (box / cylinder / transform) via
//! the real OCCT bindings, holding each created shape in an in-memory session
//! slot so a later `transform` can operate on it without a file round trip.
//!
//! Crash containment is preserved: the server runs in the isolated child, and the
//! client degrades any child death (segfault, OOM, kill) into a structured
//! `KernelError::Geometry` — never a parent panic. Bounded frames cap memory on
//! both ends. Negotiation is fail-closed (see [`crate::geometry::protocol`]).

use std::collections::HashMap;
use std::io::{BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};

use serde_json::json;
use serde_json::Value;

use super::isolated_parser::locate_step_parser_binary;
use super::occt_ffi::OcctShape;
use super::protocol::PROTOCOL_VERSION;
use super::protocol::{
    negotiate, ClientHello, ClientMessage, MultiBodyEntry, Request, ResponseMultiResult,
    ResponseResult, ServerError, ServerFatal, ServerMessage, ServerReady, WorkerError,
};
use crate::{KernelError, KernelResult};

/// One line read off the wire, or a framing outcome.
#[derive(Debug)]
enum LineResult {
    /// Clean EOF (peer closed the stream).
    Eof,
    /// A single line exceeded [`super::protocol::MAX_FRAME_BYTES`].
    Oversize,
    /// A complete line (newline-terminated, or final line without newline).
    Line(String),
}

/// Read a single newline-delimited frame, never buffering beyond `max` bytes.
/// A trailing `\r` (CRLF) is stripped. If a line exceeds `max`, the call marks
/// it oversize and discards the remainder up to the newline, then returns
/// [`LineResult::Oversize`] (the caller refuses the unbounded frame). On EOF with
/// a non-empty partial buffer, that final line is still returned.
fn read_bounded_line<R: Read>(reader: &mut R, max: usize) -> std::io::Result<LineResult> {
    let mut buf: Vec<u8> = Vec::with_capacity(256.min(max));
    let mut oversize = false;
    let mut byte = [0u8; 1];
    loop {
        let n = reader.read(&mut byte)?;
        if n == 0 {
            // EOF. Flush whatever we have; report oversize if the line was too long.
            return Ok(if buf.is_empty() && !oversize {
                LineResult::Eof
            } else if oversize {
                LineResult::Oversize
            } else {
                let mut s = String::from_utf8_lossy(&buf).into_owned();
                if s.ends_with('\r') {
                    s.pop();
                }
                LineResult::Line(s)
            });
        }
        if byte[0] == b'\n' {
            return Ok(if oversize {
                LineResult::Oversize
            } else {
                let mut s = String::from_utf8_lossy(&buf).into_owned();
                if s.ends_with('\r') {
                    s.pop();
                }
                LineResult::Line(s)
            });
        }
        if buf.len() >= max {
            // Already at the cap: mark oversize and discard further bytes until
            // the newline so we never retain an unbounded partial.
            oversize = true;
            continue;
        }
        buf.push(byte[0]);
    }
}

/// Outcome of executing a single request. Most ops produce one shape;
/// `import_step_multi` produces one per solid in the STEP file.
#[allow(clippy::large_enum_variant)]
enum ExecuteOutcome {
    Single(super::isolated_parser::ShapeData, String),
    Multi(Vec<(super::isolated_parser::ShapeData, String)>),
}

/// In-memory session state held by the server for the lifetime of one child
/// process. Slot IDs are transient worker-internal identifiers (CAD-01 design):
/// they are never persisted and never cross the kernel persistence boundary.
struct SessionState {
    slots: HashMap<String, OcctShape>,
    active: Option<String>,
    next: u64,
}

impl SessionState {
    fn new() -> Self {
        Self {
            slots: HashMap::new(),
            active: None,
            next: 0,
        }
    }

    fn alloc_slot(&mut self, shape: OcctShape) -> String {
        let id = format!("slot-{}", self.next);
        self.next += 1;
        self.slots.insert(id.clone(), shape);
        self.active = Some(id.clone());
        id
    }

    /// Execute a single request. Returns the measured shape data plus the slot it
    /// was stored under, or a structured [`WorkerError`] (recoverable — the
    /// session keeps running). Multi-body ops return `ExecuteOutcome::Multi`.
    fn execute(&mut self, req: &Request) -> Result<ExecuteOutcome, WorkerError> {
        match req.op.as_str() {
            "create_box" => {
                let p: super::protocol::BoxParams = parse_params(&req.params)?;
                let shape =
                    OcctShape::make_box(p.dx_mm, p.dy_mm, p.dz_mm).map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, "session:create_box")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "create_cylinder" => {
                let p: super::protocol::CylinderParams = parse_params(&req.params)?;
                let shape =
                    OcctShape::make_cylinder(p.r_mm, p.h_mm).map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, "session:create_cylinder")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "transform" => {
                let p: super::protocol::TransformParams = parse_params(&req.params)?;
                let slot_id = match &p.input_slot {
                    Some(id) => id.clone(),
                    None => self
                        .active
                        .clone()
                        .ok_or_else(|| WorkerError::OpInvalidParams {
                            detail: "no shape available to transform; create a box or cylinder first (or pass input_slot)".into(),
                        })?,
                };
                let shape =
                    self.slots
                        .get(&slot_id)
                        .ok_or_else(|| WorkerError::OpInvalidParams {
                            detail: format!("unknown input_slot: {slot_id}"),
                        })?;
                let translated = shape.clone().translate_by(p.dx_mm, p.dy_mm, p.dz_mm);
                let data = super::measure_shape(&translated, "session:transform")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(translated);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "extrude" => {
                let p: super::protocol::ExtrudeParams = parse_params(&req.params)?;
                let shape = OcctShape::extrude_profile(&p.profile, p.vector_mm)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:extrude").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "boolean" => {
                let p: super::protocol::BooleanParams = parse_params(&req.params)?;
                let target = self.shape_at(p.target_slot.as_deref(), "target")?.clone();
                let tool = self.shape_at(Some(&p.tool_slot), "tool")?.clone();
                let result = target
                    .boolean_with(p.op, &tool)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&result, "session:boolean")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "fillet" => {
                let p: super::protocol::BlendParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let blended = shape
                    .fillet_edges(p.size_mm, &p.edges)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&blended, "session:fillet")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(blended);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "chamfer" => {
                let p: super::protocol::BlendParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let blended = shape
                    .chamfer_edges(p.size_mm, &p.edges)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&blended, "session:chamfer")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(blended);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "loft" => {
                let p: super::protocol::LoftParams = parse_params(&req.params)?;
                let shape =
                    OcctShape::loft_profiles(&p.sections, p.ruled).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:loft").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "sweep_helix" => {
                let p: super::protocol::SweepHelixParams = parse_params(&req.params)?;
                let shape = OcctShape::sweep_helix(
                    &p.profile,
                    p.radius_mm,
                    p.pitch_mm,
                    p.height_mm,
                )
                .map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, "session:sweep_helix")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "sweep" => {
                let p: super::protocol::SweepParams = parse_params(&req.params)?;
                let shape = OcctShape::sweep_profile(&p.profile, &p.spine_points_mm)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:sweep").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "bspline_solid" => {
                let p: super::protocol::BsplineSolidParams = parse_params(&req.params)?;
                if p.u < 2 || p.v < 3 {
                    return Err(WorkerError::OpInvalidParams {
                        detail: "BSPLINE_GRID_INVALID: the grid must be at least 2x3 (u x v)".into(),
                    });
                }
                if p.points_mm.len() != p.u * p.v {
                    return Err(WorkerError::OpInvalidParams {
                        detail: format!(
                            "BSPLINE_GRID_MISMATCH: {} points for a {}x{} grid",
                            p.points_mm.len(),
                            p.u,
                            p.v
                        ),
                    });
                }
                let grid: Vec<Vec<[f64; 3]>> = (0..p.u)
                    .map(|i| (0..p.v).map(|j| p.points_mm[i * p.v + j]).collect())
                    .collect();
                let shape = OcctShape::bspline_solid(&grid, p.u_periodic)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, "session:bspline_solid")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "offset_face" => {
                let p: super::protocol::OffsetFaceParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .offset_face_planes(
                        p.plane_point_mm,
                        p.plane_normal_mm,
                        p.tol_mm,
                        p.distance_mm,
                    )
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&result, "session:offset_face")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "sweep_spline" => {
                let p: super::protocol::SweepSplineParams = parse_params(&req.params)?;
                let shape = OcctShape::sweep_profile_spline(&p.profile, &p.spine_points_mm)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, "session:sweep_spline")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "revolve" => {
                let p: super::protocol::RevolveParams = parse_params(&req.params)?;
                let shape = OcctShape::revolve_profile(
                    &p.profile,
                    p.axis_origin,
                    p.axis_direction,
                    p.angle_rad,
                )
                .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:revolve").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "import_step" => {
                let p: super::protocol::ImportStepParams = parse_params(&req.params)?;
                let shape = super::occt_ffi::load_step(std::path::Path::new(&p.path))
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, &format!("session:import({})", p.path))
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "import_step_multi" => {
                let p: super::protocol::ImportStepParams = parse_params(&req.params)?;
                let shapes = super::occt_ffi::load_step_multi(std::path::Path::new(&p.path))
                    .map_err(map_execution_error)?;
                let mut bodies = Vec::with_capacity(shapes.len());
                for shape in shapes {
                    let data =
                        super::measure_shape(&shape, &format!("session:import_multi({})", p.path))
                            .map_err(map_execution_error)?;
                    let slot = self.alloc_slot(shape);
                    bodies.push((data, slot));
                }
                Ok(ExecuteOutcome::Multi(bodies))
            }
            "serialize" => {
                let p: super::protocol::SerializeParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let bytes = shape.to_step_bytes().map_err(map_execution_error)?;
                super::isolated_parser::write_step_atomic_new(
                    std::path::Path::new(&p.path),
                    &bytes,
                )
                .map_err(map_execution_error)?;
                let data = super::measure_shape(&shape, &format!("session:serialize({})", p.path))
                    .map_err(map_execution_error)?;
                let slot = p
                    .input_slot
                    .or_else(|| self.active.clone())
                    .unwrap_or_default();
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "convert" => {
                let p: super::protocol::ConvertParams = parse_params(&req.params)?;
                let from = std::path::Path::new(&p.from_path);
                let to = std::path::Path::new(&p.to_path);
                // Load with the requested reader — all OCCT work stays in THIS
                // child process, so a malformed user file can never crash the
                // embedding app (the isolation discipline of this binary).
                let shape = match p.source.to_lowercase().as_str() {
                    "step" | "stp" => {
                        super::occt_ffi::load_step(from).map_err(map_execution_error)?
                    }
                    "iges" | "igs" => {
                        OcctShape::load_iges(from).map_err(map_execution_error)?
                    }
                    other => {
                        return Err(WorkerError::OpInvalidParams {
                            detail: format!(
                                "CONVERT_SOURCE_UNSUPPORTED: '{other}' — supported sources: step, iges"
                            ),
                        });
                    }
                };
                // Re-measure through the single measurement path: the conversion
                // report carries kernel facts, and an open-shell source is
                // refused exactly like a workbench import.
                let data = super::measure_shape(&shape, &format!("session:convert({})", p.from_path))
                    .map_err(map_execution_error)?;
                // Serialize with the requested writer. B-Rep targets keep real
                // topology; mesh targets tessellate the measured mesh.
                let name = p.name.unwrap_or_else(|| "ZylForge conversion".to_string());
                let bytes: Vec<u8> = match p.target.to_lowercase().as_str() {
                    "step" | "stp" => shape.to_step_bytes().map_err(map_execution_error)?,
                    "iges" | "igs" => shape.to_iges_bytes().map_err(map_execution_error)?,
                    "stl" => crate::interop::export_stl_binary(&data.mesh, &name)
                        .map_err(map_execution_error)?,
                    "obj" => crate::interop::export_obj(&data.mesh, &name)
                        .map(|s| s.into_bytes())
                        .map_err(map_execution_error)?,
                    "gltf" | "glb" => crate::interop::export_glb(&data.mesh, &name)
                        .map_err(map_execution_error)?,
                    "dxf" => crate::interop::export_dxf(&data.mesh, &name)
                        .map(|s| s.into_bytes())
                        .map_err(map_execution_error)?,
                    "svg" => crate::interop::export_svg_projection(
                        &data.mesh,
                        p.svg_width,
                        p.svg_height,
                        &name,
                    )
                    .map(|s| s.into_bytes())
                    .map_err(map_execution_error)?,
                    "3mf" => crate::interop::export_3mf(&data.mesh, &name)
                        .map_err(map_execution_error)?,
                    other => {
                        return Err(WorkerError::OpInvalidParams {
                            detail: format!(
                                "CONVERT_TARGET_UNSUPPORTED: '{other}' — supported targets: step, iges, stl, obj, gltf, dxf, svg, 3mf"
                            ),
                        });
                    }
                };
                // Atomic no-clobber write shared with every other serializer.
                super::isolated_parser::write_step_atomic_new(to, &bytes)
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "hole" => {
                let p: super::protocol::HoleParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                // The approval promised a hole AT `position` ALONG `direction`; the
                // tool cylinder is therefore built at the origin and placed by the
                // same rigid transform the plan described. Skipping either half
                // would drill somewhere the user never approved.
                let dir_mag = (p.direction[0] * p.direction[0]
                    + p.direction[1] * p.direction[1]
                    + p.direction[2] * p.direction[2])
                    .sqrt();
                if !dir_mag.is_finite() || dir_mag < 1e-9 {
                    return Err(WorkerError::OpInvalidParams {
                        detail: "HOLE_DIRECTION_DEGENERATE: hole direction must be a non-zero finite vector"
                            .into(),
                    });
                }
                if !p.position.iter().all(|v| v.is_finite()) {
                    return Err(WorkerError::OpInvalidParams {
                        detail: "HOLE_POSITION_NOT_FINITE: hole position must be finite".into(),
                    });
                }
                // Through-all derives its depth from the body's own bounding box:
                // twice the diagonal exceeds any chord, so the tool always exits
                // the far side regardless of where the entry point sits.
                let depth = if p.through_all {
                    let bb = shape.bounding_box_mm();
                    let diag = ((bb[3] - bb[0]).powi(2)
                        + (bb[4] - bb[1]).powi(2)
                        + (bb[5] - bb[2]).powi(2))
                        .sqrt();
                    if !diag.is_finite() || diag <= 0.0 {
                        return Err(WorkerError::OpInvalidParams {
                            detail: "HOLE_THROUGH_ALL_DEGENERATE: target body has a degenerate bounding box"
                                .into(),
                        });
                    }
                    diag * 2.0
                } else {
                    p.depth_mm
                };
                let mut hole = OcctShape::make_cylinder(p.radius_mm, depth)
                    .map_err(map_execution_error)?;
                // Minimal rotation carrying the tool's +Z onto the normalized
                // direction: axis = +Z × d, angle = atan2(|+Z × d|, +Z · d).
                let d = [
                    p.direction[0] / dir_mag,
                    p.direction[1] / dir_mag,
                    p.direction[2] / dir_mag,
                ];
                let cross_mag = (d[0] * d[0] + d[1] * d[1]).sqrt();
                if cross_mag > 1e-12 {
                    let angle = cross_mag.atan2(d[2]);
                    hole = hole
                        .rotate_around([0.0, 0.0, 0.0], [-d[1] / cross_mag, d[0] / cross_mag, 0.0], angle)
                        .map_err(map_execution_error)?;
                } else if d[2] < 0.0 {
                    // d ≈ −Z: a half turn about +X flips the tool.
                    hole = hole
                        .rotate_around(
                            [0.0, 0.0, 0.0],
                            [1.0, 0.0, 0.0],
                            std::f64::consts::PI,
                        )
                        .map_err(map_execution_error)?;
                }
                let hole = hole.translate_by(p.position[0], p.position[1], p.position[2]);
                let result = shape
                    .boolean_with(super::occt_ffi::BooleanOp::Subtract, &hole)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:hole").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "shell" => {
                let p: super::protocol::ShellParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .shell(p.thickness_mm, &p.open_face_ids)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:shell").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "rect_pattern" => {
                let p: super::protocol::RectPatternParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .rectangular_pattern(
                        p.direction_1,
                        p.count_1,
                        p.spacing_1_mm,
                        p.direction_2.unwrap_or([0.0, 0.0, 1.0]),
                        p.count_2.unwrap_or(1),
                        p.spacing_2_mm.unwrap_or(0.0),
                    )
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&result, "session:rect_pattern")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "circ_pattern" => {
                let p: super::protocol::CircPatternParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .circular_pattern(p.axis_origin, p.axis_direction, p.count, p.angle_rad)
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&result, "session:circ_pattern")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "mirror" => {
                let p: super::protocol::MirrorParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .mirror(p.plane_origin, p.plane_normal)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:mirror").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "sphere" => {
                let p: super::protocol::SphereParams = parse_params(&req.params)?;
                let shape = OcctShape::make_sphere(p.r_mm).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:sphere").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "cone" => {
                let p: super::protocol::ConeParams = parse_params(&req.params)?;
                let shape =
                    OcctShape::make_cone(p.r1_mm, p.r2_mm, p.h_mm).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:cone").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "torus" => {
                let p: super::protocol::TorusParams = parse_params(&req.params)?;
                let shape = OcctShape::make_torus(p.r_major_mm, p.r_minor_mm)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&shape, "session:torus").map_err(map_execution_error)?;
                let slot = self.alloc_slot(shape);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "scale" => {
                let p: super::protocol::ScaleParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape.scale_by(p.factor).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:scale").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "rotate" => {
                let p: super::protocol::RotateParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .rotate_around(p.axis_origin, p.axis_direction, p.angle_rad)
                    .map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:rotate").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "offset" => {
                let p: super::protocol::OffsetParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape.offset(p.offset_mm).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:offset").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "sew" => {
                let p: super::protocol::SewParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape.sew(p.tolerance_mm).map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:sew").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "clean" => {
                let p: super::protocol::CleanParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape.clean().map_err(map_execution_error)?;
                let data =
                    super::measure_shape(&result, "session:clean").map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            "draft_angle" => {
                let p: super::protocol::DraftAngleParams = parse_params(&req.params)?;
                let shape = self.shape_at(p.input_slot.as_deref(), "input")?.clone();
                let result = shape
                    .draft_angle(
                        &p.face_tshape_ids,
                        p.pull_direction,
                        p.angle_rad,
                        p.neutral_plane_origin,
                        p.neutral_plane_normal,
                    )
                    .map_err(map_execution_error)?;
                let data = super::measure_shape(&result, "session:draft_angle")
                    .map_err(map_execution_error)?;
                let slot = self.alloc_slot(result);
                Ok(ExecuteOutcome::Single(data, slot))
            }
            other => Err(WorkerError::ProtocolUnknownOp {
                op: other.to_string(),
            }),
        }
    }

    /// Resolve a slot reference, falling back to the active slot when the caller
    /// omitted one. `role` names which operand failed so a multi-operand error is
    /// actionable ("tool slot missing" rather than "unknown slot").
    fn shape_at(&self, slot: Option<&str>, role: &str) -> Result<&OcctShape, WorkerError> {
        let id = match slot {
            Some(id) => id.to_string(),
            None => self
                .active
                .clone()
                .ok_or_else(|| WorkerError::OpInvalidParams {
                    detail: format!(
                        "no {role} shape available; create geometry first, or name a slot explicitly"
                    ),
                })?,
        };
        self.slots
            .get(&id)
            .ok_or_else(|| WorkerError::OpInvalidParams {
                detail: format!("unknown {role} slot: {id}"),
            })
    }
}

fn parse_params<T: serde::de::DeserializeOwned>(params: &Value) -> Result<T, WorkerError> {
    serde_json::from_value(params.clone()).map_err(|e| WorkerError::OpInvalidParams {
        detail: format!("invalid parameters: {e}"),
    })
}

/// Map an execution `KernelError` to the right worker error code: dimension /
/// volume / policy rejections are caller faults (`OP_INVALID_PARAMS`), anything
/// else is an internal execution failure (`OP_EXECUTION_FAILED`).
fn map_execution_error(e: KernelError) -> WorkerError {
    let msg = e.to_string();
    if msg.contains("EXCEEDS") || msg.contains("must not") || msg.contains("must be") {
        WorkerError::OpInvalidParams { detail: msg }
    } else {
        WorkerError::OpExecutionFailed { detail: msg }
    }
}

fn write_message<W: Write>(writer: &mut W, msg: &ServerMessage) -> std::io::Result<()> {
    let s = serde_json::to_string(msg).expect("session message is always serializable");
    writeln!(writer, "{s}")?;
    writer.flush()
}

/// Run the v2 session server over `reader`/`writer`. Returns the process exit
/// code: `0` for a clean client-initiated close, `1` for a fatal session fault.
///
/// Driven by `zylforge-step-parser --session`. The first frame MUST be a
/// `hello`; any protocol-version mismatch is fail-closed (`fatal` + exit 1).
/// Per-request errors are recoverable and the session keeps serving until the
/// client closes the stream or a fatal fault occurs.
pub fn run_session_server<R: Read, W: Write>(mut reader: R, mut writer: W) -> i32 {
    let mut state = SessionState::new();

    // 1. Negotiation: the first frame must be `hello`.
    let hello_line = match read_bounded_line(&mut reader, super::protocol::MAX_FRAME_BYTES) {
        Ok(LineResult::Line(line)) => line,
        Ok(LineResult::Oversize) => {
            let _ = write_message(
                &mut writer,
                &ServerMessage::Fatal(ServerFatal::from_worker(&WorkerError::ProtocolInvalidFrame)),
            );
            return 1;
        }
        Ok(LineResult::Eof) => {
            // Client closed before saying hello; nothing to do.
            return 0;
        }
        Err(e) => {
            let _ = write_message(
                &mut writer,
                &ServerMessage::Fatal(ServerFatal {
                    code: "SESSION_ABORTED".into(),
                    message: e.to_string(),
                }),
            );
            return 1;
        }
    };

    let hello: ClientHello = match serde_json::from_str::<ClientMessage>(&hello_line) {
        Ok(ClientMessage::Hello(h)) => h,
        Ok(_) => {
            let _ = write_message(
                &mut writer,
                &ServerMessage::Fatal(ServerFatal {
                    code: "PROTOCOL_MALFORMED_MESSAGE".into(),
                    message: "first frame must be a hello".into(),
                }),
            );
            return 1;
        }
        Err(e) => {
            let _ = write_message(
                &mut writer,
                &ServerMessage::Fatal(ServerFatal {
                    code: "PROTOCOL_MALFORMED_MESSAGE".into(),
                    message: format!("could not parse hello: {e}"),
                }),
            );
            return 1;
        }
    };

    // Fail-closed negotiation: only the exact supported version is accepted.
    let ready: ServerReady = match negotiate(&hello) {
        Ok(r) => r,
        Err(e) => {
            let _ = write_message(
                &mut writer,
                &ServerMessage::Fatal(ServerFatal::from_worker(&e)),
            );
            return 1;
        }
    };
    if write_message(&mut writer, &ServerMessage::Ready(ready)).is_err() {
        return 1;
    }

    // 2. Serve requests until EOF or fatal.
    loop {
        match read_bounded_line(&mut reader, super::protocol::MAX_FRAME_BYTES) {
            Ok(LineResult::Eof) => return 0,
            Ok(LineResult::Oversize) => {
                let _ = write_message(
                    &mut writer,
                    &ServerMessage::Fatal(ServerFatal::from_worker(
                        &WorkerError::ProtocolInvalidFrame,
                    )),
                );
                return 1;
            }
            Ok(LineResult::Line(line)) => {
                let parsed = serde_json::from_str::<ClientMessage>(&line);
                match parsed {
                    Ok(ClientMessage::Hello(_)) => {
                        // Duplicate hello after negotiation is a protocol fault.
                        let _ = write_message(
                            &mut writer,
                            &ServerMessage::Fatal(ServerFatal {
                                code: "PROTOCOL_MALFORMED_MESSAGE".into(),
                                message: "unexpected second hello".into(),
                            }),
                        );
                        return 1;
                    }
                    Ok(ClientMessage::Request(req)) => match state.execute(&req) {
                        Ok(ExecuteOutcome::Single(data, slot)) => {
                            let result = ResponseResult {
                                id: req.id,
                                data,
                                slot,
                            };
                            if write_message(&mut writer, &ServerMessage::Result(result)).is_err() {
                                return 1;
                            }
                        }
                        Ok(ExecuteOutcome::Multi(bodies)) => {
                            let multi = ResponseMultiResult {
                                id: req.id,
                                bodies: bodies
                                    .into_iter()
                                    .enumerate()
                                    .map(|(i, (data, slot))| MultiBodyEntry {
                                        index: i as u32,
                                        data,
                                        slot,
                                    })
                                    .collect(),
                            };
                            if write_message(&mut writer, &ServerMessage::MultiResult(multi))
                                .is_err()
                            {
                                return 1;
                            }
                        }
                        Err(err) => {
                            let reply = ServerError::from_worker(Some(req.id), &err);
                            if write_message(&mut writer, &ServerMessage::Error(reply)).is_err() {
                                return 1;
                            }
                        }
                    },
                    Err(e) => {
                        // Malformed request frame: recoverable error, keep serving.
                        let reply = ServerError {
                            id: None,
                            code: "PROTOCOL_MALFORMED_MESSAGE".into(),
                            message: format!("could not parse request: {e}"),
                        };
                        if write_message(&mut writer, &ServerMessage::Error(reply)).is_err() {
                            return 1;
                        }
                    }
                }
            }
            Err(e) => {
                let _ = write_message(
                    &mut writer,
                    &ServerMessage::Fatal(ServerFatal {
                        code: "SESSION_ABORTED".into(),
                        message: e.to_string(),
                    }),
                );
                return 1;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Kernel-side client
// ---------------------------------------------------------------------------

/// A live v2 session with the isolated `zylforge-step-parser` worker.
///
/// Spawns the sidecar with `--session`, performs fail-closed negotiation, and
/// exposes typed operation calls that return the measured [`ShapeData`]. The
/// client tracks the active slot so `transform` chains off the last operation.
///
/// Crash containment: if the child dies, the next call returns a
/// `KernelError::Geometry` instead of panicking.
pub struct SessionClient {
    child: Option<Child>,
    stdin: Option<ChildStdin>,
    stdout: Option<BufReader<ChildStdout>>,
    next_id: u64,
    active_slot: Option<String>,
}

impl SessionClient {
    /// Start a session, optionally with an explicit parser-binary path (tests
    /// pass `CARGO_BIN_EXE_*`). Production callers pass `None` to use the located
    /// sibling/workspace binary.
    pub fn start(parser_override: Option<&Path>) -> KernelResult<Self> {
        let binary: PathBuf = match parser_override {
            Some(p) => p.to_path_buf(),
            None => locate_step_parser_binary().ok_or_else(|| {
                KernelError::Geometry("zylforge-step-parser binary not found".into())
            })?,
        };

        let mut command = Command::new(&binary);
        command
            .arg("--session")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        // Headless worker: without this flag a Windows release build pops a
        // console window for the session sidecar on every spawn (PH-08/G1-02
        // hardening, paired with the spawn in `isolated_parser.rs`).
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let mut child = command.spawn().map_err(KernelError::Io)?;

        let mut stdin = child
            .stdin
            .take()
            .ok_or_else(|| KernelError::Geometry("session child had no stdin".into()))?;
        let stdout = BufReader::new(
            child
                .stdout
                .take()
                .ok_or_else(|| KernelError::Geometry("session child had no stdout".into()))?,
        );

        let hello = ClientMessage::Hello(ClientHello {
            protocol: PROTOCOL_VERSION,
            client: Some("kernel".into()),
            capabilities: vec![],
        });
        let hello_bytes =
            serde_json::to_vec(&hello).map_err(|e| KernelError::Geometry(e.to_string()))?;
        stdin
            .write_all(&hello_bytes)
            .and_then(|_| stdin.write_all(b"\n"))
            .and_then(|_| stdin.flush())
            .map_err(KernelError::Io)?;

        let mut reader = stdout;
        match read_bounded_line(&mut reader, super::protocol::MAX_FRAME_BYTES) {
            Ok(LineResult::Line(line)) => {
                let msg: ServerMessage = serde_json::from_str(&line).map_err(|e| {
                    KernelError::Geometry(format!("session negotiation malformed: {e}"))
                })?;
                match msg {
                    ServerMessage::Ready(_) => Ok(Self {
                        child: Some(child),
                        stdin: Some(stdin),
                        stdout: Some(reader),
                        next_id: 0,
                        active_slot: None,
                    }),
                    ServerMessage::Fatal(f) => {
                        let _ = child.kill();
                        Err(KernelError::Geometry(format!(
                            "session negotiation fatal ({}): {}",
                            f.code, f.message
                        )))
                    }
                    other => {
                        let _ = child.kill();
                        Err(KernelError::Geometry(format!(
                            "unexpected message during negotiation: {other:?}"
                        )))
                    }
                }
            }
            Ok(LineResult::Eof) => {
                let _ = child.kill();
                Err(KernelError::Geometry(
                    "session closed before sending ready".into(),
                ))
            }
            Ok(LineResult::Oversize) => {
                let _ = child.kill();
                Err(KernelError::Geometry(
                    "session sent an oversize negotiation frame".into(),
                ))
            }
            Err(e) => {
                let _ = child.kill();
                Err(KernelError::Io(e))
            }
        }
    }

    /// Send a raw request and await its matching response. Used by the typed
    /// helpers and by tests that exercise unknown/error paths.
    pub fn request_raw(
        &mut self,
        op: &str,
        params: Value,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        let id = format!("op-{}", self.next_id);
        self.next_id += 1;
        let req = ClientMessage::Request(Request::new(id.clone(), op, params));
        let req_bytes =
            serde_json::to_vec(&req).map_err(|e| KernelError::Geometry(e.to_string()))?;
        {
            let stdin = self
                .stdin
                .as_mut()
                .ok_or_else(|| KernelError::Geometry("session stdin unavailable".into()))?;
            stdin
                .write_all(&req_bytes)
                .and_then(|_| stdin.write_all(b"\n"))
                .and_then(|_| stdin.flush())
                .map_err(KernelError::Io)?;
        }

        let stdout = self
            .stdout
            .as_mut()
            .ok_or_else(|| KernelError::Geometry("session stdout unavailable".into()))?;
        loop {
            match read_bounded_line(stdout, super::protocol::MAX_FRAME_BYTES) {
                Ok(LineResult::Line(line)) => {
                    let msg: ServerMessage = serde_json::from_str(&line).map_err(|e| {
                        KernelError::Geometry(format!("malformed session response: {e}"))
                    })?;
                    match msg {
                        ServerMessage::Result(r) if r.id == id => {
                            self.active_slot = Some(r.slot.clone());
                            return Ok(r.data);
                        }
                        ServerMessage::Error(e) if e.id.as_deref() == Some(id.as_str()) => {
                            return Err(KernelError::Geometry(format!(
                                "operation {op} failed ({}): {}",
                                e.code, e.message
                            )));
                        }
                        ServerMessage::Fatal(f) => {
                            let _ = self.kill();
                            return Err(KernelError::Geometry(format!(
                                "session fatal ({}): {}",
                                f.code, f.message
                            )));
                        }
                        // Out-of-order frame (should not happen — server is
                        // ordered): ignore and keep reading our response.
                        _ => continue,
                    }
                }
                Ok(LineResult::Eof) => {
                    let _ = self.kill();
                    return Err(KernelError::Geometry(
                        "session ended before responding".into(),
                    ));
                }
                Ok(LineResult::Oversize) => {
                    let _ = self.kill();
                    return Err(KernelError::Geometry(
                        "session sent an oversize response frame".into(),
                    ));
                }
                Err(e) => {
                    let _ = self.kill();
                    return Err(KernelError::Io(e));
                }
            }
        }
    }

    pub fn create_box(
        &mut self,
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "create_box",
            json!({ "dx_mm": dx_mm, "dy_mm": dy_mm, "dz_mm": dz_mm }),
        )
    }

    pub fn create_cylinder(
        &mut self,
        r_mm: f64,
        h_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw("create_cylinder", json!({ "r_mm": r_mm, "h_mm": h_mm }))
    }

    /// Translate the active shape (or `input_slot` if given) by `(dx, dy, dz)`.
    pub fn transform(
        &mut self,
        dx_mm: f64,
        dy_mm: f64,
        dz_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        let input_slot = self.active_slot.clone();
        self.request_raw(
            "transform",
            json!({ "dx_mm": dx_mm, "dy_mm": dy_mm, "dz_mm": dz_mm, "input_slot": input_slot }),
        )
    }

    /// The slot the last successful operation was stored under. Callers need this
    /// to name operands for a boolean, since transient slot ids are the only way
    /// to refer to intermediate geometry that never touches the filesystem.
    pub fn active_slot(&self) -> Option<&str> {
        self.active_slot.as_deref()
    }

    /// SURF-002: sweep a profile along a REAL OCCT helix edge (the worker
    /// curve op). The thread feature consumes this — a genuine helical spine
    /// replaces the 12-points-per-revolution polyline that fragmented.
    pub fn sweep_helix(
        &mut self,
        profile: &super::occt_ffi::SketchProfile,
        radius_mm: f64,
        pitch_mm: f64,
        height_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "sweep_helix",
            json!({ "profile": profile, "radius_mm": radius_mm, "pitch_mm": pitch_mm, "height_mm": height_mm }),
        )
    }

    /// Extrude a closed planar profile along a vector.
    pub fn extrude(
        &mut self,
        profile: &super::occt_ffi::SketchProfile,
        vector_mm: [f64; 3],
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "extrude",
            json!({ "profile": profile, "vector_mm": vector_mm }),
        )
    }

    /// Build a boolean between `target_slot` (default: active) and `tool_slot`.
    pub fn boolean(
        &mut self,
        op: super::occt_ffi::BooleanOp,
        tool_slot: &str,
        target_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "boolean",
            json!({ "op": op, "tool_slot": tool_slot, "target_slot": target_slot }),
        )
    }

    /// Round the selected edges of the active shape (or `input_slot`).
    pub fn fillet(
        &mut self,
        size_mm: f64,
        edges: &super::occt_ffi::EdgeSelection,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "fillet",
            json!({ "size_mm": size_mm, "edges": edges, "input_slot": input_slot }),
        )
    }

    /// Bevel the selected edges of the active shape (or `input_slot`).
    pub fn chamfer(
        &mut self,
        size_mm: f64,
        edges: &super::occt_ffi::EdgeSelection,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "chamfer",
            json!({ "size_mm": size_mm, "edges": edges, "input_slot": input_slot }),
        )
    }

    /// Loft between multiple cross-section profiles.
    pub fn loft(
        &mut self,
        sections: &[super::occt_ffi::SketchProfile],
        ruled: bool,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw("loft", json!({ "sections": sections, "ruled": ruled }))
    }

    /// Sweep a profile along a spine polyline.
    pub fn sweep(
        &mut self,
        profile: &super::occt_ffi::SketchProfile,
        spine_points_mm: &[[f64; 3]],
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "sweep",
            json!({ "profile": profile, "spine_points_mm": spine_points_mm }),
        )
    }

    /// Revolve a profile around an axis by a given angle.
    pub fn revolve(
        &mut self,
        profile: &super::occt_ffi::SketchProfile,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "revolve",
            json!({ "profile": profile, "axis_origin": axis_origin, "axis_direction": axis_direction, "angle_rad": angle_rad }),
        )
    }

    /// Drill a cylindrical hole into the active body. Compound: creates a
    /// cylinder, places it at `position` oriented along `direction`, and
    /// boolean-subtracts it from the input slot. `through_all` derives the tool
    /// depth from the target's bounding box on the worker side.
    pub fn hole(
        &mut self,
        position: [f64; 3],
        direction: [f64; 3],
        radius_mm: f64,
        depth_mm: f64,
        through_all: bool,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "hole",
            json!({ "position": position, "direction": direction, "radius_mm": radius_mm, "depth_mm": depth_mm, "through_all": through_all, "input_slot": input_slot }),
        )
    }

    /// Hollow the active body with uniform wall thickness.
    pub fn shell(
        &mut self,
        thickness_mm: f64,
        open_face_ids: &[u64],
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "shell",
            json!({ "thickness_mm": thickness_mm, "open_face_ids": open_face_ids, "input_slot": input_slot }),
        )
    }

    /// Repeat a feature in a 2D rectangular grid (clone + translate + union).
    #[allow(clippy::too_many_arguments)]
    pub fn rect_pattern(
        &mut self,
        direction_1: [f64; 3],
        count_1: u32,
        spacing_1_mm: f64,
        direction_2: [f64; 3],
        count_2: u32,
        spacing_2_mm: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "rect_pattern",
            json!({ "direction_1": direction_1, "count_1": count_1, "spacing_1_mm": spacing_1_mm, "direction_2": direction_2, "count_2": count_2, "spacing_2_mm": spacing_2_mm, "input_slot": input_slot }),
        )
    }

    /// Repeat a feature around an axis (clone + rotate + union).
    pub fn circ_pattern(
        &mut self,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        count: u32,
        angle_rad: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "circ_pattern",
            json!({ "axis_origin": axis_origin, "axis_direction": axis_direction, "count": count, "angle_rad": angle_rad, "input_slot": input_slot }),
        )
    }

    /// Mirror the active body across a plane.
    pub fn mirror(
        &mut self,
        plane_origin: [f64; 3],
        plane_normal: [f64; 3],
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "mirror",
            json!({ "plane_origin": plane_origin, "plane_normal": plane_normal, "input_slot": input_slot }),
        )
    }

    /// Create a sphere primitive of radius r_mm.
    pub fn sphere(&mut self, r_mm: f64) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw("sphere", json!({ "r_mm": r_mm }))
    }

    /// Create a cone primitive with bottom radius r1_mm, top radius r2_mm, height h_mm.
    pub fn cone(
        &mut self,
        r1_mm: f64,
        r2_mm: f64,
        h_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "cone",
            json!({ "r1_mm": r1_mm, "r2_mm": r2_mm, "h_mm": h_mm }),
        )
    }

    /// Create a torus primitive with major radius r_major_mm and minor radius r_minor_mm.
    pub fn torus(
        &mut self,
        r_major_mm: f64,
        r_minor_mm: f64,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "torus",
            json!({ "r_major_mm": r_major_mm, "r_minor_mm": r_minor_mm }),
        )
    }

    /// Scale the active body uniformly by factor.
    pub fn scale(
        &mut self,
        factor: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "scale",
            json!({ "factor": factor, "input_slot": input_slot }),
        )
    }

    /// Rotate the active body around an axis.
    pub fn rotate(
        &mut self,
        axis_origin: [f64; 3],
        axis_direction: [f64; 3],
        angle_rad: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "rotate",
            json!({ "axis_origin": axis_origin, "axis_direction": axis_direction, "angle_rad": angle_rad, "input_slot": input_slot }),
        )
    }

    /// Offset all faces of the active body by offset_mm.
    pub fn offset(
        &mut self,
        offset_mm: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "offset",
            json!({ "offset_mm": offset_mm, "input_slot": input_slot }),
        )
    }

    /// Heal topology defects (sew gaps, clean degenerate geometry).
    pub fn sew(
        &mut self,
        tolerance_mm: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "sew",
            json!({ "tolerance_mm": tolerance_mm, "input_slot": input_slot }),
        )
    }

    /// Clean topology by removing degenerate edges and faces.
    pub fn clean(
        &mut self,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw("clean", json!({ "input_slot": input_slot }))
    }

    /// Apply draft angle to selected faces of the active body.
    /// Uses BRepOffsetAPI_DraftAngle via the cadrum C++ bridge.
    /// `face_tshape_ids` identifies which faces to draft by TShape address.
    /// `pull_direction` is the mold pull axis [x, y, z].
    /// `angle_rad` is the draft angle in radians.
    /// `neutral_plane_origin` and `neutral_plane_normal` define the parting plane.
    pub fn draft_angle(
        &mut self,
        face_tshape_ids: Vec<u64>,
        pull_direction: [f64; 3],
        angle_rad: f64,
        neutral_plane_origin: [f64; 3],
        neutral_plane_normal: [f64; 3],
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "draft_angle",
            json!({
                "face_tshape_ids": face_tshape_ids,
                "pull_direction": pull_direction,
                "angle_rad": angle_rad,
                "neutral_plane_origin": neutral_plane_origin,
                "neutral_plane_normal": neutral_plane_normal,
                "input_slot": input_slot,
            }),
        )
    }

    /// Load an existing STEP file into a new slot. The input half of the replay
    /// bridge: a persisted document body re-enters the session as geometry without
    /// the parent ever holding a `Solid`.
    pub fn import_step(
        &mut self,
        path: &std::path::Path,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw("import_step", json!({ "path": path.to_string_lossy() }))
    }

    /// Load all solids from a STEP file into separate session slots. Returns the
    /// measured data for each body. The last body's slot becomes active.
    pub fn import_step_multi(
        &mut self,
        path: &std::path::Path,
    ) -> KernelResult<Vec<super::isolated_parser::ShapeData>> {
        let id = format!("op-{}", self.next_id);
        self.next_id += 1;
        let req = ClientMessage::Request(Request::new(
            id.clone(),
            "import_step_multi",
            json!({ "path": path.to_string_lossy() }),
        ));
        let req_bytes =
            serde_json::to_vec(&req).map_err(|e| KernelError::Geometry(e.to_string()))?;
        {
            let stdin = self
                .stdin
                .as_mut()
                .ok_or_else(|| KernelError::Geometry("session stdin unavailable".into()))?;
            stdin
                .write_all(&req_bytes)
                .and_then(|_| stdin.write_all(b"\n"))
                .and_then(|_| stdin.flush())
                .map_err(KernelError::Io)?;
        }

        let stdout = self
            .stdout
            .as_mut()
            .ok_or_else(|| KernelError::Geometry("session stdout unavailable".into()))?;
        loop {
            match read_bounded_line(stdout, super::protocol::MAX_FRAME_BYTES) {
                Ok(LineResult::Line(line)) => {
                    let msg: ServerMessage = serde_json::from_str(&line).map_err(|e| {
                        KernelError::Geometry(format!("malformed session response: {e}"))
                    })?;
                    match msg {
                        ServerMessage::MultiResult(r) if r.id == id => {
                            let mut results = Vec::with_capacity(r.bodies.len());
                            for body in &r.bodies {
                                self.active_slot = Some(body.slot.clone());
                                results.push(body.data.clone());
                            }
                            return Ok(results);
                        }
                        ServerMessage::Error(e) if e.id.as_deref() == Some(id.as_str()) => {
                            return Err(KernelError::Geometry(format!(
                                "operation import_step_multi failed ({}): {}",
                                e.code, e.message
                            )));
                        }
                        ServerMessage::Fatal(f) => {
                            let _ = self.kill();
                            return Err(KernelError::Geometry(format!(
                                "session fatal ({}): {}",
                                f.code, f.message
                            )));
                        }
                        _ => continue,
                    }
                }
                Ok(LineResult::Eof) => {
                    let _ = self.kill();
                    return Err(KernelError::Geometry(
                        "session ended before responding".into(),
                    ));
                }
                Ok(LineResult::Oversize) => {
                    let _ = self.kill();
                    return Err(KernelError::Geometry(
                        "session sent an oversize response frame".into(),
                    ));
                }
                Err(e) => {
                    let _ = self.kill();
                    return Err(KernelError::Io(e));
                }
            }
        }
    }

    /// Write a slot's solid to a STEP file. The output half of the replay bridge:
    /// the measured result becomes bytes the document can persist.
    pub fn serialize_to(
        &mut self,
        path: &std::path::Path,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "serialize",
            json!({ "path": path.to_string_lossy(), "input_slot": input_slot }),
        )
    }

    /// Convert a geometry file of any supported source format into any
    /// supported target format (DATA-008). The worker loads, re-measures, and
    /// writes the result atomically; this returns the re-measured shape data
    /// plus the written byte count (stat'd from the completed file).
    #[allow(clippy::too_many_arguments)]
    pub fn convert_file(
        &mut self,
        from_path: &std::path::Path,
        to_path: &std::path::Path,
        source: &str,
        target: &str,
        name: Option<&str>,
        svg_width: f64,
        svg_height: f64,
    ) -> KernelResult<(super::isolated_parser::ShapeData, u64)> {
        let data = self.request_raw(
            "convert",
            json!({
                "from_path": from_path.to_string_lossy(),
                "to_path": to_path.to_string_lossy(),
                "source": source,
                "target": target,
                "name": name,
                "svg_width": svg_width,
                "svg_height": svg_height,
            }),
        )?;
        let bytes = std::fs::metadata(to_path)
            .map_err(KernelError::Io)?
            .len();
        Ok((data, bytes))
    }

    /// D3 (SURF-002): sweep a profile along a 3D B-spline spine through the
    /// given points. Returns the measured swept solid.
    pub fn sweep_spline(
        &mut self,
        profile: &super::occt_ffi::SketchProfile,
        spine_points_mm: &[[f64; 3]],
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "sweep_spline",
            json!({
                "profile": profile,
                "spine_points_mm": spine_points_mm,
            }),
        )
    }

    /// D3 (FREEFORM): a watertight lofted tube through a u×v point grid.
    pub fn bspline_solid(
        &mut self,
        grid: &[Vec<[f64; 3]>],
        u_periodic: bool,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        let u = grid.len();
        let v = grid.first().map(|r| r.len()).unwrap_or(0);
        let points: Vec<[f64; 3]> = grid.iter().flatten().copied().collect();
        self.request_raw(
            "bspline_solid",
            json!({ "u": u, "v": v, "u_periodic": u_periodic, "points_mm": points }),
        )
    }

    /// DIRECT-002: push/pull the planar faces on the named plane of the
    /// given slot's body (default: active).
    pub fn offset_face(
        &mut self,
        plane_point_mm: [f64; 3],
        plane_normal_mm: [f64; 3],
        tol_mm: f64,
        distance_mm: f64,
        input_slot: Option<&str>,
    ) -> KernelResult<super::isolated_parser::ShapeData> {
        self.request_raw(
            "offset_face",
            json!({
                "plane_point_mm": plane_point_mm,
                "plane_normal_mm": plane_normal_mm,
                "tol_mm": tol_mm,
                "distance_mm": distance_mm,
                "input_slot": input_slot,
            }),
        )
    }

    /// Forcibly terminate the worker (used by crash-containment tests and Drop).
    pub fn kill(&mut self) -> KernelResult<()> {
        if let Some(mut child) = self.child.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
        self.stdin = None;
        self.stdout = None;
        Ok(())
    }

    /// Gracefully end the session: close our write end so the worker sees EOF and
    /// exits with code 0, then reap it.
    pub fn close(&mut self) -> KernelResult<()> {
        // Dropping stdin closes the pipe.
        self.stdin = None;
        if let Some(mut child) = self.child.take() {
            // Give the child a moment to exit cleanly on EOF.
            let _ = child.wait();
        }
        self.stdout = None;
        Ok(())
    }
}

impl Drop for SessionClient {
    fn drop(&mut self) {
        let _ = self.kill();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::isolated_parser::ShapeData;
    use crate::geometry::protocol::{
        self, ClientMessage, ServerMessage, WorkerError, CAP_CREATE_BOX, CAP_TRANSFORM,
        PROTOCOL_VERSION,
    };

    // PROTO-01: hello serializes with the negotiated version + capabilities.
    #[test]
    fn proto_01_hello_roundtrip() {
        let hello = ClientMessage::Hello(ClientHello {
            protocol: PROTOCOL_VERSION,
            client: Some("kernel".into()),
            capabilities: vec![],
        });
        let s = serde_json::to_string(&hello).unwrap();
        assert!(s.contains("\"type\":\"hello\""));
        assert!(s.contains(&format!("\"protocol\":{PROTOCOL_VERSION}")));
        let back: ClientMessage = serde_json::from_str(&s).unwrap();
        assert_eq!(back, hello);
    }

    // PROTO-02: request carries an explicit op id and typed params.
    #[test]
    fn proto_02_request_roundtrip() {
        let req = ClientMessage::Request(Request::new(
            "op-7",
            "create_box",
            json!({ "dx_mm": 100.0, "dy_mm": 50.0, "dz_mm": 20.0 }),
        ));
        let s = serde_json::to_string(&req).unwrap();
        assert!(s.contains("\"id\":\"op-7\""));
        assert!(s.contains("\"op\":\"create_box\""));
        let back: ClientMessage = serde_json::from_str(&s).unwrap();
        assert_eq!(back, req);
    }

    // PROTO-03: ready advertises supported capabilities and the frame bound.
    #[test]
    fn proto_03_ready_advertises_capabilities() {
        let ready = negotiate(&ClientHello {
            protocol: PROTOCOL_VERSION,
            client: None,
            capabilities: vec![],
        })
        .unwrap();
        assert_eq!(ready.protocol, PROTOCOL_VERSION);
        assert!(ready.capabilities.contains(&CAP_CREATE_BOX.to_string()));
        assert!(ready.capabilities.contains(&CAP_TRANSFORM.to_string()));
        assert_eq!(ready.max_frame_bytes, protocol::MAX_FRAME_BYTES);
    }

    // PROTO-04: fail-closed negotiation rejects a mismatched version.
    #[test]
    fn proto_04_negotiation_fail_closed() {
        let err = negotiate(&ClientHello {
            protocol: 1,
            client: None,
            capabilities: vec![],
        })
        .unwrap_err();
        assert_eq!(err.code(), "PROTOCOL_VERSION_UNSUPPORTED");
        let err = negotiate(&ClientHello {
            protocol: 3,
            client: None,
            capabilities: vec![],
        })
        .unwrap_err();
        assert_eq!(err.code(), "PROTOCOL_VERSION_UNSUPPORTED");
    }

    // PROTO-05: error and fatal messages carry stable codes.
    #[test]
    fn proto_05_error_fatal_codes() {
        let e = ServerError::from_worker(
            Some("op-1".into()),
            &WorkerError::OpInvalidParams {
                detail: "bad".into(),
            },
        );
        assert_eq!(e.code, "OP_INVALID_PARAMS");
        assert_eq!(e.id.as_deref(), Some("op-1"));
        let f = ServerFatal::from_worker(&WorkerError::SessionAborted);
        assert_eq!(f.code, "SESSION_ABORTED");
    }

    // PROTO-06: every WorkerError code is stable and non-empty.
    #[test]
    fn proto_06_worker_error_taxonomy() {
        let cases = [
            WorkerError::ProtocolVersionUnsupported { requested: 9 },
            WorkerError::ProtocolInvalidFrame,
            WorkerError::ProtocolMalformedMessage { detail: "x".into() },
            WorkerError::ProtocolUnknownOp { op: "y".into() },
            WorkerError::OpInvalidParams { detail: "z".into() },
            WorkerError::OpExecutionFailed { detail: "w".into() },
            WorkerError::SessionAborted,
        ];
        for c in cases {
            assert!(!c.code().is_empty());
            assert!(!c.message().is_empty());
        }
    }

    // PROTO-07: a result frame echoes the request id and carries a slot.
    #[test]
    fn proto_07_result_roundtrip() {
        let fake = ShapeData {
            volume_mm3: 1.0,
            area_mm2: 1.0,
            center_mm: [0.0, 0.0, 0.0],
            bounding_box_mm: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
            is_watertight: true,
            face_count: 6,
            edge_count: 12,
            faces: vec![],
            edges: vec![],
            mesh: crate::geometry::MeshData {
                schema_version: 1,
                vertices: vec![],
                normals: vec![],
                indices: vec![],
                face_ids: vec![],
                edges: vec![],
                bounds_mm: [0.0; 6],
            },
            topology: None,
            source_file: "x".into(),
        };
        let r = ServerMessage::Result(ResponseResult {
            id: "op-1".into(),
            data: fake,
            slot: "slot-0".into(),
        });
        let s = serde_json::to_string(&r).unwrap();
        assert!(s.contains("\"type\":\"result\""));
        assert!(s.contains("\"id\":\"op-1\""));
        assert!(s.contains("\"slot\":\"slot-0\""));
    }

    // PROTO-08: the supported operation set matches the server switch.
    #[test]
    fn proto_08_supported_ops_consistent() {
        let caps = protocol::supported_capabilities();
        assert!(caps.contains(&"create_box".to_string()));
        assert!(caps.contains(&"create_cylinder".to_string()));
        assert!(caps.contains(&"transform".to_string()));
        // DATA-008: the universal converter is a first-class worker op.
        assert!(caps.contains(&"convert".to_string()));
        // D3 SURF-002: spline-spine sweep is a first-class worker op.
        assert!(caps.contains(&"sweep_spline".to_string()));
        assert!(caps.contains(&"bspline_solid".to_string()));
        assert!(caps.contains(&"offset_face".to_string()));
        // 2026-11-11 drift fix: `sweep_helix` was executable in `execute_op`
        // but absent from the advertised set.
        assert!(caps.contains(&"sweep_helix".to_string()));
    }

    /// Drive the server loop over in-memory pipes (no subprocess, no temp files).
    fn run_script(script: &str) -> (i32, Vec<String>) {
        let mut input = std::io::Cursor::new(script.as_bytes().to_vec());
        let mut out: Vec<u8> = Vec::new();
        let code = run_session_server(&mut input, &mut out);
        let lines: Vec<String> = String::from_utf8(out)
            .unwrap()
            .lines()
            .map(|l| l.to_string())
            .collect();
        (code, lines)
    }

    // PROTO-09: a valid hello + request yields a ready then a result.
    #[test]
    fn proto_09_server_happy_path() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":100,\"dy_mm\":50,\"dz_mm\":20}}}}\n"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        assert_eq!(lines.len(), 2);
        let ready: ServerMessage = serde_json::from_str(&lines[0]).unwrap();
        assert!(matches!(ready, ServerMessage::Ready(_)));
        let result: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match result {
            ServerMessage::Result(r) => {
                assert_eq!(r.id, "op-1");
                // OCCT measures volume as a real (inexact) float; assert within epsilon.
                assert!(
                    (r.data.volume_mm3 - 100_000.0).abs() < 1e-6,
                    "box volume must be measured by OCCT, got {}",
                    r.data.volume_mm3
                );
                assert!(r.slot.starts_with("slot-"));
            }
            other => panic!("expected result, got {other:?}"),
        }
    }

    // PROTO-10: an oversize frame forces a fatal and exit 1 (bounded frames).
    #[test]
    fn proto_10_oversize_frame_fatal() {
        let huge = "x".repeat(protocol::MAX_FRAME_BYTES + 10);
        let script = format!("{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n{huge}\n");
        let (code, lines) = run_script(&script);
        assert_eq!(code, 1);
        // The Ready frame is always first; the fatal follows the oversize frame.
        assert_eq!(lines.len(), 2, "expected ready + fatal");
        let fatal: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match fatal {
            ServerMessage::Fatal(f) => assert_eq!(f.code, "PROTOCOL_INVALID_FRAME"),
            other => panic!("expected fatal, got {other:?}"),
        }
    }

    // PROTO-11: unknown op yields a recoverable error; the session keeps serving.
    #[test]
    fn proto_11_unknown_op_recoverable() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"frobnicate\",\"params\":{{}}}}\n\
             {{\"type\":\"request\",\"id\":\"op-2\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":10,\"dy_mm\":10,\"dz_mm\":10}}}}\n"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        assert_eq!(lines.len(), 3); // ready + error + result
        let err: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match err {
            ServerMessage::Error(e) => {
                assert_eq!(e.code, "PROTOCOL_UNKNOWN_OP");
                assert_eq!(e.id.as_deref(), Some("op-1"));
            }
            other => panic!("expected error, got {other:?}"),
        }
        let result: ServerMessage = serde_json::from_str(&lines[2]).unwrap();
        assert!(matches!(result, ServerMessage::Result(_)));
    }

    // PROTO-12: invalid params yield OP_INVALID_PARAMS, session survives.
    #[test]
    fn proto_12_invalid_params_recoverable() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":-5,\"dy_mm\":10,\"dz_mm\":10}}}}\n\
             {{\"type\":\"request\",\"id\":\"op-2\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":10,\"dy_mm\":10,\"dz_mm\":10}}}}\n"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        let err: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match err {
            ServerMessage::Error(e) => assert_eq!(e.code, "OP_INVALID_PARAMS"),
            other => panic!("expected error, got {other:?}"),
        }
        let result: ServerMessage = serde_json::from_str(&lines[2]).unwrap();
        assert!(matches!(result, ServerMessage::Result(_)));
    }

    // PROTO-13: transform chains off the active slot (no file round trip).
    #[test]
    fn proto_13_transform_chains_on_active_slot() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":100,\"dy_mm\":50,\"dz_mm\":20}}}}\n\
             {{\"type\":\"request\",\"id\":\"op-2\",\"op\":\"transform\",\"params\":{{\"dx_mm\":10,\"dy_mm\":0,\"dz_mm\":0}}}}\n"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        let r1: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        let r2: ServerMessage = serde_json::from_str(&lines[2]).unwrap();
        if let (ServerMessage::Result(a), ServerMessage::Result(b)) = (r1, r2) {
            // Box from origin: center (50,25,10). After +10 on X: (60,25,10).
            assert!((a.data.center_mm[0] - 50.0).abs() < 1e-6);
            assert!((b.data.center_mm[0] - 60.0).abs() < 1e-6);
            assert_eq!(a.data.volume_mm3, b.data.volume_mm3);
        } else {
            panic!("expected two results");
        }
    }

    // PROTO-14: transform with no available shape is a structured error.
    #[test]
    fn proto_14_transform_without_shape_errors() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"transform\",\"params\":{{\"dx_mm\":1,\"dy_mm\":1,\"dz_mm\":1}}}}\n"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        let err: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match err {
            ServerMessage::Error(e) => assert_eq!(e.code, "OP_INVALID_PARAMS"),
            other => panic!("expected error, got {other:?}"),
        }
    }

    // PROTO-15: a hello requesting an unsupported version is a fatal exit.
    #[test]
    fn proto_15_version_mismatch_fatal() {
        let script = "{\"type\":\"hello\",\"protocol\":1}\n".to_string();
        let (code, lines) = run_script(&script);
        assert_eq!(code, 1);
        let fatal: ServerMessage = serde_json::from_str(&lines[0]).unwrap();
        match fatal {
            ServerMessage::Fatal(f) => assert_eq!(f.code, "PROTOCOL_VERSION_UNSUPPORTED"),
            other => panic!("expected fatal, got {other:?}"),
        }
    }

    // PROTO-16: a malformed first frame (not hello) is a fatal exit.
    #[test]
    fn proto_16_bad_first_frame_fatal() {
        let script =
            "{\"type\":\"request\",\"id\":\"x\",\"op\":\"create_box\",\"params\":{}}\n".to_string();
        let (code, lines) = run_script(&script);
        assert_eq!(code, 1);
        let fatal: ServerMessage = serde_json::from_str(&lines[0]).unwrap();
        assert!(matches!(fatal, ServerMessage::Fatal(_)));
    }

    // PROTO-17: v1 protocol constants are untouched by F2 (v1 remains).
    #[test]
    fn proto_17_v1_protocol_constant_intact() {
        assert_eq!(
            crate::geometry::isolated_parser::STEP_PARSER_PROTOCOL_VERSION,
            1
        );
    }

    // PROTO-18: import_step_multi advertises the capability.
    #[test]
    fn proto_18_import_step_multi_advertised() {
        let caps = protocol::supported_capabilities();
        assert!(
            caps.contains(&"import_step_multi".to_string()),
            "import_step_multi must be in supported_capabilities"
        );
    }

    // PROTO-19: MultiResult serialises with the correct tag and bodies.
    #[test]
    fn proto_19_multi_result_roundtrip() {
        use crate::geometry::protocol::{MultiBodyEntry, ResponseMultiResult};

        let fake = ShapeData {
            volume_mm3: 1.0,
            area_mm2: 1.0,
            center_mm: [0.0, 0.0, 0.0],
            bounding_box_mm: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
            is_watertight: true,
            face_count: 6,
            edge_count: 12,
            faces: vec![],
            edges: vec![],
            mesh: crate::geometry::MeshData {
                schema_version: 1,
                vertices: vec![],
                normals: vec![],
                indices: vec![],
                face_ids: vec![],
                edges: vec![],
                bounds_mm: [0.0; 6],
            },
            topology: None,
            source_file: "x".into(),
        };
        let msg = ServerMessage::MultiResult(ResponseMultiResult {
            id: "op-99".into(),
            bodies: vec![
                MultiBodyEntry {
                    index: 0,
                    data: fake.clone(),
                    slot: "slot-0".into(),
                },
                MultiBodyEntry {
                    index: 1,
                    data: fake,
                    slot: "slot-1".into(),
                },
            ],
        });
        let s = serde_json::to_string(&msg).unwrap();
        assert!(s.contains("\"type\":\"multi_result\""));
        assert!(s.contains("\"id\":\"op-99\""));
        assert!(s.contains("\"slot\":\"slot-0\""));
        assert!(s.contains("\"slot\":\"slot-1\""));
        // Round-trip: deserialise back and verify.
        let back: ServerMessage = serde_json::from_str(&s).unwrap();
        match back {
            ServerMessage::MultiResult(r) => {
                assert_eq!(r.id, "op-99");
                assert_eq!(r.bodies.len(), 2);
                assert_eq!(r.bodies[0].index, 0);
                assert_eq!(r.bodies[1].index, 1);
            }
            other => panic!("expected MultiResult, got {other:?}"),
        }
    }

    // ---- convert (DATA-008): universal format conversion ----

    /// Unique scratch directory for convert tests (pid + counter, like the
    /// replay scratch), removed on drop.
    struct ConvertScratch(std::path::PathBuf);

    impl ConvertScratch {
        fn new() -> Self {
            use std::sync::atomic::{AtomicU64, Ordering};
            static SEQ: AtomicU64 = AtomicU64::new(0);
            let dir = std::env::temp_dir().join(format!(
                "zylforge-convert-{}-{}",
                std::process::id(),
                SEQ.fetch_add(1, Ordering::Relaxed)
            ));
            std::fs::create_dir_all(&dir).expect("scratch dir");
            Self(dir)
        }

        /// Forward-slash path string safe to embed in a JSON frame on Windows.
        fn json_path(&self, name: &str) -> String {
            self.0.join(name).to_string_lossy().replace('\\', "/")
        }
    }

    impl Drop for ConvertScratch {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    /// One hello + a create_box, then `extra` request frames separated by \n.
    fn box_script(extra: &[String]) -> String {
        let mut script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}\n\
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"create_box\",\"params\":{{\"dx_mm\":100,\"dy_mm\":50,\"dz_mm\":20}}}}\n"
        );
        for frame in extra {
            script.push_str(frame);
            script.push('\n');
        }
        script
    }

    fn request_frame(id: &str, op: &str, params: &str) -> String {
        format!("{{\"type\":\"request\",\"id\":\"{id}\",\"op\":\"{op}\",\"params\":{params}}}")
    }

    // DATA-008: STEP -> IGES and STEP -> STL preserve the measured volume, and
    // the written files carry the real format signatures (IGES "S" start
    // section; binary STL header + a consistent triangle count).
    #[test]
    fn convert_step_to_iges_and_stl_preserves_volume() {
        let scratch = ConvertScratch::new();
        let step = scratch.json_path("box.step");
        let iges = scratch.json_path("box.iges");
        let stl = scratch.json_path("box.stl");
        let serialize =
            request_frame("op-2", "serialize", &format!("{{\"path\":\"{step}\"}}"));
        let to_iges = request_frame(
            "op-3",
            "convert",
            &format!("{{\"from_path\":\"{step}\",\"to_path\":\"{iges}\",\"source\":\"step\",\"target\":\"iges\"}}"),
        );
        let to_stl = request_frame(
            "op-4",
            "convert",
            &format!("{{\"from_path\":\"{step}\",\"to_path\":\"{stl}\",\"source\":\"step\",\"target\":\"stl\"}}"),
        );
        let (code, lines) = run_script(&box_script(&[serialize, to_iges, to_stl]));
        assert_eq!(code, 0, "session must stay healthy: {lines:?}");
        assert_eq!(lines.len(), 5, "ready + 4 results: {lines:?}");

        // op-3: the IGES conversion reports the re-measured box volume.
        let iges_msg: ServerMessage = serde_json::from_str(&lines[3]).unwrap();
        match iges_msg {
            ServerMessage::Result(r) => {
                assert_eq!(r.id, "op-3");
                assert!(
                    (r.data.volume_mm3 - 100_000.0).abs() < 1e-6,
                    "converted volume must equal the box volume, got {}",
                    r.data.volume_mm3
                );
            }
            other => panic!("expected IGES convert result, got {other:?}"),
        }
        let iges_bytes = std::fs::read(scratch.0.join("box.iges")).expect("iges written");
        assert!(iges_bytes.len() > 80);
        // Same signature check as the interop round-trip test: the IGES start
        // section (OCCT pads the head of the fixed-format file).
        let iges_text = String::from_utf8_lossy(&iges_bytes);
        assert!(
            iges_text.contains("S      1"),
            "IGES start section must be present"
        );

        // op-4: the STL conversion writes a binary STL with triangles.
        let stl_bytes = std::fs::read(scratch.0.join("box.stl")).expect("stl written");
        assert!(stl_bytes.len() > 84, "STL must exceed the 84-byte header");
        let triangles =
            u32::from_le_bytes([stl_bytes[80], stl_bytes[81], stl_bytes[82], stl_bytes[83]]);
        assert!(triangles > 0, "binary STL must carry a non-zero triangle count");
        assert_eq!(
            stl_bytes.len(),
            84 + triangles as usize * 50,
            "STL length must match its declared triangle count"
        );
    }

    // DATA-008: the atomic writer refuses to clobber an existing target.
    #[test]
    fn convert_refuses_to_clobber_an_existing_target() {
        let scratch = ConvertScratch::new();
        let step = scratch.json_path("box.step");
        let out = scratch.json_path("occupied.stl");
        std::fs::write(scratch.0.join("occupied.stl"), b"precious").expect("stage target");
        let serialize =
            request_frame("op-2", "serialize", &format!("{{\"path\":\"{step}\"}}"));
        let convert = request_frame(
            "op-3",
            "convert",
            &format!("{{\"from_path\":\"{step}\",\"to_path\":\"{out}\",\"source\":\"step\",\"target\":\"stl\"}}"),
        );
        let (code, lines) = run_script(&box_script(&[serialize, convert]));
        assert_eq!(code, 0, "a refused op is recoverable, not fatal");
        let err: ServerMessage = serde_json::from_str(&lines[3]).unwrap();
        match err {
            ServerMessage::Error(e) => {
                assert_eq!(e.id.as_deref(), Some("op-3"));
                assert_eq!(e.code, "OP_EXECUTION_FAILED");
                assert!(e.message.contains("already exists"));
            }
            other => panic!("expected error, got {other:?}"),
        }
        // The pre-existing file is untouched.
        assert_eq!(
            std::fs::read(scratch.0.join("occupied.stl")).unwrap(),
            b"precious",
            "no-clobber discipline must leave the existing file intact"
        );
    }

    // DATA-008: unsupported formats are refused with typed errors. DWG is the
    // honest refusal case: proprietary ODA licensing, documented in the
    // registry — the converter must say so, not guess.
    #[test]
    fn convert_refuses_unsupported_source_and_target_typed() {
        let scratch = ConvertScratch::new();
        let step = scratch.json_path("box.step");
        let out = scratch.json_path("out.dwg");
        let serialize =
            request_frame("op-2", "serialize", &format!("{{\"path\":\"{step}\"}}"));
        let bad_source = request_frame(
            "op-3",
            "convert",
            &format!("{{\"from_path\":\"{step}\",\"to_path\":\"{out}\",\"source\":\"dwg\",\"target\":\"stl\"}}"),
        );
        let bad_target = request_frame(
            "op-4",
            "convert",
            &format!("{{\"from_path\":\"{step}\",\"to_path\":\"{out}\",\"source\":\"step\",\"target\":\"dwg\"}}"),
        );
        let (code, lines) = run_script(&box_script(&[serialize, bad_source, bad_target]));
        assert_eq!(code, 0);
        let src_err: ServerMessage = serde_json::from_str(&lines[3]).unwrap();
        match src_err {
            ServerMessage::Error(e) => {
                assert_eq!(e.code, "OP_INVALID_PARAMS");
                assert!(e.message.contains("CONVERT_SOURCE_UNSUPPORTED"));
            }
            other => panic!("expected source refusal, got {other:?}"),
        }
        let tgt_err: ServerMessage = serde_json::from_str(&lines[4]).unwrap();
        match tgt_err {
            ServerMessage::Error(e) => {
                assert_eq!(e.code, "OP_INVALID_PARAMS");
                assert!(e.message.contains("CONVERT_TARGET_UNSUPPORTED"));
                assert!(e.message.contains("dwg"));
            }
            other => panic!("expected target refusal, got {other:?}"),
        }
    }

    // DATA-008: a missing source file is a clean typed failure, never a crash.
    #[test]
    fn convert_refuses_a_missing_source_file() {
        let scratch = ConvertScratch::new();
        let ghost = scratch.json_path("does-not-exist.step");
        let out = scratch.json_path("out.stl");
        let convert = request_frame(
            "op-2",
            "convert",
            &format!("{{\"from_path\":\"{ghost}\",\"to_path\":\"{out}\",\"source\":\"step\",\"target\":\"stl\"}}"),
        );
        let (code, lines) = run_script(&box_script(&[convert]));
        assert_eq!(code, 0, "the session must survive a bad convert request");
        let err: ServerMessage = serde_json::from_str(&lines[2]).unwrap();
        match err {
            ServerMessage::Error(e) => {
                assert_eq!(e.id.as_deref(), Some("op-2"));
                assert!(!e.message.is_empty());
            }
            other => panic!("expected error, got {other:?}"),
        }
        assert!(!scratch.0.join("out.stl").exists(), "no output on failure");
    }

    // D3 (SURF-002): a spline-spine sweep through the worker produces a real,
    // watertight swept solid; a collinear spline spine is refused with a typed
    // error pointing at the polyline sweep.
    #[test]
    fn sweep_spline_builds_a_watertight_solid_and_refuses_collinear_spines() {
        let script = format!(
            "{{\"type\":\"hello\",\"protocol\":{PROTOCOL_VERSION}}}
             {{\"type\":\"request\",\"id\":\"op-1\",\"op\":\"sweep_spline\",\"params\":{{\"profile\":{{\"profile\":\"circle\",\"r_mm\":3.0,\"normal\":[1.0,0.0,0.0],\"center_mm\":[0.0,0.0,0.0]}},\"spine_points_mm\":[[0.0,0.0,0.0],[30.0,0.0,15.0],[60.0,0.0,0.0]]}}}}
             {{\"type\":\"request\",\"id\":\"op-2\",\"op\":\"sweep_spline\",\"params\":{{\"profile\":{{\"profile\":\"circle\",\"r_mm\":3.0,\"normal\":[1.0,0.0,0.0],\"center_mm\":[0.0,0.0,0.0]}},\"spine_points_mm\":[[0.0,0.0,0.0],[30.0,0.0,0.0],[60.0,0.0,0.0]]}}}}
"
        );
        let (code, lines) = run_script(&script);
        assert_eq!(code, 0);
        assert_eq!(lines.len(), 3, "ready + 2 responses: {lines:?}");
        let ok: ServerMessage = serde_json::from_str(&lines[1]).unwrap();
        match ok {
            ServerMessage::Result(r) => {
                assert_eq!(r.id, "op-1");
                assert!(r.data.is_watertight, "spline sweep must be watertight");
                assert!(
                    r.data.volume_mm3 > 100.0,
                    "a r3 tube along the ~68 mm arc must carry real volume, got {}",
                    r.data.volume_mm3
                );
            }
            other => panic!("expected sweep result, got {other:?}"),
        }
        let refused: ServerMessage = serde_json::from_str(&lines[2]).unwrap();
        match refused {
            ServerMessage::Error(e) => {
                assert_eq!(e.id.as_deref(), Some("op-2"));
                assert!(
                    e.message.contains("SWEEP_SPINE_COLLINEAR"),
                    "collinear spine must be refused with guidance, got {e:?}"
                );
            }
            other => panic!("expected refusal, got {other:?}"),
        }
    }
}
