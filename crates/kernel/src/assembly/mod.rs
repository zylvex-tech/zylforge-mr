//! Assembly model — multi-body placement with mate constraints.

pub mod brep_overlap;

pub use brep_overlap::{detect_interference, detect_interference_brep};

use cadrum::glam::DVec3;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A unique identifier for a component within an assembly.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct ComponentId(pub String);

impl ComponentId {
    pub fn new(id: impl Into<String>) -> Self {
        Self(id.into())
    }
}

/// A face reference within a component.
///
/// `face_id` is the transient OCCT `TShape` pointer — it changes on every
/// process because of address-space layout randomisation and MUST NOT be used
/// as a persistent identity. It is stored only for same-session convenience.
///
/// `face_key` (optional) is the **stable geometric key** derived from the
/// face's boundary edges (quantised endpoints + quantised length). This key
/// is identical across processes and survives save/reload/reconstruction.
/// When both are present, `face_key` is the authoritative identity; `face_id`
/// is a transient runtime alias that may be stale after a topology change.
///
/// # Resolution protocol
///
/// 1. If `face_key` is `Some`, resolve by matching geometric key in the
///    current topology.
/// 2. If `face_key` is `None`, fall back to `face_id` (same-session only).
/// 3. If both fail, return [`FaceRefResolution::Missing`] or
///    [`FaceRefResolution::Ambiguous`].
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct FaceRef {
    pub component: ComponentId,
    /// Transient TShape pointer — unstable across processes. Same-session only.
    pub face_id: u64,
    /// Stable geometric key (sorted quantised edge keys). Authoritative
    /// persistent identity. `None` on legacy data written before this field.
    #[serde(default)]
    pub face_key: Option<String>,
}

/// Result of resolving a `FaceRef` against current topology.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FaceRefResolution {
    /// Exactly one face matched.
    Resolved { face_id: u64 },
    /// No face matched the reference.
    Missing { reason: String },
    /// Multiple faces matched equally well.
    Ambiguous { reason: String },
}

impl FaceRef {
    /// Create a face reference with both transient id and stable key.
    pub fn new(component: ComponentId, face_id: u64, face_key: Option<String>) -> Self {
        Self {
            component,
            face_id,
            face_key,
        }
    }

    /// Create a face reference with only a transient id (same-session).
    pub fn transient(component: ComponentId, face_id: u64) -> Self {
        Self {
            component,
            face_id,
            face_key: None,
        }
    }
}

/// A rigid body instance placed in the assembly.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentInstance {
    pub id: ComponentId,
    pub name: String,
    /// Reference to the feature that supplies this component's geometry.
    pub feature_id: String,
    /// 4×4 transform from the component's local frame to the assembly frame.
    pub transform: [[f64; 4]; 4],
    /// Whether this component is fixed in place (ground).
    pub fixed: bool,
}

impl ComponentInstance {
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        feature_id: impl Into<String>,
    ) -> Self {
        Self {
            id: ComponentId::new(id),
            name: name.into(),
            feature_id: feature_id.into(),
            transform: identity_matrix(),
            fixed: false,
        }
    }

    pub fn position(&self) -> DVec3 {
        DVec3::new(
            self.transform[3][0],
            self.transform[3][1],
            self.transform[3][2],
        )
    }

    pub fn set_position(&mut self, pos: DVec3) {
        self.transform[3][0] = pos.x;
        self.transform[3][1] = pos.y;
        self.transform[3][2] = pos.z;
    }
}

/// Mate constraint types between two components.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum MateConstraint {
    /// Two faces are coincident (flush).
    Coincident { face_a: FaceRef, face_b: FaceRef },
    /// Two faces are parallel.
    Parallel { face_a: FaceRef, face_b: FaceRef },
    /// Two faces are perpendicular.
    Perpendicular { face_a: FaceRef, face_b: FaceRef },
    /// Two faces are separated by a fixed distance.
    Distance {
        face_a: FaceRef,
        face_b: FaceRef,
        distance_mm: f64,
    },
    /// Two faces meet at a fixed angle.
    Angle {
        face_a: FaceRef,
        face_b: FaceRef,
        angle_rad: f64,
    },
}

