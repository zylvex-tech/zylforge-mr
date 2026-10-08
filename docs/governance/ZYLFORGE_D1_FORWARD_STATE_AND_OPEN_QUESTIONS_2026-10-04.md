# ZylForge Wave D1 — Forward State, Frozen Baseline & Open Questions

**Date:** 2026-10-04
**Status:** GOVERNING (open-questions register for D1.1-closed → D1.6)
**D1.1 baseline (immutable):** `bf1f3da` · **D1.1 governance closure (immutable):** `be197d3`
**Purpose:** Carry work that is **not** D1.1's, so that discovered inconsistencies become
controlled work instead of contaminating an accepted baseline.

> This document deliberately does **not** modify the accepted D1.1 gate report or the
> governing D1 plan. D1.1 evidence and its rulings live in
> `ZYLFORGE_WAVE_D1_1_ENTITIES_GATE_REPORT_2026-10-03.md` as accepted at `be197d3`.
> Questions discovered *about* D1.1 are registered **here**, never retrofitted into it.

---

## 1. Frozen state (owner directive, 2026-10-04)

| Item | State |
|---|---|
| **D1.1 — Entities** | **CLOSED / ACCEPTED** (`bf1f3da`, ratified `be197d3`) |
| **SKETCH-006** | **`TESTED`** — not `RUNTIME_VERIFIED` |
| **`ccw` representation** | **OWNER_RATIFIED** (`canvas.clockwise == !kernel.ccw`) |
| **Q2 — D1.x decomposition** | **`OWNER_RATIFIED`** 2026-10-04 — §2 + §4 govern; §5 superseded but retained (§4.1) |
| **D1.2 — Constraints** | **AUTHORIZED, NOT STARTED** — scope = SKETCH-035..038 + SKETCH-041..043 (§5.1) |
| **D1.3 DOF semantics** | **DEFERRED_TO_D1.3** — see Q1 |
| **D1.6** | **BLOCKED_PENDING_SPEC_RESOLUTION** — see Q3 |
| **Multi-loop `ProfileValue`** | **D1.6 PREREQUISITE** |
| **D1.2 and later waves** | **no implementation work begun** |
| **`bf1f3da` / `be197d3` / `1d179e3`** | **immutable** governance chain; local, not pushed |

`be197d3` closes governance **without changing the implementation that earned
acceptance**. The six implementation blobs are byte-identical between `bf1f3da` and
`HEAD`; the capability registry is unchanged; `stash@{0}` and all unrelated owner work
are intact. That preserves a defensible chain: implementation → verification →
governance ratification.

**Standing constraint:** D1.1 is not reopened. Nothing below may be used to justify
re-editing `bf1f3da` or the D1.1 report.

---

## 2. Q1 — Whole-sketch `DOF = 0` is unsupported (owner: preserve as D1.3 investigation)

**Disposition: `DEFERRED_TO_D1.3`. This is an investigation question, NOT a defect.**

The governing plan asserts (§6, line 141) that the D1 Reference Plate ends
*"fully constrained, DOF = 0"*. D1.1 **did not measure the whole sketch** and does not
support that claim. What D1.1 actually measured, on the Appendix A slot specimen only:

| Configuration | Raw Jacobian DOF | Status |
|---|---|---|
| Slot as specified (2 FixPoint centres, 2 Radius, 4 Tangent) | **4** | `UnderConstrained { dof: 4 }` |
| + `EdgeHorizontal` on both lines | **4** (unchanged) | redundant |
| + `Distance(centre, rim)` ×2 | **4** (unchanged) | redundant |
| + `FixPoint` on the four tangency/rim points | **0** | `FullyConstrained` |

Two findings that make this a real question rather than a bookkeeping note:

1. **Raw gauge DOF = 4.** These are parametrization freedoms, not missing dimensions.
2. **The two "obvious" anchor families are redundant** — `EdgeHorizontal` and
   centre→rim `Distance` are already implied by the radius and arc well-formedness
   equations, so adding them does not remove the gauge.

**Why this must not be treated as a D1.1 defect:** the discrepancy is between the
plan's *target* and the *measured specimen*, and the general gauge/DOF policy was
explicitly deferred by the owner. Calling it a defect would retroactively impugn an
accepted baseline over a question that was correctly deferred.

**Why it must not be lost:** D1.3 must not inherit `DOF = 0` as an acceptance premise.

**Question D1.3 must answer, from evidence:**

- Does the whole reference sketch actually reach `dof == 0`, and if not, what is it?
- Is raw Jacobian DOF the correct user-facing gauge metric, or should parametric gauge
  freedoms (circle rim rotation, arc sweep, tangency contact point) be excluded from the
  reported count?
