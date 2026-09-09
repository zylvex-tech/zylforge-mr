# Developer Guide

This document covers contributing to ZylForge: building from source, testing, code
structure, and development workflow.

## Building from Source

### Prerequisites

- Rust 1.75+ (with `cargo`).
- Node.js 20+ (with `npm`).
- OCCT 8.0.0 (for the kernel).
- Tauri CLI (`cargo install tauri-cli`).

### Clone

```bash
git clone https://github.com/zylvex-tech/zylforge-mr.git
cd zylforge-mr
```

### Build Kernel

```bash
cd crates/kernel
cargo build
```

### Build Desktop App

```bash
cd apps/desktop
npm install
cargo tauri dev
```

## Code Structure

```text
zylforge-mr/
├── crates/
│   └── kernel/                 # Rust kernel (OCCT wrapper)
│       ├── src/
│       │   ├── lib.rs
│       │   ├── geometry/
│       │   ├── model/
│       │   ├── plan/
│       │   ├── measurement/
│       │   ├── validation/
│       │   └── security/
│       └── Cargo.toml
├── apps/
│   └── desktop/                # Tauri desktop app
│       ├── src-tauri/          # Rust backend (Tauri commands)
│       ├── src/                # React frontend
│       │   ├── components/
│       │   ├── domain/
│       │   ├── screens/
│       │   └── assets/
│       └── package.json
└── docs/                       # Documentation
```

## Testing

### Kernel Tests

```bash
cd crates/kernel
cargo test
```

### Frontend Tests

```bash
cd apps/desktop
npm test
```

### Desktop Tests

```bash
cd apps/desktop
cargo tauri test
```

## Development Workflow

1. Create a feature branch.
2. Make changes.
3. Run tests.
4. Submit a pull request.

## Coding Standards

### Rust

- Follow the Rust API Guidelines.
- Use `clippy` for linting.
- Document public APIs with doc comments.

### TypeScript

- Use TypeScript strict mode.
- Follow the project's ESLint configuration.
- Write tests for new features.

## Related Articles

- [Product Overview](/help/documentation/product)
- [API Reference](/help/api/zylforge-api)
- [Plugin Development](/help/documentation/plugin)

## Media Placeholders

- `developer-structure.png` — Code structure diagram
- `developer-workflow.png` — Development workflow
