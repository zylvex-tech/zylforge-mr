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
    /// Two edges are tangent. Geometry-aware: line↔line is smooth continuation
    /// (parallel at the shared endpoint), line↔circle enforces the true
    /// geometric tangent (distance from the circle centre to the infinite line
    /// equals the radius), and circle↔circle enforces the EXTERNAL tangent
    /// (distance between centres equals r1 + r2). Internal circle tangency has
    /// its own variant, [`SketchConstraint::InternalTangent`], because one
    /// variant cannot encode both contact modes unambiguously.
    Tangent(EdgeId, EdgeId),
    /// Two circles are INTERNALLY tangent: distance between centres equals
    /// |r1 − r2| (one circle inside the other, touching). Separate from
    /// [`SketchConstraint::Tangent`] so the contact mode is typed, not guessed.
    InternalTangent(EdgeId, EdgeId),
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
                dof: 0,
                status: SolverStatus::FullyConstrained,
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
                let (rank, free) = self.jacobian_rank(
                    &x,
                    &residuals,
                    &fixed,
                    &id_to_idx,
                    &edge_map,
                    &circle_map,
                );
                let dof = (free as i64 - rank as i64).max(0);
                let status = if dof == 0 {
                    SolverStatus::FullyConstrained
                } else {
                    SolverStatus::UnderConstrained { dof }
                };
                return SolveResult {
                    converged: true,
                    iterations: _iter + 1,
                    max_residual,
                    dof,
                    status,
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

            // Solve the FULL Levenberg–Marquardt system
            //   (JᵀJ + λ·diag(JᵀJ)) Δ = −Jᵀr
            // with Gaussian elimination. A per-coordinate (diagonal) update is
            // NOT enough: when two variables drive the same residual — a
            // circle's two radii under one tangent constraint, for instance —
            // ignoring the cross-terms doubles every step, the accepted steps
            // oscillate around the solution, and convergence decays to a crawl.
            // A direction whose curvature sits at the finite-difference noise
            // floor gets NO step: its "gradient" is numerical noise, and an
            // undamped step there walks the solution arbitrarily far.
            let diag_max = (0..dof)
                .filter(|&j| !fixed[j])
                .map(|j| jtj[j][j])
                .fold(0.0f64, f64::max);
            let mut a_mat = jtj;
            let mut b = jtr;
            // The system is A·Δ = −Jᵀr: negate the RHS before solving.
            for v in b.iter_mut() {
                *v = -*v;
            }
            for j in 0..dof {
                if fixed[j] {
                    // Pin fixed DOFs to a zero step: identity row/col.
                    for k in 0..dof {
                        a_mat[j][k] = 0.0;
                        a_mat[k][j] = 0.0;
                    }
                    a_mat[j][j] = 1.0;
                    b[j] = 0.0;
                    continue;
                }
                let a_jj = a_mat[j][j];
                if a_jj <= diag_max * 1e-12 {
                    // Flat direction: no step (noise-floor guard).
                    for k in 0..dof {
                        a_mat[j][k] = 0.0;
                        a_mat[k][j] = 0.0;
                    }
                    a_mat[j][j] = 1.0;
                    b[j] = 0.0;
                    continue;
                }
                a_mat[j][j] = a_jj + lambda * a_jj;
            }
            let delta = solve_dense(&mut a_mat, &mut b);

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
        let converged = max_residual < tolerance;

        let (rank, free) =
            self.jacobian_rank(&x, &residuals, &fixed, &id_to_idx, &edge_map, &circle_map);
        let status = if converged {
            let dof = (free as i64 - rank as i64).max(0);
            if dof == 0 {
                SolverStatus::FullyConstrained
            } else {
                SolverStatus::UnderConstrained { dof }
            }
        } else if rank > free {
            SolverStatus::OverConstrained
        } else {
            SolverStatus::Conflicting
        };

        SolveResult {
            converged,
            iterations: max_iterations,
            max_residual,
            dof: (free as i64 - rank as i64).max(0),
            status,
        }
    }

    /// Rank of the constraint Jacobian at `x`, by Gaussian elimination with a
    /// relative pivot tolerance, over the SAME finite-difference Jacobian the
    /// Newton steps are built from. Returns `(rank, free_variables)` where
    /// `free_variables` excludes the DOFs pinned by FixPoint constraints.
    ///
    /// This is the "fully constrained from solver evidence" half of the Wave-B
    /// sketch gate: the number displayed comes from the rank of the actual
    /// linearised system, so redundant constraints (two constraints imposing
    /// the same equation) reduce the rank and keep the DOF honest instead of
    /// pretending each constraint removes a degree of freedom.
    fn jacobian_rank(
        &self,
        x: &[f64],
        residuals: &[f64],
        fixed: &[bool],
        id_to_idx: &std::collections::HashMap<PointId, usize>,
        edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
        circle_map: &std::collections::HashMap<EdgeId, usize>,
    ) -> (usize, usize) {
        let dof = 2 * self.points.len();
        let free: usize = fixed.iter().filter(|f| !**f).count();
        if self.constraints.is_empty() || free == 0 {
            return (0, free);
        }
        let epsilon = 1e-7;
        let mut jacobian = vec![vec![0.0f64; dof]; self.constraints.len()];
        for j in 0..dof {
            if fixed[j] {
                continue;
            }
            let saved = x[j];
            let mut x_perturbed = x.to_vec();
            x_perturbed[j] = saved + epsilon;
            let mut points_perturbed = self.points.clone();
            for (i, p) in points_perturbed.iter_mut().enumerate() {
                p.x = x_perturbed[2 * i];
                p.y = x_perturbed[2 * i + 1];
            }
            for (i, constraint) in self.constraints.iter().enumerate() {
                let r_perturbed = eval_constraint(
                    constraint,
                    &points_perturbed,
                    &self.circles,
                    id_to_idx,
                    edge_map,
                    circle_map,
                );
                jacobian[i][j] = (r_perturbed - residuals[i]) / epsilon;
            }
        }
        // Drop fixed columns so pinned DOFs cannot inflate the rank.
        let mut rows: Vec<Vec<f64>> = jacobian
            .into_iter()
            .map(|row| {
                row.into_iter()
                    .enumerate()
                    .filter(|(j, _)| !fixed[*j])
                    .map(|(_, v)| v)
                    .collect()
            })
            .collect();
        // Scale tolerance to the matrix so unit changes in constraint scaling
        // cannot fake rank: a pivot counts while it exceeds the finite-
        // difference noise floor (the same eps used to build J). Rows that are
        // analytically dependent — e.g. a tangent and the distance constraint
        // imposing the same centre distance — differ only by FD noise (~eps),
        // so the tolerance must sit ABOVE that noise to count them once.
        let scale = rows
            .iter()
            .flat_map(|r| r.iter().map(|v| v.abs()))
            .fold(0.0f64, f64::max)
            .max(1.0);
        let tol = scale * 1e-7 * (rows.len().max(1) as f64).sqrt();
        let cols = free;
        let mut rank = 0usize;
        for col in 0..cols {
            let pivot = (rank..rows.len()).find(|&r| rows[r][col].abs() > tol);
            let Some(pivot_row) = pivot else { continue };
            rows.swap(rank, pivot_row);
            let inv = 1.0 / rows[rank][col];
            for r in (rank + 1)..rows.len() {
                let factor = rows[r][col] * inv;
                if factor != 0.0 {
                    for c in col..cols {
                        rows[r][c] -= factor * rows[rank][c];
                    }
                }
            }
            rank += 1;
            if rank == rows.len() {
                break;
            }
        }
        (rank, free)
    }
}

