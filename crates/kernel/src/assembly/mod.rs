//! Assembly model â€” multi-body placement with mate constraints.

pub mod audit;
pub mod brep_overlap;
pub mod diagnostics;
pub mod history;
pub mod persist;
pub mod standard_parts;
pub mod step_assembly;

pub use audit::{hash_assembly, AssemblyAudit, AuditEntry};
pub use brep_overlap::{detect_interference, detect_interference_brep};
pub use diagnostics::AssemblyDiagnostics;
pub use history::AssemblyHistory;
pub use persist::{to_document as assembly_to_document, AssemblyDocument};
pub use step_assembly::{export_step_assembly, import_step_assembly, AssemblyStepComponent};

use cadrum::glam::{DMat3, DVec3};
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
/// `face_id` is the transient OCCT `TShape` pointer â€” it changes on every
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
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FaceRef {
    pub component: ComponentId,
    /// Transient TShape pointer â€” unstable across processes. Same-session only.
    pub face_id: u64,
    /// Stable geometric key (sorted quantised edge keys). Authoritative
    /// persistent identity. `None` on legacy data written before this field.
    #[serde(default)]
    pub face_key: Option<String>,
    /// Unit face normal in the component's local frame, when known.
    ///
    /// Orientation mates (`Parallel`, `Perpendicular`, `Angle`) can only be
    /// enforced against a real direction. Without this the solver reports the
    /// mate as unsupported rather than pretending to satisfy it. Legacy data
    /// deserializes with `None`.
    #[serde(default)]
    pub normal: Option<[f64; 3]>,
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
            normal: None,
        }
    }

    /// Create a face reference with only a transient id (same-session).
    pub fn transient(component: ComponentId, face_id: u64) -> Self {
        Self {
            component,
            face_id,
            face_key: None,
            normal: None,
        }
    }

    /// Attach a unit face normal (local frame) so orientation mates can be
    /// enforced by the solver.
    pub fn with_normal(mut self, normal: [f64; 3]) -> Self {
        self.normal = Some(normal);
        self
    }

    /// The stored normal, normalised. `None` when absent or degenerate.
    pub fn unit_normal(&self) -> Option<DVec3> {
        let n = self.normal?;
        let v = DVec3::new(n[0], n[1], n[2]);
        let len = v.length();
        if !len.is_finite() || len < 1e-12 {
            None
        } else {
            Some(v / len)
        }
    }
}

/// Marks a component as a materialised instance of a component pattern.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PatternInstance {
    pub pattern_id: String,
    /// 1-based instance index (the seed is index 0 and carries no marker).
    pub index: u32,
}

/// A rigid body instance placed in the assembly.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentInstance {
    pub id: ComponentId,
    pub name: String,
    /// Reference to the feature that supplies this component's geometry.
    pub feature_id: String,
    /// 4Ã—4 transform from the component's local frame to the assembly frame.
    pub transform: [[f64; 4]; 4],
    /// Whether this component is fixed in place (ground).
    pub fixed: bool,
    /// Material density in kg/mÂ³, when known. Used for mass properties;
    /// absent density means the component contributes volume but no mass.
    #[serde(default)]
    pub density_kg_m3: Option<f64>,
    /// A suppressed component keeps its record and its mates but is excluded
    /// from solving, DOF, mass properties and the BOM - like a suppressed
    /// feature. Defaults to false so older documents load active.
    #[serde(default)]
    pub suppressed: bool,
    /// Set when this component is a materialised instance of a pattern;
    /// instances are re-derived from the seed by `regenerate_patterns`.
    #[serde(default)]
    pub pattern_instance: Option<PatternInstance>,
    /// Set when this component is a mirrored copy; copies are re-derived from
    /// their source by `regenerate_mirrors`.
    #[serde(default)]
    pub mirror_of: Option<ComponentId>,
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
            density_kg_m3: None,
            suppressed: false,
            pattern_instance: None,
            mirror_of: None,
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

    /// Suppresses or unsuppresses this component. Returns whether the
    /// component exists (always true on an instance).
    pub fn set_suppressed(&mut self, suppressed: bool) -> bool {
        self.suppressed = suppressed;
        true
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
    /// Grounds a component: the solver never moves it, and its translations
    /// stop counting as DOF. Unlike `ComponentInstance::fixed` this is a mate,
    /// so it participates in the document and can be removed again.
    Fixed { component: ComponentId },
    /// Locks two components at a fixed relative translation
    /// (`face_b` origin = `face_a` origin + `offset_mm`). Orientation is not
    /// constrained by this mate in the current solver.
    Lock {
        face_a: FaceRef,
        face_b: FaceRef,
        offset_mm: [f64; 3],
    },
    /// Aligns two faces' normals - the axis-direction half of a concentric
    /// mate. The positional half (axes on one line) is NOT enforced yet:
    /// `FaceRef` carries no cylindrical axis or radius, so claiming it would
    /// be pretending. When either normal is absent the mate is reported in
    /// `SolveResult::unsupported`.
    Concentric { face_a: FaceRef, face_b: FaceRef },
    /// `face_b` is the mirror image of `face_a` about a plane: the plane's
    /// component origin is a point on the plane and `plane` supplies its
    /// normal. The plane is treated as a fixed reference.
    Symmetric {
        face_a: FaceRef,
        face_b: FaceRef,
        plane: FaceRef,
    },
    /// Centers `center` between the two tabs along the line joining them:
    /// `(center - (tab_a + tab_b)/2) Â· normalize(tab_b - tab_a) = 0`.
    Width {
        tab_a: FaceRef,
        tab_b: FaceRef,
        center: FaceRef,
    },
}

impl MateConstraint {
    /// Components this mate names: one for `Fixed`, two for every face pair.
    /// Used by the solver, the DOF rank and the persistence validation so a
    /// new variant cannot be forgotten in one of them.
    pub fn component_ids(&self) -> Vec<&ComponentId> {
        match self {
            MateConstraint::Fixed { component } => vec![component],
            MateConstraint::Coincident { face_a, face_b }
            | MateConstraint::Parallel { face_a, face_b }
            | MateConstraint::Perpendicular { face_a, face_b }
            | MateConstraint::Distance { face_a, face_b, .. }
            | MateConstraint::Angle { face_a, face_b, .. }
            | MateConstraint::Lock { face_a, face_b, .. }
            | MateConstraint::Concentric { face_a, face_b } => {
                vec![&face_a.component, &face_b.component]
            }
            MateConstraint::Symmetric {
                face_a,
                face_b,
                plane,
            } => vec![&face_a.component, &face_b.component, &plane.component],
            MateConstraint::Width {
                tab_a,
                tab_b,
                center,
            } => vec![&tab_a.component, &tab_b.component, &center.component],
        }
    }

    /// Whether this constraint refers to `component`.
    ///
    /// Used when a component leaves the assembly: a mate that names the part
    /// just removed can never be satisfied again, so it leaves with it.
    pub fn references(&self, component: &ComponentId) -> bool {
        self.component_ids().contains(&component)
    }
}

/// A named group of placed components, optionally nested under another group.
///
/// This is hierarchical *organisation*, not a second geometry copy: the
/// components stay at the top level and each belongs to at most one group, so
/// solving, interference and mass properties keep operating on one flat set.
///
/// A `rigid` group is different in one way: its components solve as ONE rigid
/// body. They keep their relative placement while the group as a whole takes
/// the corrections of external mates (a flexible group - the default, and what
/// every pre-existing document is - lets its members move independently).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubAssembly {
    pub id: String,
    pub name: String,
    /// Parent group id, when this group is nested inside another.
    #[serde(default)]
    pub parent: Option<String>,
    #[serde(default)]
    pub component_ids: Vec<ComponentId>,
    /// Move the group's components as one rigid body when solving. Default
    /// false: older documents (and new groups) solve flexibly, exactly as the
    /// solver always did, so adding this field changes no saved document's
    /// behavior.
    #[serde(default)]
    pub rigid: bool,
}

/// How a component pattern repeats its seed.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum PatternKind {
    /// `count` instances along `direction_mm`, `spacing_mm` apart (the seed
    /// is instance 0).
    Linear {
        direction_mm: [f64; 3],
        spacing_mm: f64,
        count: u32,
    },
    /// `count` instances rotated about `axis` through `center_mm`, spanning
    /// `total_angle_rad` (the seed is instance 0; the last instance lands on
    /// the total angle when count > 1).
    Circular {
        axis: [f64; 3],
        center_mm: [f64; 3],
        total_angle_rad: f64,
        count: u32,
    },
}

impl PatternKind {
    /// Total instances including the seed (always at least 1).
    pub fn count(&self) -> u32 {
        match self {
            PatternKind::Linear { count, .. } | PatternKind::Circular { count, .. } => {
                (*count).max(1)
            }
        }
    }
}

/// A seed-driven component pattern. Instances are real components
/// (`${seed}#${pattern}#${i}`) re-derived from the seed transform on
/// [`AssemblyModel::regenerate_patterns`], so moving the seed moves them.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentPattern {
    pub id: String,
    pub seed: ComponentId,
    pub kind: PatternKind,
    /// 1-based instance indices the user turned off (0 is the seed).
    #[serde(default)]
    pub suppressed_instances: Vec<u32>,
}

impl ComponentPattern {
    /// Id of instance `index` (1-based; the seed keeps its own id).
    pub fn instance_id(&self, index: u32) -> ComponentId {
        ComponentId::new(format!("{}#{}#{}", self.seed.0, self.id, index))
    }

    /// Transform of instance `index` given the seed transform.
    pub fn instance_transform(&self, seed: &[[f64; 4]; 4], index: u32) -> [[f64; 4]; 4] {
        match &self.kind {
            PatternKind::Linear {
                direction_mm,
                spacing_mm,
                ..
            } => {
                let mut transform = *seed;
                let direction = DVec3::from_array(*direction_mm);
                let unit = if direction.length() > 1e-12 {
                    direction.normalize()
                } else {
                    DVec3::X
                };
                let step = unit * *spacing_mm * f64::from(index);
                transform[3][0] += step.x;
                transform[3][1] += step.y;
                transform[3][2] += step.z;
                transform
            }
            PatternKind::Circular {
                axis,
                center_mm,
                total_angle_rad,
                count,
            } => {
                let axis = DVec3::from_array(*axis);
                let axis = if axis.length() > 1e-12 {
                    axis.normalize()
                } else {
                    DVec3::Z
                };
                let n = (*count).max(1);
                let angle = if n <= 1 {
                    0.0
                } else {
                    *total_angle_rad * f64::from(index) / f64::from(n - 1)
                };
                let rotation = DMat3::from_axis_angle(axis, angle);
                let center = DVec3::from_array(*center_mm);
                let mut transform = [[0.0_f64; 4]; 4];
                let columns = [rotation.x_axis, rotation.y_axis, rotation.z_axis];
                for r in 0..3 {
                    for c in 0..3 {
                        let mut value = 0.0;
                        for k in 0..3 {
                            value += columns[k][r] * seed[k][c];
                        }
                        transform[r][c] = value;
                    }
                }
                let seed_position = DVec3::new(seed[3][0], seed[3][1], seed[3][2]);
                let position = rotation * (seed_position - center) + center;
                transform[3][0] = position.x;
                transform[3][1] = position.y;
                transform[3][2] = position.z;
                transform[3][3] = 1.0;
                transform
            }
        }
    }
}

/// One keyframed explosion step: a component translated by `offset_mm` at
/// animation time `t` (0 = assembled, 1 = fully exploded).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExplosionStep {
    pub component: ComponentId,
    pub offset_mm: [f64; 3],
    pub t: f64,
}

/// A keyframed exploded view. Steps are interpolated per component; the view
/// is render-only and never mutates the assembly.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ExplodedView {
    #[serde(default)]
    pub steps: Vec<ExplosionStep>,
}

/// Mirrors a set of components across a plane. Mirrored copies are real
/// components (`${source}#${mirror}#m`) re-derived from their source by
/// [`AssemblyModel::regenerate_mirrors`], so moving the source moves them.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentMirror {
    pub id: String,
    pub sources: Vec<ComponentId>,
    /// A point on the mirror plane.
    pub plane_point_mm: [f64; 3],
    /// The plane normal (normalised on use; a zero vector is refused).
    pub plane_normal: [f64; 3],
}

impl ComponentMirror {
    pub fn instance_id(&self, source: &ComponentId) -> ComponentId {
        ComponentId::new(format!("{}#{}#m", source.0, self.id))
    }

    /// Reflect a placement across the plane. The upper 3x3 basis is reflected
    /// row-wise (handedness flips - that is what a mirror is), and the origin
    /// is reflected as a point.
    pub fn instance_transform(&self, source: &[[f64; 4]; 4]) -> [[f64; 4]; 4] {
        let normal = DVec3::from_array(self.plane_normal);
        let normal = if normal.length() > 1e-12 {
            normal.normalize()
        } else {
            DVec3::Z
        };
        let point = DVec3::from_array(self.plane_point_mm);
        let mut transform = [[0.0_f64; 4]; 4];
        for (r, row) in source.iter().take(3).enumerate() {
            let basis = DVec3::new(row[0], row[1], row[2]);
            let reflected = basis - normal * (2.0 * basis.dot(normal));
            transform[r][0] = reflected.x;
            transform[r][1] = reflected.y;
            transform[r][2] = reflected.z;
            transform[r][3] = 0.0;
        }
        let origin = DVec3::new(source[3][0], source[3][1], source[3][2]);
        let reflected = origin - normal * (2.0 * (origin - point).dot(normal));
        transform[3][0] = reflected.x;
        transform[3][1] = reflected.y;
        transform[3][2] = reflected.z;
        transform[3][3] = 1.0;
        transform
    }
}

