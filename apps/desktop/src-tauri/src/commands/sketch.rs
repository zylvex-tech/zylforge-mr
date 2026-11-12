use serde::{Deserialize, Serialize};
use zylforge_kernel::sketch::{
    ConflictKind, ConstraintViolation, SketchArc, SketchCircle, SketchConstraint, SketchEdge,
    SketchPoint, SketchSolver,
};

/// Input for the sketch_solve IPC command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchSolveInput {
    pub points: Vec<SketchPoint>,
    pub edges: Vec<SketchEdge>,
    #[serde(default)]
    pub circles: Vec<SketchCircle>,
    /// Wave D1.1: circular arcs. `#[serde(default)]` keeps pre-D1 saved solve
    /// requests readable — a document written before arcs existed simply carries
    /// no `arcs` key and deserializes to an empty list rather than erroring.
    #[serde(default)]
    pub arcs: Vec<SketchArc>,
    pub constraints: Vec<SketchConstraint>,
    /// D1.5 / SKETCH-013: associative projection relations. `#[serde(default)]`
    /// keeps every pre-D1.5 solve request readable.
    #[serde(default)]
    pub projections: Vec<zylforge_kernel::sketch::SketchProjection>,
    #[serde(default = "default_max_iterations")]
    pub max_iterations: usize,
    #[serde(default = "default_tolerance")]
    pub tolerance: f64,
}

fn default_max_iterations() -> usize {
    200
}

fn default_tolerance() -> f64 {
    1e-6
}

/// Output from the sketch_solve IPC command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchSolveOutput {
    pub converged: bool,
    pub iterations: usize,
    /// Max |residual| at the exit point. `-1.0` means the residual is NOT
    /// COMPUTABLE (the kernel reported a non-finite residual on an
    /// `indeterminate` solve): JSON cannot carry NaN, and a silent `null`
    /// would crash numeric rendering, so the sentinel is explicit and
    /// documented. Never treat `-1.0` as a residual value.
    pub max_residual: f64,
    /// Remaining degrees of freedom at the solution (Jacobian rank evidence).
    /// Includes rigid-body/gauge freedoms; carries no evidence when the
    /// status is `indeterminate`.
    pub dof: i64,
    /// Solver-state classification: under/fully/over-constrained, conflicting,
    /// non-converged (solver failure), or indeterminate (no verdict possible).
    pub status: SketchSolverStatus,
    /// Wave D1.3 / SKETCH-039: Jacobian rank over the FREE variables at the
    /// exit point. `dof = free − rank` is built from this.
    pub rank: usize,
    /// Wave D1.3 / SKETCH-040: how many equations are DEPENDENT on the others
    /// (active rows minus the rank over all columns). Redundancy is evidence
    /// attached to a status, never a status of its own; REDUNDANT is not
    /// CONFLICTING.
    pub redundant_rows: usize,
    /// Wave D1.3 / SKETCH-041 remainder: constraints (authored indices) whose
    /// residual exceeds the tolerance at the exit point. Non-empty alongside
    /// an empty pairwise `conflicts` list means the inconsistency involves
    /// the SET; no single pair is to blame and minimality is not claimed.
    pub unsatisfied_constraints: Vec<usize>,
    /// Updated point positions after solving (same order as input).
    pub points: Vec<SketchPoint>,
    /// Provable conflict/redundancy pairs found in the submitted constraint set
    /// (Wave D1.2 / SKETCH-041). Always populated, not only on failure, so a UI
    /// can warn about a redundant dimension before the user is surprised by it.
    ///
    /// Entries whose `kind` is `duplicate` are satisfiable; the other kinds are
    /// genuine contradictions. This is deliberately NOT a whole-sketch health
    /// claim and carries no DOF: naming the pair is all D1.2 claims, and global
    /// classification belongs to D1.3.
    pub conflicts: Vec<SketchConflict>,
}

/// Mirrors the kernel's `SketchConflict` for IPC. Re-exported rather than
/// duplicated so the wire shape has one definition.
pub use zylforge_kernel::sketch::SketchConflict;

/// Stable prefix on an error string that carries a TYPED constraint rejection
/// rather than prose.
///
/// The whole IPC error channel is `Result<_, String>` and changing that would
/// ripple through every caller, so a structured refusal travels as JSON inside
/// the string behind this prefix. A frontend can parse it into a
/// [`ConstraintViolation`] and react per cause; anything without the prefix is
/// an opaque message and should be surfaced as one. Stable because the frontend
/// matches on it.
pub const CONSTRAINT_REJECTED_PREFIX: &str = "SKETCH_CONSTRAINT_REJECTED:";

/// A constraint the kernel refused to apply, with the evidence for why.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SketchConstraintRejection {
    /// Index into `SketchSolveInput::constraints`.
    pub constraint_index: usize,
    /// Stable variant name of the offending constraint.
    pub constraint_type: String,
    /// The typed reason it cannot be applied.
    pub violation: ConstraintViolation,
}

impl SketchConstraintRejection {
    /// Render as the error string the IPC channel carries, so the typed payload
    /// survives the `Result<_, String>` boundary intact.
    pub fn to_error_string(&self) -> String {
        let json = serde_json::to_string(self).unwrap_or_else(|e| {
            // Serializing three owned fields cannot realistically fail; if it
            // somehow does, degrade to a readable prefix rather than panicking
            // inside a command handler.
            format!(
                "{{\"constraint_type\":\"{}\",\"violation\":\"serialization_failed: {e}\"}}",
                self.constraint_type
            )
        });
        format!("{CONSTRAINT_REJECTED_PREFIX}{json}")
    }

    /// Parse a string produced by [`Self::to_error_string`]. `None` for any
    /// other error, so an unrelated failure is never mistaken for a typed
    /// rejection.
    // Inverse of `to_error_string`, kept as the documented pair for callers
    // that round-trip typed rejections through strings.
    #[allow(dead_code)]
    pub fn from_error_string(message: &str) -> Option<Self> {
        let json = message.strip_prefix(CONSTRAINT_REJECTED_PREFIX)?;
        serde_json::from_str(json).ok()
    }
}

/// TRUE for the four constraints Wave D1.2 introduced.
fn is_d12_constraint(c: &SketchConstraint) -> bool {
    matches!(
        c,
        SketchConstraint::Concentric(..)
            | SketchConstraint::Collinear(..)
            | SketchConstraint::Midpoint(..)
            | SketchConstraint::Symmetric(..)
    )
}

/// Refuse the first D1.2 constraint that cannot be applied to this sketch.
///
/// SCOPE, STATED PLAINLY: only the four D1.2 variants are validated here.
///
/// Pre-D1.2 constraints are NOT validated on this path, and that is a deliberate
/// boundary rather than an oversight. The kernel's residual functions have always
/// treated a dangling reference as an inactive 0.0 row, and saved projects written
/// before D1.2 may rely on that. Adding refusal for the old variants would
/// retroactively reject already-accepted documents — reopening D1.1 behaviour from
/// outside D1.1. The full check IS available, for constraints the user is about to
/// add, through [`probe_sketch_constraint`] below; that is where truthful rejection
/// actually matters, because that is where the user is present to be told.
fn reject_invalid_d12_constraints(solver: &SketchSolver) -> Result<(), String> {
    for (index, c) in solver.constraints.iter().enumerate() {
        if !is_d12_constraint(c) {
            continue;
        }
        if let Err(violation) = solver.validate_constraint(c) {
            return Err(SketchConstraintRejection {
                constraint_index: index,
                constraint_type: zylforge_kernel::sketch::constraint_type_name(c).to_string(),
                violation,
            }
            .to_error_string());
        }
    }
    Ok(())
}

