# Kernel Interfaces

This document covers ZylForge's kernel interfaces: Rust API, geometry operations,
measurement, validation, and security.

## Overview

The kernel is a Rust library that wraps OCCT 8.0.0. It provides a safe, high-level
API for geometry operations.

## Public API

### Geometry Operations

```rust
// Create a box
let shape = geometry::create_box(100.0, 50.0, 25.0)?;

// Boolean subtract
let result = geometry::boolean_subtract(base, tool)?;

// Fillet edges
let result = geometry::fillet_edges(shape, 5.0, &edges)?;

// Export STEP
let bytes = geometry::export_step(shape)?;
```

### Measurement

```rust
// Volume
let volume = measurement::volume(&shape)?;

// Surface area
let area = measurement::surface_area(&shape)?;

// Topology digest
let digest = geometry::topology_summary(&shape).topology_digest;
```

### Validation

```rust
// Validate
let report = validation::validate(&shape, &constraints)?;

// Check watertightness
let watertight = validation::is_watertight(&shape)?;
```

### Security

```rust
// Create approval token
let token = security::create_approval_token(&plan, &key)?;

// Verify approval token
let valid = security::verify_approval_token(&token, &plan, &key)?;

// Sign release certificate
let cert = security::sign_release(&payload, &private_key)?;
```

## Error Handling

The kernel uses `Result<T, KernelError>`:

```rust
pub enum KernelError {
    GeometryError(String),
    ValidationError(String),
    SecurityError(String),
    IoError(String),
}
```

## Thread Safety

The kernel is thread-safe. Multiple operations can run concurrently on different
shapes.

## Related Articles

- [ZylForge API](/help/api/zylforge-api)
- [Frontend APIs](/help/api/frontend-apis)
- [Engineering Documentation](/help/documentation/engineering)

## Media Placeholders

- `kernel-api.png` — Kernel API overview
- `kernel-modules.png` — Kernel module structure