/// The complete assembly model.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyModel {
    pub components: Vec<ComponentInstance>,
    pub constraints: Vec<MateConstraint>,
    /// Named sub-assembly groups (hierarchical organisation of components).
    #[serde(default)]
    pub sub_assemblies: Vec<SubAssembly>,
    /// Seed-driven component patterns. Their instances are real components
    /// marked with `pattern_instance`.
    #[serde(default)]
    pub patterns: Vec<ComponentPattern>,
    /// Seed-driven component mirrors. Their copies are real components marked
    /// with `mirror_of`.
    #[serde(default)]
    pub mirrors: Vec<ComponentMirror>,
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
            sub_assemblies: Vec::new(),
            patterns: Vec::new(),
            mirrors: Vec::new(),
        }
    }

    /// Create a sub-assembly group. Refuses duplicate ids and unknown parents;
    /// both would make the hierarchy ambiguous or dangling.
    pub fn add_sub_assembly(
        &mut self,
        id: impl Into<String>,
        name: impl Into<String>,
        parent: Option<String>,
    ) -> Result<(), String> {
        let id = id.into();
        if id.trim().is_empty() {
            return Err("sub-assembly id must not be empty".into());
        }
        if self.sub_assemblies.iter().any(|g| g.id == id) {
            return Err(format!("sub-assembly '{id}' already exists"));
        }
        if let Some(ref parent) = parent {
            if !self.sub_assemblies.iter().any(|g| g.id == *parent) {
                return Err(format!("parent sub-assembly '{parent}' does not exist"));
            }
        }
        self.sub_assemblies.push(SubAssembly {
            id,
            name: name.into(),
            parent,
            component_ids: Vec::new(),
            rigid: false,
        });
        Ok(())
    }

    /// Mark a sub-assembly rigid (its components solve as one body) or
    /// flexible. Returns false when the group does not exist.
    ///
    /// Membership of nested groups follows the tree: a component inside a
    /// group nested under a rigid one is rigid too - a rigid body cannot
    /// contain a part that moves independently.
    pub fn set_sub_assembly_rigid(&mut self, id: &str, rigid: bool) -> bool {
        match self.sub_assemblies.iter_mut().find(|g| g.id == id) {
            Some(group) => {
                group.rigid = rigid;
                true
            }
            None => false,
        }
    }

    /// Place a component in a sub-assembly group. A component belongs to at
    /// most one group, so the tree is a partition and cannot contain the same
    /// part twice. Re-assigning moves it.
    pub fn assign_component_to_group(
        &mut self,
        component: &ComponentId,
        group_id: &str,
    ) -> Result<(), String> {
        if self.get_component(component).is_none() {
            return Err(format!(
                "component '{}' is not in the assembly",
                component.0
            ));
        }
        if !self.sub_assemblies.iter().any(|g| g.id == group_id) {
            return Err(format!("sub-assembly '{group_id}' does not exist"));
        }
        for group in &mut self.sub_assemblies {
            group.component_ids.retain(|c| c != component);
        }
        let group = self
            .sub_assemblies
            .iter_mut()
            .find(|g| g.id == group_id)
            .expect("group existence checked");
        group.component_ids.push(component.clone());
        Ok(())
    }

    /// Group ids in depth-first order, with their nesting depth. Refuses to
    /// loop forever on a malformed (cyclic) parent chain.
    pub fn sub_assembly_tree(&self) -> Vec<(String, usize)> {
        fn walk(
            groups: &[SubAssembly],
            parent: Option<&str>,
            depth: usize,
            out: &mut Vec<(String, usize)>,
        ) {
            for group in groups.iter().filter(|g| g.parent.as_deref() == parent) {
                out.push((group.id.clone(), depth));
                // Depth is bounded by the group count: a cycle would otherwise
                // recurse forever, so stop at the known maximum.
                if depth + 1 < groups.len() {
                    walk(groups, Some(&group.id), depth + 1, out);
                }
            }
        }
        let mut out = Vec::new();
        walk(&self.sub_assemblies, None, 0, &mut out);
        out
    }

    pub fn add_component(&mut self, component: ComponentInstance) {
        self.components.push(component);
    }

    pub fn add_constraint(&mut self, constraint: MateConstraint) {
        self.constraints.push(constraint);
    }

    /// Suppresses or unsuppresses a component by id. A suppressed component
    /// keeps its record and its mates but leaves the solve, the DOF count, the
    /// mass properties and the BOM. Returns false when the id is unknown.
    pub fn set_component_suppressed(&mut self, id: &ComponentId, suppressed: bool) -> bool {
        match self.components.iter_mut().find(|c| c.id == *id) {
            Some(component) => component.set_suppressed(suppressed),
            None => false,
        }
    }

    /// Replaces a component's geometry source without changing its id,
    /// placement or mates (mates name components, so they stay valid).
    /// Returns false when the component is unknown.
    pub fn replace_component_feature(
        &mut self,
        id: &ComponentId,
        feature_id: impl Into<String>,
        name: Option<String>,
    ) -> bool {
        match self.components.iter_mut().find(|c| c.id == *id) {
            Some(component) => {
                component.feature_id = feature_id.into();
                if let Some(name) = name {
                    component.name = name;
                }
                true
            }
            None => false,
        }
    }

    /// Adds a pattern and materialises its instances. Refuses duplicate ids and
    /// unknown seeds. Returns the number of instances materialised.
    pub fn add_pattern(&mut self, pattern: ComponentPattern) -> Result<usize, String> {
        if self.patterns.iter().any(|p| p.id == pattern.id) {
            return Err(format!("pattern '{}' already exists", pattern.id));
        }
        if self.get_component(&pattern.seed).is_none() {
            return Err(format!(
                "pattern '{}' seed '{}' is not in the assembly",
                pattern.id, pattern.seed.0
            ));
        }
        self.patterns.push(pattern);
        self.regenerate_patterns()
    }

    /// Re-derives every pattern instance from its seed: updates transforms and
    /// geometry source, adds missing instances and removes stale ones (with
    /// their mates). Returns the number of instances materialised.
    pub fn regenerate_patterns(&mut self) -> Result<usize, String> {
        let patterns = self.patterns.clone();
        let mut materialised = 0usize;
        for pattern in &patterns {
            let seed = match self.get_component(&pattern.seed) {
                Some(seed) => seed.clone(),
                None => {
                    return Err(format!(
                        "pattern '{}' seed '{}' is not in the assembly",
                        pattern.id, pattern.seed.0
                    ))
                }
            };
            let count = pattern.kind.count();
            for index in 1..count {
                let id = pattern.instance_id(index);
                let transform = pattern.instance_transform(&seed.transform, index);
                let suppressed = seed.suppressed || pattern.suppressed_instances.contains(&index);
                let marker = PatternInstance {
                    pattern_id: pattern.id.clone(),
                    index,
                };
                if let Some(instance) = self.get_component_mut(&id) {
                    instance.transform = transform;
                    instance.feature_id = seed.feature_id.clone();
                    instance.density_kg_m3 = seed.density_kg_m3;
                    instance.suppressed = suppressed;
                    instance.pattern_instance = Some(marker);
                } else {
                    let mut instance = ComponentInstance::new(
                        id.0.clone(),
                        format!("{} ({} #{})", seed.name, pattern.id, index),
                        seed.feature_id.clone(),
                    );
                    instance.transform = transform;
                    instance.density_kg_m3 = seed.density_kg_m3;
                    instance.suppressed = suppressed;
                    instance.pattern_instance = Some(marker);
                    self.add_component(instance);
                }
                materialised += 1;
            }
            let stale: Vec<ComponentId> = self
                .components
                .iter()
                .filter(|c| {
                    c.pattern_instance
                        .as_ref()
                        .is_some_and(|pi| pi.pattern_id == pattern.id && pi.index >= count)
                })
                .map(|c| c.id.clone())
                .collect();
            for id in stale {
                let _ = self.remove_component(&id);
            }
        }
        Ok(materialised)
    }

    /// Removes a pattern and every instance it materialised. Returns the
    /// number of instances removed.
    pub fn remove_pattern(&mut self, pattern_id: &str) -> Result<usize, String> {
        let before = self.patterns.len();
        self.patterns.retain(|p| p.id != pattern_id);
        if self.patterns.len() == before {
            return Err(format!("pattern '{pattern_id}' not found"));
        }
        let instances: Vec<ComponentId> = self
            .components
            .iter()
            .filter(|c| {
                c.pattern_instance
                    .as_ref()
                    .is_some_and(|pi| pi.pattern_id == pattern_id)
            })
            .map(|c| c.id.clone())
            .collect();
        for id in &instances {
            let _ = self.remove_component(id);
        }
        Ok(instances.len())
    }

    /// Adds a mirror and materialises its copies. Refuses duplicate ids,
    /// unknown sources and a degenerate plane normal.
    pub fn add_mirror(&mut self, mirror: ComponentMirror) -> Result<usize, String> {
        if self.mirrors.iter().any(|m| m.id == mirror.id) {
            return Err(format!("mirror '{}' already exists", mirror.id));
        }
        if DVec3::from_array(mirror.plane_normal).length() <= 1e-12 {
            return Err(format!("mirror '{}' has a zero plane normal", mirror.id));
        }
        for source in &mirror.sources {
            if self.get_component(source).is_none() {
                return Err(format!(
                    "mirror '{}' source '{}' is not in the assembly",
                    mirror.id, source.0
                ));
            }
        }
        self.mirrors.push(mirror);
        self.regenerate_mirrors()
    }

    /// Re-derives every mirrored copy from its source. Returns the number of
    /// copies materialised.
    pub fn regenerate_mirrors(&mut self) -> Result<usize, String> {
        let mirrors = self.mirrors.clone();
        let mut materialised = 0usize;
        for mirror in &mirrors {
            let suffix = format!("#{}#m", mirror.id);
            let mut wanted: Vec<ComponentId> = Vec::new();
            for source_id in &mirror.sources {
                let Some(source) = self.get_component(source_id).cloned() else {
                    continue; // stale copies are removed below
                };
                let id = mirror.instance_id(source_id);
                let transform = mirror.instance_transform(&source.transform);
                if let Some(existing) = self.get_component_mut(&id) {
                    existing.transform = transform;
                    existing.feature_id = source.feature_id.clone();
                    existing.density_kg_m3 = source.density_kg_m3;
                    existing.suppressed = source.suppressed;
                } else {
                    let mut copy = ComponentInstance::new(
                        id.0.clone(),
                        format!("{} (mirror {})", source.name, mirror.id),
                        source.feature_id.clone(),
                    );
                    copy.transform = transform;
                    copy.density_kg_m3 = source.density_kg_m3;
                    copy.suppressed = source.suppressed;
                    copy.mirror_of = Some(source.id.clone());
                    self.add_component(copy);
                }
                wanted.push(id);
                materialised += 1;
            }
            let stale: Vec<ComponentId> = self
                .components
                .iter()
                .filter(|c| c.id.0.ends_with(&suffix) && !wanted.contains(&c.id))
                .map(|c| c.id.clone())
                .collect();
            for id in stale {
                let _ = self.remove_component(&id);
            }
        }
        Ok(materialised)
    }

    /// Removes a mirror and every mirrored copy it materialised.
    pub fn remove_mirror(&mut self, mirror_id: &str) -> Result<usize, String> {
        let before = self.mirrors.len();
        self.mirrors.retain(|m| m.id != mirror_id);
        if self.mirrors.len() == before {
            return Err(format!("mirror '{mirror_id}' not found"));
        }
        let suffix = format!("#{mirror_id}#m");
        let copies: Vec<ComponentId> = self
            .components
            .iter()
            .filter(|c| c.id.0.ends_with(&suffix))
            .map(|c| c.id.clone())
            .collect();
        for id in &copies {
            let _ = self.remove_component(id);
        }
        Ok(copies.len())
    }

    /// Drags a component to `target` and re-solves the mates with the dragged
    /// component temporarily anchored there - the standard CAD drag: the
    /// cursor owns one part, the solver adjusts the rest. The component keeps
    /// the target placement; its previous `fixed` flag is restored.
    pub fn drag_component(
        &mut self,
        id: &ComponentId,
        target: DVec3,
        max_iterations: usize,
        tolerance_mm: f64,
    ) -> Result<SolveResult, String> {
        let index = self
            .components
            .iter()
            .position(|c| c.id == *id)
            .ok_or_else(|| format!("component '{}' not found", id.0))?;
        if self.components[index].suppressed {
            return Err(format!("component '{}' is suppressed", id.0));
        }
        let was_fixed = self.components[index].fixed;
        // A member of a rigid body drags its whole body: moving one member
        // alone would tear the body apart. The body moves by the delta the
        // cursor asked for, so the dragged part still lands on the target.
        let bodies = RigidBodies::of(self);
        let delta = target - self.component_position(index);
        translate_body(&mut self.components, &bodies, index, delta);
        self.components[index].fixed = true;
        let result = self.solve(max_iterations, tolerance_mm);
        self.components[index].fixed = was_fixed;
        Ok(result)
    }

    /// Sampled frames of an exploded view: `frames` even samples of t in
    /// [0, 1], each with every component's position. Render-only like the view
    /// itself - the assembly is never mutated. The preview and any exported
    /// file are sampled through this one function, so they cannot disagree.
    pub fn exploded_frames(
        &self,
        view: &ExplodedView,
        frames: usize,
    ) -> Vec<(f64, Vec<(ComponentId, DVec3)>)> {
        let frames = frames.max(2);
        (0..frames)
            .map(|i| {
                let t = i as f64 / (frames - 1) as f64;
                (t, self.exploded_positions(view, t))
            })
            .collect()
    }

    /// Placement of every component at explosion time `t` (0 = assembled,
    /// 1 = fully exploded), interpolating each component's keyframed steps.
    /// Render-only: the assembly itself is never mutated.
    pub fn exploded_positions(&self, view: &ExplodedView, t: f64) -> Vec<(ComponentId, DVec3)> {
        let t = t.clamp(0.0, 1.0);
        self.components
            .iter()
            .map(|component| {
                let mut steps: Vec<&ExplosionStep> = view
                    .steps
                    .iter()
                    .filter(|step| step.component == component.id)
                    .collect();
                steps.sort_by(|a, b| a.t.partial_cmp(&b.t).unwrap_or(std::cmp::Ordering::Equal));
                let mut previous_t = 0.0;
                let mut previous = DVec3::ZERO;
                for step in steps {
                    let target = DVec3::from_array(step.offset_mm);
                    if t <= step.t {
                        let span = step.t - previous_t;
                        let k = if span > 1e-9 {
                            ((t - previous_t) / span).clamp(0.0, 1.0)
                        } else {
                            1.0
                        };
                        return (
                            component.id.clone(),
                            component.position() + previous + (target - previous) * k,
                        );
                    }
                    previous_t = step.t;
                    previous = target;
                }
                (component.id.clone(), component.position() + previous)
            })
            .collect()
    }

    /// Deterministic canonical bytes for the whole assembly document.
    ///
    /// Covers component identity, names, feature ids, transforms, fixed flags,
    /// and every constraint. Used for save/load round-trips, diffing and
    /// reproducibility checks â€” two assemblies that describe the same state
    /// produce byte-identical output.
    pub fn canonical_bytes(&self) -> Vec<u8> {
        let mut bytes = Vec::new();
        bytes.extend_from_slice(b"zylforge.assembly.v1\0");
        bytes.extend_from_slice(&(self.components.len() as u32).to_be_bytes());
        for c in &self.components {
            bytes.extend_from_slice(c.id.0.as_bytes());
            bytes.push(0);
            bytes.extend_from_slice(c.name.as_bytes());
            bytes.push(0);
            bytes.extend_from_slice(c.feature_id.as_bytes());
            bytes.push(0);
            for row in &c.transform {
                for v in row {
                    bytes.extend_from_slice(&v.to_bits().to_be_bytes());
                }
            }
            bytes.push(if c.fixed { 1 } else { 0 });
            bytes.push(if c.suppressed { 1 } else { 0 });
            match c.density_kg_m3 {
                Some(d) => {
                    bytes.push(1);
                    bytes.extend_from_slice(&d.to_bits().to_be_bytes());
                }
                None => bytes.push(0),
            }
        }
        bytes.extend_from_slice(&(self.constraints.len() as u32).to_be_bytes());
        for k in &self.constraints {
            // Delegate to PlannedOperation-style? Use Debug-ish stable tag.
            let tag: u8 = match k {
                MateConstraint::Coincident { .. } => 1,
                MateConstraint::Parallel { .. } => 2,
                MateConstraint::Perpendicular { .. } => 3,
                MateConstraint::Distance { .. } => 4,
                MateConstraint::Angle { .. } => 5,
                MateConstraint::Fixed { .. } => 6,
                MateConstraint::Lock { .. } => 7,
                MateConstraint::Concentric { .. } => 8,
                MateConstraint::Symmetric { .. } => 9,
                MateConstraint::Width { .. } => 10,
            };
            bytes.push(tag);
            if let MateConstraint::Fixed { component } = k {
                bytes.extend_from_slice(component.0.as_bytes());
                bytes.push(0);
                continue;
            }
            // Serialize face refs via component + face_id + face_key presence.
            let (fa, fb, extra) = match k {
                MateConstraint::Coincident { face_a, face_b }
                | MateConstraint::Parallel { face_a, face_b }
                | MateConstraint::Perpendicular { face_a, face_b }
                | MateConstraint::Concentric { face_a, face_b } => (face_a, face_b, None),
                MateConstraint::Distance {
                    face_a,
                    face_b,
                    distance_mm,
                } => (face_a, face_b, Some(*distance_mm)),
                MateConstraint::Angle {
                    face_a,
                    face_b,
                    angle_rad,
                } => (face_a, face_b, Some(*angle_rad)),
                MateConstraint::Lock { face_a, face_b, .. } => (face_a, face_b, None),
                MateConstraint::Symmetric { face_a, face_b, .. } => (face_a, face_b, None),
                MateConstraint::Width { tab_a, tab_b, .. } => (tab_a, tab_b, None),
                MateConstraint::Fixed { .. } => unreachable!("handled above"),
            };
            let mut faces: Vec<&FaceRef> = vec![fa, fb];
            if let MateConstraint::Symmetric { plane, .. } = k {
                faces.push(plane);
            }
            if let MateConstraint::Width { center, .. } = k {
                faces.push(center);
            }
            for fr in faces {
                bytes.extend_from_slice(fr.component.0.as_bytes());
                bytes.push(0);
                bytes.extend_from_slice(&fr.face_id.to_be_bytes());
                match &fr.face_key {
                    Some(key) => {
                        bytes.push(1);
                        bytes.extend_from_slice(key.as_bytes());
                        bytes.push(0);
                    }
                    None => bytes.push(0),
                }
                // A normal changes what the solver enforces, so it is part of
                // the document's identity, not a rendering hint.
                match fr.normal {
                    Some(normal) => {
                        bytes.push(1);
                        for value in normal {
                            bytes.extend_from_slice(&value.to_bits().to_be_bytes());
                        }
                    }
                    None => bytes.push(0),
                }
            }
            if let Some(v) = extra {
                bytes.extend_from_slice(&v.to_bits().to_be_bytes());
            }
            if let MateConstraint::Lock { offset_mm, .. } = k {
                for value in offset_mm {
                    bytes.extend_from_slice(&value.to_bits().to_be_bytes());
                }
            }
        }
        bytes.extend_from_slice(&(self.sub_assemblies.len() as u32).to_be_bytes());
        for group in &self.sub_assemblies {
            bytes.extend_from_slice(group.id.as_bytes());
            bytes.push(0);
            bytes.extend_from_slice(group.name.as_bytes());
            bytes.push(0);
            match &group.parent {
                Some(parent) => {
                    bytes.push(1);
                    bytes.extend_from_slice(parent.as_bytes());
                    bytes.push(0);
                }
                None => bytes.push(0),
            }
            bytes.extend_from_slice(&(group.component_ids.len() as u32).to_be_bytes());
            for component in &group.component_ids {
                bytes.extend_from_slice(component.0.as_bytes());
                bytes.push(0);
            }
        }
        bytes.extend_from_slice(&(self.patterns.len() as u32).to_be_bytes());
        for pattern in &self.patterns {
            bytes.extend_from_slice(pattern.id.as_bytes());
            bytes.push(0);
            bytes.extend_from_slice(pattern.seed.0.as_bytes());
            bytes.push(0);
            match &pattern.kind {
                PatternKind::Linear {
                    direction_mm,
                    spacing_mm,
                    count,
                } => {
                    bytes.push(1);
                    for value in direction_mm {
                        bytes.extend_from_slice(&value.to_bits().to_be_bytes());
                    }
                    bytes.extend_from_slice(&spacing_mm.to_bits().to_be_bytes());
                    bytes.extend_from_slice(&count.to_be_bytes());
                }
                PatternKind::Circular {
                    axis,
                    center_mm,
                    total_angle_rad,
                    count,
                } => {
                    bytes.push(2);
                    for value in axis.iter().chain(center_mm.iter()) {
                        bytes.extend_from_slice(&value.to_bits().to_be_bytes());
                    }
                    bytes.extend_from_slice(&total_angle_rad.to_bits().to_be_bytes());
                    bytes.extend_from_slice(&count.to_be_bytes());
                }
            }
            bytes.extend_from_slice(&(pattern.suppressed_instances.len() as u32).to_be_bytes());
            for index in &pattern.suppressed_instances {
                bytes.extend_from_slice(&index.to_be_bytes());
            }
        }
        bytes.extend_from_slice(&(self.mirrors.len() as u32).to_be_bytes());
        for mirror in &self.mirrors {
            bytes.extend_from_slice(mirror.id.as_bytes());
            bytes.push(0);
            bytes.extend_from_slice(&(mirror.sources.len() as u32).to_be_bytes());
            for source in &mirror.sources {
                bytes.extend_from_slice(source.0.as_bytes());
                bytes.push(0);
            }
            for value in mirror
                .plane_point_mm
                .iter()
                .chain(mirror.plane_normal.iter())
            {
                bytes.extend_from_slice(&value.to_bits().to_be_bytes());
            }
        }
        bytes
    }

    /// Remove a placed component, and every mate that referenced it.
    ///
    /// Returns `Ok(n)` where `n` is the number of mates dropped with the part,
    /// so a caller can account for the cascade instead of discarding it
    /// silently. Returns `Err(())` when the assembly held no such component, so
    /// the caller can tell "removed it" apart from "there was nothing to
    /// remove" instead of reporting a removal that never happened.
    pub fn remove_component(&mut self, id: &ComponentId) -> Result<usize, &'static str> {
        let before = self.components.len();
        self.components.retain(|component| component.id != *id);
        if self.components.len() == before {
            return Err("component not found");
        }
        let mates_before = self.constraints.len();
        self.constraints
            .retain(|constraint| !constraint.references(id));
        // A removed part must not linger in a sub-assembly: the group would
        // name a component that no longer exists, and the document would fail
        // its own persistence validation on the next save.
        for group in &mut self.sub_assemblies {
            group.component_ids.retain(|component| component != id);
        }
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
    /// Fixed components are anchors. Each iteration first corrects the
    /// translational rows (`Coincident`, `Distance`), then the orientation rows
    /// (`Parallel`, `Perpendicular`, `Angle`) by rotating the non-fixed
    /// component about its own origin. An orientation mate can only be enforced
    /// when both face refs carry a normal; when one is missing the mate is
    /// named in [`SolveResult::unsupported`] instead of being counted as
    /// satisfied.
    pub fn solve(&mut self, max_iterations: usize, tolerance_mm: f64) -> SolveResult {
        let tolerance_rad = (tolerance_mm * 0.01).max(1e-6);
        let mut iterations = 0;
        let mut max_residual = f64::MAX;
        let mut max_rotational_residual = f64::MAX;
        // Normalised residual per iteration (both unit systems on one scale).
        // Used only by the taxonomy to tell a stalled solve (Conflicting from a
        // still-improving one (NonConverged).
        let mut residual_history: Vec<f64> = Vec::new();

        // Build a lookup from ComponentId â†’ index for fast access.
        let id_to_idx: HashMap<ComponentId, usize> = self
            .components
            .iter()
            .enumerate()
            .map(|(i, c)| (c.id.clone(), i))
            .collect();

        // A component is anchored if its own flag is set or a Fixed mate names
        // it; both forms are honoured everywhere the solver decides movement.
        // A rigid body is anchored when ANY member is: the body cannot half-move.
        let bodies = RigidBodies::of(self);
        let anchored = self.anchored_flags(&bodies);
        // Suppressed components keep their records but leave this solve.
        let active: Vec<bool> = self
            .components
            .iter()
            .map(|component| !component.suppressed)
            .collect();

        for iter in 0..max_iterations {
            iterations = iter + 1;
            max_residual = 0.0;
            max_rotational_residual = 0.0;

            for constraint in &self.constraints {
                // Width: the center's projection on the tab axis must sit at
                // the midpoint. Handled here because it needs three components.
                if let MateConstraint::Width {
                    tab_a,
                    tab_b,
                    center,
                } = constraint
                {
                    let (Some(ia), Some(ib), Some(ic)) = (
                        id_to_idx.get(&tab_a.component),
                        id_to_idx.get(&tab_b.component),
                        id_to_idx.get(&center.component),
                    ) else {
                        continue;
                    };
                    let (ia, ib, ic) = (*ia, *ib, *ic);
                    if !active[ia] || !active[ib] || !active[ic] {
                        continue;
                    }
                    let pa = self.component_position(ia);
                    let pb = self.component_position(ib);
                    let pc = self.component_position(ic);
                    let axis = pb - pa;
                    if axis.length() > tolerance_mm {
                        let direction = axis.normalize();
                        let error = (pc - (pa + pb) * 0.5).dot(direction);
                        max_residual = max_residual.max(error.abs());
                        if error.abs() >= tolerance_mm {
                            if !anchored[ic] {
                                translate_body(
                                    &mut self.components,
                                    &bodies,
                                    ic,
                                    -direction * error,
                                );
                            } else if !anchored[ia] && !anchored[ib] {
                                translate_body(
                                    &mut self.components,
                                    &bodies,
                                    ia,
                                    direction * error * 0.5,
                                );
                                translate_body(
                                    &mut self.components,
                                    &bodies,
                                    ib,
                                    direction * error * 0.5,
                                );
                            } else if !anchored[ia] {
                                translate_body(
                                    &mut self.components,
                                    &bodies,
                                    ia,
                                    direction * error,
                                );
                            } else if !anchored[ib] {
                                translate_body(
                                    &mut self.components,
                                    &bodies,
                                    ib,
                                    direction * error,
                                );
                            }
                        }
                    }
                    continue;
                }

                let (ref_a, ref_b, target_dist, target_offset, mirror_plane) = match constraint {
                    MateConstraint::Coincident { face_a, face_b } => {
                        (face_a, face_b, Some(0.0), None, None)
                    }
                    MateConstraint::Parallel { face_a, face_b }
                    | MateConstraint::Perpendicular { face_a, face_b }
                    | MateConstraint::Angle { face_a, face_b, .. }
                    | MateConstraint::Concentric { face_a, face_b } => {
                        (face_a, face_b, None, None, None)
                    }
                    MateConstraint::Distance {
                        face_a,
                        face_b,
                        distance_mm,
                    } => (face_a, face_b, Some(*distance_mm), None, None),
                    MateConstraint::Lock {
                        face_a,
                        face_b,
                        offset_mm,
                    } => (
                        face_a,
                        face_b,
                        None,
                        Some(DVec3::from_array(*offset_mm)),
                        None,
                    ),
                    MateConstraint::Symmetric {
                        face_a,
                        face_b,
                        plane,
                    } => (face_a, face_b, None, None, Some(plane)),
                    MateConstraint::Fixed { .. } | MateConstraint::Width { .. } => continue,
                };

                let idx_a = match id_to_idx.get(&ref_a.component) {
                    Some(&i) => i,
                    None => continue,
                };
                let idx_b = match id_to_idx.get(&ref_b.component) {
                    Some(&i) => i,
                    None => continue,
                };
                if !active[idx_a] || !active[idx_b] {
                    continue;
                }

                // Orientation-only mates are handled by the orientation pass.
                if target_dist.is_none() && target_offset.is_none() && mirror_plane.is_none() {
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

                // A symmetric mate's target is the mirror of A about the
                // plane, recomputed every iteration because A may move.
                let target_offset = match mirror_plane {
                    Some(plane) => {
                        let plane_index = match id_to_idx.get(&plane.component) {
                            Some(&i) => i,
                            None => continue,
                        };
                        let plane_point = DVec3::new(
                            self.components[plane_index].transform[3][0],
                            self.components[plane_index].transform[3][1],
                            self.components[plane_index].transform[3][2],
                        );
                        let Some(normal) = self.world_normal(&id_to_idx, plane) else {
                            continue;
                        };
                        let mirrored = pos_a - normal * (2.0 * (pos_a - plane_point).dot(normal));
                        Some(mirrored - pos_a)
                    }
                    None => target_offset,
                };

                let delta = pos_b - pos_a;
                let (residual, correction) = match (target_dist, target_offset) {
                    (Some(target), _) => {
                        let current_dist = delta.length();
                        let direction = if current_dist > 1e-10 {
                            delta.normalize()
                        } else {
                            DVec3::X // Arbitrary direction when coincident.
                        };
                        (
                            (current_dist - target).abs(),
                            direction * (current_dist - target) * 0.5,
                        )
                    }
                    (_, Some(offset)) => {
                        let error = delta - offset;
                        (error.length(), error * 0.5)
                    }
                    _ => unreachable!("orientation-only mates were skipped above"),
                };
                max_residual = max_residual.max(residual);

                if residual < tolerance_mm {
                    continue;
                }

                if !anchored[idx_a] && !anchored[idx_b] {
                    // Both movable: split correction. Members of one rigid
                    // body receive both halves and cancel - the mate is
                    // impossible and stays reported, never faked.
                    translate_body(&mut self.components, &bodies, idx_a, correction);
                    translate_body(&mut self.components, &bodies, idx_b, -correction);
                } else if anchored[idx_a] {
                    // A is fixed: move B fully.
                    translate_body(&mut self.components, &bodies, idx_b, -correction * 2.0);
                } else {
                    // B is fixed: move A fully.
                    translate_body(&mut self.components, &bodies, idx_a, correction * 2.0);
                }
            }

            // Orientation rows. A rotation is applied only to a component the
            // solver may move; the residual is measured after every correction
            // like the positional rows, so a later constraint cannot silently
            // undo an earlier one.
            for constraint in &self.constraints {
                let (face_a, face_b, target_angle) = match constraint {
                    MateConstraint::Parallel { face_a, face_b }
                    | MateConstraint::Concentric { face_a, face_b } => {
                        // 0 means "parallel"; the closest of 0/Ï€ is chosen from
                        // the current dot product below.
                        (face_a, face_b, None)
                    }
                    MateConstraint::Perpendicular { face_a, face_b } => {
                        (face_a, face_b, Some(std::f64::consts::FRAC_PI_2))
                    }
                    MateConstraint::Angle {
                        face_a,
                        face_b,
                        angle_rad,
                    } => (face_a, face_b, Some(*angle_rad)),
                    MateConstraint::Coincident { .. }
                    | MateConstraint::Distance { .. }
                    | MateConstraint::Lock { .. }
                    | MateConstraint::Symmetric { .. }
                    | MateConstraint::Width { .. }
                    | MateConstraint::Fixed { .. } => continue,
                };

                let idx_a = match id_to_idx.get(&face_a.component) {
                    Some(&i) => i,
                    None => continue,
                };
                let idx_b = match id_to_idx.get(&face_b.component) {
                    Some(&i) => i,
                    None => continue,
                };
                if !active[idx_a] || !active[idx_b] {
                    continue;
                }
                let (Some(n_a_local), Some(n_b_local)) =
                    (face_a.unit_normal(), face_b.unit_normal())
                else {
                    // Cannot impose a direction we were never given.
                    continue;
                };

                let n_a = normalize(rotate_vector(&self.components[idx_a].transform, n_a_local));
                let n_b = normalize(rotate_vector(&self.components[idx_b].transform, n_b_local));
                let dot = n_a.dot(n_b).clamp(-1.0, 1.0);
                let current = dot.acos();
                let target = target_angle.unwrap_or(if dot >= 0.0 {
                    0.0
                } else {
                    std::f64::consts::PI
                });
                // Take the short way around: an error of 350Â° is really -10Â°,
                // and applying the long arc would flip the part a full turn.
                let error = (current - target + std::f64::consts::PI)
                    .rem_euclid(std::f64::consts::TAU)
                    - std::f64::consts::PI;
                let residual = error.abs();
                max_rotational_residual = max_rotational_residual.max(residual);
                if residual < tolerance_rad {
                    continue;
                }

                // Rotate `n_b` toward `n_a` (sign follows the error). When the
                // vectors are collinear the axis is arbitrary but any
                // perpendicular works; pick the world axis least aligned.
                let axis = if n_a.cross(n_b).length() > 1e-9 {
                    normalize(n_a.cross(n_b))
                } else {
                    let candidate = if n_b.x.abs() < 0.9 {
                        DVec3::X
                    } else {
                        DVec3::Y
                    };
                    normalize(n_b.cross(candidate))
                };
                let rot = DMat3::from_axis_angle(axis, error);

                if !anchored[idx_a] && !anchored[idx_b] {
                    let half = DMat3::from_axis_angle(axis, error * 0.5);
                    rotate_body(&mut self.components, &bodies, idx_a, half);
                    rotate_body(
                        &mut self.components,
                        &bodies,
                        idx_b,
                        DMat3::from_axis_angle(axis, -error * 0.5),
                    );
                } else if anchored[idx_a] {
                    // Turn b toward a: the negative angle closes the gap.
                    rotate_body(
                        &mut self.components,
                        &bodies,
                        idx_b,
                        DMat3::from_axis_angle(axis, -error),
                    );
                } else {
                    // Turn a toward b (the positive direction of `axis`).
                    rotate_body(&mut self.components, &bodies, idx_a, rot);
                }
            }

            // Simultaneous refinement: resolves coupled orientation mates and
            // the degenerate aligned-normal case the sequential pass cannot see.
            let refined =
                self.refine_orientation(&bodies, &id_to_idx, &anchored, &active, tolerance_rad);
            max_rotational_residual = max_rotational_residual.max(refined);

            residual_history
                .push((max_residual / tolerance_mm).max(max_rotational_residual / tolerance_rad));

            if max_residual < tolerance_mm && max_rotational_residual < tolerance_rad {
                break;
            }
        }

        // Constraints this solver cannot enforce are reported, never silently
        // counted as satisfied: an orientation mate without face normals cannot
        // be imposed, so it is named instead of being treated as pinned. The
        // acceptance criterion for ASM-004 ("DOF reported") is only meaningful
        // if this is stated.
        let mut unsupported: Vec<String> = Vec::new();
        for constraint in &self.constraints {
            let (kind, face_a, face_b) = match constraint {
                MateConstraint::Parallel { face_a, face_b } => ("parallel", face_a, face_b),
                MateConstraint::Perpendicular { face_a, face_b } => {
                    ("perpendicular", face_a, face_b)
                }
                MateConstraint::Angle { face_a, face_b, .. } => ("angle", face_a, face_b),
                MateConstraint::Concentric { face_a, face_b } => ("concentric", face_a, face_b),
                MateConstraint::Coincident { .. }
                | MateConstraint::Distance { .. }
                | MateConstraint::Lock { .. }
                | MateConstraint::Symmetric { .. }
                | MateConstraint::Width { .. }
                | MateConstraint::Fixed { .. } => continue,
            };
            if !self.is_active(&id_to_idx, &face_a.component)
                || !self.is_active(&id_to_idx, &face_b.component)
            {
                continue;
            }
            // A normal-carrying orientation mate was enforced; only one we
            // could not impose is reported.
            let enforceable = face_a.unit_normal().is_some() && face_b.unit_normal().is_some();
            if !enforceable && !unsupported.iter().any(|u| u == kind) {
                unsupported.push(kind.to_string());
            }
        }

        let (pos_rows, dim) = self.positional_rows();
        let rank_all = if dim == 0 {
            0
        } else {
            matrix_rank(pos_rows.clone(), dim)
        };
        let redundant_rows = pos_rows.len().saturating_sub(rank_all);
        let dof = dim.saturating_sub(rank_all);
        let rotational_dof = self.rotational_dof();

        let residuals = self.constraint_residuals(&id_to_idx);
        let conflicted_constraints: Vec<usize> = residuals
            .iter()
            .enumerate()
            .filter_map(|(index, residual)| {
                let residual = (*residual)?;
                let tolerance = if Self::is_orientation(&self.constraints[index]) {
                    tolerance_rad
                } else {
                    tolerance_mm
                };
                (residual > tolerance).then_some(index)
            })
            .collect();

        let converged = max_residual < tolerance_mm && max_rotational_residual < tolerance_rad;
        let state = if !unsupported.is_empty()
            || !max_residual.is_finite()
            || !max_rotational_residual.is_finite()
        {
            AssemblySolveState::Indeterminate
        } else if converged {
            if dof == 0 && rotational_dof == 0 {
                AssemblySolveState::FullyConstrained
            } else {
                AssemblySolveState::UnderConstrained {
                    dof: dof + rotational_dof,
                }
            }
        } else if redundant_rows > 0 {
            // Structurally more rows than independent equations: the failure
            // has an overspecification cause (duplicate or dependent mates).
            AssemblySolveState::OverConstrained
        } else {
            let stalled = residual_history.len() >= 3 && {
                let n = residual_history.len();
                residual_history[n - 1] >= 0.95 * residual_history[n - 3]
            };
            if stalled {
                AssemblySolveState::Conflicting
            } else {
                AssemblySolveState::NonConverged
            }
        };

        SolveResult {
            converged,
            iterations,
            max_residual_mm: max_residual,
            max_rotational_residual_rad: max_rotational_residual,
            dof,
            rotational_dof,
            unsupported,
            state,
            conflicted_constraints,
            redundant_rows,
        }
    }

    /// First-order conflict set for a failed solve: every constraint whose
    /// removal lets the rest of the assembly converge. Empty when the assembly
    /// converges as-is. This is a diagnostic (one trial solve per constraint),
    /// not part of the hot solve path, and it complements
    /// [`SolveResult::conflicted_constraints`], which only lists what is
    /// violated at the final placement - a Gauss-Seidel pass always satisfies
    /// the mate it applied last, so that list alone can miss a conflicting pair.
    pub fn conflict_set(&self, max_iterations: usize, tolerance_mm: f64) -> Vec<usize> {
        let mut probe = self.clone();
        if probe.solve(max_iterations, tolerance_mm).converged {
            return Vec::new();
        }
        let mut out = Vec::new();
        for index in 0..self.constraints.len() {
            let mut trial = self.clone();
            trial.constraints.remove(index);
            if trial.solve(max_iterations, tolerance_mm).converged {
                out.push(index);
            }
        }
        out
    }

    fn is_orientation(constraint: &MateConstraint) -> bool {
        matches!(
            constraint,
            MateConstraint::Parallel { .. }
                | MateConstraint::Perpendicular { .. }
                | MateConstraint::Angle { .. }
                | MateConstraint::Concentric { .. }
        )
    }

    /// Signed short-way angular error per enforceable orientation mate, with
    /// the constraint's index. `None` mates (missing normals/components) are
    /// absent, exactly like the solver skips them.
    fn orientation_residual_vector(
        &self,
        id_to_idx: &HashMap<ComponentId, usize>,
    ) -> Vec<(usize, f64)> {
        self.constraints
            .iter()
            .enumerate()
            .filter_map(|(index, constraint)| {
                let (face_a, face_b, target_from_dot) = match constraint {
                    MateConstraint::Parallel { face_a, face_b }
                    | MateConstraint::Concentric { face_a, face_b } => (face_a, face_b, true),
                    MateConstraint::Perpendicular { face_a, face_b } => (face_a, face_b, false),
                    MateConstraint::Angle { face_a, face_b, .. } => (face_a, face_b, false),
                    _ => return None,
                };
                let angle = self.world_normal_angle(id_to_idx, face_a, face_b)?;
                let target = match constraint {
                    MateConstraint::Perpendicular { .. } => std::f64::consts::FRAC_PI_2,
                    MateConstraint::Angle { angle_rad, .. } => *angle_rad,
                    _ if target_from_dot => {
                        if angle <= std::f64::consts::FRAC_PI_2 {
                            0.0
                        } else {
                            std::f64::consts::PI
                        }
                    }
                    _ => 0.0,
                };
                Some((index, Self::short_way(angle - target)))
            })
            .collect()
    }

    /// Simultaneous damped least-squares refinement of the orientation rows.
    ///
    /// The Jacobian is numerical (forward differences of the angular error
    /// under a small rotation about each world axis), which keeps the solver
    /// correct at configurations where the analytic `n_a x n_b` gradient
    /// vanishes - aligned normals are exactly the case a sequential pass
    /// cannot see. The step comes from the damped normal equations and is
    /// clamped to 0.5 rad per iteration.
    fn refine_orientation(
        &mut self,
        bodies: &RigidBodies,
        id_to_idx: &HashMap<ComponentId, usize>,
        anchored: &[bool],
        active: &[bool],
        tolerance_rad: f64,
    ) -> f64 {
        const EPS: f64 = 1e-5;
        const MAX_ITERS: usize = 30;
        // One column set per free RIGID BODY, restricted to bodies that appear
        // in some enforceable orientation mate: any other column is identically
        // zero, and pricing it would make the refinement quadratic in a
        // assembly whose mates are mostly positional.
        let mut involved = vec![false; self.components.len()];
        for constraint in &self.constraints {
            let (face_a, face_b) = match constraint {
                MateConstraint::Parallel { face_a, face_b }
                | MateConstraint::Concentric { face_a, face_b }
                | MateConstraint::Perpendicular { face_a, face_b }
                | MateConstraint::Angle { face_a, face_b, .. } => (face_a, face_b),
                _ => continue,
            };
            if face_a.unit_normal().is_none() || face_b.unit_normal().is_none() {
                continue;
            }
            for face in [face_a, face_b] {
                if let Some(&i) = id_to_idx.get(&face.component) {
                    involved[i] = true;
                }
            }
        }
        let free: Vec<usize> = (0..self.components.len())
            .filter(|&i| !anchored[i] && active[i] && involved[i] && bodies.representative(i) == i)
            .collect();
        if free.is_empty() {
            return 0.0;
        }
        let axes = [DVec3::X, DVec3::Y, DVec3::Z];
        let mut best = f64::MAX;
        let mut stalled = 0usize;
        for _ in 0..MAX_ITERS {
            let residuals = self.orientation_residual_vector(id_to_idx);
            let max_residual = residuals
                .iter()
                .map(|(_, r)| r.abs())
                .fold(0.0_f64, f64::max);
            if residuals.is_empty() || max_residual < tolerance_rad {
                break;
            }
            // Stop when the least-squares step no longer improves: a
            // conflicting set has no solution and must not spin here.
            if max_residual > best * 0.99 {
                stalled += 1;
                if stalled >= 3 {
                    break;
                }
            } else {
                stalled = 0;
                best = max_residual;
            }
            let columns = free.len() * 3;
            let rows = residuals.len();
            let mut jacobian = vec![vec![0.0_f64; columns]; rows];
            for (col, &component) in free.iter().enumerate() {
                for (axis, &basis) in axes.iter().enumerate() {
                    let members = bodies.members(component);
                    let saved: Vec<[[f64; 4]; 4]> = members
                        .iter()
                        .map(|&m| self.components[m].transform)
                        .collect();
                    rotate_body(
                        &mut self.components,
                        bodies,
                        component,
                        DMat3::from_axis_angle(basis, EPS),
                    );
                    let perturbed = self.orientation_residual_vector(id_to_idx);
                    for (k, &m) in members.iter().enumerate() {
                        self.components[m].transform = saved[k];
                    }
                    for (row, (index, _)) in residuals.iter().enumerate() {
                        if let Some((_, value)) = perturbed.iter().find(|(i, _)| i == index) {
                            jacobian[row][col * 3 + axis] = (value - residuals[row].1) / EPS;
                        }
                    }
                }
            }
            // Damped normal equations: (J^T J + lambda I) delta = -J^T r.
            let mut normal = vec![vec![0.0_f64; columns]; columns];
            let mut gradient = vec![0.0_f64; columns];
            for row in 0..rows {
                let residual = residuals[row].1;
                for i in 0..columns {
                    gradient[i] -= jacobian[row][i] * residual;
                    for j in 0..columns {
                        normal[i][j] += jacobian[row][i] * jacobian[row][j];
                    }
                }
            }
            let trace: f64 = (0..columns).map(|i| normal[i][i]).sum();
            let damping = 1e-6 * (1.0 + trace);
            for (i, row) in normal.iter_mut().enumerate() {
                row[i] += damping;
            }
            let Some(delta) = solve_linear_system(normal, gradient) else {
                break;
            };
            let mut largest_step = 0.0_f64;
            for (col, &component) in free.iter().enumerate() {
                let omega = DVec3::new(delta[col * 3], delta[col * 3 + 1], delta[col * 3 + 2]);
                let angle = omega.length();
                if angle > 1e-12 {
                    let clamped = angle.min(0.5);
                    rotate_body(
                        &mut self.components,
                        bodies,
                        component,
                        DMat3::from_axis_angle(omega / angle, clamped),
                    );
                    largest_step = largest_step.max(clamped);
                }
            }
            if largest_step < 1e-9 {
                break;
            }
        }
        self.orientation_residual_vector(id_to_idx)
            .iter()
            .map(|(_, r)| r.abs())
            .fold(0.0_f64, f64::max)
    }

    /// Component id -> index for one solve.
    ///
    /// Built once and threaded through the hot paths (normals, residuals,
    /// rows): resolving an id by scanning the component list per mate made the
    /// solve quadratic in assembly size.
    fn component_index(&self) -> HashMap<ComponentId, usize> {
        self.components
            .iter()
            .enumerate()
            .map(|(i, c)| (c.id.clone(), i))
            .collect()
    }

    /// World-space unit normal of a face, or `None` when the face has no
    /// normal or the component is absent.
    fn world_normal(
        &self,
        id_to_idx: &HashMap<ComponentId, usize>,
        face: &FaceRef,
    ) -> Option<DVec3> {
        let &index = id_to_idx.get(&face.component)?;
        Some(normalize(rotate_vector(
            &self.components[index].transform,
            face.unit_normal()?,
        )))
    }

    /// Angle between two faces' world normals, or `None` when either normal or
    /// component is absent.
    fn world_normal_angle(
        &self,
        id_to_idx: &HashMap<ComponentId, usize>,
        a: &FaceRef,
        b: &FaceRef,
    ) -> Option<f64> {
        let normal_a = self.world_normal(id_to_idx, a)?;
        let normal_b = self.world_normal(id_to_idx, b)?;
        Some(normal_a.dot(normal_b).clamp(-1.0, 1.0).acos())
    }

    /// Shortest signed angular difference, matching the solver's own
    /// short-way correction.
    fn short_way(error: f64) -> f64 {
        (error + std::f64::consts::PI).rem_euclid(std::f64::consts::TAU) - std::f64::consts::PI
    }

    /// Residual of every constraint at the final placement, in its own unit
    /// (mm for positional mates, rad for orientation mates). `None` when the
    /// constraint cannot be evaluated (missing component or face normal) -
    /// exactly the conditions under which the solver skips it.
    fn constraint_residuals(&self, id_to_idx: &HashMap<ComponentId, usize>) -> Vec<Option<f64>> {
        let position = |id: &ComponentId| {
            id_to_idx
                .get(id)
                .map(|&i| component_origin(&self.components, i))
        };
        self.constraints
            .iter()
            .map(|constraint| {
                if !constraint
                    .component_ids()
                    .iter()
                    .all(|id| self.is_active(id_to_idx, id))
                {
                    return None;
                }
                match constraint {
                    MateConstraint::Coincident { face_a, face_b } => {
                        let (a, b) = (position(&face_a.component)?, position(&face_b.component)?);
                        Some((b - a).length())
                    }
                    MateConstraint::Distance {
                        face_a,
                        face_b,
                        distance_mm,
                    } => {
                        let (a, b) = (position(&face_a.component)?, position(&face_b.component)?);
                        Some(((b - a).length() - distance_mm).abs())
                    }
                    MateConstraint::Parallel { face_a, face_b } => {
                        let angle = self.world_normal_angle(id_to_idx, face_a, face_b)?;
                        let dot = angle.cos();
                        let target = if dot >= 0.0 {
                            0.0
                        } else {
                            std::f64::consts::PI
                        };
                        Some(Self::short_way(angle - target).abs())
                    }
                    MateConstraint::Perpendicular { face_a, face_b } => {
                        let angle = self.world_normal_angle(id_to_idx, face_a, face_b)?;
                        Some(Self::short_way(angle - std::f64::consts::FRAC_PI_2).abs())
                    }
                    MateConstraint::Angle {
                        face_a,
                        face_b,
                        angle_rad,
                    } => {
                        let angle = self.world_normal_angle(id_to_idx, face_a, face_b)?;
                        Some(Self::short_way(angle - angle_rad).abs())
                    }
                    MateConstraint::Concentric { face_a, face_b } => {
                        let angle = self.world_normal_angle(id_to_idx, face_a, face_b)?;
                        let dot = angle.cos();
                        let target = if dot >= 0.0 {
                            0.0
                        } else {
                            std::f64::consts::PI
                        };
                        Some(Self::short_way(angle - target).abs())
                    }
                    MateConstraint::Lock {
                        face_a,
                        face_b,
                        offset_mm,
                    } => {
                        let (a, b) = (position(&face_a.component)?, position(&face_b.component)?);
                        Some(((b - a) - DVec3::from_array(*offset_mm)).length())
                    }
                    MateConstraint::Symmetric {
                        face_a,
                        face_b,
                        plane,
                    } => {
                        let (a, b) = (position(&face_a.component)?, position(&face_b.component)?);
                        let point = position(&plane.component)?;
                        let normal = self.world_normal(id_to_idx, plane)?;
                        let mirrored = a - normal * (2.0 * (a - point).dot(normal));
                        Some((b - mirrored).length())
                    }
                    MateConstraint::Width {
                        tab_a,
                        tab_b,
                        center,
                    } => {
                        let (a, b, c) = (
                            position(&tab_a.component)?,
                            position(&tab_b.component)?,
                            position(&center.component)?,
                        );
                        let axis = b - a;
                        if axis.length() <= 1e-12 {
                            None
                        } else {
                            Some((c - (a + b) * 0.5).dot(axis.normalize()).abs())
                        }
                    }
                    MateConstraint::Fixed { .. } => None,
                }
            })
            .collect()
    }

    /// Translational degrees of freedom the positional solver can still move.
    ///
    /// Three per free (non-`fixed`) component, minus the rank of the scalar
    /// constraint rows the solver actually enforces. Only `Coincident` and
    /// `Distance` contribute rows here; orientation mates appear in
    /// [`SolveResult::unsupported`] instead of being counted as pinned.
    pub fn positional_dof(&self) -> usize {
        let (rows, dim) = self.positional_rows();
        if dim == 0 {
            return 0;
        }
        dim.saturating_sub(matrix_rank(rows, dim))
    }

    /// Positional constraint rows over the free components' translation
    /// columns, plus the column count. Shared by [`Self::positional_dof`] and
    /// the solve taxonomy so the DOF count and the rank evidence cannot drift.
    /// Whether the component exists and is not suppressed.
    fn is_active(&self, id_to_idx: &HashMap<ComponentId, usize>, id: &ComponentId) -> bool {
        id_to_idx
            .get(id)
            .is_some_and(|&i| !self.components[i].suppressed)
    }

    /// Origin of component `index` in assembly coordinates.
    fn component_position(&self, index: usize) -> DVec3 {
        DVec3::new(
            self.components[index].transform[3][0],
            self.components[index].transform[3][1],
            self.components[index].transform[3][2],
        )
    }

    /// Whether a component is anchored: its own `fixed` flag, or a `Fixed`
    /// mate naming it. One definition shared by the solver and the DOF rank.
    fn is_anchored(&self, index: usize) -> bool {
        let instance = &self.components[index];
        instance.fixed
            || self.constraints.iter().any(|constraint| {
                matches!(constraint, MateConstraint::Fixed { component } if *component == instance.id)
            })
    }

    /// Anchored flags with rigid-body propagation: one fixed member anchors its
    /// whole body (a rigid body cannot half-move), so every downstream check
    /// keeps reading a single per-component array.
    fn anchored_flags(&self, bodies: &RigidBodies) -> Vec<bool> {
        let mut anchored: Vec<bool> = (0..self.components.len())
            .map(|i| self.is_anchored(i))
            .collect();
        for group in &bodies.groups {
            let group_anchored = group
                .iter()
                .any(|&m| anchored[m] && !self.components[m].suppressed);
            if group_anchored {
                for &m in group {
                    if !self.components[m].suppressed {
                        anchored[m] = true;
                    }
                }
            }
        }
        anchored
    }

    /// Free DOF columns: one 3-column block per free RIGID BODY (members of a
    /// rigid group share their motion), and a component -> column map.
    ///
    /// Returns the column count and the map. A component that is anchored,
    /// suppressed, or a non-representative member of a body maps to the same
    /// column as its body.
    fn free_body_columns(
        &self,
        bodies: &RigidBodies,
        anchored: &[bool],
    ) -> (usize, Vec<Option<usize>>) {
        let mut col_of = vec![None; self.components.len()];
        let mut count = 0;
        for body in &bodies.groups {
            // Singleton groups are lone components - handled below, once.
            if body.len() < 2 {
                continue;
            }
            let movable: Vec<usize> = body
                .iter()
                .copied()
                .filter(|&m| !anchored[m] && !self.components[m].suppressed)
                .collect();
            if movable.is_empty() {
                continue;
            }
            for m in movable {
                col_of[m] = Some(count);
            }
            count += 1;
        }
        for i in 0..self.components.len() {
            if bodies.body_of[i].is_none() && !anchored[i] && !self.components[i].suppressed {
                col_of[i] = Some(count);
                count += 1;
            }
        }
        (count * 3, col_of)
    }

    fn positional_rows(&self) -> (Vec<SparseRow>, usize) {
        let bodies = RigidBodies::of(self);
        let anchored = self.anchored_flags(&bodies);
        let id_to_idx = self.component_index();
        let (dim, col_of) = self.free_body_columns(&bodies, &anchored);
        if dim == 0 {
            return (Vec::new(), 0);
        }
        let column = |idx: usize| col_of[idx];

        let mut rows: Vec<SparseRow> = Vec::new();
        for constraint in &self.constraints {
            if !constraint
                .component_ids()
                .iter()
                .all(|id| self.is_active(&id_to_idx, id))
            {
                continue;
            }
            // A Lock pins all three translation axes between the pair, so it
            // contributes three scalar rows (one per axis).
            if let MateConstraint::Lock { face_a, face_b, .. } = constraint {
                let (Some(idx_a), Some(idx_b)) = (
                    id_to_idx.get(&face_a.component).copied(),
                    id_to_idx.get(&face_b.component).copied(),
                ) else {
                    continue;
                };
                // Members of one rigid body cannot move relative to each other:
                // the mate is frozen, not an overspecification.
                if bodies.same_body(idx_a, idx_b) {
                    continue;
                }
                for axis in 0..3 {
                    let mut row = SparseRow::new();
                    if let Some(col) = column(idx_a) {
                        push_coeff(&mut row, col, axis, 1.0);
                    }
                    if let Some(col) = column(idx_b) {
                        push_coeff(&mut row, col, axis, -1.0);
                    }
                    if !row.is_empty() {
                        rows.push(row);
                    }
                }
                continue;
            }
            // A Symmetric mate constrains B to the mirror of A about a plane:
            // three scalar rows whose seed Jacobian is the mirror matrix
            // (I - 2nn^T) for the plane normal n.
            if let MateConstraint::Symmetric {
                face_a,
                face_b,
                plane,
            } = constraint
            {
                let Some(normal) = self.world_normal(&id_to_idx, plane) else {
                    continue;
                };
                let (Some(idx_a), Some(idx_b)) = (
                    id_to_idx.get(&face_a.component).copied(),
                    id_to_idx.get(&face_b.component).copied(),
                ) else {
                    continue;
                };
                if bodies.same_body(idx_a, idx_b) {
                    continue;
                }
                for axis in 0..3 {
                    let mut row = SparseRow::new();
                    if let Some(col) = column(idx_a) {
                        for k in 0..3 {
                            let delta = if axis == k { 1.0 } else { 0.0 };
                            push_coeff(&mut row, col, k, delta - 2.0 * normal[axis] * normal[k]);
                        }
                    }
                    if let Some(col) = column(idx_b) {
                        push_coeff(&mut row, col, axis, -1.0);
                    }
                    if !row.is_empty() {
                        rows.push(row);
                    }
                }
                continue;
            }
            // Width contributes one row: +d on the center, -d/2 on each tab.
            if let MateConstraint::Width {
                tab_a,
                tab_b,
                center,
            } = constraint
            {
                let (Some(ia), Some(ib), Some(ic)) = (
                    id_to_idx.get(&tab_a.component).copied(),
                    id_to_idx.get(&tab_b.component).copied(),
                    id_to_idx.get(&center.component).copied(),
                ) else {
                    continue;
                };
                // All three in one rigid body: the row cancels to zero, and a
                // zero row would read as overspecification instead of a frozen
                // internal mate.
                if bodies.same_body(ia, ib) && bodies.same_body(ib, ic) {
                    continue;
                }
                let axis = self.component_position(ib) - self.component_position(ia);
                if axis.length() > 1e-12 {
                    let direction = axis.normalize();
                    let mut row = SparseRow::new();
                    if let Some(col) = column(ic) {
                        for k in 0..3 {
                            push_coeff(&mut row, col, k, direction[k]);
                        }
                    }
                    for (idx, weight) in [(ia, -0.5), (ib, -0.5)] {
                        if let Some(col) = column(idx) {
                            for k in 0..3 {
                                push_coeff(&mut row, col, k, direction[k] * weight);
                            }
                        }
                    }
                    if !row.is_empty() {
                        rows.push(row);
                    }
                }
                continue;
            }
            let (face_a, face_b) = match constraint {
                MateConstraint::Coincident { face_a, face_b }
                | MateConstraint::Distance { face_a, face_b, .. } => (face_a, face_b),
                _ => continue,
            };
            let (Some(idx_a), Some(idx_b)) = (
                id_to_idx.get(&face_a.component).copied(),
                id_to_idx.get(&face_b.component).copied(),
            ) else {
                continue;
            };
            if bodies.same_body(idx_a, idx_b) {
                continue;
            }
            let mut row = SparseRow::new();
            if let Some(col) = column(idx_a) {
                for k in 0..3 {
                    push_coeff(&mut row, col, k, 1.0);
                }
            }
            if let Some(col) = column(idx_b) {
                for k in 0..3 {
                    push_coeff(&mut row, col, k, -1.0);
                }
            }
            if !row.is_empty() {
                rows.push(row);
            }
        }

        (rows, dim)
    }

    /// Orientation constraint rows over the free components' rotation columns
    /// (3 per component), plus the column count. One row per scalar angle mate
    /// at a non-singular configuration; two rows for a direction-aligned mate
    /// (parallel/concentric, and angle targets at 0 or Ï€) because aligning a
    /// direction removes two rotational DOF and leaves the spin.
    fn rotational_rows(&self) -> (Vec<SparseRow>, usize) {
        let bodies = RigidBodies::of(self);
        let anchored = self.anchored_flags(&bodies);
        let id_to_idx = self.component_index();
        let (dim, col_of) = self.free_body_columns(&bodies, &anchored);
        if dim == 0 {
            return (Vec::new(), 0);
        }
        let column = |idx: usize| col_of[idx];
        let mut rows: Vec<SparseRow> = Vec::new();
        for constraint in &self.constraints {
            if !constraint
                .component_ids()
                .iter()
                .all(|id| self.is_active(&id_to_idx, id))
            {
                continue;
            }
            let (face_a, face_b, two_sided) = match constraint {
                MateConstraint::Parallel { face_a, face_b }
                | MateConstraint::Concentric { face_a, face_b } => (face_a, face_b, true),
                MateConstraint::Perpendicular { face_a, face_b }
                | MateConstraint::Angle { face_a, face_b, .. } => (face_a, face_b, false),
                _ => continue,
            };
            let (Some(normal_a), Some(normal_b)) = (
                self.world_normal(&id_to_idx, face_a),
                self.world_normal(&id_to_idx, face_b),
            ) else {
                continue;
            };
            let idx_a = self
                .components
                .iter()
                .position(|c| c.id == face_a.component);
            let idx_b = self
                .components
                .iter()
                .position(|c| c.id == face_b.component);
            let (Some(idx_a), Some(idx_b)) = (idx_a, idx_b) else {
                continue;
            };
            // A rigid body cannot rotate relative to itself: frozen, not counted.
            if bodies.same_body(idx_a, idx_b) {
                continue;
            }
            let cross = normal_a.cross(normal_b);
            let directions: Vec<DVec3> = if cross.length() > 1e-9 {
                vec![cross.normalize()]
            } else if two_sided {
                // Aligned: the two rotational directions orthogonal to the axis.
                let helper = if normal_a.x.abs() < 0.9 {
                    DVec3::X
                } else {
                    DVec3::Y
                };
                let u = normal_a.cross(helper).normalize();
                let v = normal_a.cross(u).normalize();
                vec![u, v]
            } else {
                // A singular scalar target (angle 0 or Ï€): the first-order
                // gradient vanishes, so no row can be justified. Counting one
                // would overstate the constraint.
                Vec::new()
            };
            for direction in directions {
                let mut row = SparseRow::new();
                if let Some(col) = column(idx_a) {
                    for k in 0..3 {
                        push_coeff(&mut row, col, k, direction[k]);
                    }
                }
                if let Some(col) = column(idx_b) {
                    for k in 0..3 {
                        push_coeff(&mut row, col, k, -direction[k]);
                    }
                }
                if !row.is_empty() {
                    rows.push(row);
                }
            }
        }
        (rows, dim)
    }

    /// Rotational degrees of freedom the orientation rows leave free.
    pub fn rotational_dof(&self) -> usize {
        let (rows, dim) = self.rotational_rows();
        if dim == 0 {
            return 0;
        }
        dim.saturating_sub(matrix_rank(rows, dim))
    }

    /// Mass properties for the assembly, given each component's measured
    /// volume and local centre of mass (from the geometry kernel).
    ///
    /// Volume is always summed. Mass is only summed for components that carry a
    /// density â€” no density is invented, and the caller is told which components
    /// were missing one. The centre of mass is therefore only reported when at
    /// least one component has mass.
    pub fn mass_properties(
        &self,
        volumes: &HashMap<ComponentId, (f64, [f64; 3])>,
    ) -> MassPropertiesReport {
        let mut total_volume_mm3 = 0.0;
        let mut total_mass_kg = 0.0;
        let mut weighted = DVec3::ZERO;
        let mut weighted_points: Vec<(f64, DVec3)> = Vec::new();
        let mut components = Vec::new();
        let mut without_volume = Vec::new();
        let mut without_density = Vec::new();

        for component in &self.components {
            if component.suppressed {
                continue;
            }
            let Some(&(volume_mm3, local_center)) = volumes.get(&component.id) else {
                without_volume.push(component.id.clone());
                continue;
            };
            total_volume_mm3 += volume_mm3;
            let world_center = transform_point(&component.transform, local_center);
            let mass_kg = component
                .density_kg_m3
                .filter(|d| d.is_finite() && *d > 0.0)
                .map(|density| volume_mm3 * density / 1.0e9);
            if mass_kg.is_none() {
                without_density.push(component.id.clone());
            }
            if let Some(mass) = mass_kg {
                total_mass_kg += mass;
                weighted += world_center * mass;
                weighted_points.push((mass, world_center));
            }
            components.push(ComponentMass {
                component_id: component.id.clone(),
                volume_mm3,
                mass_kg,
                center_of_mass_mm: [world_center.x, world_center.y, world_center.z],
            });
        }

        let center_of_mass_mm = if total_mass_kg > 0.0 {
            let c = weighted / total_mass_kg;
            Some([c.x, c.y, c.z])
        } else {
            None
        };

        // Point-mass inertia about the centre of mass: m (|r|^2 I - r r^T).
        // Documented as an underestimate - the kernel exposes no per-body
        // second moments, so each body's own inertia is not claimed.
        let inertia_kg_mm2 = center_of_mass_mm.map(|com| {
            let com = DVec3::from_array(com);
            let mut tensor = [[0.0_f64; 3]; 3];
            for (mass, point) in &weighted_points {
                let r = *point - com;
                let r2 = r.length_squared();
                for (i, row) in tensor.iter_mut().enumerate() {
                    for (j, cell) in row.iter_mut().enumerate() {
                        let delta = if i == j { 1.0 } else { 0.0 };
                        *cell += mass * (delta * r2 - r[i] * r[j]);
                    }
                }
            }
            tensor
        });

        MassPropertiesReport {
            total_volume_mm3,
            total_mass_kg,
            center_of_mass_mm,
            components,
            components_without_volume: without_volume,
            components_without_density: without_density,
            inertia_kg_mm2,
        }
    }

    /// The mate graph: one node per component (with its mate degree) and one
    /// edge per constraint. Moves no geometry and invents no edges.
    pub fn mate_graph(&self) -> MateGraph {
        let mut nodes: Vec<MateGraphNode> = self
            .components
            .iter()
            .map(|c| MateGraphNode {
                component_id: c.id.clone(),
                name: c.name.clone(),
                fixed: c.fixed,
                mate_count: 0,
            })
            .collect();
        let mut edges = Vec::new();
        for (index, constraint) in self.constraints.iter().enumerate() {
            // A Fixed mate grounds one component; it is not a pairwise edge.
            if let MateConstraint::Fixed { component } = constraint {
                if let Some(node) = nodes.iter_mut().find(|n| n.component_id == *component) {
                    node.mate_count += 1;
                }
                continue;
            }
            let (kind, face_a, face_b) = match constraint {
                MateConstraint::Coincident { face_a, face_b } => ("Coincident", face_a, face_b),
                MateConstraint::Parallel { face_a, face_b } => ("Parallel", face_a, face_b),
                MateConstraint::Perpendicular { face_a, face_b } => {
                    ("Perpendicular", face_a, face_b)
                }
                MateConstraint::Distance { face_a, face_b, .. } => ("Distance", face_a, face_b),
                MateConstraint::Angle { face_a, face_b, .. } => ("Angle", face_a, face_b),
                MateConstraint::Lock { face_a, face_b, .. } => ("Lock", face_a, face_b),
                MateConstraint::Concentric { face_a, face_b } => ("Concentric", face_a, face_b),
                MateConstraint::Symmetric { face_a, face_b, .. } => ("Symmetric", face_a, face_b),
                MateConstraint::Width { tab_a, tab_b, .. } => ("Width", tab_a, tab_b),
                MateConstraint::Fixed { .. } => unreachable!("handled above"),
            };
            for node in &mut nodes {
                if node.component_id == face_a.component || node.component_id == face_b.component {
                    node.mate_count += 1;
                }
            }
            edges.push(MateGraphEdge {
                mate_index: index,
                kind: kind.to_string(),
                component_a: face_a.component.clone(),
                component_b: face_b.component.clone(),
            });
        }
        MateGraph { nodes, edges }
    }

    /// Kinematic motion study: drive one `Distance` or `Angle` mate through a
    /// range and solve at each step, recording every component position.
    ///
    /// The study runs on a clone, so the assembly document itself is untouched.
    /// A non-converging step is reported, never silently smoothed over.
    pub fn motion_study(
        &self,
        driver_index: usize,
        from: f64,
        to: f64,
        steps: usize,
        max_iterations: usize,
        tolerance_mm: f64,
    ) -> Result<MotionStudyResult, String> {
        if steps == 0 || steps > 1000 {
            return Err("steps must be between 1 and 1000".into());
        }
        let driver = self
            .constraints
            .get(driver_index)
            .ok_or_else(|| format!("mate index {driver_index} is out of range"))?;
        let kind = match driver {
            MateConstraint::Distance { .. } => "Distance".to_string(),
            MateConstraint::Angle { .. } => "Angle".to_string(),
            _ => return Err("motion study driver must be a Distance or Angle mate".to_string()),
        };
        if !from.is_finite() || !to.is_finite() {
            return Err("motion-study range must be finite".into());
        }

        let mut samples = Vec::with_capacity(steps + 1);
        let mut all_converged = true;
        for step in 0..=steps {
            let value = if steps == 0 {
                from
            } else {
                from + (to - from) * (step as f64 / steps as f64)
            };
            let mut trial = self.clone();
            match &mut trial.constraints[driver_index] {
                MateConstraint::Distance { distance_mm, .. } => *distance_mm = value,
                MateConstraint::Angle { angle_rad, .. } => *angle_rad = value,
                _ => unreachable!("driver kind checked above"),
            }
            let result = trial.solve(max_iterations, tolerance_mm);
            all_converged &= result.converged;
            samples.push(MotionSample {
                value,
                converged: result.converged,
                max_residual_mm: result.max_residual_mm,
                positions: trial
                    .components
                    .iter()
                    .map(|c| {
                        let p = c.position();
                        (c.id.clone(), [p.x, p.y, p.z])
                    })
                    .collect(),
            });
        }

        Ok(MotionStudyResult {
            driver_index,
            kind,
            from,
            to,
            steps,
            all_converged,
            samples,
        })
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

/// Six-state solve verdict for an assembly - the same taxonomy the sketcher
/// uses (`FullyConstrained` / `UnderConstrained` / `OverConstrained` /
/// `Conflicting` / `NonConverged` / `Indeterminate`), applied to the assembly
/// solver's own formulation (translation rows + orientation rows over rigid
/// component placements).
///
/// The verdict never upgrades a failure: an assembly this solver cannot judge
/// is `Indeterminate`, one it could not reconcile is `Conflicting` or
/// `OverConstrained`, and `FullyConstrained` requires a converged solve with
/// zero remaining translational DOF.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AssemblySolveState {
    /// Converged, no translational and no rotational DOF left. Redundant rows,
    /// if any, travel as [`SolveResult::redundant_rows`] evidence rather than a
    /// worse verdict.
    FullyConstrained,
    /// Converged, but rows leave DOF to move. The carried count is the SUM of
    /// the translational (`SolveResult::dof`) and rotational
    /// (`SolveResult::rotational_dof`) freedoms.
    UnderConstrained { dof: usize },
    /// NOT converged and the constraint rows are linearly dependent: the set
    /// is structurally overspecified (more rows than independent equations),
    /// so the failure has an overspecification cause, not a target clash.
    OverConstrained,
    /// NOT converged, no redundant rows, and the residual had stalled: the
    /// mate targets themselves cannot all be satisfied (e.g. a triangle
    /// inequality violation).
    Conflicting,
    /// Iterations were exhausted while the residual was still improving. This
    /// is a property of the run, not of the mates - retrying with more
    /// iterations is meaningful.
    NonConverged,
    /// No mathematical verdict is possible: an orientation mate this solver
    /// cannot enforce was present (missing face normals), or a residual was
    /// non-finite. NO EVIDENCE is never FULLY CONSTRAINED.
    Indeterminate,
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
    /// Largest orientation residual in radians the solver corrected (0 when no
    /// orientation mate was enforceable or all were satisfied).
    #[serde(default)]
    pub max_rotational_residual_rad: f64,
    /// Remaining translational degrees of freedom (3 per free component minus
    /// the rank of the enforced positional rows).
    pub dof: usize,
    /// Constraint kinds present on the assembly that this solver does not
    /// enforce - e.g. `"angle"`. Empty means every constraint was applied.
    pub unsupported: Vec<String>,
    /// Six-state verdict derived from the residuals, the rank evidence and the
    /// residual history (see [`AssemblySolveState`]).
    #[serde(default = "default_solve_state")]
    pub state: AssemblySolveState,
    /// Rotational degrees of freedom: 3 per free component minus the rank of
    /// the orientation rows (2 per aligned direction mate, 1 per scalar angle
    /// mate at a non-singular configuration). The `dof` field above stays
    /// translational; `UnderConstrained { dof }` carries the SUM of both.
    /// Older serialized results predate this field and read as 0 - treat a
    /// deserialized result as history, not as a fresh verdict.
    #[serde(default)]
    pub rotational_dof: usize,
    /// Indices into [`AssemblyModel::constraints`] whose residual still
    /// exceeds tolerance after solving - the conflict set.
    #[serde(default)]
    pub conflicted_constraints: Vec<usize>,
    /// Linearly dependent positional rows (rows minus rank). Evidence of
    /// overspecification, not by itself a failure.
    #[serde(default)]
    pub redundant_rows: usize,
}

fn default_solve_state() -> AssemblySolveState {
    AssemblySolveState::Indeterminate
}

/// Per-component mass properties, with the density-derived mass optional.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ComponentMass {
    pub component_id: ComponentId,
    pub volume_mm3: f64,
    /// `None` when the component has no density; the volume is still counted.
    pub mass_kg: Option<f64>,
    /// Volume centroid in assembly coordinates (transform applied to the
    /// geometry kernel's local centre).
    pub center_of_mass_mm: [f64; 3],
}