impl MateConstraint {
    /// Whether this constraint refers to `component`.
    ///
    /// Used when a component leaves the assembly: a mate that names the part
    /// just removed can never be satisfied again, so it leaves with it.
    pub fn references(&self, component: &ComponentId) -> bool {
        let (face_a, face_b) = match self {
            MateConstraint::Coincident { face_a, face_b }
            | MateConstraint::Parallel { face_a, face_b }
            | MateConstraint::Perpendicular { face_a, face_b }
            | MateConstraint::Distance { face_a, face_b, .. }
            | MateConstraint::Angle { face_a, face_b, .. } => (face_a, face_b),
        };
        face_a.component == *component || face_b.component == *component
    }
}

/// The complete assembly model.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyModel {
    pub components: Vec<ComponentInstance>,
    pub constraints: Vec<MateConstraint>,
}

impl Default for AssemblyModel {
    fn default() -> Self {
        Self::new()
    }
}

impl AssemblyModel {
    pub fn new() -> Self {
        Self {
            components: Vec::new(),
            constraints: Vec::new(),
        }
    }

    pub fn add_component(&mut self, component: ComponentInstance) {
        self.components.push(component);
    }

    pub fn add_constraint(&mut self, constraint: MateConstraint) {
        self.constraints.push(constraint);
    }

    /// Remove a placed component, and every mate that referenced it.
    ///
    /// Returns `Ok(n)` where `n` is the number of mates dropped with the part,
    /// so a caller can account for the cascade instead of discarding it
    /// silently. Returns `Err(())` when the assembly held no such component, so
    /// the caller can tell "removed it" apart from "there was nothing to
    /// remove" instead of reporting a removal that never happened.
    pub fn remove_component(&mut self, id: &ComponentId) -> Result<usize, ()> {
        let before = self.components.len();
        self.components.retain(|component| component.id != *id);
        if self.components.len() == before {
            return Err(());
        }
        let mates_before = self.constraints.len();
        self.constraints
            .retain(|constraint| !constraint.references(id));
        Ok(mates_before - self.constraints.len())
    }

    pub fn get_component(&self, id: &ComponentId) -> Option<&ComponentInstance> {
        self.components.iter().find(|c| c.id == *id)
    }

    pub fn get_component_mut(&mut self, id: &ComponentId) -> Option<&mut ComponentInstance> {
        self.components.iter_mut().find(|c| c.id == *id)
    }

    /// Resolve a `FaceRef` against the geometry data for a specific component.
    ///
    /// `component_faces` maps each `ComponentId` to its face data. The resolver
    /// tries:
    /// 1. Stable geometric key match (survives save/reload/topology change).
    /// 2. Transient TShape id match (same-session convenience).
    /// 3. Returns `Missing` or `Ambiguous` on failure.
    pub fn resolve_face_ref(
        &self,
        face_ref: &FaceRef,
        component_faces: &HashMap<ComponentId, Vec<crate::geometry::FaceData>>,
    ) -> FaceRefResolution {
        let faces = match component_faces.get(&face_ref.component) {
            Some(f) => f,
            None => {
                return FaceRefResolution::Missing {
                    reason: format!("component '{}' has no geometry data", face_ref.component.0),
                };
            }
        };

        // Strategy 1: Stable geometric key match (authoritative).
        if let Some(ref key) = face_ref.face_key {
            let matches: Vec<u64> = faces
                .iter()
                .filter(|f| {
                    // Compute the geometric key for this face and compare.
                    // The key is the sorted concatenation of edge geometric keys.
                    let mut edge_keys: Vec<String> = f.edge_keys.clone();
                    edge_keys.sort();
                    let computed =
                        format!("face:n={}:edges={}", f.edge_ids.len(), edge_keys.join(","));
                    computed == *key
                })
                .map(|f| f.id)
                .collect();

            return match matches.len() {
                1 => FaceRefResolution::Resolved {
                    face_id: matches[0],
                },
                0 => FaceRefResolution::Missing {
                    reason: format!(
                        "geometric key '{}' not found in component '{}'",
                        key, face_ref.component.0
                    ),
                },
                _ => FaceRefResolution::Ambiguous {
                    reason: format!(
                        "geometric key '{}' matched {} faces in component '{}'",
                        key,
                        matches.len(),
                        face_ref.component.0
                    ),
                },
            };
        }

        // Strategy 2: Transient TShape id (same-session only).
        if let Some(face) = faces.iter().find(|f| f.id == face_ref.face_id) {
            return FaceRefResolution::Resolved { face_id: face.id };
        }

        FaceRefResolution::Missing {
            reason: format!(
                "face id {} not found in component '{}' (no geometric key available)",
                face_ref.face_id, face_ref.component.0
            ),
        }
    }

