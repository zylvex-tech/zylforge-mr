# Kernel Interfaces

This document covers ZylForge's kernel interfaces: geometry operations,
measurement, validation, plan/approval security, and release certificates — all
against the real `zylforge-kernel` API (`crates/kernel`).

## Overview

The kernel is a Rust library that wraps OCCT 8.0.0. It provides a safe, high-level
API for geometry operations.

## Public API

### Geometry Operations

```rust
// Create a box — crates/kernel/src/geometry/mod.rs
let shape = geometry::create_box(100.0, 50.0, 25.0)?; // KernelResult<ShapeHandle>

// STEP bytes for a fresh box (no approval needed for a primitive)
let bytes = geometry::create_box_step_bytes(100.0, 50.0, 25.0)?;

// Booleans and fillets are methods on ShapeHandle (geometry/occt_ffi.rs)
let result = shape.boolean_with(BooleanOp::Subtract, &tool)?; // Union | Subtract | Intersect
let result = shape.fillet_edges(5.0, &selection)?;

// Approved-operation STEP export (plan/mod.rs) — token-gated
let step_bytes = plan::export_step_bytes(&approved, &authority)?;
let written = plan::export_step_bytes_to_path(&approved, &authority, path)?; // atomic, refuses overwrite
```

### Measurement

```rust
// Per-shape magnitudes are methods on ShapeHandle
let volume = shape.volume_mm3();      // f64, infallible
let watertight = shape.is_watertight(); // bool

// measurement/mod.rs constructs a measurement VALUE from a measured number
// (it does not scan a shape):
let area = measurement::surface_area(area_mm2, None);

// Topology digest over stable descriptors — input is the isolated-parser
// ShapeData, output carries `.topology_digest: String`
let digest = geometry::topology_summary(&shape_data).topology_digest;
```

### Validation

Constraint rules live in `constraint.rs`; evaluate them against facts:

```rust
use zylforge_kernel::constraint::ConstraintEvaluator;

let evaluation = ConstraintEvaluator::evaluate(&constraints, &facts);
// EvaluationSet — per-constraint satisfied / violated statuses
```

There is no `validation` module in the kernel — watertightness is the
`shape.is_watertight()` method above, and gate verdicts are exposed at the IPC
layer as `gate_evaluate` / `constraint_evaluate` (see
[ZylForge API](/help/api/zylforge-api)).

### Plan and Approval Security

```rust
// plan/mod.rs — approve and verify without executing anything
plan::authorize_plan(&mut plan, &authority)?;            // signs the approval token into the plan
plan::verify_approved(&approved, &authority)?;           // fail-closed check, no side effects
```

Execution/export paths re-verify the token internally (defence in depth) — the
command layer passes `ApprovedOperation` payloads produced by `authorize_plan`
only (see `execute_geometry_operation` and `export_geometry_operation`).

### Release Certificates

```rust
// release.rs — Ed25519, offline, no network/clock/secret on verification
let cert = release::issue_release_certificate(
    private_pkcs8, certificate_id, project_id, model_fingerprint,
    step_bytes, approver, constraints, issued_at,
)?; // Result<ReleaseCertificate, ReleaseKeyError>

let verdict = release::verify_release_certificate(
    trusted_public_key_hex, &cert, step_bytes,
); // ReleaseVerdict — authentic / tampered / untrusted-key / wrong-document / …
```

The shop-floor binary wrapping this is `zylforge-verify`
(`crates/release-verifier`).

## Error Handling

The kernel uses `Result<T, KernelError>` (`error.rs`):

```rust
pub enum KernelError {
    Geometry(String),
    Planning(String),
    UnauthorizedExecution(String),
    AiInference(String),
    SyncConflict(String),
    Io(std::io::Error),
    Serialization(serde_json::Error),
}

pub type KernelResult<T> = Result<T, KernelError>;
```

## Thread Safety

The kernel is thread-safe. Multiple operations can run concurrently on different
shapes.

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Frontend APIs](/help/api/frontend-apis)
- [Engineering Documentation](/help/documentation/engineering)