/// Assembly-level mass properties report.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MassPropertiesReport {
    pub total_volume_mm3: f64,
    pub total_mass_kg: f64,
    /// `None` when no component carried a density (no mass to weight by).
    pub center_of_mass_mm: Option<[f64; 3]>,
    pub components: Vec<ComponentMass>,
    /// Components whose geometry volume was not supplied; they contribute
    /// nothing to the totals, and that omission is named rather than hidden.
    pub components_without_volume: Vec<ComponentId>,
    pub components_without_density: Vec<ComponentId>,
    /// Inertia tensor about the assembly centre of mass, in kg·mm², as a
    /// POINT-MASS assembly: each component contributes `m (|r|² I − r rᵀ)` at
    /// its centre of mass. Each body's own inertia about its centroid is NOT
    /// included because the kernel exposes no second moments - so this is a
    /// documented underestimate, never presented as the full tensor.
    /// `None` when no component carried a density.
    #[serde(default)]
    pub inertia_kg_mm2: Option<[[f64; 3]; 3]>,
}

/// A node in the mate graph.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MateGraphNode {
    pub component_id: ComponentId,
    pub name: String,
    pub fixed: bool,
    pub mate_count: usize,
}

/// An edge in the mate graph â€” one per constraint, indexed as stored.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MateGraphEdge {
    pub mate_index: usize,
    pub kind: String,
    pub component_a: ComponentId,
    pub component_b: ComponentId,
}