- Which is authoritative: raw DOF, or geometrically-reduced DOF? Both are currently
  recorded; **neither is currently canonical.**
- Can DOF be reported per-entity, so a gauge-local redundancy does not read as a
  whole-sketch defect?
- What is the correct authoring affordance — more constraints, or a DOF report that
  distinguishes gauge from under-constraint?

**Evidence already banked (do not re-derive):** three regression tests in
`crates/kernel/src/sketch/mod.rs` pin raw gauge DOF = 4, pin the anchored route to 0,
and pin the redundancy of the two obvious anchor families. A future change to the
residual system cannot silently alter D1's reported gauge without failing these tests.

**Constraint on D1.3:** global DOF-reporting semantics were deliberately **not**
changed in D1.1. Any change is D1.3 scope, under its own gate, with its own evidence.

---

## 3. Open questions register

| ID | Question | Disposition | Owner of resolution | Blocks |
|---|---|---|---|---|
| **Q1** | Whole-sketch `DOF = 0` unsupported; raw gauge DOF = 4 on the slot. What is the correct gauge/DOF semantics? | `DEFERRED_TO_D1.3` — investigation, not defect | Owner, at D1.3 | D1.3 acceptance premise |
| **Q2** | **D1.x group numbering is self-contradictory** (see §4). Which table is authoritative? | **`OWNER_RATIFIED`** 2026-10-04 — §2 + §4 govern; §5 superseded (§4.1) | **RESOLVED** | nothing — see §4.1 |
| **Q3** | Appendix A slot: 20 mm centres → 353.097 mm² vs frozen `40·12 + π·6²` → 593.097 mm². Δ = 240 mm² | `SPEC_CONFLICT` / `NOT_ACCEPTANCE_ELIGIBLE` | Owner | D1.6 area/volume acceptance |

Q1 and Q3 remain open and are **not** resolved by any implementer. Each is a
specification defect, and resolving one by fiat would manufacture acceptance criteria.
Q2 is closed by explicit owner ruling (§4.1).

---

## 4. Q2 — `OWNER_RATIFIED` 2026-10-04

**Found 2026-10-04, after D1.1 was accepted. Not a D1.1 concern; recorded here.**

> **RULING.** For Wave D1 decomposition and capability ownership, **§2 and §4** of the
> frozen D1 plan govern wherever they conflict with **§5**. §5's conflicting D1.x
> numbering, and its assignment of SKETCH-039..043, are a **superseded drafting
> artefact** and are **retained as historical text rather than rewritten**.
> **SKETCH-041..043 are assigned to D1.2.** **SKETCH-039 / solver-DOF responsibility is
> assigned to D1.3.** Production Journey **must not** acquire those capabilities solely
> from the conflicting §5 row.

**Provenance discipline, identical to the `ccw` amendment:** frozen historical contract
→ discovered contradiction → owner ruling → canonical interpretation. **The plan is not
edited.** §5 keeps its original text and original internal inconsistency, so the defect
stays auditable rather than being tidied away. This register is the canonical mapping.

### 4.1 Canonical D1 decomposition (authoritative)

| Wave | Canonical scope | Capability IDs / responsibility |
|---|---|---|
| **D1.1** | Entities | Existing accepted D1.1 scope — **CLOSED** (`bf1f3da`, ratified `be197d3`) |
| **D1.2** | Constraints | **SKETCH-035..038 + SKETCH-041..043**, as assigned by §2/§4 |
| **D1.3** | Solver / DOF | Includes **SKETCH-039** and the Q1 DOF investigation; **SKETCH-040** (Solver status). Exact remaining IDs follow §2/§4 |
| **D1.4** | Subsequent §4 group | Governed by §4 — Editing (trim/extend/split/offset/mirror/transforms/patterns/sketch fillet) |
| **D1.5** | Production Journey | Production/integration journey only; **must not claim SKETCH-039..043** merely because of the conflicting §5 row |
| **D1.6** | Downstream profile / extrusion work | **BLOCKED_PENDING_SPEC_RESOLUTION** (Q3) + multi-loop `ProfileValue` prerequisite |

**SKETCH-041..043 are D1.2 acceptance obligations.** They must **not** simultaneously
remain acceptance obligations of D1.5. D1.5 owns the production/integration journey and
the reference-sketch walkthrough — not the solver/diagnostics capabilities.

### 4.2 Evidence retained (why §2 + §4 governs)

The governing plan contains **three** group-scoping statements that do not agree.
§5's numbers below are **historical text**, retained deliberately.

