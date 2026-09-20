# PRODUCT TAXONOMY VALIDATION

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | Hypothesis validation — code evidence vs claims |

---

## 1. HYPOTHESIS: Engineering OS + Learn + Institution + Developer/Integration

### Component Validation

| Component | Code Exists | Wired to UI | Tested | Runtime Verified | Verdict |
|---|---|---|---|---|---|
| **Engineering OS** (geometry/FEA/CAM) | ✅ 24 kernel modules | Partial | Partial | Partial | 🟡 PARTIAL |
| **Learn** (education modules) | ✅ Education screens | Partial | Partial | Partial | 🟡 PARTIAL |
| **Institution** (roles/audit) | ✅ Institution module | Partial | Partial | Partial | 🟡 PARTIAL |
| **Developer/Integration** (MCP) | ❌ No MCP server | ❌ | ❌ | ❌ | 🔴 ABSENT |
| **ZylMind** (AI cross-cutting) | ✅ Provider registry + chat | Partial | Partial | Partial | 🟡 PARTIAL |

### Evidence per Component

#### Engineering OS
**What exists:**
- Geometry kernel: 1282-line `mod.rs`, real OCCT FFI, 27 operations
- FEA: Linear elastic tet4 solver, 1563-line `solver.rs`, CSR sparse matrix
- CAM: 2.5D milling, 1147-line `toolpath.rs`, G-code emission
- Materials: 68 materials with fatigue S-N curves
- Sketch: 2D constraint solver with 13 constraint types
- Assembly: Multi-body placement, mate solver (rotational DOF skipped)
- Engineering docs: BOM, cut list, assembly instructions, technical drawing

**What doesn't work:**
- FEA mesh is box-only (never from loaded geometry)
- FEA CG solver documented failure on bending
- CAM operates on hardcoded rectangles (not loaded model)
- Assembly mate solver skips rotational DOF
- 6 interop export formats unreachable from UI

#### Learn
**What exists:**
- Desktop education screens (routed)
- Learning content as JSON modules
- Gamification (XP/badges/streaks)
- EIM (Engineering Intent Model) — implemented but not wired

**What doesn't work:**
- No real course management
- No progress tracking
- No assessment system
- Content quality not audited

#### Institution
**What exists:**
- Institution module with roles and audit
- Academic integrity system (4 tiers)
- Breach reporting

**What doesn't work:**
- No multi-tenant backend
- No real user management
- No course enrollment
- No grade tracking

#### Developer/Integration
**What exists:**
- Nothing. Zero MCP server code. Zero integration endpoints.

#### ZylMind (AI)
**What exists:**
- Provider registry (OpenAI/Anthropic/Ollama/template)
- Real HTTP transport (reqwest)
- Offline template provider
- Streaming chat
- NL → intent → plan
- Secret handling (Windows Credential Manager)
- Voice transcription (registered but not executed)

**What doesn't work:**
- Live cloud call not verified in this audit
- Voice not functional
- Quality of NL → intent depends on provider

---

## 2. PLATFORM/WORKSPACES HYPOTHESIS

### Validation

| Workspace | Code Exists | Wired | Tested | Verdict |
|---|---|---|---|---|
| **Design** | ✅ Geometry kernel + UI panels | Partial | Partial | 🟡 PARTIAL |
| **Simulate** | ✅ FEA + thermal + topopt | Partial | Partial | 🟡 PARTIAL |
| **Manufacture** | ✅ CAM + G-code | Partial | Partial | 🟡 PARTIAL |
| **Plant & Infrastructure** | ❌ | ❌ | ❌ | 🔴 ABSENT |
| **Reality Twin** | 🟡 Digital twin module | ❌ Unreachable | ❌ | 🟣 STUB |
| **Research** | ❌ | ❌ | ❌ | 🔴 ABSENT |
| **Learn** | ✅ Education screens | Partial | Partial | 🟡 PARTIAL |
| **Cloud** | ❌ | ❌ | ❌ | 🔴 ABSENT |

### Evidence
- **Design:** Geometry kernel works end-to-end for STEP import/export, primitives, booleans. UI panels exist but some are standalone calculators.
- **Simulate:** FEA has real solver but box-only meshing and CG failure. Thermal solver exists. Topopt exists but reuses failing FEA.
- **Manufacture:** CAM has real toolpath generation and G-code emission but operates on hardcoded rectangles.
- **Reality Twin:** Digital twin module has sensor data model, MQTT codec, OPC-UA stub. All unreachable (no IPC).
- **Plant & Infrastructure, Research, Cloud:** No implementation.

---

## 3. RECOMMENDATIONS

### For the 20–30 September Execution Master Prompt

1. **Do not claim "Engineering OS" until core workflows work end-to-end.** The kernel is real but the UI integration has gaps.

2. **Do not claim "Learn" platform until there is a real course management system.** Current education screens are minimal.

3. **Do not claim "Institution" until there is multi-tenant backend.** Current institution module is a local-only stub.

4. **Do not claim "Developer/Integration" until MCP server exists.** Zero code.

5. **Do not claim "Cloud" until backend exists.** Zero code.

6. **Focus on what actually works:** STEP import → geometry modification → STEP export → materials → documentation. This is the core vertical that can be demonstrated authentically.

---

## 4. FEATURE RECOMMENDATION GATE

Every recommended feature must answer:

| Question | Required Answer |
|---|---|
| WHY? | Business/engineering reason |
| FOR WHOM? | Target user persona |
| WHAT PROBLEM? | Specific pain point solved |
| WHAT DEPENDENCY? | What must exist first |
| WHAT EVIDENCE? | What proves it works |
| WHAT MUST BE BUILT? | Exact scope of work |
| HOW VERIFY? | Test/evidence method |
| SHOULD IT BE BUILT NOW? | Priority justification |
