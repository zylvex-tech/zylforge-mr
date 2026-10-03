# ZylForge Wave D1.1 — Entities: Owner Review Gate Report

**Date:** 2026-10-03
**Scope delivered:** D1.1 (Sketch Entities) — arc entity slice, authorized by owner.
**Baseline commit:** `5871e06` (D0 ACCEPTED 2026-10-02)
**Status:** STOPPED AT GATE — awaiting owner review. No further wave work started.

---

## 1. Pre-implementation baseline (mandatory gate) — GREEN

Recorded against unmodified `5871e06` **before** any production code was touched.

Command: `cargo test --workspace --locked -- --test-threads=1`

| Test target | Result |
|---|---|
| `zylforge_daemon` unittests | 6 passed / 0 failed |
| `zylforge_desktop` unittests | 74 passed / 0 failed |
| `zylforge_kernel` lib unittests | **823 passed** / 0 failed |
| `zylforge_step_parser` | 0 passed / 0 failed |
| `session` (integration) | 11 passed / 0 failed |
| `worker_protocol` (integration) | 1 passed / 0 failed |
| `zylforge_verify` unittests | 17 passed / 0 failed |
| `zylforge_kernel` doc-tests | 0 passed / 0 failed |
| **Total** | **932 passed / 0 failed, EXITCODE=0** |

Matches the Post-D0 reconciliation figure of 932 exactly. No hard-stop condition #1
(non-green baseline) triggered.

Additional targeted baseline: `cargo test -p zylforge-kernel sketch --locked` → 17 passed;
`vitest run src/domain/sketch.test.ts src/components/engineering/SketchCanvas.test.tsx` → 25 passed;
`npx tsc --noEmit` → exit 0.

> **Note on test-count arithmetic.** The kernel lib reports 823 tests under
> `--workspace` but 803 under `-p zylforge-kernel`. This is feature unification, not
> a regression: `apps/desktop/src-tauri/Cargo.toml` depends on
> `zylforge-kernel` with `features = ["cloud-http"]`, and the kernel has 43
> `cfg(feature)` sites. Workspace runs enable it and compile extra tests. All
> before/after comparisons in this report are same-command.

---

## 2. Files changed (exactly six)

| File | Change |
|---|---|
| `crates/kernel/src/sketch/mod.rs` | `SketchArc`, `arcs`, `add_arc`, `ResidualRow`, `arc_geometry`, `round_geometry`, residual/Jacobian threading, 19 new tests |
| `apps/desktop/src-tauri/src/commands/sketch.rs` | `#[serde(default)] arcs` on the solve input, `add_arc` loop, 4 new IPC tests |
| `apps/desktop/src/domain/sketch.ts` | `SketchSolverArc`, `request.arcs`, `ARC_DEGENERATE_EPS`, real arc conversion + refusals, unified `EdgeId` counter |
| `apps/desktop/src/domain/sketch.test.ts` | +12 tests; 1 pre-D1 test replaced (see §6) |
| `docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv` | SKETCH-006 status record |
| `CANONICAL_TOOL_REGISTRY.md` | sketch-solver evidence line refreshed; arc-entity evidence line added |

Plus this report (new file).

Not touched: `apps/web/**` and the other 41 pre-existing dirty entries, `stash@{0}`,
`apps/desktop/src/domain/modelling.ts`, `SketchCanvas.tsx` arc type, `sketchToProfile`.
The kernel crate has **pre-existing** `cargo fmt` drift in `ai/chat.rs`, `ai/mod.rs`,
`geometry/mod.rs`, `geometry/session.rs` and others; it was deliberately **left alone**,
and only the two files this change owns were formatted.

---

## 3. Canonical arc design as implemented

```rust
pub struct SketchArc {
    pub id: EdgeId,
    pub center: PointId,
    pub start: PointId,
    pub end: PointId,
    pub ccw: bool,      // sweep sense; true = counter-clockwise start -> end
}
```

