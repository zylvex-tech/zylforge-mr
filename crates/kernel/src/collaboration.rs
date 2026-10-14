//! Semantic engineering collaboration domain.
//!
//! The authority-aware layer above [`crate::sync::SyncEngine`]. SyncEngine
//! provides generic CRDT merge infrastructure (how bytes move and merge);
//! this module defines **what** may be synchronized, **under what authority**,
//! and what must **not** be promoted by a remote peer through last-writer-wins.
//!
//! # Authority classification
//!
//! Every field in a collaboration document carries one of four authority
//! classes, mirroring the master engineering prompt's collaboration model:
//!
//! - **Collaborative** — user-authored/shared engineering definition (project
//!   name, parameters, features, constraint definitions). Remote peers may
//!   authoritatively supply this.
//! - **LocalOnly** — machine/session state (filesystem paths, viewport,
//!   selection). Never automatically synchronized.
//! - **KernelDerived** — evidence that must be recomputed by trusted native
//!   code (source fingerprint, model fingerprint, measurements, verification
//!   results). A remote peer's copy is **not** authoritative truth.
//! - **Governed** — approval/release/review information requiring explicit
//!   lifecycle rules (review state, approval records, release certificates,
//!   revision lifecycle). Cannot be silently advanced by CRDT merge.
//!
//! # What this module does NOT do
//!
//! * It does not implement transport (local-file, HTTP, cloud).
//! * It does not implement the old four SyncPanel commands.
//! * It does not synchronize process-local HMAC [`crate::approval::ApprovalToken`]s.
//! * It does not advance engineering lifecycle status without governed authority.
//! * It does not treat remote kernel-derived evidence as authoritative.
//!
//! # Relationship to existing types
//!
//! This module reuses [`crate::model::ProjectId`], [`crate::model::ModelId`],
//! and [`crate::eim::Constraint`] / [`crate::eim::ConstraintType`] — it does
//! not introduce parallel identifier or constraint types. The model definition
//! fingerprint ([`crate::model::model_fingerprint`]) is referenced as
//! kernel-derived evidence, not duplicated.

use crate::eim::Constraint;
use crate::model::{ModelId, ProjectId};
use crate::sync::SyncEngine;
use crate::KernelError;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use thiserror::Error;

/// Schema version for the collaboration document contract.
///
/// Following the same `version: u32` pattern as [`crate::release::RELEASE_CERTIFICATE_VERSION`]
/// and [`crate::model::provenance::ATTESTATION_VERSION`].
pub const COLLABORATION_DOCUMENT_VERSION: u32 = 1;

/// Maximum allowed lengths to prevent abuse of sync payloads.
const MAX_PROJECT_NAME_LEN: usize = 256;
const MAX_REVISION_ID_LEN: usize = 128;
const MAX_CONSTRAINTS: usize = 1000;

// ---------------------------------------------------------------------------
// Authority classification
// ---------------------------------------------------------------------------

/// The authority class of a collaboration field.
///
/// Determines whether a remote peer may authoritatively supply a field's
/// value through CRDT merge, or whether the field must be recomputed,
/// governed, or kept local.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AuthorityClass {
    /// User-authored/shared engineering definition. Remote peers may supply.
    Collaborative,
    /// Machine/session state. Never automatically synchronized.
    LocalOnly,
    /// Evidence recomputed by trusted native code. Remote copies are
    /// non-authoritative — the kernel re-verifies on import.
    KernelDerived,
    /// Approval/release/review information requiring explicit lifecycle rules.
    /// Cannot be silently advanced by CRDT last-writer-wins.
    Governed,
}

// ---------------------------------------------------------------------------
// Engineering lifecycle
// ---------------------------------------------------------------------------

/// The six-state engineering lifecycle.
///
/// Collaboration may synchronize *information* about lifecycle status, but
/// the status itself is **governed**: a remote peer cannot advance a
/// project from `Draft` to `Approved` through a CRDT merge. The
/// [`CollaborationDocument::validate_import`] function enforces this.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
#[derive(Default)]
pub enum EngineeringStatus {
    #[default]
    Draft,
    Calculated,
    Validated,
    Reviewed,
    Approved,
    Released,
}

impl EngineeringStatus {
    /// The ordinal position in the lifecycle, for escalation checks.
    /// A higher number means further along the lifecycle.
    pub fn ordinal(self) -> u8 {
        match self {
            EngineeringStatus::Draft => 0,
            EngineeringStatus::Calculated => 1,
            EngineeringStatus::Validated => 2,
            EngineeringStatus::Reviewed => 3,
            EngineeringStatus::Approved => 4,
            EngineeringStatus::Released => 5,
        }
    }

    /// Whether this status represents a consequential authority state that
    /// must never be silently advanced by collaboration.
    pub fn is_consequential(self) -> bool {
        matches!(
            self,
            EngineeringStatus::Reviewed | EngineeringStatus::Approved | EngineeringStatus::Released
        )
    }
}


// ---------------------------------------------------------------------------
// Collaborative definition
// ---------------------------------------------------------------------------

/// A model-level parameter that is collaborative (user-authored).
///
/// This is a *projection* of the collaborative subset of
/// [`crate::model::Parameter`] — it contains only the definition-significant
/// fields, not runtime state. The sync adapter (C2) maps between this and
/// the full model parameter.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CollaborativeParameter {
    pub id: String,
    pub name: String,
    pub unit: String,
    pub value: f64,
}

/// A feature's collaborative definition — the user-authored subset.
///
/// Contains the feature identity, kind, and scalar parameter values. Non-scalar
/// parameters (profiles, edge sets, booleans, feature refs) are serialized as
/// JSON values because they are the model's own typed structures projected
/// through their serde derives — the same approach as v3 serialization. The sync
/// adapter validates these against the real model types on import.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CollaborativeFeature {
    pub id: String,
    pub kind: String,
    pub parameters: BTreeMap<String, serde_json::Value>,
    pub authored_index: usize,
}

/// The user-authored/shared engineering definition.
///
/// This is the set of fields a remote peer may authoritatively supply through
/// collaboration. It deliberately does NOT contain kernel-derived evidence
/// (fingerprints, measurements, verification) or governed state (approval,
/// release, lifecycle) — those live in separate sections of the
/// [`CollaborationDocument`] with distinct authority rules.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct CollaborativeDefinition {
    pub project_name: String,
    pub model_id: ModelId,
    #[serde(default)]
    pub parameters: Vec<CollaborativeParameter>,
    #[serde(default)]
    pub features: Vec<CollaborativeFeature>,
    /// Reuses [`crate::eim::Constraint`] — the authoritative engineering-intent
    /// constraint type. Not a parallel collaboration constraint.
    #[serde(default)]
    pub constraints: Vec<Constraint>,
}

// ---------------------------------------------------------------------------
// Kernel-derived evidence reference
// ---------------------------------------------------------------------------

