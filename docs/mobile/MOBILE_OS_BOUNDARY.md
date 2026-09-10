# Mobile ↔ OS Boundary

> ZylForge Education Platform — What runs on mobile vs. what runs on ZylForge OS (desktop/kernel).
> Status: Architecture. Date: 2026-09-10.

---

## 1. Guiding Principle

**The mobile app teaches. The OS builds.**

The mobile education app is a consumer of ZylForge OS capabilities, not a replica. It uses Three.js geometry previews for educational purposes and makes clear which operations produce a local geometry preview versus which are educational visualizations only.

---

## 2. Layer Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                    ZylForge OS (Desktop)                       │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ ZylForge Kernel (Rust, 461 tests, 26 ops)              │ │
│  │ cadrum 0.8.16 (OpenCASCADE bindings)                    │ │
│  │ STEP/IGES/BREP import/export                            │ │
│  │ Topology resolution, feature graph, measurement         │ │
│  │ HMAC approval gate, audit chain                         │ │
│  └─────────────────────┬───────────────────────────────────┘ │
│                        │ Tauri IPC (invoke)                  │
│  ┌─────────────────────┴───────────────────────────────────┐ │
│  │ Desktop Frontend (React + Three.js)                     │ │
│  │ Full engineering UI, AI assistant, project management   │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
                           │
                           │  Shared concepts (not shared code)
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                  MOBILE APP (Android)                         │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │ Education Domain (Kotlin + Compose)                     │ │
│  │ Tutorial content, assessments, progress, evidence       │ │
│  └─────────────────────┬───────────────────────────────────┘ │
│                        │                                     │
│  ┌─────────────────────┴───────────────────────────────────┐ │
│  │ 3D Viewport (WebView + Three.js)                        │ │
│  │ • 6 GEOMETRY ops: Three.js geometry preview             │ │
│  │ • 17 SIMULATION ops: educational visualization only     │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Capability Matrix

### 3.1 Geometry Operations (6) — Three.js Geometry Preview

These operations produce a real Three.js geometric construction locally on mobile. They correspond conceptually to operations supported by ZylForge OS, but the mobile output is mesh-based, not B-rep. **This is NOT authoritative engineering geometry.**

| Operation | Mobile (Three.js) | OS Kernel (cadrum) | Fidelity Gap |
|---|---|---|---|
| **Extrude** | Extrusion of sketch profile (mesh) | B-rep extrusion with OCCT | Mesh approximation vs exact B-rep |
| **Box** | Box mesh generation | B-rep box primitive | Same concept, mesh vs B-rep |
| **Cylinder** | Cylinder mesh generation | B-rep cylinder primitive | Same concept, mesh vs B-rep |
| **Sphere** | Sphere mesh generation | B-rep sphere primitive | Same concept, mesh vs B-rep |
| **Cone** | Cone mesh generation | B-rep cone primitive | Same concept, mesh vs B-rep |
| **Torus** | Torus mesh generation | B-rep torus primitive | Same concept, mesh vs B-rep |

### 3.2 Simulation Operations (17) — Educational Preview Only

These operations produce visual approximations that demonstrate the concept but do not represent real engineering geometry.

| Operation | Mobile (Three.js) | OS Kernel | Classification |
|---|---|---|---|
| **Revolve** | Rotation of profile around axis | Not yet wrapped (blocked) | SIMULATION |
| **Loft** | Surface interpolation between profiles | cadrum loft (recently added) | SIMULATION |
| **Sweep** | Profile along path | cadrum sweep (recently added) | SIMULATION |
| **Union** | Visual merge of two meshes | OCCT boolean union | SIMULATION |
| **Subtract** | Visual difference of two meshes | OCCT boolean subtract | SIMULATION |
| **Intersect** | Visual intersection of two meshes | OCCT boolean intersect | SIMULATION |
| **Fillet** | Edge rounding visualisation | OCCT BRepFilletAPI | SIMULATION |
| **Chamfer** | Edge chamfer visualisation | OCCT BRepFilletAPI | SIMULATION |
| **Shell** | Hollowing visualisation | OCCT BRepOffsetAPI | SIMULATION |
| **Draft** | Taper visualisation | Stub (needs cadrum extension) | SIMULATION |
| **Mirror** | Reflection visualisation | OCCT Transform | SIMULATION |
| **Pattern** | Linear/circular array visualisation | OCCT Transform | SIMULATION |
| **Scale** | Uniform scaling visualisation | OCCT scaling | SIMULATION |
| **Rotate** | Rotation visualisation | OCCT rotation | SIMULATION |
| **Offset** | Surface offset visualisation | OCCT BRepOffset | SIMULATION |
| **Sew** | Surface sewing visualisation | OCCT BRepBuilderAPI | SIMULATION |
| **Clean** | Geometry cleanup visualisation | OCCT ShapeFix | SIMULATION |

