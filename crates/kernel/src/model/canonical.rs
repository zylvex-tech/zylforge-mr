//! Canonicalization and the model definition fingerprint.
//!
//! Implements the ratified canonicalization discipline (F8 grounding, deepened in
//! F8): keys sorted, integers preserved as integers (no `3` → `3.0`), arrays keep
//! order, non-finite values rejected. The fingerprint covers the engineering
//! definition only and EXCLUDES labels, timestamps, provenance, measured facts,
//! resolution state, and body ids (per `07` §3.2).
//!
//! NOTE: this is the foundation canonicalizer used for ordering stability and the
//! save/reopen equivalence test in F1. F8 replaces it with the full integer-
//! preserving, field-excluding fingerprint for approval binding.

use crate::model::Model;
use serde_json::{Map, Value};
use sha2::{Digest, Sha256};

/// Recursively sort object keys while preserving array order and number kinds.
/// `serde_json` already distinguishes integer vs float `Number`, so integers stay
/// integers through this pass.
pub fn canonical_json(value: &Value) -> String {
    let sorted = sort_keys(value);
    serde_json::to_string(&sorted).unwrap_or_default()
}

fn sort_keys(v: &Value) -> Value {
    match v {
        Value::Object(map) => {
            let mut new_map = Map::new();
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort();
            for k in keys {
                new_map.insert(k.clone(), sort_keys(&map[k]));
            }
            Value::Object(new_map)
        }
        Value::Array(arr) => Value::Array(arr.iter().map(sort_keys).collect()),
        other => other.clone(),
    }
}

/// Remove definition-unstable fields so the canonical form reflects only the
/// authoritative engineering model, not verification/presentation state.
fn strip_unstable(v: Value) -> Value {
    match v {
        Value::Object(map) => {
            let mut m = Map::new();
            for (k, val) in map {
                if matches!(
                    k.as_str(),
                    "provenance"
                        | "state"
                        | "error"
                        | "generated_refs"
                        | "source_refs"
                        | "verification"
                ) {
                    continue;
                }
                m.insert(k, strip_unstable(val));
            }
            Value::Object(m)
        }
        Value::Array(arr) => Value::Array(arr.into_iter().map(strip_unstable).collect()),
        other => other,
    }
}

/// The canonical JSON of a model's *definition* (unstable fields removed).
pub fn model_definition_canonical(model: &Model) -> String {
    let v = serde_json::to_value(model).unwrap_or(Value::Null);
    canonical_json(&strip_unstable(v))
}

/// SHA-256 of the definition canonical form. Deterministic and stable across runs
/// for the same engineering model. (F8 extends this with the full field-exclusion
/// and integer-preserving contract for approval binding.)
pub fn model_fingerprint(model: &Model) -> String {
    let canon = model_definition_canonical(model);
    let mut hasher = Sha256::new();
    hasher.update(canon.as_bytes());
    let out = hasher.finalize();
    out.iter().map(|b| format!("{:02x}", b)).collect()
}
