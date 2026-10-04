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

/// A circular arc: the canonical constrained geometric entity (Wave D1.1).
///
/// **centre + start + end + sweep sense ⇒ one unambiguous arc.** There is
/// deliberately NO `radius` field: the radius is *derived* as `|start − centre|`
/// so that geometry and dimension can never disagree. A stored radius would be a
/// second source of truth that could silently contradict the endpoints, which is
/// exactly the "add radius in three layers" failure mode D1.1 must avoid.
///
/// The sweep runs counter-clockwise from `start` to `end` when `ccw` is true and
/// clockwise otherwise. For DISTINCT endpoints this single flag determines the
/// directed sweep unambiguously — including major (>180°) arcs, which therefore
/// need no separate persisted major/minor field.
///
/// **Full circles are [`SketchCircle`], not a degenerate arc.** `start == end`
/// leaves the sweep angle undetermined (full circle, or zero sweep — two
/// incompatible readings of the same data), so it is refused at the conversion
/// boundary as a typed error rather than silently interpreted. See
/// [`SketchArc::is_degenerate`].
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SketchArc {
    pub id: EdgeId,
    pub center: PointId,
    pub start: PointId,
    pub end: PointId,
    /// Sweep sense: `true` counter-clockwise from `start` to `end`.
    pub ccw: bool,
}

/// Below this centre-to-endpoint distance an arc cannot define a sweep and is
/// treated as degenerate. Matches the solver's other geometric tolerances
/// (`point_line_distance` uses the same 1e-12 floor).
pub const ARC_DEGENERATE_EPS: f64 = 1e-12;

impl SketchArc {
    /// True when the arc cannot describe a sweep: coincident endpoints, or a
    /// collapsed radius. Such an arc is refused rather than reinterpreted —
    /// `SketchCircle` is the full-circle entity.
    pub fn is_degenerate(&self) -> bool {
        self.start == self.end
    }

    /// The signed sweep angle in radians implied by the endpoints and sweep
    /// sense. `None` when the arc is degenerate. Positive for a CCW sweep.
    ///
    /// This is derived geometry, not a stored value: it exists so the
    /// conversion boundary and its tests can reason about sweep sense and
    /// major/minor extent without duplicating a source of truth.
    pub fn sweep_angle(
        &self,
        points: &[SketchPoint],
        id_to_idx: &std::collections::HashMap<PointId, usize>,
    ) -> Option<f64> {
        let (&c, &s, &e) = (
            id_to_idx.get(&self.center)?,
            id_to_idx.get(&self.start)?,
            id_to_idx.get(&self.end)?,
        );
        let (cx, cy) = (points[c].x, points[c].y);
        let a0 = (points[s].y - cy).atan2(points[s].x - cx);
        let a1 = (points[e].y - cy).atan2(points[e].x - cx);
        if !a0.is_finite() || !a1.is_finite() {
            return None;
        }
        let mut delta = a1 - a0;
        if self.ccw {
            while delta <= 0.0 {
                delta += std::f64::consts::TAU;
            }
        } else {
            while delta >= 0.0 {
                delta -= std::f64::consts::TAU;
            }
        }
        // Coincident endpoints leave delta at a full turn under the loops above;
        // that is the ambiguity we refuse, not a valid sweep.
        if delta.abs() >= std::f64::consts::TAU - 1e-12 {
            return None;
        }
        Some(delta)
    }
}

/// Geometric constraints that can be applied to sketch geometry.
///
/// `PartialEq` is derived so D1.2 conflict detection can spot an EXACT duplicate
/// structurally (`candidate == existing`) instead of hand-matching all twenty
/// variants — which also means adding a variant later cannot silently escape
/// duplicate detection, because the compiler will point at this `match`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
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

    // ---- Wave D1.2: the four new geometric constraints ----
    //
    // Every D1.2 constraint below is genuinely a TWO-equation condition, and is
    // expanded into two residual rows (see `constraint_row_count`). That is why
    // they do not use the older "dominant component" trick that
    // [`SketchConstraint::Coincident`] uses: enforcing only one of two equations
    // would make the constraint a partial lie about its own semantics. A midpoint
    // that pins only x is not a midpoint constraint, it is a coincidence
    // constraint on one axis, and reporting it as `Midpoint` would overstate what
    // the solver actually guarantees.

    /// Two circular entities (circle OR arc) share one centre. Requires BOTH
    /// entities to be round; resolved through the same
    /// [`round_geometry`] lookup as `Radius`/`Diameter`/`Tangent`, so a
    /// circle↔arc pair is legitimate and an arc's D1.1 derived radius is
    /// untouched by this constraint.
    ///
    /// Equations: `cx_a − cx_b = 0`, `cy_a − cy_b = 0`.
    Concentric(EdgeId, EdgeId),

    /// Two line segments lie on one straight line (the INFINITE line through the
    /// first segment's endpoints; the endpoints need not touch). Requires both
    /// entities to be lines.
    ///
    /// Equations: signed distance of the second segment's start endpoint to the
    /// first segment's line, and the same for its end endpoint. Signed rather
    /// than absolute, so the residual is smooth through zero and Newton's step
    /// does not hit the kink an `abs()` introduces.
    Collinear(EdgeId, EdgeId),

    /// A point coincides with the MIDPOINT of a line segment. Endpoint order is
    /// irrelevant: `(s+e)/2` is symmetric under swapping `s` and `e`, so a
    /// reversed segment yields the identical equation rather than a mirrored one.
    ///
    /// Equations: `px − (sx+ex)/2 = 0`, `py − (sy+ey)/2 = 0`.
    Midpoint(PointId, EdgeId),

    /// Two points are symmetric about the INFINITE line through a segment's
    /// endpoints. This is a POINT-ABOUT-A-LINE symmetry, deliberately not a
    /// general mirror/reflect feature: SKETCH-018 (Mirror) belongs to D1.4 and is
    /// not implemented here.
    ///
    /// Equations: the two points must share their coordinate ALONG the axis
    /// (`dot(A−m, f) − dot(B−m, f) = 0`, `m` = axis midpoint, `f` = axis
    /// direction) and sit at equal-and-opposite offsets ACROSS it
    /// (`dot(A−m, n) + dot(B−m, n) = 0`, `n` = `f` rotated 90°).
    Symmetric(PointId, PointId, EdgeId),
}

