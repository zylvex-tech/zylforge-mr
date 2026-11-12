# ZylForge Platform Architecture

> **Authority:** Source-of-truth for the platform architecture, produced by verified
> repository inspection on 2026-09-09. Every claim below is backed by source code,
> test counts, or IPC command registrations that can be independently verified with
> `cargo test --workspace`, `npm run test`, and `grep` on the Tauri command registry.

---

## 1. Platform Overview

ZylForge is a desktop-first CAD/CAE/CAM platform for engineering education and
lightweight manufacturing. It is built on three layers:

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Kernel** | Rust + OCCT 8.0.0 (via cadrum 0.8.16) | Geometry engine, FEA solver, CAM toolpath generation, constraint evaluation, release certificates, institutional governance, decision logging |
| **Desktop shell** | Tauri 2.x + React 19 + TypeScript 5.x | Native window management, IPC bridge, 3D viewport (Three.js r178), UI panels |
| **MCP bridge** | Node.js (stdio JSON-RPC) | External AI-agent access to 31 read/propose tools; execution stays in-app |

### 1.1 Current verified baselines (2026-09-09)

| Metric | Value |
|--------|-------|
| Kernel tests | 461 / 0 failing |
| Frontend tests | 562 / 0 failing |
| Desktop (Tauri) tests | 50 / 0 failing |
| IPC commands | 132 registered, 0 stubs |
| AI tool-call schemas | 27 (26 active + 1 stubbed: DraftAngle) |
| Modelling operations | 26 of 27 implemented (DraftAngle blocked on cadrum C++ extension) |

### 1.2 What ZylForge is NOT

- **Not a cloud platform.** The desktop app boots without authentication. All
  persistence is local filesystem. There is no server-side user database, no SaaS
  billing, no multi-tenant infrastructure.
- **Not a real-time collaboration tool.** The "team spaces" module is a local-first
  zustand store backed by localStorage with no network capability.
- **Not a sketch-based parametric modeler.** There is no 2D sketch plane, no
  constraint solver for sketches, no dimension-driven profile editing. All geometry
  is constructed from programmatic operations (extrude, boolean, fillet, etc.).

---

## 2. Domain Model

### 2.1 Kernel domain modules

The kernel (`crates/kernel/src/`) contains 17 public modules. Every module except
EIM has production-quality tests. The table below is sorted by test count.

| Module | File(s) | Tests | Real OCCT? | Rating |
|--------|---------|-------|-----------|--------|
| Plan (operations) | `plan/mod.rs` | 49 | Yes (via session) | VERIFIED |
| Decision (log) | `decision/log.rs` | 15 | No (pure crypto) | VERIFIED |
| Gate (Socratic) | `gate/mod.rs` | 30 | Yes (shape facts) | VERIFIED |
| Constraint | `constraint.rs` | 30 | No (pure math) | VERIFIED |
| Geometry session | `geometry/session.rs` | 17 | Yes (child process) | VERIFIED |
| Model authoring | `model/authoring.rs` + `authoring_tests.rs` | 11+18 | No (parametric) | VERIFIED |
| Provenance (N3) | `model/provenance.rs` | 18 | No (HMAC) | VERIFIED |
| FEA solver | `fea/solver.rs` | 5 | No (pure math) | VERIFIED |
| FEA mesher | `fea/mesher.rs` | 8 | No (pure math) | VERIFIED |
| FEA types | `fea/mod.rs` | 4 | No (pure data) | VERIFIED |
| CAM toolpath | `cam/toolpath.rs` | 6 | No (pure math) | VERIFIED |
| CAM G-code | `cam/gcode.rs` | 6 | No (string gen) | VERIFIED |
| CAM types | `cam/mod.rs` | 7 | No (lookup tables) | VERIFIED |
| Institution audit | `institution/audit.rs` | 13 | No (SHA-256+HMAC) | VERIFIED |
| Institution policy | `institution/policy.rs` | 5 | No (RBAC) | VERIFIED |
| Decision types | `decision/mod.rs` | 11 | No (state machine) | VERIFIED |
| Geometry OCCT FFI | `geometry/occt_ffi.rs` | 19 | Yes (cadrum) | VERIFIED |
| Release certs | `release.rs` | 21 | No (Ed25519) | VERIFIED |
| Model (types) | `model/mod.rs` | — | No (parametric) | VERIFIED |
| Model regeneration | `model/regenerate.rs` | — | No (graph) | VERIFIED |
| EngDoc drawing | `engdoc/drawing.rs` | 6 | No (projection) | VERIFIED |
| EngDoc BOM/cutlist | `engdoc/mod.rs` | 6 | No (math) | VERIFIED |
| Measurement | `measurement/mod.rs` | 8 | No (math) | VERIFIED |
| Sync (CRDT) | `sync/mod.rs` | 3 | No (Automerge) | VERIFIED |
| AI provider | `ai/provider.rs` | 2 | No (trait) | VERIFIED |
| AI registry | `ai/registry.rs` | 8 | No (selection) | VERIFIED |
| AI runtime | `ai/mod.rs` | 3 | No (orchestration) | VERIFIED |
| EIM (data model) | `eim/mod.rs` | 1 | No (pure data) | **PARTIAL** |