    /// Solve the assembly constraints using iterative Gauss-Seidel relaxation.
    ///
    /// Fixed components are anchors. For each constraint, we compute the
    /// residual error and apply a correction to the non-fixed component's
    /// position. The solver iterates until convergence or max iterations.
    pub fn solve(&mut self, max_iterations: usize, tolerance_mm: f64) -> SolveResult {
        let mut iterations = 0;
        let mut max_residual = f64::MAX;

        // Build a lookup from ComponentId → index for fast access.
        let id_to_idx: HashMap<ComponentId, usize> = self
            .components
            .iter()
            .enumerate()
            .map(|(i, c)| (c.id.clone(), i))
            .collect();

        for iter in 0..max_iterations {
            iterations = iter + 1;
            max_residual = 0.0;

            for constraint in &self.constraints {
                let (ref_a, ref_b, target_dist, _target_angle) = match constraint {
                    MateConstraint::Coincident { face_a, face_b } => (face_a, face_b, 0.0, 0.0),
                    MateConstraint::Parallel { face_a, face_b } => {
                        // Parallel is orientation-only; skip positional correction.
                        (face_a, face_b, -1.0, 0.0)
                    }
                    MateConstraint::Perpendicular { face_a, face_b } => {
                        // Perpendicular is orientation-only; skip positional correction.
                        (face_a, face_b, -1.0, 0.0)
                    }
                    MateConstraint::Distance {
                        face_a,
                        face_b,
                        distance_mm,
                    } => (face_a, face_b, *distance_mm, 0.0),
                    MateConstraint::Angle {
                        face_a,
                        face_b,
                        angle_rad,
                    } => {
                        // Angle constraints need rotation; skip for positional solver.
                        (face_a, face_b, -1.0, *angle_rad)
                    }
                };

                let idx_a = match id_to_idx.get(&ref_a.component) {
                    Some(&i) => i,
                    None => continue,
                };
                let idx_b = match id_to_idx.get(&ref_b.component) {
                    Some(&i) => i,
                    None => continue,
                };

                // Skip parallel and angle constraints in positional solver.
                if target_dist < 0.0 {
                    continue;
                }

                let pos_a = DVec3::new(
                    self.components[idx_a].transform[3][0],
                    self.components[idx_a].transform[3][1],
                    self.components[idx_a].transform[3][2],
                );
                let pos_b = DVec3::new(
                    self.components[idx_b].transform[3][0],
                    self.components[idx_b].transform[3][1],
                    self.components[idx_b].transform[3][2],
                );

                let delta = pos_b - pos_a;
                let current_dist = delta.length();
                let residual = (current_dist - target_dist).abs();
                max_residual = max_residual.max(residual);

                if residual < tolerance_mm {
                    continue;
                }

                // Apply correction to the non-fixed component.
                let direction = if current_dist > 1e-10 {
                    delta.normalize()
                } else {
                    DVec3::X // Arbitrary direction when coincident.
                };
                let correction = direction * (current_dist - target_dist) * 0.5;

                if !self.components[idx_a].fixed && !self.components[idx_b].fixed {
                    // Both movable: split correction.
                    self.components[idx_a].transform[3][0] += correction.x;
                    self.components[idx_a].transform[3][1] += correction.y;
                    self.components[idx_a].transform[3][2] += correction.z;
                    self.components[idx_b].transform[3][0] -= correction.x;
                    self.components[idx_b].transform[3][1] -= correction.y;
                    self.components[idx_b].transform[3][2] -= correction.z;
                } else if self.components[idx_a].fixed {
                    // A is fixed: move B fully.
                    self.components[idx_b].transform[3][0] -= correction.x * 2.0;
                    self.components[idx_b].transform[3][1] -= correction.y * 2.0;
                    self.components[idx_b].transform[3][2] -= correction.z * 2.0;
                } else {
                    // B is fixed: move A fully.
                    self.components[idx_a].transform[3][0] += correction.x * 2.0;
                    self.components[idx_a].transform[3][1] += correction.y * 2.0;
                    self.components[idx_a].transform[3][2] += correction.z * 2.0;
                }
            }

            if max_residual < tolerance_mm {
                break;
            }
        }

        // Constraints this positional solver cannot enforce are reported, never
        // silently counted as satisfied: orientation mates need rotation, which
        // the solver does not model. The acceptance criterion for ASM-004 ("DOF
        // reported") is only meaningful if both are stated.
        let mut unsupported: Vec<String> = Vec::new();
        for constraint in &self.constraints {
            let kind = match constraint {
                MateConstraint::Parallel { .. } => "parallel",
                MateConstraint::Perpendicular { .. } => "perpendicular",
                MateConstraint::Angle { .. } => "angle",
                MateConstraint::Coincident { .. } | MateConstraint::Distance { .. } => continue,
            };
            if !unsupported.iter().any(|u| u == kind) {
                unsupported.push(kind.to_string());
            }
        }

        SolveResult {
            converged: max_residual < tolerance_mm,
            iterations,
            max_residual_mm: max_residual,
            dof: self.positional_dof(),
            unsupported,
        }
    }

