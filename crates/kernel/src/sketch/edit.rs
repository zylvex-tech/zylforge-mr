//! Kernel-owned sketch editing primitives (Wave D1.4 / SKETCH-014..021).
//!
//! Every semantic editing decision lives HERE, not in the frontend: what a
//! deletion cascades to, whether a split drops a constraint, whether an
//! offset or a fillet is geometrically possible. The frontend replays the
//! typed outcome into the canvas document (which the kernel does not own —
//! it is a persistence artifact with string ids); the kernel never trusts the
//! frontend to compute any of it.
//!
//! # Identity contract
//!
//! Non-destructive edits (move, trim, extend, transform) never change any
//! `PointId` or `EdgeId`. Deletion removes ids. Creation allocates fresh ids
//! (`next_point_id`/`next_edge_id` = max existing + 1). No operation ever
//! reorders existing entities, so no constraint can be silently retargeted by
//! an index shift.
//!
//! # Deletion contract (explicit, typed, never silent)
//!
//! * Deleting an EDGE removes the edge, then every constraint referencing it,
//!   then collects points no longer referenced by any remaining geometry and
//!   removes them with the constraints that referenced them. Everything
//!   removed is listed in [`SketchDeletion`].
//! * Deleting a POINT is refused with [`SketchEditError::DependentGeometry`]
//!   while any geometry references it; an unreferenced point is removed with
//!   its constraints (listed).
//!
//! # Mirror and sweep sense
//!
//! A reflection reverses sweep sense, so mirroring an arc INVERTS its `ccw`
//! flag. That inversion is mirror's explicit contract and is what keeps the
//! D1.1 invariant `canvas.clockwise == !kernel.ccw` true on both sides of the
//! operation.

use serde::{Deserialize, Serialize};

use super::{
    EdgeId, PointId, SketchArc, SketchCircle, SketchConstraint, SketchEdge, SketchPoint,
    SketchSolver,
};

/// Reference to an entity subject to an editing operation. Kernel ids are
/// per-call (the bridge maps canvas string ids onto them); `usize` mirrors the
/// `PointId`/`EdgeId` payload so the wire shape stays plain.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EntityRef {
    Point(usize),
    Edge(usize),
}

/// Why an editing operation was refused. Typed, so a caller can react per
/// cause without parsing prose.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub enum SketchEditError {
    UnknownEntity {
        entity: usize,
    },
    /// A point deletion was refused: remaining geometry references it.
    DependentGeometry {
        point: usize,
        referenced_by_edges: Vec<usize>,
    },
    /// A line-only operation was applied to a circle or an arc.
    NotALineEntity {
        edge: usize,
    },
    /// Two lines have no finite intersection (parallel or coincident).
    NoIntersection {
        detail: String,
    },
    /// The geometry cannot support the operation (zero length, straight
    /// corner, …).
    DegenerateGeometry {
        detail: String,
    },
    /// A parameter is out of range or the operation's preconditions fail.
    InvalidParameter {
        detail: String,
    },
    /// A coordinate or parameter carried NaN/infinity.
    NonFiniteCoordinate,
    EmptySelection,
}

impl SketchEditError {
    fn invalid(detail: impl Into<String>) -> Self {
        SketchEditError::InvalidParameter {
            detail: detail.into(),
        }
    }
}

/// Everything a successful deletion removed. The EXPLICIT cascade contract:
/// the caller can render exactly what disappeared and why nothing dangles.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct SketchDeletion {
    pub removed_points: Vec<usize>,
    pub removed_edges: Vec<usize>,
    /// Authored constraint indices removed by the cascade.
    pub removed_constraints: Vec<usize>,
}

/// One edge an editing operation CREATED, with its full shape so the caller
/// can materialize it on the document side without re-deriving the
/// operation's semantics. `PointId`/`EdgeId` payloads are plain `usize`s.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum CreatedEdge {
    Line {
        edge: usize,
        start: usize,
        end: usize,
    },
    Circle {
        edge: usize,
        center: usize,
        rim: usize,
    },
    Arc {
        edge: usize,
        center: usize,
        start: usize,
        end: usize,
        ccw: bool,
    },
}

/// An edge whose endpoint-point reference an operation REBOUND (a fillet or
/// chamfer moves the second edge's corner endpoint onto the new tangent
/// point). Fully self-describing so the caller replays it without guessing
/// which end moved: the endpoint that referenced `from_point` now references
/// `to_point`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ReboundEdge {
    pub edge: usize,
    pub from_point: usize,
    pub to_point: usize,
}

/// Everything a successful creation/structural edit produced or changed.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct EditCreation {
    /// Kernel point ids created by the operation. Their coordinates are the
    /// SOLVED ones in the accompanying solve output (positional by id).
    pub new_points: Vec<usize>,
    /// The edges the operation created, with their shapes.
    pub created: Vec<CreatedEdge>,
    /// The constraints the operation ADDED, in kernel serialization (e.g. the
    /// `Parallel` links of an offset, the `Tangent` pair of a fillet). The
    /// caller replays these onto its own document through the inverse id
    /// maps — the kernel decided, the caller materializes.
    pub created_constraints: Vec<SketchConstraint>,
    /// Authored indices of constraints REMOVED by the operation (e.g. a
    /// split drops the constraints that referenced the removed edge). Never
    /// silent.
    pub dropped_constraints: Vec<usize>,
    /// Edges whose endpoint-point references were rebound by the operation
    /// (a fillet/chamfer rebinds the second edge onto the new tangent point).
    /// The edge's own identity survives; the rebound is explicit.
    pub rebound_edges: Vec<ReboundEdge>,
    /// SKETCH-021 closure: the SEED→INSTANCE point correspondence of a copy
    /// (kernel `PointId`s as plain usize pairs). `pattern_linear` /
    /// `pattern_circular` consume this to attach the linkage constraints that
    /// make an instance answer its seed through the solver; other callers may
    /// ignore it. Pair order follows id allocation.
    pub point_correspondence: Vec<(usize, usize)>,
}

/// Which endpoint of a line an edit applies to.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LineEnd {
    Start,
    End,
}

impl SketchSolver {
    // ── id allocation ────────────────────────────────────────────────────

    fn next_point_id(&self) -> PointId {
        PointId(
            self.points
                .iter()
                .map(|p| p.id.0)
                .max()
                .map_or(0, |m| m + 1),
        )
    }

    fn next_edge_id(&self) -> EdgeId {
        let m = self
            .edges
            .iter()
            .map(|e| e.id.0)
            .chain(self.circles.iter().map(|c| c.id.0))
            .chain(self.arcs.iter().map(|a| a.id.0))
            .max()
            .map_or(0, |m| m + 1);
        EdgeId(m)
    }

    fn has_edge(&self, eid: EdgeId) -> bool {
        self.edges.iter().any(|e| e.id == eid)
    }

    fn has_point(&self, pid: PointId) -> bool {
        self.points.iter().any(|p| p.id == pid)
    }

    /// Indices of constraints referencing either of the two ids.
    fn constraints_referencing(&self, pid: Option<PointId>, eid: Option<EdgeId>) -> Vec<usize> {
        self.constraints
            .iter()
            .enumerate()
            .filter(|(_, c)| match (pid, eid) {
                (Some(p), _) => constraint_touches_point(c, p),
                (_, Some(e)) => constraint_touches_edge(c, e),
                (None, None) => false,
            })
            .map(|(i, _)| i)
            .collect()
    }

    fn remove_constraints_at(&mut self, indices: &[usize]) {
        let drop: std::collections::HashSet<usize> = indices.iter().copied().collect();
        let mut kept = Vec::with_capacity(self.constraints.len());
        for (i, c) in self.constraints.drain(..).enumerate() {
            if !drop.contains(&i) {
                kept.push(c);
            }
        }
        self.constraints = kept;
    }

    // ── SKETCH-014 / 015 support and general endpoint editing ────────────

