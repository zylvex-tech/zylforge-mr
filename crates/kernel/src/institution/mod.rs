//! Institutional governance: workshop role-based access control plus a
//! tamper-evident audit chain. Both are deterministic, native, and testable —
//! no stubbed decisions and no fabricated cryptography.
//!
//! - [`policy`] evaluates whether a [`SystemRole`] may perform an
//!   [`ActionType`] under a [`SafetyPolicy`], returning a typed
//!   [`PolicyViolation`] on denial.
//! - [`audit`] records governed actions in a SHA-256 hash chain whose structure is
//!   independently verifiable, and — when an institution key is available — binds
//!   each record with an HMAC so forgery requires the key rather than mere write
//!   access to the store. See the [`audit`] module docs for why those two
//!   guarantees must not be conflated.

pub mod audit;
pub mod policy;

pub use audit::{
    decode_audit_key, encode_audit_key, generate_audit_key, mac_eq, mac_hex, AuditChain,
    AuditKeyError, AuditRecord, AuthenticityReport, GENESIS_HASH,
};
pub use policy::{
    authorize, ActionRequest, ActionType, PolicyViolation, SafetyPolicy, SystemRole,
};