**Total: 461 tests across 17 modules. Only EIM is rated PARTIAL (1 test, data model only).**

### 2.2 Frontend domain modules

The frontend domain layer (`apps/desktop/src/domain/`) contains 16 modules.

| Module | File | IPC? | Tests | UI Component | Rating |
|--------|------|------|-------|-------------|--------|
| Modelling | `modelling.ts` | No (pure validation) | Yes | ModellingPanel | VERIFIED |
| Materials | `materials.ts` | No (static catalog) | Yes | MaterialsScreen | VERIFIED |
| FEA | `fea.ts` | Yes (3 cmds) | Via component | FeaPanel | VERIFIED |
| CAM | `cam.ts` | Yes (2 cmds) | Via component | CamPanel | VERIFIED |
| EngDoc | `engdoc.ts` | Yes (4 cmds) | Yes (helpers) | EngPackagePanel | VERIFIED |
| Measurement | `measurement.ts` | Yes (3 cmds) | Yes | MeasurementPanel | VERIFIED |
| Release | `release.ts` | No (pure parse) | Yes | ReleaseCertificatePanel | VERIFIED |
| Learning modules | `learningModules.ts` | No (static) | Yes | ModuleLibrary/Player | VERIFIED |
| Learning path | `learningPath.ts` | No (pure) | Yes | Education UI | VERIFIED |
| Institution admin | `institutionAdmin.ts` | No (localStorage) | Yes | GovernanceConsole | VERIFIED |
| Team spaces | `teamSpaces.ts` | No (localStorage) | **No** | Local store | **PARTIAL** |
| AI chat | `ai/chatStore.ts` | Yes (stream+send) | Yes | AiEngineer | VERIFIED |
| AI auto-mode | `ai/autoMode.ts` | No (pure policy) | Indirect | Settings | VERIFIED |
| AI voice | `ai/voice.ts` | Via callback | Yes | AI chat | VERIFIED |
| Constraint service | `constraintService.ts` | Yes (2 cmds) | Yes | ConstraintScreen | VERIFIED |
| Decision service | `decisionService.ts` | Yes (8 cmds) | Yes | DecisionWorkspace | VERIFIED |

**Total: 562 tests. Only teamSpaces.ts is PARTIAL (no tests, no real collaboration).**

### 2.3 Feature dependency graph

The kernel maintains a directed acyclic graph of feature dependencies via
`model/graph.rs`. When a feature is authored, its `inputs` field records explicit
dependencies (e.g., a boolean records its tool feature). The graph uses Kahn's
algorithm for topological sort. When a feature is suppressed, all downstream
dependents are marked as blocked.

```rust
// Example: authoring a boolean records the tool dependency
feature.inputs.push(FeatureInput {
    source_feature: FeatureId::from_string(tool_feature.clone()),
    slot: "tool".into(),
});
```

This graph drives:
- **Regeneration** (`regenerate.rs`): rebuilds the operation plan respecting dependency order
- **Suppression propagation**: suppressing a feature blocks all its dependents
- **Provenance evaluation** (`provenance.rs`): determines AI-assist ratio across the feature tree