/// Radius and centre-point index of a circle edge, or `None` if the edge is a
/// line or its points are dangling.
fn circle_geometry(
    eid: EdgeId,
    circles: &[SketchCircle],
    points: &[SketchPoint],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
) -> Option<(usize, f64)> {
    let &ci = circle_map.get(&eid)?;
    let circle = circles.get(ci)?;
    let center_idx = *id_to_idx.get(&circle.center)?;
    let rim_idx = *id_to_idx.get(&circle.rim_point)?;
    let dx = points[rim_idx].x - points[center_idx].x;
    let dy = points[rim_idx].y - points[center_idx].y;
    Some((center_idx, (dx * dx + dy * dy).sqrt()))
}

/// Distance from point `p` to the infinite line through `a`→`b`, plus whether
/// the line is degenerate (zero length). A degenerate line's limit is the
/// point distance from `a` — the tangent degrades to point-on-circle instead
/// of producing a NaN.
fn point_line_distance(px: f64, py: f64, ax: f64, ay: f64, bx: f64, by: f64) -> (f64, bool) {
    let ex = bx - ax;
    let ey = by - ay;
    let len = (ex * ex + ey * ey).sqrt();
    if len < 1e-12 {
        let dx = px - ax;
        let dy = py - ay;
        ((dx * dx + dy * dy).sqrt(), true)
    } else {
        // |(b−a) × (p−a)| / |b−a|: distance to the INFINITE line, which is the
        // tangent condition — contact may land anywhere along the line.
        let cross = ex * (py - ay) - ey * (px - ax);
        (cross.abs() / len, false)
    }
}

