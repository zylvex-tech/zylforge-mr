# ZylForge — Future Upgrades & Cloudflare/AWS Strategy

---

## Part 1: High-Impact Future Upgrades

These upgrades are ordered by impact-to-effort ratio — the ones that make ZylForge dramatically stronger for the least work come first.

---

### Tier A: Immediate Wins (1–2 weeks each)

#### 1. Interactive 2D Sketch Canvas
**Impact:** TRANSFORMATIVE — this is the #1 gap between ZylForge and professional CAD
**Effort:** 36 days (the largest single effort item on the roadmap)
**What:** WebGL/Canvas2D sketch environment where users draw lines, arcs, circles on a plane, apply geometric constraints (horizontal, vertical, coincident, tangent, parallel, perpendicular), add dimension constraints, and extrude the result. The constraint solver already exists in `crates/kernel/src/sketch/mod.rs` — the missing piece is the interactive UI.
**Why it matters:** Without sketching, ZylForge can only create primitives and combine them. With sketching, users can create any 2D profile and extrude/revolve/sweep it into arbitrary geometry. This unlocks 80% of real-world mechanical design.

#### 2. Cloudflare Workers API Backend
**Impact:** HIGH — enables cloud sync, multi-user, and hosted features
**Effort:** 2–3 weeks
**What:** Deploy a Cloudflare Workers API that provides: user authentication (via Cloudflare Access or custom JWT), project storage (R2), real-time sync (Durable Objects), and a hosted MCP endpoint.
**Why it matters:** ZylForge is currently purely local. A lightweight cloud layer enables project sync across devices, collaboration, and institutional deployment without managing servers.

#### 3. Code Signing + Auto-Update
**Impact:** HIGH — required for professional distribution
**Effort:** 1–2 weeks
**What:** Sign the Windows executable with an EV code signing certificate, sign the macOS app with an Apple Developer certificate, implement Tauri's built-in updater with a Cloudflare R2-hosted update manifest.
**Why it matters:** Without code signing, Windows SmartScreen and macOS Gatekeeper block the app. Without auto-update, users run stale versions.

#### 4. GitHub Actions CI/CD Fix
**Impact:** MEDIUM — unblocks all automated testing and release
**Effort:** 1 day
**What:** Resolve the GitHub Actions billing issue (all 16 runs show "Startup failure"). Set up workflows for: `cargo test --workspace`, `npm run test`, `cargo build --release`, `npm run build`, and release artifact publishing.
**Why it matters:** Without CI, every release is manual and untested on clean machines.

---

### Tier B: Professional Features (2–4 weeks each)

#### 5. Crash Reporting + Telemetry
**What:** Sentry for crash reporting (self-hosted or cloud), opt-in anonymous telemetry for feature usage tracking
**Where:** Cloudflare Workers for telemetry ingestion, Sentry for crash analysis
**Why:** You cannot fix what you cannot see. Crash reports are essential for a desktop app.

#### 6. Assembly Interference Detection
**What:** After solving assembly mates, run boolean intersection between all component pairs. If the intersection is non-empty, report the interfering bodies and the overlap volume.
**Effort:** 1 week (the boolean engine already exists)
**Why:** Assembly without interference detection is a toy. Every professional CAD user checks for interferences before manufacturing.

#### 7. Nonlinear FEA
**What:** Material nonlinearity (plasticity), geometric nonlinearity (large deformation), contact nonlinearity (touching surfaces)
**Effort:** 4–6 weeks
**Why:** Linear FEA is useful for preliminary design but fails on: plastic deformation, buckling, snap-through, contact problems. Nonlinear FEA is what separates student tools from professional tools.

#### 8. CAM Cutter Compensation + Work Coordinates
**What:** G41/G42 cutter compensation, G54-G59 work coordinate systems, tool length compensation (G43)
**Effort:** 2 weeks
**Why:** Without cutter compensation, the generated G-code produces parts that are off by the tool radius. Without work coordinates, the operator must manually offset every program.

#### 9. 4th Axis CAM
**What:** Rotary indexing and continuous 4th-axis machining for cylindrical parts
**Effort:** 3–4 weeks
**Why:** 3-axis CAM is sufficient for prismatic parts but cannot machine undercuts, turbine blades, or spiral features. 4th axis unlocks a huge class of parts.

---

### Tier C: Platform Features (1–3 months each)

#### 10. Cloudflare Durable Objects for Real-Time Collaboration
**What:** Use Durable Objects as the WebRTC signaling server and CRDT state holder. Each project gets a Durable Object that manages peer connections, broadcasts changes, and persists the latest state.
**Why:** This eliminates the need for a dedicated signaling server. Durable Objects are globally distributed, automatically scale, and have built-in persistence.

#### 11. AWS S3 + Lambda for Heavy Computation
**What:** Offload expensive FEA meshing and CAM toolpath generation to AWS Lambda when the local machine is slow. Store project files in S3 with versioning.
**Why:** Large FEA meshes (10K+ nodes) can take minutes on a laptop. Lambda with 10GB memory can solve them in seconds. S3 provides durable, versioned project storage.

