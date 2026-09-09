# Product Documentation

This document provides a comprehensive overview of ZylForge: architecture, design
philosophy, capabilities, and technical specifications.

## What is ZylForge?

ZylForge is an AI-native Engineering Operating System. It combines a parametric CAD
modeller, an AI assistant, a validation engine, and an education platform into a
single desktop application.

## Design Philosophy

### Human-in-the-Loop

Every geometry change requires explicit human approval. The AI proposes, the human
approves, the kernel executes. This ensures traceability and prevents accidental
changes.

### Feature History as Truth

The feature history is the single source of truth. Geometry is always derived from
the feature history by replaying it through the kernel. This ensures reproducibility.

### Cryptographic Auditability

Every approval is signed with an HMAC token. Release certificates use Ed25519
signatures. The audit chain is tamper-proof.

### Open Standards

ZylForge uses open standards:

- STEP AP214 for geometry exchange.
- MCP (Model Context Protocol) for plugin interfaces.
- TOML for configuration.
- JSON for feature history.

## Architecture

### Kernel (Rust)

The kernel is a Rust application that wraps OpenCASCADE Technology (OCCT) 8.0.0:

- Geometry operations (extrude, boolean, fillet, chamfer, loft, sweep, revolve).
- Measurement (volume, surface area, edge length, bounding box).
- Validation (watertightness, topology, custom constraints).
- Serialization (STEP import/export).
- Security (HMAC approval tokens, Ed25519 signatures).

### Desktop App (Tauri 2.0)

The desktop app is a Tauri 2.0 application:

- Frontend: React + TypeScript.
- Backend: Rust (Tauri commands).
- IPC: Tauri's invoke mechanism.

### Frontend (React)

The frontend is a React application:

- 3D viewport (WebGL).
- Modelling Panel.
- AI assistant.
- Validation Panel.
- Education features.

## Capabilities

### Geometry Operations

- Primitives: Box, Cylinder, Sphere, Cone, Torus.
- Profile-based: Extrude, Loft, Sweep, Revolve.
- Body operations: Boolean (subtract/union/intersect), Fillet, Chamfer, Hole,
  Shell, Draft Angle, Rect Pattern, Circ Pattern, Mirror, Scale, Rotate,
  Offset, Sew, Clean.
- Work geometry: Work Plane, Work Axis.
- Translate (move body).
- Import STEP.

### Validation

- Watertightness check.
- Volume bounds.
- Bounding box bounds.
- Face/edge count bounds.
- Custom expression constraints.

### AI Integration

- Natural language to geometry.
- 27 engineering tools.
- Approval workflow.
- Multi-provider support (OpenAI, Anthropic, Google).

### Education

- Institution management.
- Course and assignment system.
- Student portfolios.
- Provenance tracking.
- Grading and feedback.

### Security

- HMAC approval tokens.
- Ed25519 release certificates.
- Tamper-proof audit chain.
- QR code verification.

## Technical Specifications

| Spec                  | Value                              |
|-----------------------|------------------------------------|
| Kernel Language       | Rust                               |
| Frontend Language     | TypeScript                         |
| Geometry Kernel       | OCCT 8.0.0                         |
| Desktop Framework     | Tauri 2.0                          |
| UI Framework          | React 18                           |
| STEP Format           | AP214                              |
| Signature Algorithm   | Ed25519                            |
| Hash Algorithm        | SHA-256                            |
| Config Format         | TOML                               |
| History Format        | JSON                               |

## System Requirements

| Requirement       | Minimum              | Recommended          |
|-------------------|----------------------|----------------------|
| OS                | Windows 10, macOS 12, Ubuntu 20.04 | Latest version |
| CPU               | 4 cores              | 8+ cores             |
| RAM               | 8 GB                 | 16+ GB               |
| Disk              | 1 GB                 | 10+ GB               |
| GPU               | OpenGL 3.3           | Dedicated GPU        |

## Related Articles

- [Engineering Documentation](/help/documentation/engineering)
- [AI Documentation](/help/documentation/ai)
- [Developer Guide](/help/documentation/developer)

## Media Placeholders

- `product-architecture.png` — Architecture diagram
- `product-capabilities.png` — Capabilities overview
- `product-requirements.png` — System requirements