/// A reference to kernel-derived evidence.
///
/// This is present in the collaboration document for **informational display**
/// and **stale detection** — it lets a peer know what fingerprint the remote
/// peer was looking at when they made their changes. It is explicitly
/// **non-authoritative from a remote peer**: the kernel recomputes the
/// fingerprint on import, and the import validation rejects any document
/// that tries to present derived evidence as collaborative truth.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct KernelEvidenceReference {
    /// The model definition fingerprint the remote peer had.
    /// Recomputed by the kernel on import — never trusted from the wire.
    pub model_fingerprint: String,
    /// Always `true` in a well-formed document. If `false`, the document is
    /// claiming that derived evidence does not need recomputation — validation
    /// rejects this.
    pub recomputed_on_load: bool,
}

// ---------------------------------------------------------------------------
// Governed state
// ---------------------------------------------------------------------------

/// The governed lifecycle and approval state.
///
/// This section is **governed**: it may be present in a collaboration document
/// for informational purposes (so peers can see the current status), but the
/// status cannot be **advanced** by a remote peer through CRDT merge. The
/// [`CollaborationDocument::validate_import`] function enforces this by
/// rejecting imports where the remote status is higher than the local status
/// without explicit governed authority.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct GovernedState {
    #[serde(default)]
    pub status: EngineeringStatus,
    /// Reference to a release certificate ID, if one exists.
    /// The actual [`crate::release::ReleaseCertificate`] is a separate signed
    /// artifact — this is just a reference, not the certificate itself.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub release_certificate_id: Option<String>,
}

// ---------------------------------------------------------------------------
// Collaboration document
// ---------------------------------------------------------------------------

/// The top-level collaboration document — the authority-aware sync unit.
///
/// This is what gets serialized, sent to a remote peer, and validated on
/// import. It is NOT a replacement for the project envelope (desktop
/// persistence, schema v2) or the model v3 document — it is a separate
/// contract that classifies fields by authority and enforces boundaries
/// between collaborative, kernel-derived, and governed domains.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CollaborationDocument {
    pub schema_version: u32,
    pub project_id: ProjectId,
    pub revision_id: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent_revision: Option<String>,
    /// Unix seconds, caller-supplied so validation is deterministic and
    /// never depends on hidden clock state (same discipline as
    /// [`crate::release::ReleaseCertificate::issued_at`] and
    /// [`crate::model::provenance::SubmissionAttestation::issued_at`]).
    pub created_at: u64,

    /// The user-authored/shared engineering definition.
    /// Authority: **Collaborative**.
    pub definition: CollaborativeDefinition,

    /// Kernel-derived evidence reference.
    /// Authority: **KernelDerived** — non-authoritative from remote.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub kernel_evidence: Option<KernelEvidenceReference>,

    /// Governed lifecycle and approval state.
    /// Authority: **Governed** — cannot be advanced by CRDT merge.
    #[serde(default)]
    pub governed: GovernedState,
}

// ---------------------------------------------------------------------------
// Error type
// ---------------------------------------------------------------------------

/// Errors from collaboration document validation.
///
/// Follows the pattern of [`crate::model::ModelError`] — a typed error for
/// the collaboration domain layer.
#[derive(Debug, Error, PartialEq)]
pub enum CollaborationError {
    #[error("COLLAB_SCHEMA: {0}")]
    Schema(String),

    #[error("COLLAB_AUTHORITY: {0}")]
    Authority(String),

    #[error("COLLAB_GOVERNED: {0}")]
    Governed(String),

    #[error("COLLAB_SERIALIZATION: {0}")]
    Serialization(String),
}

pub type CollaborationResult<T> = Result<T, CollaborationError>;

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

impl CollaborationDocument {
    /// Validate the document's structural integrity and authority boundaries.
    ///
    /// This checks:
    /// 1. Supported schema version.
    /// 2. Non-empty project identity.
    /// 3. Non-empty revision identity.
    /// 4. No kernel-derived evidence masquerading in the collaborative definition.
    /// 5. Governed state is present but not claiming consequential authority
    ///    without explicit governed process.
    ///
    /// It does NOT check import-vs-local escalation — that is
    /// [`validate_import`].
    pub fn validate(&self) -> CollaborationResult<()> {
        // 1. Schema version.
        if self.schema_version != COLLABORATION_DOCUMENT_VERSION {
            return Err(CollaborationError::Schema(format!(
                "unsupported collaboration document schema version: {} (expected {})",
                self.schema_version, COLLABORATION_DOCUMENT_VERSION
            )));
        }

        // 2. Project identity.
        if self.project_id.0.is_empty() {
            return Err(CollaborationError::Schema(
                "collaboration document project_id is empty".into(),
            ));
        }
        if self.project_id.0.len() > 128 {
            return Err(CollaborationError::Schema(
                "collaboration document project_id exceeds 128 characters".into(),
            ));
        }

        // 3. Revision identity.
        if self.revision_id.is_empty() {
            return Err(CollaborationError::Schema(
                "collaboration document revision_id is empty".into(),
            ));
        }
        if self.revision_id.len() > MAX_REVISION_ID_LEN {
            return Err(CollaborationError::Schema(format!(
                "collaboration document revision_id exceeds {MAX_REVISION_ID_LEN} characters"
            )));
        }

        // 4. Project name sanity.
        if self.definition.project_name.len() > MAX_PROJECT_NAME_LEN {
            return Err(CollaborationError::Schema(format!(
                "project_name exceeds {MAX_PROJECT_NAME_LEN} characters"
            )));
        }

        // 5. Constraint count sanity.
        if self.definition.constraints.len() > MAX_CONSTRAINTS {
            return Err(CollaborationError::Schema(format!(
                "collaboration document has {} constraints (max {MAX_CONSTRAINTS})",
                self.definition.constraints.len()
            )));
        }

        // 6. Kernel-derived evidence must be in kernel_evidence, NOT in definition.
        //    A document that puts a model_fingerprint into the collaborative
        //    definition is trying to present derived evidence as collaborative
        //    truth — reject it.
        self.validate_no_derived_in_definition()?;

        // 7. Kernel evidence, if present, must claim recomputation.
        if let Some(ref evidence) = self.kernel_evidence {
            if !evidence.recomputed_on_load {
                return Err(CollaborationError::Authority(
                    "kernel evidence claims recomputed_on_load=false; \
                     derived evidence must be recomputed by the kernel"
                        .into(),
                ));
            }
            if evidence.model_fingerprint.is_empty() {
                return Err(CollaborationError::Authority(
                    "kernel evidence model_fingerprint is empty".into(),
                ));
            }
        }

        // 8. Governed state: a collaboration document may carry status for
        //    display, but a document arriving from collaboration must not
        //    already be in a consequential state (Reviewed/Approved/Released)
        //    without explicit governed authority. The validate() check is
        //    structural: it rejects documents where governed status is
        //    consequential AND no release_certificate_id is present for
        //    Released status. The escalation check is in validate_import().
        if self.governed.status == EngineeringStatus::Released
            && self.governed.release_certificate_id.is_none()
        {
            return Err(CollaborationError::Governed(
                "governed status is Released but no release_certificate_id is present".into(),
            ));
        }

        Ok(())
    }