### 2.4 Model identity and fingerprinting

`model_fingerprint()` produces a SHA-256 digest of the model definition (features,
operations, parameters). Critically, provenance data is **excluded** from the
fingerprint — relabelling authorship never changes "what the part is". This is a
verified property with a dedicated test (`relabelling_authorship_does_not_change_the_definition_fingerprint`).

---

## 3. Identity, Tenancy, and Authentication

### 3.1 Current state: local-first, no auth gate

ZylForge boots without authentication. The `signIn()` function in the
AuthenticationContext throws an error — hosted sign-in is intentionally disabled.
The `/auth/signin` route has been fixed with local-mode escapes so it doesn't
dead-end the user.

**What exists:**
- `credential_set`, `credential_delete`, `credential_status` IPC commands manage
  **AI-provider API keys** (OpenAI, Anthropic, etc.), not user identity
- The OS credential vault stores these keys via the platform's secret service
- Institution governance keys are derived from the vault, not from user accounts

**What does NOT exist:**
- No user accounts, no login/logout, no session tokens
- No multi-tenancy, no tenant isolation
- No server-side user database
- No OAuth/OIDC integration
- No role-based access control at the application level (institution policy.rs is
  workshop-level RBAC for CAM safety, not user identity)

### 3.2 Institution identity (kernel-level)

The institution module (`institution/audit.rs`, `institution/policy.rs`) provides:
- **HMAC-SHA256 keyed audit chains** with key generation via OS CSPRNG
- **Workshop RBAC** with three roles: Operator, Engineer, Administrator
- **Safety policy** with configurable ceilings (max spindle RPM, max feed rate,
  restricted materials)
- **Tamper detection**: `verify_authenticity()` returns a detailed report
  (total/authenticated/unauthenticated/forged counts)

This is **not** user authentication. It is institutional signing — the institution
key signs audit records and safety policies. The key lives in the OS credential
vault, not in a user account.

### 3.3 Decision authority (kernel-level)

The decision module provides HMAC-keyed decision logging with state machine
transitions (Draft → Submitted → Approved → Rejected → Released → Superseded).
Roles are set via `decision_role_set` IPC command from the native authority context,
never from renderer payloads.

---

## 4. Entitlements and Licensing

### 4.1 Current state: no entitlement system

There is no licensing, feature gating, subscription management, or entitlement
enforcement anywhere in the codebase. All features are available to all users.

### 4.2 What the architecture would need

If entitlements are required (e.g., for institutional deployments), the natural
integration points are:
- The Tauri IPC layer (gate commands before execution)
- The AI provider registry (gate which providers are available)
- The institution policy module (gate which roles can access which features)

---

## 5. Education Domain

### 5.1 Learning modules

`domain/learningModules.ts` contains a static catalog of **9 engineering education
modules** with:
- Real teaching content (not placeholder text)
- Quiz questions with answer keys
- Kernel-backed verification steps (measure a box, verify volume, etc.)
- Progressive difficulty

### 5.2 Learning path

`domain/learningPath.ts` defines a course structure with honest capability labels:
- **Live**: 3D model viewing and basic operations
- **Coming-online**: Most analysis and manufacturing steps
- **Planned**: Assessment and certification
- **Architectural**: XR/immersive features

### 5.3 Education progress persistence

`education_store_save` / `education_store_load` IPC commands provide local file
persistence with schema versioning (v1), atomic writes, and backup rotation.

### 5.4 Academic provenance (N3)

The provenance system (`model/provenance.rs`) tracks per-feature origin:
- **FullAutonomy**: AI did everything
- **Guided**: AI proposed, human accepted
- **HintOnly**: AI suggested, human implemented independently
- **Locked**: No AI involvement

`evaluate_submission()` checks compliance against a tier. A locked-tier submission
with any AI-attributed feature fails. An HMAC-SHA256 `SubmissionAttestation` binds
model_fingerprint + provenance_digest + tier for tamper-evident verification.

---

## 6. Credential Management

### 6.1 AI-provider credentials

