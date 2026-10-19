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
        for param in f.parameters.values() {
            if let ParameterValue::FeatureRef { feature } = param {
                if !by_id.contains_key(feature) {
                    // D1.5: a FeatureRef targeting a PRINCIPAL DATUM is always
                    // resolvable — the datum system is a deterministic virtual
                    // reference layer present in every model (see model::datum).
                    // It contributes no ordering edge (datums have no
                    // dependencies of their own), but the reference is still
                    // validated here so a datum id can never silently pass.
                    if crate::model::datum::is_datum_id(&feature.0) {
                        continue;
                    }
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

// ---------------------------------------------------------------------------
// Wave C regression tests: dependency graph + regeneration ordering
//
// Direct unit coverage for the graph primitives the regeneration planner leans
// on. End-to-end propagation (upstream edit → dependent regen, suppression
// blocking, parent failure fail-closed, save/reopen) is covered in
// `history_tests.rs`; these tests pin the graph semantics themselves.
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{EntityRef, Feature, FeatureInput, FeatureKind, ModelId};

    fn fid(s: &str) -> FeatureId {
        FeatureId::from_string(s)
    }

    fn feature(id: &str, authored: usize) -> Feature {
        let mut f = Feature::new(fid(id), FeatureKind::WorkPlane);
        f.authored_index = authored;
        f
    }

    fn model_with(features: Vec<Feature>) -> Model {
        let mut m = Model::new(ModelId::from_string("m-graph"));
        m.features = features;
        m
    }

    /// Edges must be derived from all three reference channels: `inputs`,
    /// `FeatureRef` parameters, and `Generated`-origin `source_refs`.
    #[test]
    fn dependencies_come_from_inputs_params_and_source_refs() {
        let mut input_child = feature("f-input-child", 1);
        input_child.inputs.push(FeatureInput {
            source_feature: fid("f-base"),
            slot: "profile".into(),
            body_key: None,
        });
        let mut param_child = feature("f-param-child", 2);
        param_child.parameters.insert(
            "plane_feature".into(),
            ParameterValue::feature_ref(fid("f-base")),
        );
        let mut ref_child = feature("f-ref-child", 3);
        ref_child.source_refs.push(EntityRef::generated(
            fid("f-base"),
            "body",
            0,
            "face:n=1:edges=x",
        ));

        let m = model_with(vec![
            feature("f-base", 0),
            input_child,
            param_child,
            ref_child,
        ]);
        let deps = derive_dependencies(&m).expect("valid references must derive");

        assert_eq!(deps.get(&fid("f-base")), Some(&vec![]));
        assert_eq!(
            deps.get(&fid("f-input-child")),
            Some(&vec![fid("f-base")]),
            "input channel must produce a dependency edge"
        );
        assert_eq!(
            deps.get(&fid("f-param-child")),
            Some(&vec![fid("f-base")]),
            "FeatureRef parameter channel must produce a dependency edge"
        );
        assert_eq!(
            deps.get(&fid("f-ref-child")),
            Some(&vec![fid("f-base")]),
            "Generated-origin source_ref channel must produce a dependency edge"
        );
    }

    /// Self-references are ignored and duplicate edges collapse — a feature that
    /// references itself (or repeats a reference) must not create a cycle or
    /// double-count in-degree.
    #[test]
    fn self_edges_are_ignored_and_duplicates_collapse() {
        let mut selfy = feature("f-selfy", 0);
        selfy.inputs.push(FeatureInput {
            source_feature: fid("f-selfy"),
            slot: "profile".into(),
            body_key: None,
        });
        selfy.source_refs.push(EntityRef::generated(
            fid("f-selfy"),
            "body",
            0,
            "face:n=1:edges=x",
        ));

        let mut twice = feature("f-twice", 1);
        twice.inputs.push(FeatureInput {
            source_feature: fid("f-base"),
            slot: "profile".into(),
            body_key: None,
        });
        twice.inputs.push(FeatureInput {
            source_feature: fid("f-base"),
            slot: "tool".into(),
            body_key: None,
        });

        let m = model_with(vec![feature("f-base", 2), selfy, twice]);
        let deps = derive_dependencies(&m).expect("self reference must be ignored");

        assert_eq!(
            deps.get(&fid("f-selfy")),
            Some(&vec![]),
            "a self-edge must not be recorded"
        );
        assert_eq!(
            deps.get(&fid("f-twice")),
            Some(&vec![fid("f-base")]),
            "duplicate edges must dedup"
        );
        // And the order must not treat the self-reference as a cycle. Note the
        // dependency order OVERRIDES the authored index: f-base (authored 2)
        // precedes its dependent f-twice (authored 1).
        assert_eq!(
            deterministic_order(&m).expect("no cycle"),
            vec![fid("f-selfy"), fid("f-base"), fid("f-twice")]
        );
    }

    /// Every reference channel fails CLOSED when it names a feature that does
    /// not exist — no dangling dependency may silently vanish.
    #[test]
    fn missing_references_fail_closed_on_every_channel() {
        let mut by_input = feature("f-by-input", 0);
        by_input.inputs.push(FeatureInput {
            source_feature: fid("f-ghost"),
            slot: "profile".into(),
            body_key: None,
        });
        let mut by_param = feature("f-by-param", 0);
        by_param.parameters.insert(
            "plane_feature".into(),
            ParameterValue::feature_ref(fid("f-ghost")),
        );
        let mut by_ref = feature("f-by-ref", 0);
        by_ref.source_refs.push(EntityRef::generated(
            fid("f-ghost"),
            "body",
            0,
            "face:n=1:edges=x",
        ));

        for (label, f) in [
            ("input", by_input),
            ("parameter", by_param),
            ("source_ref", by_ref),
        ] {
            let m = model_with(vec![f]);
            let err = derive_dependencies(&m)
                .expect_err(&format!("dangling {label} reference must fail closed"));
            let msg = err.to_string();
            assert!(
                msg.contains("non-existent feature"),
                "{label} channel error must name the problem: {msg}"
            );
        }
    }

    /// Kahn ordering must place dependencies before dependents, and break ties
    /// by `(authored_index, id)` — reproducibly.
    #[test]
    fn order_respects_dependencies_then_authored_index_ties() {
        let mut b = feature("f-b", 1);
        b.inputs.push(FeatureInput {
            source_feature: fid("f-a"),
            slot: "profile".into(),
            body_key: None,
        });
        let mut c = feature("f-c", 2);
        c.inputs.push(FeatureInput {
            source_feature: fid("f-b"),
            slot: "profile".into(),
            body_key: None,
        });
        // Independent features with authored indices interleaved between the
        // chain members: they must slot in by authored index.
        let m = model_with(vec![
            c,
            b,
            feature("f-a", 0),
            feature("f-m", 5),
            feature("f-z", 9),
        ]);

        let order = deterministic_order(&m).expect("acyclic model must order");
        assert_eq!(
            order,
            vec![fid("f-a"), fid("f-b"), fid("f-c"), fid("f-m"), fid("f-z"),],
            "dependency order first, authored-index tie-break for independents"
        );

        // Determinism: the same model yields the same order, twice.
        let again = deterministic_order(&m).expect("acyclic model must order");
        assert_eq!(order, again);
    }

    /// A dependency cycle must fail closed with the stuck features named —
    /// the planner must never silently pick an arbitrary evaluation order.
    #[test]
    fn cycle_fails_closed_naming_the_stuck_features() {
        let mut x = feature("f-x", 0);
        x.inputs.push(FeatureInput {
            source_feature: fid("f-y"),
            slot: "profile".into(),
            body_key: None,
        });
        let mut y = feature("f-y", 1);
        y.inputs.push(FeatureInput {
            source_feature: fid("f-x"),
            slot: "profile".into(),
            body_key: None,
        });
        let m = model_with(vec![x, y, feature("f-ok", 2)]);

        let err = deterministic_order(&m).expect_err("cyclic model must fail");
        let msg = err.to_string();
        assert!(
            msg.contains("f-x") && msg.contains("f-y"),
            "cycle error must name the stuck features: {msg}"
        );
        assert!(
            !msg.contains("f-ok"),
            "features outside the cycle are not stuck: {msg}"
        );
    }

    /// `depends_on_any` sees direct edges, transitive chains, excludes the
    /// target itself, and returns false for unrelated features.
    #[test]
    fn depends_on_any_is_transitive_and_excludes_the_target_itself() {
        let mut b = feature("f-b", 1);
        b.inputs.push(FeatureInput {
            source_feature: fid("f-a"),
            slot: "profile".into(),
            body_key: None,
        });
        let mut c = feature("f-c", 2);
        c.inputs.push(FeatureInput {
            source_feature: fid("f-b"),
            slot: "profile".into(),
            body_key: None,
        });
        let m = model_with(vec![feature("f-a", 0), b, c, feature("f-z", 3)]);

        let a = fid("f-a");
        let blocked: std::collections::HashSet<FeatureId> = [a.clone()].into_iter().collect();

        assert!(
            depends_on_any(&m, &fid("f-b"), &blocked),
            "direct dependency must be detected"
        );
        assert!(
            depends_on_any(&m, &fid("f-c"), &blocked),
            "transitive dependency must be detected"
        );
        assert!(
            !depends_on_any(&m, &fid("f-z"), &blocked),
            "unrelated feature must not be reported as blocked"
        );
        assert!(
            !depends_on_any(&m, &a, &blocked),
            "the target itself being blocked must not self-report (planner handles the root separately)"
        );
    }
}