    /// Move ONE endpoint of a line to explicit coordinates (the geometry
    /// primitive beneath trim and extend). The endpoint POINT keeps its id;
    /// the edge keeps its id; constraints re-solve. Refuses anything that is
    /// not a line, an unknown entity, or a non-finite target.
    pub fn move_line_endpoint(
        &mut self,
        eid: EdgeId,
        end: LineEnd,
        x: f64,
        y: f64,
    ) -> Result<(), SketchEditError> {
        if !x.is_finite() || !y.is_finite() {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        let edge = self
            .edges
            .iter()
            .find(|e| e.id == eid)
            .ok_or(SketchEditError::UnknownEntity { entity: eid.0 })?;
        let pid = match end {
            LineEnd::Start => edge.start,
            LineEnd::End => edge.end,
        };
        let p = self
            .points
            .iter_mut()
            .find(|p| p.id == pid)
            .ok_or(SketchEditError::UnknownEntity { entity: pid.0 })?;
        p.x = x;
        p.y = y;
        Ok(())
    }

    /// SKETCH-015: extend a line to its intersection with another line. The
    /// endpoint NEARER the intersection moves onto it (extend runs toward the
    /// target); identity is untouched; the solver re-solves afterwards.
    /// Parallel/coincident lines refuse with [`SketchEditError::NoIntersection`].
    pub fn extend_line_to_intersection(
        &mut self,
        eid: EdgeId,
        other: EdgeId,
    ) -> Result<(f64, f64), SketchEditError> {
        let (a, b) = match (
            self.edges.iter().find(|e| e.id == eid),
            self.edges.iter().find(|e| e.id == other),
        ) {
            (Some(a), Some(b)) => (a.clone(), b.clone()),
            (Some(_), None) | (None, Some(_)) => {
                return Err(SketchEditError::UnknownEntity { entity: eid.0 })
            }
            (None, None) => return Err(SketchEditError::UnknownEntity { entity: other.0 }),
        };
        let pt = |pid: PointId| self.points.iter().find(|p| p.id == pid).unwrap();
        let (ax, ay) = (pt(a.start).x, pt(a.start).y);
        let (bx, by) = (pt(a.end).x, pt(a.end).y);
        let (cx, cy) = (pt(b.start).x, pt(b.start).y);
        let (dx, dy) = (pt(b.end).x, pt(b.end).y);
        let (r1x, r1y) = (bx - ax, by - ay);
        let (r2x, r2y) = (dx - cx, dy - cy);
        let denom = r1x * r2y - r1y * r2x;
        if denom.abs() < 1e-12 {
            return Err(SketchEditError::NoIntersection {
                detail: "the two lines are parallel or coincident".to_string(),
            });
        }
        // Solve a + t*r1 = c + s*r2.
        let t = ((cx - ax) * r2y - (cy - ay) * r2x) / denom;
        let (ix, iy) = (ax + t * r1x, ay + t * r1y);
        // Move whichever endpoint of `eid` is nearer the intersection: that is
        // the one the extension reaches from.
        let d_start = (pt(a.start).x - ix).hypot(pt(a.start).y - iy);
        let d_end = (pt(a.end).x - ix).hypot(pt(a.end).y - iy);
        let end = if d_start <= d_end {
            LineEnd::Start
        } else {
            LineEnd::End
        };
        self.move_line_endpoint(eid, end, ix, iy)?;
        Ok((ix, iy))
    }

    // ── deletion (SKETCH-014 companion; mandate §4) ──────────────────────

    /// Delete one entity under the explicit cascade contract (module docs).
    /// Constraint indices in the outcome are the AUTHORED indices at call
    /// time.
    pub fn delete_entity(&mut self, target: EntityRef) -> Result<SketchDeletion, SketchEditError> {
        match target {
            EntityRef::Edge(e) => {
                let eid = EdgeId(e);
                let existed = self.has_edge(eid)
                    || self.circles.iter().any(|c| c.id == eid)
                    || self.arcs.iter().any(|a| a.id == eid);
                if !existed {
                    return Err(SketchEditError::UnknownEntity { entity: eid.0 });
                }
                let mut del = SketchDeletion {
                    removed_edges: vec![eid.0],
                    ..Default::default()
                };
                // Constraints referencing the edge itself.
                let mut dropped = self.constraints_referencing(None, Some(eid));
                // Remove the edge from whichever collection holds it.
                let freed: Vec<PointId> = if let Some(e) = self.edges.iter().find(|e| e.id == eid) {
                    vec![e.start, e.end]
                } else if let Some(c) = self.circles.iter().find(|c| c.id == eid) {
                    vec![c.center, c.rim_point]
                } else if let Some(a) = self.arcs.iter().find(|a| a.id == eid) {
                    vec![a.center, a.start, a.end]
                } else {
                    unreachable!("existence checked above")
                };
                self.edges.retain(|e| e.id != eid);
                self.circles.retain(|c| c.id != eid);
                self.arcs.retain(|a| a.id != eid);
                // Collect points no remaining geometry references.
                let mut removed_points: Vec<PointId> = Vec::new();
                for pid in freed {
                    let still_used = self.edges.iter().any(|e| e.start == pid || e.end == pid)
                        || self
                            .circles
                            .iter()
                            .any(|c| c.center == pid || c.rim_point == pid)
                        || self
                            .arcs
                            .iter()
                            .any(|a| a.center == pid || a.start == pid || a.end == pid);
                    if !still_used && self.has_point(pid) {
                        removed_points.push(pid);
                    }
                }
                for pid in &removed_points {
                    dropped.extend(self.constraints_referencing(Some(*pid), None));
                }
                del.removed_constraints = {
                    let mut v: Vec<usize> = dropped;
                    v.sort_unstable();
                    v.dedup();
                    v
                };
                del.removed_points = removed_points.iter().map(|p| p.0).collect();
                self.points.retain(|p| !removed_points.contains(&p.id));
                self.remove_constraints_at(&del.removed_constraints);
                Ok(del)
            }
            EntityRef::Point(p) => {
                let pid = PointId(p);
                if !self.has_point(pid) {
                    return Err(SketchEditError::UnknownEntity { entity: pid.0 });
                }
                let referencing: Vec<usize> = self
                    .edges
                    .iter()
                    .filter(|e| e.start == pid || e.end == pid)
                    .map(|e| e.id.0)
                    .chain(
                        self.circles
                            .iter()
                            .filter(|c| c.center == pid || c.rim_point == pid)
                            .map(|c| c.id.0),
                    )
                    .chain(
                        self.arcs
                            .iter()
                            .filter(|a| a.center == pid || a.start == pid || a.end == pid)
                            .map(|a| a.id.0),
                    )
                    .collect();
                if !referencing.is_empty() {
                    return Err(SketchEditError::DependentGeometry {
                        point: pid.0,
                        referenced_by_edges: referencing,
                    });
                }
                let dropped = self.constraints_referencing(Some(pid), None);
                let del = SketchDeletion {
                    removed_points: vec![pid.0],
                    removed_edges: vec![],
                    removed_constraints: dropped,
                };
                self.points.retain(|p| p.id != pid);
                self.remove_constraints_at(&del.removed_constraints);
                Ok(del)
            }
        }
    }

    // ── SKETCH-019: move / rotate / scale / copy ─────────────────────────

    /// Raw move of one point (the drag primitive). Validation happens BEFORE
    /// any mutation; the caller re-solves so the RENDERED geometry is always
    /// the solver's answer, never the raw intent.
    pub fn move_point(&mut self, pid: PointId, x: f64, y: f64) -> Result<(), SketchEditError> {
        if !x.is_finite() || !y.is_finite() {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        let p = self
            .points
            .iter_mut()
            .find(|p| p.id == pid)
            .ok_or(SketchEditError::UnknownEntity { entity: pid.0 })?;
        let (dx, dy) = (x - p.x, y - p.y);
        p.x = x;
        p.y = y;
        // SKETCH-021: a moved seed point CARRIES its direct translation-link
        // (PatternOffset) followers by the same delta — that carry is exactly
        // link-consistent, so the solve has nothing to redistribute and a drag
        // lands where the user dropped it with instances rigidly attached.
        // ROTATION links deliberately do NOT carry: a translation cannot be
        // consistent with a rotation about a distant centre, and the carried
        // bias would make the solve cancel the edit. The solve enforces them.
        // A FixPoint-pinned seed is still pulled back by that solve — the
        // carry is part of the raw intent, not an exemption from it.
        self.carry_pattern_followers(&[pid], dx, dy);
        Ok(())
    }

    /// Translate every point that is a direct PatternOffset TARGET of one of
    /// `moved` (and is not already in `moved`) by `(dx, dy)`. One hop only:
    /// the solve enforces the full link system afterwards.
    fn carry_pattern_followers(&mut self, moved: &[PointId], dx: f64, dy: f64) {
        let mut followers: Vec<PointId> = Vec::new();
        for c in &self.constraints {
            if let SketchConstraint::PatternOffset { source, target, .. } = c {
                if moved.contains(source) && !moved.contains(target) {
                    followers.push(*target);
                }
            }
        }
        followers.sort_by_key(|p| p.0);
        followers.dedup();
        if followers.is_empty() {
            return;
        }
        for p in self.points.iter_mut() {
            if followers.contains(&p.id) {
                p.x += dx;
                p.y += dy;
            }
        }
    }

    fn validate_finite2(dx: f64, dy: f64) -> Result<(), SketchEditError> {
        if dx.is_finite() && dy.is_finite() {
            Ok(())
        } else {
            Err(SketchEditError::NonFiniteCoordinate)
        }
    }

    /// Translate a set of points. Returns how many points moved. Direct
    /// translation-link (PatternOffset) followers of the moved set are carried
    /// by the same delta (see `move_point`).
    pub fn translate_points(
        &mut self,
        pids: &[PointId],
        dx: f64,
        dy: f64,
    ) -> Result<usize, SketchEditError> {
        Self::validate_finite2(dx, dy)?;
        for pid in pids {
            if !self.has_point(*pid) {
                return Err(SketchEditError::UnknownEntity { entity: pid.0 });
            }
        }
        for p in self.points.iter_mut() {
            if pids.contains(&p.id) {
                p.x += dx;
                p.y += dy;
            }
        }
        self.carry_pattern_followers(pids, dx, dy);
        Ok(pids.len())
    }

    /// Rotate a set of points about a centre by `angle_rad` (CCW positive).
    pub fn rotate_points(
        &mut self,
        pids: &[PointId],
        cx: f64,
        cy: f64,
        angle_rad: f64,
    ) -> Result<usize, SketchEditError> {
        Self::validate_finite2(cx, cy)?;
        if !angle_rad.is_finite() {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        for pid in pids {
            if !self.has_point(*pid) {
                return Err(SketchEditError::UnknownEntity { entity: pid.0 });
            }
        }
        let (s, c) = angle_rad.sin_cos();
        for p in self.points.iter_mut() {
            if pids.contains(&p.id) {
                let (px, py) = (p.x - cx, p.y - cy);
                p.x = cx + px * c - py * s;
                p.y = cy + px * s + py * c;
            }
        }
        Ok(pids.len())
    }

    /// Scale a set of points about a centre by `factor` (> 0).
    pub fn scale_points(
        &mut self,
        pids: &[PointId],
        cx: f64,
        cy: f64,
        factor: f64,
    ) -> Result<usize, SketchEditError> {
        Self::validate_finite2(cx, cy)?;
        if !factor.is_finite() || factor <= 0.0 {
            return Err(SketchEditError::invalid(
                "scale factor must be finite and positive",
            ));
        }
        for pid in pids {
            if !self.has_point(*pid) {
                return Err(SketchEditError::UnknownEntity { entity: pid.0 });
            }
        }
        for p in self.points.iter_mut() {
            if pids.contains(&p.id) {
                p.x = cx + (p.x - cx) * factor;
                p.y = cy + (p.y - cy) * factor;
            }
        }
        Ok(pids.len())
    }

    /// Copy the given entities, translated by `(dx, dy)`. Fresh ids for every
    /// cloned point and edge. CONSTRAINTS ARE NOT COPIED: copying a
    /// constraint to the clone is a semantic decision with several defensible
    /// answers, and an undocumented one would be a silent mutation. Documented
    /// here: copies are pure geometry; callers who want the clone constrained
    /// apply constraints explicitly through the (probed) constraint path.
    pub fn copy_entities(
        &mut self,
        edges: &[EdgeId],
        dx: f64,
        dy: f64,
    ) -> Result<EditCreation, SketchEditError> {
        Self::validate_finite2(dx, dy)?;
        if edges.is_empty() {
            return Err(SketchEditError::EmptySelection);
        }
        // Collect the entities first so id allocation cannot observe a
        // half-mutated state.
        enum Src {
            Line(SketchEdge),
            Circle(SketchCircle),
            Arc(SketchArc),
        }
        let mut srcs: Vec<Src> = Vec::new();
        for eid in edges {
            if let Some(e) = self.edges.iter().find(|e| &e.id == eid) {
                srcs.push(Src::Line(e.clone()));
            } else if let Some(c) = self.circles.iter().find(|c| &c.id == eid) {
                srcs.push(Src::Circle(c.clone()));
            } else if let Some(a) = self.arcs.iter().find(|a| &a.id == eid) {
                srcs.push(Src::Arc(a.clone()));
            } else {
                return Err(SketchEditError::UnknownEntity { entity: eid.0 });
            }
        }
        let mut out = EditCreation::default();
        // Clone points through a per-call map so shared endpoints stay shared
        // in the copy (a corner between two copied edges remains one point).
        let mut point_map: std::collections::HashMap<PointId, PointId> =
            std::collections::HashMap::new();
        let map_point = |solver: &mut Self,
                         map: &mut std::collections::HashMap<PointId, PointId>,
                         pid: PointId,
                         project: &dyn Fn(f64, f64) -> (f64, f64),
                         out: &mut EditCreation|
         -> PointId {
            if let Some(n) = map.get(&pid) {
                return *n;
            }
            let src = solver.points.iter().find(|p| p.id == pid).unwrap();
            let (nx, ny) = project(src.x, src.y);
            let np = solver.next_point_id();
            solver.points.push(SketchPoint {
                id: np,
                x: nx,
                y: ny,
            });
            map.insert(pid, np);
            out.new_points.push(np.0);
            np
        };
        let shift = |x: f64, y: f64| (x + dx, y + dy);
        for src in &srcs {
            match src {
                Src::Line(e) => {
                    let s = map_point(self, &mut point_map, e.start, &shift, &mut out);
                    let en = map_point(self, &mut point_map, e.end, &shift, &mut out);
                    let id = self.next_edge_id();
                    self.edges.push(SketchEdge {
                        id,
                        start: s,
                        end: en,
                    });
                    out.created.push(CreatedEdge::Line {
                        edge: id.0,
                        start: s.0,
                        end: en.0,
                    });
                }
                Src::Circle(c) => {
                    let ctr = map_point(self, &mut point_map, c.center, &shift, &mut out);
                    let rim = map_point(self, &mut point_map, c.rim_point, &shift, &mut out);
                    let id = self.next_edge_id();
                    self.circles.push(SketchCircle {
                        id,
                        center: ctr,
                        rim_point: rim,
                    });
                    out.created.push(CreatedEdge::Circle {
                        edge: id.0,
                        center: ctr.0,
                        rim: rim.0,
                    });
                }
                Src::Arc(a) => {
                    let ctr = map_point(self, &mut point_map, a.center, &shift, &mut out);
                    let s = map_point(self, &mut point_map, a.start, &shift, &mut out);
                    let en = map_point(self, &mut point_map, a.end, &shift, &mut out);
                    let id = self.next_edge_id();
                    self.arcs.push(SketchArc {
                        id,
                        center: ctr,
                        start: s,
                        end: en,
                        ccw: a.ccw,
                    });
                    out.created.push(CreatedEdge::Arc {
                        edge: id.0,
                        center: ctr.0,
                        start: s.0,
                        end: en.0,
                        ccw: a.ccw,
                    });
                }
            }
        }
        out.point_correspondence = point_map
            .iter()
            .map(|(src, inst)| (src.0, inst.0))
            .collect();
        out.point_correspondence.sort_unstable();
        Ok(out)
    }

    // ── SKETCH-018: mirror about a line ──────────────────────────────────

    /// Reflect copies of the given entities across the INFINITE line through
    /// `axis` (a line entity). A reflection reverses sweep sense, so every
    /// mirrored arc INVERTS its `ccw` flag — the documented counterpart of
    /// the D1.1 invariant `canvas.clockwise == !kernel.ccw`. Constraints are
    /// not copied (same contract as [`Self::copy_entities`]).
    pub fn mirror_entities(
        &mut self,
        edges: &[EdgeId],
        axis: EdgeId,
    ) -> Result<EditCreation, SketchEditError> {
        if edges.is_empty() {
            return Err(SketchEditError::EmptySelection);
        }
        let axis_edge = self
            .edges
            .iter()
            .find(|e| e.id == axis)
            .ok_or(SketchEditError::UnknownEntity { entity: axis.0 })?
            .clone();
        let pa = self
            .points
            .iter()
            .find(|p| p.id == axis_edge.start)
            .unwrap();
        let pb = self.points.iter().find(|p| p.id == axis_edge.end).unwrap();
        let (ax, ay) = (pa.x, pa.y);
        let (fx, fy) = (pb.x - ax, pb.y - ay);
        let len2 = fx * fx + fy * fy;
        if len2 < 1e-24 {
            return Err(SketchEditError::DegenerateGeometry {
                detail: "mirror axis has zero length".to_string(),
            });
        }
        // Reflect p across the line a + t*f:  p' = a + 2·proj_f(p−a) − (p−a).
        let reflect = move |x: f64, y: f64| -> (f64, f64) {
            let (rx, ry) = (x - ax, y - ay);
            let t = (rx * fx + ry * fy) / len2;
            (ax + 2.0 * t * fx - rx, ay + 2.0 * t * fy - ry)
        };
        // Mirror = copy with the reflection projection and ccw inversion.
        let mut out = EditCreation::default();
        let mut point_map: std::collections::HashMap<PointId, PointId> =
            std::collections::HashMap::new();
        let map_point = |solver: &mut Self,
                         map: &mut std::collections::HashMap<PointId, PointId>,
                         pid: PointId,
                         out: &mut EditCreation|
         -> PointId {
            if let Some(n) = map.get(&pid) {
                return *n;
            }
            let src = solver.points.iter().find(|p| p.id == pid).unwrap();
            let (nx, ny) = reflect(src.x, src.y);
            let np = solver.next_point_id();
            solver.points.push(SketchPoint {
                id: np,
                x: nx,
                y: ny,
            });
            map.insert(pid, np);
            out.new_points.push(np.0);
            np
        };
        // Snapshot the sources first (borrow discipline).
        let src_lines: Vec<SketchEdge> = self
            .edges
            .iter()
            .filter(|e| edges.contains(&e.id))
            .cloned()
            .collect();
        let src_circles: Vec<SketchCircle> = self
            .circles
            .iter()
            .filter(|c| edges.contains(&c.id))
            .cloned()
            .collect();
        let src_arcs: Vec<SketchArc> = self
            .arcs
            .iter()
            .filter(|a| edges.contains(&a.id))
            .cloned()
            .collect();
        for e in &src_lines {
            let s = map_point(self, &mut point_map, e.start, &mut out);
            let en = map_point(self, &mut point_map, e.end, &mut out);
            let id = self.next_edge_id();
            self.edges.push(SketchEdge {
                id,
                start: s,
                end: en,
            });
            out.created.push(CreatedEdge::Line {
                edge: id.0,
                start: s.0,
                end: en.0,
            });
        }
        for c in &src_circles {
            let ctr = map_point(self, &mut point_map, c.center, &mut out);
            let rim = map_point(self, &mut point_map, c.rim_point, &mut out);
            let id = self.next_edge_id();
            self.circles.push(SketchCircle {
                id,
                center: ctr,
                rim_point: rim,
            });
            out.created.push(CreatedEdge::Circle {
                edge: id.0,
                center: ctr.0,
                rim: rim.0,
            });
        }
        for a in &src_arcs {
            let ctr = map_point(self, &mut point_map, a.center, &mut out);
            let s = map_point(self, &mut point_map, a.start, &mut out);
            let en = map_point(self, &mut point_map, a.end, &mut out);
            let id = self.next_edge_id();
            self.arcs.push(SketchArc {
                id,
                center: ctr,
                start: s,
                end: en,
                ccw: !a.ccw,
            });
            out.created.push(CreatedEdge::Arc {
                edge: id.0,
                center: ctr.0,
                start: s.0,
                end: en.0,
                ccw: !a.ccw,
            });
        }
        Ok(out)
    }

    // ── SKETCH-016: split ────────────────────────────────────────────────

    /// Split a line at parameter `t ∈ (0, 1)` along it. The ORIGINAL edge is
    /// removed (reported in the DELETION half of the outcome, together with
    /// the constraints that referenced it); two NEW edges
    /// (start→split, split→end) are created. Constraints on the edge's
    /// endpoint POINTS survive (those points persist). Nothing is dropped
    /// silently.
    pub fn split_line(
        &mut self,
        eid: EdgeId,
        t: f64,
    ) -> Result<(SketchDeletion, EditCreation), SketchEditError> {
        if !t.is_finite() || t <= 0.0 || t >= 1.0 {
            return Err(SketchEditError::invalid(
                "split parameter must lie strictly between 0 and 1",
            ));
        }
        let edge = self
            .edges
            .iter()
            .find(|e| e.id == eid)
            .ok_or(SketchEditError::UnknownEntity { entity: eid.0 })?
            .clone();
        let p1 = self.points.iter().find(|p| p.id == edge.start).unwrap();
        let p2 = self.points.iter().find(|p| p.id == edge.end).unwrap();
        let (x1, y1) = (p1.x, p1.y);
        let (x2, y2) = (p2.x, p2.y);
        if (x2 - x1).hypot(y2 - y1) < 1e-12 {
            return Err(SketchEditError::DegenerateGeometry {
                detail: "cannot split a zero-length segment".to_string(),
            });
        }
        let mut out = EditCreation::default();
        let mut del = SketchDeletion {
            removed_edges: vec![eid.0],
            ..SketchDeletion::default()
        };
        // Constraints referencing the doomed edge, recorded BEFORE mutation.
        let dropped = self.constraints_referencing(None, Some(eid));
        del.removed_constraints = dropped.clone();
        out.dropped_constraints = dropped;
        let sp = self.next_point_id();
        self.points.push(SketchPoint {
            id: sp,
            x: x1 + t * (x2 - x1),
            y: y1 + t * (y2 - y1),
        });
        out.new_points.push(sp.0);
        // Allocate BOTH halves while the original edge still exists: ids are
        // max+1, so allocating after the retain would hand the first half the
        // just-freed id — an identity reuse the outcome could not describe.
        let first_id = self.next_edge_id();
        self.edges.push(SketchEdge {
            id: first_id,
            start: edge.start,
            end: sp,
        });
        let second_id = self.next_edge_id();
        self.edges.push(SketchEdge {
            id: second_id,
            start: sp,
            end: edge.end,
        });
        out.created.push(CreatedEdge::Line {
            edge: first_id.0,
            start: edge.start.0,
            end: sp.0,
        });
        out.created.push(CreatedEdge::Line {
            edge: second_id.0,
            start: sp.0,
            end: edge.end.0,
        });
        self.edges.retain(|e| e.id != eid);
        self.remove_constraints_at(&del.removed_constraints);
        Ok((del, out))
    }

    /// Move ONE endpoint reference of an edge onto a different point (the
    /// primitive beneath the fillet/chamfer rebound). Returns the typed
    /// rebound record.
    fn rebind_edge_endpoint(
        &mut self,
        eid: EdgeId,
        from: PointId,
        to: PointId,
    ) -> Result<ReboundEdge, SketchEditError> {
        let edge = self
            .edges
            .iter_mut()
            .find(|e| e.id == eid)
            .ok_or(SketchEditError::UnknownEntity { entity: eid.0 })?;
        if edge.start == from {
            edge.start = to;
        } else if edge.end == from {
            edge.end = to;
        } else {
            return Err(SketchEditError::invalid(
                "the edge does not reference the expected corner point",
            ));
        }
        Ok(ReboundEdge {
            edge: eid.0,
            from_point: from.0,
            to_point: to.0,
        })
    }

    // ── SKETCH-017: offset ───────────────────────────────────────────────

    /// Offset LINES sideways by `distance` (positive = left of the direction
    /// of travel). Each offset is a NEW line with fresh points, linked to its
    /// source by a NEW `Parallel` constraint — the "stays linked" semantics,
    /// achieved with an existing constraint the solver already enforces.
    /// Circles/arcs are refused truthfully: an offset of a round entity
    /// changes its radius, which is a dimension edit, not a chain offset.
    pub fn offset_lines(
        &mut self,
        edges: &[EdgeId],
        distance: f64,
    ) -> Result<EditCreation, SketchEditError> {
        if !distance.is_finite() {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        if distance.abs() < 1e-12 {
            return Err(SketchEditError::invalid("offset distance must be non-zero"));
        }
        if edges.is_empty() {
            return Err(SketchEditError::EmptySelection);
        }
        let mut out = EditCreation::default();
        // Snapshot sources first.
        let srcs: Vec<SketchEdge> = self
            .edges
            .iter()
            .filter(|e| edges.contains(&e.id))
            .cloned()
            .collect();
        if srcs.len() != edges.len() {
            // Some selection member is missing or not a line.
            for eid in edges {
                if !srcs.iter().any(|e| &e.id == eid) {
                    if self.circles.iter().any(|c| &c.id == eid)
                        || self.arcs.iter().any(|a| &a.id == eid)
                    {
                        return Err(SketchEditError::NotALineEntity { edge: eid.0 });
                    }
                    return Err(SketchEditError::UnknownEntity { entity: eid.0 });
                }
            }
        }
        for e in &srcs {
            let (p1x, p1y) = {
                let p1 = self.points.iter().find(|p| p.id == e.start).unwrap();
                (p1.x, p1.y)
            };
            let (p2x, p2y) = {
                let p2 = self.points.iter().find(|p| p.id == e.end).unwrap();
                (p2.x, p2.y)
            };
            let (fx, fy) = (p2x - p1x, p2y - p1y);
            let len = fx.hypot(fy);
            if len < 1e-12 {
                return Err(SketchEditError::DegenerateGeometry {
                    detail: "cannot offset a zero-length segment".to_string(),
                });
            }
            // Left normal of the unit direction.
            let (nx, ny) = (-fy / len * distance, fx / len * distance);
            let s = self.next_point_id();
            self.points.push(SketchPoint {
                id: s,
                x: p1x + nx,
                y: p1y + ny,
            });
            let en = self.next_point_id();
            self.points.push(SketchPoint {
                id: en,
                x: p2x + nx,
                y: p2y + ny,
            });
            let id = self.next_edge_id();
            self.edges.push(SketchEdge {
                id,
                start: s,
                end: en,
            });
            out.new_points.push(s.0);
            out.new_points.push(en.0);
            out.created.push(CreatedEdge::Line {
                edge: id.0,
                start: s.0,
                end: en.0,
            });
            // Link the offset to its source so the pair stays parallel under
            // every future solve.
            let constraint = SketchConstraint::Parallel(e.id, id);
            self.constraints.push(constraint.clone());
            out.created_constraints.push(constraint);
        }
        Ok(out)
    }

    // ── Wave D2 / SKETCH-008: slot ───────────────────────────────────────

    /// A stadium slot between two arc centres `(x1, y1)` and `(x2, y2)` with
    /// rim radius `r`: two semicircular arcs joined by two lines, every joint
    /// SHARED (one `PointId` per tangent point, so the loop is structurally
    /// closed) and every line↔arc joint linked by a `Tangent` constraint so
    /// the smoothness survives every future solve. Both arcs carry a
    /// `Radius(r)` so the two rims cannot drift apart. A zero-length centre
    /// line or a non-positive/non-finite radius is refused.
    pub fn create_slot(
        &mut self,
        x1: f64,
        y1: f64,
        x2: f64,
        y2: f64,
        r: f64,
    ) -> Result<EditCreation, SketchEditError> {
        if ![x1, y1, x2, y2, r].iter().all(|v| v.is_finite()) {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        if r <= 0.0 {
            return Err(SketchEditError::invalid("slot radius must be positive"));
        }
        let (dx, dy) = (x2 - x1, y2 - y1);
        let len = dx.hypot(dy);
        if len < 1e-12 {
            return Err(SketchEditError::DegenerateGeometry {
                detail: "slot arc centres coincide — a slot needs a centre-to-centre distance"
                    .to_string(),
            });
        }
        // Unit direction along the slot axis and its left normal.
        let (ux, uy) = (dx / len, dy / len);
        let (nx, ny) = (-uy * r, ux * r);
        let mut out = EditCreation::default();
        // Six points: two arc centres + four tangent points.
        let c1 = self.next_point_id();
        self.points.push(SketchPoint {
            id: c1,
            x: x1,
            y: y1,
        });
        let c2 = self.next_point_id();
        self.points.push(SketchPoint {
            id: c2,
            x: x2,
            y: y2,
        });
        let pa = self.next_point_id(); // c1 + n  (top, left of travel)
        self.points.push(SketchPoint {
            id: pa,
            x: x1 + nx,
            y: y1 + ny,
        });
        let pb = self.next_point_id(); // c2 + n
        self.points.push(SketchPoint {
            id: pb,
            x: x2 + nx,
            y: y2 + ny,
        });
        let pc = self.next_point_id(); // c2 − n
        self.points.push(SketchPoint {
            id: pc,
            x: x2 - nx,
            y: y2 - ny,
        });
        let pd = self.next_point_id(); // c1 − n
        self.points.push(SketchPoint {
            id: pd,
            x: x1 - nx,
            y: y1 - ny,
        });
        out.new_points.extend([c1.0, c2.0, pa.0, pb.0, pc.0, pd.0]);

        let arc_left = self.next_edge_id();
        self.arcs.push(SketchArc {
            id: arc_left,
            center: c1,
            start: pd,
            end: pa,
            ccw: true,
        });
        let top = self.next_edge_id();
        self.edges.push(SketchEdge {
            id: top,
            start: pa,
            end: pb,
        });
        let arc_right = self.next_edge_id();
        self.arcs.push(SketchArc {
            id: arc_right,
            center: c2,
            start: pb,
            end: pc,
            ccw: true,
        });
        let bottom = self.next_edge_id();
        self.edges.push(SketchEdge {
            id: bottom,
            start: pc,
            end: pd,
        });
        out.created.push(CreatedEdge::Arc {
            edge: arc_left.0,
            center: c1.0,
            start: pd.0,
            end: pa.0,
            ccw: true,
        });
        out.created.push(CreatedEdge::Line {
            edge: top.0,
            start: pa.0,
            end: pb.0,
        });
        out.created.push(CreatedEdge::Arc {
            edge: arc_right.0,
            center: c2.0,
            start: pb.0,
            end: pc.0,
            ccw: true,
        });
        out.created.push(CreatedEdge::Line {
            edge: bottom.0,
            start: pc.0,
            end: pd.0,
        });

        // Smoothness at all four joints plus matched rim radii. With the
        // shared tangent points these keep the stadium a stadium under every
        // future solve; the kernel's line↔arc tangency is the true
        // distance-to-centre equation, and the always-on arc
        // well-formedness residual pins each endpoint to its own circle.
        for constraint in [
            SketchConstraint::Tangent(top, arc_left),
            SketchConstraint::Tangent(top, arc_right),
            SketchConstraint::Tangent(bottom, arc_left),
            SketchConstraint::Tangent(bottom, arc_right),
            SketchConstraint::Radius(arc_left, r),
            SketchConstraint::Radius(arc_right, r),
        ] {
            self.constraints.push(constraint.clone());
            out.created_constraints.push(constraint);
        }
        Ok(out)
    }

    // ── Wave D2 / SKETCH-005: polygon ────────────────────────────────────

    /// A regular n-gon inscribed in the circle of centre `(cx, cy)` and
    /// circumradius `r`: n lines with SHARED vertices, an `EqualLength` pair
    /// between each edge and the first, and a `Distance` from the centre to
    /// EVERY vertex. The inscribed distances pin the vertices to the circle;
    /// the equal chords then make the polygon regular, with exactly the
    /// placement freedom a polygon should have (translation + rotation).
    /// Refuses n < 3, a non-positive/non-finite radius, or non-finite centre.
    pub fn create_polygon(
        &mut self,
        cx: f64,
        cy: f64,
        r: f64,
        sides: usize,
    ) -> Result<EditCreation, SketchEditError> {
        if ![cx, cy, r].iter().all(|v| v.is_finite()) {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        if !r.is_finite() || r <= 0.0 {
            return Err(SketchEditError::invalid("polygon radius must be positive"));
        }
        if sides < 3 {
            return Err(SketchEditError::invalid(
                "a polygon needs at least three sides",
            ));
        }
        let mut out = EditCreation::default();
        let center = self.next_point_id();
        self.points.push(SketchPoint {
            id: center,
            x: cx,
            y: cy,
        });
        out.new_points.push(center.0);
        // First vertex at the top (angle +90°), counter-clockwise — the same
        // starting convention as a circle's rim at (cx, cy + r).
        let step = std::f64::consts::TAU / sides as f64;
        let mut vertex_ids = Vec::with_capacity(sides);
        for i in 0..sides {
            let angle = std::f64::consts::FRAC_PI_2 - step * i as f64;
            let id = self.next_point_id();
            self.points.push(SketchPoint {
                id,
                x: cx + r * angle.cos(),
                y: cy + r * angle.sin(),
            });
            out.new_points.push(id.0);
            vertex_ids.push(id);
        }
        let mut edge_ids = Vec::with_capacity(sides);
        for i in 0..sides {
            let id = self.next_edge_id();
            self.edges.push(SketchEdge {
                id,
                start: vertex_ids[i],
                end: vertex_ids[(i + 1) % sides],
            });
            out.created.push(CreatedEdge::Line {
                edge: id.0,
                start: vertex_ids[i].0,
                end: vertex_ids[(i + 1) % sides].0,
            });
            edge_ids.push(id);
        }
        // Inscription: every vertex at the authored circumradius.
        for v in &vertex_ids {
            let constraint = SketchConstraint::Distance(center, *v, r);
            self.constraints.push(constraint.clone());
            out.created_constraints.push(constraint);
        }
        // Equal chords, each measured against the first edge.
        for e in &edge_ids[1..] {
            let constraint = SketchConstraint::EqualLength(edge_ids[0], *e);
            self.constraints.push(constraint.clone());
            out.created_constraints.push(constraint);
        }
        Ok(out)
    }

    // ── SKETCH-020: fillet / chamfer ─────────────────────────────────────

    /// The shared corner point of two lines, or an error. Refuses when the
    /// edges do not share exactly one endpoint, when the corner point is used
    /// by other geometry, or when it is pinned by a FixPoint (a fillet moves
    /// the corner onto a tangent point, and a pinned corner would fight the
    /// solve — refused up front instead of manufacturing a conflict).
    fn fillet_corner_point(
        &self,
        ea: EdgeId,
        eb: EdgeId,
    ) -> Result<(SketchEdge, SketchEdge, PointId), SketchEditError> {
        let edge_a = self
            .edges
            .iter()
            .find(|e| e.id == ea)
            .ok_or(SketchEditError::UnknownEntity { entity: ea.0 })?
            .clone();
        let edge_b = self
            .edges
            .iter()
            .find(|e| e.id == eb)
            .ok_or(SketchEditError::UnknownEntity { entity: eb.0 })?
            .clone();
        let shared: Vec<PointId> = [edge_a.start, edge_a.end]
            .into_iter()
            .filter(|p| p == &edge_b.start || p == &edge_b.end)
            .collect();
        if shared.len() != 1 {
            return Err(SketchEditError::invalid(
                "fillet requires exactly one shared corner point",
            ));
        }
        let corner = shared[0];
        // The corner must belong to exactly these two edges.
        let other_users = self
            .edges
            .iter()
            .filter(|e| e.id != ea && e.id != eb)
            .filter(|e| e.start == corner || e.end == corner)
            .count()
            + self
                .circles
                .iter()
                .filter(|c| c.center == corner || c.rim_point == corner)
                .count()
            + self
                .arcs
                .iter()
                .filter(|a| a.center == corner || a.start == corner || a.end == corner)
                .count();
        if other_users > 0 {
            return Err(SketchEditError::invalid(
                "the corner point is shared with other geometry",
            ));
        }
        if self
            .constraints
            .iter()
            .any(|c| matches!(c, SketchConstraint::FixPoint(p, _, _) if *p == corner))
        {
            return Err(SketchEditError::invalid(
                "the corner point is pinned by a FixPoint",
            ));
        }
        Ok((edge_a, edge_b, corner))
    }

    /// SKETCH-020 (fillet form): replace the corner between two lines with a
    /// tangent arc of `radius`. The corner point SURVIVES as the arc's start
    /// (moved onto the first tangent point); the second edge is rebound onto
    /// the new second tangent point (its own id survives — the rebound is
    /// explicit in [`EditCreation::rebound_edges`]); two `Tangent`
    /// constraints tie the arc to both lines. The arc's sweep sense is
    /// computed from the geometry so the D1.1 invariants hold.
    pub fn fillet_corner(
        &mut self,
        ea: EdgeId,
        eb: EdgeId,
        radius: f64,
    ) -> Result<EditCreation, SketchEditError> {
        if !radius.is_finite() || radius <= 0.0 {
            return Err(SketchEditError::invalid(
                "fillet radius must be finite and positive",
            ));
        }
        let (edge_a, edge_b, corner) = self.fillet_corner_point(ea, eb)?;
        let pt = |pid: PointId| self.points.iter().find(|p| p.id == pid).unwrap();
        let (cx, cy) = (pt(corner).x, pt(corner).y);
        // Unit directions pointing AWAY from the corner along each edge.
        let dir = |from: PointId, to: PointId| -> (f64, f64) {
            let a = pt(from);
            let b = pt(to);
            let (dx, dy) = if from == corner {
                (b.x - a.x, b.y - a.y)
            } else {
                (a.x - b.x, a.y - b.y)
            };
            let len = dx.hypot(dy);
            (dx / len, dy / len)
        };
        let a_start = if edge_a.start == corner {
            edge_a.end
        } else {
            edge_a.start
        };
        let b_start = if edge_b.start == corner {
            edge_b.end
        } else {
            edge_b.start
        };
        let (ua, ub) = (dir(corner, a_start), dir(corner, b_start));
        let dot = (ua.0 * ub.0 + ua.1 * ub.1).clamp(-1.0, 1.0);
        let theta = dot.acos();
        if !(1e-9..(std::f64::consts::PI - 1e-9)).contains(&theta) {
            return Err(SketchEditError::DegenerateGeometry {
                detail: "the corner is straight or folded; nothing to round".to_string(),
            });
        }
        let tangent_offset = radius / (theta / 2.0).tan();
        // Each edge must be long enough to host its tangent point.
        for (from, edge_len) in [
            (a_start, (pt(a_start).x - cx).hypot(pt(a_start).y - cy)),
            (b_start, (pt(b_start).x - cx).hypot(pt(b_start).y - cy)),
        ] {
            let _ = from;
            if tangent_offset >= edge_len {
                return Err(SketchEditError::invalid(
                    "fillet radius is too large for the corner's edges",
                ));
            }
        }
        let (tax, tay) = (cx + ua.0 * tangent_offset, cy + ua.1 * tangent_offset);
        let (tbx, tby) = (cx + ub.0 * tangent_offset, cy + ub.1 * tangent_offset);
        // Centre on the angle bisector at radius/sin(θ/2) from the corner.
        let (bisx, bisy) = (ua.0 + ub.0, ua.1 + ub.1);
        let bis_len = bisx.hypot(bisy);
        let centre_dist = radius / (theta / 2.0).sin();
        let (ccx, ccy) = (
            cx + bisx / bis_len * centre_dist,
            cy + bisy / bis_len * centre_dist,
        );
        // Sweep sense: the fillet is the MINOR arc from TA to TB around the
        // centre — CCW when the cross product of (TA−C, TB−C) is positive.
        let cross = (tax - ccx) * (tby - ccy) - (tay - ccy) * (tbx - ccx);
        let mut out = EditCreation::default();
        // The corner point survives as the arc's start, moved onto TA.
        self.move_point(corner, tax, tay)?;
        let tb = self.next_point_id();
        self.points.push(SketchPoint {
            id: tb,
            x: tbx,
            y: tby,
        });
        let centre_p = self.next_point_id();
        self.points.push(SketchPoint {
            id: centre_p,
            x: ccx,
            y: ccy,
        });
        let arc_id = self.next_edge_id();
        self.arcs.push(SketchArc {
            id: arc_id,
            center: centre_p,
            start: corner,
            end: tb,
            ccw: cross > 0.0,
        });
        out.new_points.push(tb.0);
        out.new_points.push(centre_p.0);
        out.created.push(CreatedEdge::Arc {
            edge: arc_id.0,
            center: centre_p.0,
            start: corner.0,
            end: tb.0,
            ccw: cross > 0.0,
        });
        // Rebind the second edge onto the new tangent point (explicit).
        let rebound = self.rebind_edge_endpoint(edge_b.id, corner, tb)?;
        out.rebound_edges.push(rebound);
        // Tie the arc to both lines with the solver's true tangency.
        for (line, order) in [(edge_a.id, false), (edge_b.id, true)] {
            let constraint = if order {
                SketchConstraint::Tangent(arc_id, line)
            } else {
                SketchConstraint::Tangent(line, arc_id)
            };
            self.constraints.push(constraint.clone());
            out.created_constraints.push(constraint);
        }
        Ok(out)
    }

    /// SKETCH-020 (chamfer form): replace the corner with a straight segment
    /// cut at `first` along edge A and `second` along edge B. Same
    /// identity/corner contract as [`Self::fillet_corner`], without the arc
    /// or the tangency constraints.
    pub fn chamfer_corner(
        &mut self,
        ea: EdgeId,
        eb: EdgeId,
        first: f64,
        second: f64,
    ) -> Result<EditCreation, SketchEditError> {
        for (v, name) in [(first, "first"), (second, "second")] {
            if !v.is_finite() || v <= 0.0 {
                return Err(SketchEditError::invalid(format!(
                    "chamfer {name} distance must be finite and positive"
                )));
            }
        }
        let (edge_a, edge_b, corner) = self.fillet_corner_point(ea, eb)?;
        let pt = |pid: PointId| self.points.iter().find(|p| p.id == pid).unwrap();
        let (cx, cy) = (pt(corner).x, pt(corner).y);
        let dir = |from: PointId, to: PointId| -> (f64, f64) {
            let a = pt(from);
            let b = pt(to);
            let (dx, dy) = if from == corner {
                (b.x - a.x, b.y - a.y)
            } else {
                (a.x - b.x, a.y - b.y)
            };
            let len = dx.hypot(dy);
            (dx / len, dy / len)
        };
        let a_start = if edge_a.start == corner {
            edge_a.end
        } else {
            edge_a.start
        };
        let b_start = if edge_b.start == corner {
            edge_b.end
        } else {
            edge_b.start
        };
        let (ua, ub) = (dir(corner, a_start), dir(corner, b_start));
        for (u, d, from) in [(ua, first, a_start), (ub, second, b_start)] {
            let _ = u;
            let l = (pt(from).x - cx).hypot(pt(from).y - cy);
            if d >= l {
                return Err(SketchEditError::invalid(
                    "chamfer distance is too large for the corner's edges",
                ));
            }
        }
        let mut out = EditCreation::default();
        let (tax, tay) = (cx + ua.0 * first, cy + ua.1 * first);
        let (tbx, tby) = (cx + ub.0 * second, cy + ub.1 * second);
        self.move_point(corner, tax, tay)?;
        let tb = self.next_point_id();
        self.points.push(SketchPoint {
            id: tb,
            x: tbx,
            y: tby,
        });
        let chamfer_id = self.next_edge_id();
        self.edges.push(SketchEdge {
            id: chamfer_id,
            start: corner,
            end: tb,
        });
        out.new_points.push(tb.0);
        out.created.push(CreatedEdge::Line {
            edge: chamfer_id.0,
            start: corner.0,
            end: tb.0,
        });
        let rebound = self.rebind_edge_endpoint(edge_b.id, corner, tb)?;
        out.rebound_edges.push(rebound);
        Ok(out)
    }

    // ── SKETCH-021: patterns ─────────────────────────────────────────────

    /// `count` total instances of the selection: the seed plus `count − 1`
    /// translated copies. Copies are pure geometry (see
    /// [`Self::copy_entities`] for the constraint-copying contract).
    pub fn pattern_linear(
        &mut self,
        edges: &[EdgeId],
        count: usize,
        dx: f64,
        dy: f64,
    ) -> Result<EditCreation, SketchEditError> {
        if count < 2 {
            return Err(SketchEditError::invalid(
                "a pattern needs at least 2 instances",
            ));
        }
        Self::validate_finite2(dx, dy)?;
        let mut out = EditCreation::default();
        for i in 1..count {
            let step = self.copy_entities(edges, dx * i as f64, dy * i as f64)?;
            // SKETCH-021 closure: link EVERY corresponding point pair of this
            // instance to its seed with a rigid-translation constraint, so the
            // instance answers seed edits through the solver (the canonical
            // "instances linked to seed" acceptance). The per-instance offset
            // is a CONSTANT of the link.
            for (src, inst) in &step.point_correspondence {
                let link = SketchConstraint::PatternOffset {
                    source: PointId(*src),
                    target: PointId(*inst),
                    dx: dx * i as f64,
                    dy: dy * i as f64,
                };
                self.add_constraint(link.clone());
                out.created_constraints.push(link);
            }
            out.point_correspondence.extend(step.point_correspondence);
            out.new_points.extend(step.new_points);
            out.created.extend(step.created);
            out.created_constraints.extend(step.created_constraints);
        }
        Ok(out)
    }

    /// `count` total instances of the selection rotated by `angle_step_rad`
    /// per step about `(cx, cy)`. Implemented as rotate-then-copy: the seed
    /// is rotated into each instance position, copied, and rotated back, so
    /// the seed itself is untouched and every instance is a pure copy.
    pub fn pattern_circular(
        &mut self,
        edges: &[EdgeId],
        count: usize,
        cx: f64,
        cy: f64,
        angle_step_rad: f64,
    ) -> Result<EditCreation, SketchEditError> {
        if count < 2 {
            return Err(SketchEditError::invalid(
                "a pattern needs at least 2 instances",
            ));
        }
        if !angle_step_rad.is_finite() {
            return Err(SketchEditError::NonFiniteCoordinate);
        }
        // The points that make up the seed (through its edges).
        let mut seed_points: Vec<PointId> = Vec::new();
        for eid in edges {
            if let Some(e) = self.edges.iter().find(|e| e.id == *eid) {
                seed_points.push(e.start);
                seed_points.push(e.end);
            } else if let Some(c) = self.circles.iter().find(|c| c.id == *eid) {
                seed_points.push(c.center);
                seed_points.push(c.rim_point);
            } else if let Some(a) = self.arcs.iter().find(|a| a.id == *eid) {
                seed_points.push(a.center);
                seed_points.push(a.start);
                seed_points.push(a.end);
            } else {
                return Err(SketchEditError::UnknownEntity { entity: eid.0 });
            }
        }
        seed_points.sort_by_key(|p| p.0);
        seed_points.dedup();
        let mut out = EditCreation::default();
        for i in 1..count {
            let angle = angle_step_rad * i as f64;
            self.rotate_points(&seed_points, cx, cy, angle)?;
            let step = self.copy_entities(edges, 0.0, 0.0)?;
            self.rotate_points(&seed_points, cx, cy, -angle)?;
            // SKETCH-021 closure: link every corresponding point pair with a
            // rigid-rotation constraint about the SAME centre, so rotating or
            // reshaping the seed propagates to the instance through the solve.
            for (src, inst) in &step.point_correspondence {
                let link = SketchConstraint::PatternRotation {
                    source: PointId(*src),
                    target: PointId(*inst),
                    center_x: cx,
                    center_y: cy,
                    angle_rad: angle,
                };
                self.add_constraint(link.clone());
                out.created_constraints.push(link);
            }
            out.point_correspondence.extend(step.point_correspondence);
            out.new_points.extend(step.new_points);
            out.created.extend(step.created);
            out.created_constraints.extend(step.created_constraints);
        }
        Ok(out)
    }
}

/// TRUE when the constraint references the given point anywhere in its payload.
fn constraint_touches_point(c: &SketchConstraint, p: PointId) -> bool {
    match c {
        SketchConstraint::Horizontal(q) | SketchConstraint::Vertical(q) => *q == p,
        SketchConstraint::Coincident(a, b) => *a == p || *b == p,
        SketchConstraint::Distance(a, b, _) => *a == p || *b == p,
        SketchConstraint::FixPoint(q, _, _) => *q == p,
        SketchConstraint::Midpoint(q, _) => *q == p,
        SketchConstraint::Symmetric(a, b, _) => *a == p || *b == p,
        // Pattern links reference BOTH the seed and the instance point, so a
        // cascade removing either side takes the link with it — a link whose
        // seed or instance is gone is a dangling reference, and none may
        // survive a deletion.
        SketchConstraint::PatternOffset { source, target, .. }
        | SketchConstraint::PatternRotation { source, target, .. } => *source == p || *target == p,
        _ => false,
    }
}

/// TRUE when the constraint references the given edge anywhere in its payload.
fn constraint_touches_edge(c: &SketchConstraint, e: EdgeId) -> bool {
    match c {
        SketchConstraint::Tangent(a, b)
        | SketchConstraint::InternalTangent(a, b)
        | SketchConstraint::Parallel(a, b)
        | SketchConstraint::Perpendicular(a, b)
        | SketchConstraint::EqualLength(a, b)
        | SketchConstraint::Angle(a, b, _)
        | SketchConstraint::Concentric(a, b)
        | SketchConstraint::Collinear(a, b) => *a == e || *b == e,
        SketchConstraint::EdgeHorizontal(q) | SketchConstraint::EdgeVertical(q) => *q == e,
        SketchConstraint::Radius(q, _) | SketchConstraint::Diameter(q, _) => *q == e,
        SketchConstraint::Midpoint(_, q) => *q == e,
        SketchConstraint::Symmetric(_, _, q) => *q == e,
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn solver(points: Vec<(usize, f64, f64)>, edges: Vec<(usize, usize, usize)>) -> SketchSolver {
        let pts = points
            .into_iter()
            .map(|(id, x, y)| SketchPoint {
                id: PointId(id),
                x,
                y,
            })
            .collect();
        let egs = edges
            .into_iter()
            .map(|(id, s, e)| SketchEdge {
                id: EdgeId(id),
                start: PointId(s),
                end: PointId(e),
            })
            .collect();
        SketchSolver::new(pts, egs, vec![])
    }

    fn coords(s: &SketchSolver, pid: usize) -> (f64, f64) {
        let p = s.points.iter().find(|p| p.id.0 == pid).unwrap();
        (p.x, p.y)
    }

    /// Kernel edge id of the i-th created entity.
    fn edge_id(out: &EditCreation, i: usize) -> usize {
        match &out.created[i] {
            CreatedEdge::Line { edge, .. }
            | CreatedEdge::Circle { edge, .. }
            | CreatedEdge::Arc { edge, .. } => *edge,
        }
    }

    // ── deletion contract ────────────────────────────────────────────────

    /// A free point deletes cleanly; a point referenced by an edge is
    /// REFUSED with the referencing edges named (mandate §4: no silent
    /// dangling).
    #[test]
    fn d14_deleting_a_referenced_point_is_refused_with_evidence() {
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 10.0, 0.0), (2, 5.0, 5.0)],
            vec![(0, 0, 1)],
        );
        // Point 2 is free: deletes cleanly.
        let d = s
            .delete_entity(EntityRef::Point(2))
            .expect("free point deletes");
        assert_eq!(d.removed_points, vec![2]);
        assert!(s.points.iter().all(|p| p.id.0 != 2));
        // Point 0 is an edge endpoint: refused, with the edge named.
        let err = s.delete_entity(EntityRef::Point(0)).unwrap_err();
        assert_eq!(
            err,
            SketchEditError::DependentGeometry {
                point: 0,
                referenced_by_edges: vec![0]
            }
        );
        assert!(
            s.has_point(PointId(0)),
            "the refused deletion must not mutate"
        );
    }

    /// Deleting an edge removes it, drops the constraints referencing it
    /// (LISTED — never silent), and collects its now-orphaned points with
    /// THEIR constraints too.
    #[test]
    fn d14_deleting_an_edge_cascades_with_a_complete_typed_outcome() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 10.0, 0.0)], vec![(0, 0, 1)]);
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.add_constraint(SketchConstraint::Distance(PointId(0), PointId(1), 10.0));
        s.add_constraint(SketchConstraint::Horizontal(PointId(0)));
        let d = s.delete_entity(EntityRef::Edge(0)).expect("deletes");
        assert_eq!(d.removed_edges, vec![0]);
        assert_eq!(
            d.removed_points,
            vec![0, 1],
            "both endpoints become orphans"
        );
        // Authored indices at call time: EdgeHorizontal(0)=0, Distance=1,
        // Horizontal(p0)=2. The edge constraint AND the point constraints go.
        assert_eq!(d.removed_constraints, vec![0, 1, 2]);
        assert!(s.edges.is_empty());
        assert!(s.points.is_empty());
        assert!(s.constraints.is_empty(), "no dangling constraint survives");
    }

