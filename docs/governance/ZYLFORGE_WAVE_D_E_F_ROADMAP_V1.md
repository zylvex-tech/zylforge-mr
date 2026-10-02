# ZylForge Wave D/E/F Roadmap v1.0 (Dependency-Aware)

**Status:** GOVERNING PROPOSAL · 2026-09-29 · Derived from the registry's DEPENDENCIES column, not from aspiration. Waves A–C truth and the evidence ladder (`PLANNED → IMPLEMENTED → TESTED → UI_WIRED → RUNTIME_VERIFIED → EVIDENCE_RECORDED → ACCEPTED`) govern every wave.

## Critical dependency chain (derived from repository architecture)

```
Project Store (COLLAB-002, D0)
    ↓
Save/Open/Reopen + Shell Undo/Redo unblocked (DATA-012, D0)
    ↓
Feature History UI + Parameter Editing (D0)
    ↓
Deterministic Regeneration surfaced end-to-end (GOV-007)
    ↓
Advanced Sketching (D1: entities, editing, 4 missing constraints, conflicts)
    ↓
Advanced Part Modelling (D2: wedge, sweep/loft cut, rib/web, split, patterns, direct modelling)
    ↓
Surfacing + Freeform (D3: thicken depends on surfaces; continuity)
    ↓
Assemblies (D4: mates need sketch-solver maturity; interference needs booleans ✓)
    ↓
Mechanisms (D4: joints need assembly constraints)
    ↓
Configurations (D5: needs stable parametric editing + suppression tables)
    ↓
Sheet Metal (D6: needs bend/taper geometry on PART base)
    ↓
Weldments (D7: needs profiles + assemblies for frames/take-off)
    ↓
Drawings / PMI / GD&T (D8: needs stable 3D geometry + assemblies)
    ↓
E-wave domains (materials scale, calculators→parameters, CAE, CAM strategies, AM, QA, reverse)
    ↓
F-wave domains (render, animate, AI expansion, education integration, collaboration, immersive, job packs)
```

**Critical-path capabilities:** COLLAB-002 (project store) → feature history/parameter editing → PART D2 breadth → ASM-004 (mate set) → DRAW-006 (dimensions) → DELIVERY-003 (job pack). Everything else fans off this spine.

## D-wave (DESIGN) — sub-wave gates, each with tests + runtime journey

| Sub-wave | Scope (registry IDs) | Gate (runtime journey) |
|---|---|---|
| **D0 — Production Core Loop** | COLLAB-002, DATA-012 runtime, DATA-001/002/003/004/005 re-verified on saved projects, GOV-007 | CREATE project → model → feature history UI → edit parameter → regenerate → undo → redo → save → close → reopen → regenerate → same engineering state (fingerprint + measured volumes). **First Wave D gate.** |
| D1 — Advanced Sketching | SKETCH-004..021, 035..043 | Constrained sketch → solve → DOF display → extrude; conflict case named |
| D2 — Advanced Part & Feature Modelling | PART-006, 013, 015, 017, 022..023, 028..029, 036, 040; DIRECT-001..008 | Multi-feature part with cut/sweep-cut/rib/split/pattern, edited parametrically |
| D3 — Surfacing + Freeform | SURF all, FREEFORM, PART-026 | Ergonomic housing: surface model → thicken → watertight solid |
| D4 — Assemblies + Mechanisms | ASM-003..015, MOTION, REF-011 | Grinder head assembly: 6+ parts, mates, interference run, revolve joint rotates |
| D5 — Configurations | CONFIG-001..007 | Grinder 115/125/150 mm from one master model |
| D6 — Sheet Metal | SHEET all | Bracket → flanges → unfold → flat pattern → DXF |
| D7 — Weldments | WELD all | Frame from RHS profiles → trim/mitre → cut list → take-off |
| D8 — Drawings + PMI/GD&T | DRAW-004..013 | Part → 4 views + section + dims + GD&T + BOM balloon |

## E-wave (ENGINEER & MANUFACTURE)

E1 Materials knowledge system (MAT-002..008; provenance schema first, scale second) · E2 Calculations (CALC-001..012; CALC-013 calc→parameter driving is the differentiator) · E3 CAE foundation (CAE-001 UI, CAE-010, CAE-011 corpus; fix documented modal/bending limits before advertising) · E4 Advanced CAE (buckling, fatigue, coupled, transient; CAE-009 UI) · E5 CAM (CAM-006..014 on the existing toolpath+G-code engines) · E6 Additive (AM) · E7 Inspection (QA) · E8 Reverse engineering (REVERSE on existing STL path).

## F-wave (VISUALIZE, AUTOMATE, DELIVER)

F1 Rendering (engine decision deferred until D3 geometry exists; RENDER-002..009) · F2 Animation (ANIM; consumes ASM-015 explode states) · F3 AI expansion (AI-008..012; MCP parity completion AI-013) · F4 Education integration (EDU-002..003 real exercises) · F5 Collaboration (COLLAB-004..006) · F6 Immersive (IMMERSIVE; stays future-scoped) · F7 Delivery/job packs (DELIVERY-002..003) · F8 Production integration & hardening.

POST-F: DWG/JT/Parasolid (licensing), IFC, lattices, custom primitives, digital-twin/EIM productization (GOV-009/010 exist as foundations).

## Sequencing rules

1. **No D1+ feature breadth before D0 closes** — every later journey depends on durable projects and parameter editing.
2. E3/E5 foundations may start in parallel once D2 stabilizes (FEA validation corpus and CAM strategies ride existing kernel engines).
3. F1 renderer architecture spike may start early (owner note) but no engine commitment before D3.
4. Every sub-wave ends with: registry rows advanced on the evidence ladder + runtime journey recorded in `.evidence/`.
