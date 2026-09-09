//! Feature dependency derivation and deterministic topological ordering.
//!
//! Ordering tie-break is `(authored_index, id_bytes)` — exactly as specified in
//! `04_FEATURE_DOCUMENT_MODEL.md` §4.2. The order is therefore reproducible: the
//! same model always yields the same evaluation order, regardless of HashMap
//! iteration, insertion order, or ID randomness.

use crate::model::{FeatureId, Model, ModelError, ModelResult, Origin, ParameterValue};
use std::cmp::Ordering;
use std::collections::{BTreeMap, BinaryHeap};

/// Derive the direct dependency edges of every feature.
///
/// A feature depends on: (a) any feature named in its `inputs`, and (b) any
/// feature named as the `Generated` origin of one of its `source_refs`. Self-edges
/// (a feature referencing itself) are ignored.
///
/// Returns an error if any feature references a non-existent feature.
pub fn derive_dependencies(model: &Model) -> ModelResult<BTreeMap<FeatureId, Vec<FeatureId>>> {
    let by_id: BTreeMap<&FeatureId, &crate::model::Feature> =
        model.features.iter().map(|f| (&f.id, f)).collect();
    let mut deps: BTreeMap<FeatureId, Vec<FeatureId>> = BTreeMap::new();
    for f in &model.features {
        let mut d = Vec::new();
        // Validate FeatureRef parameters reference existing features
        for (_role, param) in &f.parameters {
            if let ParameterValue::FeatureRef { feature } = param {
                if !by_id.contains_key(feature) {
                    return Err(ModelError::ReferenceInvalidated(format!(
                        "feature {} references non-existent feature {} via parameter",
                        f.id.0, feature.0
                    )));
                }
                d.push(feature.clone());
            }
        }
        for input in &f.inputs {
            if input.source_feature == f.id {
                continue; // self-reference ignored
            }
            if !by_id.contains_key(&input.source_feature) {
                return Err(ModelError::ReferenceInvalidated(format!(
                    "feature {} references non-existent feature {} via input",
                    f.id.0, input.source_feature.0
                )));
            }
            d.push(input.source_feature.clone());
        }
        for r in &f.source_refs {
            if let Origin::Generated { feature, .. } = &r.origin {
                if feature != &f.id {
                    if !by_id.contains_key(feature) {
                        return Err(ModelError::ReferenceInvalidated(format!(
                            "feature {} references non-existent feature {} via source_ref",
                            f.id.0, feature.0
                        )));
                    }
                    d.push(feature.clone());
                }
            }
        }
        d.sort();
        d.dedup();
        deps.insert(f.id.clone(), d);
    }
    Ok(deps)
}

/// A min-heap key that orders features by `(authored_index, id_bytes)`.
#[derive(PartialEq, Eq)]
struct TieKey {
    authored: usize,
    id: FeatureId,
}

impl Ord for TieKey {
    fn cmp(&self, o: &Self) -> Ordering {
        (self.authored, &self.id).cmp(&(o.authored, &o.id))
    }
}
impl PartialOrd for TieKey {
    fn partial_cmp(&self, o: &Self) -> Option<Ordering> {
        Some(self.cmp(o))
    }
}

/// Deterministically order all features of the model via Kahn's algorithm.
///
/// Returns an error if the dependency graph contains a cycle. The tie-break makes
/// the result stable and reproducible. (Suppression/blocking is handled by the
/// regeneration planner, not here — this orders the full feature set.)
pub fn deterministic_order(model: &Model) -> ModelResult<Vec<FeatureId>> {
    let deps = derive_dependencies(model)?;
    let by_id: BTreeMap<&FeatureId, usize> = model
        .features
        .iter()
        .map(|f| (&f.id, f.authored_index))
        .collect();

    // adjacency: source -> targets; in-degree per target.
    let mut adj: BTreeMap<FeatureId, Vec<FeatureId>> = BTreeMap::new();
    let mut indeg: BTreeMap<FeatureId, usize> = BTreeMap::new();
    for f in &model.features {
        adj.entry(f.id.clone()).or_default();
        indeg.entry(f.id.clone()).or_insert(0);
    }
    for (target, sources) in &deps {
        for s in sources {
            adj.entry(s.clone()).or_default().push(target.clone());
            *indeg.entry(target.clone()).or_insert(0) += 1;
        }
    }

    let mut heap: BinaryHeap<std::cmp::Reverse<TieKey>> = BinaryHeap::new();
    for (id, deg) in &indeg {
        if *deg == 0 {
            let authored = *by_id.get(id).unwrap_or(&usize::MAX);
            heap.push(std::cmp::Reverse(TieKey {
                authored,
                id: id.clone(),
            }));
        }
    }

    let mut order = Vec::new();
    while let Some(std::cmp::Reverse(key)) = heap.pop() {
        order.push(key.id.clone());
        if let Some(neighbors) = adj.get(&key.id) {
            for m in neighbors {
                let e = indeg.get_mut(m).expect("indeg key exists");
                *e -= 1;
                if *e == 0 {
                    let authored = *by_id.get(m).unwrap_or(&usize::MAX);
                    heap.push(std::cmp::Reverse(TieKey {
                        authored,
                        id: m.clone(),
                    }));
                }
            }
        }
    }

    if order.len() != model.features.len() {
        let stuck: Vec<String> = indeg
            .iter()
            .filter(|(_, d)| **d > 0)
            .map(|(k, _)| k.to_string())
            .collect();
        return Err(ModelError::DependencyCycle(stuck.join(", ")));
    }
    Ok(order)
}

/// Does `target` transitively depend on any feature in `blocked`?
/// Used by the regeneration planner to mark blocked features.
pub fn depends_on_any(
    model: &Model,
    target: &FeatureId,
    blocked: &std::collections::HashSet<FeatureId>,
) -> bool {
    let deps = match derive_dependencies(model) {
        Ok(d) => d,
        Err(_) => return false,
    };
    let mut stack: Vec<FeatureId> = vec![target.clone()];
    let mut visited = std::collections::HashSet::new();
    while let Some(cur) = stack.pop() {
        if !visited.insert(cur.clone()) {
            continue;
        }
        if blocked.contains(&cur) && &cur != target {
            return true;
        }
        if let Some(sources) = deps.get(&cur) {
            stack.extend(sources.iter().cloned());
        }
    }
    false
}