/// The true tangent residual for two edges, by geometry:
/// * line ↔ line — parallelism (smooth continuation at a shared endpoint)
/// * line ↔ circle (either order) — distance from the circle centre to the
///   infinite line equals the radius
/// * circle ↔ circle — EXTERNAL tangent: distance between centres equals
///   r1 + r2 (internal tangency is [`SketchConstraint::InternalTangent`])
fn tangent_residual(
    ea: EdgeId,
    eb: EdgeId,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    let ca = circle_geometry(ea, circles, points, id_to_idx, circle_map);
    let cb = circle_geometry(eb, circles, points, id_to_idx, circle_map);
    match (ca, cb) {
        (Some((a_center, a_r)), Some((b_center, b_r))) => {
            let dx = points[b_center].x - points[a_center].x;
            let dy = points[b_center].y - points[a_center].y;
            let d = (dx * dx + dy * dy).sqrt();
            // EXTERNAL contact. Coincident centres with equal radii make the
            // residual identically zero for the internal form only; the
            // external form stays honest and unsatisfiable there.
            d - (a_r + b_r)
        }
        (Some((center, r)), None) | (None, Some((center, r))) => {
            // Exactly one is a circle: the other must be a line.
            let line = edge_map.get(&if ca.is_some() { eb } else { ea });
            let Some(&(sa, ea_idx)) = line else { return 0.0 };
            let (distance, _degenerate) = point_line_distance(
                points[center].x,
                points[center].y,
                points[sa].x,
                points[sa].y,
                points[ea_idx].x,
                points[ea_idx].y,
            );
            distance - r
        }
        (None, None) => {
            // line ↔ line: smooth continuation — parallel at the shared endpoint.
            if let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) =
                (edge_map.get(&ea), edge_map.get(&eb))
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
    }
}

/// INTERNAL circle↔circle tangency: distance between centres equals |r1 − r2|.
/// Line involvement is a category error for this variant; a dangling reference
/// contributes nothing, matching the other constraint arms.
fn internal_tangent_residual(
    ea: EdgeId,
    eb: EdgeId,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    let _ = edge_map;
    let (Some((a_center, a_r)), Some((b_center, b_r))) = (
        circle_geometry(ea, circles, points, id_to_idx, circle_map),
        circle_geometry(eb, circles, points, id_to_idx, circle_map),
    ) else {
        return 0.0;
    };
    let dx = points[b_center].x - points[a_center].x;
    let dy = points[b_center].y - points[a_center].y;
    let d = (dx * dx + dy * dy).sqrt();
    d - (a_r - b_r).abs()
}