---

## 4. Data Flow: Mobile → OS

The mobile app does not send data directly to the OS kernel. The boundary is mediated by **file exchange** (STEP files) and **manual workflow**.

### 4.1 Current Flow (Manual)

```
Mobile: Learner designs in educational viewport
  → Learner exports design as STEP file (if export enabled)
  → Learner transfers file to desktop (USB, email, cloud)
  → OS: Opens STEP file in ZylForge Desktop
  → OS: Performs real engineering operations
  → OS: Exports final geometry
```

### 4.2 Future Flow (Automated — Not Built)

```
Mobile: Learner completes project
  → Design intent captured as operation sequence (JSON)
  → Sent to OS via API / MCP bridge
  → OS: Replays operations on kernel worker
  → OS: Returns authoritative geometry + validation report
  → Mobile: Displays result with proper classification
```

This future flow requires:
- The operation sequence JSON schema (defined in the MCP server, 31 tools)
- The approval_required envelope with provenance hash
- A network bridge between mobile and OS (local WiFi, cloud relay, or direct USB)

---

## 5. What Mobile Does NOT Do

The mobile app explicitly does **not** perform:

| Capability | Why Not |
|---|---|
| B-rep geometry computation | No OpenCASCADE on mobile; Three.js is mesh-only |
| STEP/IGES file import | No kernel to parse B-rep; would require full OCCT port |
| FEA simulation | Requires solver; mobile shows concept only |
| CAM toolpath generation | Requires kernel geometry + CNC logic |
| Topological analysis | Requires B-rep; mobile uses mesh approximations |
| Measurement on geometry | Mesh measurements are imprecise; kernel measurements are authoritative |
| Release certificate signing | Ed25519 signing is an OS-only capability |
| AI-assisted modelling (real) | AI tools execute against the kernel, not the mobile viewport |

---

## 6. What Mobile Does Well

| Capability | Description |
|---|---|
| **Conceptual learning** | Structured curriculum with demonstrations and exercises |
| **Visual intuition** | 3D viewport builds spatial understanding |
| **Progress tracking** | Persistent learning progress with competency badges |
| **Offline access** | Full functionality without network |
| **Accessibility** | Touch-native UI, dark/light themes, responsive |
| **Evidence collection** | HMAC-signed evidence records for competency verification |
| **Assessment** | Automatic grading for quizzes, manual submission for practicals |

---

## 7. Technology Boundary

| Component | Mobile | OS Desktop |
|---|---|---|
| Language | Kotlin | Rust (kernel) + TypeScript (frontend) |
| UI Framework | Jetpack Compose + Material 3 | React + Three.js |
| 3D Rendering | Three.js (WebView) | Three.js (native) |
| Geometry Engine | None (mesh approximations) | cadrum/OpenCASCADE |
| Storage | DataStore + SQLite | File system + IPC |
| DI | Koin | React context / DI |
| Build | Gradle (AGP) | Cargo (Rust) + Vite (TS) |
| Signing | HMAC-SHA256 (local) | Ed25519 (zylforge-verify) |
| Platform | Android (iOS future) | Windows, macOS, Linux |

---

## 8. Shared Concepts (Not Shared Code)

The mobile app and OS share **concepts**, not **code**:

- **Operation names**: "Extrude", "Box", "Cylinder", etc. — same vocabulary
- **Classification system**: GEOMETRY vs SIMULATION — same taxonomy
- **HMAC signing**: Same algorithm, different key management
- **Learning flow**: Learn → Practice → Project → Assess → Prove — same philosophy
- **Approval model**: All operations require explicit user approval (mobile: tap to preview; OS: HMAC gate)

There is no shared library, no cross-compilation, and no code reuse between the mobile app and the OS kernel. The mobile app reimplements the educational subset in Kotlin/Compose, using Three.js for the viewport (same rendering technology as the desktop frontend).

---

## 9. Future Convergence Points

When the platform matures, these are the points where mobile and OS would converge:

| Convergence Point | Description | Timeline |
|---|---|---|
| **MCP Bridge** | Mobile sends operation sequences to OS via MCP server | Post-v1 |
| **Cloud Sync** | Learner progress synced across mobile and desktop | Post-v1 |
| **Shared Assessment** | Assessments graded by OS kernel, displayed on mobile | Post-v1 |
| **Release Certificate** | Mobile triggers OS to sign a release certificate | Post-v1 |
| **AI Co-pilot** | Mobile AI assistant delegates real modelling to OS | Far future |

All convergence points require the institution backend or cloud infrastructure, which are explicitly excluded from the current implementation pass.