    /// A point shared between two edges survives deleting one of them.
    #[test]
    fn d14_deleting_one_of_two_edges_keeps_their_shared_point() {
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 10.0, 0.0), (2, 10.0, 10.0)],
            vec![(0, 0, 1), (1, 1, 2)],
        );
        let d = s.delete_entity(EntityRef::Edge(0)).expect("deletes");
        assert_eq!(
            d.removed_points,
            vec![0],
            "only the unshared endpoint is collected"
        );
        assert!(s.has_point(PointId(1)), "the shared corner survives");
        assert!(s.has_point(PointId(2)));
    }

    /// Deleting a circle collects centre and rim; an unknown id refuses.
    #[test]
    fn d14_deleting_a_circle_and_an_unknown_entity() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![]);
        s.add_circle(SketchCircle {
            id: EdgeId(0),
            center: PointId(0),
            rim_point: PointId(1),
        });
        let d = s.delete_entity(EntityRef::Edge(0)).expect("circle deletes");
        assert_eq!(d.removed_points, vec![0, 1]);
        assert!(s.circles.is_empty());
        let err = s.delete_entity(EntityRef::Edge(99)).unwrap_err();
        assert_eq!(err, SketchEditError::UnknownEntity { entity: 99 });
    }

    // ── move / transform (SKETCH-019) ────────────────────────────────────

    #[test]
    fn d14_move_point_is_validated_before_mutation() {
        let mut s = solver(vec![(0, 0.0, 0.0)], vec![]);
        s.move_point(PointId(0), 3.0, 4.0).expect("moves");
        assert_eq!(coords(&s, 0), (3.0, 4.0));
        assert_eq!(
            s.move_point(PointId(0), f64::NAN, 0.0).unwrap_err(),
            SketchEditError::NonFiniteCoordinate
        );
        assert_eq!(
            s.move_point(PointId(7), 1.0, 1.0).unwrap_err(),
            SketchEditError::UnknownEntity { entity: 7 }
        );
        assert_eq!(coords(&s, 0), (3.0, 4.0), "refused moves never mutate");
    }

    #[test]
    fn d14_rotate_and_scale_move_the_points_mathematically() {
        let mut s = solver(vec![(0, 1.0, 0.0), (1, 2.0, 0.0)], vec![]);
        s.rotate_points(
            &[PointId(0), PointId(1)],
            0.0,
            0.0,
            std::f64::consts::FRAC_PI_2,
        )
        .expect("rotates");
        let (x, y) = coords(&s, 0);
        assert!(
            (x - 0.0).abs() < 1e-12 && (y - 1.0).abs() < 1e-12,
            "90° CCW: (1,0)→(0,1), got ({x},{y})"
        );
        s.scale_points(&[PointId(0)], 0.0, 0.0, 2.0)
            .expect("scales");
        let (x, y) = coords(&s, 0);
        assert!((x - 0.0).abs() < 1e-12 && (y - 2.0).abs() < 1e-12);
        assert!(s.scale_points(&[PointId(0)], 0.0, 0.0, -1.0).is_err());
        assert!(s.rotate_points(&[PointId(9)], 0.0, 0.0, 1.0).is_err());
    }

    /// THE SKETCH-019 GATE: constraints survive a move because the SOLVE
    /// drives the geometry back — the drag never overwrites constraint truth.
    #[test]
    fn d14_a_moved_constrained_point_is_pulled_back_by_the_solve() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        s.add_constraint(SketchConstraint::FixPoint(PointId(0), 0.0, 0.0));
        s.add_constraint(SketchConstraint::Distance(PointId(0), PointId(1), 5.0));
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.move_point(PointId(1), 50.0, 50.0)
            .expect("raw move applies");
        let r = s.solve(500, 1e-9);
        assert!(r.converged);
        // Solver-produced geometry: distance 5, horizontal — NOT the raw drag.
        let (x1, y1) = coords(&s, 1);
        assert!(
            (x1 - 5.0).abs() < 1e-6 && y1.abs() < 1e-6,
            "solver drives the drag back, got ({x1},{y1})"
        );
    }

    // ── trim / extend (SKETCH-014 / 015) ─────────────────────────────────

    #[test]
    fn d14_trim_moves_the_chosen_endpoint_and_keeps_every_id() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 10.0, 0.0)], vec![(0, 0, 1)]);
        s.add_constraint(SketchConstraint::FixPoint(PointId(0), 0.0, 0.0));
        s.move_line_endpoint(EdgeId(0), LineEnd::End, 6.0, 0.0)
            .expect("trims");
        assert_eq!(coords(&s, 1), (6.0, 0.0));
        assert!(
            s.has_edge(EdgeId(0)) && s.has_point(PointId(1)),
            "identity survives trim"
        );
    }

    #[test]
    fn d14_extend_reaches_the_true_intersection_and_refuses_parallel() {
        // Line A ends at (5,0); line B crosses x=8 vertically.
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 5.0, 0.0), (2, 8.0, -5.0), (3, 8.0, 5.0)],
            vec![(0, 0, 1), (1, 2, 3)],
        );
        let (ix, iy) = s
            .extend_line_to_intersection(EdgeId(0), EdgeId(1))
            .expect("extends");
        assert!((ix - 8.0).abs() < 1e-12 && iy.abs() < 1e-12);
        assert_eq!(
            coords(&s, 1),
            (8.0, 0.0),
            "the near endpoint lands on the intersection"
        );
        // Parallel lines refuse.
        let mut p = solver(
            vec![(0, 0.0, 0.0), (1, 5.0, 0.0), (2, 0.0, 3.0), (3, 5.0, 3.0)],
            vec![(0, 0, 1), (1, 2, 3)],
        );
        assert!(matches!(
            p.extend_line_to_intersection(EdgeId(0), EdgeId(1)),
            Err(SketchEditError::NoIntersection { .. })
        ));
    }

    // ── split (SKETCH-016) ───────────────────────────────────────────────

    #[test]
    fn d14_split_creates_two_halves_and_drops_edge_constraints_explicitly() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 10.0, 0.0)], vec![(0, 0, 1)]);
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.add_constraint(SketchConstraint::FixPoint(PointId(0), 0.0, 0.0));
        let (del, out) = s.split_line(EdgeId(0), 0.5).expect("splits");
        assert!(!s.has_edge(EdgeId(0)), "the original edge is removed");
        assert_eq!(out.created.len(), 2);
        assert_eq!(out.new_points.len(), 1);
        assert_eq!(
            del.removed_edges,
            vec![0],
            "the removed original edge is named in the deletion half"
        );
        assert_eq!(
            del.removed_constraints,
            vec![0],
            "the edge constraint is dropped, LISTED"
        );
        assert_eq!(out.dropped_constraints, vec![0]);
        // The point constraint on the surviving endpoint is untouched.
        assert!(matches!(
            s.constraints[0],
            SketchConstraint::FixPoint(PointId(0), _, _)
        ));
        // The two halves share the split point and span the original extent.
        let e1 = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 0)).unwrap();
        let e2 = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 1)).unwrap();
        assert_eq!(e1.end, e2.start, "the halves share the split point");
        assert!((coords(&s, e1.end.0).0 - 5.0).abs() < 1e-12);
    }

    // ── copy / mirror (SKETCH-018 / 019-copy) ────────────────────────────

    #[test]
    fn d14_copy_creates_fresh_identity_and_shares_internal_corners() {
        // An L: two edges sharing point 1.
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 10.0, 0.0), (2, 10.0, 10.0)],
            vec![(0, 0, 1), (1, 1, 2)],
        );
        let out = s
            .copy_entities(&[EdgeId(0), EdgeId(1)], 5.0, 0.0)
            .expect("copies");
        assert_eq!(out.new_points.len(), 3, "the shared corner is cloned once");
        assert_eq!(out.created.len(), 2);
        assert_eq!(
            s.constraints.len(),
            0,
            "constraints are NOT copied (documented)"
        );
        // Originals untouched.
        assert_eq!(coords(&s, 0), (0.0, 0.0));
        let c = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 0)).unwrap();
        assert_eq!(coords(&s, c.start.0), (5.0, 0.0));
    }

    #[test]
    fn d14_mirror_reflects_and_inverts_arc_sweep_sense() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 10.0, 0.0)], vec![(0, 0, 1)]);
        // An arc to the left of the axis, CCW.
        s.points.push(SketchPoint {
            id: PointId(2),
            x: -5.0,
            y: 0.0,
        });
        s.points.push(SketchPoint {
            id: PointId(3),
            x: -10.0,
            y: 0.0,
        });
        s.points.push(SketchPoint {
            id: PointId(4),
            x: -5.0,
            y: 5.0,
        });
        s.add_arc(SketchArc {
            id: EdgeId(1),
            center: PointId(2),
            start: PointId(3),
            end: PointId(4),
            ccw: true,
        });
        let out = s.mirror_entities(&[EdgeId(1)], EdgeId(0)).expect("mirrors");
        assert_eq!(out.created.len(), 1);
        let mirrored = s.arcs.iter().find(|a| a.id.0 == edge_id(&out, 0)).unwrap();
        assert!(
            !mirrored.ccw,
            "reflection inverts sweep sense (D1.1 ccw contract)"
        );
        // Reflected centre: (-5,0) across the y=0 axis (the axis line 0→1) →
        // the axis is HORIZONTAL (y=0), so the mirror of (x,y) is (x,−y)...
        // The axis through (0,0)-(10,0) reflects y → −y.
        let (mx, my) = coords(&s, mirrored.center.0);
        assert!(
            (mx - -5.0).abs() < 1e-12 && (my - 0.0).abs() < 1e-12,
            "centre on the axis stays"
        );
        let (sx, sy) = coords(&s, mirrored.start.0);
        assert!(
            (sy - 0.0).abs() < 1e-12 && (sx + 10.0).abs() < 1e-12,
            "start reflected to y=0"
        );
        let (ex, ey) = coords(&s, mirrored.end.0);
        assert!(
            (ey + 5.0).abs() < 1e-12,
            "end reflected to y=−5, got ({ex},{ey})"
        );
    }

    // ── offset (SKETCH-017) ──────────────────────────────────────────────

    #[test]
    fn d14_offset_creates_linked_parallel_geometry() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 10.0, 0.0)], vec![(0, 0, 1)]);
        let out = s.offset_lines(&[EdgeId(0)], 3.0).expect("offsets");
        assert_eq!(out.created.len(), 1);
        assert_eq!(
            out.created_constraints.len(),
            1,
            "the offset is LINKED by Parallel"
        );
        // Left of travel (0,0)→(10,0) is +y: offset endpoints at y=+3.
        let e = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 0)).unwrap();
        assert_eq!(coords(&s, e.start.0), (0.0, 3.0));
        assert_eq!(coords(&s, e.end.0), (10.0, 3.0));
        // A circle is refused truthfully; zero distance is refused.
        let mut c = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![]);
        c.add_circle(SketchCircle {
            id: EdgeId(0),
            center: PointId(0),
            rim_point: PointId(1),
        });
        assert!(matches!(
            c.offset_lines(&[EdgeId(0)], 1.0),
            Err(SketchEditError::NotALineEntity { edge: 0 })
        ));
        assert!(s.offset_lines(&[EdgeId(0)], 0.0).is_err());
    }

    // ── fillet / chamfer (SKETCH-020) ────────────────────────────────────

    fn right_corner() -> SketchSolver {
        // Two edges forming a right-angle corner at point 1: (0,0)→(10,0)→(10,10).
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 10.0, 0.0), (2, 10.0, 10.0)],
            vec![(0, 0, 1), (1, 1, 2)],
        );
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.add_constraint(SketchConstraint::EdgeVertical(EdgeId(1)));
        s
    }

    #[test]
    fn d14_fillet_replaces_the_corner_with_a_tangent_arc() {
        let mut s = right_corner();
        let out = s.fillet_corner(EdgeId(0), EdgeId(1), 2.0).expect("fillets");
        assert_eq!(out.created.len(), 1, "one arc replaces the corner");
        assert_eq!(
            out.created_constraints.len(),
            2,
            "two Tangent constraints tie the arc"
        );
        assert_eq!(
            out.rebound_edges,
            vec![ReboundEdge {
                edge: 1,
                from_point: 1,
                to_point: out.new_points[0]
            }],
            "the second edge is rebound onto the new tangent point, explicitly"
        );
        // The arc is well-formed: |start−centre| == |end−centre| == 2.
        let arc = s.arcs.iter().find(|a| a.id.0 == edge_id(&out, 0)).unwrap();
        let (arc_center, arc_start, arc_end) = (arc.center.0, arc.start.0, arc.end.0);
        let c = coords(&s, arc_center);
        let st = coords(&s, arc_start);
        let en = coords(&s, arc_end);
        let r_start = (st.0 - c.0).hypot(st.1 - c.1);
        let r_end = (en.0 - c.0).hypot(en.1 - c.1);
        assert!((r_start - 2.0).abs() < 1e-9 && (r_end - 2.0).abs() < 1e-9);
        // The well-formedness row drives the solve to convergence with the
        // tangency constraints intact.
        let r = s.solve(800, 1e-8);
        assert!(
            r.converged,
            "fillet geometry solves: residual={}",
            r.max_residual
        );
        // And the solve did not corrupt the arc's derived radius.
        let st2 = coords(&s, arc_start);
        let r_after = (st2.0 - c.0).hypot(st2.1 - c.1);
        assert!(
            (r_after - 2.0).abs() < 1e-5,
            "tangent arc keeps radius 2 after solve, got {r_after}"
        );
    }

    #[test]
    fn d14_fillet_refuses_shared_pinned_and_oversized_corners() {
        let mut s = right_corner();
        // The corner point is pinned: refused up front.
        s.add_constraint(SketchConstraint::FixPoint(PointId(1), 10.0, 0.0));
        assert!(s.fillet_corner(EdgeId(0), EdgeId(1), 2.0).is_err());
        // Oversized radius refuses.
        let mut s2 = right_corner();
        assert!(s2.fillet_corner(EdgeId(0), EdgeId(1), 100.0).is_err());
        // Non-adjacent edges refuse.
        let mut s3 = solver(
            vec![
                (0, 0.0, 0.0),
                (1, 10.0, 0.0),
                (2, 20.0, 0.0),
                (3, 30.0, 0.0),
            ],
            vec![(0, 0, 1), (1, 2, 3)],
        );
        assert!(s3.fillet_corner(EdgeId(0), EdgeId(1), 2.0).is_err());
    }

    #[test]
    fn d14_chamfer_replaces_the_corner_with_a_straight_segment() {
        let mut s = right_corner();
        let out = s
            .chamfer_corner(EdgeId(0), EdgeId(1), 3.0, 4.0)
            .expect("chamfers");
        assert_eq!(out.created.len(), 1);
        assert_eq!(
            out.created_constraints.len(),
            0,
            "a chamfer adds no tangency"
        );
        // Corner point moved to (7,0); new point at (10,4).
        let (cx, cy) = coords(&s, 1);
        assert!((cx - 7.0).abs() < 1e-12 && cy.abs() < 1e-12);
        let seg = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 0)).unwrap();
        let (ex, ey) = coords(&s, seg.end.0);
        assert!((ex - 10.0).abs() < 1e-12 && (ey - 4.0).abs() < 1e-12);
    }

    // ── patterns (SKETCH-021) ────────────────────────────────────────────

    #[test]
    fn d14_linear_pattern_creates_deterministic_instances_and_keeps_the_seed() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        let out = s
            .pattern_linear(&[EdgeId(0)], 3, 10.0, 0.0)
            .expect("patterns");
        assert_eq!(out.created.len(), 2, "seed + 2 instances");
        assert!(s.has_edge(EdgeId(0)), "the seed survives");
        // Instance i starts at x = 10*i.
        let e2 = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 0)).unwrap();
        assert_eq!(coords(&s, e2.start.0), (10.0, 0.0));
        let e3 = s.edges.iter().find(|e| e.id.0 == edge_id(&out, 1)).unwrap();
        assert_eq!(coords(&s, e3.start.0), (20.0, 0.0));
        // Determinism: the same call on an equal fresh solver yields equal ids
        // (allocation is max+1, never random).
        let mut t = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        let out2 = t
            .pattern_linear(&[EdgeId(0)], 3, 10.0, 0.0)
            .expect("patterns");
        assert_eq!(out, out2);
        assert!(s.pattern_linear(&[EdgeId(0)], 1, 1.0, 0.0).is_err());
    }

    #[test]
    fn d14_circular_pattern_rotates_instances_about_the_centre() {
        let mut s = solver(vec![(0, 5.0, 0.0), (1, 8.0, 0.0)], vec![(0, 0, 1)]);
        let out = s
            .pattern_circular(&[EdgeId(0)], 4, 0.0, 0.0, std::f64::consts::FRAC_PI_2)
            .expect("patterns");
        assert_eq!(out.created.len(), 3);
        assert_eq!(coords(&s, 0), (5.0, 0.0), "the seed is untouched");
        // Each instance's start sits at radius 5 from the origin, 90° apart.
        for i in 0..out.created.len() {
            let eid = edge_id(&out, i);
            let e = s.edges.iter().find(|e| e.id.0 == eid).unwrap();
            let (x, y) = coords(&s, e.start.0);
            let r = x.hypot(y);
            assert!(
                (r - 5.0).abs() < 1e-9,
                "instance on the same radius, got {r}"
            );
        }
    }

    // ── end-to-end: edit → solve → evidence ──────────────────────────────

    /// A deletion inside a constrained sketch leaves the remaining system
    /// solvable with truthful diagnostics — no dangling row, no fake status.
    #[test]
    fn d14_delete_then_solve_reports_truthful_diagnostics() {
        // Rectangle with one edge constrained; delete the edge and its
        // constraints; the rest still solves.
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 10.0, 0.0), (2, 10.0, 5.0)],
            vec![(0, 0, 1), (1, 1, 2)],
        );
        s.add_constraint(SketchConstraint::FixPoint(PointId(0), 0.0, 0.0));
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.add_constraint(SketchConstraint::EdgeVertical(EdgeId(1)));
        let d = s.delete_entity(EntityRef::Edge(0)).expect("deletes");
        // Authored: FixPoint(p0)=0, EdgeHorizontal(e0)=1, EdgeVertical(e1)=2.
        // The edge drops 1; p0 becomes an orphan and is collected, dropping
        // its FixPoint 0. The shared p1 and p2 survive with edge 1.
        assert_eq!(d.removed_constraints, vec![0, 1]);
        assert_eq!(d.removed_points, vec![0]);
        assert!(s.has_point(PointId(1)) && s.has_point(PointId(2)));
        let r = s.solve(500, 1e-9);
        assert!(r.converged, "the remaining system still solves");
        assert!(matches!(
            r.status,
            super::super::SolverStatus::UnderConstrained { .. }
        ));
        assert!(
            s.probe_all().is_empty(),
            "no conflict evidence after deletion"
        );
    }

    // ── SKETCH-021 closure: instances linked to the seed ─────────────────

    /// A linear pattern links EVERY corresponding point pair of every instance
    /// to its seed with a rigid-translation constraint, so editing the seed
    /// propagates to the instances on the next solve — the canonical
    /// "instances linked to seed" acceptance, enforced by the solver rather
    /// than claimed in prose.
    #[test]
    fn d14_linear_pattern_links_every_instance_point_to_the_seed() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        let out = s
            .pattern_linear(&[EdgeId(0)], 3, 10.0, 0.0)
            .expect("patterns");
        // 2 instances × 2 points = 4 linkage constraints.
        assert_eq!(out.created_constraints.len(), 4, "one link per point pair");
        assert!(out
            .created_constraints
            .iter()
            .all(|c| matches!(c, SketchConstraint::PatternOffset { .. })));

        // Now EDIT the seed the way a user drag would: move the seed's end
        // point and re-solve. The carry in `move_point` lands the seed where
        // it was dropped AND moves the instances rigidly; the solve confirms.
        s.move_point(PointId(1), 7.0, 3.0)
            .expect("seed edit applies");
        let r = s.solve(500, 1e-9);
        assert!(r.converged, "the linked system solves");
        assert_eq!(
            coords(&s, 1),
            (7.0, 3.0),
            "the seed lands where it was dropped"
        );
        let starts: Vec<(f64, f64)> = out
            .created
            .iter()
            .map(|ce| match ce {
                CreatedEdge::Line { start, .. } => coords(&s, *start),
                _ => panic!("line expected"),
            })
            .collect();
        let ends: Vec<(f64, f64)> = out
            .created
            .iter()
            .map(|ce| match ce {
                CreatedEdge::Line { end, .. } => coords(&s, *end),
                _ => panic!("line expected"),
            })
            .collect();
        // Instance 1 = seed + (10, 0); instance 2 = seed + (20, 0) — with the
        // seed now spanning (0,0)→(7,3).
        assert!(starts[0].0.abs() - 10.0 < 1e-6 && starts[0].1.abs() < 1e-6);
        assert!(ends[0].0.abs() - 17.0 < 1e-6 && (ends[0].1 - 3.0).abs() < 1e-6);
        assert!(starts[1].0.abs() - 20.0 < 1e-6 && starts[1].1.abs() < 1e-6);
        // Instance 2 end = seed end + (20, 0) = (27, 3).
        assert!(ends[1].0.abs() - 27.0 < 1e-6 && (ends[1].1 - 3.0).abs() < 1e-6);
    }

    /// A circular pattern links its instances with rigid-rotation constraints
    /// about the SAME captured centre, so a seed edit rotates the ring with it.
    #[test]
    fn d14_circular_pattern_links_instances_rotationally() {
        use std::f64::consts::FRAC_PI_2;
        let mut s = solver(vec![(0, 5.0, 0.0), (1, 8.0, 0.0)], vec![(0, 0, 1)]);
        let out = s
            .pattern_circular(&[EdgeId(0)], 4, 0.0, 0.0, FRAC_PI_2)
            .expect("patterns");
        assert_eq!(out.created_constraints.len(), 6, "3 instances × 2 points");
        assert!(out
            .created_constraints
            .iter()
            .all(|c| matches!(c, SketchConstraint::PatternRotation { .. })));

        // Now EDIT the seed: its start moves out to radius 6. A rotation link
        // is NOT carried by the raw move (only translation links are), so the
        // solve reconciles from the dragged state — the honest claims are:
        // the system CONVERGES with every link EXACTLY satisfied, i.e. each
        // instance start equals R(90°·k)(seed start) wherever the seed landed,
        // and the instance configuration CHANGED (the edit propagated).
        let starts_before: Vec<(f64, f64)> = (0..out.created.len())
            .map(|i| {
                let eid = edge_id(&out, i);
                let e = s.edges.iter().find(|e| e.id.0 == eid).unwrap();
                coords(&s, e.start.0)
            })
            .collect();
        s.move_point(PointId(0), 6.0, 0.0)
            .expect("seed edit applies");
        let r = s.solve(500, 1e-9);
        assert!(r.converged, "the linked ring solves");
        let (sx, sy) = coords(&s, 0);
        let seed_radius = sx.hypot(sy);
        for (i, angle) in [FRAC_PI_2, FRAC_PI_2 * 2.0, FRAC_PI_2 * 3.0]
            .iter()
            .enumerate()
        {
            let eid = edge_id(&out, i);
            let e = s.edges.iter().find(|e| e.id.0 == eid).unwrap();
            let (x, y) = coords(&s, e.start.0);
            // The link is satisfied exactly: instance start == R(angle)(seed start).
            let (cos, sin) = angle.sin_cos();
            let want_x = cos * sx - sin * sy;
            let want_y = sin * sx + cos * sy;
            assert!(
                (x - want_x).abs() < 1e-6 && (y - want_y).abs() < 1e-6,
                "instance {i} start is exactly the seed start rotated 90°×{i}"
            );
            assert!((x.hypot(y) - seed_radius).abs() < 1e-6, "rigid radius");
            // Propagation: the instance is NOT where it sat before the edit.
            assert!(
                (x - starts_before[i].0).abs() > 1e-9 || (y - starts_before[i].1).abs() > 1e-9,
                "instance {i} moved with the seed edit"
            );
        }
    }

    /// Rank/DOF honesty: each point-pair link contributes exactly TWO rows, so
    /// a 4-DOF free line patterned ×3 lands at exactly 4 DOF (12 free
    /// coordinates − 8 link equations). The links cannot silently over- or
    /// under-constrain.
    #[test]
    fn d14_pattern_links_remove_exactly_two_dof_per_point_pair() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        let before = s.solve(200, 1e-9);
        assert_eq!(before.dof, 4, "a free line is 4 DOF (D1.3 contract)");
        let _out = s
            .pattern_linear(&[EdgeId(0)], 3, 10.0, 0.0)
            .expect("patterns");
        let after = s.solve(200, 1e-9);
        // 3 lines = 12 coordinates; 4 links × 2 rows = 8 equations → 4 DOF.
        assert_eq!(after.dof, 4, "12 free − 8 link rows = 4; got {}", after.dof);
        assert!(after.converged);
    }

    /// Deleting the seed edge cascades its pattern links away WITH the edge —
    /// listed in the outcome, never silent — while the instances survive as
    /// independent geometry (their links die, their points stay).
    #[test]
    fn d14_deleting_the_seed_edge_removes_its_pattern_links_with_the_cascade() {
        let mut s = solver(vec![(0, 0.0, 0.0), (1, 5.0, 0.0)], vec![(0, 0, 1)]);
        let out = s
            .pattern_linear(&[EdgeId(0)], 2, 10.0, 0.0)
            .expect("patterns");
        let links_before = s.constraints.len();
        assert_eq!(links_before, 2, "one instance × 2 point links");

        let d = s.delete_entity(EntityRef::Edge(0)).expect("seed deletes");
        // The seed edge + its 2 now-unreferenced points + the 2 links that
        // referenced them, all named by the cascade.
        assert_eq!(d.removed_edges, vec![0]);
        assert_eq!(d.removed_points.len(), 2);
        assert_eq!(d.removed_constraints.len(), 2, "both links are listed");
        assert_eq!(s.constraints.len(), 0);
        // The instance survives: its edge and both its points are still there.
        let inst = match &out.created[0] {
            CreatedEdge::Line { edge, start, end } => {
                (EdgeId(*edge), PointId(*start), PointId(*end))
            }
            _ => panic!("line expected"),
        };
        assert!(s.has_edge(inst.0));
        assert!(s.has_point(inst.1) && s.has_point(inst.2));
        let r = s.solve(200, 1e-9);
        assert!(r.converged, "the surviving instance still solves");
    }

    /// Both linkage variants round-trip through serde with their constants
    /// intact — they ride the IPC boundary like every other constraint.
    #[test]
    fn d14_pattern_link_constraints_round_trip_through_serde() {
        let offset = SketchConstraint::PatternOffset {
            source: PointId(3),
            target: PointId(9),
            dx: 10.0,
            dy: -2.5,
        };
        let rotation = SketchConstraint::PatternRotation {
            source: PointId(3),
            target: PointId(9),
            center_x: 1.0,
            center_y: 2.0,
            angle_rad: std::f64::consts::FRAC_PI_6,
        };
        for c in [offset, rotation] {
            let json = serde_json::to_string(&c).expect("serializes");
            let back: SketchConstraint = serde_json::from_str(&json).expect("deserializes");
            assert_eq!(c, back);
        }
    }

    /// The stretch semantics of SKETCH-019: moving ONLY the endpoints enclosed
    /// by a selection window stretches every edge that CROSSES the window
    /// boundary (ids unchanged, the far endpoint stays), while fully-enclosed
    /// edges translate. Constraints referencing the moved points survive and
    /// re-solve.
    #[test]
    fn d14_window_translate_of_enclosed_endpoints_stretches_the_crossing_edges() {
        // A(0,0) ── B(20,0) ── C(40,0): a window over B encloses only B.
        let mut s = solver(
            vec![(0, 0.0, 0.0), (1, 20.0, 0.0), (2, 40.0, 0.0)],
            vec![(0, 0, 1), (1, 1, 2)],
        );
        s.add_constraint(SketchConstraint::EdgeHorizontal(EdgeId(0)));
        s.translate_points(&[PointId(1)], 10.0, 5.0)
            .expect("the stretch applies");
        // Both edges keep their ids; AB and BC now meet at the MOVED B.
        let ab = s.edges.iter().find(|e| e.id == EdgeId(0)).unwrap();
        let bc = s.edges.iter().find(|e| e.id == EdgeId(1)).unwrap();
        assert_eq!(ab.start, PointId(0), "A untouched");
        assert_eq!(
            (ab.end, bc.start),
            (PointId(1), PointId(1)),
            "B identity survives"
        );
        assert_eq!(bc.end, PointId(2), "C untouched");
        assert_eq!(coords(&s, 1), (30.0, 5.0), "B carried the window delta");
        assert_eq!(coords(&s, 0), (0.0, 0.0));
        assert_eq!(coords(&s, 2), (40.0, 0.0));
        // The constraint referencing edge 0 survived the stretch and still
        // re-solves: AB is horizontal again through the solver, not overwritten.
        s.solve(500, 1e-9);
        let (_, ay) = coords(&s, 0);
        let (_, by) = coords(&s, 1);
        assert!(
            (ay - by).abs() < 1e-6,
            "EdgeHorizontal survives the stretch via the solve"
        );
    }

    // ── Wave D2 / SKETCH-008: slot ───────────────────────────────────────

    /// A created slot is a CLOSED stadium: six shared points (two arc centres,
    /// four tangent points), two arcs + two lines, four Tangent links and two
    /// matching Radius constraints — and the solved geometry is where it was
    /// authored, because every authored coordinate already satisfies every
    /// authored constraint.
    #[test]
    fn d2_create_slot_builds_a_closed_tangent_stadium() {
        let mut s = solver(vec![], vec![]);
        let out = s
            .create_slot(0.0, 0.0, 20.0, 0.0, 5.0)
            .expect("slot creates");
        assert_eq!(out.new_points.len(), 6, "two centres + four tangent points");
        assert_eq!(out.created.len(), 4, "two arcs + two lines");
        assert_eq!(
            out.created_constraints.len(),
            6,
            "four tangencies + two radii"
        );
        assert!(
            out.created_constraints.iter().all(|c| matches!(
                c,
                SketchConstraint::Tangent(..) | SketchConstraint::Radius(..)
            )),
            "only tangency and radius constraints are authored: {out:?}"
        );
        // Structural closure through SHARED ids: every edge endpoint is one of
        // the six new points, and each tangent point is used by exactly two
        // edges (a line and an arc).
        let created_edges: Vec<(usize, usize, usize)> = out
            .created
            .iter()
            .map(|c| match *c {
                CreatedEdge::Line { edge, start, end } => (edge, start, end),
                CreatedEdge::Arc {
                    edge, start, end, ..
                } => (edge, start, end),
                CreatedEdge::Circle { .. } => unreachable!("no circle in a slot"),
            })
            .collect();
        let mut endpoint_uses: std::collections::HashMap<usize, usize> =
            std::collections::HashMap::new();
        for (_, a, b) in &created_edges {
            *endpoint_uses.entry(*a).or_default() += 1;
            *endpoint_uses.entry(*b).or_default() += 1;
        }
        assert!(
            endpoint_uses.values().all(|&uses| uses == 2),
            "the loop is closed through shared tangent points: {endpoint_uses:?}"
        );
        // Solved: the authored layout already satisfies the constraints, so
        // the solve converges essentially in place and the tangent points sit
        // at ±r from the axis.
        let result = s.solve(400, 1e-10);
        assert!(result.converged, "an authored slot must solve: {result:?}");
        for (pid, (ex, ey)) in
            out.new_points
                .iter()
                .skip(2)
                .zip([(0.0, 5.0), (20.0, 5.0), (20.0, -5.0), (0.0, -5.0)])
        {
            let (x, y) = coords(&s, *pid);
            assert!(
                (x - ex).abs() < 1e-6 && (y - ey).abs() < 1e-6,
                "tangent point {pid} at ({x},{y}), expected ({ex},{ey})"
            );
        }
    }

    /// The D1.4 STRETCH PATTERN is the supported way to resize a slot: the
    /// caller translates the centre AND its dependent tangent points together
    /// (the canvas drag does this continuously), then solves. The initial
    /// guess then already satisfies the constraint set, so the solve confirms
    /// in place and the chord length tracks the centre distance. A bare
    /// move_point+solve has NO such guarantee — see the teleport test below.
    #[test]
    fn d2_dragging_with_dependent_translation_stretches_the_slot() {
        let mut s = solver(vec![], vec![]);
        let out = s
            .create_slot(0.0, 0.0, 20.0, 0.0, 5.0)
            .expect("slot creates");
        let [c1, c2, pa, pb, pc, pd] = out.new_points.try_into().expect("six ids");
        // Stretch c2 by +15 along x; its tangent points pb/pc ride along (the
        // canvas translates dependent geometry with the dragged centre).
        s.move_point(PointId(c2), 35.0, 0.0).expect("centre moves");
        s.translate_points(&[PointId(pb), PointId(pc)], 15.0, 0.0)
            .expect("dependent tangent points ride along");
        let r = s.solve(200, 1e-6);
        assert!(r.converged, "the stretched guess solves in place: {r:?}");
        let centre = |id: usize| coords(&s, id);
        let (c1x, c1y) = centre(c1);
        let (c2x, c2y) = centre(c2);
        let centre_distance = (c2x - c1x).hypot(c2y - c1y);
        assert!(
            (centre_distance - 35.0).abs() < 1e-6,
            "the centre distance carried the stretch: {centre_distance}"
        );
        // Rim radius 5 at every tangent point (radius + well-formedness).
        for p in [pa, pb, pc, pd] {
            let (px, py) = centre(p);
            let d_left = (px - c1x).hypot(py - c1y);
            let d_right = (px - c2x).hypot(py - c2y);
            assert!(
                (d_left - 5.0).abs() < 1e-5 || (d_right - 5.0).abs() < 1e-5,
                "tangent point {p} sits on a rim: d_left={d_left} d_right={d_right}"
            );
        }
        // Both lines tangent to both rims: centre-to-chord distance == 5, and
        // the chord spans the centres.
        let (pax, pay) = centre(pa);
        let (pbx, pby) = centre(pb);
        let chord = (pbx - pax, pby - pay);
        let chord_len = chord.0.hypot(chord.1);
        assert!(
            (chord_len - 35.0).abs() < 1e-4,
            "the top chord tracks the centre distance: {chord_len}"
        );
        let dist =
            |cx: f64, cy: f64| ((cx - pax) * chord.1 - (cy - pay) * chord.0).abs() / chord_len;
        assert!(
            (dist(c1x, c1y) - 5.0).abs() < 1e-5,
            "left rim tangent to the top chord: {}",
            dist(c1x, c1y)
        );
        assert!(
            (dist(c2x, c2y) - 5.0).abs() < 1e-5,
            "right rim tangent to the top chord: {}",
            dist(c2x, c2y)
        );
        let _ = (pc, pd);
    }

    /// TELEPORTING a centre (one 15 mm jump — not a drag) has NO
    /// solution-continuity guarantee under plain Gauss-Newton: the solver may
    /// settle on the COLLAPSED stadium, which is a genuine root of the same
    /// constraint set. Documented honestly: whatever root it lands on is a
    /// true closed stadium with 5 mm rims — the constraints never lie, only
    /// the choice of root is free.
    #[test]
    fn d2_teleporting_a_centre_still_lands_on_a_true_stadium() {
        let mut s = solver(vec![], vec![]);
        let out = s
            .create_slot(0.0, 0.0, 20.0, 0.0, 5.0)
            .expect("slot creates");
        let [c1, c2, pa, pb, pc, pd] = out.new_points.try_into().expect("six ids");
        s.move_point(PointId(c2), 35.0, 0.0).expect("centre moves");
        let r = s.solve(800, 1e-10);
        assert!(r.converged, "the system still converges to A root: {r:?}");
        // Whatever root it chose: rims at 5, closed through shared points.
        let centre = |id: usize| coords(&s, id);
        let (c1x, c1y) = centre(c1);
        let (c2x, c2y) = centre(c2);
        for p in [pa, pb, pc, pd] {
            let (px, py) = centre(p);
            let on_a_rim = ((px - c1x).hypot(py - c1y) - 5.0).abs() < 1e-5
                || ((px - c2x).hypot(py - c2y) - 5.0).abs() < 1e-5;
            assert!(
                on_a_rim,
                "tangent point {p} sits on SOME rim in the settled root"
            );
        }
        // And the chord-to-centre distances equal the radius on BOTH ends
        // (the tangency rows hold in the settled root).
        let (pax, pay) = centre(pa);
        let (pbx, pby) = centre(pb);
        let chord = (pbx - pax, pby - pay);
        let chord_len = chord.0.hypot(chord.1);
        assert!(
            chord_len > 1e-9,
            "the top chord did not collapse to a point"
        );
        for (cx, cy, name) in [(c1x, c1y, "left"), (c2x, c2y, "right")] {
            let d = ((cx - pax) * chord.1 - (cy - pay) * chord.0).abs() / chord_len;
            assert!(
                (d - 5.0).abs() < 1e-5,
                "{name} rim still tangent to the top chord: {d}"
            );
        }
    }

    /// Bad slot inputs are refused with typed errors and NO mutation.
    #[test]
    fn d2_slot_refuses_degenerate_and_nonfinite_inputs() {
        let mut s = solver(vec![], vec![]);
        let err = s.create_slot(0.0, 0.0, 0.0, 0.0, 5.0).unwrap_err();
        assert_eq!(
            err,
            SketchEditError::DegenerateGeometry {
                detail: "slot arc centres coincide — a slot needs a centre-to-centre distance"
                    .to_string()
            }
        );
        assert!(s.points.is_empty(), "the refusal must not mutate");
        assert!(matches!(
            s.create_slot(0.0, 0.0, 10.0, 0.0, 0.0).unwrap_err(),
            SketchEditError::InvalidParameter { .. }
        ));
        assert!(matches!(
            s.create_slot(0.0, 0.0, 10.0, 0.0, -1.0).unwrap_err(),
            SketchEditError::InvalidParameter { .. }
        ));
        assert_eq!(
            s.create_slot(0.0, 0.0, 10.0, f64::NAN, 5.0).unwrap_err(),
            SketchEditError::NonFiniteCoordinate
        );
        let mut fresh = solver(vec![], vec![]);
        let _ = fresh
            .create_slot(0.0, 0.0, 10.0, 0.0, 5.0)
            .expect("valid slot still creates");
    }

    // ── Wave D2 / SKETCH-005: polygon ────────────────────────────────────

    /// A created regular polygon is INSCRIBED: every vertex at the
    /// circumradius from the centre, all chords equal, and — after a solve —
    /// exactly three degrees of freedom left (translation x/y + rotation),
    /// which is the placement freedom a polygon should have.
    #[test]
    fn d2_create_polygon_inscribes_a_regular_hexagon_with_three_dof() {
        let mut s = solver(vec![], vec![]);
        let out = s
            .create_polygon(0.0, 0.0, 10.0, 6)
            .expect("hexagon creates");
        assert_eq!(out.new_points.len(), 7, "centre + six vertices");
        assert_eq!(out.created.len(), 6, "six chords");
        assert_eq!(
            out.created_constraints.len(),
            11,
            "six inscriptions + five equal chords"
        );
        // The authored vertices are on the circle of radius 10.
        for v in &out.new_points[1..] {
            let (x, y) = coords(&s, *v);
            let d = x.hypot(y);
            assert!(
                (d - 10.0).abs() < 1e-9,
                "vertex {v} at radius {d}, expected 10"
            );
        }
        // The authored layout is already a solution, and the placement
        // freedom is exactly 3: the centre's FixPoint would remove 2, a
        // rotation pin would remove the last.
        let result = s.solve(600, 1e-10);
        assert!(
            result.converged,
            "the authored polygon must solve: {result:?}"
        );
        assert_eq!(result.dof, 3, "translation (2) + rotation (1) remain free");
        // Chords equal after the solve, not just at authoring.
        let lens: Vec<f64> = out
            .created
            .iter()
            .map(|c| match *c {
                CreatedEdge::Line { start, end, .. } => {
                    let (ax, ay) = coords(&s, start);
                    let (bx, by) = coords(&s, end);
                    (ax - bx).hypot(ay - by)
                }
                _ => unreachable!("polygon chords are lines"),
            })
            .collect();
        for l in &lens {
            assert!((l - lens[0]).abs() < 1e-6, "all chords equal: {lens:?}");
        }
        // Pinning the centre and ONE vertex's x removes all three: fully
        // constrained (the rotation is gone, translation pinned by FixPoint).
        s.add_constraint(SketchConstraint::FixPoint(
            PointId(out.new_points[0]),
            0.0,
            0.0,
        ));
        s.add_constraint(SketchConstraint::FixPoint(
            PointId(out.new_points[1]),
            0.0,
            10.0,
        ));
        let pinned = s.solve(600, 1e-10);
        assert!(pinned.converged);
        assert_eq!(pinned.dof, 0, "centre + apex pin: fully constrained");
    }

    /// A triangle creates with the same contract; bad parameters are refused
    /// with typed errors and no mutation.
    #[test]
    fn d2_polygon_refuses_bad_parameters_and_supports_triangles() {
        let mut s = solver(vec![], vec![]);
        assert!(matches!(
            s.create_polygon(0.0, 0.0, 10.0, 2).unwrap_err(),
            SketchEditError::InvalidParameter { .. }
        ));
        assert!(matches!(
            s.create_polygon(0.0, 0.0, 0.0, 6).unwrap_err(),
            SketchEditError::InvalidParameter { .. }
        ));
        assert_eq!(
            s.create_polygon(f64::NAN, 0.0, 10.0, 6).unwrap_err(),
            SketchEditError::NonFiniteCoordinate
        );
        assert!(s.points.is_empty(), "refusals never mutate");
        let out = s
            .create_polygon(5.0, 5.0, 8.0, 3)
            .expect("triangle creates");
        assert_eq!(out.created.len(), 3);
        let result = s.solve(400, 1e-10);
        assert!(result.converged);
        assert_eq!(result.dof, 3, "same placement freedom at any n");
    }
}
