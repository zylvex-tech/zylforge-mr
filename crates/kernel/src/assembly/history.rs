//! Undo/redo history for the assembly document.
//!
//! Each successful, approved mutation records the document *before* it ran.
//! Undo restores that snapshot and moves the current state onto the redo stack;
//! any new mutation clears redo, exactly like the geometry document's stack.
//! Snapshots are whole `AssemblyModel` clones — assemblies are small structs,
//! and a byte-diff scheme would be more machinery than the state justifies.

use super::AssemblyModel;

/// Default number of undo steps retained.
pub const DEFAULT_MAX_DEPTH: usize = 64;

/// Two-stack assembly history.
#[derive(Debug, Clone)]
pub struct AssemblyHistory {
    undo: Vec<AssemblyModel>,
    redo: Vec<AssemblyModel>,
    max_depth: usize,
}

impl Default for AssemblyHistory {
    fn default() -> Self {
        Self::new(DEFAULT_MAX_DEPTH)
    }
}

impl AssemblyHistory {
    pub fn new(max_depth: usize) -> Self {
        Self {
            undo: Vec::new(),
            redo: Vec::new(),
            max_depth: max_depth.max(1),
        }
    }

    /// Record the document state before a mutation. Clears redo, because the
    /// timeline has branched.
    pub fn record(&mut self, before: AssemblyModel) {
        self.undo.push(before);
        if self.undo.len() > self.max_depth {
            self.undo.remove(0);
        }
        self.redo.clear();
    }

    /// Step back. Returns `false` when there is nothing to undo, leaving the
    /// document untouched.
    pub fn undo(&mut self, current: &mut AssemblyModel) -> bool {
        let Some(previous) = self.undo.pop() else {
            return false;
        };
        self.redo.push(std::mem::replace(current, previous));
        true
    }

    /// Step forward. Returns `false` when there is nothing to redo.
    pub fn redo(&mut self, current: &mut AssemblyModel) -> bool {
        let Some(next) = self.redo.pop() else {
            return false;
        };
        self.undo.push(std::mem::replace(current, next));
        true
    }

    pub fn can_undo(&self) -> bool {
        !self.undo.is_empty()
    }

    pub fn can_redo(&self) -> bool {
        !self.redo.is_empty()
    }

    pub fn undo_depth(&self) -> usize {
        self.undo.len()
    }

    pub fn redo_depth(&self) -> usize {
        self.redo.len()
    }

    pub fn clear(&mut self) {
        self.undo.clear();
        self.redo.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::assembly::ComponentInstance;

    fn doc(name: &str) -> AssemblyModel {
        let mut d = AssemblyModel::new();
        d.add_component(ComponentInstance::new(name, name, format!("f-{name}")));
        d
    }

    #[test]
    fn undo_and_redo_round_trip() {
        let mut history = AssemblyHistory::default();
        let mut current = doc("a");
        history.record(current.clone());
        current.add_component(ComponentInstance::new("b", "B", "fb"));
        assert_eq!(current.components.len(), 2);

        assert!(history.undo(&mut current));
        assert_eq!(current.components.len(), 1);
        assert!(history.can_redo());

        assert!(history.redo(&mut current));
        assert_eq!(current.components.len(), 2);
        assert!(!history.can_redo());
    }

    #[test]
    fn a_new_mutation_clears_redo() {
        let mut history = AssemblyHistory::default();
        let mut current = doc("a");
        history.record(current.clone());
        current.add_component(ComponentInstance::new("b", "B", "fb"));
        history.undo(&mut current);
        assert!(history.can_redo());

        history.record(current.clone());
        current.add_component(ComponentInstance::new("c", "C", "fc"));
        assert!(!history.can_redo(), "a branch discards the old future");
    }

    #[test]
    fn undo_on_empty_history_is_a_noop() {
        let mut history = AssemblyHistory::default();
        let mut current = doc("a");
        assert!(!history.undo(&mut current));
        assert_eq!(current.components.len(), 1);
    }

    #[test]
    fn depth_is_capped() {
        let mut history = AssemblyHistory::new(2);
        let mut current = doc("a");
        for name in ["b", "c", "d"] {
            history.record(current.clone());
            current.add_component(ComponentInstance::new(name, name, format!("f-{name}")));
        }
        assert_eq!(history.undo_depth(), 2);
        history.undo(&mut current);
        history.undo(&mut current);
        assert!(!history.undo(&mut current));
    }
}
