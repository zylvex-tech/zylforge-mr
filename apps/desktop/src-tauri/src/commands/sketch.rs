use serde::{Deserialize, Serialize};
use zylforge_kernel::sketch::{SketchConstraint, SketchEdge, SketchPoint, SketchSolver};

/// Input for the sketch_solve IPC command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchSolveInput {
    pub points: Vec<SketchPoint>,
    pub edges: Vec<SketchEdge>,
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
    pub points: Vec<SketchPoint>,
}

/// Solve a sketch constraint system and return converged point positions.
pub fn solve_sketch(input: SketchSolveInput) -> Result<SketchSolveOutput, String> {
    let mut solver = SketchSolver::new(
        input.points,
        input.edges,
        input.constraints,
    );

    let result = solver.solve(input.max_iterations, input.tolerance);

    Ok(SketchSolveOutput {
        converged: result.converged,
        iterations: result.iterations,
        max_residual: result.max_residual,
        points: solver.points,
    })
}