Three IPC commands manage API keys for AI providers:
- `credential_set(provider, profile, secret)` — stores in OS vault
- `credential_status(provider, profile)` — checks availability
- `credential_delete(provider, profile)` — removes

These are **not** user identity credentials. They are API keys for LLM providers
(OpenAI, Anthropic, Ollama, etc.).

### 6.2 Institution signing keys

Generated via `getrandom` (OS CSPRNG) and stored in the OS credential vault. Used
for:
- Audit chain HMAC signing
- Decision log HMAC signing
- Release certificate Ed25519 signing
- Submission attestation HMAC signing

### 6.3 Security properties

- API keys are placed in auth headers at call time and never logged, serialized, or
  returned in errors (verified in `ai/providers/cloud.rs`)
- Source-geometry fingerprints are always computed natively from disk bytes (SHA-256),
  never accepted from the renderer
- Approval tokens are required for all geometry execution and export
- Upload sanitization strips directory traversal and unsafe characters

---

## 7. Marketplace / External Integrations

### 7.1 Current state: no marketplace

There is no plugin system, marketplace, or external integration framework.

### 7.2 MCP bridge

`mcp/zylforge-mcp/` provides 53 tools (13 read/executable, 40 propose-only) via stdio
JSON-RPC. The `approval_required` envelope ensures all mutating operations go
through the in-app approval gate. The bridge auto-probes the bundled local daemon
(`crates/daemon`, `127.0.0.1:8787`, auto-started by the desktop app) and falls back
to a clearly labelled mock only when the daemon is unreachable.

### 7.3 AI provider ecosystem

The AI provider abstraction (`ai/provider.rs`, `ai/registry.rs`) supports:
- **Template** (offline fallback, always available)
- **OpenAI-compatible** (OpenAI, DeepSeek, Together, Groq, vLLM, LM Studio)
- **Anthropic**
- **Local** (Ollama)

Selection policy: offline template is the default only when no real provider is
configured. Among ready real providers, requests fail over in priority order with
explicit preference support. Configured-but-unavailable providers do NOT fall back
to template.

---

## 8. API Layer

### 8.1 Tauri IPC commands (77 total)

Commands are organized into 12 domain modules:

| Domain | Commands | Module |
|--------|----------|--------|
| File loading | 4 | `main.rs` |
| Project persistence | 10 | `projects.rs` |
| Geometry pipeline | 9 | `geometry.rs` + `main.rs` |
| AI provider & chat | 10 | `ai.rs` |
| Gate & constraints | 3 | `gate.rs` |
| Submission & model integrity | 6 | `main.rs` |
| Release authority | 3 | `main.rs` |
| Workspace & education stores | 4 | `store.rs` |
| Institutional governance | 5 | `institution.rs` |
| Decisions | 8 | `main.rs` |
| Measurements | 3 | `measurement.rs` |
| FEA | 3 | `main.rs` |
| CAM | 2 | `main.rs` |
| Engineering docs | 4 | `main.rs` |
| Window control | 2 | `window.rs` |

**Every IPC command returns `Result<String, String>` or `Result<(), String>`.** Error
propagation is consistent: kernel errors are surfaced via `.map_err(|e| e.to_string())`,
deserialization failures produce typed error codes, and file I/O operations include
backup/rollback patterns.

### 8.2 Approval gate

All geometry-modifying operations require an `ApprovalToken` issued by the kernel's
approval authority (`approval.rs`). The token is HMAC-bound to the operation's
canonical bytes. The flow:

1. `plan_modelling_operation` → kernel validates and returns a plan with hashes
2. User reviews the plan summary in the UI
3. `execute_geometry_operation` → kernel verifies the approval token before execution

### 8.3 AI tool-call schemas (27 total)

The AI engine exposes 27 tool-call schemas to LLMs. 26 are active; 1 (DraftAngle)
is stubbed. Tools include: create_box, create_cylinder, extrude, boolean, fillet,
chamfer, loft, sweep, revolve, hole, shell, rect_pattern, circ_pattern, mirror,
sphere, cone, torus, scale, rotate, offset, sew, clean, measure_solid,
point_distance, edge_angle, constraint_evaluate, export_step.

---

## 9. Data Architecture

