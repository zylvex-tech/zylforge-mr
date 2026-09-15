//! 2D geometric constraint solver for sketch profiles.
//!
//! Solves a system of geometric constraints (horizontal, vertical, coincident,
//! tangent, parallel, perpendicular, distance, equal length, fix point) on a
//! set of 2D points using Newton-Raphson iteration with Levenberg-Marquardt damping.
//!
//! This is the foundation for parametric sketch editing: the user draws rough
//! geometry and applies constraints, and the solver adjusts point positions to
//! satisfy all constraints simultaneously.

use serde::{Deserialize, Serialize};

/// A unique identifier for a point in the sketch.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct PointId(pub usize);

/// A unique identifier for an edge (line segment) in the sketch.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct EdgeId(pub usize);

/// A 2D point in the sketch.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchPoint {
    pub id: PointId,
    pub x: f64,
    pub y: f64,
}

/// A line segment between two points.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchEdge {
    pub id: EdgeId,
    pub start: PointId,
    pub end: PointId,
}

/// A circle defined by center point and a point on the circumference.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchCircle {
    pub id: EdgeId,
    pub center: PointId,
    pub rim_point: PointId,
}

/// Geometric constraints that can be applied to sketch geometry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SketchConstraint {
    /// Point lies on the X axis (y = 0).
    Horizontal(PointId),
    /// Point lies on the Y axis (x = 0).
    Vertical(PointId),
    /// Two points coincide.
    Coincident(PointId, PointId),
    /// Two edges are tangent at their shared endpoint.
    Tangent(EdgeId, EdgeId),
    /// Two edges are parallel.
    Parallel(EdgeId, EdgeId),
    /// Two edges are perpendicular.
    Perpendicular(EdgeId, EdgeId),
    /// Distance between two points is fixed.
    Distance(PointId, PointId, f64),
    /// Two edges have equal length.
    EqualLength(EdgeId, EdgeId),
    /// A point is fixed at specific coordinates.
    FixPoint(PointId, f64, f64),
    /// An edge is horizontal (start and end have same y).
    EdgeHorizontal(EdgeId),
    /// An edge is vertical (start and end have same x).
    EdgeVertical(EdgeId),
    /// Angle between two edges at their shared endpoint, in radians.
    Angle(EdgeId, EdgeId, f64),
    /// A circle/arc edge has a fixed radius.
    Radius(EdgeId, f64),
    /// A circle/arc edge has a fixed diameter.
    Diameter(EdgeId, f64),
}

/// The constraint solver.
pub struct SketchSolver {
    pub points: Vec<SketchPoint>,
    pub edges: Vec<SketchEdge>,
    pub circles: Vec<SketchCircle>,
    pub constraints: Vec<SketchConstraint>,
}

impl SketchSolver {
    pub fn new(
        points: Vec<SketchPoint>,
        edges: Vec<SketchEdge>,
        constraints: Vec<SketchConstraint>,
    ) -> Self {
        Self {
            points,
            edges,
            circles: Vec::new(),
            constraints,
        }
    }

    /// Add a circle to the sketch.
    pub fn add_circle(&mut self, circle: SketchCircle) {
        self.circles.push(circle);
    }