/// Solve a small dense linear system `A·Δ = b` in place by Gaussian
/// elimination with partial pivoting. Sketch systems are tiny (2 variables per
/// point), so O(n³) here is negligible next to the finite-difference Jacobian.
/// A singular row leaves Δ=0 for that variable — the step simply ignores a
/// direction the damped system cannot resolve this iteration.
fn solve_dense(a: &mut [Vec<f64>], b: &mut [f64]) -> Vec<f64> {
    let n = b.len();
    let mut delta = vec![0.0f64; n];
    for col in 0..n {
        // Partial pivot: the largest |value| in this column at/below the diagonal.
        let pivot = (col..n).fold(col, |best, r| if a[r][col].abs() > a[best][col].abs() { r } else { best });
        if a[pivot][col].abs() < 1e-14 {
            continue; // singular direction: leave delta[col] = 0
        }
        a.swap(col, pivot);
        b.swap(col, pivot);
        let inv = 1.0 / a[col][col];
        for r in (col + 1)..n {
            let factor = a[r][col] * inv;
            if factor != 0.0 {
                for c in col..n {
                    a[r][c] -= factor * a[col][c];
                }
                b[r] -= factor * b[col];
            }
        }
    }
    // Back-substitution.
    for row in (0..n).rev() {
        if a[row][row].abs() < 1e-14 {
            continue;
        }
        let mut acc = b[row];
        for c in (row + 1)..n {
            acc -= a[row][c] * delta[c];
        }
        delta[row] = acc / a[row][row];
    }
    delta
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
            tangent_residual(*ea, *eb, points, circles, id_to_idx, edge_map, circle_map)
        }
        SketchConstraint::InternalTangent(ea, eb) => {
            internal_tangent_residual(*ea, *eb, points, circles, id_to_idx, edge_map, circle_map)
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
    /// Remaining degrees of freedom at the solution: free variables minus the
    /// rank of the constraint Jacobian evaluated there. This is solver
    /// EVIDENCE — a numeric rank over the same finite-difference Jacobian the
    /// Newton steps use — not a count of constraint types.
    pub dof: i64,
    /// Solver-state classification derived from `converged`, `max_residual`
    /// and the Jacobian rank. See [`SolverStatus`].
    pub status: SolverStatus,
}