    /// Translational degrees of freedom the positional solver can still move.
    ///
    /// Three per free (non-`fixed`) component, minus the rank of the scalar
    /// constraint rows the solver actually enforces. Only `Coincident` and
    /// `Distance` contribute rows here; orientation mates appear in
    /// [`SolveResult::unsupported`] instead of being counted as pinned.
    pub fn positional_dof(&self) -> usize {
        let free: Vec<usize> = self
            .components
            .iter()
            .enumerate()
            .filter(|(_, c)| !c.fixed)
            .map(|(i, _)| i)
            .collect();
        if free.is_empty() {
            return 0;
        }
        let dim = free.len() * 3;
        let column = |idx: usize| free.iter().position(|&f| f == idx);

        let mut rows: Vec<Vec<f64>> = Vec::new();
        for constraint in &self.constraints {
            let (face_a, face_b) = match constraint {
                MateConstraint::Coincident { face_a, face_b }
                | MateConstraint::Distance { face_a, face_b, .. } => (face_a, face_b),
                _ => continue,
            };
            let idx_a = self.components.iter().position(|c| c.id == face_a.component);
            let idx_b = self.components.iter().position(|c| c.id == face_b.component);
            let (Some(idx_a), Some(idx_b)) = (idx_a, idx_b) else {
                continue;
            };
            let mut row = vec![0.0_f64; dim];
            let mut touched = false;
            if let Some(col) = column(idx_a) {
                for k in 0..3 {
                    row[col * 3 + k] += 1.0;
                }
                touched = true;
            }
            if let Some(col) = column(idx_b) {
                for k in 0..3 {
                    row[col * 3 + k] -= 1.0;
                }
                touched = true;
            }
            if touched {
                rows.push(row);
            }
        }

        dim.saturating_sub(matrix_rank(rows, dim))
    }

    /// Generate an exploded view by moving each non-fixed component away from
    /// the assembly centroid by `scale_factor` times its original offset.
    pub fn generate_exploded_view(&self, scale_factor: f64) -> Vec<ExplodedPosition> {
        if self.components.is_empty() {
            return Vec::new();
        }
        // Compute centroid of all component positions.
        let n = self.components.len() as f64;
        let cx: f64 = self.components.iter().map(|c| c.position().x).sum::<f64>() / n;
        let cy: f64 = self.components.iter().map(|c| c.position().y).sum::<f64>() / n;
        let cz: f64 = self.components.iter().map(|c| c.position().z).sum::<f64>() / n;
        let centroid = DVec3::new(cx, cy, cz);

        self.components
            .iter()
            .map(|c| {
                let pos = c.position();
                let offset = pos - centroid;
                ExplodedPosition {
                    component_id: c.id.clone(),
                    original_position: [pos.x, pos.y, pos.z],
                    exploded_position: [
                        centroid.x + offset.x * scale_factor,
                        centroid.y + offset.y * scale_factor,
                        centroid.z + offset.z * scale_factor,
                    ],
                }
            })
            .collect()
    }
}

