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
| **D1.3 DOF semantics** | **DEFERRED_TO_D1.3** — see Q1 |
| **D1.6** | **BLOCKED_PENDING_SPEC_RESOLUTION** — see Q3 |
| **Multi-loop `ProfileValue`** | **D1.6 PREREQUISITE** |
| **D1.2 and later waves** | **UNTOUCHED** |
| **`be197d3`** | **immutable** D1.1 governance closure point; local, not pushed |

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
| **Q2** | **D1.x group numbering is self-contradictory** (see §4). Which table is authoritative? | `SPEC_CONFLICT` — needs ratification | Owner | D1.3–D1.6 scoping; **see §5 for D1.2 impact** |
| **Q3** | Appendix A slot: 20 mm centres → 353.097 mm² vs frozen `40·12 + π·6²` → 593.097 mm². Δ = 240 mm² | `SPEC_CONFLICT` / `NOT_ACCEPTANCE_ELIGIBLE` | Owner | D1.6 area/volume acceptance |

**No question above may be resolved by the implementer choosing a value.** Each is a
specification defect, and resolving one by fiat would manufacture acceptance criteria.

---

## 4. Q2 — The governing plan contradicts itself on D1.x group numbering

**Found 2026-10-04, after D1.1 was accepted. Not a D1.1 concern; recorded here.**

The governing plan contains **three** group-scoping statements that do not agree.

| Group | §2 census (lines 73–75) | §4 dependency graph (lines 107–119) | §5 groups table (lines 125–131) |
|---|---|---|---|
| D1.1 | Entities | Entities | Entities |
| D1.2 | conflict ID / inference / prevention | Constraints | SKETCH-035..038 + conflict naming, inference, prevention |
| D1.3 | — | **Solver/DOF** | **Editing** — SKETCH-014..021 |
| D1.4 | — | **Editing** | References — SKETCH-013, "D1.5 projections" |
| D1.5 | — | **References** | **Production journey** — SKETCH-039..043, PART-044/045 |
| D1.6 | — | **Production acceptance journey** | ***does not exist*** |

Two distinct defects:

**(a) Numbering shift.** From D1.3 onward, §5 is shifted one position relative to §4, and
§5 has **no D1.6 row at all**.

**(b) Registry-ID mis-assignment — the material part.** §5's last row assigns
**SKETCH-039..043** to "Production journey". Those IDs are, per the capability registry:

| ID | Capability | §2 census says | §4 implies | §5 row says |
|---|---|---|---|---|
| SKETCH-039 | DOF computation | — | D1.3 Solver/DOF | D1.5 Production journey |
| SKETCH-040 | Solver status | — | D1.3 Solver/DOF | D1.5 Production journey |
| SKETCH-041 | Conflict identification | **D1.2** | D1.2 | D1.5 Production journey |
| SKETCH-042 | Constraint inference | **D1.2** | D1.2 | D1.5 Production journey |
| SKETCH-043 | Conflict prevention UI | **D1.2** | D1.2 | D1.5 Production journey |

§5 also contains **no Solver/DOF group**, and internally double-assigns SKETCH-041..043
to both D1.2 and D1.5.

### Evidence weight favours §2 + §4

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
mutually consistent; §5 is the outlier on both numbering and IDs.

**This is still an owner ratification, not an implementer decision.** §5 is the table
carrying registry IDs and gates — the most operationally actionable artefact in the
plan — so which table governs is a specification call. The plan is **not** edited here.

---

## 5. D1.2 readiness (the owner's proposed next move)

**D1.2 is substantially safe to scope, with one boundary decision outstanding.**

Unambiguous and verified against the capability registry:

- 4 new constraints — **SKETCH-035 Concentric, SKETCH-036 Collinear, SKETCH-037
  Midpoint, SKETCH-038 Symmetric**, all `NOT_IMPLEMENTED`.
- Both §4 and §5 agree D1.2 = Constraints. D1.1 and D1.2 are **not** affected by Q2.
- §4 line 121 blocker (a) — *"arcs/splines unsolvable today — blocks D1.2 tangency work
  on arcs"* — is **partially discharged**: D1.1 made **arcs** solvable (SKETCH-006
  `TESTED`), and `Tangent`/`InternalTangent` already resolve to arcs via derived
  radius. **Splines remain unsolvable**, so any spline-dependent tangency work stays
  blocked.

**Outstanding boundary decision — SKETCH-041/042/043.** Conflict identification,
constraint inference, and conflict prevention UI are claimed by **both** D1.2 (§2
census, §4, and §5's own D1.2 gate text) **and** D1.5 (§5's last row). An agent
scoping D1.2 from §5 alone would omit them; an agent scoping from §2 or §4 would
include them.

**Owner must state, in the D1.2 mandate, whether SKETCH-041/042/043 are in D1.2's
scope.** This register does not choose.

**Also required in any D1.2 mandate, to keep the baseline clean:**

1. **Do not** resolve Q3 (Appendix A) as part of D1.2.
2. **Do not** let D1.2 or D1.3 inherit whole-sketch `DOF = 0` as an acceptance premise
   (Q1).
3. New gate; evidence-first; no unrelated work absorbed.

---

## 6. Hygiene

- `bf1f3da` and `be197d3` are **immutable**. This register is a **new, separate** commit.
- The D1.1 gate report and the governing D1 plan are **not modified** by this document.
- `stash@{0}` preserved untouched at `23b8074`.
- Unrelated owner work (website / harness) untouched and unstaged.
- No `reset`, `clean`, `restore`, or `stash` executed. No push.

---

*Questions, not findings. Registered 2026-10-04 for owner resolution at D1.2/D1.3 gates.*
