//! Two-stack undo/redo for geometry state navigation.
//!
//! Architecture (per UNDO_REDO_ARCHITECTURE_DECISION.md):
//!   - Two bounded `VecDeque<UndoFrame>` stacks (undo + redo).
//!   - Undo/Redo are state navigation — they restore previously accepted
//!     snapshots. They never invoke OCCT, never generate new plan IDs,
//!     never require re-approval.
//!   - Repeat/Reapply are separate new modelling operations
//!     (plan → approve → execute), NOT undo/redo.
//!   - The undo stack is session-scoped and volatile (not persisted).
//!     It is NOT an audit trail. Durable provenance lives in the audit chain.
//!   - New operation after undo clears the redo branch (standard CAD behavior).
//!   - Default stack depth: 50 operations.

use std::collections::VecDeque;

use serde::{Deserialize, Serialize};

use crate::model::Model;
use crate::plan::GeometryDocument;

/// Maximum number of frames retained on each stack.
const DEFAULT_MAX_DEPTH: usize = 50;

/// A single undo frame capturing the authoritative state before a mutation.
///
/// Snapshot boundary (per ADR §2.3):
///   INCLUDED: GeometryDocument (bodies + active_body_id), Option<Model>
///   EXCLUDED: mesh tessellation, topology evidence, approval tokens,
///             verification state, revision context
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoFrame {
    pub frame_id: u64,
    pub trigger_description: String,
    pub created_at: String,
    pub geometry_document: GeometryDocument,
    pub model: Option<Model>,
}

/// Two-stack state history for geometry navigation.
///
/// INV-1: bounded at `max_depth` per stack.
/// INV-2: new operation after undo clears the redo stack.
/// INV-3: undo on empty stack is a no-op returning None.
/// INV-4: redo on empty stack is a no-op returning None.
/// INV-5: undo pushes current state to redo, pops from undo.
/// INV-6: redo pushes current state to undo, pops from redo.
/// INV-7: snapshot is byte-identical on restore (authoritative fields only).
/// INV-8: approval tokens are never in snapshots.
/// INV-9: mesh/topology/verification are never in snapshots.
/// INV-10: feature graph invalidation happens after undo (caller responsibility).
/// INV-11: atomic swap — if undo/redo fails, state is unchanged.
/// INV-12: frame IDs are monotonically increasing, never reused.
/// INV-13: the stack is session-scoped and volatile.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoRedoStack {
    undo: VecDeque<UndoFrame>,
    redo: VecDeque<UndoFrame>,
    next_frame_id: u64,
    max_depth: usize,
}

impl Default for UndoRedoStack {
    fn default() -> Self {
        Self {
            undo: VecDeque::new(),
            redo: VecDeque::new(),
            next_frame_id: 1,
            max_depth: DEFAULT_MAX_DEPTH,
        }
    }
}

impl UndoRedoStack {
    /// Create a stack with a custom depth limit.
    pub fn with_max_depth(max_depth: usize) -> Self {
        Self {
            max_depth,
            ..Default::default()
        }
    }

    /// Snapshot the current state before a mutation (INV-2: clears redo).
    ///
    /// Call this BEFORE modifying the document. The `description` should
    /// name the operation being applied (e.g. "ExtrudeProfile depth=50").
    pub fn before_mutation(
        &mut self,
        description: &str,
        doc: &GeometryDocument,
        model: &Option<Model>,
    ) -> u64 {
        let frame_id = self.next_frame_id;
        self.next_frame_id += 1;

        let frame = UndoFrame {
            frame_id,
            trigger_description: description.to_string(),
            created_at: chrono_timestamp(),
            geometry_document: doc.clone(),
            model: model.clone(),
        };

        self.undo.push_back(frame);
        if self.undo.len() > self.max_depth {
            self.undo.pop_front();
        }

        // INV-2: new operation clears the redo branch
        self.redo.clear();

        frame_id
    }

    /// Undo: restore the previous state. Returns the restored document + model,
    /// or None if the undo stack is empty (INV-3).
    pub fn undo(
        &mut self,
        current_doc: &GeometryDocument,
        current_model: &Option<Model>,
    ) -> Option<(GeometryDocument, Option<Model>)> {
        let frame = self.undo.pop_back()?;

        // Push current state to redo (INV-5)
        let redo_frame_id = self.next_frame_id;
        self.next_frame_id += 1;

        let redo_frame = UndoFrame {
            frame_id: redo_frame_id,
            trigger_description: format!("undo:{}", frame.trigger_description),
            created_at: chrono_timestamp(),
            geometry_document: current_doc.clone(),
            model: current_model.clone(),
        };
        self.redo.push_back(redo_frame);
        if self.redo.len() > self.max_depth {
            self.redo.pop_front();
        }

        Some((frame.geometry_document, frame.model))
    }