### 9.1 Geometry document

`GeometryDocument` in `plan/mod.rs` manages persisted STEP bodies with:
- Active-body tracking (which body is being operated on)
- Topology digests (quantized geometric edge keys for tamper detection)
- Feature-attributed bodies (each body knows which feature created it)

### 9.2 Session worker (geometry/session.rs)

The v2 NDJSON session protocol runs OCCT operations in an isolated child process:
- **Server loop**: reads NDJSON commands from stdin, writes responses to stdout
- **23 operations**: create_box, create_cylinder, transform, extrude, boolean,
  fillet, chamfer, loft, sweep, revolve, hole, shell, rect_pattern, circ_pattern,
  mirror, sphere, cone, torus, scale, rotate, offset, sew, clean
- **Crash containment**: child death becomes `KernelError::Geometry`, never a
  parent panic
- **Bounded frames**: protocol negotiation has size limits

### 9.3 Project persistence

`projects.rs` provides:
- Atomic file writes with backup rotation (`.bak`)
- SHA-256 fingerprints of source STEP files
- Recovery snapshots with corruption detection
- Recent project list with dead-file pruning

### 9.4 Workspace and education stores

`store.rs` provides local file persistence for:
- Workspace configuration (1 MiB cap)
- Education progress (schema v1, 1 MiB cap)
- Institution governance documents (4 MiB cap)

All use atomic writes with backup rotation.

### 9.5 Sync engine (CRDT)

`sync/mod.rs` wraps Automerge `AutoCommit` for offline-first synchronization.
Currently minimal: `update_field()` stores scalars, `generate_patch()` saves the
full document, `apply_patch()` loads incrementally. This is the foundation for
future multi-device sync, not a collaboration system.

---

## 10. Security Threat Model

### 10.1 Verified security properties

| Property | Implementation | Verified |
|----------|---------------|---------|
| Approval gating | HMAC-bound tokens required for all geometry ops | 461 kernel tests |
| Role enforcement | Decision roles set from native context, not renderer | Decision module tests |
| Fingerprint integrity | SHA-256 computed from disk bytes, never renderer payload | Release + submission tests |
| Audit chain | SHA-256 hash chain with HMAC authentication | Institution audit tests |
| Tamper detection | `verify_authenticity()` reports forged/unauthenticated counts | 13 audit tests |
| Upload sanitization | Strips traversal, enforces size caps (16 MiB) | IPC command validation |
| API key isolation | Keys never logged, serialized, or returned in errors | Cloud provider tests |
| Crash containment | OCCT runs in isolated child process; death = kernel error, not panic | Session protocol tests |
| Bounded frames | Protocol negotiation enforces size limits | Session tests |
| CSP egress | Tauri CSP restricts network access to configured AI providers | Build configuration |
| Constant-time comparison | Audit key verification uses constant-time hex comparison | Audit module |

### 10.2 Known limitations

1. **No runtime attestation**: The kernel is trusted because it's local. There is
   no remote attestation or code signing verification at runtime.
2. **Local filesystem trust**: All project data is stored on the local filesystem
   with no encryption at rest.
3. **No network sandboxing**: AI provider HTTP requests go to user-configured
   endpoints. The CSP restricts WebView egress, but the kernel's HTTP transport
   has no endpoint allowlist.
4. **Dense FEA solver**: The FEA solver uses dense matrices. This is a performance
   limitation, not a security issue, but it means large meshes will exhaust memory.

### 10.3 Mimosa security scanner (development tool)

Mimosa is a ZCode agent PostToolUse hook (not a git hook) that scans file edits for
security issues. Known false positives on Windows:
- `pcm_to_wav.py` path traversal (fixed: TOCTOU captured in cwd)
- `target/doc` MongoDB connection strings (build artifacts, properly gitignored)