/// Mirrors the kernel's `SolverStatus` for IPC. Internally tagged so the JSON
/// the frontend reads is `{ "status": "under_constrained", "dof": 3 }`.
// `PartialEq`/`Eq` are added in D1.2 so a caller can assert the solver status
// against a named conflict without string-matching the JSON.
//
// Wave D1.3 adds `NonConverged` (solver failure — never read as a property of
// the constraints) and `Indeterminate` (no verdict possible — never read as
// health). The classification semantics live on the kernel's `SolverStatus`;
// this mirror must stay a faithful rename.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum SketchSolverStatus {
    FullyConstrained,
    UnderConstrained { dof: i64 },
    OverConstrained,
    Conflicting,
    NonConverged,
    Indeterminate,
}

/// Solve a sketch constraint system and return converged point positions.
pub fn solve_sketch(input: SketchSolveInput) -> Result<SketchSolveOutput, String> {
    let mut solver = SketchSolver::new(input.points, input.edges, input.constraints);

    // Add circles to the solver
    for circle in input.circles {
        solver.add_circle(circle);
    }

    // Wave D1.1: arcs are first-class solver entities, not a UI-only decoration.
    for arc in input.arcs {
        solver.add_arc(arc);
    }

    // D1.5 / SKETCH-013: associative projection relations - validated BEFORE
    // the solve; an invalidated projection is a named refusal, never a silent
    // rebind.
    for projection in input.projections {
        solver.add_projection(projection);
    }
    solver
        .validate_projections()
        .map_err(|e| format!("SKETCH_SOLVE_REJECTED: {e}"))?;

    // Wave D1.2: a D1.2 constraint that references geometry this sketch does not
    // have is REFUSED with typed evidence, not silently applied as an inactive
    // row. See `reject_invalid_d12_constraints` for the scope boundary.
    reject_invalid_d12_constraints(&solver)?;

    let result = solver.solve(input.max_iterations, input.tolerance);

    // Wave D1.2: name the conflicting pair(s) so a caller never has to infer them
    // from an opaque `conflicting` status.
    let conflicts = solver.probe_all();

    // JSON cannot carry NaN/∞: serde_json emits `null`, which would crash the
    // frontend's numeric rendering. `-1.0` is the documented NOT-COMPUTABLE
    // sentinel; a residual is a max of absolute values and can never be
    // negative, so the marker is unambiguous.
    let max_residual = if result.max_residual.is_finite() {
        result.max_residual
    } else {
        -1.0
    };

    Ok(SketchSolveOutput {
        converged: result.converged,
        iterations: result.iterations,
        max_residual,
        dof: result.dof,
        status: match result.status {
            zylforge_kernel::sketch::SolverStatus::FullyConstrained => {
                SketchSolverStatus::FullyConstrained
            }
            zylforge_kernel::sketch::SolverStatus::UnderConstrained { dof } => {
                SketchSolverStatus::UnderConstrained { dof }
            }
            zylforge_kernel::sketch::SolverStatus::OverConstrained => {
                SketchSolverStatus::OverConstrained
            }
            zylforge_kernel::sketch::SolverStatus::Conflicting => SketchSolverStatus::Conflicting,
            zylforge_kernel::sketch::SolverStatus::NonConverged => SketchSolverStatus::NonConverged,
            zylforge_kernel::sketch::SolverStatus::Indeterminate => {
                SketchSolverStatus::Indeterminate
            }
        },
        rank: result.rank,
        redundant_rows: result.redundant_rows,
        unsatisfied_constraints: result.unsatisfied_constraints,
        points: solver.points,
        conflicts,
    })
}

// ── Wave D1.2 / SKETCH-043: conflict prevention ─────────────────────────
//
// `probe_sketch_constraint` is the pre-commit check the conflict-prevention UI
// calls BEFORE it adds a constraint. It runs NO solve and computes NO DOF: it asks
// the kernel whether the constraint can be applied at all, and whether it provably
// contradicts something already there. Both answers come from the constraints
// themselves, so they are stable evidence rather than a numeric artefact of
// wherever the geometry happened to be.

/// Input for `sketch_probe_constraint`: the sketch as it stands, plus the
/// constraint the caller intends to add.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchProbeInput {
    /// Flattened so the probe and solve wire shapes cannot drift apart — a field
    /// added to `SketchSolveInput` is automatically a field on this.
    #[serde(flatten)]
    pub sketch: SketchSolveInput,
    /// The candidate constraint.
    pub candidate: SketchConstraint,
}

/// The single action the UI should take for a candidate constraint.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConflictVerdict {
    /// Applicable, and provably consistent with everything already present.
    Allow,
    /// Applicable and satisfiable, but it repeats a constraint that already
    /// exists. Allowed — a redundant dimension is not an error — and worth
    /// telling the user about.
    Redundant,
    /// Must not be applied: either it references geometry that does not exist,
    /// or it provably contradicts an existing constraint.
    Blocked,
}

/// Output from `sketch_probe_constraint`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchProbeOutput {
    pub verdict: ConflictVerdict,
    /// Why the constraint cannot be applied at all, when it cannot.
    pub violation: Option<ConstraintViolation>,
    /// Relationships between the candidate and existing constraints. Includes
    /// `duplicate` entries, which are satisfiable.
    pub findings: Vec<SketchConflict>,
    /// Provable conflicts already present in the sketch, independent of the
    /// candidate — so the UI can show that a pre-existing problem was not caused
    /// by this edit.
    pub existing_conflicts: Vec<SketchConflict>,
}

pub fn probe_sketch_constraint(input: SketchProbeInput) -> Result<SketchProbeOutput, String> {
    let SketchProbeInput { sketch, candidate } = input;
    let mut solver = SketchSolver::new(sketch.points, sketch.edges, sketch.constraints.clone());
    for circle in sketch.circles {
        solver.add_circle(circle);
    }
    for arc in sketch.arcs {
        solver.add_arc(arc);
    }

    // Unlike `solve_sketch`, this path validates the candidate regardless of
    // which wave introduced it. That is the point: this is where the user is
    // about to act, so an unapplicable constraint must be refused whatever its
    // age. It is read-only and therefore cannot affect any saved document.
    let violation = solver.validate_constraint(&candidate).err();

    let findings = solver.probe_constraint(&candidate);
    let existing_conflicts: Vec<SketchConflict> = solver
        .probe_all()
        .into_iter()
        .filter(|f| !matches!(f.kind, ConflictKind::Duplicate))
        .collect();

    let contradictory = findings
        .iter()
        .any(|f| !matches!(f.kind, ConflictKind::Duplicate));

    let verdict = if violation.is_some() || contradictory {
        // A duplicate that is ALSO contradictory cannot happen, but if it ever
        // did, `contradictory` wins -- refusing is the safe direction.
        ConflictVerdict::Blocked
    } else if findings.is_empty() {
        ConflictVerdict::Allow
    } else {
        ConflictVerdict::Redundant
    };

    Ok(SketchProbeOutput {
        verdict,
        violation,
        findings,
        existing_conflicts,
    })
}

// ── Wave D1.4: kernel-owned editing over IPC ────────────────────────────
//
// Every semantic editing decision lives in the kernel's `sketch::edit` module;
// this command is a thin transport. A REFUSAL travels the same typed path the
// D1.2 constraint rejections use — JSON behind a stable prefix on the error
// channel — so a refused edit is distinguishable from a transport failure and
// the document stays untouched on the caller's side.

use zylforge_kernel::sketch::edit::{
    EditCreation, EntityRef, LineEnd, SketchDeletion, SketchEditError,
};

/// Stable prefix marking a typed EDIT rejection (see
/// [`SketchEditRejection::to_error_string`]).
pub const EDIT_REJECTED_PREFIX: &str = "SKETCH_EDIT_REJECTED:";

/// An editing operation the kernel refused, with the typed reason.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchEditRejection {
    pub op: String,
    pub error: SketchEditError,
}

