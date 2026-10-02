use serde::{Deserialize, Serialize};
use zylforge_kernel::sketch::{
    SketchCircle, SketchConstraint, SketchEdge, SketchPoint, SketchSolver,
};

/// Input for the sketch_solve IPC command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchSolveInput {
    pub points: Vec<SketchPoint>,
    pub edges: Vec<SketchEdge>,
    #[serde(default)]
    pub circles: Vec<SketchCircle>,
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
