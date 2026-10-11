# ZylForge Wave D2 — Advanced Part & Feature Modelling: Opening Plan

**Status:** GOVERNING PLAN · 2026-10-11 · Written BEFORE implementation (wave
convention). Implementation opens in a fresh session/budget after this plan is
acknowledged.
**Baseline:** `8728d70` (D1.5 boundary, 14 commits audited 2026-10-11; push
pending owner credential refresh).
**Roadmap gate (ZYLFORGE_WAVE_D_E_F_ROADMAP_V1):** "Multi-feature part with
cut/sweep-cut/rib/split/pattern, edited parametrically."
**Standing directives carried forward:** registry-read scope, no claims beyond
evidence, D2 does not self-close, no push/merge without owner authorization,
mutation-test hard gates on any solver change, PARTIAL beats destabilizing the
solver.

---

## Phase 0 — Repository forensics (before any implementation)

1. **cadrum 0.8.16 inventory re-check:** wedge, sweep-along-path with boolean
   subtract, loft with subtract, rib/thicken APIs. Sweep/loft ADD are already
   wrapped and E2E-validated (PART-012/014 UI_WIRED); the CUT variants are
   plausibly cheap wraps of the same kernels with a subtract boolean — verify
   against the actual cadrum surface, do not assume.
2. **PART-030 boolean union / tool-body plumbing:** split body (PART-028)
   depends on it; confirm the existing compute-boolean command surface can
   return BOTH halves (compute-split semantics) or whether a new kernel entry
   is needed.
3. **sketchToProfile single-loop truth (frozen from D0):** rectangle, polygon,
   ellipse, slot are single-loop profiles and ride the existing path;
   multi-loop ProfileValue remains a D1.6 prerequisite and is NOT smuggled
   into D2.
4. **Registry hygiene:** 126 rows carry pre-existing trailing-field CSV
   overflows (unquoted commas in later columns; CURRENT_STATUS unaffected).
   Fix mechanically in the D2 registry phase with a parse-check script added
   to the docs gate.

## Phase 1 — Canonical scope table (registry-read, verified 2026-10-11)

**In scope — genuinely NOT_IMPLEMENTED (21 rows):**

| Group | Rows | Prereq state |
|---|---|---|
| Sketch entity enablers | SKETCH-004 rectangle, SKETCH-005 polygon, SKETCH-007 ellipse, SKETCH-008 slot | SKETCH-001 UI_WIRED; single-loop; solver work per entity |
| Primitives | PART-006 wedge | PART-001 UI_WIRED; cadrum availability to verify |
| Sweep/Loft cuts | PART-013 sweep cut, PART-015 loft cut | PART-012/014 UI_WIRED |
| Thread pair | PART-017 thread, SURF-002 helix/spiral | PART-016 RUNTIME_VERIFIED |
| Rib/Web | PART-022 rib, PART-023 web | PART-008 RUNTIME_VERIFIED |
| Split | PART-028 split body, PART-029 split face | PART-030 UI_WIRED |
| Pattern/History | PART-036 path pattern, PART-040 feature reorder | PART-034/PART-039 UI_WIRED |
| Direct modelling | DIRECT-001 move face, DIRECT-002 offset face, DIRECT-003 rotate face, DIRECT-004 delete & heal, DIRECT-006 push/pull, DIRECT-008 direct blend edit, DIRECT-007 feature recognition | face-adaptation machinery is the real build; DIRECT-007 rides DATA-006 (PARTIAL — scope honestly at implementation) |
| Repair | DIRECT-009 body healing (PARTIAL → close) | existing sew/clean UI_WIRED |

**Explicitly OUT of D2 scope (dependency-blocked, recorded not hidden):**
PART-024 emboss/deboss + PART-025 wrap (need SURF-001 → D3); PART-037
variable/table pattern (needs CONFIG-001 → D5). SKETCH-009 spline,
SKETCH-010 conic, SKETCH-011 construction geometry, SKETCH-012 text/equation
stay in the D1-remainder: splines destabilize the solver (owner directive)
and are not needed by any D2 profile.

## Phase 2 — Vertical order (cheap-and-load-bearing first)

- **Vertical A — sketch entities:** rectangle → slot → polygon → ellipse.
  Kernel entity + solver residuals + canvas tools + undo integration +
  mutation tests on each new constraint row. These unblock every later
  profile-driven vertical.
- **Vertical B — primitives + cuts:** wedge (if cadrum exposes it; otherwise
  documented-absent, no stub); sweep cut; loft cut (subtract booleans on the
  validated sweep/loft kernels).
- **Vertical C — rib/web:** profile-driven thin-body add fused to the target
  (PART-008 base). Web = rib network over multiple profiles.
- **Vertical D — thread pair:** SURF-002 helix curve then PART-017 helical
  thread representation (cosmetic representation first, per registry wording;
  NO manufactured-thread claims).
- **Vertical E — split body/face:** compute-split returning both halves;
  split face divides without new bodies.
- **Vertical F — path pattern + feature reorder:** instances along a path
  (PART-036), reorder with dependency validity re-check (PART-040, rides the
  D0 feature graph).
- **Vertical G — direct modelling (last, hardest):** move face → offset face →
  rotate face (one adaptation engine, three entry points), delete & heal,
  push/pull as the UI gesture over move-face, direct blend edit. DIRECT-007
  feature recognition evaluated honestly against DATA-006's PARTIAL state at
  that point.
- **Vertical H — registry + peer matrix + hygiene:** advance rows on the
  evidence ladder only, CAD peer-matrix update, CSV trailing-field cleanup +
  parse gate.

## Phase 3 — Acceptance journey (frozen now, before implementation)

The D2 runtime gate, driven on the `.verified-install` binary with provenance
stamp: sketch rectangle + slot on a datum plane → extrude → sweep cut along a
path edge → rib → linear pattern → split body → **edit a parameter →
deterministic regeneration with matching fingerprint** → save → close →
reopen → regenerate → same engineering state. Feature history shows every
feature; no reference invalidation at any step.

## Phase 4 — Gates and rules

- Per-vertical: `cargo test --workspace`, desktop vitest, `tsc --noEmit`;
  mutation tests on new solver rows (Vertical A).
- Kernel/IPC/UI verticals land as small auditable commits; docs updated in the
  same changeset per the standing documentation rule.
- D2 does NOT self-close: status stops at IMPLEMENTED/RUNTIME_VERIFIED —
  OWNER GATE PENDING until the acceptance journey passes the owner's manual
  run.
- No push/merge/tag without explicit owner authorization; the D1.5 range
  (cb1a3b5..8728d70) remains unpushed pending credential refresh and must be
  published BEFORE D2's first commit lands on top of an unpublished chain —
  do not let the unpushed chain grow.