impl SketchEditRejection {
    pub fn to_error_string(&self) -> String {
        let json = serde_json::to_string(self).unwrap_or_else(|e| {
            format!("{{\"op\":\"unknown\",\"error\":{{\"code\":\"serialization_failed\",\"detail\":\"{e}\"}}}}")
        });
        format!("{EDIT_REJECTED_PREFIX}{json}")
    }

    /// Inverse of `to_error_string` (documented pair for typed rejections).
    #[allow(dead_code)]
    pub fn from_error_string(message: &str) -> Option<Self> {
        let json = message.strip_prefix(EDIT_REJECTED_PREFIX)?;
        serde_json::from_str(json).ok()
    }
}

/// Input for `sketch_edit`: the sketch as it stands plus the operation to
/// apply. Flattened solve input so edit and solve wire shapes cannot drift.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchEditInput {
    #[serde(flatten)]
    pub sketch: SketchSolveInput,
    pub op: SketchEditOp,
}

/// The editing operation to apply. All entity references are KERNEL ids (the
/// caller maps its own string ids through the solve bridge's maps).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum SketchEditOp {
    DeleteEntity {
        entity: EntityRef,
    },
    MovePoint {
        point: usize,
        x: f64,
        y: f64,
    },
    MoveLineEndpoint {
        edge: usize,
        end: LineEnd,
        x: f64,
        y: f64,
    },
    ExtendToIntersection {
        edge: usize,
        other: usize,
    },
    SplitLine {
        edge: usize,
        t: f64,
    },
    OffsetLines {
        edges: Vec<usize>,
        distance: f64,
    },
    MirrorEntities {
        edges: Vec<usize>,
        axis: usize,
    },
    CopyEntities {
        edges: Vec<usize>,
        dx: f64,
        dy: f64,
    },
    TranslatePoints {
        points: Vec<usize>,
        dx: f64,
        dy: f64,
    },
    RotatePoints {
        points: Vec<usize>,
        cx: f64,
        cy: f64,
        angle_deg: f64,
    },
    ScalePoints {
        points: Vec<usize>,
        cx: f64,
        cy: f64,
        factor: f64,
    },
    PatternLinear {
        edges: Vec<usize>,
        count: usize,
        dx: f64,
        dy: f64,
    },
    PatternCircular {
        edges: Vec<usize>,
        count: usize,
        cx: f64,
        cy: f64,
        angle_deg: f64,
    },
    FilletCorner {
        edge_a: usize,
        edge_b: usize,
        radius: f64,
    },
    ChamferCorner {
        edge_a: usize,
        edge_b: usize,
        first: f64,
        second: f64,
    },
    /// Wave D2 / SKETCH-008: a stadium slot between the two arc centres with
    /// rim radius `r`.
    CreateSlot {
        x1: f64,
        y1: f64,
        x2: f64,
        y2: f64,
        r: f64,
    },
    /// Wave D2 / SKETCH-005: a regular `sides`-gon inscribed in the circle of
    /// centre `(cx, cy)` and circumradius `r`.
    CreatePolygon {
        cx: f64,
        cy: f64,
        r: f64,
        sides: usize,
    },
}

/// Output of a successful edit: the typed outcome AND the fresh solve over
/// the edited state, so diagnostics can never go stale between the mutation
/// and the analysis.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchEditOutput {
    pub deletion: Option<SketchDeletion>,
    pub creation: Option<EditCreation>,
    pub solve: SketchSolveOutput,
}

fn op_name(op: &SketchEditOp) -> &'static str {
    match op {
        SketchEditOp::DeleteEntity { .. } => "delete_entity",
        SketchEditOp::MovePoint { .. } => "move_point",
        SketchEditOp::MoveLineEndpoint { .. } => "move_line_endpoint",
        SketchEditOp::ExtendToIntersection { .. } => "extend_to_intersection",
        SketchEditOp::SplitLine { .. } => "split_line",
        SketchEditOp::OffsetLines { .. } => "offset_lines",
        SketchEditOp::MirrorEntities { .. } => "mirror_entities",
        SketchEditOp::CopyEntities { .. } => "copy_entities",
        SketchEditOp::TranslatePoints { .. } => "translate_points",
        SketchEditOp::RotatePoints { .. } => "rotate_points",
        SketchEditOp::ScalePoints { .. } => "scale_points",
        SketchEditOp::PatternLinear { .. } => "pattern_linear",
        SketchEditOp::PatternCircular { .. } => "pattern_circular",
        SketchEditOp::FilletCorner { .. } => "fillet_corner",
        SketchEditOp::ChamferCorner { .. } => "chamfer_corner",
        SketchEditOp::CreateSlot { .. } => "create_slot",
        SketchEditOp::CreatePolygon { .. } => "create_polygon",
    }
}

fn pid(id: usize) -> zylforge_kernel::sketch::PointId {
    zylforge_kernel::sketch::PointId(id)
}

fn eid(id: usize) -> zylforge_kernel::sketch::EdgeId {
    zylforge_kernel::sketch::EdgeId(id)
}

/// Apply one editing operation to the submitted sketch, then re-solve. The
/// kernel is stateless per call: the caller re-submits the document it holds,
/// the kernel mutates its copy, and the outcome names every changed entity so
/// the caller can replay the SAME transformation.
pub fn edit_sketch(input: SketchEditInput) -> Result<SketchEditOutput, String> {
    let SketchEditInput { sketch, op } = input;
    let op_name = op_name(&op).to_string();
    let mut solver = SketchSolver::new(sketch.points, sketch.edges, sketch.constraints);
    for circle in sketch.circles {
        solver.add_circle(circle);
    }
    for arc in sketch.arcs {
        solver.add_arc(arc);
    }
    // D1.5: associative projection relations - validated BEFORE any solve or
    // edit may run; an invalidated projection is a named refusal, never a
    // silent rebind to a different entity.
    for projection in sketch.projections {
        solver.add_projection(projection);
    }
    solver
        .validate_projections()
        .map_err(|e| format!("SKETCH_SOLVE_REJECTED: {e}"))?;

    // (dispatch implemented below — see `dispatch_edit`)
    match dispatch_edit(&mut solver, op) {
        Err(error) => Err(SketchEditRejection { op: op_name, error }.to_error_string()),
        Ok((deletion, creation)) => {
            let result = solver.solve(sketch.max_iterations, sketch.tolerance);
            let conflicts = solver.probe_all();
            let max_residual = if result.max_residual.is_finite() {
                result.max_residual
            } else {
                -1.0
            };
            let solve = SketchSolveOutput {
                converged: result.converged,
                iterations: result.iterations,
                max_residual,
                dof: result.dof,
                status: to_wire_status(result.status),
                rank: result.rank,
                redundant_rows: result.redundant_rows,
                unsatisfied_constraints: result.unsatisfied_constraints,
                points: solver.points,
                conflicts,
            };
            Ok(SketchEditOutput {
                deletion,
                creation,
                solve,
            })
        }
    }
}

fn to_wire_status(status: zylforge_kernel::sketch::SolverStatus) -> SketchSolverStatus {
    match status {
        zylforge_kernel::sketch::SolverStatus::FullyConstrained => {
            SketchSolverStatus::FullyConstrained
        }
        zylforge_kernel::sketch::SolverStatus::UnderConstrained { dof } => {
            SketchSolverStatus::UnderConstrained { dof }
        }
        zylforge_kernel::sketch::SolverStatus::OverConstrained => {
            SketchSolverStatus::OverConstrained
        }
        zylforge_kernel::sketch::SolverStatus::Conflicting => SketchSolverStatus::Conflicting,
        zylforge_kernel::sketch::SolverStatus::NonConverged => SketchSolverStatus::NonConverged,
        zylforge_kernel::sketch::SolverStatus::Indeterminate => SketchSolverStatus::Indeterminate,
    }
}