/// The assembly's constraint topology.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MateGraph {
    pub nodes: Vec<MateGraphNode>,
    pub edges: Vec<MateGraphEdge>,
}

/// One solved frame of a motion study.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MotionSample {
    pub value: f64,
    pub converged: bool,
    pub max_residual_mm: f64,
    pub positions: Vec<(ComponentId, [f64; 3])>,
}

/// Result of driving one mate through a range.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MotionStudyResult {
    pub driver_index: usize,
    pub kind: String,
    pub from: f64,
    pub to: f64,
    pub steps: usize,
    pub all_converged: bool,
    pub samples: Vec<MotionSample>,
}

/// One constraint row in sparse form: `(column, coefficient)` pairs sorted by
/// column. Assembly rows touch a handful of columns, so a dense row would
/// allocate O(components) per mate - gigabytes at the 10,000-part persistence
/// limit - while the rank only ever sees the nonzeros.
type SparseRow = Vec<(usize, f64)>;

/// Accumulate `weight` into `row[col * 3 + axis]`, keeping the row sorted.
fn push_coeff(row: &mut SparseRow, col: usize, axis: usize, weight: f64) {
    let key = col * 3 + axis;
    match row.binary_search_by_key(&key, |&(c, _)| c) {
        Ok(i) => row[i].1 += weight,
        Err(i) => row.insert(i, (key, weight)),
    }
}