    /// Redo: re-apply the next undone state. Returns the restored document + model,
    /// or None if the redo stack is empty (INV-4).
    pub fn redo(
        &mut self,
        current_doc: &GeometryDocument,
        current_model: &Option<Model>,
    ) -> Option<(GeometryDocument, Option<Model>)> {
        let frame = self.redo.pop_back()?;

        // Push current state to undo (INV-6)
        let undo_frame_id = self.next_frame_id;
        self.next_frame_id += 1;

        let undo_frame = UndoFrame {
            frame_id: undo_frame_id,
            trigger_description: format!("redo:{}", frame.trigger_description),
            created_at: chrono_timestamp(),
            geometry_document: current_doc.clone(),
            model: current_model.clone(),
        };
        self.undo.push_back(undo_frame);
        if self.undo.len() > self.max_depth {
            self.undo.pop_front();
        }

        Some((frame.geometry_document, frame.model))
    }

    /// Number of undo steps available.
    pub fn undo_depth(&self) -> usize {
        self.undo.len()
    }

    /// Number of redo steps available.
    pub fn redo_depth(&self) -> usize {
        self.redo.len()
    }

    /// Current stack depth limit.
    pub fn max_depth(&self) -> usize {
        self.max_depth
    }

    /// Summary of available undo/redo steps for UI display.
    pub fn summary(&self) -> UndoRedoSummary {
        UndoRedoSummary {
            undo_depth: self.undo.len(),
            redo_depth: self.redo.len(),
            max_depth: self.max_depth,
            last_undo_description: self.undo.back().map(|f| f.trigger_description.clone()),
            last_redo_description: self.redo.back().map(|f| f.trigger_description.clone()),
        }
    }
}

/// Summary for UI display — no sensitive data exposed.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UndoRedoSummary {
    pub undo_depth: usize,
    pub redo_depth: usize,
    pub max_depth: usize,
    pub last_undo_description: Option<String>,
    pub last_redo_description: Option<String>,
}

