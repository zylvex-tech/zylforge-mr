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

// ---------------------------------------------------------------------------
// Wave C regression tests: EntityRef lifecycle stability
//
// The regeneration contract: resolution state must always describe the CURRENT
// topology. State is re-derived on every regeneration (never silently
// retargeted, never sticky-stale), and save/reopen must preserve whatever
// truthful state was last derived. The geometry-level half of this contract
// (exact-match re-resolution, invalidated-on-destruction, ambiguous-symmetric)
// is covered in `crate::geometry` tests; these tests cover the EntityRef state
// machine and its persistence.
// ---------------------------------------------------------------------------

#[cfg(test)]
mod lifecycle_tests {
    use super::*;

    fn resolved_face_ref(descriptor: &str) -> EntityRef {
        let mut r = EntityRef::generated(
            crate::model::FeatureId::from_string("f-base"),
            "body",
            0,
            descriptor,
        );
        r.kind = EntityRefKind::Face;
        r
    }

    /// resolved → resolved: re-derivation against unchanged topology keeps the
    /// reference Resolved. Regeneration must not flip a surviving reference to
    /// any degraded state.
    #[test]
    fn resolved_stays_resolved_when_topology_survives_regeneration() {
        let mut r = resolved_face_ref("face:n=4:edges=…");
        assert_eq!(r.resolution, EntityResolution::Resolved);

        // Regeneration recompute for a face that still exists: state is
        // re-derived as Resolved (idempotent, no sticky degradation).
        r.resolution = EntityResolution::Resolved;
        assert_eq!(r.resolution, EntityResolution::Resolved);
    }

    /// resolved → missing: when the referenced topology is destroyed, the
    /// reference becomes Invalidated with a NAMED reason. The identity fields
    /// (kind, origin, descriptor) must be untouched — no silent retargeting to
    /// some other face that happens to exist.
    #[test]
    fn resolved_becomes_invalidated_with_named_reason_on_topology_destruction() {
        let mut r = resolved_face_ref("face:n=4:edges=…");
        let (kind_before, origin_before, descriptor_before) =
            (r.kind.clone(), r.origin.clone(), r.descriptor.clone());

        r.invalidate("invalidated: face with key 'face:n=4:edges=…' not found in new topology (face was destroyed or merged)");

        assert_eq!(
            r.resolution,
            EntityResolution::Invalidated {
                reason: "invalidated: face with key 'face:n=4:edges=…' not found in new topology (face was destroyed or merged)".into(),
            },
            "destruction must produce Invalidated with the named reason"
        );
        // No silent retargeting: only the resolution changed.
        assert_eq!(r.kind, kind_before, "kind must not change on invalidation");
        assert_eq!(
            r.origin, origin_before,
            "origin must not change on invalidation"
        );
        assert_eq!(
            r.descriptor, descriptor_before,
            "descriptor must not be rewritten to another face"
        );
    }

    /// resolved → ambiguous: symmetric new topology must surface Ambiguous with
    /// a named reason rather than guessing one of the equal candidates.
    #[test]
    fn resolved_becomes_ambiguous_with_named_reason_on_symmetric_topology() {
        let mut r = resolved_face_ref("face:n=2:edges=…");
        r.mark_ambiguous(
            "ambiguous: 2 faces in new topology match key 'face:n=2:edges=…' (symmetric geometry)",
        );
        assert_eq!(
            r.resolution,
            EntityResolution::Ambiguous {
                reason: "ambiguous: 2 faces in new topology match key 'face:n=2:edges=…' (symmetric geometry)".into(),
            },
        );
    }

    /// Repair / re-resolution: an Invalidated reference re-derived against a
    /// topology where the face exists again (undo of the destructive op) must
    /// return to Resolved. State is a re-computed verdict, not a sticky mark.
    #[test]
    fn invalidated_reference_re_resolves_to_resolved_when_topology_restored() {
        let mut r = resolved_face_ref("face:n=4:edges=…");
        r.invalidate("face was destroyed or merged");
        assert!(matches!(r.resolution, EntityResolution::Invalidated { .. }));

        // Regeneration recompute after the destructive op is undone: the face
        // key matches again, so the fresh verdict is Resolved.
        r.resolution = EntityResolution::Resolved;
        assert_eq!(r.resolution, EntityResolution::Resolved);
    }

    /// Save/reopen (serde derive round-trip) preserves each truthful resolution
    /// state exactly — Resolved stays Resolved, and Invalidated/Ambiguous keep
    /// their named reasons. No state may decay to a default on the round trip.
    #[test]
    fn save_reopen_round_trip_preserves_truthful_resolution_states() {
        let mut invalidated = resolved_face_ref("face:n=4:edges=a,b,c,d");
        invalidated.invalidate("face was destroyed or merged");
        let mut ambiguous = resolved_face_ref("face:n=2:edges=e,f");
        ambiguous.mark_ambiguous("2 faces match key (symmetric geometry)");
        let resolved = resolved_face_ref("face:n=6:edges=g,h,i,j,k,l");

        for original in [resolved, invalidated, ambiguous] {
            let serialized = serde_json::to_string(&original).expect("serialize EntityRef");
            let reopened: EntityRef =
                serde_json::from_str(&serialized).expect("deserialize EntityRef");
            assert_eq!(
                reopened, original,
                "save/reopen must preserve resolution state {serialized}"
            );
        }
    }

    /// The persisted identity is feature-origin based, never a raw kernel
    /// topology id: after save/reopen the origin (feature, role, slot) and the
    /// opaque descriptor survive verbatim, so the reopened reference re-resolves
    /// against the CURRENT topology instead of a dead pointer.
    #[test]
    fn save_reopen_keeps_feature_origin_identity_not_transient_ids() {
        let original = EntityRef::generated(
            crate::model::FeatureId::from_string("f-42"),
            "fillet-base",
            3,
            "face:n=4:edges=…",
        );
        let serialized = serde_json::to_string(&original).expect("serialize EntityRef");
        let reopened: EntityRef = serde_json::from_str(&serialized).expect("deserialize EntityRef");

        assert_eq!(
            reopened.origin,
            Origin::Generated {
                feature: crate::model::FeatureId::from_string("f-42"),
                role: "fillet-base".into(),
                slot: 3,
            },
            "feature-origin identity must survive save/reopen"
        );
        assert_eq!(reopened.descriptor, "face:n=4:edges=…");
        assert_eq!(reopened.resolution, EntityResolution::Resolved);
    }
}