/// The single dispatch from the wire operation to the kernel primitive.
/// Kept in one match so "which op touches which primitive" has one home.
fn dispatch_edit(
    solver: &mut SketchSolver,
    op: SketchEditOp,
) -> Result<(Option<SketchDeletion>, Option<EditCreation>), SketchEditError> {
    use zylforge_kernel::sketch::edit::EntityRef as E;
    match op {
        SketchEditOp::DeleteEntity { entity } => {
            let r = solver.delete_entity(match entity {
                E::Point(p) => EntityRef::Point(p),
                E::Edge(e) => EntityRef::Edge(e),
            })?;
            Ok((Some(r), None))
        }
        SketchEditOp::MovePoint { point, x, y } => {
            solver.move_point(pid(point), x, y)?;
            Ok((None, None))
        }
        SketchEditOp::MoveLineEndpoint { edge, end, x, y } => {
            solver.move_line_endpoint(eid(edge), end, x, y)?;
            Ok((None, None))
        }
        SketchEditOp::ExtendToIntersection { edge, other } => {
            solver.extend_line_to_intersection(eid(edge), eid(other))?;
            Ok((None, None))
        }
        SketchEditOp::SplitLine { edge, t } => {
            let (d, c) = solver.split_line(eid(edge), t)?;
            Ok((Some(d), Some(c)))
        }
        SketchEditOp::OffsetLines { edges, distance } => {
            let ids: Vec<_> = edges.into_iter().map(eid).collect();
            let c = solver.offset_lines(&ids, distance)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::MirrorEntities { edges, axis } => {
            let ids: Vec<_> = edges.into_iter().map(eid).collect();
            let c = solver.mirror_entities(&ids, eid(axis))?;
            Ok((None, Some(c)))
        }
        SketchEditOp::CopyEntities { edges, dx, dy } => {
            let ids: Vec<_> = edges.into_iter().map(eid).collect();
            let c = solver.copy_entities(&ids, dx, dy)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::TranslatePoints { points, dx, dy } => {
            let ids: Vec<_> = points.into_iter().map(pid).collect();
            solver.translate_points(&ids, dx, dy)?;
            Ok((None, None))
        }
        SketchEditOp::RotatePoints {
            points,
            cx,
            cy,
            angle_deg,
        } => {
            let ids: Vec<_> = points.into_iter().map(pid).collect();
            solver.rotate_points(&ids, cx, cy, angle_deg.to_radians())?;
            Ok((None, None))
        }
        SketchEditOp::ScalePoints {
            points,
            cx,
            cy,
            factor,
        } => {
            let ids: Vec<_> = points.into_iter().map(pid).collect();
            solver.scale_points(&ids, cx, cy, factor)?;
            Ok((None, None))
        }
        SketchEditOp::PatternLinear {
            edges,
            count,
            dx,
            dy,
        } => {
            let ids: Vec<_> = edges.into_iter().map(eid).collect();
            let c = solver.pattern_linear(&ids, count, dx, dy)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::PatternCircular {
            edges,
            count,
            cx,
            cy,
            angle_deg,
        } => {
            let ids: Vec<_> = edges.into_iter().map(eid).collect();
            let c = solver.pattern_circular(&ids, count, cx, cy, angle_deg.to_radians())?;
            Ok((None, Some(c)))
        }
        SketchEditOp::FilletCorner {
            edge_a,
            edge_b,
            radius,
        } => {
            let c = solver.fillet_corner(eid(edge_a), eid(edge_b), radius)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::ChamferCorner {
            edge_a,
            edge_b,
            first,
            second,
        } => {
            let c = solver.chamfer_corner(eid(edge_a), eid(edge_b), first, second)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::CreateSlot { x1, y1, x2, y2, r } => {
            let c = solver.create_slot(x1, y1, x2, y2, r)?;
            Ok((None, Some(c)))
        }
        SketchEditOp::CreatePolygon { cx, cy, r, sides } => {
            let c = solver.create_polygon(cx, cy, r, sides)?;
            Ok((None, Some(c)))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use zylforge_kernel::sketch::edit::CreatedEdge;
    use zylforge_kernel::sketch::{EdgeId, PointId};

    fn pt(id: usize, x: f64, y: f64) -> SketchPoint {
        SketchPoint {
            id: PointId(id),
            x,
            y,
        }
    }

    /// A pinned centre and a start point; the arc's end point is free, so the
    /// only thing acting on it is the arc's implicit well-formedness equation.
    fn arc_solve_input() -> SketchSolveInput {
        SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0), pt(2, 0.0, 9.0)],
            edges: vec![],
            circles: vec![],
            arcs: vec![SketchArc {
                id: EdgeId(0),
                center: PointId(0),
                start: PointId(1),
                end: PointId(2),
                ccw: true,
            }],
            constraints: vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 5.0, 0.0),
            ],
            projections: vec![],
            max_iterations: 800,
            tolerance: 1e-9,
        }
    }

    /// The arc must REACH the solver over the wire. Before D1.1 the arc field
    /// was simply absent, so a bridge that forgot to thread `input.arcs` would
    /// still typecheck and still "solve" — it would just ignore the geometry.
    /// This test fails if the arc is dropped at the IPC boundary.
    #[test]
    fn arcs_are_threaded_into_the_solver_over_ipc() {
        let input = arc_solve_input();
        assert_eq!(input.arcs.len(), 1, "the request carries the arc");

        let out = solve_sketch(input).expect("solve returns");
        // The end point started 9 mm out and must have been pulled onto the
        // start radius of 5 mm by the arc's well-formedness equation. If the
        // arc had been dropped, the point would be untouched at 9 mm.
        let end = out
            .points
            .iter()
            .find(|p| p.id == PointId(2))
            .expect("end point");
        assert!(
            (end.y - 5.0).abs() < 1e-4,
            "the arc must constrain its end point onto radius 5, got y={}",
            end.y
        );
    }

    /// Backward compatibility: a solve request persisted BEFORE D1.1 has no
    /// `arcs` key. It must still deserialize (to an empty arc list) rather than
    /// erroring — existing project data stays readable.
    #[test]
    fn a_pre_d11_payload_without_an_arcs_key_still_deserializes() {
        let legacy = r#"{
            "points": [
                {"id": 0, "x": 0.0, "y": 0.0},
                {"id": 1, "x": 5.0, "y": 0.0}
            ],
            "edges": [],
            "circles": [],
            "constraints": [
                {"FixPoint": [0, 0.0, 0.0]},
                {"FixPoint": [1, 5.0, 0.0]}
            ]
        }"#;
        let input: SketchSolveInput =
            serde_json::from_str(legacy).expect("a pre-D1 payload must remain readable");
        assert!(
            input.arcs.is_empty(),
            "a payload with no arcs key deserializes to an empty arc list"
        );
        let out = solve_sketch(input).expect("a pre-D1 payload must still solve");
        assert_eq!(out.points.len(), 2);
    }

    /// Sweep sense is load-bearing: a clockwise arc must not come back
    /// counter-clockwise through the wire.
    #[test]
    fn arc_sweep_sense_survives_the_ipc_boundary() {
        let input = SketchSolveInput {
            arcs: vec![SketchArc {
                id: EdgeId(3),
                center: PointId(0),
                start: PointId(1),
                end: PointId(2),
                ccw: false,
            }],
            ..arc_solve_input()
        };
        let json = serde_json::to_string(&input).expect("serializes");
        assert!(
            json.contains("\"ccw\":false"),
            "the kernel's ccw flag must reach the wire, got: {json}"
        );
        let back: SketchSolveInput = serde_json::from_str(&json).expect("deserializes");
        assert!(!back.arcs[0].ccw, "a clockwise arc must not be flipped");
        assert_eq!(back.arcs[0].id, EdgeId(3));
    }

    /// A `Radius` dimension must bind to an arc's DERIVED radius — the arc
    /// carries no stored radius, and the solve must drive the geometry to 6.
    #[test]
    fn a_radius_dimension_over_ipc_drives_the_derived_arc_radius() {
        let input = SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 20.0, 0.0), pt(2, 0.0, 20.0)],
            edges: vec![],
            circles: vec![],
            arcs: vec![SketchArc {
                id: EdgeId(0),
                center: PointId(0),
                start: PointId(1),
                end: PointId(2),
                ccw: true,
            }],
            constraints: vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::Radius(EdgeId(0), 6.0),
            ],
            projections: vec![],
            max_iterations: 900,
            tolerance: 1e-9,
        };
        let out = solve_sketch(input).expect("solve returns");
        assert!(out.converged, "Radius on an arc must converge over IPC");
        let start = out
            .points
            .iter()
            .find(|p| p.id == PointId(1))
            .expect("start");
        let derived = ((start.x - 0.0).powi(2) + (start.y - 0.0).powi(2)).sqrt();
        assert!(
            (derived - 6.0).abs() < 1e-4,
            "the derived arc radius must satisfy Radius 6, got {derived}"
        );
    }

    // ── Wave D1.2: the four new constraints must reach the kernel over IPC ──

    /// The four D1.2 constraint shapes must survive the wire EXACTLY. A bridge
    /// that silently dropped or reshaped one would typecheck and still "solve" —
    /// it would just ignore the constraint, which is the precise failure this
    /// test exists to catch.
    #[test]
    fn every_d12_constraint_round_trips_through_the_ipc_boundary() {
        let cases = vec![
            SketchConstraint::Concentric(EdgeId(2), EdgeId(5)),
            SketchConstraint::Collinear(EdgeId(1), EdgeId(4)),
            SketchConstraint::Midpoint(PointId(7), EdgeId(3)),
            SketchConstraint::Symmetric(PointId(1), PointId(2), EdgeId(9)),
        ];
        for c in cases {
            let input = SketchSolveInput {
                constraints: vec![c.clone()],
                projections: vec![],
                ..arc_solve_input()
            };
            let json = serde_json::to_string(&input).expect("serializes");
            let back: SketchSolveInput = serde_json::from_str(&json).expect("deserializes");
            assert_eq!(back.constraints, vec![c.clone()], "{json} must round-trip");
        }
    }

    /// A D1.2 constraint referencing geometry the sketch does not have must be
    /// REFUSED with typed evidence. Before this, the kernel treated a dangling
    /// reference as an inactive row, so `solve_sketch` would have reported a
    /// clean result for a constraint that had done nothing at all.
    #[test]
    fn a_d12_constraint_with_a_dangling_reference_is_refused_with_typed_evidence() {
        let input = SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0)],
            edges: vec![],
            circles: vec![],
            arcs: vec![],
            // EdgeId(9) does not exist in this sketch.
            constraints: vec![SketchConstraint::Midpoint(PointId(0), EdgeId(9))],
            projections: vec![],
            max_iterations: 200,
            tolerance: 1e-9,
        };
        let err = solve_sketch(input).expect_err("a dangling D1.2 reference must be refused");
        let rejection = SketchConstraintRejection::from_error_string(&err)
            .expect("the error must carry typed evidence");
        assert_eq!(rejection.constraint_index, 0);
        assert_eq!(rejection.constraint_type, "midpoint");
        assert_eq!(
            rejection.violation,
            ConstraintViolation::UnknownEdge { edge: 9 }
        );
    }

    /// An error string WITHOUT the prefix must not parse as a typed rejection.
    /// Otherwise an unrelated failure would be misreported to the user as a
    /// constraint problem.
    #[test]
    fn an_unrelated_error_string_is_not_mistaken_for_a_typed_rejection() {
        assert!(SketchConstraintRejection::from_error_string("disk on fire").is_none());
        assert!(SketchConstraintRejection::from_error_string("").is_none());
        assert!(
            SketchConstraintRejection::from_error_string("SKETCH_CONSTRAINT_REJECTED:{bad")
                .is_none()
        );
    }

    /// Concentric requires two ROUND entities. A line must be refused by type —
    /// not quietly accepted as an inactive row.
    #[test]
    fn concentric_on_a_line_is_refused_over_ipc() {
        let input = SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 0.0, 10.0)],
            edges: vec![
                zylforge_kernel::sketch::SketchEdge {
                    id: EdgeId(0),
                    start: PointId(0),
                    end: PointId(1),
                },
                zylforge_kernel::sketch::SketchEdge {
                    id: EdgeId(1),
                    start: PointId(0),
                    end: PointId(2),
                },
            ],
            circles: vec![],
            arcs: vec![],
            constraints: vec![SketchConstraint::Concentric(EdgeId(0), EdgeId(1))],
            projections: vec![],
            max_iterations: 200,
            tolerance: 1e-9,
        };
        let err = solve_sketch(input).expect_err("a line is not a round entity");
        let rejection = SketchConstraintRejection::from_error_string(&err).expect("typed");
        assert_eq!(rejection.constraint_type, "concentric");
        assert_eq!(
            rejection.violation,
            ConstraintViolation::NotARoundEntity { edge: 0 },
            "the refusal must name the offending entity, not merely fail"
        );
    }

    /// Collinear requires two LINE entities, and must say so symmetrically: a
    /// circle handed to it is as wrong as a line handed to Concentric.
    #[test]
    fn collinear_on_a_circle_is_refused_over_ipc() {
        let input = SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0)],
            edges: vec![zylforge_kernel::sketch::SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            circles: vec![zylforge_kernel::sketch::SketchCircle {
                id: EdgeId(1),
                center: PointId(0),
                rim_point: PointId(1),
            }],
            arcs: vec![],
            constraints: vec![SketchConstraint::Collinear(EdgeId(0), EdgeId(1))],
            projections: vec![],
            max_iterations: 200,
            tolerance: 1e-9,
        };
        let err = solve_sketch(input).expect_err("a circle is not a line entity");
        let rejection = SketchConstraintRejection::from_error_string(&err).expect("typed");
        assert_eq!(
            rejection.violation,
            ConstraintViolation::NotALineEntity { edge: 1 }
        );
    }

    /// The solve output must NAME the conflicting pair. The gate requirement is a
    /// named pair, not a generic `conflicting` status the caller has to interpret.
    #[test]
    fn the_solve_output_names_the_conflicting_pair() {
        let input = SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            edges: vec![],
            circles: vec![],
            arcs: vec![],
            projections: vec![],
            constraints: vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                SketchConstraint::Distance(PointId(0), PointId(1), 9.0),
            ],
            max_iterations: 200,
            tolerance: 1e-9,
        };
        let out = solve_sketch(input).expect("a conflicting set still returns a result");
        assert!(
            !out.converged,
            "two contradictory distances cannot converge"
        );
        let contradictions: Vec<&SketchConflict> = out
            .conflicts
            .iter()
            .filter(|f| !matches!(f.kind, ConflictKind::Duplicate))
            .collect();
        assert_eq!(
            contradictions.len(),
            1,
            "one pair must be named: {:?}",
            out.conflicts
        );
        assert_eq!(contradictions[0].existing, 0);
        assert_eq!(contradictions[0].candidate, 1);
        assert_eq!(contradictions[0].existing_type, "distance");
        assert_eq!(
            out.status,
            SketchSolverStatus::Conflicting,
            "the solver status must agree with the named conflict"
        );
    }

    // ── Wave D1.2 / SKETCH-043: the pre-commit probe ──

    fn probe(
        over: impl FnOnce(SketchSolveInput) -> SketchSolveInput,
        candidate: SketchConstraint,
    ) -> SketchProbeOutput {
        let sketch = over(SketchSolveInput {
            points: vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            edges: vec![],
            circles: vec![],
            arcs: vec![],
            constraints: vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
            projections: vec![],
            max_iterations: 200,
            tolerance: 1e-9,
        });
        probe_sketch_constraint(SketchProbeInput { sketch, candidate }).expect("probe returns")
    }

    /// A candidate that is applicable and provably consistent must be ALLOWED.
    /// Silence has to mean "go ahead", or the prevention UI would block every
    /// edit and be switched off.
    #[test]
    fn a_clean_candidate_is_allowed() {
        let out = probe(|s| s, SketchConstraint::Horizontal(PointId(0)));
        assert_eq!(out.verdict, ConflictVerdict::Allow);
        assert!(out.violation.is_none());
        assert!(out.findings.is_empty());
        assert!(out.existing_conflicts.is_empty());
    }

    /// The gate requirement: a conflicting candidate must be BLOCKED and the
    /// offending pair NAMED, with stable indices and variant names.
    #[test]
    fn a_conflicting_candidate_is_blocked_and_names_its_pair() {
        let out = probe(
            |s| s,
            SketchConstraint::Distance(PointId(0), PointId(1), 8.0),
        );
        assert_eq!(out.verdict, ConflictVerdict::Blocked);
        assert_eq!(out.findings.len(), 1);
        assert_eq!(out.findings[0].kind, ConflictKind::ConflictingDimension);
        assert_eq!(
            out.findings[0].existing, 0,
            "names the existing constraint's index"
        );
        assert_eq!(
            out.findings[0].candidate, 1,
            "names the candidate's would-be index"
        );
        assert_eq!(out.findings[0].candidate_type, "distance");
    }

    /// A duplicate is satisfiable, so it must WARN rather than block. Refusing a
    /// harmless repeat would make the feature unusable.
    #[test]
    fn a_duplicate_candidate_is_redundant_not_blocked() {
        let out = probe(
            |s| s,
            SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
        );
        assert_eq!(out.verdict, ConflictVerdict::Redundant);
        assert_eq!(out.findings.len(), 1);
        assert_eq!(out.findings[0].kind, ConflictKind::Duplicate);
        assert!(
            out.violation.is_none(),
            "a duplicate is applicable, just pointless"
        );
    }

    /// A candidate that cannot be applied at all must be BLOCKED with the typed
    /// reason — and that check covers EVERY constraint variant, not only the D1.2
    /// four, because this is the pre-commit path where the user is present.
    #[test]
    fn an_unapplicable_candidate_is_blocked_with_its_typed_reason() {
        let out = probe(|s| s, SketchConstraint::Midpoint(PointId(0), EdgeId(77)));
        assert_eq!(out.verdict, ConflictVerdict::Blocked);
        assert_eq!(
            out.violation,
            Some(ConstraintViolation::UnknownEdge { edge: 77 }),
            "the UI needs the reason, not just a refusal"
        );

        // A PRE-D1.2 variant gets the same treatment here, unlike on the solve path.
        let out = probe(|s| s, SketchConstraint::Radius(EdgeId(4), 3.0));
        assert_eq!(out.verdict, ConflictVerdict::Blocked);
        assert_eq!(
            out.violation,
            Some(ConstraintViolation::UnknownEdge { edge: 4 })
        );
    }

    /// A pre-existing problem must be reported separately from one the candidate
    /// caused, so the UI cannot blame the user's latest edit for it.
    #[test]
    fn pre_existing_conflicts_are_reported_separately_from_the_candidates() {
        let out = probe(
            |s| SketchSolveInput {
                projections: vec![],
                constraints: vec![
                    SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                    SketchConstraint::FixPoint(PointId(0), 8.0, 0.0),
                    SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                ],
                ..s
            },
            SketchConstraint::Horizontal(PointId(1)),
        );
        assert_eq!(
            out.verdict,
            ConflictVerdict::Allow,
            "the candidate itself is fine"
        );
        assert!(
            out.findings.is_empty(),
            "the candidate conflicts with nothing"
        );
        assert_eq!(
            out.existing_conflicts.len(),
            1,
            "but a pre-existing conflict is reported"
        );
        assert_eq!(out.existing_conflicts[0].kind, ConflictKind::ConflictingFix);
    }

    /// The probe must never report a duplicate as a pre-existing conflict — the
    /// `existing_conflicts` list is for contradictions only.
    #[test]
    fn pre_existing_conflicts_exclude_duplicates() {
        let out = probe(
            |s| SketchSolveInput {
                projections: vec![],
                constraints: vec![
                    SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                    SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                ],
                ..s
            },
            SketchConstraint::Horizontal(PointId(0)),
        );
        assert!(
            out.existing_conflicts.is_empty(),
            "a repeated dimension is not a conflict"
        );
        assert_eq!(out.verdict, ConflictVerdict::Allow);
    }

    /// The probe must NOT compute or report DOF. SKETCH-039 belongs to D1.3 and
    /// the conflict-prevention UI is explicitly forbidden from depending on a fake
    /// DOF value; the type itself makes that impossible.
    #[test]
    fn the_probe_reports_no_degrees_of_freedom() {
        let out = probe(|s| s, SketchConstraint::Horizontal(PointId(0)));
        let json = serde_json::to_string(&out).expect("serializes");
        assert!(
            !json.contains("dof"),
            "the probe must not expose DOF, which is D1.3 semantics: {json}"
        );
        assert!(
            !json.contains("under_constrained"),
            "and no solver status either: {json}"
        );
    }

    // ── Wave D1.4: kernel-owned editing over IPC ────────────────────────────

    fn edit_input(
        points: Vec<SketchPoint>,
        edges: Vec<SketchEdge>,
        op: SketchEditOp,
    ) -> SketchEditInput {
        SketchEditInput {
            sketch: SketchSolveInput {
                points,
                edges,
                circles: vec![],
                arcs: vec![],
                constraints: vec![],
                projections: vec![],
                max_iterations: 500,
                tolerance: 1e-6,
            },
            op,
        }
    }

    /// A move over IPC is one round trip that mutates AND re-solves: the
    /// response carries fresh diagnostics, never stale ones.
    #[test]
    fn move_point_over_ipc_returns_fresh_solve_evidence() {
        let out = edit_sketch(edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 30.0, 40.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::MovePoint {
                point: 1,
                x: 35.0,
                y: 40.0,
            },
        ))
        .expect("edit returns");
        assert!(out.deletion.is_none() && out.creation.is_none());
        assert_eq!(
            out.solve.dof, 4,
            "a free line still has 4 DOF after the move"
        );
        let moved = out
            .solve
            .points
            .iter()
            .find(|p| p.id == PointId(1))
            .unwrap();
        assert_eq!((moved.x, moved.y), (35.0, 40.0));
    }

    /// A DELETION over IPC cascades and reports exactly what was removed.
    #[test]
    fn delete_entity_over_ipc_reports_the_full_cascade() {
        let mut input = edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::DeleteEntity {
                entity: EntityRef::Edge(0),
            },
        );
        input.sketch.constraints = vec![
            SketchConstraint::EdgeHorizontal(EdgeId(0)),
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
        ];
        let out = edit_sketch(input).expect("edit returns");
        let d = out.deletion.expect("a deletion");
        assert_eq!(d.removed_edges, vec![0]);
        assert_eq!(d.removed_points, vec![0, 1]);
        assert_eq!(d.removed_constraints, vec![0, 1]);
        assert!(out.solve.conflicts.is_empty());
    }

    /// An OFFSET over IPC carries the created entities AND the linking
    /// constraint, plus a fresh solve.
    #[test]
    fn offset_lines_over_ipc_carries_created_shape_and_link() {
        let out = edit_sketch(edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::OffsetLines {
                edges: vec![0],
                distance: 3.0,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 1);
        assert_eq!(c.created_constraints.len(), 1, "the Parallel link travels");
        assert!(matches!(
            c.created_constraints[0],
            SketchConstraint::Parallel(EdgeId(0), _)
        ));
        assert_eq!(c.created_constraints.len(), 1);
        assert!(out.solve.converged);
    }

    /// Wave D2 / SKETCH-008 over IPC: the slot creation travels the wire with
    /// its four tangencies and two radii, and the fresh solve over the authored
    /// stadium converges.
    #[test]
    fn create_slot_over_ipc_carries_tangencies_and_radii() {
        let out = edit_sketch(edit_input(
            vec![],
            vec![],
            SketchEditOp::CreateSlot {
                x1: 0.0,
                y1: 0.0,
                x2: 20.0,
                y2: 0.0,
                r: 5.0,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 4, "two arcs + two lines");
        assert_eq!(
            c.created_constraints.len(),
            6,
            "four tangencies + two radii"
        );
        assert_eq!(c.new_points.len(), 6);
        assert!(
            out.solve.converged,
            "the authored stadium solves: {:?}",
            out.solve
        );
    }

    /// Wave D2 / SKETCH-005 over IPC: the polygon creation travels the wire
    /// with its inscriptions and equal chords, and the fresh solve converges.
    #[test]
    fn create_polygon_over_ipc_carries_inscriptions_and_equal_chords() {
        let out = edit_sketch(edit_input(
            vec![],
            vec![],
            SketchEditOp::CreatePolygon {
                cx: 0.0,
                cy: 0.0,
                r: 10.0,
                sides: 6,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 6, "six chords");
        assert_eq!(
            c.created_constraints.len(),
            11,
            "six inscriptions + five equal chords"
        );
        assert!(
            out.solve.converged,
            "the authored polygon solves: {:?}",
            out.solve
        );
    }

    /// A fillet over IPC: created arc + two tangents + the explicit rebound.
    #[test]
    fn fillet_corner_over_ipc_returns_arc_tangents_and_rebound() {
        let out = edit_sketch(edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 10.0, 10.0)],
            vec![
                SketchEdge {
                    id: EdgeId(0),
                    start: PointId(0),
                    end: PointId(1),
                },
                SketchEdge {
                    id: EdgeId(1),
                    start: PointId(1),
                    end: PointId(2),
                },
            ],
            SketchEditOp::FilletCorner {
                edge_a: 0,
                edge_b: 1,
                radius: 2.0,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 1, "one arc");
        assert_eq!(c.created_constraints.len(), 2, "two tangents");
        assert_eq!(c.rebound_edges.len(), 1, "the second edge is rebound");
        assert!(matches!(c.created[0], CreatedEdge::Arc { .. }));
        // The solve over the fillet geometry converges.
        assert!(out.solve.converged);
    }

    /// SKETCH-021 closure over IPC: a linear pattern's seed-linkage travels
    /// the wire as typed `pattern_offset` constraints inside the creation
    /// outcome, so the frontend can replay them onto its document and the
    /// instances answer seed edits through the solve — no side channel.
    #[test]
    fn pattern_linear_over_ipc_links_every_instance_point_to_the_seed() {
        let out = edit_sketch(edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::PatternLinear {
                edges: vec![0],
                count: 3,
                dx: 10.0,
                dy: 0.0,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 2, "two instances");
        // 2 instances × 2 points = 4 links, all typed PatternOffset.
        assert_eq!(c.created_constraints.len(), 4, "one link per point pair");
        assert!(c
            .created_constraints
            .iter()
            .all(|k| matches!(k, SketchConstraint::PatternOffset { .. })));
        // The fresh solve over the LINKED sketch converges with the links
        // already satisfied (instances start exactly at their offsets).
        assert!(out.solve.converged);
        assert!(matches!(
            out.solve.status,
            SketchSolverStatus::UnderConstrained { .. }
        ));
        // The links survive a full serde round trip through the output enum.
        let json = serde_json::to_string(&c.created_constraints).expect("serialize");
        let back: Vec<SketchConstraint> = serde_json::from_str(&json).expect("deserialize");
        assert_eq!(back, c.created_constraints);
    }

    /// A circular pattern's rotation linkage travels the wire the same way.
    #[test]
    fn pattern_circular_over_ipc_carries_rotation_links() {
        let out = edit_sketch(edit_input(
            vec![pt(0, 5.0, 0.0), pt(1, 8.0, 0.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::PatternCircular {
                edges: vec![0],
                count: 2,
                cx: 0.0,
                cy: 0.0,
                angle_deg: 90.0,
            },
        ))
        .expect("edit returns");
        let c = out.creation.expect("a creation");
        assert_eq!(c.created.len(), 1);
        assert_eq!(c.created_constraints.len(), 2, "one instance × 2 points");
        assert!(c
            .created_constraints
            .iter()
            .all(|k| matches!(k, SketchConstraint::PatternRotation { .. })));
        assert!(out.solve.converged);
    }

    /// D1.5 / SKETCH-013 over IPC: a projection relation rides the wire, the
    /// solve derives the projected edge from its source, and an invalidated
    /// relation is a named refusal before any solve runs.
    #[test]
    fn projection_relations_solve_and_refuse_over_ipc() {
        let input = SketchSolveInput {
            points: vec![
                pt(0, 0.0, 0.0),
                pt(1, 10.0, 0.0),
                pt(2, 3.0, 7.0),
                pt(3, 4.0, 9.0),
            ],
            edges: vec![
                zylforge_kernel::sketch::SketchEdge {
                    id: EdgeId(0),
                    start: PointId(0),
                    end: PointId(1),
                },
                zylforge_kernel::sketch::SketchEdge {
                    id: EdgeId(1),
                    start: PointId(2),
                    end: PointId(3),
                },
            ],
            circles: vec![],
            arcs: vec![],
            constraints: vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 10.0, 0.0),
            ],
            projections: vec![zylforge_kernel::sketch::SketchProjection {
                projected: EdgeId(1),
                source: EdgeId(0),
            }],
            max_iterations: 500,
            tolerance: 1e-9,
        };
        let out = solve_sketch(input).expect("the projected sketch solves");
        assert!(out.converged);
        let p2 = out.points.iter().find(|p| p.id == PointId(2)).unwrap();
        assert!(
            (p2.x - 0.0).abs() < 1e-8 && (p2.y - 0.0).abs() < 1e-8,
            "projected start derived onto the source start"
        );
        let p3 = out.points.iter().find(|p| p.id == PointId(3)).unwrap();
        assert!(
            (p3.x - 10.0).abs() < 1e-8 && (p3.y - 0.0).abs() < 1e-8,
            "projected end derived onto the source end"
        );

        // An invalidated relation (source deleted from the wire input) is a
        // NAMED refusal - never a silent rebind.
        let mut bad = SketchSolveInput {
            edges: vec![zylforge_kernel::sketch::SketchEdge {
                id: EdgeId(1),
                start: PointId(2),
                end: PointId(3),
            }],
            ..input_clone(&out)
        };
        bad.points = vec![pt(2, 3.0, 7.0), pt(3, 4.0, 9.0)];
        bad.constraints = vec![];
        bad.projections = vec![zylforge_kernel::sketch::SketchProjection {
            projected: EdgeId(1),
            source: EdgeId(0),
        }];
        let err = solve_sketch(bad).expect_err("must refuse");
        assert!(
            err.contains("SKETCH_PROJECTION_INVALIDATED") && err.contains("edge 0"),
            "the refusal names the missing source: {err}"
        );
    }

    fn input_clone(_out: &crate::commands::sketch::SketchSolveOutput) -> SketchSolveInput {
        SketchSolveInput {
            points: vec![],
            edges: vec![],
            circles: vec![],
            arcs: vec![],
            constraints: vec![],
            projections: vec![],
            max_iterations: 500,
            tolerance: 1e-9,
        }
    }

    /// A REFUSED edit travels the typed rejection channel and names the op.
    #[test]
    fn a_refused_edit_travels_the_typed_rejection_channel() {
        let err = edit_sketch(edit_input(
            vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0)],
            vec![SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            }],
            SketchEditOp::DeleteEntity {
                entity: EntityRef::Point(0),
            },
        ))
        .unwrap_err();
        let rejection = SketchEditRejection::from_error_string(&err).expect("typed rejection");
        assert_eq!(rejection.op, "delete_entity");
        assert_eq!(
            rejection.error,
            SketchEditError::DependentGeometry {
                point: 0,
                referenced_by_edges: vec![0]
            }
        );
        // And an unrelated transport error must NOT parse as a rejection.
        assert!(SketchEditRejection::from_error_string("no shape loaded").is_none());
    }

    // ── Wave D1.3: the status taxonomy and set-level evidence over IPC ──────

    fn plain_input(
        points: Vec<SketchPoint>,
        constraints: Vec<SketchConstraint>,
    ) -> SketchSolveInput {
        SketchSolveInput {
            points,
            edges: vec![],
            circles: vec![],
            arcs: vec![],
            constraints,
            projections: vec![],
            max_iterations: 500,
            tolerance: 1e-6,
        }
    }

    /// All six statuses survive a serde round trip over the wire — the
    /// frontend's status union is only as trustworthy as this boundary.
    #[test]
    fn all_six_solver_statuses_round_trip_through_the_ipc_boundary() {
        let cases = vec![
            SketchSolverStatus::FullyConstrained,
            SketchSolverStatus::UnderConstrained { dof: 4 },
            SketchSolverStatus::OverConstrained,
            SketchSolverStatus::Conflicting,
            SketchSolverStatus::NonConverged,
            SketchSolverStatus::Indeterminate,
        ];
        for status in cases {
            let json = serde_json::to_string(&status).expect("serializes");
            let back: SketchSolverStatus = serde_json::from_str(&json).expect("deserializes");
            assert_eq!(back, status, "round trip failed for {json}");
        }
        assert_eq!(
            serde_json::to_string(&SketchSolverStatus::NonConverged).unwrap(),
            r#"{"status":"non_converged"}"#,
            "the wire tag the frontend maps must stay stable"
        );
        assert_eq!(
            serde_json::to_string(&SketchSolverStatus::Indeterminate).unwrap(),
            r#"{"status":"indeterminate"}"#
        );
    }

    /// The D1.3 evidence fields travel with every solve, populated even on the
    /// happy path (an empty sketch): absence would read as "no evidence".
    #[test]
    fn the_solve_output_always_carries_rank_redundancy_and_set_evidence() {
        let out = solve_sketch(plain_input(
            vec![pt(0, 0.0, 0.0), pt(1, 30.0, 40.0)],
            vec![],
        ))
        .expect("solve returns");
        assert_eq!(out.status, SketchSolverStatus::UnderConstrained { dof: 4 });
        assert_eq!(out.rank, 0);
        assert_eq!(out.redundant_rows, 0);
        assert!(out.unsatisfied_constraints.is_empty());

        let json = serde_json::to_string(&out).expect("serializes");
        for field in ["rank", "redundant_rows", "unsatisfied_constraints"] {
            assert!(
                json.contains(field),
                "{field} must always be present in the wire shape: {json}"
            );
        }
    }

    /// OVER-CONSTRAINED over IPC: a `Distance` between two PINNED points that
    /// the pinned geometry violates is unsatisfiable BY STRUCTURE. Before D1.3
    /// this surfaced as a generic `conflicting`; now the cause is named.
    #[test]
    fn an_unreconcilable_distance_between_pinned_points_is_over_constrained_over_ipc() {
        let out = solve_sketch(plain_input(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 5.0, 0.0),
                SketchConstraint::Distance(PointId(0), PointId(1), 7.0),
            ],
        ))
        .expect("solve returns");
        assert!(!out.converged);
        assert_eq!(out.status, SketchSolverStatus::OverConstrained);
        assert_eq!(out.unsatisfied_constraints, vec![2]);
    }

    /// SOLVER FAILURE is its own state over IPC: exhausted iterations while
    /// still progressing must reach the frontend as `non_converged`, never as
    /// `conflicting` or `over_constrained`.
    #[test]
    fn exhausted_iterations_while_progressing_is_non_converged_over_ipc() {
        let input = SketchSolveInput {
            max_iterations: 1,
            tolerance: 1e-15,
            ..plain_input(
                vec![pt(0, 0.0, 0.0), pt(1, 1000.0, 1000.0)],
                vec![
                    SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                    SketchConstraint::Distance(PointId(0), PointId(1), 50.0),
                ],
            )
        };
        let out = solve_sketch(input).expect("solve returns");
        assert!(!out.converged);
        assert_eq!(out.status, SketchSolverStatus::NonConverged);
    }

    /// NON-FINITE input is `indeterminate` over IPC, never a manufactured
    /// verdict, and the non-computable residual travels as the documented
    /// `-1.0` sentinel rather than a JSON-breaking NaN.
    #[test]
    fn non_finite_geometry_is_indeterminate_over_ipc_with_a_residual_sentinel() {
        let out = solve_sketch(plain_input(
            vec![pt(0, 0.0, 0.0), pt(1, f64::NAN, 0.0)],
            vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0)],
        ))
        .expect("solve returns");
        assert_eq!(out.status, SketchSolverStatus::Indeterminate);
        assert_eq!(
            out.max_residual, -1.0,
            "NaN must become the sentinel, not null"
        );
        let json = serde_json::to_string(&out).expect("serializes");
        assert!(
            !json.contains("NaN"),
            "the wire must never carry a NaN: {json}"
        );
    }

    /// The SKETCH-041 remainder over IPC: the triangle-inequality triple is
    /// pairwise-clean (the probe names no pair) yet jointly impossible, and
    /// the solve reports the unsatisfied SET.
    #[test]
    fn a_set_level_inconsistency_reports_its_unsatisfied_set_over_ipc() {
        let out = solve_sketch(plain_input(
            vec![pt(0, 0.0, 0.0), pt(1, 6.0, 1.0), pt(2, 12.0, 0.0)],
            vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 10.0),
                SketchConstraint::Distance(PointId(1), PointId(2), 10.0),
                SketchConstraint::Distance(PointId(0), PointId(2), 30.0),
            ],
        ))
        .expect("solve returns");
        assert!(!out.converged);
        assert_eq!(out.status, SketchSolverStatus::Conflicting);
        assert!(
            out.conflicts.is_empty(),
            "no PAIR may be blamed for a set-level inconsistency: {:?}",
            out.conflicts
        );
        assert!(
            out.unsatisfied_constraints.len() >= 2,
            "the SET is the evidence: {:?}",
            out.unsatisfied_constraints
        );
    }

    /// REDUNDANT is not CONFLICTING over IPC: a duplicate constraint on a
    /// fully constrained sketch stays converged and fully constrained with
    /// the redundancy VISIBLE in `redundant_rows`.
    #[test]
    fn a_redundant_duplicate_stays_fully_constrained_with_visible_evidence_over_ipc() {
        // Both points pinned + the same distance stated twice: the duplicate
        // is one dependent equation on a converged, fully determined sketch.
        let out = solve_sketch(plain_input(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 5.0, 0.0),
                SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                SketchConstraint::Distance(PointId(1), PointId(0), 5.0),
            ],
        ))
        .expect("solve returns");
        assert!(out.converged);
        assert_eq!(out.status, SketchSolverStatus::FullyConstrained);
        assert_eq!(out.dof, 0);
        assert_eq!(
            out.redundant_rows, 1,
            "the second distance is one dependent equation"
        );
        assert!(
            out.unsatisfied_constraints.is_empty(),
            "nothing is unsatisfied on a consistent redundant solve"
        );
    }
}