    /// Validate that the collaborative definition does not contain
    /// kernel-derived evidence fields masquerading as collaborative truth.
    ///
    /// The collaborative definition (`project_name`, `parameters`, `features`,
    /// `constraints`) must not carry `model_fingerprint`, `source_fingerprint`,
    /// `verification`, or `measurements` fields. These are kernel-derived and
    /// belong in [`KernelEvidenceReference`].
    fn validate_no_derived_in_definition(&self) -> CollaborationResult<()> {
        // Check feature parameters for derived evidence keys.
        let forbidden_keys = [
            "model_fingerprint",
            "source_fingerprint",
            "verification",
            "measurements",
            "topology_digest",
            "mass",
            "volume",
            "surface_area",
        ];
        for feature in &self.definition.features {
            for key in feature.parameters.keys() {
                if forbidden_keys.contains(&key.as_str()) {
                    return Err(CollaborationError::Authority(format!(
                        "feature '{}' parameter '{}' is kernel-derived evidence \
                         masquerading as collaborative input",
                        feature.id, key
                    )));
                }
            }
        }

        Ok(())
    }

    /// Validate that importing a remote document does not escalate governed
    /// authority beyond the local state.
    ///
    /// This is the CRDT boundary check: a remote peer may synchronize
    /// collaborative definition changes, but may NOT advance the engineering
    /// lifecycle status. If the remote status is higher than the local status,
    /// the import is rejected — governed advancement requires explicit
    /// governed authority (release certificate, attestation, etc.), not
    /// last-writer-wins.
    pub fn validate_import(
        remote: &CollaborationDocument,
        local: &CollaborationDocument,
    ) -> CollaborationResult<()> {
        remote.validate()?;

        // The remote must reference the same project.
        if remote.project_id != local.project_id {
            return Err(CollaborationError::Authority(format!(
                "remote document project_id '{}' does not match local project_id '{}'",
                remote.project_id, local.project_id
            )));
        }

        // Governed status escalation check.
        let local_ordinal = local.governed.status.ordinal();
        let remote_ordinal = remote.governed.status.ordinal();
        if remote_ordinal > local_ordinal {
            return Err(CollaborationError::Governed(format!(
                "remote governed status {:?} (ordinal {}) exceeds local status {:?} \
                 (ordinal {}); governed authority cannot be advanced by CRDT merge",
                remote.governed.status, remote_ordinal, local.governed.status, local_ordinal
            )));
        }

        Ok(())
    }

    /// Deterministic canonical serialization for fingerprinting and
    /// reproducible sync payloads.
    ///
    /// Uses sorted-key canonical JSON, following the same discipline as
    /// [`crate::model::canonical::canonical_json`]. Two semantically
    /// identical documents produce identical bytes.
    pub fn canonical_json(&self) -> String {
        let value = serde_json::to_value(self).unwrap_or(serde_json::Value::Null);
        crate::model::canonical::canonical_json(&value)
    }

    /// Construct a new document with the given project and revision identity.
    /// All other fields default to empty/Draft.
    pub fn new(project_id: ProjectId, revision_id: impl Into<String>) -> Self {
        CollaborationDocument {
            schema_version: COLLABORATION_DOCUMENT_VERSION,
            project_id,
            revision_id: revision_id.into(),
            parent_revision: None,
            created_at: 0,
            definition: CollaborativeDefinition::default(),
            kernel_evidence: None,
            governed: GovernedState::default(),
        }
    }
}

// ---------------------------------------------------------------------------
// Sync adapter (C2)
// ---------------------------------------------------------------------------

/// Prefix for all collaborative fields stored in the SyncEngine CRDT.
/// Prevents collision with non-collaborative keys and makes whitelisted
/// fields auditable at a glance.
const FIELD_PREFIX: &str = "collab.";

const FIELD_SCHEMA_VERSION: &str = "collab.schema_version";
const FIELD_PROJECT_ID: &str = "collab.project_id";
const FIELD_REVISION_ID: &str = "collab.revision_id";
const FIELD_PARENT_REVISION: &str = "collab.parent_revision";
const FIELD_CREATED_AT: &str = "collab.created_at";
const FIELD_PROJECT_NAME: &str = "collab.project_name";
const FIELD_MODEL_ID: &str = "collab.model_id";
const FIELD_PARAMETERS: &str = "collab.parameters";
const FIELD_FEATURES: &str = "collab.features";
const FIELD_CONSTRAINTS: &str = "collab.constraints";

/// The complete whitelist of fields the adapter reads/writes in the SyncEngine.
///
/// Any key not in this set is ignored on read and never written. This is the
/// mechanism that prevents a remote peer from injecting kernel-derived evidence
/// or governed state through the CRDT.
const WHITELISTED_FIELDS: &[&str] = &[
    FIELD_SCHEMA_VERSION,
    FIELD_PROJECT_ID,
    FIELD_REVISION_ID,
    FIELD_PARENT_REVISION,
    FIELD_CREATED_AT,
    FIELD_PROJECT_NAME,
    FIELD_MODEL_ID,
    FIELD_PARAMETERS,
    FIELD_FEATURES,
    FIELD_CONSTRAINTS,
];

/// The sync adapter between [`CollaborationDocument`] and [`SyncEngine`].
///
/// This adapter is the **only** correct way to move collaboration data through
/// the CRDT. It:
///
/// - **Whitelists collaborative fields** — only definition fields are synced.
///   `update_field` is never exposed directly to the renderer.
/// - **Excludes local-only fields** (filesystem paths, viewport, selection) —
///   they are never placed in the CRDT.
/// - **Excludes kernel-derived evidence** (`model_fingerprint`) — the kernel
///   recomputes this on import; a remote peer's copy is never authoritative.
/// - **Excludes governed state** (lifecycle status, release certificate ID) —
///   governed authority cannot be advanced by CRDT last-writer-wins. The local
///   governed state is preserved across sync; the remote's is ignored.
/// - **Validates imports** against governed escalation and project identity
///   mismatch via [`CollaborationDocument::validate_import`].
pub struct CollaborationSyncAdapter {
    engine: SyncEngine,
}

// derivable_impls: the manual impl deliberately routes through `Self::new()`
// (the canonical constructor that establishes the fresh SyncEngine); deriving
// Default would bypass it if `new` ever gains non-default setup.
#[allow(clippy::derivable_impls)]
impl Default for CollaborationSyncAdapter {
    fn default() -> Self {
        Self::new()
    }
}

impl CollaborationSyncAdapter {
    /// Create a new adapter with a fresh SyncEngine.
    pub fn new() -> Self {
        Self {
            engine: SyncEngine::new(),
        }
    }

    /// Create an adapter wrapping an existing SyncEngine (for testing or
    /// recovery from a loaded CRDT state).
    pub fn from_engine(engine: SyncEngine) -> Self {
        Self { engine }
    }

