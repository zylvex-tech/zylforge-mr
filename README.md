# ZylForge

**The operating system for physical creation.** Translate human intent into physically valid, manufacturable reality — offline, affordably, globally.

> Physics-first · Offline-first · Emerging-market optimized · No legacy baggage · User validation before features

---

## What this is

ZylForge is an AI-native Engineering Operating System. AI proposes — the deterministic kernel verifies, and a human approves. It works without internet, runs on low-spec hardware, and is priced for engineers in Nigeria, India, and Southeast Asia.

## Current production status

### How to read the claims in this file

Six different things get called "done" in software, and ZylForge deliberately
separates them. A capability is only described here at the weakest level its
evidence actually supports:

| State | Means |
|---|---|
| `IMPLEMENTED` | Source exists and compiles. Nothing more is implied. |
| `WIRED` | Reachable from a real entry point (IPC command, UI control, CLI). |
| `TESTED` | An automated test asserts its behaviour and passes. |
| `VALIDATED` | The *physical/engineering result* was checked against ground truth — a known volume, a hand calculation, a reference part. |
| `RUNTIME-EVIDENCED` | Someone ran the real binary on real hardware and recorded the outcome. |
| `PRODUCTION-READY` | All of the above, plus release provenance, failure-mode handling, and reproducibility on a clean machine. |

The shipped engineering vertical below is `VALIDATED` and partially
`RUNTIME-EVIDENCED` on Windows. **No part of ZylForge is `PRODUCTION-READY`
today.** This section is a status, not a claim.

The verified engineering vertical is available in the Tauri desktop app:

- **Parametric modelling** — sketch profiles (polygon/circle), extrude, boolean
  union/subtract/intersect, fillet, chamfer, loft (smooth/ruled blending between
  2+ cross-sections), and sweep (profile along a polyline spine), all executed on
  the real OCCT 8.0.0 kernel in an isolated worker process. Loft and sweep are
  validated with end-to-end geometry tests. 11 session capabilities, 9 AI tool
  calls. Known limitation: circle profiles in loft/sweep need a center position
  field — use polygon sections for now.
- **The document loop** — a saved model reopens and re-plans identically: the
  definition fingerprint AND the approval parameter hash survive. Approval
  tokens are HMAC-bound to every parameter, including profiles and edge
  selections (length-prefixed canonical encoding).
- **Academic integrity (N3)** — every feature records its origin as witnessed by
  the kernel: `human_authored`, `ai_proposed_accepted`, `ai_proposed_edited`,
  `imported`, or `unrecorded`. The UI cannot express "human authored" for
  assistant-proposed parameters. Lecturers review submissions against four
  assist tiers (full autonomy / guided / hint only / locked) with per-feature
  breach reporting, and verify HMAC-signed attestations that distinguish a
  forged attestation from altered geometry from a rewritten authorship record.
- **Signed manufacturing release (N1)** — exports are Ed25519-signed release
  certificates bound to the exact STEP SHA-256, the approver's identity and
  role, and the constraint verdicts at approval time. The standalone
  [`zylforge-verify`](crates/release-verifier) binary verifies them offline on
  shop-floor hardware (Raspberry Pi, air-gapped PC) with stable machine-gateable
  exit codes — and holds only the public key, so a stolen verifier cannot forge.
- **Governance** — a role-gated decision lifecycle where AI cannot approve or
  release; an audit chain that is SHA-256 linked AND HMAC-bound to the
  institution key; typed constraint evaluation with explicit UNKNOWN handling.
- **Reproducibility** — STEP export is byte-reproducible; an institution can
  independently re-derive a part and compare digests.

The native AI registry supports an honest offline template plus configured
OpenAI-compatible, Anthropic, and local Ollama adapters.

See [`docs/PRODUCTION_STATUS.md`](docs/PRODUCTION_STATUS.md) for the
executable status and explicit release blockers.

**Not yet built, and not claimed:** FEA/structural analysis, CAM/G-code,
a workshop capability graph, sketch *constraints* (profiles are authored
numerically), and cross-platform clients. These appear in the roadmap, never
in feature lists.

## Release history (verified engineering state)

ZylForge's engineering work is released under an internal release-governance
model. Recent verified releases:

```text
8412e56   Modelling engine, parametric document loop, keyed security, N1/N3
e2d8c92   Modelling / Submission Review / Release panels wired into navigation
0d281e2   Typed constraint evaluator + real engineering fact feed
271504c   Engineering Evaluation Workspace (author → evaluate → evidence)
309c0fe   Engineering Decision & Release Authority (durable, audit-bound)
```