    /// Solve the constraint system using Newton-Raphson with Levenberg-Marquardt damping.
    pub fn solve(&mut self, max_iterations: usize, tolerance: f64) -> SolveResult {
        let n = self.points.len();
        if n == 0 {
            return SolveResult {
                converged: true,
                iterations: 0,
                max_residual: 0.0,
            };
        }

        // Build point id → index map.
        let id_to_idx: std::collections::HashMap<PointId, usize> = self
            .points
            .iter()
            .enumerate()
            .map(|(i, p)| (p.id, i))
            .collect();

        // Build edge id → (start_idx, end_idx) map.
        let edge_map: std::collections::HashMap<EdgeId, (usize, usize)> = self
            .edges
            .iter()
            .filter_map(|e| {
                let si = id_to_idx.get(&e.start)?;
                let ei = id_to_idx.get(&e.end)?;
                Some((e.id, (*si, *ei)))
            })
            .collect();

        let dof = 2 * n; // x, y per point
        let m = self.constraints.len();

        // Levenberg-Marquardt damping factor.
        let mut lambda = 1e-3;
        let lambda_up = 10.0;
        let lambda_down = 10.0;

        // Pack current positions into a flat vector.
        let pack = |points: &[SketchPoint]| -> Vec<f64> {
            let mut v = Vec::with_capacity(2 * points.len());
            for p in points {
                v.push(p.x);
                v.push(p.y);
            }
            v
        };

        let unpack = |points: &mut [SketchPoint], x: &[f64]| {
            for (i, p) in points.iter_mut().enumerate() {
                p.x = x[2 * i];
                p.y = x[2 * i + 1];
            }
        };

        let mut x = pack(&self.points);

        // Check which DOFs are fixed (from FixPoint constraints).
        let mut fixed = vec![false; dof];
        for constraint in &self.constraints {
            if let SketchConstraint::FixPoint(pid, tx, ty) = constraint {
                if let Some(&idx) = id_to_idx.get(pid) {
                    x[2 * idx] = *tx;
                    x[2 * idx + 1] = *ty;
                    fixed[2 * idx] = true;
                    fixed[2 * idx + 1] = true;
                }
            }
        }

        // Build circle id → index map.
        let circle_map: std::collections::HashMap<EdgeId, usize> = self
            .circles
            .iter()
            .enumerate()
            .map(|(i, c)| (c.id, i))
            .collect();

        // Evaluate residuals.
        let eval_residuals = |x: &[f64],
                              points: &mut [SketchPoint],
                              constraints: &[SketchConstraint],
                              circles: &[SketchCircle],
                              id_to_idx: &std::collections::HashMap<PointId, usize>,
                              edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
                              circle_map: &std::collections::HashMap<EdgeId, usize>|
         -> Vec<f64> {
            unpack(points, x);
            constraints
                .iter()
                .map(|c| eval_constraint(c, points, circles, id_to_idx, edge_map, circle_map))
                .collect()
        };

        for _iter in 0..max_iterations {
            unpack(&mut self.points, &x);
            let residuals = eval_residuals(
                &x,
                &mut self.points,
                &self.constraints,
                &self.circles,
                &id_to_idx,
                &edge_map,
                &circle_map,
            );

            let max_residual = residuals.iter().map(|r| r.abs()).fold(0.0f64, f64::max);
            if max_residual < tolerance {
                return SolveResult {
                    converged: true,
                    iterations: _iter + 1,
                    max_residual,
                };
            }

            // Compute cost.
            let cost: f64 = residuals.iter().map(|r| r * r).sum();

            // Build Jacobian via finite differences.
            let epsilon = 1e-7;
            let mut jacobian = vec![vec![0.0f64; dof]; m];

            for j in 0..dof {
                if fixed[j] {
                    continue;
                }
                let saved = x[j];
                x[j] += epsilon;
                unpack(&mut self.points, &x);
                for (i, constraint) in self.constraints.iter().enumerate() {
                    let r_perturbed = eval_constraint(
                        constraint,
                        &mut self.points,
                        &self.circles,
                        &id_to_idx,
                        &edge_map,
                        &circle_map,
                    );
                    jacobian[i][j] = (r_perturbed - residuals[i]) / epsilon;
                }
                x[j] = saved;
            }

            // Compute J^T J and J^T r.
            let mut jtj = vec![vec![0.0f64; dof]; dof];
            let mut jtr = vec![0.0f64; dof];

            for j in 0..dof {
                if fixed[j] {
                    continue;
                }
                for i in 0..m {
                    jtr[j] += jacobian[i][j] * residuals[i];
                }
                for k in 0..dof {
                    if fixed[k] {
                        continue;
                    }
                    for i in 0..m {
                        jtj[j][k] += jacobian[i][j] * jacobian[i][k];
                    }
                }
            }

            // Solve (J^T J + λ diag(J^T J)) Δ = -J^T r
            // Using simple per-coordinate update since dof is small.
            let mut delta = vec![0.0f64; dof];
            for j in 0..dof {
                if fixed[j] {
                    continue;
                }
                let a_jj = jtj[j][j];
                let damping = lambda * a_jj.max(1e-10);
                delta[j] = -jtr[j] / (a_jj + damping);
            }

            // Try the step.
            let x_new: Vec<f64> = x.iter().zip(delta.iter()).map(|(a, b)| a + b).collect();
            unpack(&mut self.points, &x_new);
            let new_residuals = eval_residuals(
                &x_new,
                &mut self.points,
                &self.constraints,
                &self.circles,
                &id_to_idx,
                &edge_map,
                &circle_map,
            );
            let new_cost: f64 = new_residuals.iter().map(|r| r * r).sum();

            if new_cost < cost {
                // Accept step, decrease damping.
                x = x_new;
                lambda /= lambda_down;
                if lambda < 1e-12 {
                    lambda = 1e-12;
                }
            } else {
                // Reject step, increase damping.
                lambda *= lambda_up;
                if lambda > 1e12 {
                    lambda = 1e12;
                }
                // Restore positions.
                unpack(&mut self.points, &x);
            }
        }

        unpack(&mut self.points, &x);
        let residuals = eval_residuals(
            &x,
            &mut self.points,
            &self.constraints,
            &self.circles,
            &id_to_idx,
            &edge_map,
            &circle_map,
        );
        let max_residual = residuals.iter().map(|r| r.abs()).fold(0.0f64, f64::max);

        SolveResult {
            converged: max_residual < tolerance,
            iterations: max_iterations,
            max_residual,
        }
    }
}