/// Rank of a stack of sparse constraint rows, by Gaussian elimination.
///
/// Pivot search goes through a column -> rows index instead of scanning every
/// row per column, and elimination merges two sorted rows - so the cost tracks
/// the nonzeros touched, not `rows x cols`. Numerical policy matches the dense
/// version this replaced: a value is a pivot only when `|v| > EPS`.
fn matrix_rank(rows: Vec<SparseRow>, cols: usize) -> usize {
    const EPS: f64 = 1e-9;
    let mut rows = rows;
    let mut col_rows: Vec<Vec<usize>> = vec![Vec::new(); cols];
    for (r, row) in rows.iter().enumerate() {
        for &(c, v) in row {
            if v.abs() > EPS {
                col_rows[c].push(r);
            }
        }
    }
    let mut used = vec![false; rows.len()];
    let mut rank = 0;
    for col in 0..cols {
        let value_at = |rows: &[SparseRow], r: usize| -> Option<f64> {
            rows[r]
                .binary_search_by_key(&col, |&(c, _)| c)
                .ok()
                .map(|i| rows[r][i].1)
        };
        let pivot = col_rows[col]
            .iter()
            .copied()
            .find(|&r| !used[r] && value_at(&rows, r).is_some_and(|v| v.abs() > EPS));
        let Some(pivot) = pivot else { continue };
        used[pivot] = true;
        rank += 1;
        let pivot_value = value_at(&rows, pivot).unwrap_or(0.0);
        let pivot_row = rows[pivot].clone();
        // Forward elimination: only rows not yet used can become pivots, so
        // earlier pivot rows are left alone (the rank is unchanged and the
        // untouched rows keep their sparse structure). The candidate list is
        // cloned because elimination may append to `col_rows` itself.
        let candidates = col_rows[col].clone();
        for other in candidates {
            if other == pivot || used[other] {
                continue;
            }
            let Some(factor) = value_at(&rows, other).map(|v| v / pivot_value) else {
                continue;
            };
            if factor.abs() <= EPS {
                continue;
            }
            let target = &mut rows[other];
            let mut merged: SparseRow = Vec::with_capacity(target.len() + pivot_row.len());
            let (mut i, mut j) = (0, 0);
            while i < target.len() || j < pivot_row.len() {
                match (target.get(i), pivot_row.get(j)) {
                    (Some(&(tc, tv)), Some(&(pc, pv))) => {
                        if tc < pc {
                            merged.push((tc, tv));
                            i += 1;
                        } else if tc > pc {
                            merged.push((pc, -factor * pv));
                            col_rows[pc].push(other);
                            j += 1;
                        } else {
                            merged.push((tc, tv - factor * pv));
                            i += 1;
                            j += 1;
                        }
                    }
                    (Some(&(tc, tv)), None) => {
                        merged.push((tc, tv));
                        i += 1;
                    }
                    (None, Some(&(pc, pv))) => {
                        merged.push((pc, -factor * pv));
                        col_rows[pc].push(other);
                        j += 1;
                    }
                    (None, None) => unreachable!("loop condition"),
                }
            }
            *target = merged;
        }
    }
    rank
}

