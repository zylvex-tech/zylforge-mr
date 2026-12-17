//! One read-only diagnostic snapshot of an assembly.
//!
//! The desktop shell and the HTTP daemon both serve these facts (solve verdict,
//! conflict set, interference, mass properties, mate graph). Composing them in
//! the kernel keeps every surface on the SAME answers instead of each caller
//! re-deriving a verdict from the component list.

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use super::{
    detect_interference, AssemblyModel, ComponentId, InterferenceReport, MassPropertiesReport,
    MateGraph, SolveResult,
};

/// A complete read-only diagnostic report for one assembly.
///
/// Every field is a kernel computation; nothing here is a caller hint. A fact
/// that could not be computed says so (`interference: None` plus
/// [`Self::interference_error`]) rather than being omitted or faked.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssemblyDiagnostics {
    /// The solve verdict, computed on a CLONE - the session never moves.
    pub solve: SolveResult,
    /// First-order conflicting mate indices; empty when the solve converged.
    pub conflict_set: Vec<usize>,
    /// Interference report, or `None` when it could not run (see the error).
    pub interference: Option<InterferenceReport>,
    /// Why interference is absent. Never set together with a fake
    /// "no interference" report.
    pub interference_error: Option<String>,
    /// Mass properties from caller-measured volumes (no volume is invented).
    pub mass_properties: MassPropertiesReport,
    /// Mate topology.
    pub mate_graph: MateGraph,
}

impl AssemblyModel {
    /// Solve on a clone and collect every read-only diagnostic in one pass.
    ///
    /// `bodies` are (feature id, STEP bytes) pairs for interference; when a
    /// component's body is missing, interference fails closed and the reason
    /// travels in [`AssemblyDiagnostics::interference_error`] while the rest of
    /// the report stays available. `volumes` maps component id to a measured
    /// (volume, local centroid); missing entries are named in the mass report.
    ///
    /// This is deliberately NOT part of the hot solve path: `conflict_set`
    /// costs one trial solve per mate and is only computed for a failed solve.
    pub fn diagnose(
        &self,
        bodies: &[(String, Vec<u8>)],
        volumes: &HashMap<ComponentId, (f64, [f64; 3])>,
        max_iterations: usize,
        tolerance_mm: f64,
    ) -> AssemblyDiagnostics {
        let mut probe = self.clone();
        let solve = probe.solve(max_iterations, tolerance_mm);
        let conflict_set = if solve.converged {
            Vec::new()
        } else {
            self.conflict_set(max_iterations, tolerance_mm)
        };
        let (interference, interference_error) = match detect_interference(self, bodies) {
            Ok(report) => (Some(report), None),
            Err(e) => (None, Some(e.to_string())),
        };
        AssemblyDiagnostics {
            solve,
            conflict_set,
            interference,
            interference_error,
            mass_properties: self.mass_properties(volumes),
            mate_graph: self.mate_graph(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::{ComponentInstance, FaceRef, MateConstraint};

    fn face(component: &str, face_id: u64) -> FaceRef {
        FaceRef::transient(ComponentId::new(component), face_id)
    }

    /// The diagnostics report is read-only and names a real conflict: two
    /// distances on the same face pair cannot both hold, so the solve fails,
    /// the conflict set names both mates, and the input assembly's placements
    /// are untouched afterwards (the solve ran on a clone).
    #[test]
    fn diagnose_is_read_only_and_identifies_conflicts() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        for distance_mm in [10.0, 20.0] {
            asm.add_constraint(MateConstraint::Distance {
                face_a: face("a", 1),
                face_b: face("b", 2),
                distance_mm,
            });
        }
        let before = serde_json::to_string(&asm).unwrap();

        let volumes = HashMap::new();
        let report = asm.diagnose(&[], &volumes, 200, 0.01);

        // The solve is reported honestly: not converged, and the taxonomy is a
        // failure state - never a success claim.
        assert!(!report.solve.converged);
        assert_ne!(
            report.solve.state,
            super::super::AssemblySolveState::FullyConstrained
        );
        // Both mates are first-order conflicts: removing either lets the
        // other solve.
        assert_eq!(
            report.conflict_set.len(),
            2,
            "both conflicting mates must be named: {:?}",
            report.conflict_set
        );

        // Read-only: the assembly is byte-identical after a diagnostic.
        assert_eq!(
            serde_json::to_string(&asm).unwrap(),
            before,
            "diagnostics must never mutate the assembly"
        );

        // Interference cannot run without the component bodies: it is absent
        // and the reason is named - never a fake "no interference".
        assert!(report.interference.is_none());
        let reason = report
            .interference_error
            .as_deref()
            .expect("the interference failure must carry its reason");
        assert!(
            reason.contains("not in the geometry document"),
            "got: {reason}"
        );

        // Mass properties ran on the same no-guess contract: with no measured
        // volumes both components are NAMED, never assigned an invented one.
        assert_eq!(report.mass_properties.components_without_volume.len(), 2);
        assert_eq!(report.mass_properties.total_volume_mm3, 0.0);
        // The mate graph is still real: two components, two edges.
        assert_eq!(report.mate_graph.nodes.len(), 2);
        assert_eq!(report.mate_graph.edges.len(), 2);
    }

    /// A converged assembly reports an empty conflict set - the diagnostic
    /// never invents a conflict to look thorough.
    #[test]
    fn diagnose_reports_no_conflict_for_a_solvable_assembly() {
        let mut asm = AssemblyModel::new();
        let mut a = ComponentInstance::new("a", "A", "fa");
        a.fixed = true;
        asm.add_component(a);
        asm.add_component(ComponentInstance::new("b", "B", "fb"));
        asm.add_constraint(MateConstraint::Distance {
            face_a: face("a", 1),
            face_b: face("b", 2),
            distance_mm: 10.0,
        });
        let report = asm.diagnose(&[], &HashMap::new(), 200, 0.01);
        assert!(report.solve.converged);
        assert!(report.conflict_set.is_empty());
    }
}
