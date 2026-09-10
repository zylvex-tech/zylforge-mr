//! Topological identity: persistent `EntityRef`s and the derived topology summary.
//!
//! Mirrors `05_TOPOLOGICAL_IDENTITY_DESIGN.md`. `EntityRef`s are persistent
//! engineering references; they MUST NOT embed raw, transient kernel topology ids
//! as their authority. The persisted identity is feature-origin based; the actual
//! transient topology id (a raw `u64`/`TShape` pointer) is resolved at runtime by
//! the kernel and never persisted.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

/// The kind of topological entity an `EntityRef` denotes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EntityRefKind {
    Vertex,
    Edge,
    Face,
    Body,
    Sketch,
}

/// Where an `EntityRef` originated. A generated ref is tied to the feature that
/// created it (and a per-feature slot); an imported ref is tied to an import.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "origin", rename_all = "snake_case")]
pub enum Origin {
    Generated {
        feature: crate::model::FeatureId,
        role: String,
        slot: usize,
    },
    Imported {
        import: String,
        slot: usize,
    },
}

/// Resolution state after regeneration. A reference that no longer maps is
/// `Invalidated` (named reason); an ambiguous mapping is `Ambiguous` (named reason).
/// Both fail visibly and safely — they are never silently dropped.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(tag = "resolution", rename_all = "snake_case")]
pub enum EntityResolution {
    #[default]
    Resolved,
    Invalidated {
        reason: String,
    },
    Ambiguous {
        reason: String,
    },
}

/// A persistent engineering reference to a topological entity.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct EntityRef {
    pub kind: EntityRefKind,
    pub origin: Origin,
    /// Opaque descriptor (e.g. a stable per-feature label). NOT a raw kernel pointer.
    pub descriptor: String,
    #[serde(default)]
    pub resolution: EntityResolution,
}

impl EntityRef {
    /// A resolved, generated reference.
    pub fn generated(
        feature: crate::model::FeatureId,
        role: impl Into<String>,
        slot: usize,
        descriptor: impl Into<String>,
    ) -> Self {
        EntityRef {
            kind: EntityRefKind::Body,
            origin: Origin::Generated {
                feature,
                role: role.into(),
                slot,
            },
            descriptor: descriptor.into(),
            resolution: EntityResolution::Resolved,
        }
    }

    /// Mark this reference invalidated with a reason (visible, safe failure).
    pub fn invalidate(&mut self, reason: impl Into<String>) {
        self.resolution = EntityResolution::Invalidated {
            reason: reason.into(),
        };
    }

    /// Mark this reference ambiguous with a reason (visible, safe failure).
    pub fn mark_ambiguous(&mut self, reason: impl Into<String>) {
        self.resolution = EntityResolution::Ambiguous {
            reason: reason.into(),
        };
    }
}

/// DERIVED summary of generated topology. The full `EntityRef` set is recomputed on
/// every regeneration; only this compact summary is persisted (ratified X1).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct DerivedTopologySummary {
    pub count: usize,
    pub topology_digest: String,
}

impl DerivedTopologySummary {
    /// Digest a set of STABLE topology descriptors.
    ///
    /// Descriptors are sorted before hashing, so the digest is independent of the
    /// order the kernel happened to enumerate topology in. They are joined with the
    /// ASCII unit separator (0x1F) so descriptor text cannot forge a boundary — the
    /// same discipline the audit chain uses.
    ///
    /// The caller is responsible for the property that makes this useful: a
    /// descriptor must NOT embed a raw kernel topology id. Those are `TShape`
    /// pointer values that move with address-space layout on every process, so a
    /// digest over them would differ on every run and be worthless for comparing a
    /// regenerated model against a persisted one. See
    /// [`crate::geometry::stable_topology_descriptors`] for the geometry-side
    /// derivation that honours this.
    pub fn from_descriptors<I, S>(descriptors: I) -> Self
    where
        I: IntoIterator<Item = S>,
        S: AsRef<str>,
    {
        let mut items: Vec<String> = descriptors
            .into_iter()
            .map(|d| d.as_ref().to_string())
            .collect();
        items.sort();
        let count = items.len();
        let canonical = items.join("\u{1f}");
        let digest = Sha256::digest(canonical.as_bytes());
        DerivedTopologySummary {
            count,
            topology_digest: digest.iter().map(|b| format!("{b:02x}")).collect(),
        }
    }

    /// True when this summary has actually been computed rather than defaulted.
    /// A summary that was never derived must not be mistaken for "no topology".
    pub fn is_computed(&self) -> bool {
        !self.topology_digest.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn digest_is_order_independent() {
        let a = DerivedTopologySummary::from_descriptors(["face:1", "face:2", "edge:3"]);
        let b = DerivedTopologySummary::from_descriptors(["edge:3", "face:2", "face:1"]);
        assert_eq!(a.topology_digest, b.topology_digest);
        assert_eq!(a.count, 3);
    }

    #[test]
    fn different_topology_yields_a_different_digest() {
        let a = DerivedTopologySummary::from_descriptors(["face:1", "face:2"]);
        let b = DerivedTopologySummary::from_descriptors(["face:1", "face:3"]);
        assert_ne!(a.topology_digest, b.topology_digest);
    }

    #[test]
    fn separator_prevents_boundary_forgery() {
        // Without a separator, ["ab","c"] and ["a","bc"] would hash identically.
        let a = DerivedTopologySummary::from_descriptors(["ab", "c"]);
        let b = DerivedTopologySummary::from_descriptors(["a", "bc"]);
        assert_ne!(a.topology_digest, b.topology_digest);
    }

    #[test]
    fn default_is_not_mistaken_for_computed() {
        assert!(!DerivedTopologySummary::default().is_computed());
        assert!(DerivedTopologySummary::from_descriptors(["x"]).is_computed());
    }

    #[test]
    fn empty_topology_still_produces_a_digest() {
        let empty = DerivedTopologySummary::from_descriptors(Vec::<String>::new());
        assert_eq!(empty.count, 0);
        assert!(
            empty.is_computed(),
            "an empty-but-derived summary is distinguishable from a never-derived one"
        );
    }
}