/// ISO-8601 timestamp. Uses a simple format to avoid pulling in chrono as a
/// dependency — this is only used for the `created_at` field which is
/// informational, not part of the authoritative snapshot.
fn chrono_timestamp() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let dur = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    format!("{}.{:09}", dur.as_secs(), dur.subsec_nanos())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::MeshData;
    use crate::plan::DocumentBody;

    fn make_shape() -> crate::geometry::isolated_parser::ShapeData {
        crate::geometry::isolated_parser::ShapeData {
            volume_mm3: 1.0,
            area_mm2: 6.0,
            center_mm: [0.5, 0.5, 0.5],
            bounding_box_mm: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
            is_watertight: true,
            face_count: 0,
            edge_count: 0,
            faces: Vec::new(),
            edges: Vec::new(),
            mesh: MeshData {
                schema_version: 1,
                vertices: Vec::new(),
                normals: Vec::new(),
                indices: Vec::new(),
                face_ids: Vec::new(),
                edges: Vec::new(),
                bounds_mm: [0.0, 0.0, 0.0, 1.0, 1.0, 1.0],
            },
            topology: None,
            source_file: String::new(),
        }
    }

    fn make_doc(body_id: &str) -> GeometryDocument {
        let body = DocumentBody {
            id: body_id.to_string(),
            label: format!("Body {body_id}"),
            step_bytes: vec![1, 2, 3],
            shape: make_shape(),
            feature_id: None,
            topology_digest: "digest_1".to_string(),
            body_key: String::new(),
            produced_by_role: None,
        };
        let mut doc = GeometryDocument::default();
        doc.set_active(body);
        doc
    }

    #[test]
    fn new_stack_is_empty() {
        let stack = UndoRedoStack::default();
        assert_eq!(stack.undo_depth(), 0);
        assert_eq!(stack.redo_depth(), 0);
    }

    #[test]
    fn before_mutation_captures_state_and_clears_redo() {
        let mut stack = UndoRedoStack::default();
        let doc1 = make_doc("a");
        let doc2 = make_doc("b");

        // First snapshot
        stack.before_mutation("CreateBox", &doc1, &None);
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 0);

        // Simulate undo to populate redo
        stack.undo(&doc2, &None);
        assert_eq!(stack.undo_depth(), 0);
        assert_eq!(stack.redo_depth(), 1);

        // New mutation clears redo
        let doc3 = make_doc("c");
        stack.before_mutation("ExtrudeProfile", &doc3, &None);
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 0);
    }

    #[test]
    fn undo_restores_previous_state() {
        let mut stack = UndoRedoStack::default();
        let doc1 = make_doc("a");
        let doc2 = make_doc("b");

        stack.before_mutation("CreateBox", &doc1, &None);
        let restored = stack.undo(&doc2, &None);

        assert!(restored.is_some());
        let (restored_doc, _) = restored.unwrap();
        assert_eq!(restored_doc.bodies[0].id, "a");
        assert_eq!(stack.undo_depth(), 0);
        assert_eq!(stack.redo_depth(), 1);
    }

    #[test]
    fn redo_reapplies_undone_state() {
        let mut stack = UndoRedoStack::default();
        let doc1 = make_doc("a");
        let doc2 = make_doc("b");

        stack.before_mutation("CreateBox", &doc1, &None);
        stack.undo(&doc2, &None);

        let restored = stack.redo(&doc1, &None);
        assert!(restored.is_some());
        let (restored_doc, _) = restored.unwrap();
        assert_eq!(restored_doc.bodies[0].id, "b");
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 0);
    }

    #[test]
    fn undo_on_empty_is_noop() {
        let mut stack = UndoRedoStack::default();
        let doc = make_doc("a");
        assert!(stack.undo(&doc, &None).is_none());
    }

    #[test]
    fn redo_on_empty_is_noop() {
        let mut stack = UndoRedoStack::default();
        let doc = make_doc("a");
        assert!(stack.redo(&doc, &None).is_none());
    }

    #[test]
    fn stack_respects_max_depth() {
        let mut stack = UndoRedoStack::with_max_depth(3);
        for i in 0..5 {
            let doc = make_doc(&format!("body_{i}"));
            stack.before_mutation(&format!("op_{i}"), &doc, &None);
        }
        // Only last 3 should remain
        assert_eq!(stack.undo_depth(), 3);
    }

    #[test]
    fn summary_reports_correctly() {
        let mut stack = UndoRedoStack::default();
        let doc1 = make_doc("a");
        let doc2 = make_doc("b");

        stack.before_mutation("CreateBox", &doc1, &None);
        let s = stack.summary();
        assert_eq!(s.undo_depth, 1);
        assert_eq!(s.redo_depth, 0);
        assert_eq!(s.last_undo_description.as_deref(), Some("CreateBox"));

        stack.undo(&doc2, &None);
        let s = stack.summary();
        assert_eq!(s.undo_depth, 0);
        assert_eq!(s.redo_depth, 1);
        assert_eq!(s.last_redo_description.as_deref(), Some("undo:CreateBox"));
    }

    #[test]
    fn undo_redo_roundtrip_preserves_document() {
        let mut stack = UndoRedoStack::default();
        let doc1 = make_doc("original");
        let doc2 = make_doc("modified");

        stack.before_mutation("CreateBox", &doc1, &None);

        // Undo to get back to doc1
        let (restored, _) = stack.undo(&doc2, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "original");
        assert_eq!(restored.bodies[0].step_bytes, vec![1, 2, 3]);

        // Redo to get back to doc2
        let (restored, _) = stack.redo(&restored, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "modified");
    }

    // P9: Full undo/redo navigation test (A→B→C, undo→B, undo→A, redo→B, redo→C)
    #[test]
    fn full_undo_redo_navigation() {
        let mut stack = UndoRedoStack::default();
        let doc_a = make_doc("state_a");
        let doc_b = make_doc("state_b");
        let doc_c = make_doc("state_c");

        // A→B: snapshot A before mutation
        stack.before_mutation("op_1", &doc_a, &None);
        // B→C: snapshot B before mutation
        stack.before_mutation("op_2", &doc_b, &None);
        assert_eq!(stack.undo_depth(), 2);

        // undo → B (restore from C)
        let (restored, _) = stack.undo(&doc_c, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "state_b");
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 1);

        // undo → A (restore from B)
        let (restored, _) = stack.undo(&doc_b, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "state_a");
        assert_eq!(stack.undo_depth(), 0);
        assert_eq!(stack.redo_depth(), 2);

        // redo → B (restore from A)
        let (restored, _) = stack.redo(&doc_a, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "state_b");
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 1);

        // redo → C (restore from B)
        let (restored, _) = stack.redo(&doc_b, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "state_c");
        assert_eq!(stack.undo_depth(), 2);
        assert_eq!(stack.redo_depth(), 0);
    }

    // P9: New operation after undo discards redo branch (A→B→C, undo→B, D → A→B→D)
    #[test]
    fn new_operation_after_undo_discards_redo() {
        let mut stack = UndoRedoStack::default();
        let doc_a = make_doc("state_a");
        let doc_b = make_doc("state_b");
        let doc_c = make_doc("state_c");
        let doc_d = make_doc("state_d");

        // A→B→C
        stack.before_mutation("op_1", &doc_a, &None);
        stack.before_mutation("op_2", &doc_b, &None);
        assert_eq!(stack.undo_depth(), 2);
        assert_eq!(stack.redo_depth(), 0);

        // undo → B
        let (restored, _) = stack.undo(&doc_c, &None).unwrap();
        assert_eq!(restored.bodies[0].id, "state_b");
        assert_eq!(stack.undo_depth(), 1);
        assert_eq!(stack.redo_depth(), 1);

        // New operation D: should clear redo (C is discarded)
        stack.before_mutation("op_3", &doc_d, &None);
        assert_eq!(stack.undo_depth(), 2);
        assert_eq!(
            stack.redo_depth(),
            0,
            "redo must be cleared by new operation after undo"
        );
    }
}