/// Evaluate a single constraint, returning the residual (should be 0 when satisfied).
fn eval_constraint(
    constraint: &SketchConstraint,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    match constraint {
        SketchConstraint::Horizontal(pid) => {
            if let Some(&idx) = id_to_idx.get(pid) {
                points[idx].y
            } else {
                0.0
            }
        }
        SketchConstraint::Vertical(pid) => {
            if let Some(&idx) = id_to_idx.get(pid) {
                points[idx].x
            } else {
                0.0
            }
        }
        SketchConstraint::Coincident(pa, pb) => {
            if let (Some(&ia), Some(&ib)) = (id_to_idx.get(pa), id_to_idx.get(pb)) {
                let dx = points[ib].x - points[ia].x;
                let dy = points[ib].y - points[ia].y;
                // Use the larger component for better gradient.
                if dx.abs() > dy.abs() {
                    dx
                } else {
                    dy
                }
            } else {
                0.0
            }
        }
        SketchConstraint::Distance(pa, pb, target) => {
            if let (Some(&ia), Some(&ib)) = (id_to_idx.get(pa), id_to_idx.get(pb)) {
                let dx = points[ib].x - points[ia].x;
                let dy = points[ib].y - points[ia].y;
                (dx * dx + dy * dy).sqrt() - target
            } else {
                0.0
            }
        }
        SketchConstraint::FixPoint(_pid, _tx, _ty) => {
            // Handled by freezing DOFs, residual is 0.
            0.0
        }
        SketchConstraint::EdgeHorizontal(eid) => {
            if let Some(&(si, ei)) = edge_map.get(eid) {
                points[ei].y - points[si].y
            } else {
                0.0
            }
        }
        SketchConstraint::EdgeVertical(eid) => {
            if let Some(&(si, ei)) = edge_map.get(eid) {
                points[ei].x - points[si].x
            } else {
                0.0
            }
        }
        SketchConstraint::Parallel(ea, eb) => {
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) = (edge_map.get(ea), edge_map.get(eb))
            {
                let ax = points[ea_idx].x - points[sa].x;
                let ay = points[ea_idx].y - points[sa].y;
                let bx = points[eb_idx].x - points[sb].x;
                let by = points[eb_idx].y - points[sb].y;
                // Cross product = 0 for parallel vectors.
                ax * by - ay * bx
            } else {
                0.0
            }
        }
        SketchConstraint::Perpendicular(ea, eb) => {
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) = (edge_map.get(ea), edge_map.get(eb))
            {
                let ax = points[ea_idx].x - points[sa].x;
                let ay = points[ea_idx].y - points[sa].y;
                let bx = points[eb_idx].x - points[sb].x;
                let by = points[eb_idx].y - points[sb].y;
                // Dot product = 0 for perpendicular vectors.
                ax * bx + ay * by
            } else {
                0.0
            }
        }
        SketchConstraint::EqualLength(ea, eb) => {
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) = (edge_map.get(ea), edge_map.get(eb))
            {
                let ax = points[ea_idx].x - points[sa].x;
                let ay = points[ea_idx].y - points[sa].y;
                let bx = points[eb_idx].x - points[sb].x;
                let by = points[eb_idx].y - points[sb].y;
                let la = (ax * ax + ay * ay).sqrt();
                let lb = (bx * bx + by * by).sqrt();
                la - lb
            } else {
                0.0
            }
        }
        SketchConstraint::Tangent(ea, eb) => {
            // Simplified: treat tangent as parallel at shared endpoint.
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) = (edge_map.get(ea), edge_map.get(eb))
            {
                let ax = points[ea_idx].x - points[sa].x;
                let ay = points[ea_idx].y - points[sa].y;
                let bx = points[eb_idx].x - points[sb].x;
                let by = points[eb_idx].y - points[sb].y;
                ax * by - ay * bx
            } else {
                0.0
            }
        }
        SketchConstraint::Angle(ea, eb, target_angle) => {
            // Angle between two edges via atan2 of cross and dot products.
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) = (edge_map.get(ea), edge_map.get(eb))
            {
                let ax = points[ea_idx].x - points[sa].x;
                let ay = points[ea_idx].y - points[sa].y;
                let bx = points[eb_idx].x - points[sb].x;
                let by = points[eb_idx].y - points[sb].y;
                let cross = ax * by - ay * bx;
                let dot = ax * bx + ay * by;
                let angle = cross.atan2(dot);
                angle - target_angle
            } else {
                0.0
            }
        }
        SketchConstraint::Radius(circle_id, target_radius) => {
            if let Some(&ci) = circle_map.get(circle_id) {
                let circle = &circles[ci];
                if let (Some(&center_idx), Some(&rim_idx)) = (
                    id_to_idx.get(&circle.center),
                    id_to_idx.get(&circle.rim_point),
                ) {
                    let dx = points[rim_idx].x - points[center_idx].x;
                    let dy = points[rim_idx].y - points[center_idx].y;
                    let current_radius = (dx * dx + dy * dy).sqrt();
                    current_radius - target_radius
                } else {
                    0.0
                }
            } else {
                0.0
            }
        }
        SketchConstraint::Diameter(circle_id, target_diameter) => {
            if let Some(&ci) = circle_map.get(circle_id) {
                let circle = &circles[ci];
                if let (Some(&center_idx), Some(&rim_idx)) = (
                    id_to_idx.get(&circle.center),
                    id_to_idx.get(&circle.rim_point),
                ) {
                    let dx = points[rim_idx].x - points[center_idx].x;
                    let dy = points[rim_idx].y - points[center_idx].y;
                    let current_diameter = 2.0 * (dx * dx + dy * dy).sqrt();
                    current_diameter - target_diameter
                } else {
                    0.0
                }
            } else {
                0.0
            }
        }
    }
}