#### 12. WebAssembly Kernel
**What:** Compile the Rust kernel to WebAssembly for a browser-based version of ZylForge. Use SharedArrayBuffer + Web Workers for parallel FEA solving.
**Why:** A browser version eliminates installation friction. Students and casual users can try ZylForge without downloading anything. The kernel is pure Rust with no system dependencies (except OCCT, which can be compiled to WASM).

#### 13. Mobile Companion App
**What:** React Native app for: viewing 3D models (read-only), approving AI proposals, reviewing release certificates, checking project status
**Why:** Engineers are not always at their desk. A mobile companion lets them approve designs, review measurements, and check project status from the shop floor or meeting room.

#### 14. Plugin System
**What:** WASM-based plugin system where users can write custom geometry operations, FEA solvers, CAM strategies, or export formats as plugins. Plugins run in a sandboxed WASM runtime.
**Why:** No single CAD system can serve every industry. A plugin system lets the community extend ZylForge for: sheet metal, mold design, piping, electrical, architecture, 3D printing, robotics.

---

### Tier D: Differentiation Features (3–6 months each)

#### 15. Generative Design
**What:** Topology optimization that takes a design space, loads, constraints, and material, and produces an optimized shape that minimizes weight while meeting stress/deflection targets.
**Why:** This is the killer feature that Autodesk charges $5,000/year for in Fusion 360. ZylForge's FEA solver + OCCT geometry engine already provide 60% of the foundation.

#### 16. Manufacturing Process Simulation
**What:** Simulate casting, forging, injection molding, and additive manufacturing processes. Predict: fill patterns, cooling rates, residual stresses, warpage.
**Why:** This moves ZylForge from "design tool" to "design-for-manufacturing tool." It is a major differentiator against FreeCAD, Fusion 360, and SolidWorks.

#### 17. Digital Twin Integration
**What:** Connect ZylForge models to IoT sensor data. Display real-time stress, temperature, vibration overlaid on the 3D geometry. Predict maintenance schedules based on actual usage vs design limits.
**Why:** This is the future of engineering. Every major CAD vendor (Siemens, Dassault, PTC) is building digital twin capabilities. ZylForge's local-first architecture is uniquely suited for edge deployment.

---

## Part 2: Cloudflare & AWS Strategy

### What Cloudflare Is Best For

| Service | Use Case | Why Cloudflare |
|---------|----------|---------------|
| **Workers** | API backend, auth, webhook handlers | Global edge deployment, zero cold starts, generous free tier |
| **Durable Objects** | Real-time collaboration signaling, CRDT state | Stateful, globally coordinated, built-in persistence |
| **R2** | Project file storage, STEP file hosting, update manifests | S3-compatible, zero egress fees, integrated with Workers |
| **KV** | User preferences, feature flags, session storage | Global low-latency reads, eventually consistent |
| **Pages** | Marketing website (zylforge.com) | Git-based deployment, free SSL, global CDN |
| **Access** | Team authentication for internal tools | Zero-trust, integrates with existing identity providers |
| **Workers AI** | Lightweight AI inference (classification, embedding) | Runs at the edge, no GPU management |
| **Cloudflare One** | Zero-trust network for institutional deployments | Secure access to on-premise ZylForge instances |

### What AWS Is Best For

| Service | Use Case | Why AWS |
|---------|----------|---------|
| **Lambda** | Heavy FEA/CAM computation | 10GB memory, 15min timeout, pay-per-use |
| **S3** | Long-term project archival, backup | Industry standard, versioning, lifecycle policies |
| **DynamoDB** | User accounts, project metadata, audit logs | Single-digit ms latency, auto-scaling |
| **Cognito** | User authentication for hosted mode | Managed OAuth/OIDC, MFA, social login |
| **ECR + ECS** | Self-hosted daemon for institutional deployments | Container orchestration, auto-scaling |
| **SageMaker** | Training custom AI models for generative design | GPU instances, managed training pipeline |
| **IoT Core** | Digital twin sensor ingestion | MQTT broker, device management |
| **CloudFront** | Static asset CDN for the marketing site | Global distribution, Lambda@Edge |

### Recommended Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    User's Machine                            │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              ZylForge Desktop (Tauri)                │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │    │
│  │  │ Local    │  │ Kernel   │  │ Cloud Sync       │  │    │
│  │  │ Projects │  │ (OCCT)   │  │ Client           │  │    │
│  │  └──────────┘  └──────────┘  └────────┬─────────┘  │    │
│  └───────────────────────────────────────┼─────────────┘    │
└──────────────────────────────────────────┼──────────────────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    │                      │                      │
          ┌─────────▼──────────┐  ┌────────▼────────┐  ┌────────▼────────┐
          │   Cloudflare       │  │   AWS            │  │   Cloudflare    │
          │   Workers API      │  │   Lambda         │  │   Durable       │
          │                    │  │                  │  │   Objects        │
          │  • Auth (JWT)      │  │  • Heavy FEA    │  │                  │
          │  • Project CRUD    │  │  • CAM compute  │  │  • WebRTC        │
          │  • File upload     │  │  • AI inference  │  │    signaling     │
          │  • Webhooks        │  │                  │  │  • CRDT state    │
          └─────────┬──────────┘  └────────┬────────┘  └────────┬────────┘
                    │                      │                      │
          ┌─────────▼──────────┐  ┌────────▼────────┐           │
          │   Cloudflare R2    │  │   AWS S3         │           │
          │                    │  │                  │           │
          │  • Project files   │  │  • Archive       │           │
          │  • STEP files      │  │  • Backup        │           │
          │  • Update manifest │  │  • Versioning    │           │
          └────────────────────┘  └──────────────────┘           │
