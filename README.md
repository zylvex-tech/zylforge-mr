# ZylForge

**The operating system for physical creation.** Translate human intent into physically valid, manufacturable reality — offline, affordably, globally.

> Physics-first · Offline-first · Emerging-market optimized · No legacy baggage · User validation before features

---

## What this is

ZylForge is an AI-native Engineering Operating System. AI proposes — the deterministic kernel verifies. It works without internet, runs on low-spec hardware, and is priced for engineers in Nigeria, India, and Southeast Asia.

## Mission

> *"Translate human intent into physically valid, manufacturable reality — offline, affordably, globally."*

## Current production status

The verified engineering vertical is available in the Tauri desktop app:
isolated STEP import, OCCT measurements and mesh, topology selection,
approval-gated primitive creation, project persistence, and STEP export. The
native AI registry supports an honest offline template plus configured
OpenAI-compatible, Anthropic, and local Ollama adapters. See
[`docs/PRODUCTION_STATUS.md`](docs/PRODUCTION_STATUS.md) for the executable
status and explicit release blockers.

This repository is **not production ready** yet. Authentication, trusted
authorization, TLS-enabled cloud transport, AI tools and attachments, voice,
education/institutional services, integrations, XR, and the public website are
still incomplete and are not represented as live capabilities.

## Roadmap (current)

| Phase | Focus | Status |
|---|---|---|
| **Phase 1** | Real geometry kernel (OCCT 8.0.0 statically linked) | **VERIFIED VERTICAL** |
| **Phase 2** | Provider-backed AI inference and native provenance | **PARTIAL** |
| Phase 3 | Manufacturing intelligence (capability graph, DFM, cost) | Planned |
| Phase 4 | Cross-platform clients (web WASM / mobile / MR) | Planned |
| Phase 5 | Ecosystem (marketplace, community, education, SDK) | Planned |

## Repository structure

```
zylforge-mr/
├── crates/
│   └── kernel/              # Rust core (geometry, AI, EIM, sync, manufacturing)
├── apps/
│   ├── desktop/             # Tauri desktop app
│   ├── web/                 # WASM web client
│   ├── mobile/              # Tauri mobile (iOS/Android)
│   └── mr/                  # Unity MR client
├── assets/
│   ├── models/              # GGUF models, sample STEP files
│   └── icons/               # App icons
├── docs/
│   ├── architecture/        # Technical design docs
│   ├── user-research/       # Interview transcripts, insights
│   ├── gates/               # Phase validation evidence
│   └── THIRD_PARTY_LICENSES.md
├── vendor/                  # Vendored OCCT prebuilt libs (Phase 1)
├── scripts/                 # Build/deploy automation
└── Cargo.toml               # Workspace root
```

## Build & test

```bash
# Build first: geometry tests spawn the zylforge-step-parser binary
cargo build --workspace

# Kernel tests (geometry gate)
cargo test -p zylforge-kernel geometry

# Full workspace
cargo test --workspace
```

Phase gates are documented in `docs/gates/`. The master constitution and phase roadmap are in `docs/architecture/P0_IMPLEMENTATION_PLAN.md` (historical) — the live constitution is the **ZylForge Production Build Master Prompt v1.0**.

## Guiding questions (when in doubt)

1. Does this respect physical law?
2. Does this work without internet?
3. Would a Nigerian CNC operator care?
4. Is this the simplest thing that could possibly work?
