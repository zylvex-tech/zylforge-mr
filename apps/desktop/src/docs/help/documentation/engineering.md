# Engineering Documentation

This document covers ZylForge's engineering internals: kernel design, geometry
pipeline, measurement system, and validation engine.

## Kernel Architecture

The kernel is a Rust application that wraps OCCT 8.0.0:

### Module Structure

```text
crates/kernel/src/
├── lib.rs                    # Public API
├── geometry/                 # Geometry operations
│   ├── mod.rs
│   ├── extrude.rs
│   ├── boolean.rs
│   ├── fillet.rs
│   ├── chamfer.rs
│   ├── loft.rs
│   ├── sweep.rs
│   ├── revolve.rs
│   └── topology.rs
├── model/                    # Feature model
│   ├── mod.rs
│   ├── authoring.rs
│   ├── regenerate.rs
│   ├── capability.rs
│   └── serde_v3.rs
├── plan/                     # Planning and execution
│   └── mod.rs
├── measurement/              # Measurement system
│   └── mod.rs
├── validation/               # Validation engine
│   └── mod.rs
└── security/                 # Security (HMAC, Ed25519)
    └── mod.rs
```

## Geometry Pipeline

### Planning

1. User creates a `ModellingOperation` (for example, `ExtrudeActive`).
2. Frontend sends to kernel via IPC.
3. Kernel validates parameters.
4. Kernel generates a `PlannedOperation` with summary and approval token.
5. Frontend displays the plan for approval.

### Execution

1. User approves the plan.
2. Frontend sends approval token to kernel.
3. Kernel verifies the token.
4. Kernel executes the operation using OCCT.
5. Kernel computes engineering facts (volume, watertightness, topology digest).
6. Kernel returns the result to the frontend.

### Replay

1. User edits a parameter.
2. Kernel replays the feature history from the edited feature forward.
3. Each feature is re-executed with the new parameters.
4. Engineering facts are recomputed.

## Measurement System

### Volume

Computed by OCCT's `GProp_GProps::MassProperties()`. Accuracy: ±1e-6 mm³ for shapes
under 1 m³.

### Surface Area

Computed by integrating over all faces. Accuracy: ±1e-4 mm².

### Edge Length

Computed by integrating along the edge curve. Accuracy: ±1e-6 mm.

### Bounding Box

Computed by finding the min/max coordinates of all vertices.

### Topology Digest

SHA-256 hash over:

- Face count and each face's edge count.
- Edge quantized endpoints, closure status, and length.

## Validation Engine

### Constraint Types

- **Boolean**: watertight = true/false.
- **Numeric**: volume_mm3 ≥ 1000, bbox_x_mm ≤ 200.
- **Expression**: Custom expressions using engineering facts.

### Evaluation Order

1. Topology checks (watertightness, face/edge counts).
2. Measurement checks (volume, bounding box).
3. Custom constraints.

### Tolerance

Numeric constraints support tolerance (absolute or percentage).

## Security

### HMAC Approval Tokens

Each plan includes an HMAC token computed from:

- The operation parameters.
- The current model state.
- A secret key.

The token ensures that the approved plan matches the current state.

### Ed25519 Signatures

Release certificates use Ed25519 signatures:

1. Compute SHA-256 hash of the release payload.
2. Sign the hash with the Ed25519 private key.
3. Embed the signature in the STEP file.

### Audit Chain

Every operation is recorded in an HMAC-keyed audit chain. Each entry includes:

- Timestamp.
- Operation type.
- Parameters.
- Result.
- Approval token.

## Feature Model

### FeatureKinds

- ImportStep, PrimitiveBox, PrimitiveCylinder, PrimitiveSphere, PrimitiveCone, PrimitiveTorus.
- ExtrudeProfile, BooleanBody, FilletEdges, ChamferEdges.
- LoftSections, SweepPath, RevolvePath.
- TranslateBody.
- Hole, Shell, DraftAngle.
- RectPattern, CircPattern, Mirror.
- Scale, Rotate, Offset, Sew, Clean.
- WorkPlane, WorkAxis.

### DocumentBody

Each document body contains:

- The B-Rep shape (OCCT TopoDS_Shape).
- STEP bytes (serialised geometry).
- Engineering facts (volume, watertightness, topology digest).

### GeometryDocument

A document is a collection of bodies with an active body pointer and a feature
history.

## Related Articles

- [Product Overview](/help/documentation/product)
- [AI Documentation](/help/documentation/ai)
- [API Reference](/help/api/zylforge-api)

## Media Placeholders

- `engineering-kernel.png` — Kernel architecture diagram
- `engineering-pipeline.png` — Geometry pipeline flowchart
- `engineering-measurement.png` — Measurement system
- `engineering-security.png` — Security architecture