/// The solver's state at the end of a solve, derived from numeric evidence:
/// whether the residual was driven to tolerance, and what the Jacobian rank
/// says about how many independent equations the constraint set contributes
/// relative to the free variables.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SolverStatus {
    /// Residual satisfied and the Jacobian has full column rank over the free
    /// variables: nothing left to move.
    FullyConstrained,
    /// Residual satisfied but the Jacobian rank leaves DOF to move.
    UnderConstrained { dof: i64 },
    /// The Jacobian contributes MORE independent equations than there are free
    /// variables — the system is over-determined. If it also failed to converge,
    /// the constraints genuinely fight each other.
    OverConstrained,
    /// Not converged with at most full-rank equations: the constraints are
    /// individually well-formed but cannot be satisfied simultaneously
    /// (e.g. two distances that contradict each other).
    Conflicting,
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

    // ── Solver diagnostics: DOF from Jacobian rank, not constraint counting ──

    fn pt(id: usize, x: f64, y: f64) -> SketchPoint {
        SketchPoint {
            id: PointId(id),
            x,
            y,
        }
    }

    fn edge(id: usize, start: usize, end: usize) -> SketchEdge {
        SketchEdge {
            id: EdgeId(id),
            start: PointId(start),
            end: PointId(end),
        }
    }

    /// A free point with no constraints has 2 DOF — solver evidence, because
    /// with zero constraints the Jacobian is empty and the rank is zero.
    #[test]
    fn diagnostics_reports_dof_for_an_unconstrained_point() {
        let mut solver = SketchSolver::new(vec![pt(0, 1.0, 2.0)], vec![], vec![]);
        let result = solver.solve(10, 1e-6);
        assert!(result.converged);
        assert_eq!(result.dof, 2);
        assert_eq!(result.status, SolverStatus::UnderConstrained { dof: 2 });
    }

    /// A point pinned by FixPoint and nothing else is fully constrained: the
    /// pinned columns are excluded from the rank, and nothing can move.
    #[test]
    fn diagnostics_reports_fully_constrained_for_a_pinned_point() {
        let solver = SketchSolver::new(
            vec![pt(0, 1.0, 2.0)],
            vec![],
            vec![SketchConstraint::FixPoint(PointId(0), 3.0, 4.0)],
        );
        let mut solver = solver;
        let result = solver.solve(50, 1e-6);
        assert!(result.converged);
        assert_eq!(result.status, SolverStatus::FullyConstrained);
        assert_eq!(result.dof, 0);
        assert_eq!(solver.points[0].x, 3.0);
        assert_eq!(solver.points[0].y, 4.0);
    }

    /// REDUNDANCY honesty: two EdgeHorizontal constraints on the SAME edge are
    /// one equation, not two. Constraint counting would report DOF 3 for this
    /// 2-point edge (4 variables − 2 constraints); the Jacobian rank reports
    /// the true remaining freedom of 3.
    #[test]
    fn diagnostics_counts_redundant_constraints_once() {
        let mut solver = SketchSolver::new(
            vec![pt(0, 0.0, 1.0), pt(1, 5.0, 1.0)],
            vec![edge(0, 0, 1)],
            vec![
                SketchConstraint::EdgeHorizontal(EdgeId(0)),
                SketchConstraint::EdgeHorizontal(EdgeId(0)),
            ],
        );
        let result = solver.solve(200, 1e-6);
        assert!(result.converged);
        assert_eq!(
            result.status,
            SolverStatus::UnderConstrained { dof: 3 },
            "a duplicated horizontal constraint removes ONE degree of freedom, not two"
        );
    }

    /// Two Distance constraints on the same point pair with different targets
    /// can never both be satisfied: the solver must report CONFLICTING, not a
    /// converged state and not over-constrained (2 equations, 4 variables).
    #[test]
    fn diagnostics_reports_conflicting_for_impossible_distances() {
        let mut solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![],
            vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 10.0),
                SketchConstraint::Distance(PointId(0), PointId(1), 3.0),
            ],
        );
        let result = solver.solve(500, 1e-6);
        assert!(!result.converged, "contradictory distances cannot converge");
        assert_eq!(result.status, SolverStatus::Conflicting);
    }

    /// A fully constrained rectangle: 4 points pinned/reduced by H/V edges and
    /// FixPoints report FullyConstrained with zero DOF — the same geometry as
    /// test_constrain_rectangle, now asserting the STATUS comes from rank
    /// evidence (7 constraints, but 4 of the 8 variables are pinned by
    /// FixPoints and the H/V equations leave nothing free).
    #[test]
    fn diagnostics_reports_fully_constrained_for_the_pinned_rectangle() {
        let points = vec![
            pt(0, 0.0, 0.0),
            pt(1, 10.5, 0.3),
            pt(2, 10.2, 5.7),
            pt(3, -0.1, 5.2),
        ];
        let edges = vec![edge(0, 0, 1), edge(1, 1, 2), edge(2, 2, 3), edge(3, 3, 0)];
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
        let result = solver.solve(500, 1e-6);
        assert!(result.converged);
        assert_eq!(result.dof, 0, "the pinned rectangle has nothing left to move");
        assert_eq!(result.status, SolverStatus::FullyConstrained);
    }

    // ── True tangent semantics (Wave B reconciliation) ──────────────────────

    /// A circle whose centre is `PointId(base)` and rim `PointId(base + 1)`.
    /// The radius is simply the centre→rim distance — the rim point IS the
    /// radius variable.
    fn circle(
        id: usize,
        base: usize,
        center: (f64, f64),
        radius: f64,
    ) -> (Vec<SketchPoint>, SketchCircle) {
        (
            vec![
                pt(base, center.0, center.1),
                pt(base + 1, center.0 + radius, center.1),
            ],
            SketchCircle {
                id: EdgeId(id),
                center: PointId(base),
                rim_point: PointId(base + 1),
            },
        )
    }

    /// A circle centred 5 mm from a fixed vertical line must solve its FREE
    /// radius to exactly 5: the true tangent condition is
    /// distance(centre, infinite line) = r, not "parallel at an endpoint".
    #[test]
    fn line_circle_tangent_enforces_distance_to_line_equal_radius() {
        let (circle_points, circle) = circle(0, 10, (5.0, 0.0), 3.0);
        let points = vec![
            pt(0, 0.0, -5.0),
            pt(1, 0.0, 5.0),
            circle_points[0].clone(),
            circle_points[1].clone(),
        ];
        let edges = vec![edge(1, 0, 1)];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, -5.0),
            SketchConstraint::FixPoint(PointId(1), 0.0, 5.0),
            SketchConstraint::FixPoint(PointId(10), 5.0, 0.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.add_circle(circle);
        let result = solver.solve(500, 1e-9);
        assert!(
            result.converged,
            "line-circle tangent must converge, residual={}",
            result.max_residual
        );
        // The centre is 5 mm from the line x=0, so the radius must BE 5.
        let radius = solver.points[3].x - solver.points[2].x;
        assert!(
            (radius - 5.0).abs() < 1e-6,
            "tangent radius must equal the line distance 5, got {radius}"
        );
    }

    /// Two fixed centres 15 mm apart with free radii must satisfy the EXTERNAL
    /// tangent condition r1 + r2 = 15.
    #[test]
    fn circle_circle_tangent_is_external_distance_equals_radius_sum() {
        let (cp1, c1) = circle(0, 10, (0.0, 0.0), 5.0);
        let (cp2, c2) = circle(1, 12, (15.0, 0.0), 4.0);
        let points = vec![cp1, cp2].into_iter().flatten().collect::<Vec<_>>();
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(12), 15.0, 0.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(c1);
        solver.add_circle(c2);
        let result = solver.solve(800, 1e-9);
        assert!(
            result.converged,
            "external tangent must converge, residual={}",
            result.max_residual
        );
        let r1 = solver.points[1].x - solver.points[0].x;
        let r2 = solver.points[3].x - solver.points[2].x;
        assert!(
            (15.0 - (r1 + r2)).abs() < 1e-6,
            "r1 + r2 must equal the centre distance 15, got {r1} + {r2}"
        );
    }

    /// INTERNAL tangency is its own typed constraint: fixed centres 5 mm apart
    /// must satisfy |r1 − r2| = 5 — impossible to encode as the external form.
    #[test]
    fn internal_tangent_enforces_radius_difference() {
        let (cp1, c1) = circle(0, 10, (0.0, 0.0), 3.0);
        let (cp2, c2) = circle(1, 12, (5.0, 0.0), 3.0);
        let points = vec![cp1, cp2].into_iter().flatten().collect::<Vec<_>>();
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(12), 5.0, 0.0),
            SketchConstraint::InternalTangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(c1);
        solver.add_circle(c2);
        let result = solver.solve(800, 1e-9);
        assert!(
            result.converged,
            "internal tangent must converge, residual={}",
            result.max_residual
        );
        let r1 = solver.points[1].x - solver.points[0].x;
        let r2 = solver.points[3].x - solver.points[2].x;
        assert!(
            (5.0 - (r1 - r2).abs()).abs() < 1e-6,
            "|r1 − r2| must equal the centre distance 5, got |{r1} − {r2}|"
        );
    }

    /// A line whose distance to a FIXED-radius circle can never equal the
    /// radius is CONFLICTING — reported, not silently "solved".
    #[test]
    fn impossible_line_circle_tangent_reports_conflicting() {
        let (circle_points, circle) = circle(0, 10, (5.0, 0.0), 2.0);
        let points = vec![
            pt(0, 0.0, -5.0),
            pt(1, 0.0, 5.0),
            circle_points[0].clone(),
            circle_points[1].clone(),
        ];
        let edges = vec![edge(1, 0, 1)];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, -5.0),
            SketchConstraint::FixPoint(PointId(1), 0.0, 5.0),
            SketchConstraint::FixPoint(PointId(10), 5.0, 0.0),
            SketchConstraint::Radius(EdgeId(0), 2.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.add_circle(circle);
        let result = solver.solve(500, 1e-9);
        assert!(
            !result.converged,
            "a 5 mm line distance with a 2 mm fixed radius cannot be tangent"
        );
        assert_eq!(result.status, SolverStatus::Conflicting);
    }

    /// Tangent + Distance imposing the SAME centre-distance equation count
    /// once in the rank: 8 free variables (2 centres + 2 rims), 4 constraints
    /// but Tangent and Distance are one independent equation, so rank 3 and
    /// DOF 5 — where naive constraint counting would claim DOF 4.
    #[test]
    fn redundant_tangency_counts_once_in_dof() {
        let (cp1, c1) = circle(0, 10, (0.0, 0.0), 3.0);
        let (cp2, c2) = circle(1, 12, (6.0, 0.0), 4.0);
        let points = vec![cp1, cp2].into_iter().flatten().collect::<Vec<_>>();
        let constraints = vec![
            SketchConstraint::Radius(EdgeId(0), 3.0),
            SketchConstraint::Radius(EdgeId(1), 4.0),
            // Both impose distance(c1, c2) = 7: one equation, twice.
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
            SketchConstraint::Distance(PointId(10), PointId(12), 7.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(c1);
        solver.add_circle(c2);
        let result = solver.solve(800, 1e-9);
        assert!(result.converged);
        assert_eq!(
            result.status,
            SolverStatus::UnderConstrained { dof: 5 },
            "rank 3 over 8 free variables: DOF 5, not the naive 4"
        );
    }

    /// A zero-length line is the degenerate limit: the tangent degrades to
    /// point-on-circle and must converge (or fail) without ever producing NaN.
    #[test]
    fn zero_length_line_tangent_degrades_to_point_on_circle() {
        let (circle_points, circle) = circle(0, 10, (5.0, 0.0), 3.0);
        let points = vec![
            pt(0, 0.0, 0.0),
            pt(1, 0.0, 0.0),
            circle_points[0].clone(),
            circle_points[1].clone(),
        ];
        let edges = vec![edge(1, 0, 1)];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(1), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(10), 5.0, 0.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.add_circle(circle);
        let result = solver.solve(500, 1e-9);
        // Either outcome is honest; NaN is not.
        assert!(
            result.max_residual.is_finite(),
            "degenerate line must not produce NaN residuals"
        );
        if result.converged {
            let radius = solver.points[3].x - solver.points[2].x;
            assert!(
                (radius - 5.0).abs() < 1e-6,
                "the degenerate limit is point-on-circle: radius 5, got {radius}"
            );
        }
    }

    /// Coincident centres with the internal form and equal radii: the residual
    /// is identically zero — degenerate but numerically stable, never NaN.
    #[test]
    fn coincident_centers_internal_tangent_is_numerically_stable() {
        let (cp1, c1) = circle(0, 10, (2.0, 3.0), 4.0);
        let (cp2, c2) = circle(1, 12, (2.0, 3.0), 4.0);
        let points = vec![cp1, cp2].into_iter().flatten().collect::<Vec<_>>();
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 2.0, 3.0),
            SketchConstraint::FixPoint(PointId(12), 2.0, 3.0),
            SketchConstraint::InternalTangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(c1);
        solver.add_circle(c2);
        let result = solver.solve(200, 1e-9);
        assert!(result.max_residual.is_finite());
        assert!(result.converged, "identically-zero residual converges at once");
    }
}
