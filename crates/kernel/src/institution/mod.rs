//! Institutional governance: workshop role-based access control plus a
//! tamper-evident audit chain. Both are deterministic, native, and testable —
//! no stubbed decisions and no fabricated cryptography.
//!
//! - [`policy`] evaluates whether a [`SystemRole`] may perform an
//!   [`ActionType`] under a [`SafetyPolicy`], returning a typed
//!   [`PolicyViolation`] on denial.
//! - [`audit`] records governed actions in a SHA-256 hash chain whose
//!   integrity is independently verifiable.

pub mod audit;
pub mod policy;

pub use audit::{AuditChain, AuditRecord, GENESIS_HASH};
pub use policy::{
    authorize, ActionRequest, ActionType, PolicyViolation, SafetyPolicy, SystemRole,
};