/// Result of solving a sketch.
#[derive(Debug, Clone)]
pub struct SolveResult {
    pub converged: bool,
    pub iterations: usize,
    pub max_residual: f64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_constrain_rectangle() {
        // A rectangle: 4 points, 4 edges.
        let points = vec![
            SketchPoint {
                id: PointId(0),
                x: 0.0,
                y: 0.0,
            },
            SketchPoint {
                id: PointId(1),
                x: 10.5,
                y: 0.3,
            },
            SketchPoint {
                id: PointId(2),
                x: 10.2,
                y: 5.7,
            },
            SketchPoint {
                id: PointId(3),
                x: -0.1,
                y: 5.2,
            },
        ];
        let edges = vec![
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
            SketchEdge {
                id: EdgeId(2),
                start: PointId(2),
                end: PointId(3),
            },
            SketchEdge {
                id: EdgeId(3),
                start: PointId(3),
                end: PointId(0),
            },
        ];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(1), 10.0, 0.0),
            SketchConstraint::FixPoint(PointId(3), 0.0, 5.0),
            SketchConstraint::EdgeHorizontal(EdgeId(0)),
            SketchConstraint::EdgeVertical(EdgeId(1)),
            SketchConstraint::EdgeHorizontal(EdgeId(2)),
            SketchConstraint::EdgeVertical(EdgeId(3)),
        ];

        let mut solver = SketchSolver::new(points, edges, constraints);
        let result = solver.solve(500, 1e-4);
        assert!(
            result.converged,
            "Rectangle constraints should converge: residual={}",
            result.max_residual
        );

        // Verify bottom edge is horizontal.
        assert!(
            (solver.points[0].y - solver.points[1].y).abs() < 0.1,
            "Bottom edge should be horizontal"
        );
        // Verify right edge is vertical.
        assert!(
            (solver.points[1].x - solver.points[2].x).abs() < 0.1,
            "Right edge should be vertical"
        );
    }

    #[test]
    fn test_distance_constraint() {
        let points = vec![
            SketchPoint {
                id: PointId(0),
                x: 0.0,
                y: 0.0,
            },
            SketchPoint {
                id: PointId(1),
                x: 200.0,
                y: 0.0,
            },
        ];
        let edges = vec![];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::Distance(PointId(0), PointId(1), 50.0),
        ];

        let mut solver = SketchSolver::new(points, edges, constraints);
        let result = solver.solve(200, 1e-6);
        assert!(result.converged);

        let dx = solver.points[1].x - solver.points[0].x;
        let dy = solver.points[1].y - solver.points[0].y;
        let dist = (dx * dx + dy * dy).sqrt();
        assert!(
            (dist - 50.0).abs() < 0.1,
            "Distance should be ≈50, got {dist}"
        );
    }

    #[test]
    fn test_circle_radius_constraint() {
        // Center at (0,0), rim at (100,0) → radius = 100.
        // Constrain radius to 50 → rim should move to (50,0).
        let points = vec![
            SketchPoint {
                id: PointId(0),
                x: 0.0,
                y: 0.0,
            },
            SketchPoint {
                id: PointId(1),
                x: 100.0,
                y: 0.0,
            },
        ];
        let edges = vec![];
        let circles = vec![SketchCircle {
            id: EdgeId(0),
            center: PointId(0),
            rim_point: PointId(1),
        }];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::Radius(EdgeId(0), 50.0),
        ];

        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.circles = circles;
        let result = solver.solve(200, 1e-6);
        assert!(
            result.converged,
            "Circle radius constraint should converge: residual={}",
            result.max_residual
        );

        let dx = solver.points[1].x - solver.points[0].x;
        let dy = solver.points[1].y - solver.points[0].y;
        let radius = (dx * dx + dy * dy).sqrt();
        assert!(
            (radius - 50.0).abs() < 0.1,
            "Radius should be ≈50, got {radius}"
        );
    }

    #[test]
    fn test_circle_diameter_constraint() {
        // Center at (5,5), rim at (105,5) → diameter = 200.
        // Constrain diameter to 80 → rim should move to (45,5).
        let points = vec![
            SketchPoint {
                id: PointId(0),
                x: 5.0,
                y: 5.0,
            },
            SketchPoint {
                id: PointId(1),
                x: 105.0,
                y: 5.0,
            },
        ];
        let edges = vec![];
        let circles = vec![SketchCircle {
            id: EdgeId(0),
            center: PointId(0),
            rim_point: PointId(1),
        }];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 5.0, 5.0),
            SketchConstraint::Diameter(EdgeId(0), 80.0),
        ];

        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.circles = circles;
        let result = solver.solve(200, 1e-6);
        assert!(
            result.converged,
            "Circle diameter constraint should converge: residual={}",
            result.max_residual
        );

        let dx = solver.points[1].x - solver.points[0].x;
        let dy = solver.points[1].y - solver.points[0].y;
        let diameter = 2.0 * (dx * dx + dy * dy).sqrt();
        assert!(
            (diameter - 80.0).abs() < 0.1,
            "Diameter should be ≈80, got {diameter}"
        );
    }

    #[test]
    fn test_parallel_edges() {
        let points = vec![
            SketchPoint {
                id: PointId(0),
                x: 0.0,
                y: 0.0,
            },
            SketchPoint {
                id: PointId(1),
                x: 10.0,
                y: 0.0,
            },
            SketchPoint {
                id: PointId(2),
                x: 0.0,
                y: 10.0,
            },
            SketchPoint {
                id: PointId(3),
                x: 10.0,
                y: 12.0,
            },
        ];
        let edges = vec![
            SketchEdge {
                id: EdgeId(0),
                start: PointId(0),
                end: PointId(1),
            },
            SketchEdge {
                id: EdgeId(1),
                start: PointId(2),
                end: PointId(3),
            },
        ];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(1), 10.0, 0.0),
            SketchConstraint::FixPoint(PointId(2), 0.0, 10.0),
            SketchConstraint::Parallel(EdgeId(0), EdgeId(1)),
        ];

        let mut solver = SketchSolver::new(points, edges, constraints);
        let result = solver.solve(200, 1e-6);
        assert!(result.converged);

        // After solving, edge 1 should be parallel to edge 0 (both horizontal).
        let dy = solver.points[3].y - solver.points[2].y;
        assert!(
            dy.abs() < 0.1,
            "Edge 1 should be horizontal (parallel to edge 0), dy={dy}"
        );
    }
}
