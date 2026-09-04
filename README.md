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
approval-gated primitive creation, project persistence with source
fingerprinting and durable engineering records, typed constraint evaluation
(SATISFIED / VIOLATED / UNKNOWN against real measured facts), an engineering
decision & release authority with tamper-evident audit, and STEP export. The
native AI registry supports an honest offline template plus configured
OpenAI-compatible, Anthropic, and local Ollama adapters. See
[`docs/PRODUCTION_STATUS.md`](docs/PRODUCTION_STATUS.md) for the executable
status and explicit release blockers.

This repository is **not production ready** yet. Authentication, trusted
authorization, TLS-enabled cloud transport, AI tools and attachments, voice,
education/institutional services, integrations, XR, hosted sync, and the public
website are still incomplete and are not represented as live capabilities.

## Release history (verified engineering state)

ZylForge's engineering work is released under an internal release-governance
model with its own granular phase numbering, which is more detailed than — and
not the same as — the long-term product roadmap below. Verified releases:

```text
0d281e2   Typed constraint evaluator + real engineering fact feed
271504c   Engineering Evaluation Workspace (author → evaluate → evidence)
309c0fe   Engineering Decision & Release Authority (durable, audit-bound)
e8007a5   Decision & release guidance documentation
dd02300   Typed engineering quantities (SurfaceArea) + Command Center truth
```

The authoritative capability classification (VERIFIED / IMPLEMENTED-PARTIAL /
ARCHITECTURALLY-DEFINED / PLANNED / DEFERRED / VISION) is maintained in
[`docs/architecture/ENGINEERING_CAPABILITY_MATRIX.md`](docs/architecture/ENGINEERING_CAPABILITY_MATRIX.md).

## Roadmap (current)

> Roadmap note: ZylForge's original public roadmap describes major
> product-generation milestones. Internal engineering phases subsequently
> evolved into a more granular release-governance model, so the repository
> contains engineering phases beyond the original public roadmap numbering (see
> Release history above).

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
│   ├── kernel/               # Rust core (geometry, constraints/facts, decisions, AI, institution)
│   └── step-parser/          # Isolated STEP ingestion child process
├── apps/
│   └── desktop/              # Tauri desktop app (the shipped client)
├── assets/
│   └── models/               # Sample STEP fixtures
├── docs/
│   ├── architecture/         # Technical design docs + capability matrix
│   ├── audit/                # Verification / production completion evidence
│   ├── gates/                # Phase validation evidence
│   └── ...
├── vendor/
│   └── occt-8.0.0/           # Vendored OCCT headers/libs (clean-checkout acquisition not yet automated)
├── scripts/                  # Build/deploy automation
└── Cargo.toml                # Workspace root
```

> Web (WASM), mobile, and MR/Unity clients are planned future surfaces — they
> do not yet exist in this repository.

## Build & test

```bash
# Build first: geometry tests spawn the zylforge-step-parser binary
cargo build --workspace

# Kernel tests (geometry gate)
cargo test -p zylforge-kernel geometry

# Full workspace
cargo test --workspace
```

Phase gates are documented in `docs/gates/`. The master constitution and phase
roadmap are in `docs/architecture/P0_IMPLEMENTATION_PLAN.md` (historical).

## Guiding questions (when in doubt)

1. Does this respect physical law?
2. Does this work without internet?
3. Would a Nigerian CNC operator care?
4. Is this the simplest thing that could possibly work?