/// A pair of interfering components.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InterferencePair {
    pub component_a: ComponentId,
    pub component_b: ComponentId,
    /// Conservative overlap volume estimate in mmÂ³.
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

/// Rotate a local-frame direction into assembly space (rotation only).
fn rotate_vector(transform: &[[f64; 4]; 4], v: DVec3) -> DVec3 {
    DVec3::new(
        transform[0][0] * v.x + transform[0][1] * v.y + transform[0][2] * v.z,
        transform[1][0] * v.x + transform[1][1] * v.y + transform[1][2] * v.z,
        transform[2][0] * v.x + transform[2][1] * v.y + transform[2][2] * v.z,
    )
}

/// Solves `A x = b` by Gaussian elimination with partial pivoting. `None`
/// when the system is singular to working precision.
fn solve_linear_system(mut a: Vec<Vec<f64>>, mut b: Vec<f64>) -> Option<Vec<f64>> {
    let n = b.len();
    for col in 0..n {
        let pivot = (col..n).max_by(|&i, &j| {
            a[i][col]
                .abs()
                .partial_cmp(&a[j][col].abs())
                .unwrap_or(std::cmp::Ordering::Equal)
        })?;
        if a[pivot][col].abs() < 1e-12 {
            return None;
        }
        a.swap(col, pivot);
        b.swap(col, pivot);
        let pivot_row = a[col].clone();
        for row in (col + 1)..n {
            let factor = a[row][col] / pivot_row[col];
            if factor == 0.0 {
                continue;
            }
            for (cell, pivot_cell) in a[row][col..].iter_mut().zip(pivot_row[col..].iter()) {
                *cell -= factor * pivot_cell;
            }
            b[row] -= factor * b[col];
        }
    }
    let mut x = vec![0.0_f64; n];
    for row in (0..n).rev() {
        let mut sum = b[row];
        for k in (row + 1)..n {
            sum -= a[row][k] * x[k];
        }
        x[row] = sum / a[row][row];
    }
    Some(x)
}

fn normalize(v: DVec3) -> DVec3 {
    let len = v.length();
    if len.is_finite() && len > 1e-12 {
        v / len
    } else {
        DVec3::X
    }
}

/// Apply a row-vector 4Ã—4 transform to a point.
fn transform_point(transform: &[[f64; 4]; 4], p: [f64; 3]) -> DVec3 {
    DVec3::new(
        transform[0][0] * p[0] + transform[1][0] * p[1] + transform[2][0] * p[2] + transform[3][0],
        transform[0][1] * p[0] + transform[1][1] * p[1] + transform[2][1] * p[2] + transform[3][1],
        transform[0][2] * p[0] + transform[1][2] * p[1] + transform[2][2] * p[2] + transform[3][2],
    )
}

/// Rotate a component about its own origin, leaving its position untouched.
/// The 4Ã—4 transform is row-vector convention (translation in row 3), so
/// replacing the upper-left 3Ã—3 block with `rot * R` rotates the basis and
/// keeps the translation row.
fn rotate_component(component: &mut ComponentInstance, rot: DMat3) {
    let t = component.transform;
    let r = DMat3::from_cols(
        DVec3::new(t[0][0], t[1][0], t[2][0]),
        DVec3::new(t[0][1], t[1][1], t[2][1]),
        DVec3::new(t[0][2], t[1][2], t[2][2]),
    );
    let next = rot * r;
    component.transform[0][0] = next.x_axis.x;
    component.transform[1][0] = next.x_axis.y;
    component.transform[2][0] = next.x_axis.z;
    component.transform[0][1] = next.y_axis.x;
    component.transform[1][1] = next.y_axis.y;
    component.transform[2][1] = next.y_axis.z;
    component.transform[0][2] = next.z_axis.x;
    component.transform[1][2] = next.z_axis.y;
    component.transform[2][2] = next.z_axis.z;
}

/// Translate one component's placement by `delta`. A free function (rather than
/// a method) so the solver can call it while iterating an immutable borrow of
/// the constraint list - the same disjoint-field pattern the positional loop
/// already uses.
fn translate_component(components: &mut [ComponentInstance], index: usize, delta: DVec3) {
    components[index].transform[3][0] += delta.x;
    components[index].transform[3][1] += delta.y;
    components[index].transform[3][2] += delta.z;
}

/// Origin of a component in assembly coordinates (free-function form for the
/// rigid-body helpers, which cannot borrow the whole model).
fn component_origin(components: &[ComponentInstance], index: usize) -> DVec3 {
    DVec3::new(
        components[index].transform[3][0],
        components[index].transform[3][1],
        components[index].transform[3][2],
    )
}

/// The rigid-body partition of an assembly for one solve: which components
/// must move as one unit, and which body each component belongs to.
///
/// Membership follows the sub-assembly tree: a component under a rigid group
/// (at any depth, nested groups included) is part of that body. Flexible
/// groups contribute nothing, so an assembly with no rigid group behaves
/// exactly as before this type existed.
struct RigidBodies {
    /// Member indices of each rigid body (only bodies with 2+ members).
    groups: Vec<Vec<usize>>,
    /// Body index per component, `None` when the component moves alone.
    body_of: Vec<Option<usize>>,
}

impl RigidBodies {
    fn of(assembly: &AssemblyModel) -> Self {
        let n = assembly.components.len();
        let mut parent: Vec<usize> = (0..n).collect();
        fn find(parent: &mut [usize], x: usize) -> usize {
            let mut root = x;
            while parent[root] != root {
                root = parent[root];
            }
            let mut current = x;
            while parent[current] != current {
                let next = parent[current];
                parent[current] = root;
                current = next;
            }
            root
        }
        // Every component under a group, nested groups included.
        fn subtree(groups: &[SubAssembly], id: &str, out: &mut Vec<ComponentId>) {
            for group in groups.iter().filter(|g| g.id == id) {
                out.extend(group.component_ids.iter().cloned());
                let children: Vec<String> = groups
                    .iter()
                    .filter(|child| child.parent.as_deref() == Some(id))
                    .map(|child| child.id.clone())
                    .collect();
                for child in children {
                    subtree(groups, &child, out);
                }
            }
        }
        for group in assembly.sub_assemblies.iter().filter(|g| g.rigid) {
            let mut members = Vec::new();
            subtree(&assembly.sub_assemblies, &group.id, &mut members);
            let indices: Vec<usize> = members
                .iter()
                .filter_map(|id| assembly.components.iter().position(|c| c.id == *id))
                .collect();
            if let Some((&first, rest)) = indices.split_first() {
                for &i in rest {
                    let (ra, rb) = (find(&mut parent, first), find(&mut parent, i));
                    if ra != rb {
                        parent[ra.max(rb)] = ra.min(rb);
                    }
                }
            }
        }
        let mut groups: Vec<Vec<usize>> = Vec::new();
        let mut roots: Vec<usize> = Vec::new();
        let mut body_of = vec![None; n];
        for i in 0..n {
            let root = find(&mut parent, i);
            match roots.iter().position(|&r| r == root) {
                Some(body) => groups[body].push(i),
                None => {
                    roots.push(root);
                    groups.push(vec![i]);
                }
            }
        }
        // A single-member group is no body: it moves exactly like before.
        for (body, members) in groups.iter().enumerate() {
            if members.len() > 1 {
                for &m in members {
                    body_of[m] = Some(body);
                }
            }
        }
        RigidBodies { groups, body_of }
    }

    /// The component that stands for `index`'s body in the DOF columns.
    fn representative(&self, index: usize) -> usize {
        match self.body_of[index] {
            Some(body) => self.groups[body][0],
            None => index,
        }
    }

    /// Whether two components are welded into the same rigid body - a mate
    /// between them is internal and cannot be satisfied by moving either.
    fn same_body(&self, a: usize, b: usize) -> bool {
        self.body_of[a].is_some() && self.body_of[a] == self.body_of[b]
    }

    /// Every component that moves when `index` moves (its body, or itself).
    fn members(&self, index: usize) -> Vec<usize> {
        match self.body_of[index] {
            Some(body) => self.groups[body].clone(),
            None => vec![index],
        }
    }
}

/// Translate a component - or, for a member of a rigid body, the whole body -
/// by `delta`. Every member moves by the same delta, so the body's internal
/// placement is preserved exactly.
fn translate_body(
    components: &mut [ComponentInstance],
    bodies: &RigidBodies,
    index: usize,
    delta: DVec3,
) {
    for member in bodies.members(index) {
        translate_component(components, member, delta);
    }
}

