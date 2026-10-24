# ZYLFORGE TRUTH OS — The Kernel as Root of Trust

**A novel product concept, researched against the October 2026 market.**
Zylvex Technologies Limited (RC 9864490) · 2026-10-24 · Concept paper (not a commitment)

---

## 1. The thesis in one sentence

> **Every CAD tool in the world draws things; ZylForge becomes the first engineering
> environment where the geometry kernel itself is the cryptographic root of trust for
> what was designed, what was built, and who can prove they built it —
> "Proof-of-Geometry".**

The master plan (Oct 2026) already contains the raw materials: deterministic physical AI,
fail-closed approval gates, feature-attributed replay, HMAC/Ed25519 signing, the Merkle
release certificate, the `.zforge` encrypted vault, and the Learning Studio's
real-document validation. Today those are *internal integrity features*. This concept
flips them outward: **truth stops being infrastructure and becomes the product.** No
CAD, PLM, CAM, or credential platform on earth does this — verified against the current
market in §2.

---

## 2. What the market actually looks like (researched 2026-10-24)

| Camp | Who | What they do | The gap ZylForge takes |
|---|---|---|---|
| Direct-modeling CAD | Shapr3D, Fusion, Onshape | Fast, beautiful modeling; Parasolid/own kernels | Kernels *compute*. They never *witness*. Nothing they export can prove anything. |
| Deterministic AI-CAD | Zoo (KCL text-to-CAD) | Code-based geometry: reproducible, editable | Determinism of *generation*, not accountability of *provenance*. No signing, no gates, no passports. |
| Scan-to-CAD / copilots | Backflip, Leo AI, MecAgent | Scans→editable CAD; assistants over PDM | Reverse results are "editable", not *constraint-verified*; no evidence trail. |
| PLM-DPP compliance | Siemens, Autodesk Fusion Manage FM-DPP, DeSL | Digital Product Passports bolted onto PLM item structures for EU ESPR (2024/1781, ramping to 2027+) | The passport is a *report about* data. The geometry kernel is not involved; nothing is verifiable against the actual model. |
| Education credentials | Open Badges 3.0 / W3C VC 2.0 (Credly, Accredible, Badgr; MSU, NC3, VDCI) | Institutions sign "completed course X" | The evidence is *attendance*, never the artifact. No system on earth signs a student's *actual verified geometry*. |
| Metrology / as-built | CMM reports, digital-twin dashboards | Measure part, produce PDF report | As-designed ↔ as-built lives in two worlds; no cryptographic closure inside one model. |

**The empty quadrant:** nobody has made a geometry kernel a signing authority. Kernels
are treated as calculators everywhere. ZylForge can make the solver's verdict — DOF
resolved, volume exact, watertight, plan-verified — a **signable, portable, verifiable
object**. That primitive does not exist in any product, and everything below is built on
it.

---

## 3. The new primitive: Proof-of-Geometry

A **PoG record** is a kernel-signed statement bound to a model fingerprint:

```jsonc
{
  "pog_version": 1,
  "subject": "f-plate-…",                 // feature or whole-model
  "claim": {
    "kind": "volume_exact",               // | dof_resolved | watertight | plan_verified
    "value": 18095.57, "unit": "mm3",
    "tolerance": "1e-7"
  },
  "model_fingerprint": "a3f…",            // existing kernel model_fingerprint()
  "evidence_chain": ["sketch-hash", "plan-hash", "approval-hash", "regen-hash"],
  "signature": "ed25519:…"                // zylforge-verify crate (already runtime-proven)
}
```

The kernel already computes every field. The only new code is: emit the record, sign it
with the existing `zylforge-verify` Ed25519 engine, and let records be **attached to
three loops** (§4). This is weeks of work, not years — the hard part (determinism,
fail-closed gates, fingerprints, approval HMAC) shipped in Waves C–D2.

**Honest boundary (must be stated in all materials):** Proof-of-Geometry proves
*statements about the model*. It does not physically guarantee a manufactured part
matches — that requires the attestation tiers in §5.2. Tamper-evident ≠ physically
enforced; we sell verifiable evidence, not magic.

---

## 4. Three truth loops + one capsule (the product)

### 4.1 Design Truth — "the AI witness" (exists; sharpen and market it)

- AI **never generates geometry**. It proposes operations; the kernel plans, the human
  approves, the model regenerates deterministically, and every accepted/rejected proposal
  is a signed provenance event (already true: `author_model_feature` with
  ai_proposed/student_modified, plan→approve→execute, model fingerprint).
- Marketing line: *"Other AI-CAD tools guess. Ours is sworn in as a witness."*
- Direct answer to the stochastic-AI fear in the master plan (hallucinated meshes,
  invalid G-code) — now as a headline, not a footnote.

### 4.2 Fabrication Truth — Fabrication Passports + machine-signed closure (NEW)