```

### Phase 1: Cloudflare-First (Month 1–2)

1. **Migrate zylforge.com to Cloudflare Pages** — Git-based deployment, free SSL, global CDN
2. **Deploy Workers API** — `/auth/*`, `/projects/*`, `/sync/*` endpoints
3. **R2 for project storage** — Upload/download STEP files and project documents
4. **KV for user preferences** — Theme, language, recent projects
5. **Cloudflare Access** — Protect staging/internal tools

### Phase 2: Add AWS for Heavy Lifting (Month 3–4)

1. **Lambda for FEA** — Large mesh solving, topology optimization
2. **DynamoDB for user accounts** — When hosted mode launches
3. **Cognito for OAuth** — Google, GitHub, Microsoft social login
4. **S3 for archival** — Long-term project backup with lifecycle policies

### Phase 3: Real-Time + AI (Month 5–6)

1. **Durable Objects for collaboration** — WebRTC signaling, CRDT state management
2. **Workers AI for lightweight inference** — Intent classification, material recommendation
3. **SageMaker for generative design** — Train topology optimization models
4. **IoT Core for digital twin** — Sensor data ingestion from manufacturing equipment

---

## Part 3: Cost Estimates

### Cloudflare (Free Tier covers development)

| Service | Free Tier | Pro ($20/mo) | Business ($200/mo) |
|---------|-----------|--------------|---------------------|
| Workers | 100K req/day | 10M req/mo | 50M req/mo |
| R2 | 10GB storage | 1TB storage | 100TB storage |
| KV | 100K reads/day | 10M reads/mo | 50M reads/mo |
| Durable Objects | 1M requests/mo | 50M requests/mo | 500M requests/mo |
| Pages | Unlimited | Unlimited | Unlimited |

**Recommendation:** Start with the free tier. Upgrade to Pro when you have paying users.

### AWS (Pay-per-use)

| Service | Estimated Monthly Cost (100 users) |
|---------|-------------------------------------|
| Lambda (FEA) | $5–20 (pay per invocation) |
| S3 (storage) | $5–10 (depends on data volume) |
| DynamoDB | $5–15 (on-demand pricing) |
| Cognito | $0 (first 50K MAU free) |
| CloudFront | $1–5 (depends on traffic) |

**Recommendation:** AWS costs scale with usage. Start with minimal services and add as needed.

---

## Part 4: What ZylForge Should Become

### The Vision (2027)

ZylForge should be the **engineering operating system** that sits between:
- **FreeCAD** (free, open-source, but difficult to use and limited)
- **Fusion 360** (commercial, cloud-dependent, subscription-locked)
- **SolidWorks** (enterprise, expensive, Windows-only)

ZylForge's unique position:
- **Local-first** — works offline, no cloud dependency for core features
- **AI-native** — AI is not a bolt-on, it is the primary interface
- **Open kernel** — real OCCT geometry, not a proprietary format
- **Education-first** — learning is built in, not an afterthought
- **Provenance-bound** — every measurement, every decision, every export is cryptographically signed

### The Target Users

| Segment | Size | Willingness to Pay | Key Need |
|---------|------|-------------------|----------|
| Engineering students | 10M+ globally | $0–50/year | Learn CAD/CAM/FEA with real tools |
| Hobbyist makers | 5M+ globally | $0–100/year | Design parts for 3D printing and CNC |
| Professional engineers | 2M+ globally | $200–500/year | Full-featured CAD with AI assistance |
| Small manufacturers | 500K+ globally | $500–2000/year | CAM, G-code, release certification |
| Universities | 50K+ globally | $1000–5000/year | Institutional deployment, grading, audit |
| Defense/Aerospace | 10K+ globally | $5000–50000/year | Sovereignty, audit trail, air-gapped deployment |

### The Revenue Model

| Tier | Price | Includes |
|------|-------|----------|
| **Community** | Free | Local desktop, 9 learning modules, basic FEA/CAM, community support |
| **Professional** | $29/month | Cloud sync, collaboration, advanced FEA, 4th-axis CAM, priority support |
| **Enterprise** | $99/month | Institutional governance, RBAC, audit chain, SSO, custom deployment |
| **Academy** | $499/year per institution | Unlimited seats, grading, assignment management, LMS integration |