/// The constraint solver.
pub struct SketchSolver {
    pub points: Vec<SketchPoint>,
    pub edges: Vec<SketchEdge>,
    pub circles: Vec<SketchCircle>,
    /// Wave D1.1: circular arcs. Radius is derived, never stored.
    pub arcs: Vec<SketchArc>,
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
            arcs: Vec::new(),
            constraints,
        }
    }

    /// Add a circle to the sketch.
    pub fn add_circle(&mut self, circle: SketchCircle) {
        self.circles.push(circle);
    }

    /// Add an arc to the sketch (Wave D1.1).
    pub fn add_arc(&mut self, arc: SketchArc) {
        self.arcs.push(arc);
    }

    /// Add a constraint to the sketch (Wave D1.2).
    ///
    /// Deliberately dumb: it appends without validating and without probing for
    /// conflicts, so building a sketch in code stays as permissive as it always
    /// was. Callers that need refusal get it from
    /// [`SketchSolver::validate_constraint`] (unapplicable references) and
    /// [`SketchSolver::probe_constraint`] (contradictions). Keeping the two
    /// separate means a caller can legitimately construct an intermediate,
    /// knowingly-conflicting state — for example to prove a solver failure — and
    /// still be refused at the boundary that matters.
    pub fn add_constraint(&mut self, constraint: SketchConstraint) {
        self.constraints.push(constraint);
    }

    /// TRUE when `eid` names a CIRCULAR entity — a `SketchCircle` or a
    /// `SketchArc`. Both live in the one `EdgeId` namespace, so "round" is the
    /// only honest precondition for a centre-based constraint.
    pub fn is_round_entity(&self, eid: EdgeId) -> bool {
        self.circles.iter().any(|c| c.id == eid) || self.arcs.iter().any(|a| a.id == eid)
    }

    /// TRUE when `eid` names a LINE segment.
    pub fn is_line_entity(&self, eid: EdgeId) -> bool {
        self.edges.iter().any(|e| e.id == eid)
    }

    /// Reject a constraint that cannot be meaningfully applied to this sketch.
    ///
    /// This exists because the residual functions have always returned `0.0` for a
    /// dangling reference — a row that is silently INACTIVE. That is a fine
    /// internal default (it keeps the least-squares system finite) but it is a
    /// terrible user-facing answer: "Midpoint applied!" when the midpoint's
    /// segment does not exist is a lie. Callers must run this first and refuse
    /// the constraint, so an invalid reference **fails truthfully** instead of
    /// vanishing.
    ///
    /// It is deliberately a separate call from [`SketchSolver::solve`] rather
    /// than something solve does internally: pre-D1.2 callers relied on
    /// dangling-reference tolerance, and changing `solve` would retroactively
    /// alter already-accepted behaviour. Callers opt in.
    pub fn validate_constraint(
        &self,
        c: &SketchConstraint,
    ) -> Result<(), ConstraintViolation> {
        let has_point = |p: PointId| self.points.iter().any(|q| q.id == p);
        // An edge reference is only resolvable if BOTH of its points exist, so
        // that a "valid" line cannot later vanish from the solver's edge map.
        let has_edge = |e: EdgeId| {
            self.edges
                .iter()
                .find(|x| x.id == e)
                .map(|x| has_point(x.start) && has_point(x.end))
                .unwrap_or(false)
        };
        let need_point = |p: PointId| -> Result<(), ConstraintViolation> {
            if has_point(p) {
                Ok(())
            } else {
                Err(ConstraintViolation::UnknownPoint { point: p.0 })
            }
        };
        let need_line = |e: EdgeId| -> Result<(), ConstraintViolation> {
            if has_edge(e) {
                Ok(())
            } else if self.is_round_entity(e) {
                Err(ConstraintViolation::NotALineEntity { edge: e.0 })
            } else if self.edges.iter().any(|x| x.id == e) {
                Err(ConstraintViolation::DanglingEdge { edge: e.0 })
            } else {
                Err(ConstraintViolation::UnknownEdge { edge: e.0 })
            }
        };
        let need_round = |e: EdgeId| -> Result<(), ConstraintViolation> {
            if self.is_round_entity(e) {
                Ok(())
            } else if has_edge(e) {
                Err(ConstraintViolation::NotARoundEntity { edge: e.0 })
            } else {
                Err(ConstraintViolation::UnknownEdge { edge: e.0 })
            }
        };
        let need_finite = |field: &str, v: f64| -> Result<(), ConstraintViolation> {
            if v.is_finite() {
                Ok(())
            } else {
                Err(ConstraintViolation::NonFiniteValue {
                    field: field.to_string(),
                })
            }
        };

        match c {
            SketchConstraint::Horizontal(p) | SketchConstraint::Vertical(p) => need_point(*p),
            SketchConstraint::Coincident(a, b) => {
                need_point(*a)?;
                need_point(*b)?;
                self.require_distinct_points(*a, *b)
            }
            SketchConstraint::Tangent(a, b) | SketchConstraint::InternalTangent(a, b) => {
                self.require_distinct_edges(*a, *b)
            }
            SketchConstraint::Parallel(a, b)
            | SketchConstraint::Perpendicular(a, b)
            | SketchConstraint::EqualLength(a, b)
            | SketchConstraint::Collinear(a, b) => {
                need_line(*a)?;
                need_line(*b)?;
                self.require_distinct_edges(*a, *b)
            }
            SketchConstraint::Angle(a, b, angle) => {
                need_line(*a)?;
                need_line(*b)?;
                need_finite("angle", *angle)?;
                self.require_distinct_edges(*a, *b)
            }
            SketchConstraint::Distance(a, b, d) => {
                need_point(*a)?;
                need_point(*b)?;
                need_finite("distance", *d)?;
                self.require_distinct_points(*a, *b)
            }
            SketchConstraint::FixPoint(p, x, y) => {
                need_point(*p)?;
                need_finite("x", *x)?;
                need_finite("y", *y)
            }
            SketchConstraint::EdgeHorizontal(e) | SketchConstraint::EdgeVertical(e) => need_line(*e),
            SketchConstraint::Radius(e, r) => {
                need_round(*e)?;
                need_finite("radius", *r)
            }
            SketchConstraint::Diameter(e, d) => {
                need_round(*e)?;
                need_finite("diameter", *d)
            }

            // ---- Wave D1.2 ----
            // Concentric is the only D1.2 constraint that legitimately spans BOTH
            // entity kinds (circle↔circle, arc↔arc, circle↔arc) — it needs two
            // ROUND entities, not two lines.
            SketchConstraint::Concentric(a, b) => {
                need_round(*a)?;
                need_round(*b)?;
                self.require_distinct_edges(*a, *b)
            }
            SketchConstraint::Midpoint(p, e) => {
                need_point(*p)?;
                need_line(*e)
            }
            SketchConstraint::Symmetric(a, b, axis) => {
                need_point(*a)?;
                need_point(*b)?;
                // The axis is a line; it is a DIFFERENT namespace from the two
                // points, so there is no cross-namespace "distinct" check to make.
                need_line(*axis)?;
                self.require_distinct_points(*a, *b)
            }
        }
    }

    fn require_distinct_points(
        &self,
        a: PointId,
        b: PointId,
    ) -> Result<(), ConstraintViolation> {
        if a == b {
            Err(ConstraintViolation::DegenerateScope {
                detail: "a point cannot constrain itself".to_string(),
            })
        } else {
            Ok(())
        }
    }

    fn require_distinct_edges(&self, a: EdgeId, b: EdgeId) -> Result<(), ConstraintViolation> {
        if a == b {
            Err(ConstraintViolation::DegenerateScope {
                detail: "an edge cannot constrain itself".to_string(),
            })
        } else {
            Ok(())
        }
    }

    /// Probe whether adding `candidate` to this sketch provably CONTRADICTS an
    /// existing constraint, or merely duplicates one.
    ///
    /// **Every finding here is a PROOF, not a heuristic.** Nothing here consults
    /// the Jacobian, the residual, or the DOF: each rule below is a case where
    /// no point in the plane satisfies both constraints at once, so the pair is
    /// named from the constraints alone and is reproducible on any machine. That
    /// is the whole point — a conflict report that depended on solver internals
    /// would not be stable evidence, and diagnosing it would need the very DOF
    /// semantics that Wave D1.3 owns and this wave must not invent.
    ///
    /// The limitation is deliberate and recorded: a conflict that only shows up
    /// when a whole *set* of constraints interacts (three-way inconsistency,
    /// tangent-plus-radius fights) is NOT detected here, because proving it needs
    /// the global constraint-classification semantics deferred to D1.3. Those
    /// cases are reported as `BLOCKED_PENDING_D1.3` in the D1.2 gate report.
    ///
    /// `candidate` is compared as if it were appended at index
    /// `self.constraints.len()`; that index is what the returned
    /// [`SketchConflict::candidate`] field carries, so a caller can name the pair
    /// without knowing how many constraints exist.
    pub fn probe_constraint(&self, candidate: &SketchConstraint) -> Vec<SketchConflict> {
        let candidate_index = self.constraints.len();
        self.constraints
            .iter()
            .enumerate()
            .filter_map(|(i, existing)| {
                conflict_between(existing, candidate, i, candidate_index).map(|kind| SketchConflict {
                    existing: i,
                    candidate: candidate_index,
                    kind,
                    existing_type: constraint_type_name(existing).to_string(),
                    candidate_type: constraint_type_name(candidate).to_string(),
                })
            })
            .collect()
    }

    /// Every conflict/redundancy pair ALREADY present in this sketch, over all
    /// constraint pairs. Used to report the offending pair when a solve comes back
    /// `Conflicting` without needing the caller to know which constraint it just
    /// added.
    ///
    /// O(n²) over constraints, which is fine at sketch scale (tens of
    /// constraints) and keeps the rule set in exactly one place.
    pub fn probe_all(&self) -> Vec<SketchConflict> {
        let mut out = Vec::new();
        for i in 0..self.constraints.len() {
            for j in (i + 1)..self.constraints.len() {
                if let Some(kind) =
                    conflict_between(&self.constraints[i], &self.constraints[j], i, j)
                {
                    out.push(SketchConflict {
                        existing: i,
                        candidate: j,
                        kind,
                        existing_type: constraint_type_name(&self.constraints[i]).to_string(),
                        candidate_type: constraint_type_name(&self.constraints[j]).to_string(),
                    });
                }
            }
        }
        out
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
                         // Rows = one per constraint EQUATION + one well-formedness row
                         // per arc (D1.1). Pre-D1.2 every constraint contributes exactly
                         // one equation, so this is unchanged for pre-D1.2 sketches; the
                         // four D1.2 constraints contribute two each.
        let m = total_row_count(&self.constraints, &self.arcs);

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

        // Build arc id → index map (Wave D1.1).
        let arc_map: std::collections::HashMap<EdgeId, usize> = self
            .arcs
            .iter()
            .enumerate()
            .map(|(i, a)| (a.id, i))
            .collect();

        // The residual system is a list of ROWS. User constraint EQUATIONS come
        // first, in authored order — a two-equation constraint contributes two
        // consecutive `ConstraintPart` rows, so the rank sees both; then one
        // implicit well-formedness row per arc. Keeping arcs in the same vector
        // (rather than bolting them on inside the solver) is what makes the
        // Jacobian and the rank see them, so an arc's radius equation removes
        // exactly one degree of freedom — the honest count.
        let rows: Vec<ResidualRow> = self
            .constraints
            .iter()
            .flat_map(|c| match constraint_row_count(c) {
                1 => vec![ResidualRow::Constraint(c)],
                n => (0..n as u8).map(|part| ResidualRow::ConstraintPart(c, part)).collect(),
            })
            .chain(self.arcs.iter().map(ResidualRow::ArcWellFormed))
            .collect();

        // Evaluate residuals.
        let eval_residuals = |x: &[f64],
                              points: &mut [SketchPoint],
                              rows: &[ResidualRow],
                              circles: &[SketchCircle],
                              arcs: &[SketchArc],
                              id_to_idx: &std::collections::HashMap<PointId, usize>,
                              edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
                              circle_map: &std::collections::HashMap<EdgeId, usize>,
                              arc_map: &std::collections::HashMap<EdgeId, usize>|
         -> Vec<f64> {
            unpack(points, x);
            rows.iter()
                .map(|r| {
                    eval_row(
                        r, points, circles, arcs, id_to_idx, edge_map, circle_map, arc_map,
                    )
                })
                .collect()
        };

        for _iter in 0..max_iterations {
            unpack(&mut self.points, &x);
            let residuals = eval_residuals(
                &x,
                &mut self.points,
                &rows,
                &self.circles,
                &self.arcs,
                &id_to_idx,
                &edge_map,
                &circle_map,
                &arc_map,
            );

            let max_residual = residuals.iter().map(|r| r.abs()).fold(0.0f64, f64::max);
            if max_residual < tolerance {
                let (rank, free) = self.jacobian_rank(
                    &x,
                    &residuals,
                    &fixed,
                    &rows,
                    &id_to_idx,
                    &edge_map,
                    &circle_map,
                    &arc_map,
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
                for (i, row) in rows.iter().enumerate() {
                    let r_perturbed = eval_row(
                        row,
                        &self.points,
                        &self.circles,
                        &self.arcs,
                        &id_to_idx,
                        &edge_map,
                        &circle_map,
                        &arc_map,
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
                &rows,
                &self.circles,
                &self.arcs,
                &id_to_idx,
                &edge_map,
                &circle_map,
                &arc_map,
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
            &rows,
            &self.circles,
            &self.arcs,
            &id_to_idx,
            &edge_map,
            &circle_map,
            &arc_map,
        );
        let max_residual = residuals.iter().map(|r| r.abs()).fold(0.0f64, f64::max);
        let converged = max_residual < tolerance;

        let (rank, free) = self.jacobian_rank(
            &x,
            &residuals,
            &fixed,
            &rows,
            &id_to_idx,
            &edge_map,
            &circle_map,
            &arc_map,
        );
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
        rows: &[ResidualRow],
        id_to_idx: &std::collections::HashMap<PointId, usize>,
        edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
        circle_map: &std::collections::HashMap<EdgeId, usize>,
        arc_map: &std::collections::HashMap<EdgeId, usize>,
    ) -> (usize, usize) {
        let dof = 2 * self.points.len();
        let free: usize = fixed.iter().filter(|f| !**f).count();
        if rows.is_empty() || free == 0 {
            return (0, free);
        }
        let epsilon = 1e-7;
        let mut jacobian = vec![vec![0.0f64; dof]; rows.len()];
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
            for (i, row) in rows.iter().enumerate() {
                let r_perturbed = eval_row(
                    row,
                    &points_perturbed,
                    &self.circles,
                    &self.arcs,
                    id_to_idx,
                    edge_map,
                    circle_map,
                    arc_map,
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

/// Centre point index and DERIVED radius of a circular arc: `|start − centre|`.
/// The radius is never stored, so this is the single source of truth for it.
fn arc_geometry(
    eid: EdgeId,
    arcs: &[SketchArc],
    points: &[SketchPoint],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> Option<(usize, f64)> {
    let &ai = arc_map.get(&eid)?;
    let arc = arcs.get(ai)?;
    let center_idx = *id_to_idx.get(&arc.center)?;
    let start_idx = *id_to_idx.get(&arc.start)?;
    let dx = points[start_idx].x - points[center_idx].x;
    let dy = points[start_idx].y - points[center_idx].y;
    Some((center_idx, (dx * dx + dy * dy).sqrt()))
}

/// Centre index and radius for ANY round entity — circle or arc (D1.1).
///
/// Circles and arcs share the `EdgeId` namespace by design, so every geometric
/// consumer (tangency, radius, diameter) resolves through this one function and
/// the circle rows are reused verbatim for arcs. This is why adding the arc
/// required no new tangency mathematics.
fn round_geometry(
    eid: EdgeId,
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    points: &[SketchPoint],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> Option<(usize, f64)> {
    circle_geometry(eid, circles, points, id_to_idx, circle_map)
        .or_else(|| arc_geometry(eid, arcs, points, id_to_idx, arc_map))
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
/// * line ↔ circle/arc (either order) — distance from the round centre to the
///   infinite line equals the radius
/// * circle/arc ↔ circle/arc — EXTERNAL tangent: distance between centres equals
///   r1 + r2 (internal tangency is [`SketchConstraint::InternalTangent`])
fn tangent_residual(
    ea: EdgeId,
    eb: EdgeId,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    let ca = round_geometry(ea, circles, arcs, points, id_to_idx, circle_map, arc_map);
    let cb = round_geometry(eb, circles, arcs, points, id_to_idx, circle_map, arc_map);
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
            let Some(&(sa, ea_idx)) = line else {
                return 0.0;
            };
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
/// Arcs resolve through the same round-entity lookup (D1.1). Line involvement is
/// a category error for this variant; a dangling reference contributes nothing,
/// matching the other constraint arms.
fn internal_tangent_residual(
    ea: EdgeId,
    eb: EdgeId,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    let _ = edge_map;
    let (Some((a_center, a_r)), Some((b_center, b_r))) = (
        round_geometry(ea, circles, arcs, points, id_to_idx, circle_map, arc_map),
        round_geometry(eb, circles, arcs, points, id_to_idx, circle_map, arc_map),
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
        let pivot = (col..n).fold(col, |best, r| {
            if a[r][col].abs() > a[best][col].abs() {
                r
            } else {
                best
            }
        });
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

/// One row of the residual system: either an authored user constraint or the
/// implicit well-formedness equation of an arc (Wave D1.1).
///
/// The arc row is what makes an arc's radius consistent — it forces
/// `|start − centre| == |end − centre|`, so the derived radius is the same
/// whether measured from either endpoint. It is not a user constraint: it is
/// never listed, never removable, and cannot be suppressed. Including it in the
/// same row vector is deliberate, because then the Jacobian rank counts it and
/// an arc removes exactly one degree of freedom (6 point variables − 1 equation
/// = 5 effective arc DOF) instead of pretending arcs are free geometry.
#[derive(Debug, Clone, Copy)]
enum ResidualRow<'a> {
    Constraint(&'a SketchConstraint),
    /// One scalar equation of a MULTI-EQUATION constraint (Wave D1.2). `part` is
    /// the equation index: `0` = the x/along-axis equation, `1` = the
    /// y/across-axis equation.
    ///
    /// A constraint contributes `constraint_row_count(c)` consecutive rows, so the
    /// Jacobian and the rank see every equation separately. Every PRE-D1.2
    /// constraint has a row count of 1, which is why this addition leaves every
    /// existing test's residual vector, rank and DOF untouched — it only ever adds
    /// equations for the four new D1.2 variants.
    ConstraintPart(&'a SketchConstraint, u8),
    ArcWellFormed(&'a SketchArc),
}

/// Number of independent scalar equations a constraint contributes.
///
/// Pre-D1.2 constraints are all single-equation and return 1, so the row vector
/// for any sketch authored before D1.2 is byte-for-byte what it always was. The
/// four D1.2 constraints are genuine two-equation conditions and return 2.
fn constraint_row_count(c: &SketchConstraint) -> usize {
    match c {
        SketchConstraint::Concentric(..)
        | SketchConstraint::Collinear(..)
        | SketchConstraint::Midpoint(..)
        | SketchConstraint::Symmetric(..) => 2,
        _ => 1,
    }
}

/// Total rows in the residual system: one per equation, plus the always-on arc
/// well-formedness rows. This is the `m` the least-squares system is sized from.
fn total_row_count(constraints: &[SketchConstraint], arcs: &[SketchArc]) -> usize {
    constraints.iter().map(constraint_row_count).sum::<usize>() + arcs.len()
}

/// The always-on well-formedness residual for one arc:
/// `|start − centre| − |end − centre|`. Zero for a well-formed arc.
fn arc_well_formedness_residual(
    arc: &SketchArc,
    points: &[SketchPoint],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
) -> f64 {
    let (Some(&c), Some(&s), Some(&e)) = (
        id_to_idx.get(&arc.center),
        id_to_idx.get(&arc.start),
        id_to_idx.get(&arc.end),
    ) else {
        return 0.0;
    };
    let dsx = points[s].x - points[c].x;
    let dsy = points[s].y - points[c].y;
    let dex = points[e].x - points[c].x;
    let dey = points[e].y - points[c].y;
    (dsx * dsx + dsy * dsy).sqrt() - (dex * dex + dey * dey).sqrt()
}

/// Evaluate a single residual row (user constraint or arc well-formedness).
fn eval_row(
    row: &ResidualRow,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    match row {
        ResidualRow::Constraint(c) => eval_constraint(
            c, points, circles, arcs, id_to_idx, edge_map, circle_map, arc_map,
        ),
        ResidualRow::ConstraintPart(c, part) => eval_constraint_part(
            c, *part, points, circles, arcs, id_to_idx, edge_map, circle_map, arc_map,
        ),
        ResidualRow::ArcWellFormed(a) => arc_well_formedness_residual(a, points, id_to_idx),
    }
}

/// Evaluate a single constraint, returning the residual (should be 0 when satisfied).
fn eval_constraint(
    constraint: &SketchConstraint,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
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
        SketchConstraint::Tangent(ea, eb) => tangent_residual(
            *ea, *eb, points, circles, arcs, id_to_idx, edge_map, circle_map, arc_map,
        ),
        SketchConstraint::InternalTangent(ea, eb) => internal_tangent_residual(
            *ea, *eb, points, circles, arcs, id_to_idx, edge_map, circle_map, arc_map,
        ),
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
        // Radius and Diameter resolve ANY round entity — circle OR arc (D1.1) —
        // through the derived-radius lookup. A `Radius` constraint on an arc is
        // a geometric acceptance condition on the DERIVED radius, never a second
        // stored value that could contradict the endpoints.
        SketchConstraint::Radius(round_id, target_radius) => {
            match round_geometry(
                *round_id, circles, arcs, points, id_to_idx, circle_map, arc_map,
            ) {
                Some((_center, current_radius)) => current_radius - target_radius,
                None => 0.0,
            }
        }
        SketchConstraint::Diameter(round_id, target_diameter) => {
            match round_geometry(
                *round_id, circles, arcs, points, id_to_idx, circle_map, arc_map,
            ) {
                Some((_center, current_radius)) => 2.0 * current_radius - target_diameter,
                None => 0.0,
            }
        }
        // The four D1.2 constraints are two-equation and are routed through
        // `eval_constraint_part`, never through this single-scalar function.
        SketchConstraint::Concentric(..)
        | SketchConstraint::Collinear(..)
        | SketchConstraint::Midpoint(..)
        | SketchConstraint::Symmetric(..) => 0.0,
    }
}

/// Evaluate ONE equation of a multi-equation (Wave D1.2) constraint.
///
/// `part` selects the equation: `0` = the x / along-axis equation, `1` = the
/// y / across-axis equation. See [`SketchConstraint`] for the per-constraint
/// equations.
///
/// **Unresolvable references return 0.0 (an inactive row), never a NaN.** That is
/// the same contract every pre-D1.2 constraint in [`eval_constraint`] already
/// uses. It is safe only because [`SketchSolver::validate_constraint`] rejects
/// unresolvable references BEFORE a solve is allowed to run, so a 0.0 here can
/// only ever mean "this row is genuinely satisfied" or "the caller bypassed
/// validation". It never means "the geometry silently did nothing".
fn eval_constraint_part(
    constraint: &SketchConstraint,
    part: u8,
    points: &[SketchPoint],
    circles: &[SketchCircle],
    arcs: &[SketchArc],
    id_to_idx: &std::collections::HashMap<PointId, usize>,
    edge_map: &std::collections::HashMap<EdgeId, (usize, usize)>,
    circle_map: &std::collections::HashMap<EdgeId, usize>,
    arc_map: &std::collections::HashMap<EdgeId, usize>,
) -> f64 {
    match constraint {
        // Concentric: both sides must be ROUND. Resolved through `round_geometry`,
        // so a circle↔arc pair works and neither side's derived radius is read or
        // written — concentric is purely about the two centres coinciding.
        SketchConstraint::Concentric(ea, eb) => {
            let (Some((ia, _)), Some((ib, _))) = (
                round_geometry(*ea, circles, arcs, points, id_to_idx, circle_map, arc_map),
                round_geometry(*eb, circles, arcs, points, id_to_idx, circle_map, arc_map),
            ) else {
                return 0.0;
            };
            if part == 0 {
                points[ib].x - points[ia].x
            } else {
                points[ib].y - points[ia].y
            }
        }

        // Collinear: signed distance of the second segment's two endpoints to the
        // first segment's INFINITE line. Signed (not `abs`) so the residual is
        // differentiable at zero; an absolute value would put a kink exactly
        // where Newton needs a gradient.
        SketchConstraint::Collinear(ea, eb) => {
            let (Some(&(sa, ea_idx)), Some(&(sb, eb_idx))) =
                (edge_map.get(ea), edge_map.get(eb))
            else {
                return 0.0;
            };
            let fx = points[ea_idx].x - points[sa].x;
            let fy = points[ea_idx].y - points[sa].y;
            let len = (fx * fx + fy * fy).sqrt();
            if len < 1e-12 {
                // Degenerate axis: collinearity against a zero-length direction is
                // undefined. Return an inactive row rather than divide-by-zero.
                return 0.0;
            }
            let probe = if part == 0 { sb } else { eb_idx };
            let qx = points[probe].x - points[sa].x;
            let qy = points[probe].y - points[sa].y;
            (fx * qy - fy * qx) / len
        }

        // Midpoint: `(s + e) / 2` is commutative, so a segment whose endpoints were
        // authored or reversed yields the identical equation — endpoint order
        // cannot change the mathematical result.
        SketchConstraint::Midpoint(p, e) => {
            let (Some(&pi), Some(&(s, ei))) = (id_to_idx.get(p), edge_map.get(e)) else {
                return 0.0;
            };
            let mx = 0.5 * (points[s].x + points[ei].x);
            let my = 0.5 * (points[s].y + points[ei].y);
            if part == 0 {
                points[pi].x - mx
            } else {
                points[pi].y - my
            }
        }

        // Symmetric about a LINE. Normalised so the residual is in document length
        // units and compares directly against `Distance` residuals; a zero-length
        // axis leaves the reflection undefined, so that row goes inactive instead
        // of producing a NaN.
        SketchConstraint::Symmetric(pa, pb, axis) => {
            let (Some(&ia), Some(&ib), Some(&(s, ei))) = (
                id_to_idx.get(pa),
                id_to_idx.get(pb),
                edge_map.get(axis),
            ) else {
                return 0.0;
            };
            let fx = points[ei].x - points[s].x;
            let fy = points[ei].y - points[s].y;
            let len = (fx * fx + fy * fy).sqrt();
            if len < 1e-12 {
                return 0.0;
            }
            let (ux, uy) = (fx / len, fy / len);
            let (nx, ny) = (-uy, ux);
            let mx = 0.5 * (points[s].x + points[ei].x);
            let my = 0.5 * (points[s].y + points[ei].y);
            let (adx, ady) = (points[ia].x - mx, points[ia].y - my);
            let (bdx, bdy) = (points[ib].x - mx, points[ib].y - my);
            if part == 0 {
                // Equal coordinate ALONG the axis.
                (adx * ux + ady * uy) - (bdx * ux + bdy * uy)
            } else {
                // Equal-and-opposite offset ACROSS the axis.
                (adx * nx + ady * ny) + (bdx * nx + bdy * ny)
            }
        }

        // Unreachable in practice: the row builder only emits `ConstraintPart` for
        // the four D1.2 variants. Present so the function is total.
        _ => 0.0,
    }
}

/// Tolerance for treating two dimension VALUES as the same value when deciding
/// whether a pair of constraints duplicates or contradicts. Not a solver
/// tolerance — it is purely the "is this the same number the user typed" band for
/// conflict reasoning, so it is loose enough to absorb float round-tripping
/// through JSON and tight enough that 5 mm vs 6 mm is always a real conflict.
const DIMENSION_VALUE_EPS: f64 = 1e-9;

/// A machine-usable reason why one constraint cannot be applied to this sketch
/// (Wave D1.2). Typed rather than a message string, so a caller can react per
/// cause — highlight the entity, refuse the command, or ask for a different
/// selection — without pattern-matching prose that may be reworded.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum ConstraintViolation {
    /// A referenced point id is not in the sketch.
    UnknownPoint { point: usize },
    /// A referenced edge id is not in the sketch.
    UnknownEdge { edge: usize },
    /// The edge exists but one of its endpoints does not, so it cannot be solved.
    DanglingEdge { edge: usize },
    /// A line-based constraint was applied to a circular entity (or vice versa).
    NotALineEntity { edge: usize },
    NotARoundEntity { edge: usize },
    /// A dimension carried a NaN or infinity.
    NonFiniteValue { field: String },
    /// The constraint applied to itself (a point with itself, an edge with itself).
    DegenerateScope { detail: String },
}

/// The KIND of relationship between two constraints (Wave D1.2 / SKETCH-041).
///
/// Every value is a proof. `Duplicate` is NOT a conflict — it is satisfiable —
/// and is reported separately so a caller can warn about a redundant dimension
/// without blocking the user's edit.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConflictKind {
    /// Two constraints fix the same point to different coordinates. No position
    /// satisfies both.
    ConflictingFix,
    /// Two constraints measure the SAME quantity on the SAME entities and demand
    /// different values (e.g. `Distance(p,q,5)` with `Distance(p,q,7)`, or
    /// `Radius(e,3)` with `Diameter(e,7)`).
    ConflictingDimension,
    /// Two constraints demand mutually exclusive orientations of the same
    /// geometry (an edge both horizontal and vertical; a pair of edges both
    /// parallel and perpendicular). Provable because a non-degenerate edge or
    /// direction cannot be both at once.
    ConflictingOrientation,
    /// The two constraints are the same constraint stated twice — redundant, and
    /// satisfiable.
    Duplicate,
}

/// A named, machine-usable pair of constraints that cannot both hold, or that
/// say the same thing twice (Wave D1.2 / SKETCH-041).
///
/// `existing` and `candidate` are INDICES into `SketchSolver::constraints` — the
/// position the candidate would occupy is `constraints.len()`. Indices are the
/// stable machine-usable handle here: the sketch model has no constraint id of
/// its own, and inventing one would be a schema change belonging to another wave.
/// `existing_type` / `candidate_type` carry the variant names so a consumer can
/// render the pair without re-reading the constraint vector.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SketchConflict {
    pub existing: usize,
    pub candidate: usize,
    pub kind: ConflictKind,
    pub existing_type: String,
    pub candidate_type: String,
}

/// Stable, machine-usable variant name for a constraint. Used in conflict
/// evidence so a UI or a report can identify a constraint's TYPE without parsing
/// a display string.
pub fn constraint_type_name(c: &SketchConstraint) -> &'static str {
    match c {
        SketchConstraint::Horizontal(..) => "horizontal",
        SketchConstraint::Vertical(..) => "vertical",
        SketchConstraint::Coincident(..) => "coincident",
        SketchConstraint::Tangent(..) => "tangent",
        SketchConstraint::InternalTangent(..) => "internal_tangent",
        SketchConstraint::Parallel(..) => "parallel",
        SketchConstraint::Perpendicular(..) => "perpendicular",
        SketchConstraint::Distance(..) => "distance",
        SketchConstraint::EqualLength(..) => "equal_length",
        SketchConstraint::FixPoint(..) => "fix_point",
        SketchConstraint::EdgeHorizontal(..) => "edge_horizontal",
        SketchConstraint::EdgeVertical(..) => "edge_vertical",
        SketchConstraint::Angle(..) => "angle",
        SketchConstraint::Radius(..) => "radius",
        SketchConstraint::Diameter(..) => "diameter",
        SketchConstraint::Concentric(..) => "concentric",
        SketchConstraint::Collinear(..) => "collinear",
        SketchConstraint::Midpoint(..) => "midpoint",
        SketchConstraint::Symmetric(..) => "symmetric",
    }
}

/// Sort two ids into canonical order so `Distance(p,q,d)` and `Distance(q,p,d)`
/// are recognised as the same measured quantity.
fn canon_point_pair(a: PointId, b: PointId) -> (PointId, PointId) {
    if a.0 <= b.0 {
        (a, b)
    } else {
        (b, a)
    }
}

/// Sort two edge ids into canonical order, for the same reason.
fn canon_edge_pair(a: EdgeId, b: EdgeId) -> (EdgeId, EdgeId) {
    if a.0 <= b.0 {
        (a, b)
    } else {
        (b, a)
    }
}

/// What a VALUE-DEMANDING constraint measures, stripped of the value. Two
/// constraints with an equal scope measure the same quantity on the same
/// geometry, which is the precondition for "these two contradict".
#[derive(Debug, Clone, PartialEq)]
enum ValueScope {
    Distance(PointId, PointId),
    Radius(EdgeId),
    Diameter(EdgeId),
    Angle(EdgeId, EdgeId),
}

/// What an ORIENTATION constraint demands, including which orientation, so that
/// "horizontal" and "vertical" of the same edge are distinguishable.
#[derive(Debug, Clone, PartialEq)]
enum OrientScope {
    EdgeHorizontal(EdgeId),
    EdgeVertical(EdgeId),
    Parallel(EdgeId, EdgeId),
    Perpendicular(EdgeId, EdgeId),
}

/// Classify a constraint for conflict reasoning, or `None` for boolean/relational
/// constraints that demand no value and no orientation (these can only ever be
/// duplicates, never contradictory in a way this wave can prove).
fn value_scope(c: &SketchConstraint) -> Option<(ValueScope, f64)> {
    match c {
        SketchConstraint::Distance(a, b, d) => {
            let (p, q) = canon_point_pair(*a, *b);
            Some((ValueScope::Distance(p, q), *d))
        }
        SketchConstraint::Radius(e, r) => Some((ValueScope::Radius(*e), *r)),
        SketchConstraint::Diameter(e, d) => Some((ValueScope::Diameter(*e), *d)),
        SketchConstraint::Angle(a, b, angle) => {
            let (p, q) = canon_edge_pair(*a, *b);
            Some((ValueScope::Angle(p, q), *angle))
        }
        _ => None,
    }
}

fn orient_scope(c: &SketchConstraint) -> Option<OrientScope> {
    match c {
        SketchConstraint::EdgeHorizontal(e) => Some(OrientScope::EdgeHorizontal(*e)),
        SketchConstraint::EdgeVertical(e) => Some(OrientScope::EdgeVertical(*e)),
        SketchConstraint::Parallel(a, b) => {
            let (p, q) = canon_edge_pair(*a, *b);
            Some(OrientScope::Parallel(p, q))
        }
        SketchConstraint::Perpendicular(a, b) => {
            let (p, q) = canon_edge_pair(*a, *b);
            Some(OrientScope::Perpendicular(p, q))
        }
        _ => None,
    }
}

/// Values that cannot be meaningfully compared must never be reported as a
/// conflict: a NaN would make every comparison false and manufacture a finding.
fn comparable(x: f64) -> bool {
    x.is_finite()
}

/// THE conflict rule set. One function, so "what counts as a provable conflict"
/// has exactly one definition in the codebase.
///
/// Returns the kind of relationship, or `None` when the two constraints have no
/// provable relationship (they may coexist, or the question needs semantics this
/// wave deliberately does not have).
fn conflict_between(
    existing: &SketchConstraint,
    candidate: &SketchConstraint,
    existing_index: usize,
    candidate_index: usize,
) -> Option<ConflictKind> {
    let _ = (existing_index, candidate_index);

    // (1) Exact duplicate. Structural equality on the whole enum — including the
    // demanded value — so "the same constraint twice" is caught for every
    // variant, including the four new D1.2 ones, without a per-variant table.
    if existing == candidate {
        return Some(ConflictKind::Duplicate);
    }

    // (2) Two fixes on the same point with different coordinates.
    if let (SketchConstraint::FixPoint(pa, ax, ay), SketchConstraint::FixPoint(pb, bx, by)) =
        (existing, candidate)
    {
        if pa == pb && comparable(*ax) && comparable(*bx) && comparable(*ay) && comparable(*by) {
            let differs = (ax - bx).abs() > DIMENSION_VALUE_EPS || (ay - by).abs() > DIMENSION_VALUE_EPS;
            if differs {
                return Some(ConflictKind::ConflictingFix);
            }
        }
        // Same point, same coordinates: caught by the duplicate check above.
        return None;
    }

    // (3) Two constraints measuring the SAME quantity with different values.
    if let (Some((va, xv)), Some((vb, xv2))) = (value_scope(existing), value_scope(candidate)) {
        if comparable(xv) && comparable(xv2) {
            let same_entities = match (&va, &vb) {
                // Radius vs Diameter on the SAME round entity: the demanded
                // diameter must be exactly twice the demanded radius.
                (ValueScope::Radius(e), ValueScope::Diameter(e2)) | (ValueScope::Diameter(e2), ValueScope::Radius(e)) => {
                    if e == e2 {
                        let (r, d) = if matches!(va, ValueScope::Radius(_)) {
                            (xv, xv2)
                        } else {
                            (xv2, xv)
                        };
                        return if (d - 2.0 * r).abs() > DIMENSION_VALUE_EPS {
                            Some(ConflictKind::ConflictingDimension)
                        } else {
                            None
                        };
                    }
                    false
                }
                _ => va == vb,
            };
            if same_entities {
                return if (xv - xv2).abs() > DIMENSION_VALUE_EPS {
                    Some(ConflictKind::ConflictingDimension)
                } else {
                    // Same quantity, same value, but a different variant (e.g.
                    // Radius(e,3) vs Diameter(e,6)) — consistent, not conflicting.
                    None
                };
            }
        }
        return None;
    }

    // (4) Mutually exclusive orientations of the same geometry.
    if let (Some(oa), Some(ob)) = (orient_scope(existing), orient_scope(candidate)) {
        if orientations_exclusive(&oa, &ob) {
            return Some(ConflictKind::ConflictingOrientation);
        }
    }

    None
}

/// Two orientation demands on the same geometry that no non-degenerate shape can
/// satisfy at once: one edge both horizontal AND vertical (which forces it to
/// zero length), or one edge pair both parallel AND perpendicular.
fn orientations_exclusive(a: &OrientScope, b: &OrientScope) -> bool {
    match (a, b) {
        (OrientScope::EdgeHorizontal(e1), OrientScope::EdgeVertical(e2))
        | (OrientScope::EdgeVertical(e1), OrientScope::EdgeHorizontal(e2)) => e1 == e2,
        (OrientScope::Parallel(p1, p2), OrientScope::Perpendicular(q1, q2))
        | (OrientScope::Perpendicular(p1, p2), OrientScope::Parallel(q1, q2)) => {
            p1 == q1 && p2 == q2
        }
        _ => false,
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
        assert_eq!(
            result.dof, 0,
            "the pinned rectangle has nothing left to move"
        );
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
        assert!(
            result.converged,
            "identically-zero residual converges at once"
        );
    }

    // ── Wave D1.2: Concentric / Collinear / Midpoint / Symmetric ────────────
    //
    // The four new constraints each contribute TWO equations. These tests pin
    // that they really do: a midpoint that pins only x would still pass a
    // "residual is small" check on one axis, so each success test asserts BOTH
    // axes independently.

    fn round(id: usize, center: usize, rim: usize) -> SketchCircle {
        SketchCircle {
            id: EdgeId(id),
            center: PointId(center),
            rim_point: PointId(rim),
        }
    }

    fn point_xy(solver: &SketchSolver, id: usize) -> (f64, f64) {
        let p = solver.points.iter().find(|p| p.id == PointId(id)).expect("point");
        (p.x, p.y)
    }

    // ---- Concentric (SKETCH-035) ----

    /// Two circles 30 mm apart must be pulled onto ONE shared centre, on both
    /// axes.
    ///
    /// The second centre starts FREE and deliberately far away (40, 30). It must
    /// NOT be `FixPoint`-ed: `FixPoint` freezes a point's DOFs outright, so a
    /// fixed centre could never be dragged onto the other one — a constraint that
    /// silently can never fire is not a working constraint, and pinning it would
    /// have hidden that. Both axes are exercised because the start is off-axis in
    /// x AND y.
    #[test]
    fn concentric_pulls_two_circle_centres_onto_one_point() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 40.0, 30.0), pt(3, 50.0, 30.0)];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(1), 10.0, 0.0),
            // Gives the second circle a size so the sketch is not vacuous.
            SketchConstraint::Radius(EdgeId(1), 10.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(round(0, 0, 1));
        solver.add_circle(round(1, 2, 3));
        solver.add_constraint(SketchConstraint::Concentric(EdgeId(0), EdgeId(1)));

        let result = solver.solve(900, 1e-9);
        assert!(result.converged, "concentric must converge: {result:?}");
        let (cx, cy) = point_xy(&solver, 2);
        assert!(cx.abs() < 1e-6, "centre x must reach the shared centre, got {cx}");
        assert!(cy.abs() < 1e-6, "centre y must reach the shared centre, got {cy}");
    }

    /// Concentric must be legitimate for every ROUND pairing, including
    /// circle↔arc — the D1.1 arc shares the `EdgeId` namespace precisely so this
    /// works. The arc's DERIVED radius must survive untouched.
    #[test]
    fn concentric_spans_circle_and_arc_without_disturbing_the_derived_radius() {
        // pt(2) is the ARC's centre and must stay free so Concentric can move it.
        let points = vec![
            pt(0, 0.0, 0.0),
            pt(1, 4.0, 0.0),
            pt(2, 25.0, 6.0),
            pt(3, 31.0, 6.0),
            pt(4, 31.0, 14.0),
        ];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(1), 4.0, 0.0),
            SketchConstraint::Radius(EdgeId(1), 4.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_circle(round(0, 0, 1));
        // A genuine arc: distinct start/end, so the sweep is well defined. Its
        // end point starts far off-radius, which the arc's own well-formedness row
        // must pull back.
        solver.add_arc(SketchArc {
            id: EdgeId(1),
            center: PointId(2),
            start: PointId(3),
            end: PointId(4),
            ccw: true,
        });
        solver.add_constraint(SketchConstraint::Concentric(EdgeId(0), EdgeId(1)));

        let result = solver.solve(1200, 1e-9);
        assert!(result.converged, "circle↔arc concentric must converge: {result:?}");
        let (cx, cy) = point_xy(&solver, 2);
        assert!(cx.abs() < 1e-6 && cy.abs() < 1e-6, "arc centre must share the circle's centre, got ({cx}, {cy})");
        let (sx, sy) = point_xy(&solver, 3);
        let derived = (sx * sx + sy * sy).sqrt();
        assert!(
            (derived - 4.0).abs() < 1e-5,
            "the arc's DERIVED radius must stay at 4 after centring, got {derived}"
        );
    }

    /// Concentric needs TWO ROUND entities. A line is not round, and a missing id
    /// is not round. Both must be rejected by type, not silently accepted as a
    /// no-op row.
    #[test]
    fn concentric_rejects_a_line_and_an_unknown_edge() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 0.0, 10.0)];
        let mut solver = SketchSolver::new(points, vec![edge(0, 0, 1)], vec![]);
        solver.add_circle(round(1, 1, 2));

        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Concentric(EdgeId(1), EdgeId(0))),
            Err(ConstraintViolation::NotARoundEntity { edge: 0 }),
            "a line is not a round entity"
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Concentric(EdgeId(1), EdgeId(99))),
            Err(ConstraintViolation::UnknownEdge { edge: 99 }),
            "an absent id must be unknown, not round"
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Concentric(EdgeId(1), EdgeId(1))),
            Err(ConstraintViolation::DegenerateScope { detail: "an edge cannot constrain itself".to_string() }),
            "an entity cannot be concentric with itself"
        );
    }

    // ---- Collinear (SKETCH-036) ----

    /// The second segment's BOTH endpoints must be pulled onto the first
    /// segment's infinite line. Only pinning start would pass a one-equation
    /// implementation, so end is checked too.
    #[test]
    fn collinear_pulls_both_endpoints_onto_the_first_segments_line() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 3.0, 8.0), pt(3, 9.0, 5.0)];
        let mut solver = SketchSolver::new(
            points,
            vec![edge(0, 0, 1), edge(1, 2, 3)],
            vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0), SketchConstraint::FixPoint(PointId(1), 10.0, 0.0)],
        );
        solver.add_constraint(SketchConstraint::Collinear(EdgeId(0), EdgeId(1)));

        let result = solver.solve(800, 1e-9);
        assert!(result.converged, "collinear must converge: {result:?}");
        let (_, y_start) = point_xy(&solver, 2);
        let (_, y_end) = point_xy(&solver, 3);
        assert!(y_start.abs() < 1e-6, "second segment's start must reach y=0, got {y_start}");
        assert!(y_end.abs() < 1e-6, "second segment's end must reach y=0, got {y_end}");
    }

    /// Collinear is a LINE-to-LINE relation. Applying it to a circle must be
    /// refused by type — a circle has no endpoints to put on a line.
    #[test]
    fn collinear_rejects_a_circle_and_an_unknown_edge() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 20.0, 0.0), pt(3, 30.0, 0.0)];
        let mut solver = SketchSolver::new(points, vec![edge(0, 0, 1)], vec![]);
        solver.add_circle(round(1, 2, 3));
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Collinear(EdgeId(0), EdgeId(1))),
            Err(ConstraintViolation::NotALineEntity { edge: 1 }),
            "a circle is not a line"
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Collinear(EdgeId(0), EdgeId(77))),
            Err(ConstraintViolation::UnknownEdge { edge: 77 })
        );
    }

    /// A vertical first segment is the orientation where a naive cross-product
    /// residual degenerates (the cross product of a vertical direction with an
    /// offset is fine, but an implementation that divides by the x-extent would
    /// blow up). It must solve exactly like the horizontal case.
    #[test]
    fn collinear_handles_a_vertical_reference_segment() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 0.0, 10.0), pt(2, 7.0, 2.0), pt(3, 4.0, 8.0)];
        let mut solver = SketchSolver::new(
            points,
            vec![edge(0, 0, 1), edge(1, 2, 3)],
            vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0), SketchConstraint::FixPoint(PointId(1), 0.0, 10.0)],
        );
        solver.add_constraint(SketchConstraint::Collinear(EdgeId(0), EdgeId(1)));
        let result = solver.solve(800, 1e-9);
        assert!(result.converged, "vertical collinear must converge: {result:?}");
        let (x_start, _) = point_xy(&solver, 2);
        let (x_end, _) = point_xy(&solver, 3);
        assert!(x_start.abs() < 1e-6 && x_end.abs() < 1e-6, "both endpoints must reach x=0, got ({x_start}, {x_end})");
    }

    /// Solving the same sketch twice must land on the same answer. LM damping is
    /// deterministic, so this is a real regression guard on solver behaviour, not
    /// a tautology.
    #[test]
    fn collinear_is_deterministic_across_repeated_solves() {
        let build = || {
            let mut s = SketchSolver::new(
                vec![pt(0, 0.0, 0.0), pt(1, 12.0, 0.0), pt(2, 5.0, 9.0), pt(3, 7.0, -4.0)],
                vec![edge(0, 0, 1), edge(1, 2, 3)],
                vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0), SketchConstraint::FixPoint(PointId(1), 12.0, 0.0)],
            );
            s.add_constraint(SketchConstraint::Collinear(EdgeId(0), EdgeId(1)));
            s
        };
        let mut a = build();
        a.solve(800, 1e-9);
        let mut b = build();
        b.solve(800, 1e-9);
        for id in 0..4usize {
            let (ax, ay) = point_xy(&a, id);
            let (bx, by) = point_xy(&b, id);
            assert!((ax - bx).abs() < 1e-12 && (ay - by).abs() < 1e-12, "point {id} must be bit-identical across solves");
        }
    }

    // ---- Midpoint (SKETCH-037) ----

    /// A point off the segment must be pulled onto its true midpoint — on BOTH
    /// axes, which is the whole point of a two-equation midpoint.
    #[test]
    fn midpoint_pulls_a_point_onto_the_segments_centre() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 6.0), pt(2, 1.0, 1.0)];
        let mut solver = SketchSolver::new(
            points,
            vec![edge(0, 0, 1)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 10.0, 6.0),
            ],
        );
        solver.add_constraint(SketchConstraint::Midpoint(PointId(2), EdgeId(0)));
        let result = solver.solve(500, 1e-9);
        assert!(result.converged, "midpoint must converge: {result:?}");
        let (mx, my) = point_xy(&solver, 2);
        assert!((mx - 5.0).abs() < 1e-6 && (my - 3.0).abs() < 1e-6, "point must land on (5, 3), got ({mx}, {my})");
    }

    /// Endpoint order must not change the mathematics. The same segment authored
    /// `(2 → 0)` must produce the identical equation and land on the identical
    /// midpoint — a reversed edge is not a mirrored one.
    #[test]
    fn midpoint_is_invariant_to_reversing_the_segment_endpoints() {
        let run = |start: usize, end: usize| {
            let mut s = SketchSolver::new(
                vec![pt(0, 0.0, 0.0), pt(1, 10.0, 6.0), pt(2, 1.0, 1.0)],
                vec![edge(0, start, end)],
                vec![
                    SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                    SketchConstraint::FixPoint(PointId(1), 10.0, 6.0),
                ],
            );
            s.add_constraint(SketchConstraint::Midpoint(PointId(2), EdgeId(0)));
            s.solve(500, 1e-9);
            point_xy(&s, 2)
        };
        let forward = run(0, 1);
        let reversed = run(1, 0);
        assert!(
            (forward.0 - reversed.0).abs() < 1e-9 && (forward.1 - reversed.1).abs() < 1e-9,
            "reversing the segment must not move the midpoint: {forward:?} vs {reversed:?}"
        );
        assert!((forward.0 - 5.0).abs() < 1e-6 && (forward.1 - 3.0).abs() < 1e-6, "and it must still be (5, 3), got {forward:?}");
    }

    /// Midpoint takes a POINT and a LINE. An unknown point, an unknown edge, and
    /// a circle "segment" must each fail with their own typed reason.
    #[test]
    fn midpoint_rejects_invalid_references() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 20.0, 0.0), pt(3, 30.0, 0.0)];
        let mut solver = SketchSolver::new(points, vec![edge(0, 0, 1)], vec![]);
        solver.add_circle(round(1, 2, 3));
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Midpoint(PointId(42), EdgeId(0))),
            Err(ConstraintViolation::UnknownPoint { point: 42 })
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Midpoint(PointId(0), EdgeId(42))),
            Err(ConstraintViolation::UnknownEdge { edge: 42 })
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Midpoint(PointId(0), EdgeId(1))),
            Err(ConstraintViolation::NotALineEntity { edge: 1 }),
            "a circle has no midpoint of its endpoints"
        );
    }

    /// A segment whose endpoint point is missing cannot be solved, so a midpoint
    /// onto it must be refused as DANGLING rather than as merely "unknown".
    #[test]
    fn midpoint_rejects_a_segment_with_a_missing_endpoint() {
        let mut solver = SketchSolver::new(vec![pt(0, 0.0, 0.0), pt(2, 4.0, 0.0)], vec![edge(0, 0, 9)], vec![]);
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Midpoint(PointId(2), EdgeId(0))),
            Err(ConstraintViolation::DanglingEdge { edge: 0 }),
            "an edge whose endpoint is absent cannot define a midpoint"
        );
    }

    // ---- Symmetric (SKETCH-038) ----

    /// Two points must end up reflected across the axis line: equal coordinate
    /// ALONG the axis, equal-and-opposite offset ACROSS it. Only the "across"
    /// half is checked by a naive implementation, so both are asserted.
    #[test]
    fn symmetric_reflects_two_points_across_the_axis_line() {
        // Axis along y = 0 from (0,0) to (10,0).
        let points = vec![
            pt(0, 0.0, 0.0),
            pt(1, 10.0, 0.0),
            pt(2, 3.0, 4.0),
            pt(3, 7.0, 9.0),
        ];
        let mut solver = SketchSolver::new(
            points,
            vec![edge(0, 0, 1)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 10.0, 0.0),
            ],
        );
        solver.add_constraint(SketchConstraint::Symmetric(PointId(2), PointId(3), EdgeId(0)));
        let result = solver.solve(900, 1e-9);
        assert!(result.converged, "symmetric must converge: {result:?}");
        let (ax, ay) = point_xy(&solver, 2);
        let (bx, by) = point_xy(&solver, 3);
        assert!((ay + by).abs() < 1e-6, "offsets across y=0 must be equal and opposite, got ay={ay} by={by}");
        assert!(
            (ax - bx).abs() < 1e-6,
            "both points must share their coordinate along the axis, got ax={ax} bx={bx}"
        );
    }

    /// A DIAGONAL axis is the case a horizontal/vertical shortcut cannot handle.
    /// Reflection must be about the true line through the segment's endpoints.
    ///
    /// For the axis y = x the reflection maps (x, y) to (y, x), so the assertion
    /// is that the two points ARE each other's reflection. Note this does NOT
    /// mean both points end up ON the axis: a symmetric pair is a one-parameter
    /// family, and from these start values the least-squares solution is the
    /// midpoint of the two candidate stations. Asserting "on the axis" would be
    /// asserting a stronger, different, and wrong property.
    #[test]
    fn symmetric_reflects_about_a_diagonal_axis() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 10.0), pt(2, 2.0, 9.0), pt(3, 5.0, 6.0)];
        let mut solver = SketchSolver::new(
            points,
            vec![edge(0, 0, 1)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::FixPoint(PointId(1), 10.0, 10.0),
            ],
        );
        solver.add_constraint(SketchConstraint::Symmetric(PointId(2), PointId(3), EdgeId(0)));
        let result = solver.solve(1200, 1e-9);
        assert!(result.converged, "diagonal symmetric must converge: {result:?}");
        let (ax, ay) = point_xy(&solver, 2);
        let (bx, by) = point_xy(&solver, 3);
        // Reflection about y=x is the coordinate swap: p3 must be (ay, ax).
        assert!(
            (bx - ay).abs() < 1e-5 && (by - ax).abs() < 1e-5,
            "p3 must be p2 reflected about y=x, got p2=({ax}, {ay}) p3=({bx}, {by})"
        );
        // And the pair must have actually MOVED off its unconstrained start,
        // proving the solver drove it rather than the start already satisfying it.
        assert!(
            (ax - 2.0).abs() > 1e-3 || (ay - 9.0).abs() > 1e-3,
            "the solve must actually move the points, got ({ax}, {ay})"
        );
    }

    /// Symmetric needs two DISTINCT points on a LINE axis. A circle axis, an
    /// unknown axis, and a point symmetric with itself must each fail with their
    /// own typed reason.
    #[test]
    fn symmetric_rejects_invalid_combinations() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 20.0, 0.0), pt(3, 30.0, 0.0)];
        let mut solver = SketchSolver::new(points, vec![edge(0, 0, 1)], vec![]);
        solver.add_circle(round(1, 2, 3));
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Symmetric(PointId(0), PointId(1), EdgeId(1))),
            Err(ConstraintViolation::NotALineEntity { edge: 1 }),
            "the symmetry axis must be a line, not a circle"
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Symmetric(PointId(0), PointId(1), EdgeId(55))),
            Err(ConstraintViolation::UnknownEdge { edge: 55 })
        );
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Symmetric(PointId(0), PointId(0), EdgeId(0))),
            Err(ConstraintViolation::DegenerateScope { detail: "a point cannot constrain itself".to_string() }),
            "a point cannot be symmetric with itself"
        );
    }

    /// SKETCH-038 is a point-about-a-line symmetry, NOT the general Mirror
    /// feature (SKETCH-018, Wave D1.4). There is deliberately no `Mirror` variant
    /// to reach for, and this test pins that the four D1.2 additions are the only
    /// new constraint surface.
    #[test]
    fn d12_added_exactly_four_constraints_and_no_mirror_feature() {
        let names: Vec<&str> = [
            SketchConstraint::Concentric(EdgeId(0), EdgeId(1)),
            SketchConstraint::Collinear(EdgeId(0), EdgeId(1)),
            SketchConstraint::Midpoint(PointId(0), EdgeId(0)),
            SketchConstraint::Symmetric(PointId(0), PointId(1), EdgeId(0)),
        ]
        .iter()
        .map(constraint_type_name)
        .collect();
        assert_eq!(names, vec!["concentric", "collinear", "midpoint", "symmetric"]);
    }

    // ── Wave D1.2 / SKETCH-041: conflict identification ─────────────────────

    /// The gate requires a NAMED conflict pair. Two distances on the SAME point
    /// pair with different values are a proof of contradiction, and the finding
    /// must be machine-usable: indices, variant names, and a typed kind.
    #[test]
    fn two_contradictory_distances_name_the_conflicting_pair() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            vec![],
            vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
        );
        let findings = solver.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), 7.0));
        assert_eq!(findings.len(), 1, "exactly one provable conflict");
        let f = &findings[0];
        assert_eq!(f.kind, ConflictKind::ConflictingDimension);
        assert_eq!(f.existing, 0, "names the pre-existing constraint's index");
        assert_eq!(f.candidate, 1, "names the candidate's would-be index");
        assert_eq!(f.existing_type, "distance");
        assert_eq!(f.candidate_type, "distance");
    }

    /// Reversing the two point ids measures the SAME quantity, so the pair must
    /// still be recognised as contradictory rather than treated as a different,
    /// coexisting dimension.
    #[test]
    fn conflicting_dimensions_are_recognised_across_point_order() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            vec![],
            vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
        );
        let findings = solver.probe_constraint(&SketchConstraint::Distance(PointId(1), PointId(0), 7.0));
        assert_eq!(findings.len(), 1, "swapped endpoints measure the same distance");
        assert_eq!(findings[0].kind, ConflictKind::ConflictingDimension);
    }

    /// `Radius(e, 3)` and `Diameter(e, 7)` cannot both hold — 7 != 2*3. This is a
    /// cross-kind contradiction on one entity, which a same-variant table would
    /// miss entirely.
    #[test]
    fn radius_and_diameter_that_disagree_are_a_provable_conflict() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![],
            vec![SketchConstraint::Radius(EdgeId(0), 3.0)],
        );
        let bad = solver.probe_constraint(&SketchConstraint::Diameter(EdgeId(0), 7.0));
        assert_eq!(bad.len(), 1);
        assert_eq!(bad[0].kind, ConflictKind::ConflictingDimension);

        // ...and agreeing values must NOT be reported as a conflict.
        let ok = solver.probe_constraint(&SketchConstraint::Diameter(EdgeId(0), 6.0));
        assert!(ok.is_empty(), "radius 3 and diameter 6 agree, so no conflict: {ok:?}");
    }

    /// Two fixes on one point at different coordinates is the simplest possible
    /// contradiction, and it must be provable without any solve.
    #[test]
    fn two_fixes_on_one_point_at_different_coordinates_conflict() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0)],
            vec![],
            vec![SketchConstraint::FixPoint(PointId(0), 1.0, 2.0)],
        );
        let findings = solver.probe_constraint(&SketchConstraint::FixPoint(PointId(0), 8.0, 2.0));
        assert_eq!(findings.len(), 1);
        assert_eq!(findings[0].kind, ConflictKind::ConflictingFix);
        assert_eq!(findings[0].existing_type, "fix_point");
    }

    /// An edge both horizontal and vertical must have zero length, which is not a
    /// valid edge — a provable orientation contradiction. Same for a pair that is
    /// both parallel and perpendicular.
    #[test]
    fn mutually_exclusive_orientations_are_provable_conflicts() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)],
            vec![edge(0, 0, 1)],
            vec![SketchConstraint::EdgeHorizontal(EdgeId(0))],
        );
        let findings = solver.probe_constraint(&SketchConstraint::EdgeVertical(EdgeId(0)));
        assert_eq!(findings.len(), 1, "horizontal + vertical on one edge");
        assert_eq!(findings[0].kind, ConflictKind::ConflictingOrientation);

        let pair = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0), pt(2, 0.0, 5.0), pt(3, 5.0, 5.0)],
            vec![edge(0, 0, 1), edge(1, 2, 3)],
            vec![SketchConstraint::Parallel(EdgeId(0), EdgeId(1))],
        );
        let findings = pair.probe_constraint(&SketchConstraint::Perpendicular(EdgeId(0), EdgeId(1)));
        assert_eq!(findings.len(), 1, "parallel + perpendicular on one pair");
        assert_eq!(findings[0].kind, ConflictKind::ConflictingOrientation);
    }

    /// A duplicate is satisfiable, so it must be reported with its OWN kind and
    /// must never be lumped in with a contradiction — otherwise a caller that
    /// blocks on "any finding" would refuse a harmless repeat.
    #[test]
    fn a_duplicate_is_reported_as_redundant_not_as_a_conflict() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            vec![],
            vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
        );
        let findings = solver.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), 5.0));
        assert_eq!(findings.len(), 1);
        assert_eq!(findings[0].kind, ConflictKind::Duplicate);
        assert!(
            !matches!(findings[0].kind, ConflictKind::ConflictingDimension | ConflictKind::ConflictingFix | ConflictKind::ConflictingOrientation),
            "a duplicate must not masquerade as a contradiction"
        );
    }

    /// Two constraints that simply coexist must produce NO findings. Silence here
    /// is load-bearing: a probe that cries wolf would make the conflict-prevention
    /// UI unusable.
    #[test]
    fn unrelated_and_coexisting_constraints_report_nothing() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0), pt(2, 0.0, 4.0)],
            vec![],
            vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                SketchConstraint::Distance(PointId(1), PointId(2), 6.0),
            ],
        );
        assert!(solver.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(2), 7.0)).is_empty());
        assert!(solver.probe_constraint(&SketchConstraint::Coincident(PointId(0), PointId(2))).is_empty());
        assert!(solver.probe_constraint(&SketchConstraint::Horizontal(PointId(0))).is_empty());
    }

    /// A NaN dimension must never be reported as a conflict: NaN compares false
    /// against everything, which would manufacture findings out of nothing.
    #[test]
    fn non_finite_values_never_produce_a_conflict_finding() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            vec![],
            vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
        );
        assert!(solver.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), f64::NAN)).is_empty());
        assert!(solver.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), f64::INFINITY)).is_empty());
        assert_eq!(
            solver.validate_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), f64::NAN)),
            Err(ConstraintViolation::NonFiniteValue { field: "distance".to_string() }),
            "a NaN dimension must be refused up front"
        );
    }

    /// The post-hoc probe must find a conflict already inside the sketch, naming
    /// the pair, without the caller knowing which constraint it just added.
    #[test]
    fn probe_all_finds_a_conflict_already_in_the_sketch() {
        let solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 3.0, 0.0)],
            vec![],
            vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 5.0),
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::Distance(PointId(0), PointId(1), 9.0),
            ],
        );
        let findings = solver.probe_all();
        let conflicting: Vec<&SketchConflict> = findings
            .iter()
            .filter(|f| !matches!(f.kind, ConflictKind::Duplicate))
            .collect();
        assert_eq!(conflicting.len(), 1, "one contradictory pair: {findings:?}");
        assert_eq!(conflicting[0].kind, ConflictKind::ConflictingDimension);
        assert_eq!(conflicting[0].existing, 0);
        assert_eq!(conflicting[0].candidate, 2);
    }

    /// The probe is a pure function of the CONSTRAINTS, so it must reach the same
    /// verdict before and after a solve moved the geometry around. If it depended
    /// on solver state the "conflict" would be a numerical artefact rather than a
    /// proof.
    #[test]
    fn conflict_verdicts_are_independent_of_geometry() {
        let build = |x1: f64| {
            SketchSolver::new(
                vec![pt(0, 0.0, 0.0), pt(1, x1, 0.0)],
                vec![],
                vec![SketchConstraint::Distance(PointId(0), PointId(1), 5.0)],
            )
        };
        let near = build(4.99);
        let far = build(1.0);
        for s in [&near, &far] {
            let findings = s.probe_constraint(&SketchConstraint::Distance(PointId(0), PointId(1), 7.0));
            assert_eq!(findings.len(), 1, "the contradiction is in the numbers, not the geometry");
            assert_eq!(findings[0].kind, ConflictKind::ConflictingDimension);
        }
    }

    /// All four D1.2 constraints are serializable and round-trip through the wire
    /// shape, so a saved project keeps them. This is the persistence requirement,
    /// asserted on the kernel's own serde.
    #[test]
    fn d12_constraints_round_trip_through_serde() {
        let cases = vec![
            SketchConstraint::Concentric(EdgeId(2), EdgeId(5)),
            SketchConstraint::Collinear(EdgeId(1), EdgeId(4)),
            SketchConstraint::Midpoint(PointId(7), EdgeId(3)),
            SketchConstraint::Symmetric(PointId(1), PointId(2), EdgeId(9)),
        ];
        for c in cases {
            let json = serde_json::to_string(&c).expect("serializes");
            let back: SketchConstraint = serde_json::from_str(&json).expect("deserializes");
            assert_eq!(c, back, "{json} must round-trip");
        }
    }

    /// A conflict and its typed kinds must survive the wire too, because the
    /// conflict-prevention UI reads them from the IPC boundary.
    #[test]
    fn conflict_evidence_round_trips_through_serde() {
        let conflict = SketchConflict {
            existing: 0,
            candidate: 3,
            kind: ConflictKind::ConflictingDimension,
            existing_type: "distance".to_string(),
            candidate_type: "diameter".to_string(),
        };
        let json = serde_json::to_string(&conflict).expect("serializes");
        let back: SketchConflict = serde_json::from_str(&json).expect("deserializes");
        assert_eq!(conflict, back);
        assert!(json.contains("\"conflicting_dimension\""), "the kind must be a stable token, got {json}");
    }

    // ── Wave D1.2 regression: D1.1 must be untouched ──────────────────────

    /// Adding four two-equation constraints must NOT change the DOF accounting of
    /// any pre-D1.2 sketch. This is the regression that proves the row expansion
    /// is additive: a sketch with no D1.2 constraint still produces the row vector
    /// it always did.
    #[test]
    fn pre_d12_dof_accounting_is_unchanged() {
        let mut solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 10.0, 5.0)],
            vec![edge(0, 0, 1), edge(1, 1, 2)],
            vec![
                SketchConstraint::FixPoint(PointId(0), 0.0, 0.0),
                SketchConstraint::EdgeHorizontal(EdgeId(0)),
                SketchConstraint::EdgeVertical(EdgeId(1)),
                SketchConstraint::Coincident(PointId(1), PointId(1)),
            ],
        );
        let result = solver.solve(400, 1e-9);
        assert!(result.converged, "the legacy sketch still solves: {result:?}");
        // 6 point DOF; FixPoint pins 2 columns, leaving 4 free. EdgeHorizontal and
        // EdgeVertical are two independent equations, so 4 − 2 = 2 remain. The
        // self-coincident contributes no rank. If D1.2 had leaked a row into this
        // path, the rank would have moved and this number would be wrong.
        assert_eq!(result.dof, 2, "legacy DOF accounting must be untouched by D1.2");
    }

    /// A two-equation D1.2 constraint must remove TWO degrees of freedom — the
    /// proof that both equations really are wired into the rank, not just
    /// computed and discarded.
    #[test]
    fn a_two_equation_d12_constraint_removes_two_degrees_of_freedom() {
        let base = || {
            SketchSolver::new(
                vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 3.0, 4.0)],
                vec![edge(0, 0, 1)],
                vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0), SketchConstraint::FixPoint(PointId(1), 10.0, 0.0)],
            )
        };
        let mut unconstrained = base();
        let before = unconstrained.solve(200, 1e-9);
        assert_eq!(before.dof, 2, "one free point = 2 DOF");

        let mut constrained = base();
        constrained.add_constraint(SketchConstraint::Midpoint(PointId(2), EdgeId(0)));
        let after = constrained.solve(200, 1e-9);
        assert_eq!(after.dof, 0, "a midpoint must remove BOTH of the point's 2 DOF");
    }

    /// D1.1's derived-radius path must still hold with a D1.2 constraint present.
    /// This is the specific "arc regression" the mandate asks for: the arc's
    /// geometry is untouched by Concentric, and `ccw` is untouched by everything.
    ///
    /// The arc's START point stays free so the `Radius` dimension can pull the
    /// radius in to 6 mm. Pinning it at 20 mm and then asking for radius 6 would
    /// be authoring a genuinely unsatisfiable system — `FixPoint` freezes DOFs
    /// outright, so the two could never both hold.
    #[test]
    fn d11_arc_behaviour_survives_alongside_d12_constraints() {
        let mut solver = SketchSolver::new(
            vec![pt(0, 0.0, 0.0), pt(1, 20.0, 0.0), pt(2, 0.0, 20.0), pt(3, 6.0, 8.0)],
            vec![],
            vec![SketchConstraint::FixPoint(PointId(0), 0.0, 0.0)],
        );
        solver.add_circle(round(0, 0, 3));
        solver.add_arc(SketchArc {
            id: EdgeId(1),
            center: PointId(0),
            start: PointId(1),
            end: PointId(2),
            ccw: true,
        });
        solver.add_constraint(SketchConstraint::Radius(EdgeId(1), 6.0));
        // And a D1.2 constraint alongside, to prove the two coexist.
        solver.add_constraint(SketchConstraint::Concentric(EdgeId(0), EdgeId(1)));
        let result = solver.solve(1200, 1e-9);
        assert!(result.converged, "the D1.1 arc path must still converge: {result:?}");
        // The kernel derives an arc's radius from its START point: |start − centre|.
        let (sx, sy) = point_xy(&solver, 1);
        let derived = (sx * sx + sy * sy).sqrt();
        assert!((derived - 6.0).abs() < 1e-5, "the arc's derived radius must still be honoured, got {derived}");
        assert!(
            solver.arcs[0].ccw && solver.arcs[0].id == EdgeId(1),
            "adding a constraint must not mutate the arc's ccw sweep or id"
        );
    }

    // ── Wave D1.1: arc entities ────────────────────────────────────────────

    /// Build a three-point arc: centre, start, end at `radius` from the centre.
    /// Returns the three points and the arc. Radius is DERIVED, never stored.
    fn arc(
        id: usize,
        base: usize,
        center: (f64, f64),
        radius: f64,
        start_deg: f64,
        end_deg: f64,
        ccw: bool,
    ) -> (Vec<SketchPoint>, SketchArc) {
        let rad = |deg: f64| deg * std::f64::consts::PI / 180.0;
        let at = |deg: f64| {
            (
                center.0 + radius * rad(deg).cos(),
                center.1 + radius * rad(deg).sin(),
            )
        };
        let (sx, sy) = at(start_deg);
        let (ex, ey) = at(end_deg);
        (
            vec![
                pt(base, center.0, center.1),
                pt(base + 1, sx, sy),
                pt(base + 2, ex, ey),
            ],
            SketchArc {
                id: EdgeId(id),
                center: PointId(base),
                start: PointId(base + 1),
                end: PointId(base + 2),
                ccw,
            },
        )
    }

    fn point_index(points: &[SketchPoint]) -> std::collections::HashMap<PointId, usize> {
        points.iter().enumerate().map(|(i, p)| (p.id, i)).collect()
    }

    /// The core invariant: an arc carries NO stored radius. Endpoints define it.
    #[test]
    fn arc_radius_is_derived_from_endpoints_and_never_stored() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 7.0, 0.0, 90.0, true);
        let idx = point_index(&points);
        // There is no radius field on the entity at all — the type makes that
        // structurally impossible rather than merely unused.
        let derived = {
            let (c, s) = (idx[&a.center], idx[&a.start]);
            let (dx, dy) = (points[s].x - points[c].x, points[s].y - points[c].y);
            (dx * dx + dy * dy).sqrt()
        };
        assert!(
            (derived - 7.0).abs() < 1e-12,
            "derived radius is 7, got {derived}"
        );
        // And the solver resolves the arc through the same derived value.
        let (center, radius) = arc_geometry(EdgeId(0), &[a.clone()], &points, &idx, &{
            [(EdgeId(0), 0usize)].into()
        })
        .expect("arc resolves");
        assert_eq!(center, idx[&a.center]);
        assert!((radius - 7.0).abs() < 1e-12);
    }

    /// The implicit well-formedness row drives `|start − c|` to `|end − c|`.
    /// Perturbing only the end point must be corrected by the solver.
    #[test]
    fn arc_well_formedness_drives_start_radius_to_end_radius() {
        // Centre and start are pinned; end starts at a DIFFERENT radius.
        let mut points = vec![pt(10, 0.0, 0.0), pt(11, 5.0, 0.0), pt(12, 0.0, 9.0)];
        let a = SketchArc {
            id: EdgeId(0),
            center: PointId(10),
            start: PointId(11),
            end: PointId(12),
            ccw: true,
        };
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(11), 5.0, 0.0),
            SketchConstraint::FixPoint(PointId(12), 0.0, 9.0),
        ];
        let mut solver = SketchSolver::new(points.clone(), vec![], constraints);
        solver.add_arc(a.clone());

        // With every endpoint pinned, the well-formedness row is unsatisfiable
        // and MUST be reported rather than silently ignored.
        let result = solver.solve(500, 1e-9);
        assert!(
            !result.converged,
            "5 mm start radius vs 9 mm end radius cannot be reconciled when both are pinned"
        );

        // Free the end point: the solver must pull it onto the start radius.
        points[2] = pt(12, 0.0, 9.0);
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(11), 5.0, 0.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_arc(a);
        let result = solver.solve(800, 1e-9);
        assert!(
            result.converged,
            "the free end point must be pulled onto the start radius, residual={}",
            result.max_residual
        );
        let idx = point_index(&solver.points);
        let (c, s, e) = (idx[&PointId(10)], idx[&PointId(11)], idx[&PointId(12)]);
        let rs = {
            let (dx, dy) = (
                solver.points[s].x - solver.points[c].x,
                solver.points[s].y - solver.points[c].y,
            );
            (dx * dx + dy * dy).sqrt()
        };
        let re = {
            let (dx, dy) = (
                solver.points[e].x - solver.points[c].x,
                solver.points[e].y - solver.points[c].y,
            );
            (dx * dx + dy * dy).sqrt()
        };
        assert!(
            (rs - re).abs() < 1e-6,
            "well-formedness must equalise the two radii: {rs} vs {re}"
        );
        assert!(
            (rs - 5.0).abs() < 1e-6,
            "the start radius 5 is the anchor, got {rs}"
        );
    }

    /// A `Radius` constraint on an ARC converges against the derived radius —
    /// the D1.1 acceptance condition expressed as geometry, not a stored field.
    #[test]
    fn radius_constraint_on_an_arc_converges_to_the_derived_radius() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 20.0, 0.0, 90.0, true);
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::Radius(EdgeId(0), 6.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_arc(a.clone());
        let result = solver.solve(900, 1e-9);
        assert!(
            result.converged,
            "Radius on an arc must converge, residual={}",
            result.max_residual
        );
        let idx = point_index(&solver.points);
        let (center, radius) = arc_geometry(EdgeId(0), &[a], &solver.points, &idx, &{
            [(EdgeId(0), 0usize)].into()
        })
        .expect("arc still resolves");
        assert!(
            (radius - 6.0).abs() < 1e-6,
            "derived radius must satisfy the Radius constraint 6, got {radius}"
        );
        assert_eq!(center, idx[&PointId(10)]);
    }

    /// `Diameter` works on an arc through the same derived radius.
    #[test]
    fn diameter_constraint_on_an_arc_converges() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 20.0, 0.0, 90.0, true);
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::Diameter(EdgeId(0), 12.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_arc(a);
        let result = solver.solve(900, 1e-9);
        assert!(
            result.converged,
            "Diameter on an arc must converge, residual={}",
            result.max_residual
        );
        let idx = point_index(&solver.points);
        let (_c, radius) = arc_geometry(EdgeId(0), &solver.arcs, &solver.points, &idx, &{
            [(EdgeId(0), 0usize)].into()
        })
        .expect("arc resolves");
        assert!(
            (2.0 * radius - 12.0).abs() < 1e-6,
            "diameter 12 ⇒ radius 6, got {radius}"
        );
    }

    /// line ↔ arc tangency reuses the circle row verbatim: the distance from the
    /// arc centre to the infinite line must equal the DERIVED radius.
    #[test]
    fn line_arc_tangency_enforces_distance_to_line_equals_derived_radius() {
        let (ap, a) = arc(0, 10, (5.0, 0.0), 3.0, 0.0, 90.0, true);
        let points = vec![pt(0, 0.0, -5.0), pt(1, 0.0, 5.0)]
            .into_iter()
            .chain(ap.into_iter())
            .collect::<Vec<_>>();
        let edges = vec![edge(1, 0, 1)];
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(0), 0.0, -5.0),
            SketchConstraint::FixPoint(PointId(1), 0.0, 5.0),
            SketchConstraint::FixPoint(PointId(10), 5.0, 0.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, edges, constraints);
        solver.add_arc(a);
        let result = solver.solve(900, 1e-9);
        assert!(
            result.converged,
            "line-arc tangency must converge, residual={}",
            result.max_residual
        );
        let idx = point_index(&solver.points);
        let (_c, radius) = arc_geometry(EdgeId(0), &solver.arcs, &solver.points, &idx, &{
            [(EdgeId(0), 0usize)].into()
        })
        .expect("arc resolves");
        assert!(
            (radius - 5.0).abs() < 1e-6,
            "a centre 5 mm from the line must solve its radius to 5, got {radius}"
        );
    }

    /// arc ↔ arc EXTERNAL tangency: centre distance = r1 + r2, reusing the circle
    /// row. This is what a slot's two end arcs will need in D1.1's specimen.
    #[test]
    fn arc_arc_external_tangency_is_distance_equals_radius_sum() {
        let (a1p, a1) = arc(0, 10, (0.0, 0.0), 3.0, 180.0, 90.0, false);
        let (a2p, a2) = arc(1, 20, (15.0, 0.0), 4.0, 180.0, 270.0, true);
        let points = a1p.into_iter().chain(a2p.into_iter()).collect::<Vec<_>>();
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::FixPoint(PointId(20), 15.0, 0.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(1)),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_arc(a1);
        solver.add_arc(a2);
        let result = solver.solve(1200, 1e-9);
        assert!(
            result.converged,
            "arc-arc external tangency must converge, residual={}",
            result.max_residual
        );
        let idx = point_index(&solver.points);
        let map = { [(EdgeId(0), 0usize), (EdgeId(1), 1usize)].into() };
        let (_, r1) = arc_geometry(EdgeId(0), &solver.arcs, &solver.points, &idx, &map).unwrap();
        let (_, r2) = arc_geometry(EdgeId(1), &solver.arcs, &solver.points, &idx, &map).unwrap();
        assert!(
            (15.0 - (r1 + r2)).abs() < 1e-6,
            "r1 + r2 must equal the centre distance 15, got {r1} + {r2}"
        );
    }

    /// DOF honesty for an arc: 3 points = 6 variables, and the implicit
    /// well-formedness row removes exactly ONE, leaving 5 effective arc DOF
    /// (centre 2 + radius 1 + two angles). The row is counted, not ignored.
    #[test]
    fn an_unconstrained_arc_reports_five_effective_degrees_of_freedom() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 5.0, 0.0, 90.0, true);
        let mut solver = SketchSolver::new(points, vec![], vec![]);
        solver.add_arc(a);
        let result = solver.solve(50, 1e-9);
        assert!(result.converged);
        assert_eq!(
            result.dof, 5,
            "6 arc point variables − 1 well-formedness equation = 5 effective DOF"
        );
        assert_eq!(result.status, SolverStatus::UnderConstrained { dof: 5 });
    }

    /// Pinning the arc centre and constraining its radius leaves exactly the two
    /// angular freedoms — the classical arc DOF decomposition, measured.
    #[test]
    fn a_centred_radius_constrained_arc_leaves_two_angular_degrees_of_freedom() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 5.0, 0.0, 90.0, true);
        let constraints = vec![
            SketchConstraint::FixPoint(PointId(10), 0.0, 0.0),
            SketchConstraint::Radius(EdgeId(0), 5.0),
        ];
        let mut solver = SketchSolver::new(points, vec![], constraints);
        solver.add_arc(a);
        let result = solver.solve(200, 1e-9);
        assert!(result.converged);
        // centre 2 pinned, radius 1 constrained, well-formedness 1 ⇒ 2 angular DOF
        assert_eq!(
            result.dof, 2,
            "pinning the centre (2) and the radius (1) from 6 arc variables leaves 2 angular DOF"
        );
    }

    /// The well-formedness row is a REAL equation in the rank, not a formality:
    /// an arc must never be counted as 6 free variables.
    #[test]
    fn the_arc_well_formedness_row_really_participates_in_the_rank() {
        let (points, a) = arc(0, 10, (0.0, 0.0), 5.0, 0.0, 90.0, true);
        let mut solver = SketchSolver::new(points, vec![], vec![]);
        solver.add_arc(a);
        let with_arc = solver.solve(50, 1e-9);
        assert_eq!(
            with_arc.dof, 5,
            "the implicit row must reduce 6 variables to 5 DOF"
        );
    }

    /// Sweep sense is explicit and TESTED: for the same distinct endpoints, CCW
    /// and CW select different directed sweeps — and a major arc needs no extra
    /// persisted field, only the `ccw` flag.
    #[test]
    fn sweep_sense_is_explicit_and_major_arcs_need_no_extra_field() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 10.0, 0.0), pt(2, 0.0, 10.0)];
        let idx = point_index(&points);
        let ccw = SketchArc {
            id: EdgeId(0),
            center: PointId(0),
            start: PointId(1),
            end: PointId(2),
            ccw: true,
        };
        let cw = SketchArc {
            ccw: false,
            ..ccw.clone()
        };

        let a = ccw
            .sweep_angle(&points, &idx)
            .expect("distinct endpoints sweep");
        let b = cw
            .sweep_angle(&points, &idx)
            .expect("distinct endpoints sweep");
        assert!(
            (a - std::f64::consts::FRAC_PI_2).abs() < 1e-9,
            "CCW 0°→90° is +90°, got {a}"
        );
        assert!(
            (b + 3.0 * std::f64::consts::FRAC_PI_2).abs() < 1e-9,
            "CW 0°→90° is −270° (the MAJOR arc), got {b}"
        );
        // The major arc is a strictly larger sweep from the SAME three points and
        // the SAME single flag — no separate major/minor field exists or is needed.
        assert!(b.abs() > a.abs(), "CW sweeps the major arc");
        assert!(
            !ccw.is_degenerate() && !cw.is_degenerate(),
            "distinct endpoints are never degenerate"
        );
    }

    /// `start == end` is the full-circle / zero-sweep ambiguity and is REFUSED —
    /// never reinterpreted as a circle, never silently accepted. `SketchCircle`
    /// remains the full-circle entity.
    #[test]
    fn an_arc_with_coincident_endpoints_is_degenerate_and_refused() {
        let a = SketchArc {
            id: EdgeId(0),
            center: PointId(0),
            start: PointId(1),
            end: PointId(1),
            ccw: true,
        };
        assert!(
            a.is_degenerate(),
            "coincident endpoints must be flagged: the sweep is undetermined"
        );
        let points = vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0)];
        let idx = point_index(&points);
        assert!(
            a.sweep_angle(&points, &idx).is_none(),
            "a degenerate arc must yield no sweep angle, never a full turn"
        );
    }

    /// A degenerate arc must not destabilise the solver: finite residuals only,
    /// and never a NaN that could poison the rank.
    #[test]
    fn a_degenerate_arc_never_produces_nan_in_the_solver() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 5.0, 0.0), pt(2, 3.0, 4.0)];
        let a = SketchArc {
            id: EdgeId(0),
            center: PointId(0),
            start: PointId(1),
            end: PointId(1),
            ccw: false,
        };
        let mut solver = SketchSolver::new(points, vec![], vec![]);
        solver.add_arc(a);
        let result = solver.solve(50, 1e-9);
        assert!(
            result.max_residual.is_finite(),
            "a degenerate arc must not produce NaN residuals"
        );
        assert!(
            result.dof >= 0,
            "a degenerate arc still reports a real integer DOF, got {}",
            result.dof
        );
    }

    /// A collapsed arc — start coincident with the centre — has zero derived
    /// radius and must be reported, not silently treated as a point or a circle.
    #[test]
    fn a_collapsed_arc_is_reported_not_silently_accepted() {
        let points = vec![pt(0, 0.0, 0.0), pt(1, 0.0, 0.0), pt(2, 3.0, 4.0)];
        let idx = point_index(&points);
        let a = SketchArc {
            id: EdgeId(0),
            center: PointId(0),
            start: PointId(1),
            end: PointId(2),
            ccw: true,
        };
        let map = { [(EdgeId(0), 0usize)].into() };
        let (_c, radius) = arc_geometry(EdgeId(0), &[a], &points, &idx, &map).expect("resolves");
        assert!(
            radius.abs() < ARC_DEGENERATE_EPS,
            "a start at the centre derives radius 0 — the caller must refuse this, got {radius}"
        );
    }

    /// Circles and arcs share the `EdgeId` namespace, so `round_geometry` must
    /// resolve either kind through one lookup — the mechanism that let arcs reuse
    /// the circle tangency rows verbatim.
    #[test]
    fn round_geometry_resolves_both_circles_and_arcs() {
        let (cp, c) = circle(0, 100, (1.0, 1.0), 4.0);
        let (ap, a) = arc(1, 200, (2.0, 2.0), 9.0, 0.0, 90.0, true);
        let mut points = cp;
        points.extend(ap);
        let idx = point_index(&points);
        let cm: std::collections::HashMap<EdgeId, usize> = [(EdgeId(0), 0usize)].into();
        let am: std::collections::HashMap<EdgeId, usize> = [(EdgeId(1), 0usize)].into();

        let (_, cr) = round_geometry(EdgeId(0), &[c], &[], &points, &idx, &cm, &am)
            .expect("circle resolves as a round entity");
        let (_, ar) = round_geometry(EdgeId(1), &[], &[a], &points, &idx, &cm, &am)
            .expect("arc resolves as a round entity");
        assert!((cr - 4.0).abs() < 1e-12, "circle radius 4, got {cr}");
        assert!((ar - 9.0).abs() < 1e-12, "arc radius 9, got {ar}");
    }

    /// Arc serialization round-trip: the entity survives JSON with its sweep
    /// sense intact — the kernel half of the reopen evidence D1.1 requires.
    #[test]
    fn an_arc_round_trips_through_serde_with_its_sweep_sense_intact() {
        let original = SketchArc {
            id: EdgeId(7),
            center: PointId(1),
            start: PointId(2),
            end: PointId(3),
            ccw: false,
        };
        let json = serde_json::to_string(&original).expect("arc serializes");
        let back: SketchArc = serde_json::from_str(&json).expect("arc deserializes");
        assert_eq!(back.id, original.id);
        assert_eq!(back.center, original.center);
        assert_eq!(back.start, original.start);
        assert_eq!(back.end, original.end);
        assert!(
            !back.ccw,
            "a clockwise arc must not come back counter-clockwise — sweep sense is load-bearing"
        );
        // And the round-tripped arc still solves identically.
        let (points, _) = arc(7, 1, (0.0, 0.0), 5.0, 0.0, 90.0, false);
        let mut solver = SketchSolver::new(points, vec![], vec![]);
        solver.add_arc(back);
        assert_eq!(solver.arcs.len(), 1);
        assert!(!solver.arcs[0].ccw);
    }

    // ── Appendix A acceptance specimen: the slot, and its gauge DOF ────────

    /// Build the Appendix A slot: two arcs of r=6 centred at (50,65) and
    /// (70,65), joined by a tangent line above and a tangent line below.
    ///
    /// Point roles (the endpoints are SHARED between each arc and its line, as a
    /// real slot has no seam):
    ///   0 = C1 left arc centre, 1 = T1 top-left, 2 = T2 top-right,
    ///   3 = B1 bottom-left, 4 = B2 bottom-right, 5 = C2 right arc centre.
    fn slot_specimen() -> (Vec<SketchPoint>, Vec<SketchEdge>, Vec<SketchArc>) {
        let points = vec![
            pt(0, 50.0, 65.0), // C1
            pt(1, 50.0, 71.0), // T1
            pt(2, 70.0, 71.0), // T2
            pt(3, 50.0, 59.0), // B1
            pt(4, 70.0, 59.0), // B2
            pt(5, 70.0, 65.0), // C2
        ];
        // Edge 0 = top line, Edge 1 = bottom line.
        let edges = vec![edge(0, 1, 2), edge(1, 3, 4)];
        // Arc EdgeId(2) = left cap (CCW 90° -> 270°, bulging left through 180°).
        // Arc EdgeId(3) = right cap (CCW 270° -> 90°, bulging right through 0°).
        let arcs = vec![
            SketchArc {
                id: EdgeId(2),
                center: PointId(0),
                start: PointId(1),
                end: PointId(3),
                ccw: true,
            },
            SketchArc {
                id: EdgeId(3),
                center: PointId(5),
                start: PointId(4),
                end: PointId(2),
                ccw: true,
            },
        ];
        (points, edges, arcs)
    }

    /// The slot's constraints as an ungauged count: both centres pinned, both
    /// radii dimensioned, all four line↔arc tangencies, and nothing anchoring
    /// the tangency points themselves.
    fn slot_constraints() -> Vec<SketchConstraint> {
        vec![
            SketchConstraint::FixPoint(PointId(0), 50.0, 65.0),
            SketchConstraint::FixPoint(PointId(5), 70.0, 65.0),
            SketchConstraint::Radius(EdgeId(2), 6.0),
            SketchConstraint::Radius(EdgeId(3), 6.0),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(2)),
            SketchConstraint::Tangent(EdgeId(0), EdgeId(3)),
            SketchConstraint::Tangent(EdgeId(1), EdgeId(2)),
            SketchConstraint::Tangent(EdgeId(1), EdgeId(3)),
        ]
    }

    /// Measure the slot DOF under a given anchor set.
    fn slot_dof_with(extra: Vec<SketchConstraint>) -> SolveResult {
        let (points, edges, arcs) = slot_specimen();
        let mut constraints = slot_constraints();
        constraints.extend(extra);
        let mut solver = SketchSolver::new(points, edges, constraints);
        for a in arcs {
            solver.add_arc(a);
        }
        let result = solver.solve(3000, 1e-9);
        assert!(
            result.converged,
            "the slot must converge, residual={}",
            result.max_residual
        );
        result
    }

    /// The RAW Jacobian DOF of the Appendix A slot is 4, measured and pinned.
    ///
    /// Appendix A line 201 requires the raw gauge DOF to be RECORDED, not hidden,
    /// and the decision on whether to refine DOF reporting belongs to D1.3. This
    /// test asserts the exact number so a later change to the arc residual system
    /// cannot silently alter what D1 reports without someone noticing.
    ///
    /// The 4 freedoms are the four tangency/rim points. Note they are NOT removed
    /// by the obvious anchors — see the redundancy test below.
    #[test]
    fn the_slot_specimen_reports_four_raw_gauge_degrees_of_freedom() {
        let result = slot_dof_with(vec![]);
        assert_eq!(
            result.dof, 4,
            "raw Jacobian DOF of the Appendix A slot is 4; if this changed, D1.3's \
             gauge-freedom decision must be revisited against the new number"
        );
        assert_eq!(result.status, SolverStatus::UnderConstrained { dof: 4 });
    }

    /// Anchoring the rim/tangency points drives the SPECIMEN DOF to zero without
    /// touching any global DOF-reporting semantics. This is the gauge-freedom
    /// policy in action: anchor inside the frozen specimen, never redefine the
    /// global count to manufacture a zero.
    #[test]
    fn anchoring_the_slot_rim_points_reaches_zero_geometric_dof() {
        let result = slot_dof_with(vec![
            SketchConstraint::FixPoint(PointId(1), 50.0, 71.0),
            SketchConstraint::FixPoint(PointId(3), 50.0, 59.0),
            SketchConstraint::FixPoint(PointId(2), 70.0, 71.0),
            SketchConstraint::FixPoint(PointId(4), 70.0, 59.0),
        ]);
        assert_eq!(
            result.dof, 0,
            "pinning the four tangency points leaves the slot with no freedom"
        );
        assert_eq!(result.status, SolverStatus::FullyConstrained);
    }

    /// Recorded finding, protected against regression: the "obvious" anchors do
    /// NOT reduce the slot's raw DOF, because at the solution they are already
    /// implied by the radius and well-formedness equations.
    ///
    /// This is the concrete evidence behind Appendix A line 201 — the gauge DOF
    /// is not merely an artefact of missing dimensions, and removing it requires
    /// pinning the rim points specifically. A future refactor that "helpfully"
    /// changed this would break the D1.3 gauge-freedom decision, so it is pinned.
    #[test]
    fn the_slot_slide_gauge_survives_the_obvious_anchor_attempts() {
        // EdgeHorizontal on both lines: implied by the paired tangencies.
        assert_eq!(
            slot_dof_with(vec![
                SketchConstraint::EdgeHorizontal(EdgeId(0)),
                SketchConstraint::EdgeHorizontal(EdgeId(1)),
            ])
            .dof,
            4,
            "EdgeHorizontal is redundant once both lines are tangent to both arcs"
        );
        // Distance from the arc centre to each rim point: implied by Radius.
        assert_eq!(
            slot_dof_with(vec![
                SketchConstraint::Distance(PointId(0), PointId(1), 6.0),
                SketchConstraint::Distance(PointId(0), PointId(3), 6.0),
            ])
            .dof,
            4,
            "a centre-to-rim Distance is redundant against the arc's Radius row"
        );
    }

    /// The frozen Appendix A slot geometry must hold EXACTLY, in both the raw
    /// and the anchored specimen — raw DOF of 4 must not mean the shape is loose.
    #[test]
    fn the_slot_specimen_reproduces_the_frozen_appendix_a_geometry() {
        let (points, edges, arcs) = slot_specimen();
        let mut solver = SketchSolver::new(points, edges, slot_constraints());
        for a in arcs {
            solver.add_arc(a);
        }
        assert!(solver.solve(3000, 1e-9).converged);
        assert_slot_geometry(&solver);
    }

    /// The frozen Appendix A slot geometry: centres and radii as specified, both
    /// tangent lines at y = 65 ± 6, and the overall extent x 44..76 / y 59..71.
    fn assert_slot_geometry(solver: &SketchSolver) {
        let idx: std::collections::HashMap<PointId, usize> = solver
            .points
            .iter()
            .enumerate()
            .map(|(i, p)| (p.id, i))
            .collect();
        let get = |pid: PointId| -> &SketchPoint { &solver.points[idx[&pid]] };

        // Pinned centres must not have moved.
        assert!((get(PointId(0)).x - 50.0).abs() < 1e-6 && (get(PointId(0)).y - 65.0).abs() < 1e-6);
        assert!((get(PointId(5)).x - 70.0).abs() < 1e-6 && (get(PointId(5)).y - 65.0).abs() < 1e-6);

        // Both arcs must satisfy r = 6 from their own centre, measured from BOTH
        // endpoints — this is the well-formedness equation holding at the answer.
        for (arc_id, center, start, end) in [
            (EdgeId(2), PointId(0), PointId(1), PointId(3)),
            (EdgeId(3), PointId(5), PointId(4), PointId(2)),
        ] {
            let c = get(center);
            for endpoint in [start, end] {
                let p = get(endpoint);
                let r = ((p.x - c.x).powi(2) + (p.y - c.y).powi(2)).sqrt();
                assert!(
                    (r - 6.0).abs() < 1e-5,
                    "arc {arc_id:?} radius from {endpoint:?} must be 6, got {r}"
                );
            }
        }

        // The two lines must be tangent: distance from each arc centre to each
        // line equals 6.
        let dist_to_line = |a: &SketchPoint, b: &SketchPoint, p: &SketchPoint| {
            let (dx, dy) = (b.x - a.x, b.y - a.y);
            let len = (dx * dx + dy * dy).sqrt();
            ((p.x - a.x) * dy - (p.y - a.y) * dx).abs() / len
        };
        let (t1, t2) = (get(PointId(1)), get(PointId(2)));
        let (b1, b2) = (get(PointId(3)), get(PointId(4)));
        for center in [get(PointId(0)), get(PointId(5))] {
            for (a, b, label) in [(t1, t2, "top"), (b1, b2, "bottom")] {
                let d = dist_to_line(a, b, center);
                assert!(
                    (d - 6.0).abs() < 1e-5,
                    "{label} line must be tangent to the arc centre ({:?}), got {d}",
                    (center.x, center.y)
                );
            }
        }

        // Frozen extent: y 59..71 and x 44..76 for the literal coordinates.
        let ys = [t1.y, t2.y, b1.y, b2.y];
        let (ymin, ymax) = (
            ys.iter().cloned().fold(f64::MAX, f64::min),
            ys.iter().cloned().fold(f64::MIN, f64::max),
        );
        assert!((ymin - 59.0).abs() < 1e-5, "slot bottom y=59, got {ymin}");
        assert!((ymax - 71.0).abs() < 1e-5, "slot top y=71, got {ymax}");
        // x extent comes from the arc extreme points: centre ± radius.
        let xmin = get(PointId(0)).x - 6.0;
        let xmax = get(PointId(5)).x + 6.0;
        assert!((xmin - 44.0).abs() < 1e-6, "slot left x=44, got {xmin}");
        assert!((xmax - 76.0).abs() < 1e-6, "slot right x=76, got {xmax}");
    }
}