The authoritative capability classification (VERIFIED / IMPLEMENTED-PARTIAL /
ARCHITECTURALLY-DEFINED / PLANNED / DEFERRED / VISION) is maintained in
[`docs/audit/PRODUCTION_COMPLETION_MATRIX.md`](docs/audit/PRODUCTION_COMPLETION_MATRIX.md).

## Runtime Walkthrough (2026-09-06) — N1 round trip confirmed

A full runtime walkthrough of the installed Tauri desktop app confirmed the
end-to-end N1 release certificate flow: geometry creation → STEP export →
Ed25519 signing → JSON certificate → standalone verification → "Authentic"
verdict. Key fixes applied during the walkthrough:

- STEP export path resolution: relative paths now resolve against the
  application's working directory; parent directories are auto-created.
- Model fingerprint auto-population: `get_session_model_fingerprint` IPC
  command returns the active session model's fingerprint.
- Theme switching: all 6 themes (Forge Night, Cryogenic, Blueprint Lab,
  Titanium, Spectral, Light) now visually switch `--ind-*` tokens alongside
  `--zf-*` tokens.
- Font scaling: Ctrl+Plus/Minus/0 keyboard shortcuts adjust font scale
  (0.8×–1.6×), persisted in localStorage.
- Governance form styling: inputs, labels, and blocks use consistent spacing,
  focus rings, and theme-aware tokens.

## Roadmap (current)

| Phase | Focus | Status |
|---|---|---|
| **Phase 1** | Real geometry kernel (OCCT 8.0.0 statically linked) | **VERIFIED + MODELLING** |
| **Phase 2** | Provider-backed AI inference and native provenance | **VERIFIED** (N1 round trip confirmed) |
| Phase 3 | Manufacturing intelligence (capability graph, DFM, cost) | Planned |
| Phase 4 | Cross-platform clients (web WASM / mobile / MR) | Planned |
| Phase 5 | Ecosystem (marketplace, community, education, SDK) | Planned |

## Repository structure

```
zylforge-mr/
├── crates/
│   ├── kernel/               # Rust core: geometry + modelling, constraints, decisions,
│   │                         #   provenance/authoring, release certificates, AI, institution
│   ├── step-parser/          # Isolated geometry worker (v1 CLI + v2 NDJSON session)
│   └── release-verifier/     # Shop-floor release certificate verifier (offline CLI)
├── apps/
│   └── desktop/              # Tauri desktop app (the shipped client)
├── assets/models/            # Sample STEP fixtures
├── docs/                     # Architecture, capability matrix, production status
├── vendor/occt-8.0.0/        # Vendored OCCT headers/libs
├── scripts/                  # Build/deploy automation
└── Cargo.toml                # Workspace root
```

## Build & test

```bash
# Build first: geometry tests spawn the zylforge-step-parser binary
cargo build --workspace

# Kernel tests. Measured 2026-09-17 on Windows (final regression, committed
# tree): 608 pass, 1 fail of 609 lib tests. The single failure is IGES
# round-trip geometry fidelity, not infrastructure: both shapes now import
# (a box round-trips at 0.0000% volume error), but a filleted boolean part
# drifts 2.2555% against a 2% assertion. The assertion was NOT loosened to
# hide it. See docs/audit/T2_1B_R2_DURABLE_CXX_BRIDGE_CLOSURE.md §9.
cargo test -p zylforge-kernel --lib

# Daemon tests (6: ops list, provenance hash, distance, serialization)
cargo test -p zylforge-daemon

# Subprocess session tests (PR1–PR11, real worker). Slow (~12 min debug):
# booleans/fillets are genuinely expensive OCCT work.
cargo test -p zylforge-step-parser -- --test-threads=1

# Desktop IPC tests — run serially; parallel runs contend on OCCT startup
cargo test -p zylforge-desktop -- --test-threads=1

# Release verifier
cargo test -p zylforge-verify

# Frontend (569 tests across 80 files as measured 2026-09-17).
# tsc is part of the build.
cd apps/desktop && npm test
```

## Guiding questions (when in doubt)

1. Does this respect physical law?
2. Does this work without internet?
3. Would a Nigerian CNC operator care?
4. Is this the simplest thing that could possibly work?
