# ZylForge Production Reconciliation — Registry vs Repository (2026-09-29)

Method: registry rows were reconciled against actual source, tests, IPC wiring, and — where recorded — release-build runtime journeys (Wave C commissioning, 2026-09-29; `.evidence/`). Docs and historical claims were treated as leads, never as proof. Contradictions are listed explicitly in §3.

## 1. What genuinely exists (strengths)

**Core modelling kernel (strongest asset).** 28 `FeatureKind`s → real session-worker operations; deterministic regeneration with fingerprints; dependency graph (3 reference channels, Kahn ordering, fail-closed cycles); capability-graph gating (`available_operations`) that the real UI honours; multi-body STEP; feature suppression; fail-closed error taxonomy (`BLEND_*`, `EDGE_SELECTION_*`, `REFERENCE_INVALIDATED`) surfaced honestly in the UI. Runtime-verified in the release app: extrude 150×100×12 → measured 180 000 mm³ watertight; hole (analytic volume match); fillet R3 → 177 785.39 mm³; capability unlock 9→24 ops; approval-token expiry refused.

**Sketch solver foundation.** 15 real constraint types + Jacobian-rank DOF and fully/under/over status, exposed through `domain/sketch.ts` and rendered in SketchScreen; sketch route now navigable (UX pass).

**Evidence & governance.** HMAC approval authority (selection-bound tokens, expiry, fail-closed); telemetry JSONL chain (emit→buffer→flush contract, Wave C fixed+tested); audit chain keyed from OS vault; provenance/attestation separation (N3); Ed25519 release certificates (runtime-verified 2026-09-07) + QR payloads; deterministic regeneration; education RBAC.

**Data exchange.** STEP AP203/AP214 import (runtime-verified), export, multi-body round-trip; IGES resolved; STL export; v3 project format with 23 round-trip tests (runtime save BLOCKED by missing project store).

**CAM more than expected.** `cam/toolpath.rs` (~25 functions) + `cam/gcode.rs` (G-code with multi-axis moves, WCS, cutter/length compensation, coolant) kernel-tested — this **contradicts** the stale "no G-code" claim from the 2026-09-08 deck audit.

**Other real assets.** engdoc (orthographic/projected/section views, dimensions, title block, BOM, cut list, assembly listing); materials module (catalogue + derived properties + fatigue model); steady thermal FEA (0% error) + topology optimization; assembly model foundation (AssemblyModel/ComponentInstance/FaceRef); digital-twin sensor intake; EIM requirements module; education content + Android product; MCP server (31 tools) + daemon; AI plan→approve pipeline + 27-tool schema + provider registry (Z.ai validated).

## 2. What is missing or partial (gaps)

- **The production core loop is BLOCKED at runtime**: project store (create/save/open/reopen) not wired — "COMING ONLINE / no project store yet"; shell Undo/Redo disabled; v3 format kernel-proven only. This is the single largest gap (D0).
- **Feature-history UI / upstream parameter editing**: kernel truth exists (history tests, regeneration), no UI surface.
- **Assemblies**: data-model foundation only; no constraints/mates, interference, patterns, explode states.
- **Motion**: entirely absent (correctly not confused with animation).
- **Sketch**: only line/circle/point entities; 4 constraints missing; no editing tools; no conflict identification/inference.
- **Surfacing/Freeform**: only sew exists; all curve/surface creation absent.
- **CAE**: static/modal documented-failure partial; no meshing UI; validation corpus started.
- **CAM strategies**: toolpath+G-code engines without 2.5D/3D/turning strategy generators, libraries, simulation.
- **Drawings**: views/title block/dimensions kernel-partial; GD&T, callouts, tables absent.
- **Materials**: small catalogue; no provenance-aware property schema; no scale.
- **Calculators**: absent in the desktop product (Android has a separate set).
- **Rendering/Animation/AM/QA/Reverse**: absent beyond mesh import (STL) and the interactive viewport.
- **MCP parity PARTIAL**: 18 of ~28 kernel kinds exposed; 10 missing (cut_extrude, draft_angle, sphere, cone, torus, scale, rotate, offset, sew, clean).
- **Vision-provider slot**: not implemented (one model per provider).

## 3. Contradictions found (not silently reconciled)

1. **"ZylForge has no G-code" (deck audit 2026-09-08) vs `cam/gcode.rs`** — the audit predated the module. Registry records G-code TESTED; the deck-audit memory is stale.
2. **"Assemblies don't exist" (implicit in earlier audits) vs `assembly/mod.rs`** — an assembly data model with positioned components and face references exists (PARTIAL), though no constraints/UI.
3. **"Drawings = orthographic only" (memory) vs `engdoc/drawing.rs`** — projected views, SectionCut, Dimension, TitleBlock exist kernel-side.
4. **Registry readiness semantics** — Integrations screen previously said "providers ready" from registry state alone; the UX pass corrected this to "configured" (registry ≠ verified connection).
5. **STATUS_VOCABULARY.md references `ZYLCODE_CAPABILITY_MODEL.md`** as companion registry — that file does not exist; the CSV created here fulfils the role.
6. **Wedge primitive appears in no FeatureKind** — the owner's spec lists it; recorded NOT_IMPLEMENTED (no enum/palette proof counted).
7. **Sync adapter** — 1 historically failing test remains; recorded PARTIAL rather than green.

## 4. Evidence-ladder notes

`BLOCKED` is used only where capability exists but runtime is prevented (project store, v3 save). `EVIDENCE_RECORDED` marks kernel-proven capabilities with no UI surface (persistent refs, face re-resolution, provenance separation, RBAC, audit chain, telemetry chain). 16 capabilities are RUNTIME_VERIFIED — the honest floor of "proven in the real app".

## 5. Files of record

- Implementation hot-spots: `crates/kernel/src/{model,geometry,sketch,cam,fea,engdoc,assembly,materials,institution,plan,gate,approval.rs,telemetry.rs,release.rs,topopt.rs,digital_twin.rs,eim,decision}`; `apps/desktop/src` (UI); `apps/desktop/src-tauri` (IPC); `mcp/zylforge-mcp`; `crates/daemon`.
- Runtime evidence: `.evidence/wave-c-*` (2026-09-29 commissioning), `.evidence/master-2026-09-27` (UIA harness); audit trail in `docs/audit/ZYLFORGE_WAVE_C_EXECUTION_2026-09-29.md`, `docs/audit/ZYLFORGE_PROFESSIONAL_UX_PASS_2026-09-29.md`.