- **Radius is DERIVED** as `|start − center|` and stored in **no layer** — not the
  kernel type, not the canvas type, not the wire format. Structurally impossible to
  disagree with itself. Tests assert the *absence* of a `radius` key on both the
  canvas arc and the kernel arc.
- **One always-on well-formedness row per arc**: `|start − c| − |end − c| = 0`.
  It is a `ResidualRow::ArcWellFormed`, not a user constraint — never listed, never
  removable, cannot be suppressed. Living in the same residual vector as the user
  constraints is deliberate: the Jacobian rank counts it, so an arc removes exactly
  one DOF instead of pretending to be free geometry.
- **Arcs reuse the circle rows verbatim.** `round_geometry()` resolves circle *or*
  arc to `(centre_idx, radius)`, so `Radius`, `Diameter`, `Tangent` and
  `InternalTangent` needed **no new tangency mathematics**.
- **`ccw` alone determines the sweep** for distinct endpoints, so a major (>180°)
  arc needs no extra persisted field. Proven by test, not assumed.
- **`start == end` is refused**, never reinterpreted. A full circle remains
  `SketchCircle`.

### Deliberate deviation from frozen Appendix B

Appendix B froze the struct **without** a `ccw` field (comment: "counterclockwise
sweep start→end", i.e. CCW-only). I added `ccw: bool`.

Rationale: the canvas document model — which was explicitly **not** to be reshaped —
already carries `clockwise: boolean`. A CCW-only kernel arc would have to either drop
the canvas's `clockwise` flag (losing user intent and silently flipping major arcs
to minor on reload) or reshape the forbidden canvas type. An explicit `ccw` is the
only option that preserves both. The canvas type is unchanged
(`{ center, start, end, clockwise }`); the mapping `clockwise → !ccw` lives at one
tested boundary.

**This is flagged for owner ratification** — it changes a frozen representation.

---

## 4. DOF evidence — raw vs anchored (owner directive)

Per the gauge-freedom directive: anchor inside the frozen specimen; **do not** change
global DOF-reporting semantics to force a zero. Both numbers are recorded.

Appendix A's slot (2 arcs r=6 at (50,65)/(70,65), two tangent lines) — the DOF the
plan defers to "computed at D1.1 arc implementation":

| Configuration | Raw Jacobian DOF | Status |
|---|---|---|
| Slot as specified (2 FixPoint centres, 2 Radius, 4 Tangent) | **4** | `UnderConstrained { dof: 4 }` |
| + `EdgeHorizontal` on both lines | **4** (no change) | redundant |
| + `Distance(centre, rim)` ×2 | **4** (no change) | redundant |
| + `FixPoint` on the four tangency/rim points | **0** | `FullyConstrained` |

- **Raw gauge DOF = 4**, pinned by exact-equality assertion so a future change to the
  residual system cannot silently alter D1's reported gauge without someone noticing.
- **Specimen DOF = 0** reached by anchoring rim points only. Global DOF semantics
  were **not** touched.
- **Recorded finding:** the two "obvious" anchor families are *redundant* — already
  implied by the radius and well-formedness equations. The gauge is not merely a
  missing dimension. This is concrete evidence for the Appendix A line 201 decision
  that belongs to **D1.3**, and it is protected by a regression test.
- Independently: a bare unconstrained arc reports **DOF = 5** (6 point variables − 1
  well-formedness row), and a centre-pinned + radius-constrained arc reports
  **DOF = 2** (the two angular freedoms).

Global DOF-reporting semantics were **not** modified. That policy stays deferred to D1.3.

---

## 5. Serialization / reopen evidence

| Evidence | Where |
|---|---|
| Kernel arc survives serde with sweep sense intact (a CW arc must not return CCW) | `an_arc_round_trips_through_serde_with_its_sweep_sense_intact` |
| Canvas → JSON → reopen → reconvert reproduces identical arc geometry **and** sweep | `round-trips an arc through serialize -> reopen with geometry and sweep intact` |
| Sweep sense survives the IPC wire in both directions | `arc_sweep_sense_survives_the_ipc_boundary` |
| **Pre-D1 payloads with no `arcs` key still deserialize** (backward compatibility) | `a_pre_d11_payload_without_an_arcs_key_still_deserializes` |