    /// Write the collaborative fields of a document into the sync engine.
    ///
    /// **Only collaborative fields are written.** Kernel evidence
    /// (`kernel_evidence`) and governed state (`governed`) are deliberately
    /// excluded — they are never placed in the CRDT. This is the authority
    /// boundary: a remote peer receiving this patch cannot see, modify, or
    /// escalate governed state or kernel-derived evidence.
    pub fn write_collaborative(&mut self, doc: &CollaborationDocument) -> CollaborationResult<()> {
        self.engine
            .update_field(FIELD_SCHEMA_VERSION, json!(doc.schema_version))
            .map_err(sync_err)?;
        self.engine
            .update_field(FIELD_PROJECT_ID, json!(doc.project_id.0))
            .map_err(sync_err)?;
        self.engine
            .update_field(FIELD_REVISION_ID, json!(doc.revision_id))
            .map_err(sync_err)?;
        match doc.parent_revision.as_deref() {
            Some(parent) => self
                .engine
                .update_field(FIELD_PARENT_REVISION, json!(parent))
                .map_err(sync_err)?,
            // None must REMOVE the key: update_field cannot express absence
            // (Null is stored as the string "null"), and skipping the write
            // would let a stale parent revision survive a Some -> None
            // transition and propagate to remote peers.
            None => self
                .engine
                .remove_field(FIELD_PARENT_REVISION)
                .map_err(sync_err)?,
        }
        self.engine
            .update_field(FIELD_CREATED_AT, json!(doc.created_at))
            .map_err(sync_err)?;
        self.engine
            .update_field(FIELD_PROJECT_NAME, json!(doc.definition.project_name))
            .map_err(sync_err)?;
        self.engine
            .update_field(FIELD_MODEL_ID, json!(doc.definition.model_id.0))
            .map_err(sync_err)?;

        // Complex types: serialize to JSON string so Automerge stores them as
        // scalar strings. The `update_field` method stringifies non-scalar
        // Values, so we pre-serialize to control the encoding exactly.
        let params_json = serde_json::to_string(&doc.definition.parameters)
            .map_err(|e| CollaborationError::Serialization(e.to_string()))?;
        self.engine
            .update_field(FIELD_PARAMETERS, Value::String(params_json))
            .map_err(sync_err)?;

        let features_json = serde_json::to_string(&doc.definition.features)
            .map_err(|e| CollaborationError::Serialization(e.to_string()))?;
        self.engine
            .update_field(FIELD_FEATURES, Value::String(features_json))
            .map_err(sync_err)?;

        let constraints_json = serde_json::to_string(&doc.definition.constraints)
            .map_err(|e| CollaborationError::Serialization(e.to_string()))?;
        self.engine
            .update_field(FIELD_CONSTRAINTS, Value::String(constraints_json))
            .map_err(sync_err)?;

        Ok(())
    }

    /// Read the collaborative fields from the sync engine into a partial
    /// [`CollaborationDocument`].
    ///
    /// **Kernel evidence and governed state are NOT read from the CRDT.**
    /// They default to `None` and `Draft` respectively — the caller must
    /// supply them from local kernel computation and governed authority.
    pub fn read_collaborative(&self) -> CollaborationResult<CollaborationDocument> {
        let schema_version = self.get_u32(FIELD_SCHEMA_VERSION)?;

        // Fail early on unknown schema — a partially understood document is
        // not a collaboration document.
        if schema_version != COLLABORATION_DOCUMENT_VERSION {
            return Err(CollaborationError::Schema(format!(
                "sync document has schema version {schema_version}, expected \
                 {COLLABORATION_DOCUMENT_VERSION}"
            )));
        }

        let project_id = self.get_string(FIELD_PROJECT_ID)?;
        let revision_id = self.get_string(FIELD_REVISION_ID)?;
        let parent_revision = self.get_optional_string(FIELD_PARENT_REVISION)?;
        let created_at = self.get_u64(FIELD_CREATED_AT).unwrap_or(0);
        let project_name = self.get_string(FIELD_PROJECT_NAME)?;
        let model_id = self.get_string(FIELD_MODEL_ID)?;
        let parameters = self.get_json_vec(FIELD_PARAMETERS)?;
        let features = self.get_json_vec(FIELD_FEATURES)?;
        let constraints = self.get_json_vec(FIELD_CONSTRAINTS)?;

        Ok(CollaborationDocument {
            schema_version,
            project_id: ProjectId::from_string(project_id),
            revision_id,
            parent_revision,
            created_at,
            definition: CollaborativeDefinition {
                project_name,
                model_id: ModelId::from_string(model_id),
                parameters,
                features,
                constraints,
            },
            // NOT read from CRDT — caller supplies from kernel/governed authority.
            kernel_evidence: None,
            governed: GovernedState::default(),
        })
    }

    /// Generate a sync patch for remote peers.
    ///
    /// The patch contains only whitelisted collaborative fields. Kernel
    /// evidence and governed state are absent.
    pub fn generate_patch(&mut self) -> CollaborationResult<Vec<u8>> {
        self.engine.generate_patch().map_err(sync_err)
    }

    /// Apply a remote patch, read the merged collaborative state, and
    /// validate the import.
    ///
    /// The `local` document provides the **local** kernel evidence and
    /// governed state — these are **never** overwritten by the CRDT merge.
    /// The merged collaborative definition is combined with the local
    /// evidence/governed state to produce the final document.
    ///
    /// Validation performed:
    /// 1. The remote project_id matches the local project_id.
    /// 2. The remote governed status does not exceed the local governed status.
    ///    (Since governed state is not in the CRDT, the merged document's
    ///    governed status is `Draft` by default — this check catches any
    ///    attempt to inject governed fields through the CRDT.)
    /// 3. The merged document passes structural validation.
    pub fn apply_remote_patch(
        &mut self,
        patch: &[u8],
        local: &CollaborationDocument,
    ) -> CollaborationResult<CollaborationDocument> {
        // Apply the CRDT patch — may fail if the bytes are malformed.
        self.engine.apply_patch(patch).map_err(sync_err)?;

        // Read the merged collaborative fields.
        let merged = self.read_collaborative()?;

        // Validate import: same project, no governed escalation.
        // The merged document has governed: Draft (default), so unless the
        // local is also Draft, this check proves governed state was not
        // escalated by the CRDT merge.
        CollaborationDocument::validate_import(&merged, local)?;

        // Combine merged collaborative fields with LOCAL kernel evidence and
        // governed state — these are NEVER taken from the CRDT.
        let mut result = merged;
        result.kernel_evidence = local.kernel_evidence.clone();
        result.governed = local.governed.clone();

        // Re-validate the combined document structurally.
        result.validate()?;

        Ok(result)
    }

    // ---- Private typed-reading helpers ----

    /// Defense-in-depth: refuse to read any `collab.*` key that is not in
    /// [`WHITELISTED_FIELDS`]. All current keys are whitelisted, so this is
    /// invisible today, but a future collab.* field added without updating
    /// the whitelist fails closed instead of silently round-tripping
    /// unreviewed state through the CRDT.
    fn whitelist_guard(key: &str) -> CollaborationResult<()> {
        if key.starts_with(FIELD_PREFIX) && !WHITELISTED_FIELDS.contains(&key) {
            return Err(CollaborationError::Authority(format!(
                "collaboration field '{key}' uses the '{FIELD_PREFIX}' namespace but is not \
                 whitelisted; refusing to read it"
            )));
        }
        Ok(())
    }