/// Result of solving an assembly.
///
/// `dof` and `unsupported` exist so a caller can distinguish "the mates are
/// satisfied" from "the mates this solver cannot enforce were skipped".
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SolveResult {
    pub converged: bool,
    pub iterations: usize,
    pub max_residual_mm: f64,
    /// Remaining translational degrees of freedom (3 per free component minus
    /// the rank of the enforced positional rows).
    pub dof: usize,
    /// Constraint kinds present on the assembly that this solver does not
    /// enforce — e.g. `"angle"`. Empty means every constraint was applied.
    pub unsupported: Vec<String>,
}

/// Rank of a stack of constraint rows, by Gaussian elimination with partial
/// pivoting. Used only by [`AssemblyModel::positional_dof`].
fn matrix_rank(mut rows: Vec<Vec<f64>>, cols: usize) -> usize {
    const EPS: f64 = 1e-9;
    let mut rank = 0;
    for col in 0..cols {
        let Some(offset) = rows[rank..]
            .iter()
            .position(|row| row[col].abs() > EPS)
        else {
            continue;
        };
        rows.swap(rank, rank + offset);
        let pivot = rows[rank][col];
        for row in 0..rows.len() {
            if row == rank {
                continue;
            }
            let factor = rows[row][col] / pivot;
            if factor.abs() > EPS {
                for k in col..cols {
                    rows[row][k] -= factor * rows[rank][k];
                }
            }
        }
        rank += 1;
        if rank == rows.len() {
            break;
        }
    }
    rank
}

/// A pair of interfering components.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InterferencePair {
    pub component_a: ComponentId,
    pub component_b: ComponentId,
    /// Conservative overlap volume estimate in mm³.
    pub overlap_volume_hint_mm3: f64,
}

/// Interference detection report.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InterferenceReport {
    pub has_interference: bool,
    pub pairs: Vec<InterferencePair>,
}

/// Position of a component in an exploded view.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExplodedPosition {
    pub component_id: ComponentId,
    pub original_position: [f64; 3],
    pub exploded_position: [f64; 3],
}