/// Rotate a component - or its whole rigid body - by `rot`.
///
/// A body rotates about its origin centroid: every member's basis is rotated
/// by `rot` AND its origin orbits the pivot, which is what keeps the body
/// rigid. Rotating each member about its own origin (the single-component
/// behavior) would tear the body apart.
fn rotate_body(
    components: &mut [ComponentInstance],
    bodies: &RigidBodies,
    index: usize,
    rot: DMat3,
) {
    let Some(body) = bodies.body_of[index] else {
        rotate_component(&mut components[index], rot);
        return;
    };
    let members = &bodies.groups[body];
    let pivot = members
        .iter()
        .fold(DVec3::ZERO, |acc, &m| acc + component_origin(components, m))
        / members.len() as f64;
    for &m in members {
        let position = component_origin(components, m);
        rotate_component(&mut components[m], rot);
        let moved = pivot + rot * (position - pivot);
        components[m].transform[3][0] = moved.x;
        components[m].transform[3][1] = moved.y;
        components[m].transform[3][2] = moved.z;
    }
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

    fn mate_distance(a: &str, b: &str, distance_mm: f64) -> MateConstraint {
        MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new(a), 1),
            face_b: FaceRef::transient(ComponentId::new(b), 2),
            distance_mm,
        }
    }

    #[test]
    fn solve_taxonomy_fully_constrained_when_nothing_can_move() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        let result = asm.solve(10, 0.01);
        assert!(result.converged, "{result:?}");
        assert_eq!(result.state, AssemblySolveState::FullyConstrained);
        assert!(result.conflicted_constraints.is_empty());
    }

    #[test]
    fn solve_taxonomy_under_constrained_reports_the_remaining_dof() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.set_position(DVec3::new(50.0, 0.0, 0.0));
        asm.add_component(b);
        asm.add_constraint(mate_distance("a", "b", 10.0));
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        // 2 translational (one distance row over 3) + 3 rotational (no
        // orientation mate): the state carries the sum, the fields stay split.
        assert_eq!(result.rotational_dof, 3);
        assert_eq!(
            result.state,
            AssemblySolveState::UnderConstrained { dof: 5 }
        );
    }

    #[test]
    fn solve_taxonomy_over_constrained_when_the_failed_set_is_redundant() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.set_position(DVec3::new(50.0, 0.0, 0.0));
        asm.add_component(b);
        asm.add_constraint(mate_distance("a", "b", 10.0));
        asm.add_constraint(mate_distance("a", "b", 20.0));
        let result = asm.solve(200, 0.01);
        assert!(!result.converged, "{result:?}");
        assert_eq!(result.redundant_rows, 1);
        assert_eq!(result.state, AssemblySolveState::OverConstrained);
        // The final placement satisfies the mate applied last, so the residual
        // list alone names one side; the removal-based diagnostic names both.
        assert!(!result.conflicted_constraints.is_empty());
        assert_eq!(asm.conflict_set(200, 0.01), vec![0, 1]);
    }

    #[test]
    fn solve_taxonomy_conflicting_when_independent_targets_fight() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        let face_a = FaceRef::transient(ComponentId::new("a"), 1).with_normal([0.0, 0.0, 1.0]);
        let face_b = FaceRef::transient(ComponentId::new("b"), 2).with_normal([0.0, 0.0, 1.0]);
        asm.add_constraint(MateConstraint::Angle {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            angle_rad: 0.3,
        });
        asm.add_constraint(MateConstraint::Angle {
            face_a,
            face_b,
            angle_rad: 1.0,
        });
        let result = asm.solve(200, 0.01);
        assert!(!result.converged, "{result:?}");
        assert_eq!(result.redundant_rows, 0);
        assert_eq!(result.state, AssemblySolveState::Conflicting);
        assert!(!result.conflicted_constraints.is_empty());
        assert_eq!(asm.conflict_set(200, 0.01), vec![0, 1]);
    }

    #[test]
    fn solve_taxonomy_non_converged_when_iterations_run_out_while_improving() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(mate_distance("a", "b", 1000.0));
        let result = asm.solve(1, 0.01);
        assert!(!result.converged, "{result:?}");
        assert_eq!(result.state, AssemblySolveState::NonConverged);
    }

    #[test]
    fn solve_taxonomy_indeterminate_when_a_mate_cannot_be_enforced() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(mate_distance("a", "b", 10.0));
        asm.add_constraint(MateConstraint::Angle {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            angle_rad: std::f64::consts::FRAC_PI_2,
        });
        let result = asm.solve(200, 0.01);
        assert_eq!(result.state, AssemblySolveState::Indeterminate);
    }

    #[test]
    fn fixed_mate_grounds_a_component_and_removes_its_dof() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Fixed {
            component: ComponentId::new("b"),
        });
        let result = asm.solve(10, 0.01);
        assert!(result.converged, "{result:?}");
        assert_eq!(result.dof, 0);
        assert_eq!(result.state, AssemblySolveState::FullyConstrained);
    }

    #[test]
    fn lock_mate_pins_all_three_translations_to_the_offset() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Lock {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            offset_mm: [10.0, 5.0, 2.0],
        });
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        assert_eq!(result.dof, 0);
        // Lock pins translations only, so the spin stays free - and the verdict
        // must say so instead of claiming a fully constrained pair.
        assert_eq!(result.rotational_dof, 3);
        assert_eq!(
            result.state,
            AssemblySolveState::UnderConstrained { dof: 3 }
        );
        let b = asm
            .get_component(&ComponentId::new("b"))
            .expect("b survives");
        assert!(
            (b.position() - DVec3::new(10.0, 5.0, 2.0)).length() < 1e-6,
            "lock must place b at the offset, got {}",
            b.position()
        );
    }

    #[test]
    fn concentric_mate_aligns_face_normals() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Concentric {
            face_a: FaceRef::transient(ComponentId::new("a"), 1).with_normal([0.0, 0.0, 1.0]),
            face_b: FaceRef::transient(ComponentId::new("b"), 2).with_normal([1.0, 0.0, 0.0]),
        });
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        assert!(result.unsupported.is_empty(), "{result:?}");
        // The positional half is deliberately not enforced (3 translation DOF)
        // and the aligned direction leaves only the spin (1 rotational DOF).
        assert_eq!(result.rotational_dof, 1);
        assert_eq!(
            result.state,
            AssemblySolveState::UnderConstrained { dof: 4 }
        );
    }

    #[test]
    fn concentric_mate_without_normals_is_reported_unsupported() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Concentric {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });
        let result = asm.solve(200, 0.01);
        assert_eq!(result.unsupported, vec!["concentric".to_string()]);
        assert_eq!(result.state, AssemblySolveState::Indeterminate);
    }

    #[test]
    fn new_mate_variants_round_trip_through_serde() {
        let face = FaceRef::transient(ComponentId::new("a"), 1);
        let mates = vec![
            MateConstraint::Fixed {
                component: ComponentId::new("a"),
            },
            MateConstraint::Lock {
                face_a: face.clone(),
                face_b: FaceRef::transient(ComponentId::new("b"), 2),
                offset_mm: [1.0, 2.0, 3.0],
            },
            MateConstraint::Concentric {
                face_a: face.clone(),
                face_b: FaceRef::transient(ComponentId::new("b"), 2),
            },
            // Phase 1 additions: a plane-referencing mate (Symmetric) and a
            // three-face mate (Width) must survive persistence exactly like
            // the earlier variants - a lost plane or center would silently
            // re-solve the assembly differently after reopen.
            MateConstraint::Symmetric {
                face_a: face.clone(),
                face_b: FaceRef::transient(ComponentId::new("b"), 2),
                plane: FaceRef::transient(ComponentId::new("a"), 9),
            },
            MateConstraint::Width {
                tab_a: face,
                tab_b: FaceRef::transient(ComponentId::new("b"), 2),
                center: FaceRef::transient(ComponentId::new("b"), 3),
            },
        ];
        for mate in mates {
            let json = serde_json::to_string(&mate).expect("serializes");
            let back: MateConstraint = serde_json::from_str(&json).expect("deserializes");
            assert_eq!(
                json,
                serde_json::to_string(&back).expect("re-serializes"),
                "variant must survive a persistence round trip"
            );
        }
    }

    /// A rigid sub-assembly is ONE body: a mate to one member translates every
    /// member by the same delta (the internal offset survives exactly), and the
    /// DOF count is that of one body, not of its members.
    #[test]
    fn rigid_group_translates_as_one_body() {
        let mut asm = AssemblyModel::new();
        let mut base = ComponentInstance::new("base", "Base", "f0");
        base.fixed = true;
        asm.add_component(base);
        let mut b = ComponentInstance::new("b", "B", "f1");
        b.set_position(DVec3::new(5.0, 0.0, 0.0));
        asm.add_component(b);
        let mut c = ComponentInstance::new("c", "C", "f2");
        c.set_position(DVec3::new(15.0, 0.0, 0.0));
        asm.add_component(c);
        asm.add_sub_assembly("group", "Group", None).unwrap();
        asm.assign_component_to_group(&ComponentId::new("b"), "group")
            .unwrap();
        asm.assign_component_to_group(&ComponentId::new("c"), "group")
            .unwrap();
        assert!(asm.set_sub_assembly_rigid("group", true));
        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("base"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            distance_mm: 30.0,
        });

        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        let pb = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        let pc = asm
            .get_component(&ComponentId::new("c"))
            .unwrap()
            .position();
        assert!(
            (pb.length() - 30.0).abs() < 0.01,
            "the mated member must land 30 mm from the base, got {pb}"
        );
        assert!(
            ((pc - pb) - DVec3::new(10.0, 0.0, 0.0)).length() < 1e-9,
            "the group's internal offset must survive the solve exactly: b={pb}, c={pc}"
        );
        // ONE free body with one scalar row enforced: 3 - 1 = 2 DOF.
        assert_eq!(result.dof, 2, "{result:?}");
    }

    /// A mate between two members of the same rigid body cannot be satisfied by
    /// moving either - the body is welded. The solver must report it (failed
    /// solve, named in the conflict list) instead of claiming success, and it
    /// must not tear the body apart trying.
    #[test]
    fn rigid_group_internal_mate_is_reported_not_faked() {
        let mut asm = AssemblyModel::new();
        let mut b = ComponentInstance::new("b", "B", "f1");
        b.set_position(DVec3::ZERO);
        asm.add_component(b);
        let mut c = ComponentInstance::new("c", "C", "f2");
        c.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(c);
        asm.add_sub_assembly("group", "Group", None).unwrap();
        asm.assign_component_to_group(&ComponentId::new("b"), "group")
            .unwrap();
        asm.assign_component_to_group(&ComponentId::new("c"), "group")
            .unwrap();
        asm.set_sub_assembly_rigid("group", true);
        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("b"), 1),
            face_b: FaceRef::transient(ComponentId::new("c"), 2),
            distance_mm: 5.0,
        });

        let result = asm.solve(200, 0.01);
        assert!(!result.converged, "{result:?}");
        assert!(
            result.conflicted_constraints.contains(&0),
            "the unsatisfiable internal mate must be named: {result:?}"
        );
        let pb = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        let pc = asm
            .get_component(&ComponentId::new("c"))
            .unwrap()
            .position();
        assert!(
            ((pc - pb).length() - 10.0).abs() < 1e-9,
            "the body must stay rigid: b={pb}, c={pc}"
        );
    }

    /// Rotating one member of a rigid body rotates the whole body about its
    /// centroid - every member keeps its internal placement (a per-member
    /// rotation about each own origin would distort it).
    #[test]
    fn rigid_body_rotation_keeps_members_together() {
        let mut asm = AssemblyModel::new();
        let mut base = ComponentInstance::new("base", "Base", "f0");
        base.fixed = true;
        asm.add_component(base);
        let mut b = ComponentInstance::new("b", "B", "f1");
        b.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(b);
        let mut c = ComponentInstance::new("c", "C", "f2");
        c.set_position(DVec3::new(10.0, 10.0, 0.0));
        asm.add_component(c);
        asm.add_sub_assembly("group", "Group", None).unwrap();
        asm.assign_component_to_group(&ComponentId::new("b"), "group")
            .unwrap();
        asm.assign_component_to_group(&ComponentId::new("c"), "group")
            .unwrap();
        asm.set_sub_assembly_rigid("group", true);
        asm.add_constraint(MateConstraint::Parallel {
            face_a: FaceRef::transient(ComponentId::new("base"), 1).with_normal([0.0, 0.0, 1.0]),
            face_b: FaceRef::transient(ComponentId::new("b"), 2).with_normal([1.0, 0.0, 0.0]),
        });

        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        let pb = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        let pc = asm
            .get_component(&ComponentId::new("c"))
            .unwrap()
            .position();
        assert!(
            ((pc - pb) - DVec3::new(0.0, 10.0, 0.0)).length() < 1e-9,
            "the pair's separation must stay exactly 10 mm: b={pb}, c={pc}"
        );
    }

    /// The default (flexible) group changes nothing: members still solve
    /// individually, so a rigid-body feature never silently welds a group the
    /// user did not ask to weld.
    #[test]
    fn flexible_group_members_move_independently() {
        let mut asm = AssemblyModel::new();
        let mut base = ComponentInstance::new("base", "Base", "f0");
        base.fixed = true;
        asm.add_component(base);
        asm.add_component(ComponentInstance::new("b", "B", "f1"));
        asm.add_component(ComponentInstance::new("c", "C", "f2"));
        asm.add_sub_assembly("group", "Group", None).unwrap();
        asm.assign_component_to_group(&ComponentId::new("b"), "group")
            .unwrap();
        asm.assign_component_to_group(&ComponentId::new("c"), "group")
            .unwrap();
        // rigid stays false (the default).
        for (part, distance_mm) in [("b", 30.0), ("c", 40.0)] {
            asm.add_constraint(MateConstraint::Distance {
                face_a: FaceRef::transient(ComponentId::new("base"), 1),
                face_b: FaceRef::transient(ComponentId::new(part), 2),
                distance_mm,
            });
        }
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        let pb = asm
            .get_component(&ComponentId::new("b"))
            .unwrap()
            .position();
        let pc = asm
            .get_component(&ComponentId::new("c"))
            .unwrap()
            .position();
        assert!((pb.length() - 30.0).abs() < 0.01, "{pb}");
        assert!(
            (pc.length() - 40.0).abs() < 0.01,
            "flexible members keep their own mates: {pc}"
        );
    }

    /// The rigid flag persists with the document and defaults to flexible for
    /// every older saved assembly (absent field = false, never a behavior change).
    #[test]
    fn rigid_flag_round_trips_and_defaults_to_flexible() {
        let mut asm = AssemblyModel::new();
        asm.add_sub_assembly("g", "G", None).unwrap();
        asm.set_sub_assembly_rigid("g", true);
        let json = serde_json::to_string(&asm).unwrap();
        let back: AssemblyModel = serde_json::from_str(&json).unwrap();
        assert!(back.sub_assemblies[0].rigid);

        let legacy: AssemblyModel = serde_json::from_str(
            r#"{"components":[],"constraints":[],"sub_assemblies":[{"id":"g","name":"G","component_ids":[]}]}"#,
        )
        .unwrap();
        assert!(!legacy.sub_assemblies[0].rigid);
        // And the setter refuses an unknown group rather than creating one.
        let mut asm = AssemblyModel::new();
        assert!(!asm.set_sub_assembly_rigid("missing", true));
    }

    /// Scale probe - run explicitly with
    /// `cargo test -p zylforge-kernel --lib solve_scales_to_a_large_assembly -- --ignored --nocapture`
    /// (set `ASSEMBLY_SCALE_N` for another size, default 10000 - the persistence limit).
    ///
    /// Builds a hub assembly: one fixed base and `n-1` components each mated to
    /// it, so the solve converges in a couple of sweeps and the measurement is
    /// the per-sweep cost (lookups, rows, rank), not chain propagation. Not a
    /// CI gate: wall-clock bounds are flaky on shared machines. The measured
    /// numbers live in `docs/design/PHASE_1_ASSEMBLY_SOLVER.md`.
    #[ignore]
    #[test]
    fn solve_scales_to_a_large_assembly() {
        let n: usize = std::env::var("ASSEMBLY_SCALE_N")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(10_000);
        let mut asm = AssemblyModel::new();
        let mut base = ComponentInstance::new("c0", "C0", "f0");
        base.fixed = true;
        asm.add_component(base);
        for i in 1..n {
            asm.add_component(ComponentInstance::new(
                format!("c{i}"),
                format!("C{i}"),
                format!("f{i}"),
            ));
            asm.add_constraint(MateConstraint::Distance {
                face_a: FaceRef::transient(ComponentId::new("c0"), 1),
                face_b: FaceRef::transient(ComponentId::new(format!("c{i}")), 2),
                distance_mm: 5.0,
            });
        }
        let started = std::time::Instant::now();
        let result = asm.solve(200, 0.01);
        println!(
            "solve n={n} mates={} in {:?}: converged={} state={:?} dof={}",
            n - 1,
            started.elapsed(),
            result.converged,
            result.state,
            result.dof
        );
        assert!(result.converged, "{result:?}");
        // Every part sits exactly on its target distance from the base.
        let c1 = asm
            .get_component(&ComponentId::new("c1"))
            .unwrap()
            .position();
        assert!((c1.length() - 5.0).abs() < 0.01, "{c1}");
    }

    #[test]
    fn suppressed_component_leaves_the_solve_and_the_dof() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(mate_distance("a", "b", 10.0));
        assert_eq!(
            asm.solve(200, 0.01).state,
            AssemblySolveState::UnderConstrained { dof: 5 }
        );
        assert!(asm.set_component_suppressed(&ComponentId::new("b"), true));
        let result = asm.solve(200, 0.01);
        assert_eq!(result.dof, 0, "a suppressed component contributes no DOF");
        assert!(
            result.conflicted_constraints.is_empty(),
            "mates of a suppressed component are skipped, not failed: {result:?}"
        );
        assert!(!asm.set_component_suppressed(&ComponentId::new("zzz"), true));
    }

    #[test]
    fn replace_component_feature_keeps_id_placement_and_mates() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.set_position(DVec3::new(5.0, 0.0, 0.0));
        asm.add_component(b);
        asm.add_constraint(mate_distance("a", "b", 10.0));

        assert!(asm.replace_component_feature(
            &ComponentId::new("b"),
            "fb-new",
            Some("B2".to_string())
        ));
        let b = asm.get_component(&ComponentId::new("b")).expect("b");
        assert_eq!(b.feature_id, "fb-new");
        assert_eq!(b.name, "B2");
        assert_eq!(
            b.position(),
            DVec3::new(5.0, 0.0, 0.0),
            "placement is preserved"
        );
        assert!(asm.solve(200, 0.01).converged, "the mate still resolves");
        assert!(!asm.replace_component_feature(&ComponentId::new("zzz"), "x", None));
    }

    #[test]
    fn mass_properties_inertia_is_point_mass_about_the_centre() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.density_kg_m3 = Some(1000.0);
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.density_kg_m3 = Some(1000.0);
        b.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(b);
        let mut volumes = HashMap::new();
        volumes.insert(ComponentId::new("a"), (1.0e6, [0.0, 0.0, 0.0]));
        volumes.insert(ComponentId::new("b"), (1.0e6, [0.0, 0.0, 0.0]));
        let report = asm.mass_properties(&volumes);
        assert!((report.total_mass_kg - 2.0).abs() < 1e-12);
        assert_eq!(report.center_of_mass_mm, Some([5.0, 0.0, 0.0]));
        let inertia = report.inertia_kg_mm2.expect("density is present");
        // Two 1 kg point masses at +/-5 mm on x: Ixx = 0, Iyy = Izz = 2 * 25.
        assert!(inertia[0][0].abs() < 1e-9);
        assert!((inertia[1][1] - 50.0).abs() < 1e-9);
        assert!((inertia[2][2] - 50.0).abs() < 1e-9);
        assert!(inertia[0][1].abs() < 1e-12);
    }

    #[test]
    fn mass_properties_skip_suppressed_components() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("a", "A", "fa"));
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.set_component_suppressed(&ComponentId::new("b"), true);
        let mut volumes = HashMap::new();
        volumes.insert(ComponentId::new("a"), (1000.0, [0.0, 0.0, 0.0]));
        volumes.insert(ComponentId::new("b"), (2000.0, [0.0, 0.0, 0.0]));
        let report = asm.mass_properties(&volumes);
        assert_eq!(report.total_volume_mm3, 1000.0);
        assert_eq!(report.components.len(), 1);
    }

    fn linear_pattern(count: u32) -> ComponentPattern {
        ComponentPattern {
            id: "p1".into(),
            seed: ComponentId::new("seed"),
            kind: PatternKind::Linear {
                direction_mm: [1.0, 0.0, 0.0],
                spacing_mm: 10.0,
                count,
            },
            suppressed_instances: Vec::new(),
        }
    }

    #[test]
    fn linear_pattern_materialises_seed_driven_instances() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("seed", "Seed", "f1"));
        let added = asm.add_pattern(linear_pattern(3)).expect("pattern");
        assert_eq!(added, 2);
        assert_eq!(
            asm.get_component(&ComponentId::new("seed#p1#1"))
                .expect("instance 1")
                .position(),
            DVec3::new(10.0, 0.0, 0.0)
        );
        assert_eq!(
            asm.get_component(&ComponentId::new("seed#p1#2"))
                .expect("instance 2")
                .position(),
            DVec3::new(20.0, 0.0, 0.0)
        );
    }

    #[test]
    fn regenerating_follows_the_seed_and_applies_suppression() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("seed", "Seed", "f1"));
        let mut pattern = linear_pattern(3);
        pattern.suppressed_instances = vec![2];
        asm.add_pattern(pattern).expect("pattern");
        asm.get_component_mut(&ComponentId::new("seed"))
            .expect("seed")
            .set_position(DVec3::new(100.0, 0.0, 0.0));
        asm.regenerate_patterns().expect("regen");
        assert_eq!(
            asm.get_component(&ComponentId::new("seed#p1#1"))
                .expect("instance 1")
                .position(),
            DVec3::new(110.0, 0.0, 0.0)
        );
        assert!(
            !asm.get_component(&ComponentId::new("seed#p1#1"))
                .expect("instance 1")
                .suppressed
        );
        assert!(
            asm.get_component(&ComponentId::new("seed#p1#2"))
                .expect("instance 2")
                .suppressed
        );
    }

    #[test]
    fn circular_pattern_rotates_about_the_axis() {
        let mut asm = AssemblyModel::new();
        let mut seed = ComponentInstance::new("seed", "Seed", "f1");
        seed.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(seed);
        asm.add_pattern(ComponentPattern {
            id: "p1".into(),
            seed: ComponentId::new("seed"),
            kind: PatternKind::Circular {
                axis: [0.0, 0.0, 1.0],
                center_mm: [0.0, 0.0, 0.0],
                total_angle_rad: std::f64::consts::PI,
                count: 3,
            },
            suppressed_instances: Vec::new(),
        })
        .expect("pattern");
        let first = asm
            .get_component(&ComponentId::new("seed#p1#1"))
            .expect("instance 1")
            .position();
        let last = asm
            .get_component(&ComponentId::new("seed#p1#2"))
            .expect("instance 2")
            .position();
        assert!(
            (first - DVec3::new(0.0, 10.0, 0.0)).length() < 1e-9,
            "90 degrees: {first}"
        );
        assert!(
            (last - DVec3::new(-10.0, 0.0, 0.0)).length() < 1e-9,
            "180 degrees: {last}"
        );
    }

    #[test]
    fn reducing_the_count_removes_stale_instances_and_their_mates() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("seed", "Seed", "f1"));
        asm.add_pattern(linear_pattern(3)).expect("pattern");
        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("seed"), 1),
            face_b: FaceRef::transient(ComponentId::new("seed#p1#2"), 2),
            distance_mm: 1.0,
        });
        asm.patterns[0].kind = PatternKind::Linear {
            direction_mm: [1.0, 0.0, 0.0],
            spacing_mm: 10.0,
            count: 2,
        };
        asm.regenerate_patterns().expect("regen");
        assert!(asm.get_component(&ComponentId::new("seed#p1#2")).is_none());
        assert!(
            asm.constraints.is_empty(),
            "the mate naming the removed instance leaves with it"
        );
    }

    #[test]
    fn remove_pattern_removes_all_its_instances() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("seed", "Seed", "f1"));
        asm.add_pattern(linear_pattern(3)).expect("pattern");
        assert_eq!(asm.remove_pattern("p1"), Ok(2));
        assert_eq!(asm.components.len(), 1);
        assert!(asm.remove_pattern("p1").is_err());
    }

    #[test]
    fn add_pattern_refuses_duplicate_ids_and_unknown_seeds() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("seed", "Seed", "f1"));
        asm.add_pattern(linear_pattern(2)).expect("pattern");
        assert!(asm.add_pattern(linear_pattern(2)).is_err(), "duplicate id");
        let mut dangling = linear_pattern(2);
        dangling.id = "p2".into();
        dangling.seed = ComponentId::new("missing");
        assert!(asm.add_pattern(dangling).is_err(), "unknown seed");
    }

    #[test]
    fn drag_anchors_the_dragged_component_and_solves_the_rest() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("a", "A", "fa"));
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.set_position(DVec3::new(50.0, 0.0, 0.0));
        asm.add_component(b);
        asm.add_constraint(mate_distance("a", "b", 10.0));
        let result = asm
            .drag_component(
                &ComponentId::new("b"),
                DVec3::new(20.0, 0.0, 0.0),
                200,
                0.01,
            )
            .expect("drag");
        assert!(result.converged, "{result:?}");
        let a = asm.get_component(&ComponentId::new("a")).expect("a");
        let b = asm.get_component(&ComponentId::new("b")).expect("b");
        assert!((b.position() - DVec3::new(20.0, 0.0, 0.0)).length() < 1e-9);
        assert!(
            ((b.position() - a.position()).length() - 10.0).abs() < 0.01,
            "the distance mate is re-solved during the drag"
        );
        assert!(asm
            .drag_component(&ComponentId::new("missing"), DVec3::ZERO, 10, 0.01)
            .is_err());
    }

    #[test]
    fn exploded_positions_interpolate_keyframes_without_mutating_the_assembly() {
        let mut asm = AssemblyModel::new();
        let mut c = ComponentInstance::new("c", "C", "fc");
        c.set_position(DVec3::new(1.0, 2.0, 3.0));
        asm.add_component(c);
        let view = ExplodedView {
            steps: vec![
                ExplosionStep {
                    component: ComponentId::new("c"),
                    offset_mm: [10.0, 0.0, 0.0],
                    t: 0.5,
                },
                ExplosionStep {
                    component: ComponentId::new("c"),
                    offset_mm: [10.0, 5.0, 0.0],
                    t: 1.0,
                },
            ],
        };
        let at = |t: f64| asm.exploded_positions(&view, t)[0].1;
        assert!((at(0.0) - DVec3::new(1.0, 2.0, 3.0)).length() < 1e-9);
        assert!((at(0.25) - DVec3::new(6.0, 2.0, 3.0)).length() < 1e-9);
        assert!((at(0.5) - DVec3::new(11.0, 2.0, 3.0)).length() < 1e-9);
        assert!((at(0.75) - DVec3::new(11.0, 4.5, 3.0)).length() < 1e-9);
        assert!((at(1.0) - DVec3::new(11.0, 7.0, 3.0)).length() < 1e-9);
        assert_eq!(
            asm.components[0].position(),
            DVec3::new(1.0, 2.0, 3.0),
            "exploding is render-only"
        );
    }

    /// The sampled animation is the same interpolation the preview shows:
    /// frame 0 is assembled, the last frame is fully exploded, the middle frame
    /// is exactly halfway, and the sample count is honoured (min 2).
    #[test]
    fn exploded_frames_sample_the_same_interpolation_as_the_preview() {
        let mut asm = AssemblyModel::new();
        let mut c = ComponentInstance::new("c", "C", "fc");
        c.set_position(DVec3::new(1.0, 2.0, 3.0));
        asm.add_component(c);
        let view = ExplodedView {
            steps: vec![ExplosionStep {
                component: ComponentId::new("c"),
                offset_mm: [10.0, 0.0, 0.0],
                t: 1.0,
            }],
        };
        let frames = asm.exploded_frames(&view, 5);
        assert_eq!(frames.len(), 5);
        assert_eq!(frames[0].0, 0.0);
        assert_eq!(frames[4].0, 1.0);
        assert!((frames[0].1[0].1 - DVec3::new(1.0, 2.0, 3.0)).length() < 1e-9);
        assert!((frames[4].1[0].1 - DVec3::new(11.0, 2.0, 3.0)).length() < 1e-9);
        assert!((frames[2].1[0].1 - DVec3::new(6.0, 2.0, 3.0)).length() < 1e-9);
        // A one-frame "animation" would be a still: it is clamped to 2.
        assert_eq!(asm.exploded_frames(&view, 1).len(), 2);
        // Every frame samples the preview function, never a second formula.
        for (t, positions) in asm.exploded_frames(&view, 5) {
            assert_eq!(positions, asm.exploded_positions(&view, t));
        }
    }

    #[test]
    fn symmetric_mate_mirrors_one_face_about_a_plane() {
        let mut asm = AssemblyModel::new();
        let mut plane = ComponentInstance::new("plane", "Plane", "fp");
        plane.fixed = true;
        asm.add_component(plane);
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        a.set_position(DVec3::new(10.0, 0.0, 5.0));
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Symmetric {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
            plane: FaceRef::transient(ComponentId::new("plane"), 3).with_normal([0.0, 0.0, 1.0]),
        });
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        assert_eq!(result.dof, 0, "three mirror rows pin the free component");
        let b = asm.get_component(&ComponentId::new("b")).expect("b");
        assert!(
            (b.position() - DVec3::new(10.0, 0.0, -5.0)).length() < 1e-6,
            "mirror of (10,0,5) about z=0 is (10,0,-5), got {}",
            b.position()
        );
    }

    #[test]
    fn width_mate_centers_the_middle_component() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        let mut b = ComponentInstance::new("b", "B", "fb");
        b.fixed = true;
        b.set_position(DVec3::new(10.0, 0.0, 0.0));
        asm.add_component(b);
        let mut c = ComponentInstance::new("c", "C", "fc");
        c.set_position(DVec3::new(2.0, 0.0, 0.0));
        asm.add_component(c);
        asm.add_constraint(MateConstraint::Width {
            tab_a: FaceRef::transient(ComponentId::new("a"), 1),
            tab_b: FaceRef::transient(ComponentId::new("b"), 2),
            center: FaceRef::transient(ComponentId::new("c"), 3),
        });
        let result = asm.solve(200, 0.01);
        assert!(result.converged, "{result:?}");
        let c = asm.get_component(&ComponentId::new("c")).expect("c");
        assert!(
            (c.position() - DVec3::new(5.0, 0.0, 0.0)).length() < 1e-6,
            "centered at the midpoint, got {}",
            c.position()
        );
        assert_eq!(
            result.dof, 2,
            "one row over the free component's translations"
        );
    }

    #[test]
    fn least_squares_refines_conflicting_orientation_mates_to_a_compromise() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        let face_a = FaceRef::transient(ComponentId::new("a"), 1).with_normal([0.0, 0.0, 1.0]);
        let face_b = FaceRef::transient(ComponentId::new("b"), 2).with_normal([1.0, 0.0, 0.0]);
        asm.add_constraint(MateConstraint::Angle {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            angle_rad: 0.3,
        });
        asm.add_constraint(MateConstraint::Angle {
            face_a: face_a.clone(),
            face_b: face_b.clone(),
            angle_rad: 1.0,
        });
        let result = asm.solve(50, 0.01);
        assert!(!result.converged, "two angle targets cannot both hold");
        let angle = asm
            .world_normal_angle(&asm.component_index(), &face_a, &face_b)
            .expect("normals present");
        // The sequential pass alone would end at the last mate's target (1.0);
        // the least-squares refinement settles near the midpoint.
        assert!(
            (angle - 0.65).abs() < 0.15,
            "expected a least-squares compromise near 0.65 rad, got {angle}"
        );
    }

    #[test]
    fn mirror_materialises_a_reflected_copy_that_follows_its_source() {
        let mut asm = AssemblyModel::new();
        let mut source = ComponentInstance::new("src", "Source", "f1");
        source.set_position(DVec3::new(2.0, 1.0, 3.0));
        asm.add_component(source);
        let added = asm
            .add_mirror(ComponentMirror {
                id: "m1".into(),
                sources: vec![ComponentId::new("src")],
                plane_point_mm: [0.0, 0.0, 0.0],
                plane_normal: [0.0, 0.0, 1.0],
            })
            .expect("mirror");
        assert_eq!(added, 1);
        let copy = asm
            .get_component(&ComponentId::new("src#m1#m"))
            .expect("copy");
        assert!((copy.position() - DVec3::new(2.0, 1.0, -3.0)).length() < 1e-9);
        // Handedness flips: the z basis row is negated.
        assert!((copy.transform[2][2] + 1.0).abs() < 1e-9);

        asm.get_component_mut(&ComponentId::new("src"))
            .expect("src")
            .set_position(DVec3::new(4.0, 0.0, 5.0));
        asm.regenerate_mirrors().expect("regen");
        let copy = asm
            .get_component(&ComponentId::new("src#m1#m"))
            .expect("copy");
        assert!((copy.position() - DVec3::new(4.0, 0.0, -5.0)).length() < 1e-9);

        assert_eq!(asm.remove_mirror("m1"), Ok(1));
        assert!(asm.get_component(&ComponentId::new("src#m1#m")).is_none());
        assert!(asm.remove_mirror("m1").is_err());
    }

    #[test]
    fn add_mirror_refuses_bad_input() {
        let mut asm = AssemblyModel::new();
        asm.add_component(ComponentInstance::new("src", "Source", "f1"));
        let good = || ComponentMirror {
            id: "m1".into(),
            sources: vec![ComponentId::new("src")],
            plane_point_mm: [0.0; 3],
            plane_normal: [0.0, 0.0, 1.0],
        };
        asm.add_mirror(good()).expect("first mirror");
        assert!(asm.add_mirror(good()).is_err(), "duplicate id");
        let mut zero = good();
        zero.id = "m2".into();
        zero.plane_normal = [0.0, 0.0, 0.0];
        assert!(asm.add_mirror(zero).is_err(), "zero normal");
        let mut dangling = good();
        dangling.id = "m3".into();
        dangling.sources = vec![ComponentId::new("missing")];
        assert!(asm.add_mirror(dangling).is_err(), "unknown source");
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
            "B should be at xâ‰ˆ0 (coincident with A), got {}",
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
            "Distance should be â‰ˆ50mm, got {dist}"
        );
    }

    #[test]
    fn test_fixed_component_stays_put() {
        let mut asm = AssemblyModel::new();

        let mut comp_a = ComponentInstance::new("a", "Fixed", "fa");
        comp_a.fixed = true;
        comp_a.set_position(DVec3::new(10.0, 20.0, 30.0));

        asm.add_component(comp_a);

        // No constraints â€” fixed component should not move.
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

    // â”€â”€ P1-A regression: FaceRef persistence and resolution â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

    #[test]
    fn p1a_faceref_serialization_roundtrip_preserves_face_key() {
        let face = FaceRef::new(
            ComponentId::new("part-1"),
            0xDEAD_BEEF, // transient TShape pointer â€” will change across processes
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
            id: 5000, // Transient â€” would differ across processes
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
            0x9999, // Wrong transient id â€” would fail without geometric key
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

        // Legacy FaceRef with no geometric key â€” falls back to transient id.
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

    fn placed(name: &str, position: [f64; 3], fixed: bool) -> ComponentInstance {
        let mut c = ComponentInstance::new(name, name, format!("f-{name}"));
        c.transform[3][0] = position[0];
        c.transform[3][1] = position[1];
        c.transform[3][2] = position[2];
        c.fixed = fixed;
        c
    }

    fn world_normal(component: &ComponentInstance, local: [f64; 3]) -> DVec3 {
        normalize(rotate_vector(
            &component.transform,
            DVec3::new(local[0], local[1], local[2]),
        ))
    }

    #[test]
    fn parallel_mate_with_normals_rotates_the_free_component() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("base", [0.0, 0.0, 0.0], true));
        asm.add_component(placed("slider", [0.0, 10.0, 0.0], false));
        asm.add_constraint(MateConstraint::Parallel {
            face_a: FaceRef::transient(ComponentId::new("base"), 1).with_normal([1.0, 0.0, 0.0]),
            face_b: FaceRef::transient(ComponentId::new("slider"), 2).with_normal([0.0, 1.0, 0.0]),
        });

        let result = asm.solve(100, 1e-9);
        assert!(result.converged, "solve must converge: {result:?}");
        assert!(result.unsupported.is_empty(), "normals make it enforceable");
        assert!(result.max_rotational_residual_rad < 1e-6);

        let a = asm.get_component(&ComponentId::new("base")).unwrap();
        let b = asm.get_component(&ComponentId::new("slider")).unwrap();
        let dot = world_normal(a, [1.0, 0.0, 0.0]).dot(world_normal(b, [0.0, 1.0, 0.0]));
        assert!(
            dot.abs() > 1.0 - 1e-6,
            "normals must end parallel, dot = {dot}"
        );
        // Rotation happens about the component's own origin: its position is
        // untouched by an orientation mate.
        assert_eq!(b.position(), DVec3::new(0.0, 10.0, 0.0));
    }

    #[test]
    fn perpendicular_mate_holds_a_right_angle() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("base", [0.0, 0.0, 0.0], true));
        asm.add_component(placed("post", [0.0, 0.0, 0.0], false));
        asm.add_constraint(MateConstraint::Perpendicular {
            face_a: FaceRef::transient(ComponentId::new("base"), 1).with_normal([1.0, 0.0, 0.0]),
            face_b: FaceRef::transient(ComponentId::new("post"), 2).with_normal([1.0, 1.0, 0.0]),
        });

        let result = asm.solve(100, 1e-9);
        assert!(result.converged, "{result:?}");
        let b = asm.get_component(&ComponentId::new("post")).unwrap();
        let a = asm.get_component(&ComponentId::new("base")).unwrap();
        let dot = world_normal(a, [1.0, 0.0, 0.0]).dot(world_normal(b, [1.0, 1.0, 0.0]));
        assert!(
            dot.abs() < 1e-6,
            "world faces must be perpendicular, dot = {dot}"
        );
    }

    #[test]
    fn mass_properties_sum_volume_and_only_weight_known_densities() {
        let mut asm = AssemblyModel::new();
        let mut a = placed("a", [10.0, 0.0, 0.0], false);
        a.density_kg_m3 = Some(1000.0);
        asm.add_component(a);
        asm.add_component(placed("b", [0.0, 0.0, 0.0], false));

        let mut volumes = HashMap::new();
        volumes.insert(ComponentId::new("a"), (1000.0, [0.0, 0.0, 0.0]));
        volumes.insert(ComponentId::new("b"), (500.0, [1.0, 2.0, 3.0]));

        let report = asm.mass_properties(&volumes);
        assert_eq!(report.total_volume_mm3, 1500.0);
        assert!((report.total_mass_kg - 0.001).abs() < 1e-12);
        let com = report.center_of_mass_mm.expect("one component has mass");
        assert!((com[0] - 10.0).abs() < 1e-9, "com = {com:?}");
        assert!(report.components_without_density == vec![ComponentId::new("b")]);
        assert!(report.components_without_volume.is_empty());
    }

    #[test]
    fn mass_properties_name_components_without_measured_volume() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("a", [0.0, 0.0, 0.0], false));
        let report = asm.mass_properties(&HashMap::new());
        assert_eq!(report.total_volume_mm3, 0.0);
        assert_eq!(report.total_mass_kg, 0.0);
        assert!(report.center_of_mass_mm.is_none());
        assert_eq!(
            report.components_without_volume,
            vec![ComponentId::new("a")]
        );
    }

    #[test]
    fn mate_graph_counts_each_endpoint_once() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("a", [0.0, 0.0, 0.0], true));
        asm.add_component(placed("b", [0.0, 0.0, 0.0], false));
        asm.add_component(placed("c", [0.0, 0.0, 0.0], false));
        asm.add_constraint(MateConstraint::Coincident {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });
        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("b"), 1),
            face_b: FaceRef::transient(ComponentId::new("c"), 2),
            distance_mm: 5.0,
        });

        let graph = asm.mate_graph();
        assert_eq!(graph.nodes.len(), 3);
        assert_eq!(graph.edges.len(), 2);
        let b = graph
            .nodes
            .iter()
            .find(|n| n.component_id.0 == "b")
            .unwrap();
        assert_eq!(b.mate_count, 2);
        let c = graph
            .nodes
            .iter()
            .find(|n| n.component_id.0 == "c")
            .unwrap();
        assert_eq!(c.mate_count, 1);
        assert_eq!(graph.edges[1].kind, "Distance");
    }

    #[test]
    fn motion_study_drives_a_distance_and_leaves_the_document_alone() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("base", [0.0, 0.0, 0.0], true));
        asm.add_component(placed("slider", [50.0, 0.0, 0.0], false));
        asm.add_constraint(MateConstraint::Distance {
            face_a: FaceRef::transient(ComponentId::new("base"), 1),
            face_b: FaceRef::transient(ComponentId::new("slider"), 2),
            distance_mm: 10.0,
        });

        let study = asm.motion_study(0, 5.0, 15.0, 5, 50, 1e-6).expect("study");
        assert_eq!(study.samples.len(), 6);
        assert!(study.all_converged, "every frame must converge: {study:?}");
        assert_eq!(study.samples.first().unwrap().value, 5.0);
        assert_eq!(study.samples.last().unwrap().value, 15.0);
        for sample in &study.samples {
            let slider = sample
                .positions
                .iter()
                .find(|(id, _)| id.0 == "slider")
                .map(|(_, p)| p[0])
                .unwrap();
            assert!(
                (slider - sample.value).abs() < 1e-6,
                "frame value {} did not move the slider to it (got {slider})",
                sample.value
            );
        }
        assert_eq!(
            asm.get_component(&ComponentId::new("slider"))
                .unwrap()
                .position(),
            DVec3::new(50.0, 0.0, 0.0),
            "the study runs on a clone"
        );
    }

    #[test]
    fn motion_study_refuses_a_non_driver_and_an_empty_range() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("a", [0.0, 0.0, 0.0], true));
        asm.add_component(placed("b", [0.0, 0.0, 0.0], false));
        asm.add_constraint(MateConstraint::Coincident {
            face_a: FaceRef::transient(ComponentId::new("a"), 1),
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        });
        let err = asm.motion_study(0, 0.0, 1.0, 2, 10, 1e-6).unwrap_err();
        assert!(err.contains("Distance or Angle"));
        let err = asm.motion_study(1, 0.0, 1.0, 2, 10, 1e-6).unwrap_err();
        assert!(err.contains("out of range"));
        assert!(asm.motion_study(0, 0.0, 1.0, 0, 10, 1e-6).is_err());
    }

    #[test]
    fn canonical_bytes_bind_face_normals() {
        let mate = |normal: Option<[f64; 3]>| MateConstraint::Parallel {
            face_a: FaceRef {
                component: ComponentId::new("a"),
                face_id: 1,
                face_key: None,
                normal,
            },
            face_b: FaceRef::transient(ComponentId::new("b"), 2),
        };
        let mut without = AssemblyModel::new();
        without.add_component(placed("a", [0.0; 3], false));
        without.add_component(placed("b", [0.0; 3], false));
        without.add_constraint(mate(None));

        let mut with = without.clone();
        with.constraints[0] = mate(Some([1.0, 0.0, 0.0]));

        assert_ne!(without.canonical_bytes(), with.canonical_bytes());
        assert_eq!(with.canonical_bytes(), with.clone().canonical_bytes());
    }

    #[test]
    fn removing_a_component_also_removes_it_from_its_group() {
        let mut asm = AssemblyModel::new();
        asm.add_component(placed("a", [0.0; 3], false));
        asm.add_sub_assembly("g", "G", None).unwrap();
        asm.assign_component_to_group(&ComponentId::new("a"), "g")
            .unwrap();

        asm.remove_component(&ComponentId::new("a")).unwrap();
        assert!(asm.sub_assemblies[0].component_ids.is_empty());
        super::persist::validate(&asm).expect("document must still validate");
    }
}