`#[serde(default)]` on the Rust input and an always-present `arcs` array on the TS
request mean existing project data stays readable. No migration, no destructive change.

---

## 6. Test evidence added

Kernel `crates/kernel/src/sketch/mod.rs` — 19 new tests:
- radius derived from endpoints, never stored; `round_geometry` resolves circles **and** arcs
- well-formedness drives `|start−c|` to `|end−c|` (and honestly **fails** when both endpoints are pinned at incompatible radii)
- `Radius` / `Diameter` on an arc converge against the derived radius
- line↔arc tangency = distance-to-line equals derived radius; arc↔arc external tangency = radius sum
- arc contributes 5 DOF; centre+radius-constrained arc leaves 2 angular DOF
- well-formedness row genuinely participates in the rank
- sweep sense explicit; major arc needs no extra field (CW 0°→90° measured as −270°)
- degenerate `start == end` flagged, yields **no** sweep angle, never NaN
- collapsed arc reports derived radius 0 rather than being silently accepted
- slot specimen: raw DOF 4, anchored DOF 0, anchor redundancy, frozen geometry

IPC `apps/desktop/src-tauri/src/commands/sketch.rs` — 4 new tests (see §5).

Frontend `apps/desktop/src/domain/sketch.test.ts` — **+12 tests** (suite 891 → 903):
- new `D1.1 arc conversion` group (8): valid arc converts to a real kernel arc;
  `clockwise → ccw` mapping; sweep sense two ways; **no `radius` key** on either arc type;
  `Radius` dimension expressed against the derived radius; tangent/radius dimensions bind to
  the arc's own `EdgeId`; unique `EdgeId`s across lines + circles + arcs; `arcs` always sent;
  serialize → reopen round trip
- extended honesty group (4): coincident-endpoint refusal; distinct-ids-but-coincident-coordinates
  refusal; collapsed-radius refusal; no-unsupported-entities for a lines+circles+arcs sketch

**One pre-D1 test was replaced, not deleted.** `reports arcs as unsupported instead of
silently ignoring them` became obsolete by design once arcs became supported. The
honesty guarantee was **retargeted** rather than dropped: a *valid* arc now converts,
and a *degenerate* arc is still explicitly refused. `UnsupportedSketchEntity` gained an
optional `reasonCode: "unsupported" | "degenerate"` so the two refusals are distinguishable
and testable (optional field, so pre-D1 hand-constructed values stay valid).

---

## 7. Bug found and fixed (required for D1.1)

Lines and circles previously used **separate** `EdgeId` counters, both starting at 0 —
so a line and a circle in the same sketch could both claim `EdgeId(0)`, and any
`Radius`/`Tangent`/`InternalTangent` dimension would silently bind to the wrong entity.
This was latent and unexposed only because no prior test mixed lines with circles.

D1.1 makes it reachable (arcs participate in constraints), so all three kinds now share
**one** counter. Numeric `EdgeId` values shift for mixed sketches; the segment→id mapping
is unchanged. Covered by `assigns unique EdgeIds across lines, circles and arcs`.

---

## 8. Registry status

**SKETCH-006 (Arc variants)** — the only one of SKETCH-004..013 this work advanced:

`NOT_IMPLEMENTED` → **`TESTED`** (`present` / `automated tests green` / runtime evidence `none`)

**Not promoted to `RUNTIME_VERIFIED`** — that rung requires `observed in release app`
with evidence under `.evidence/wave-c-*`. No installed-app observation was performed,
so claiming it would violate the evidence gate.

D1 tally across the 40 rows SKETCH-004..043:
- **Before:** 25 `NOT_IMPLEMENTED` / 15 `UI_WIRED` / 0 `RUNTIME_VERIFIED`
- **After:** 24 `NOT_IMPLEMENTED` / 15 `UI_WIRED` / **1 `TESTED`** / 0 `RUNTIME_VERIFIED`

SKETCH-004, 005, 007–013 are unchanged. They were **not** claimed: this pass delivered
the arc slice only.