fn identity_matrix() -> [[f64; 4]; 4] {
    [
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_assembly_creation() {
        let mut asm = AssemblyModel::new();
        let comp_a = ComponentInstance::new("a", "Part A", "feature_a");
        let comp_b = ComponentInstance::new("b", "Part B", "feature_b");
        asm.add_component(comp_a);
        asm.add_component(comp_b);
        assert_eq!(asm.components.len(), 2);
    }

    /// ASM-004's acceptance criterion is "assembly solves; DOF reported". This
    /// pins both halves: the positional mate is enforced, the orientation mate
    /// is named as unsupported rather than silently treated as satisfied, and
    /// the DOF reflects the rows the solver actually applied.
    #[test]
    fn solve_reports_dof_and_names_unsupported_mates() {
        let mut asm = AssemblyModel::new();

        let mut base = ComponentInstance::new("base", "Base", "f0");
        base.fixed = true;
        asm.add_component(base);

        let mut slider = ComponentInstance::new("slider", "Slider", "f1");
        slider.set_position(DVec3::new(50.0, 0.0, 0.0));
        asm.add_component(slider);

        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("base"), 1),
            face_b: FaceRef::transient(ComponentId::new("slider"), 2),
            distance_mm: 10.0,
        });
        asm.add_constraint(MateConstraint::Angle {
            face_a: FaceRef::transient(ComponentId::new("base"), 1),
            face_b: FaceRef::transient(ComponentId::new("slider"), 2),
            angle_rad: std::f64::consts::FRAC_PI_2,
        });

        let result = asm.solve(200, 0.01);
        assert!(
            result.converged,
            "the positional mate must converge: {result:?}"
        );
        assert_eq!(
            result.unsupported,
            vec!["angle".to_string()],
            "orientation mates must be reported, not silently satisfied"
        );
        // One free component = 3 translational DOF, minus the single scalar
        // separation row the distance mate pins.
        assert_eq!(
            result.dof, 2,
            "dof must reflect the enforced positional rows, got {result:?}"
        );

        let slider = asm
            .get_component(&ComponentId::new("slider"))
            .expect("slider survives the solve");
        let separation = slider.position().length();
        assert!(
            (separation - 10.0).abs() < 0.5,
            "distance mate must separate the components to 10 mm, got {separation}"
        );
    }

    /// A fully pinned assembly has nothing left to move, and a fixed-only
    /// assembly must not report negative freedom.
    #[test]
    fn fully_fixed_assembly_reports_zero_dof() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.fixed = true;
        asm.add_component(a);
        asm.add_component(b);
        let result = asm.solve(10, 0.01);
        assert_eq!(result.dof, 0);
        assert!(result.unsupported.is_empty());
    }

    #[test]
    fn test_coincident_constraint_solves() {
        let mut asm = AssemblyModel::new();

        let mut comp_a = ComponentInstance::new("a", "Fixed Part", "fa");
        comp_a.fixed = true;
        comp_a.set_position(DVec3::new(0.0, 0.0, 0.0));

        let mut comp_b = ComponentInstance::new("b", "Movable Part", "fb");
        comp_b.set_position(DVec3::new(100.0, 0.0, 0.0));

        asm.add_component(comp_a);
        asm.add_component(comp_b);

        asm.add_constraint(MateConstraint::Coincident {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });

        let result = asm.solve(100, 0.01);
        assert!(result.converged, "Coincident constraint should converge");

        let pos_b = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        assert!(
            (pos_b.x).abs() < 0.01,
            "B should be at x≈0 (coincident with A), got {}",
            pos_b.x
        );
    }

    #[test]
    fn test_distance_constraint_solves() {
        let mut asm = AssemblyModel::new();

        let mut comp_a = ComponentInstance::new("a", "Fixed Part", "fa");
        comp_a.fixed = true;
        comp_a.set_position(DVec3::new(0.0, 0.0, 0.0));

        let mut comp_b = ComponentInstance::new("b", "Movable Part", "fb");
        comp_b.set_position(DVec3::new(200.0, 0.0, 0.0));

        asm.add_component(comp_a);
        asm.add_component(comp_b);

        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            distance_mm: 50.0,
        });

        let result = asm.solve(200, 0.01);
        assert!(result.converged, "Distance constraint should converge");

        let pos_b = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        let dist = (pos_b - DVec3::ZERO).length();
        assert!(
            (dist - 50.0).abs() < 0.1,
            "Distance should be ≈50mm, got {dist}"
        );
    }

    #[test]
    fn test_fixed_component_stays_put() {
        let mut asm = AssemblyModel::new();

        let mut comp_a = ComponentInstance::new("a", "Fixed", "fa");
        comp_a.fixed = true;
        comp_a.set_position(DVec3::new(10.0, 20.0, 30.0));

        asm.add_component(comp_a);

        // No constraints — fixed component should not move.
        let _result = asm.solve(10, 0.01);
        let pos = asm
            .get_component(&ComponentId::new("a"))
            .unwrap()
            .position();
        assert_eq!(pos, DVec3::new(10.0, 20.0, 30.0));
    }

    #[test]
    fn test_perpendicular_constraint_solves() {
        let mut asm = AssemblyModel::new();
        let mut comp_a = ComponentInstance::new("a", "Fixed Part", "fa");
        comp_a.fixed = true;
        let mut comp_b = ComponentInstance::new("b", "Movable Part", "fb");
        comp_b.set_position(DVec3::new(50.0, 0.0, 0.0));
        asm.add_component(comp_a);
        asm.add_component(comp_b);
        asm.add_constraint(MateConstraint::Perpendicular {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });
        // Perpendicular is orientation-only; positional solver should still converge.
        let result = asm.solve(100, 0.01);
        assert!(
            result.converged,
            "Perpendicular constraint should converge (positional)"
        );
    }

    #[test]
    fn test_assembly_exploded_view() {
        let mut asm = AssemblyModel::new();
        let mut comp_a = ComponentInstance::new("a", "Part A", "fa");
        comp_a.fixed = true;
        comp_a.set_position(DVec3::new(0.0, 0.0, 0.0));
        let mut comp_b = ComponentInstance::new("b", "Part B", "fb");
        comp_b.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(comp_a);
        asm.add_component(comp_b);
        let exploded = asm.generate_exploded_view(2.0);
        assert_eq!(exploded.len(), 2, "Should have 2 exploded positions");
        // Part A is fixed, so exploded position should be offset from its center.
        // Part B should be offset further along its direction from center.
    }

    // ── P1-A regression: FaceRef persistence and resolution ───────────────

    #[test]
    fn p1a_faceref_serialization_roundtrip_preserves_face_key() {
        let face = FaceRef::new(
            ComponentId::new("part-1"),
            0xDEAD_BEEF, // transient TShape pointer — will change across processes
            Some("face:n=4:edges=abc|def|ghi|jkl".to_string()),
        );

        let json = serde_json::to_string(&face).expect("FaceRef must serialize");
        let deserialized: FaceRef = serde_json::from_str(&json).expect("FaceRef must deserialize");

        assert_eq!(deserialized.component, ComponentId::new("part-1"));
        assert_eq!(deserialized.face_id, 0xDEAD_BEEF);
        assert_eq!(
            deserialized.face_key,
            Some("face:n=4:edges=abc|def|ghi|jkl".to_string())
        );
    }

    #[test]
    fn p1a_faceref_deserialization_missing_face_key_defaults_to_none() {
        // Legacy FaceRef (written before face_key existed) must deserialize
        // with face_key = None. ComponentId(pub String) serializes as a plain string.
        let legacy_json = r#"{"component":"part-1","face_id":42}"#;
        let face: FaceRef =
            serde_json::from_str(legacy_json).expect("legacy FaceRef must deserialize");

        assert_eq!(face.face_id, 42);
        assert_eq!(face.face_key, None);
    }

    #[test]
    fn p1a_faceref_transient_constructor_has_no_face_key() {
        let face = FaceRef::transient(ComponentId::new("c"), 99);
        assert_eq!(face.face_id, 99);
        assert_eq!(face.face_key, None);
    }

    #[test]
    fn p1a_resolve_face_ref_by_geometric_key_matches_unique_face() {
        use std::collections::HashMap;

        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("p", "Part", "feat"));

        // Build a face with a known geometric key.
        let face_data = crate::geometry::FaceData {
            id: 5000, // Transient — would differ across processes
            edge_ids: vec![100, 101, 102, 103],
            edge_keys: vec![
                "0.000,0.000,0.000|10.000,0.000,0.000|10.0".to_string(),
                "10.000,0.000,0.000|10.000,10.000,0.000|10.0".to_string(),
                "0.000,10.000,0.000|10.000,10.000,0.000|10.0".to_string(),
                "0.000,0.000,0.000|0.000,10.000,0.000|10.0".to_string(),
            ],
        };

        let mut key = face_data.edge_keys.clone();
        key.sort();
        let geometric_key = format!(
            "face:n={}:edges={}",
            face_data.edge_ids.len(),
            key.join(",")
        );

        let mut component_faces: HashMap<ComponentId, Vec<crate::geometry::FaceData>> =
            HashMap::new();
        component_faces.insert(ComponentId::new("p"), vec![face_data]);

        // FaceRef with the correct geometric key but a WRONG transient id.
        let face_ref = FaceRef::new(
            ComponentId::new("p"),
            0x9999, // Wrong transient id — would fail without geometric key
            Some(geometric_key),
        );

        let result = asm.resolve_face_ref(&face_ref, &component_faces);
        assert_eq!(
            result,
            FaceRefResolution::Resolved { face_id: 5000 },
            "geometric key must resolve to the correct face even with wrong transient id"
        );
    }

    #[test]
    fn p1a_resolve_face_ref_missing_when_key_not_found() {
        use std::collections::HashMap;

        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("p", "Part", "feat"));

        let face_data = crate::geometry::FaceData {
            id: 6000,
            edge_ids: vec![200, 201],
            edge_keys: vec![
                "0.000,0.000,0.000|10.000,0.000,0.000|10.0".to_string(),
                "0.000,0.000,0.000|0.000,10.000,0.000|10.0".to_string(),
            ],
        };

        let mut component_faces: HashMap<ComponentId, Vec<crate::geometry::FaceData>> =
            HashMap::new();
        component_faces.insert(ComponentId::new("p"), vec![face_data]);

        let face_ref = FaceRef::new(
            ComponentId::new("p"),
            0xBAD,
            Some("face:n=4:edges=nonexistent_key".to_string()),
        );

        let result = asm.resolve_face_ref(&face_ref, &component_faces);
        match result {
            FaceRefResolution::Missing { reason } => {
                assert!(
                    reason.contains("not found"),
                    "reason must explain: {reason}"
                );
            }
            other => panic!("expected Missing, got {other:?}"),
        }
    }

    #[test]
    fn p1a_resolve_face_ref_ambiguous_when_multiple_faces_match_key() {
        use std::collections::HashMap;

        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("p", "Part", "feat"));

        // Two faces with IDENTICAL geometric keys (symmetric geometry).
        // The resolver computes: format!("face:n={}:edges={}", len, sorted_keys.join(","))
        let shared_key = "face:n=4:edges=a,b,c,d".to_string();
        let face_a = crate::geometry::FaceData {
            id: 7001,
            edge_ids: vec![300, 301, 302, 303],
            edge_keys: vec!["a".into(), "b".into(), "c".into(), "d".into()],
        };
        let face_b = crate::geometry::FaceData {
            id: 7002,
            edge_ids: vec![304, 305, 306, 307],
            edge_keys: vec!["a".into(), "b".into(), "c".into(), "d".into()],
        };

        let mut component_faces: HashMap<ComponentId, Vec<crate::geometry::FaceData>> =
            HashMap::new();
        component_faces.insert(ComponentId::new("p"), vec![face_a, face_b]);

        let face_ref = FaceRef::new(ComponentId::new("p"), 0x7001, Some(shared_key));

        let result = asm.resolve_face_ref(&face_ref, &component_faces);
        match result {
            FaceRefResolution::Ambiguous { reason } => {
                assert!(
                    reason.contains("2 faces"),
                    "reason must mention count: {reason}"
                );
            }
            other => panic!("expected Ambiguous, got {other:?}"),
        }
    }

    #[test]
    fn p1a_resolve_face_ref_transient_fallback_when_no_key() {
        use std::collections::HashMap;

        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("p", "Part", "feat"));

        let face_data = crate::geometry::FaceData {
            id: 8000,
            edge_ids: vec![],
            edge_keys: vec![],
        };

        let mut component_faces: HashMap<ComponentId, Vec<crate::geometry::FaceData>> =
            HashMap::new();
        component_faces.insert(ComponentId::new("p"), vec![face_data]);

        // Legacy FaceRef with no geometric key — falls back to transient id.
        let face_ref = FaceRef::transient(ComponentId::new("p"), 8000);

        let result = asm.resolve_face_ref(&face_ref, &component_faces);
        assert_eq!(
            result,
            FaceRefResolution::Resolved { face_id: 8000 },
            "transient fallback must work when face_key is None"
        );
    }

    #[test]
    fn p1a_resolve_face_ref_missing_component_returns_missing() {
        use std::collections::HashMap;

        let asm = AssemblyModel::new();
        let component_faces: HashMap<ComponentId, Vec<crate::geometry::FaceData>> = HashMap::new();

        let face_ref = FaceRef::new(
            ComponentId::new("nonexistent"),
            1,
            Some("face:n=1:edges=x".to_string()),
        );

        let result = asm.resolve_face_ref(&face_ref, &component_faces);
        match result {
            FaceRefResolution::Missing { reason } => {
                assert!(reason.contains("no geometry data"), "reason: {reason}");
            }
            other => panic!("expected Missing, got {other:?}"),
        }
    }
}