1. **Release = Passport, not files.** Hitting *Release* emits the STEP/DXF/G-code **plus**
   a signed, ESPR/GS1-Digital-Link-structured **Digital Product Passport** whose evidence
   chain was *accumulated by the kernel during modeling* (material decisions, FEA
   verdicts, BOM, tolerances). PLM vendors bolt passports on afterward; ZylForge is the
   first where **the design process itself is the passport**. EU ESPR gives this a
   2027+ regulatory demand wave with no kernel-native competitor.
2. **Fabrication Contracts.** Each export carries a signed manifest (operation,
   stock, tolerances, verification queries). A shop's machine/operator *attests
   execution* (scan the etched data-matrix on the part, sign the contract). Attestations
   flow back into the same model: **as-designed vs as-built lives in one ZylForge
   document**, with named deviation states — not a PDF in a drawer.
3. **Attestation tiers (honesty by construction):**
   - `kernel-proven` — computed and signed by the solver (volume, DOF, watertight).
   - `machine-attested` — a machine/toolchain claims execution (signed by its operator
     gateway; strength = that machine's calibration regime).
   - `human-attested` — a person signs (inspection, visual check).
   Every passport shows which tier each claim sits at. No overclaiming is *possible*
   because the tiers are type-level, not prose.

### 4.3 Competence Truth — kernel-witnessed credentials (NEW; killer for education)

- The Learning Studio already validates a student's **real SketchDocument** against
  exact constraints, and the kernel already records per-feature **SubmissionAttestation**
  (N3). New step: emit the validation verdict as a **signed Open Badges 3.0 / W3C VC 2.0
  credential whose evidence field is the geometry hash chain** — verifiable by any
  employer or institution with one click, without trusting the school's LMS.
- *"Credentials signed by mathematics"* — no credential platform on earth can say the
  evidence is the actual solved constraint system. Institutions get audit-proof
  assessment; students get portable, employer-verifiable proof; Zylvex gets a data
  moat no LMS vendor can copy (the kernel is the notary).

### 4.4 Reproducibility Capsule — for scientists & prototypers (mostly exists)

- Formalize `.zforge` as a **self-contained evidence capsule**: model + feature history +
  fingerprints + environment stamp + all PoG records. Anyone can re-run the build and
  verify they reach the fingerprint — **replication for hardware**, executable methods
  sections for publications, and forensic-grade provenance for labs repairing legacy
  equipment (scan → verified parametric model → capsule).
- Reverse-forge (Backflip-class scan-to-CAD) enters here but exits into a
  **constraint-verified parametric model**, not a dumb solid — with the tolerance
  verification report attached.

### 4.5 XR: truth overlays (extends the master plan's holographic suite)

- The holographic workshop review becomes **evidence-anchored**: every floating
  annotation in MR is a signed record; walking the physical machine shows live
  as-built deviations and the passport's tiers overlaid at 1:1. Review *is*
  record-keeping.

---

## 5. Who buys it and why (all eight audiences)

| Audience | The sentence that sells it |
|---|---|
| Engineers | "Never defend a drawing again — every dimension carries its own proof." |
| Manufacturers | "ESPR Digital Product Passport compliance is a by-product of designing, not a 2027 panic project." + machine-signed as-built closure kills warranty disputes. |
| Scientists / labs | "Executable, hash-verifiable hardware methods — the replication crisis, solved for equipment and rigs." |
| Institutions | "Assessment the kernel itself can prove — audit-ready academic integrity with zero extra workload for instructors." |
| Students | "Your coursework becomes a career-verifiable credential signed by a solver, not a checkbox." |
| Prototypers / makers | "Scan → verified parametric model → fabrication passport → machine-signed part, in one loop." |
| Defence / gov (sovereignty track) | "Air-gapped proof: the evidence chain never needs the internet, and the verifier needs no design data." |
| Standards bodies / insurers | "Third-party verification without IP exposure: verify the chain, never see the model." |

**Monetization:** seats (as today) + **per-passport issuance** (compliance-priced) +
institution licensing (credential infrastructure) + **verifier SaaS** (third parties
verify passports/credentials without receiving IP) + attestation gateway SDK for
machine-tool vendors.

---

## 6. What already exists vs what must be built (honest accounting)

| Component | Status in codebase |
|---|---|
| Deterministic regen, model fingerprint, feature-attributed replay | **Shipped** (Wave D0–D2; runtime-verified) |
| Fail-closed plan→approve→execute gate with HMAC tokens | **Shipped** (Wave C; runtime-verified) |
| Ed25519 sign/verify engine (`zylforge-verify`) | **Shipped** (N1; round-trip runtime-verified) |
| Encrypted local vault (`.zforge`-class project store) | **Shipped** (native Save As; provenance-verified) |
| Per-feature academic attestation (N3) | **Shipped** in kernel; capture point needs wiring |
| Learning Studio real-document validation | **Shipped** (Slices 1–5) |
| Sketch-on-face, parametric Quick Parts, direct depth manipulation | **Shipped this cycle** (SLICE 1–3, commits d345298…3.1) |
| **PoG record emission + signing per feature** | New (kernel-side; small) |
| **Fabrication Passport schema (ESPR/GS1 mapping) + Release pipeline** | New (medium) |
| **Fabrication Contracts + machine attestation gateway** | New (medium; pilot on 1 printer + 1 CNC) |
| **Badge/VC export from Learning Studio + N3** | New (small–medium) |
| **Third-party verifier (portal/CLI)** | New (small; reuses zylforge-verify) |
| Scan→parametric reverse-forge | New (large; lease/buy point-cloud kernel) |
| XR truth overlays | New (large; master plan Phase 4 successor) |

---

## 7. Differentiation in one line each

- **vs Shapr3D/Fusion/Onshape:** they model; we notarize. Their exports are files; ours are passports.
- **vs Zoo/KCL:** their determinism makes generation repeatable; ours makes *accountability* portable. Determinism is a means; Proof-of-Geometry is the asset.
- **vs Backflip/Leo:** their scan-to-CAD outputs editable solids; ours outputs *constraint-verified* models with tolerance evidence.
- **vs Siemens/Autodesk PLM-DPP:** their passports are reports assembled from item data after the fact; ours are *emitted by the kernel that made the geometry* — verifiable, not just aggregatable.
- **vs Credly/Accredible/Badgr:** their evidence is "the school says so"; ours is "the solver proved it, here's the hash, verify it yourself."
- **vs metrology suites:** their as-built is a report in another system; ours is a signed state inside the model.

**The moat:** every one of these competitors would need to rebuild their kernel's
relationship with cryptography — a multi-year kernel+trust engineering effort Zylvex
has already paid down in Waves C–D2. And network effects compound: every passport and
credential issued grows a verification ecosystem only ZylForge can originate.

---

## 8. Execution plan (mapped onto the existing wave structure)

- **Wave T1 — Proof-of-Geometry core (kernel):** PoG record type, emit on regen/approval,
  sign via zylforge-verify, registry rows, kernel tests. *(Small; opens immediately after
  D2-E split lands.)*
- **Wave T2 — Competence Truth:** Learning Studio verdict → signed VC/Open Badge 3.0
  export; N3 capture point wired end-to-end; pilot with one institution partner.
- **Wave T3 — Fabrication Truth:** Fabrication Passport schema (ESPR + GS1 Digital Link
  mapping) + Release flow in the workbench; Fabrication Contract manifests on STEP/DXF
  exports; verifier CLI (free, open) to seed the ecosystem.
- **Wave T4 — Machine closure pilot:** one 3D-printer and one CNC attestation gateway
  (QR/data-matrix on part → signed as-built event → model deviation states).
- **Wave T5 — Truth overlays in XR + reverse-forge** (successor to master-plan Phase 4/5;
  largest investment, starts only after T1–T3 revenue signals).

**Go-to-market wedge:** do **not** lead with "better CAD". Lead with the *credential*
(education — fastest sale, zero incumbents) and the *passport* (manufacturing —
regulatory deadline pressure). CAD seats follow, because the passport/credential can
only be issued by the tool that made the geometry.

---

## 9. Risks and honest limits

1. **Physical-layer truth is probabilistic.** Kernel claims are exact; machine/human
   attestations are only as strong as their attestors. Tiered claims (§4.2) keep the
   product honest; marketing must never say "guaranteed genuine part".
2. **Standards timing.** ESPR delegated acts are still landing; schema may shift.
   Mitigation: map to GS1 Digital Link + W3C VC 2.0 now (stable), ESPR fields
   late-binding.
3. **Adoption cold-start for verification.** A passport nobody verifies is a PDF with
   extra steps. Mitigation: free open verifier CLI + badge wallets (existing Open Badges
   ecosystem) so verification works before any partner signs.
4. **Kernel performance cost of signing everything.** Sign at release points and
   milestones, not per keystroke; hashes are cheap, signatures are batched.

---

*Sources consulted (2026-10-24): EU ESPR/DPP coverage (GS1, Siemens product-data blog,
TraceX/PLM integration guides, Autodesk Fusion Manage FM-DPP session, DeSL DPP launch);
AI-CAD landscape (Leo AI text-to-CAD comparison, Zoo/KCL, Backflip GA coverage,
Spectral Labs SGS-1); credential standards (1EdTech Open Badges 3.0 / W3C VC 2.0, MSU
Engineering badges, NC3, VDCI); physics-native design discourse (MIT CAD-agent work,
CDFAM Barcelona 2026). Internal ground truth: Wave C–D2 governance docs, capability
registry, and the shipping codebase.*