| Group | §2 census (lines 73–75) | §4 dependency graph (lines 107–119) | §5 groups table (lines 125–131) — *superseded* |
|---|---|---|---|
| D1.1 | Entities | Entities | Entities |
| D1.2 | conflict ID / inference / prevention | Constraints | SKETCH-035..038 + conflict naming, inference, prevention |
| D1.3 | — | **Solver/DOF** | **Editing** — SKETCH-014..021 |
| D1.4 | — | **Editing** | References — SKETCH-013, "D1.5 projections" |
| D1.5 | — | **References** | **Production journey** — SKETCH-039..043, PART-044/045 |
| D1.6 | — | **Production acceptance journey** | ***does not exist*** |

Two distinct defects were found:

**(a) Numbering shift.** From D1.3 onward, §5 is shifted one position relative to §4, and
§5 has **no D1.6 row at all**.

**(b) Registry-ID mis-assignment — the material part.** §5's last row assigns
**SKETCH-039..043** to "Production journey". Those IDs are, per the capability registry:

| ID | Capability | §2 census says | §4 implies | §5 row says *(superseded)* | **Ratified** |
|---|---|---|---|---|---|
| SKETCH-039 | DOF computation | — | D1.3 Solver/DOF | D1.5 Production journey | **D1.3** |
| SKETCH-040 | Solver status | — | D1.3 Solver/DOF | D1.5 Production journey | **D1.3** |
| SKETCH-041 | Conflict identification | **D1.2** | D1.2 | D1.5 Production journey | **D1.2** |
| SKETCH-042 | Constraint inference | **D1.2** | D1.2 | D1.5 Production journey | **D1.2** |
| SKETCH-043 | Conflict prevention UI | **D1.2** | D1.2 | D1.5 Production journey | **D1.2** |

§5 also contains **no Solver/DOF group**, and internally double-assigns SKETCH-041..043
to both D1.2 and D1.5.

### Assessment (basis for the ruling)