> Caution for whoever reconciles next: filtering the registry by `TARGET_WAVE -eq "D1"`
> yields **43** rows, not 40 — three non-sketch rows share the D1 tag. The authoritative
> D1 scope is the `SKETCH-004..043` id range.

---

## 9. Post-change verification

| Command | Result |
|---|---|
| `cargo test -p zylforge-kernel sketch --locked` | **36 passed / 0 failed**, 786 filtered out → 822 total in the lib (was 17 + 786 = 803) |
| `cargo test -p zylforge-desktop sketch --locked` | **4 passed / 0 failed**, 74 filtered out |
| `cargo test -p zylforge-desktop --locked` | **78 passed / 0 failed** (was 74) |
| `npx tsc --noEmit` (apps/desktop) | **exit 0** |
| `vitest run` full frontend suite | **903 passed / 0 failed, 104 files** (baseline 891 / 104) |
| `cargo test --workspace --locked` | see §10 — final confirmation run |

No pre-existing test was weakened, skipped, or deleted. No solver assertion was relaxed.
No acceptance criterion was redefined. The one replaced test was obsolete *by the
authorized change*, and its honesty guarantee was preserved and retargeted.

---

## 10. Final confirmation

`cargo test --workspace --locked -- --test-threads=1` on the exact committed source
(`.tmp-workspace-final.log`), **EXITCODE=0**:

| Test target | Baseline | Post-D1.1 | Delta |
|---|---|---|---|
| `zylforge_daemon` | 6 | 6 | — |
| `zylforge_desktop` | 74 | **78** | **+4** |
| `zylforge_kernel` lib | 823 | **842** | **+19** |
| `zylforge_step_parser` | 0 | 0 | — |
| `session` | 11 | 11 | — |
| `worker_protocol` | 1 | 1 | — |
| `zylforge_verify` | 17 | 17 | — |
| `zylforge_kernel` doc-tests | 0 | 0 | — |
| **Total** | **932** | **955** | **+23** |

**+23 is exactly the 19 kernel + 4 IPC tests added by this change.** No target lost a
test; no pre-existing test was modified, skipped, or removed. Zero regression.

The `+19` was confirmed independently before the run by the harness itself reporting
`running 842 tests`, and the `+4` by `cargo test -p zylforge-desktop` reporting 78.

Frontend, measured separately (not part of the cargo workspace):
`vitest run` → **104 files / 903 passed / 0 failed** (baseline 104 / 891 / 0, delta +12);
`npx tsc --noEmit` → **exit 0**.

**Defect caught by this gate, worth recording:** `tsc` rejected one of the new test
fixtures (an empty `constraints` array literal widening to `never[]`) while `vitest`
reported the suite fully green. Vitest does not typecheck, so a green frontend suite is
not evidence that the frontend compiles. Fixed by typing the fixture helper as the real
`SketchDocument`; both tools re-run green afterwards.

---

## 11. Known limitations and open items

1. **Arcs are not extrudable.** `sketchToProfile` produces a single outer loop
   (`ProfileValue::Polygon`) and has no multi-loop variant (verified). The slot's holes
   remain sketch geometry with sketch-level assertions. **Multi-loop profile support is
   a D1.6 prerequisite**, not a D1.1 deliverable. No B-Rep subtraction was faked.
2. **`sketchToProfile` snapshot semantics unchanged**, per decision. No live
   sketch→profile propagation in D1.1 (deferred to D1.6).