    fn get_string(&self, key: &str) -> CollaborationResult<String> {
        Self::whitelist_guard(key)?;
        match self.engine.get_field(key).map_err(sync_err)? {
            Some(Value::String(s)) => Ok(s),
            Some(other) => Err(CollaborationError::Serialization(format!(
                "field '{key}' expected string, got {other}"
            ))),
            None => Err(CollaborationError::Schema(format!(
                "field '{key}' is missing from sync document"
            ))),
        }
    }

    fn get_optional_string(&self, key: &str) -> CollaborationResult<Option<String>> {
        Self::whitelist_guard(key)?;
        match self.engine.get_field(key).map_err(sync_err)? {
            Some(Value::String(s)) => Ok(Some(s)),
            Some(Value::Null) | None => Ok(None),
            Some(other) => Err(CollaborationError::Serialization(format!(
                "field '{key}' expected optional string, got {other}"
            ))),
        }
    }

    fn get_u32(&self, key: &str) -> CollaborationResult<u32> {
        Self::whitelist_guard(key)?;
        match self.engine.get_field(key).map_err(sync_err)? {
            Some(Value::Number(n)) => n.as_u64().map(|v| v as u32).ok_or_else(|| {
                CollaborationError::Serialization(format!("field '{key}' expected u32, got {n}"))
            }),
            Some(other) => Err(CollaborationError::Serialization(format!(
                "field '{key}' expected number, got {other}"
            ))),
            None => Err(CollaborationError::Schema(format!(
                "field '{key}' is missing from sync document"
            ))),
        }
    }

    fn get_u64(&self, key: &str) -> CollaborationResult<u64> {
        Self::whitelist_guard(key)?;
        Ok(self
            .engine
            .get_field(key)
            .ok()
            .flatten()
            .and_then(|v| v.as_u64())
            .unwrap_or(0))
    }

    fn get_json_vec<T: serde::de::DeserializeOwned>(
        &self,
        key: &str,
    ) -> CollaborationResult<Vec<T>> {
        Self::whitelist_guard(key)?;
        match self.engine.get_field(key).map_err(sync_err)? {
            Some(Value::String(s)) => serde_json::from_str(&s).map_err(|e| {
                CollaborationError::Serialization(format!(
                    "field '{key}' failed to deserialize: {e}"
                ))
            }),
            Some(other) => serde_json::from_value(other).map_err(|e| {
                CollaborationError::Serialization(format!(
                    "field '{key}' failed to deserialize: {e}"
                ))
            }),
            None => Ok(Vec::new()),
        }
    }

    /// Read a raw field value from the CRDT (for testing/debugging only).
    #[cfg(test)]
    fn raw_field(&self, key: &str) -> Option<Value> {
        self.engine.get_field(key).ok().flatten()
    }
}