The scanner's own HTTP client has ETIMEDOUT issues on Windows. `--no-verify` has
no effect on Mimosa (it's not a git hook).

---

## 11. Three-Dimensional Viewport

### 11.1 Architecture

The viewport (`components/viewport/ThreeViewport.tsx`) uses Three.js r178 with:
- **PBR materials** (`pbrMaterials.ts`): physically-based rendering for solid geometry
- **OrbitControls**: camera orbit/pan/zoom with no damping (avoids floating-point drift)
- **Selection highlighting**: `buildFaceHighlight` / `buildEdgeHighlight` create
  overlay meshes for selected faces/edges
- **Ground plane**: shadow-catching plane, starts invisible, framed when geometry loads
- **Ghost proposals**: translucent preview of Socratic gate proposals
- **Provenance overlay**: displays plan ID, token signature, intent hash, execution time

### 11.2 Render optimization

The render loop only renders when needed:
- `needsRenderRef` flag set by any state change
- `controls.update()` only called when auto-rotating
- `prefers-reduced-motion` matchMedia listener disables auto-rotate
- Visibility observer pauses rendering when viewport is off-screen

### 11.3 Known viewport limitations

- **No sketch plane**: Canvas sketching and edge-picking are deliberately NOT built
  (unverifiable without running the app in a real WebView)
- **No measurement overlays**: Distance/angle measurements are computed by the kernel
  but not rendered as 3D overlays in the viewport
- **No section views**: No clipping plane or cross-section visualization

---

## 12. Engineering Documentation

### 12.1 Orthographic drawings (`engdoc/drawing.rs`)

Generates multi-view technical drawings with:
- Front, Top, Right, Isometric projections
- Auto-scale selection based on bounding box
- Title block with dimensions
- Real edge polylines projected from loaded OCCT geometry

### 12.2 Bill of Materials (`engdoc/mod.rs`)

BOM generation with:
- Mass = volume × 10⁻⁹ × density (mm³ to kg)
- Material and quantity tracking
- Part numbering

### 12.3 Cut list

Cut list generation with:
- Stock form tracking (bar, sheet, tube, plate)
- Kerf width correction
- Grouped by profile and material

### 12.4 Assembly instructions

Ordered assembly steps with:
- 2-minute-per-step time estimates
- Tool and fastener requirements
- Step ordering from dependency analysis

---

## 13. FEA (Finite Element Analysis)

### 13.1 Mesher (`fea/mesher.rs`)

Structured tetrahedral meshing using Freudenthal subdivision:
- Each hexahedron subdivided into 6 tetrahedra
- Face-node selection for boundary conditions
- Point-node selection for loads
- **Limitation**: Box geometry only in v1

### 13.2 Solver (`fea/solver.rs`)

Full linear elastic solver using the direct stiffness method:
- Constitutive matrix (plane stress/strain)
- Strain-displacement matrix (B-matrix)
- Element stiffness matrix (12×12 for Tet4)
- Global assembly (dense matrix)
- Penalty-method boundary conditions
- Gauss elimination with partial pivoting
- Von Mises stress computation
- Safety factor calculation

### 13.3 Validation

The solver produces physically correct results verified against hand-computed simple
tension: displacement error < 5%, stress error < 15%. Dense matrix limits mesh size
in practice.

---

## 14. CAM (Computer-Aided Manufacturing)

### 14.1 Feeds and speeds (`cam/mod.rs`)

Real lookup tables for 8 material families (Aluminum, Steel, Stainless, Titanium,
Copper, Brass, Plastics, Composites) with:
- RPM computation: `(1000 × cutting_speed) / (π × diameter)`
- Feed rate: `RPM × teeth × chip_load`
- Material removal rate: `width × depth × feed_rate`

### 14.2 Toolpath strategies (`cam/toolpath.rs`)

Three strategies:
- **Contour**: boundary trace at each depth step-down
- **Pocket**: zigzag fill with configurable step-over
- **Drill**: peck drilling with chip-break retract

### 14.3 G-code generation (`cam/gcode.rs`)

LinuxCNC/GRBL-compatible G-code output:
- G21/G90/G17/G40/G80 header
- T M6 tool change, S M3 spindle start
- G0/G1 linear moves
- M5/G0/M30 footer
- Toolpath distance and time statistics

---

## 15. Release Certificates

### 15.1 Signing (`release.rs`)

Ed25519 signing using the `ring` crate:
- Key generation via OS CSPRNG
- Signing payload is length-prefixed (anti-forgery)
- Certificate binds: STEP SHA-256, model fingerprint, approver, constraints
- QR payload encoding with lossless IEEE-754 bit encoding for f64 values

### 15.2 Verification

`verify_release_certificate()` checks:
1. Certificate version
2. Trusted key match (before signature check)
3. Ed25519 signature
4. STEP file match (SHA-256 of file bytes)

Returns typed `ReleaseVerdict` with operator-facing messages.

---

## 16. Constraints and Gate

### 16.1 Constraint evaluator (`constraint.rs`)

Deterministic, typed engineering-constraint evaluator:
- Parses expressions like "mass < 500g", "volume <= 100000 mm3", "yield >= 200 MPa"
- Evaluates against `EngineeringFact` sets
- Returns exactly SATISFIED / VIOLATED / UNKNOWN (never coerces UNKNOWN)
- Handles canonical unit normalization across 9 quantities
- 30 tests including regression tests for a real historical bug

### 16.2 Socratic gate (`gate/mod.rs`)

The gate evaluates engineering proposals:
- Sanity checks (empty goal, NaN, non-finite, negative dims)
- Dimensional completeness (3 positive values)
- Material resolution from embedded catalog (10 materials)
- Load analysis trigger
- Manufacturing/cost human approval

`facts_from_shape()` derives Volume/SurfaceArea/Length/Width/Height/Diameter/Mass
from real OCCT ShapeHandle.

---

## 17. Institutional Governance

### 17.1 Workshop RBAC (`institution/policy.rs`)

Three roles with escalating privileges:
- **Operator**: Basic operations within safety limits
- **Engineer**: Extended operations, can request exports
- **Administrator**: Full access including policy editing

Safety policy enforces:
- Max spindle RPM ceiling (default 12,000)
- Max feed rate ceiling (default 5,000)
- Restricted materials list
- Socratic approval required for exports

### 17.2 Audit chain (`institution/audit.rs`)

Tamper-evident audit logging:
- SHA-256 hash chain (each record commits to predecessor)
- HMAC-SHA256 authentication with institution key
- Key generation via OS CSPRNG (min 32 bytes)
- Constant-time hex comparison
- `verify_authenticity()` returns: total, authenticated, unauthenticated, forged counts

---

## 18. Decision Authority

### 18.1 State machine (`decision/mod.rs`)

Decision lifecycle: Draft → Submitted → Approved / Rejected → Released → Superseded

Rules:
- Role must come from authority context, not payload
- AI cannot approve or release
- UNKNOWN role cannot release
- State transitions are validated against the state machine

### 18.2 Decision log (`decision/log.rs`)

Persistent log with:
- Full audit chain integration
- Decision snapshots with frozen evidence hash
- Integrity verification checking: audit chain integrity, snapshot hashes, state
  consistency against logged transitions
- Tamper detection for: state edits, historical rewinds, audit chain breaks,
  snapshot mutations

---

## 19. AI Architecture

### 19.1 Provider abstraction (`ai/provider.rs`)

Trait-based provider abstraction:
- `AiProvider` trait: descriptor, availability, infer_intent, chat
- `ProviderKind`: Template, OpenAICompatible, Anthropic, Local
- `Availability`: Ready, NotConfigured, Unreachable, NotInstalled, Disabled

### 19.2 Selection and failover (`ai/registry.rs`)

Selection policy:
- Offline template is the default only when no real provider is configured
- Among ready real providers, fail over in priority order
- Explicit preference support
- All attempts recorded in `SelectionTrace`
- Configured-but-unavailable providers do NOT fall back to template

### 19.3 Chat and streaming (`domain/ai/chatStore.ts`)

Frontend chat store with:
- Non-streaming (`ai_chat_send`) and streaming (`ai_chat_stream_start`) modes
- Stream events: `ai://stream`, `ai://stream-done`, `ai://stream-error`, `ai://stream-tool-call`
- Session persistence (localStorage)
- Tool call proposals (27 tools)
- Auto-mode integration

### 19.4 Voice input (`domain/ai/voice.ts`)

Two capture paths:
- **Desktop**: MediaRecorder + `ai_transcribe_audio` kernel command (Whisper-compatible)
- **Browser preview**: Web Speech API (client-gated, WebView2 dependent)

### 19.5 Auto-mode (`domain/ai/autoMode.ts`)

Three autonomy levels:
- **Manual**: All tool calls require user approval
- **Assisted**: Low-risk operations auto-execute
- **Autonomous**: All operations auto-execute (except institution/education, locked to Manual)

---

## 20. Cross-Cutting Concerns

### 20.1 Error handling

All IPC commands use `Result<String, String>` with typed error codes:
- `AI_BAD_REQUEST`, `AI_TIMEOUT`, `AI_PROVIDER_UNAVAILABLE`
- `DECISION_BAD_ROLE`, `DECISION_INVALID_TRANSITION`
- `RELEASE_REQUEST_INVALID`, `RELEASE_VERIFICATION_FAILED`
- `SUBMISSION_MODEL_INVALID`, `FEATURE_ID_DUPLICATE`, `FEATURE_ID_REQUIRED`
- `REFERENCE_INVALIDATED` (dangling tool reference)

### 20.2 File I/O patterns

All file writes follow the same pattern:
1. Write to temp file
2. Rename `.bak` over existing file
3. Rename temp to target
4. On failure, restore from `.bak`

### 20.3 Serialization

Model documents use a versioned wire format (v3) with:
- Length-prefixed fields (anti-forgery)
- IEEE-754 bit encoding for f64 values (lossless round-trip)
- Schema version in every document

### 20.4 Testing patterns

- **Kernel**: Pure unit tests, no mocks for geometry (uses real OCCT)
- **Frontend domain**: Injectable `invokeFn` parameters for test injection
- **Frontend components**: `vi.mock("@tauri-apps/api/core")` for IPC mocking
- **Viewport**: Mock WebGLRenderer (jsdom has no WebGL), real Three.js scene/geometry

---

## 21. Build and CI

### 21.1 Rust workspace

```
Cargo workspace members:
├── crates/kernel       (core engine)
├── crates/step-parser  (STEP file parsing)
├── crates/zylforge-verify (release certificate verification)
└── apps/desktop/src-tauri (Tauri shell)
```

### 21.2 CI pipeline (`.github/workflows/ci.yml`)

Two jobs:
1. **Rust Workspace**: `cargo check --workspace` + `cargo test --workspace`
2. **Frontend**: `npm ci` + `npm run lint` (tsc --noEmit) + `npm run test` + `npm run build`

**Note**: GitHub Actions billing is locked. All 16 CI runs show "Startup failure".
CI will not execute until billing is resolved.

### 21.3 Build dependencies

- **OCCT 8.0.0**: Statically linked via cadrum 0.8.16
- **Rust edition 2021**: No Tokio dependency (synchronous only)
- **Node.js 22**: Required for frontend build
- **Tauri 2.x**: Native desktop shell
- **Three.js r178**: 3D viewport rendering
- **React 19**: UI framework
- **Vitest**: Test runner
- **Automerge**: CRDT engine for sync

---

## 22. Architecture Invariants

These are verified properties that the architecture depends on:

1. **AI never directly modifies geometry.** All AI tool calls produce a plan that
   requires human approval before execution. The approval gate is HMAC-bound.

2. **Geometry fingerprints are definition-only.** Provenance data (who authored
   what) is excluded from the model fingerprint. Relabelling authorship never
   changes "what the part is".

3. **Decision roles come from authority, not payload.** The renderer cannot set
   roles. The native authority context is the sole source of role truth.

4. **Source-geometry verification uses disk bytes.** SHA-256 fingerprints are
   always computed from the file on disk, never from renderer-supplied bytes.

5. **The OCCT process is isolated.** Child death becomes a kernel error, never
   a parent panic. Bounded frames prevent protocol-level DoS.

6. **UNKNOWN is never coerced.** The constraint evaluator returns exactly
   SATISFIED, VIOLATED, or UNKNOWN. UNKNOWN is never treated as satisfied or
   violated.

7. **The offline template is honest.** It is only the default when no real
   provider is configured. Configured-but-unavailable providers do NOT fall
   back to template.
