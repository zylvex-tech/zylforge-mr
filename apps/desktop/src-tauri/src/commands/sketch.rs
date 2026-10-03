use serde::{Deserialize, Serialize};
use zylforge_kernel::sketch::{
    SketchArc, SketchCircle, SketchConstraint, SketchEdge, SketchPoint, SketchSolver,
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
    pub max_residual: f64,
    /// Remaining degrees of freedom at the solution (Jacobian rank evidence).
    pub dof: i64,
    /// Solver-state classification: under/fully/over-constrained or conflicting.
    pub status: SketchSolverStatus,
    /// Updated point positions after solving (same order as input).
    pub points: Vec<SketchPoint>,
}

/// Mirrors the kernel's `SolverStatus` for IPC. Internally tagged so the JSON
/// the frontend reads is `{ "status": "under_constrained", "dof": 3 }`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum SketchSolverStatus {
    FullyConstrained,
    UnderConstrained { dof: i64 },
    OverConstrained,
    Conflicting,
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

    let result = solver.solve(input.max_iterations, input.tolerance);

    Ok(SketchSolveOutput {
        converged: result.converged,
        iterations: result.iterations,
        max_residual: result.max_residual,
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
        },
        points: solver.points,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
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
}