- **§2 census** assigns SKETCH-041/042/043 → D1.2.
- **§4** is the dependency graph, and is the target of every downstream cross-reference
  in the plan: line 121 (*"blocks D1.5"* = References; *"blocks D1.6 journey"*),
  line 155 (R5, *"design decision needed at D1.6"*), line 201 (*"Decision belongs to
  D1.3"*), line 221 (*"D1.6 prerequisite"*).
- **§4's D1.2** ("4 new + conflict identification + inference") and **§5's D1.2**
  ("SKETCH-035..038, conflict naming, inference, prevention") agree substantively.
- Registry confirms SKETCH-035..038 = Concentric, Collinear, Midpoint, Symmetric — the
  "4 new constraints" both tables describe.

**Assessment:** §5 appears to be a drafting artefact from an earlier five-group
decomposition, written before Solver/DOF was split out as its own group. §2 and §4 are
mutually consistent; §5 is the outlier on both numbering and IDs. The owner accepted
this evidence and ruled accordingly (§4).

---

## 5. D1.2 — ratified scope, authorized, not yet started

**Q2 is `OWNER_RATIFIED`, so the D1.2 boundary decision is resolved: SKETCH-041,
SKETCH-042 and SKETCH-043 belong to D1.2** (§4.1), and must not simultaneously remain
acceptance obligations of D1.5.

### 5.1 Canonical D1.2 scope

| ID | Capability | Current status | Notes |
|---|---|---|---|
| SKETCH-035 | Concentric | `NOT_IMPLEMENTED` | 1 of the 4 new constraints |
| SKETCH-036 | Collinear | `NOT_IMPLEMENTED` | 1 of the 4 new constraints |
| SKETCH-037 | Midpoint | `NOT_IMPLEMENTED` | 1 of the 4 new constraints |
| SKETCH-038 | Symmetric | `NOT_IMPLEMENTED` | 1 of the 4 new constraints |
| SKETCH-041 | Conflict identification | `NOT_IMPLEMENTED` | ratified into D1.2 by Q2 ruling |
| SKETCH-042 | Constraint inference | `NOT_IMPLEMENTED` | ratified into D1.2 by Q2 ruling |
| SKETCH-043 | Conflict prevention UI | `NOT_IMPLEMENTED` | ratified into D1.2 by Q2 ruling |

All seven are `NOT_IMPLEMENTED` today. D1.2 gate text per §4/§2: *"conflict pair named;
auto-constraint on rectangle"*, plus preservation of the D1.1 arc/derived-radius paths.

**Explicitly NOT D1.2** (per Q2 ratification): SKETCH-039 (DOF computation) and
SKETCH-040 (Solver status) → **D1.3**. SKETCH-014..021 (trim/extend/split/offset/
mirror/transform/fillet/pattern) → **D1.4**, not D1.3. SKETCH-039..043 are **not**
acquired by D1.5 Production Journey.

### 5.2 Standing constraints on any D1.2 implementation

**Solver-semantics honesty.** SKETCH-041..043 being in D1.2 does **not** grant permission
to invent solver semantics to make them pass. If Conflict Identification / Constraint
Inference / Conflict Prevention UI require **unresolved D1.3 solver semantics**, D1.2 must
establish that **from evidence** and classify the affected acceptance item as
**`BLOCKED_PENDING_D1.3`** — rather than smuggling D1.3 implementation into D1.2.

This is the same rule that governed `ccw` and Appendix A: a discovered dependency is
**labelled and escalated**, never resolved by fiat.

**Arc vs spline tangency — the blocker is split, not resolved.** §4 line 121 blocker (a)
read *"arcs/splines unsolvable today — blocks D1.2 tangency work on arcs"*. That blanket
blocker must **not** be treated as either completely active or completely discharged:

| Path | Status after D1.1 | D1.2 obligation |
|---|---|---|
| **Arc-dependent tangency** | **Discharged.** D1.1 supplied the arc representation and solver path (SKETCH-006 `TESTED`); `Tangent` / `InternalTangent` already resolve to arcs via derived radius | Workable. Must still be **verified**, not assumed |
| **Spline-dependent tangency** | **Still blocked.** Splines remain unsolvable — **SKETCH-009 Spline** `NOT_IMPLEMENTED` (and **SKETCH-007 Ellipse** `NOT_IMPLEMENTED`) | D1.2 must **distinguish** the two paths. Any item genuinely requiring conic/spline solvability is `BLOCKED_PENDING_SKETCH_009`, not silently dropped and not silently faked |

D1.2 must **distinguish these paths explicitly** in its reconnaissance, and must not
inherit the old blanket blocker as uniformly active or uniformly cleared.

### 5.3 Boundaries preserved for D1.2

- **Do not** resolve Q3 (Appendix A numerical conflict) as part of D1.2.
- **Do not** let D1.2 or D1.3 inherit whole-sketch `DOF = 0` as an acceptance premise (Q1).
- **No D1.3 implementation**, no D1.6 work, no unrelated cleanup.
- **Do not** touch `stash@{0}` or the unrelated owner-work entries.
- New gate; evidence-first; reconnaissance before implementation.

---

## 6. Hygiene

- `bf1f3da`, `be197d3` and `1d179e3` are **immutable**. This register is amended only by
  **new, separate** commits; none of those three is ever amended.
- **The governing D1 plan is not edited.** §5 keeps its original superseded text, per the
  Q2 ruling. The D1.1 gate report is **not modified** either.
- No capability row changed. The capability registry is **untouched** — Q2 is a
  *decomposition* ruling, not a status change.
- `stash@{0}` preserved untouched at `23b8074`.
- Unrelated owner work (website / harness) untouched and unstaged.
- No `reset`, `clean`, `restore`, or `stash` executed. No push.

---

*Questions, not findings. Registered 2026-10-04. Q2 `OWNER_RATIFIED` 2026-10-04.
Q1 and Q3 remain open for owner resolution at the D1.3 and D1.6 gates.*

---

## CORRECTION (2026-10-08) — D1.5 definition discrepancy and its resolution

**Discrepancy.** The §4.1 table above lists D1.5 as "Production Journey" and
D1.6 as "Downstream profile / extrusion work". The frozen D1 plan §4
dependency graph — which the Q2 ruling made GOVERNING wherever it conflicts
with §5 — defines **D1.5 = "References (projected/intersection, persistent
entity IDs)"** with gate "projected geometry stays associative", and **D1.6 =
"Production acceptance journey"**. §4.1's D1.5/D1.6 rows therefore carried
over the superseded §5 numbering into the otherwise-ratified summary. They
were not rewritten above: historical text stays as written.

**Resolution (owner opening directive, 2026-10-08).** The owner opened D1.5
explicitly as the **References / Datum & Associativity Foundation**, and
further ruled that the frozen projected/intersection associativity gate
(SKETCH-013) is RETAINED INSIDE D1.5 — D1.5 cannot close without a genuine
associative projected-reference journey. D1.5's canonical scope is therefore:

    principal datum/reference system (origin, XY/XZ/YZ planes, X/Y/Z axes)
      + persistent deterministic reference identity
      + kernel-side sketch support references
      + reference validity states (resolved/missing/invalid/ambiguous)
      + offset datum-plane exposure on the CAD-013 kernel capability
      + dependency/regeneration integration + persistence
      + associative projected/intersection reference vertical (SKETCH-013)
      + model-tree presentation

and the "production acceptance journey" content that §4 assigns to D1.6
remains a later wave, unaffected. Frozen §4 governs; this note records why.