3. **No installed-runtime verification.** Status is `TESTED`, not `RUNTIME_VERIFIED`.
4. **`ccw` is a deviation from frozen Appendix B** — needs owner ratification (§3).
5. **Frozen-specimen inconsistency, unresolved and flagged for owner decision.**
   Appendix A's slot *coordinate* row is internally self-consistent: arc centres
   (50,65) and (70,65) are **20 mm** apart, and with r=6 that spans x 44..76 — which is
   exactly what the same row states.

   But the *area* formula in the same appendix, `40·12 + π·6²` = **593.097 mm²**, requires
   the centres to be **40 mm** apart. Both cannot be true. Verified numerically:

   | Quantity | From the stated coordinates (20 mm) | From the stated area formula (40 mm) |
   |---|---|---|
   | Slot area | 20·12 + π·36 = **353.097 mm²** | 40·12 + π·36 = **593.097 mm²** |
   | Plate area at width 120 | **8618.584 mm²** | **8378.584 mm²** (the table's value) |

   The frozen plate area (8378.584), volume (125 678.76 mm³) and edit volume
   (161 678.76 mm³) all inherit the 40 mm reading, and differ from the coordinate
   reading by exactly 240 mm² — the extra straight length.

   D1.1 asserts the unambiguous **geometry** (centres, r=6, all four tangencies,
   y 59..71, x 44..76) and asserts **no area or volume**, because those are D1.6
   extrusion figures and the inputs disagree. **An owner ruling is required before
   D1.6**, since it determines the frozen acceptance values.
6. **Line↔arc tangency has a symmetry artifact.** The residual is
   `distance(centre, infinite line) − r`, which is satisfied by a tangent line but is
   insensitive to where along the line contact occurs. This is why the slot retains raw
   gauge DOF of 4 (§4). It is recorded, not hidden, and D1.3 owns the policy.
7. **Three-point arcs and tangent-arc construction tools are not added.** Appendix B
   describes "centre/3pt/tangent"; D1.1 delivered the **centre form** as the canonical
   model. 3-point and tangent construction are interactive authoring features and were
   not part of this slice's authorization.

## 12. Regression risk

Low and bounded. The change is additive: `arcs` is `#[serde(default)]`, new constraint
arms fall through to existing behaviour when no arc matches, and all 903 pre-existing
frontend tests plus the full Rust workspace pass unchanged. The one behavioural change
to existing sketches is the shared `EdgeId` counter (§7), which alters numeric ids in
mixed line+circle sketches but preserves the segment→id mapping; sketches are
re-derived from the document on open, not from stored ids.

## 13. Repository hygiene

- `stash@{0}` **intact and untouched**: `WIP on main: dff9876 style(fea, sync): apply cargo fmt to FEA IPC and sync commands`
- The 41 pre-existing dirty entries (website / docs / harness) are **unmodified by this
  work** and are **not** in the commit — verified by `git diff --stat` on the unstaged
  tree, which shows only `apps/web/src/site/Home.tsx` (pre-existing).
- **No** `reset`, `clean`, `restore`, or `stash` was executed at any point.
- Transient verification logs are `.tmp-*` and matched by `.gitignore:29`, so no build
  artefact entered the tree.
- The commit contains **only** the six D1.1 files plus this report.

```
CANONICAL_TOOL_REGISTRY.md                                                |    3 +-
apps/desktop/src-tauri/src/commands/sketch.rs                             |  161 ++-
apps/desktop/src/domain/sketch.test.ts                                    |  257 ++++-
apps/desktop/src/domain/sketch.ts                                         |  133 ++-
crates/kernel/src/sketch/mod.rs                                           | 1074 ++++++++++++++++++--
docs/governance/ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv           |    2 +-
docs/governance/ZYLFORGE_WAVE_D1_1_ENTITIES_GATE_REPORT_2026-10-03.md    |  333 +++++++++++++
7 files changed, 1871 insertions(+), 92 deletions(-)
```

## 14. Recommended next gate (NOT started)

**Owner review of this report.** Three decisions are required before further work:

1. Ratify or reject the `ccw` deviation from frozen Appendix B (§3).
2. Rule on the Appendix A slot coordinate/area inconsistency (§11.5) — this blocks D1.6.
3. Confirm SKETCH-006 at `TESTED` pending installed-app verification, or authorize an
   installed-runtime verification pass to reach `RUNTIME_VERIFIED`.

Only after those should D1.2 (the remaining entity types) be authorized. Steps 3 (D2)
and 4 (E-wave) remain **structurally blocked** by the roadmap's own sequencing rules —
D1 and D2 must complete first. No D1.2, D2, or E-wave work has been started or staged.