/// Convert a [`KernelError`] from SyncEngine into a [`CollaborationError`].
fn sync_err(e: KernelError) -> CollaborationError {
    match e {
        KernelError::SyncConflict(msg) => {
            CollaborationError::Schema(format!("sync engine conflict: {msg}"))
        }
        other => CollaborationError::Schema(format!("unexpected kernel error: {other}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::eim::ConstraintType;

    fn valid_document() -> CollaborationDocument {
        let mut doc = CollaborationDocument::new(ProjectId::from_string("proj-001"), "rev-001");
        doc.created_at = 1_000_000;
        doc.definition.project_name = "Test Bracket".into();
        doc.definition.model_id = ModelId::from_string("model-001");
        doc.definition.parameters.push(CollaborativeParameter {
            id: "param-1".into(),
            name: "width".into(),
            unit: "mm".into(),
            value: 100.0,
        });
        doc.definition.features.push(CollaborativeFeature {
            id: "feat-1".into(),
            kind: "primitive_box".into(),
            parameters: BTreeMap::new(),
            authored_index: 0,
        });
        doc.definition.constraints.push(Constraint {
            id: "c1".into(),
            constraint_type: ConstraintType::Manufacturing,
            expression: "mass < 500g".into(),
            validated: false,
        });
        doc.kernel_evidence = Some(KernelEvidenceReference {
            model_fingerprint: "abcdef0123456789".into(),
            recomputed_on_load: true,
        });
        doc
    }

    // ---- Required test: valid collaboration document accepted ----

    #[test]
    fn valid_collaboration_document_accepted() {
        let doc = valid_document();
        assert!(doc.validate().is_ok());
    }

    // ---- Required test: empty/invalid project identity rejected ----

    #[test]
    fn empty_project_identity_rejected() {
        let mut doc = valid_document();
        doc.project_id = ProjectId::from_string("");
        let err = doc.validate().unwrap_err();
        assert!(
            matches!(err, CollaborationError::Schema(msg) if msg.contains("project_id is empty"))
        );
    }

    #[test]
    fn oversized_project_identity_rejected() {
        let mut doc = valid_document();
        doc.project_id = ProjectId::from_string("x".repeat(200));
        let err = doc.validate().unwrap_err();
        assert!(matches!(err, CollaborationError::Schema(msg) if msg.contains("exceeds 128")));
    }

    // ---- Required test: invalid revision identity rejected ----

    #[test]
    fn empty_revision_identity_rejected() {
        let mut doc = valid_document();
        doc.revision_id = String::new();
        let err = doc.validate().unwrap_err();
        assert!(
            matches!(err, CollaborationError::Schema(msg) if msg.contains("revision_id is empty"))
        );
    }

    #[test]
    fn oversized_revision_identity_rejected() {
        let mut doc = valid_document();
        doc.revision_id = "r".repeat(200);
        let err = doc.validate().unwrap_err();
        assert!(
            matches!(err, CollaborationError::Schema(msg) if msg.contains("revision_id exceeds"))
        );
    }

    // ---- Required test: unsupported schema rejected ----

    #[test]
    fn unsupported_schema_rejected() {
        let mut doc = valid_document();
        doc.schema_version = 0;
        assert!(matches!(
            doc.validate().unwrap_err(),
            CollaborationError::Schema(msg) if msg.contains("unsupported") && msg.contains("0")
        ));

        doc.schema_version = 99;
        assert!(matches!(
            doc.validate().unwrap_err(),
            CollaborationError::Schema(msg) if msg.contains("unsupported") && msg.contains("99")
        ));
    }

    // ---- Required test: derived evidence rejected from collaborative input ----

    #[test]
    fn derived_evidence_rejected_from_collaborative_input() {
        let mut doc = valid_document();
        // Sneak a model_fingerprint into a feature's parameters — this is
        // kernel-derived evidence masquerading as collaborative input.
        doc.definition.features[0]
            .parameters
            .insert("model_fingerprint".into(), serde_json::json!("fake-hash"));
        let err = doc.validate().unwrap_err();
        assert!(matches!(err, CollaborationError::Authority(msg)
            if msg.contains("kernel-derived evidence")
            && msg.contains("model_fingerprint")));
    }

    #[test]
    fn derived_measurement_rejected_from_collaborative_input() {
        let mut doc = valid_document();
        doc.definition.features[0]
            .parameters
            .insert("mass".into(), serde_json::json!(42.5));
        let err = doc.validate().unwrap_err();
        assert!(matches!(err, CollaborationError::Authority(msg)
            if msg.contains("kernel-derived")
            && msg.contains("mass")));
    }

    #[test]
    fn kernel_evidence_claiming_no_recomputation_rejected() {
        let mut doc = valid_document();
        doc.kernel_evidence = Some(KernelEvidenceReference {
            model_fingerprint: "abc".into(),
            recomputed_on_load: false,
        });
        let err = doc.validate().unwrap_err();
        assert!(matches!(err, CollaborationError::Authority(msg)
            if msg.contains("recomputed_on_load=false")));
    }

    // ---- Required test: governed fields cannot be promoted by generic merge ----

    #[test]
    fn governed_fields_cannot_be_promoted_by_merge() {
        let local = valid_document(); // status: Draft (ordinal 0)
        let mut remote = local.clone();
        remote.revision_id = "rev-002".into(); // different revision, same project
        remote.governed.status = EngineeringStatus::Approved; // ordinal 4 > 0

        let err = CollaborationDocument::validate_import(&remote, &local).unwrap_err();
        assert!(matches!(err, CollaborationError::Governed(msg)
            if msg.contains("exceeds local status")
            && msg.contains("Approved")));
    }

    #[test]
    fn governed_escalation_rejected_for_each_consequential_status() {
        let local = valid_document(); // Draft
        for status in [
            EngineeringStatus::Calculated,
            EngineeringStatus::Validated,
            EngineeringStatus::Reviewed,
            EngineeringStatus::Approved,
            EngineeringStatus::Released,
        ] {
            let mut remote = local.clone();
            remote.revision_id = format!("rev-{status:?}");
            remote.governed.status = status;
            let result = CollaborationDocument::validate_import(&remote, &local);
            assert!(
                result.is_err(),
                "remote status {status:?} should not be importable above Draft"
            );
        }
    }

    #[test]
    fn governed_status_may_be_equal_or_lower() {
        // A remote with the same or lower governed status is acceptable —
        // the collaborative definition changes merge, but authority is not
        // escalated.
        let local = {
            let mut d = valid_document();
            d.governed.status = EngineeringStatus::Reviewed;
            d
        };
        let mut remote = local.clone();
        remote.revision_id = "rev-002".into();
        remote.governed.status = EngineeringStatus::Reviewed; // equal
        assert!(CollaborationDocument::validate_import(&remote, &local).is_ok());

        remote.governed.status = EngineeringStatus::Draft; // lower
        assert!(CollaborationDocument::validate_import(&remote, &local).is_ok());
    }

    #[test]
    fn released_status_without_certificate_rejected() {
        let mut doc = valid_document();
        doc.governed.status = EngineeringStatus::Released;
        // No release_certificate_id
        let err = doc.validate().unwrap_err();
        assert!(matches!(err, CollaborationError::Governed(msg)
            if msg.contains("Released") && msg.contains("release_certificate_id")));
    }

    #[test]
    fn released_status_with_certificate_accepted() {
        let mut doc = valid_document();
        doc.governed.status = EngineeringStatus::Released;
        doc.governed.release_certificate_id = Some("cert-001".into());
        assert!(doc.validate().is_ok());
    }

    // ---- Required test: serialization deterministic where required ----

    #[test]
    fn serialization_is_deterministic() {
        let doc = valid_document();
        let json1 = doc.canonical_json();
        let json2 = doc.canonical_json();
        assert_eq!(
            json1, json2,
            "same document must produce identical canonical JSON"
        );
    }

    #[test]
    fn two_equivalent_documents_produce_identical_canonical() {
        let doc1 = valid_document();
        let doc2 = valid_document();
        assert_eq!(doc1.canonical_json(), doc2.canonical_json());
    }

    #[test]
    fn round_trip_serialization_preserves_fields() {
        let doc = valid_document();
        let json = serde_json::to_string(&doc).unwrap();
        let restored: CollaborationDocument = serde_json::from_str(&json).unwrap();
        assert_eq!(doc, restored);
    }

    #[test]
    fn canonical_json_keys_are_sorted() {
        let doc = valid_document();
        let json = doc.canonical_json();
        // In sorted-key canonical JSON, "project_id" ('p') alphabetically
        // precedes "schema_version" ('s'). Verify the sort discipline.
        let pid_pos = json.find("\"project_id\"").unwrap();
        let sv_pos = json.find("\"schema_version\"").unwrap();
        assert!(pid_pos < sv_pos, "canonical JSON must have sorted keys");
        // And "created_at" ('c') precedes both.
        let ca_pos = json.find("\"created_at\"").unwrap();
        assert!(ca_pos < pid_pos, "created_at must precede project_id");
    }

    // ---- Authority classification tests ----

    #[test]
    fn authority_class_serializes_to_snake_case() {
        assert_eq!(
            serde_json::to_string(&AuthorityClass::Collaborative).unwrap(),
            "\"collaborative\""
        );
        assert_eq!(
            serde_json::to_string(&AuthorityClass::KernelDerived).unwrap(),
            "\"kernel_derived\""
        );
        assert_eq!(
            serde_json::to_string(&AuthorityClass::Governed).unwrap(),
            "\"governed\""
        );
        assert_eq!(
            serde_json::to_string(&AuthorityClass::LocalOnly).unwrap(),
            "\"local_only\""
        );
    }

    // ---- Engineering lifecycle tests ----

    #[test]
    fn engineering_status_ordinals_are_monotonic() {
        assert!(EngineeringStatus::Draft.ordinal() < EngineeringStatus::Calculated.ordinal());
        assert!(EngineeringStatus::Calculated.ordinal() < EngineeringStatus::Validated.ordinal());
        assert!(EngineeringStatus::Validated.ordinal() < EngineeringStatus::Reviewed.ordinal());
        assert!(EngineeringStatus::Reviewed.ordinal() < EngineeringStatus::Approved.ordinal());
        assert!(EngineeringStatus::Approved.ordinal() < EngineeringStatus::Released.ordinal());
    }

    #[test]
    fn consequential_statuses_are_reviewed_approved_released() {
        assert!(!EngineeringStatus::Draft.is_consequential());
        assert!(!EngineeringStatus::Calculated.is_consequential());
        assert!(!EngineeringStatus::Validated.is_consequential());
        assert!(EngineeringStatus::Reviewed.is_consequential());
        assert!(EngineeringStatus::Approved.is_consequential());
        assert!(EngineeringStatus::Released.is_consequential());
    }

    // ---- Cross-project import rejection ----

    #[test]
    fn import_from_different_project_rejected() {
        let local = valid_document();
        let mut remote = valid_document();
        remote.project_id = ProjectId::from_string("different-project");
        remote.revision_id = "rev-002".into();
        let err = CollaborationDocument::validate_import(&remote, &local).unwrap_err();
        assert!(matches!(err, CollaborationError::Authority(msg)
            if msg.contains("does not match local project_id")));
    }

    // ---- Constraint reuse test (no parallel constraint model) ----

    #[test]
    fn reuses_eim_constraint_type() {
        let doc = valid_document();
        let constraint = &doc.definition.constraints[0];
        // This is crate::eim::Constraint, not a collaboration-specific type.
        assert_eq!(constraint.constraint_type, ConstraintType::Manufacturing);
        assert_eq!(constraint.expression, "mass < 500g");
    }

    // ---- Document constructor test ----

    #[test]
    fn new_document_has_correct_defaults() {
        let doc = CollaborationDocument::new(ProjectId::from_string("proj-1"), "rev-1");
        assert_eq!(doc.schema_version, COLLABORATION_DOCUMENT_VERSION);
        assert_eq!(doc.project_id.0, "proj-1");
        assert_eq!(doc.revision_id, "rev-1");
        assert!(doc.parent_revision.is_none());
        assert_eq!(doc.created_at, 0);
        assert!(doc.definition.parameters.is_empty());
        assert!(doc.definition.features.is_empty());
        assert!(doc.definition.constraints.is_empty());
        assert!(doc.kernel_evidence.is_none());
        assert_eq!(doc.governed.status, EngineeringStatus::Draft);
        assert!(doc.governed.release_certificate_id.is_none());
    }

    // =====================================================================
    // C2 — Sync adapter tests
    //
    // These tests prove the authority boundaries at the CRDT transport
    // layer: collaborative state merges, local-only fields are excluded,
    // kernel-derived evidence is excluded/recomputed, governed state
    // cannot be escalated by remote patch, malformed patches fail safely,
    // and unknown schema fails safely.
    // =====================================================================

    // ---- Required test: collaborative state merges ----

    #[test]
    fn sync_adapter_round_trips_collaborative_state() {
        let doc = valid_document();
        let mut adapter_a = CollaborationSyncAdapter::new();
        adapter_a.write_collaborative(&doc).unwrap();

        let patch = adapter_a.generate_patch().unwrap();
        assert!(!patch.is_empty(), "patch must not be empty after write");

        let local = valid_document(); // local governed/evidence context
        let mut adapter_b = CollaborationSyncAdapter::new();
        let merged = adapter_b
            .apply_remote_patch(&patch, &local)
            .expect("applying a valid patch must succeed");

        // Collaborative fields match the original document.
        assert_eq!(merged.schema_version, doc.schema_version);
        assert_eq!(merged.project_id, doc.project_id);
        assert_eq!(merged.revision_id, doc.revision_id);
        assert_eq!(merged.created_at, doc.created_at);
        assert_eq!(merged.definition.project_name, doc.definition.project_name);
        assert_eq!(merged.definition.model_id, doc.definition.model_id);
        assert_eq!(merged.definition.parameters, doc.definition.parameters);
        assert_eq!(merged.definition.features, doc.definition.features);
        assert_eq!(merged.definition.constraints, doc.definition.constraints);
    }

    // ---- Required test: local-only fields are excluded ----

    #[test]
    fn sync_adapter_excludes_local_only_fields() {
        let doc = valid_document();
        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();

        // No non-whitelisted field should be present in the CRDT.
        // The whitelist contains only "collab.*" keys; any other key
        // (e.g., a local-only path or viewport) must return None.
        assert!(adapter.raw_field("filesystem_path").is_none());
        assert!(adapter.raw_field("viewport").is_none());
        assert!(adapter.raw_field("selection").is_none());
        assert!(adapter.raw_field("session_id").is_none());

        // Conversely, every whitelisted field must be present, except the
        // optional parent_revision when the document has None: the whitelist
        // is the set of fields the adapter MAY write, not a required set, and
        // an absent document parent is represented by an absent key (see
        // write_collaborative). The presence side of that contract is proven
        // by sync_adapter_parent_revision_none_to_some below.
        for field in WHITELISTED_FIELDS {
            if *field == FIELD_PARENT_REVISION && doc.parent_revision.is_none() {
                assert!(
                    adapter.raw_field(field).is_none(),
                    "optional field '{field}' must be absent when the document parent is None"
                );
                continue;
            }
            assert!(
                adapter.raw_field(field).is_some(),
                "whitelisted field '{field}' must be in the CRDT after write"
            );
        }
    }

    // ---- Required test: kernel-derived evidence is excluded/recomputed ----

    #[test]
    fn sync_adapter_excludes_kernel_evidence_from_crdt() {
        let doc = valid_document();
        // doc has kernel_evidence set — but write_collaborative must NOT
        // place it in the CRDT.
        assert!(doc.kernel_evidence.is_some());

        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();

        // No kernel-derived field key exists in the CRDT.
        assert!(adapter.raw_field("collab.kernel_evidence").is_none());
        assert!(adapter.raw_field("collab.model_fingerprint").is_none());
        assert!(adapter.raw_field("collab.source_fingerprint").is_none());

        // read_collaborative returns kernel_evidence = None — the caller
        // must supply it from local kernel computation.
        let read = adapter.read_collaborative().unwrap();
        assert!(read.kernel_evidence.is_none());
    }

    #[test]
    fn sync_adapter_preserves_local_kernel_evidence_on_merge() {
        let doc = valid_document();
        let mut adapter_a = CollaborationSyncAdapter::new();
        adapter_a.write_collaborative(&doc).unwrap();
        let patch = adapter_a.generate_patch().unwrap();

        // Local has its own kernel evidence.
        let mut local = valid_document();
        local.kernel_evidence = Some(KernelEvidenceReference {
            model_fingerprint: "LOCAL-FINGERPRINT".into(),
            recomputed_on_load: true,
        });

        let mut adapter_b = CollaborationSyncAdapter::new();
        let merged = adapter_b.apply_remote_patch(&patch, &local).unwrap();

        // The merged document carries the LOCAL kernel evidence, not the
        // remote's (which was never in the CRDT to begin with).
        assert!(merged.kernel_evidence.is_some());
        assert_eq!(
            merged.kernel_evidence.as_ref().unwrap().model_fingerprint,
            "LOCAL-FINGERPRINT"
        );
    }

    // ---- Required test: governed state cannot be escalated by remote patch ----

    #[test]
    fn sync_adapter_governed_state_not_in_crdt() {
        let mut doc = valid_document();
        doc.governed.status = EngineeringStatus::Approved;
        doc.governed.release_certificate_id = Some("cert-001".into());

        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();

        // Governed fields must NOT be in the CRDT after write.
        assert!(adapter.raw_field("collab.governed").is_none());
        assert!(adapter.raw_field("collab.governed.status").is_none());
        assert!(adapter.raw_field("collab.release_certificate_id").is_none());
    }

    #[test]
    fn sync_adapter_preserves_local_governed_state_on_merge() {
        let doc = valid_document(); // remote's collaborative definition
        let mut adapter_a = CollaborationSyncAdapter::new();
        adapter_a.write_collaborative(&doc).unwrap();
        let patch = adapter_a.generate_patch().unwrap();

        // Local has governed status = Reviewed.
        let mut local = valid_document();
        local.governed.status = EngineeringStatus::Reviewed;

        let mut adapter_b = CollaborationSyncAdapter::new();
        let merged = adapter_b.apply_remote_patch(&patch, &local).unwrap();

        // The merged document's governed state matches the LOCAL, not the
        // CRDT (which never had governed state to begin with).
        assert_eq!(merged.governed.status, EngineeringStatus::Reviewed);
        assert_eq!(merged.governed, local.governed);
    }

    #[test]
    fn sync_adapter_governed_not_escalated_from_draft() {
        // Even if the source document had Approved status, the CRDT never
        // carries it, so the merge result stays at the local Draft.
        let mut doc = valid_document();
        doc.governed.status = EngineeringStatus::Approved;
        doc.governed.release_certificate_id = Some("cert-001".into());

        let mut adapter_a = CollaborationSyncAdapter::new();
        adapter_a.write_collaborative(&doc).unwrap();
        let patch = adapter_a.generate_patch().unwrap();

        // Local is Draft.
        let local = valid_document(); // governed.status = Draft

        let mut adapter_b = CollaborationSyncAdapter::new();
        let merged = adapter_b.apply_remote_patch(&patch, &local).unwrap();

        // Governed status is Draft (from local), NOT Approved (from remote).
        assert_eq!(merged.governed.status, EngineeringStatus::Draft);
    }

    // ---- Required test: malformed patches fail safely ----

    #[test]
    fn sync_adapter_rejects_malformed_patch() {
        let local = valid_document();
        let mut adapter = CollaborationSyncAdapter::new();

        let garbage = [0xFF, 0xFE, 0xFD, 0x00, 0x01, 0x02];
        let result = adapter.apply_remote_patch(&garbage, &local);
        assert!(
            result.is_err(),
            "malformed patch bytes must not crash or silently succeed"
        );
        let err = result.unwrap_err();
        // Should be a Schema or Serialization error, not a panic.
        assert!(matches!(
            err,
            CollaborationError::Schema(_) | CollaborationError::Serialization(_)
        ));
    }

    #[test]
    fn sync_adapter_rejects_empty_patch() {
        let local = valid_document();
        let mut adapter = CollaborationSyncAdapter::new();
        let result = adapter.apply_remote_patch(&[], &local);
        // An empty patch is not a valid Automerge document.
        assert!(result.is_err());
    }

    // ---- Required test: unknown schema fails safely ----

    #[test]
    fn sync_adapter_rejects_unknown_schema_on_read() {
        // Construct a SyncEngine directly and write a wrong schema version.
        let mut engine = SyncEngine::new();
        engine
            .update_field(FIELD_SCHEMA_VERSION, json!(99u32))
            .unwrap();
        engine
            .update_field(FIELD_PROJECT_ID, json!("proj-001"))
            .unwrap();
        engine
            .update_field(FIELD_REVISION_ID, json!("rev-001"))
            .unwrap();

        let adapter = CollaborationSyncAdapter::from_engine(engine);
        let result = adapter.read_collaborative();
        assert!(result.is_err());
        let err = result.unwrap_err();
        assert!(
            matches!(err, CollaborationError::Schema(msg) if msg.contains("schema version") && msg.contains("99"))
        );
    }

    // ---- Cross-project patch rejection at the adapter level ----

    #[test]
    fn sync_adapter_rejects_cross_project_patch() {
        let mut doc_a = valid_document();
        doc_a.project_id = ProjectId::from_string("proj-A");

        let mut adapter_a = CollaborationSyncAdapter::new();
        adapter_a.write_collaborative(&doc_a).unwrap();
        let patch = adapter_a.generate_patch().unwrap();

        // Local belongs to a different project.
        let mut local_b = valid_document();
        local_b.project_id = ProjectId::from_string("proj-B");

        let mut adapter_b = CollaborationSyncAdapter::new();
        let result = adapter_b.apply_remote_patch(&patch, &local_b);
        assert!(result.is_err());
        let err = result.unwrap_err();
        assert!(matches!(err, CollaborationError::Authority(msg)
                if msg.contains("does not match local project_id")));
    }

    // ---- Patch from an empty adapter is valid but produces an empty document ----

    #[test]
    fn sync_adapter_empty_patch_is_safe() {
        let mut adapter = CollaborationSyncAdapter::new();
        // Generate a patch from an empty engine — should not panic.
        let patch = adapter.generate_patch().unwrap();
        assert!(!patch.is_empty(), "save() always produces bytes");

        // Reading from an empty engine should fail (missing required fields),
        // not panic.
        let result = adapter.read_collaborative();
        assert!(result.is_err(), "reading from empty CRDT must fail safely");
    }

    // ---- Required tests: parent_revision transitions (stale-state proof) ----

    #[test]
    fn sync_adapter_parent_revision_none_to_some() {
        let mut doc = valid_document(); // parent_revision: None
        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();
        assert!(adapter.raw_field(FIELD_PARENT_REVISION).is_none());

        doc.parent_revision = Some("rev-000".into());
        adapter.write_collaborative(&doc).unwrap();

        assert_eq!(
            adapter.raw_field(FIELD_PARENT_REVISION),
            Some(Value::String("rev-000".into()))
        );
        let read = adapter.read_collaborative().unwrap();
        assert_eq!(read.parent_revision.as_deref(), Some("rev-000"));
    }

    #[test]
    fn sync_adapter_parent_revision_some_to_none_clears_stale_value() {
        // A document that drops its parent revision must REMOVE the CRDT key:
        // merely skipping the write would leave the previous value in place,
        // and a stale parent revision would survive the transition and
        // propagate to remote peers.
        let mut doc = valid_document();
        doc.parent_revision = Some("rev-000".into());
        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();
        assert!(adapter.raw_field(FIELD_PARENT_REVISION).is_some());

        doc.parent_revision = None;
        adapter.write_collaborative(&doc).unwrap();

        assert!(
            adapter.raw_field(FIELD_PARENT_REVISION).is_none(),
            "stale parent revision must not survive a Some -> None transition"
        );
        let read = adapter.read_collaborative().unwrap();
        assert!(read.parent_revision.is_none());

        // The cleared state must also survive a patch round-trip: a remote
        // peer applying this patch must converge to None as well.
        let patch = adapter.generate_patch().unwrap();
        let local = valid_document(); // same project, parent None
        let mut remote = CollaborationSyncAdapter::new();
        let merged = remote.apply_remote_patch(&patch, &local).unwrap();
        assert!(
            merged.parent_revision.is_none(),
            "remote peer must not see a stale parent revision after Some -> None"
        );
    }

    #[test]
    fn sync_adapter_parent_revision_some_a_to_some_b() {
        let mut doc = valid_document();
        doc.parent_revision = Some("rev-000".into());
        let mut adapter = CollaborationSyncAdapter::new();
        adapter.write_collaborative(&doc).unwrap();

        doc.parent_revision = Some("rev-001".into());
        adapter.write_collaborative(&doc).unwrap();

        assert_eq!(
            adapter.raw_field(FIELD_PARENT_REVISION),
            Some(Value::String("rev-001".into()))
        );
        let read = adapter.read_collaborative().unwrap();
        assert_eq!(read.parent_revision.as_deref(), Some("rev-001"));

        let patch = adapter.generate_patch().unwrap();
        let local = valid_document();
        let mut remote = CollaborationSyncAdapter::new();
        let merged = remote.apply_remote_patch(&patch, &local).unwrap();
        assert_eq!(merged.parent_revision.as_deref(), Some("rev-001"));
    }
}
