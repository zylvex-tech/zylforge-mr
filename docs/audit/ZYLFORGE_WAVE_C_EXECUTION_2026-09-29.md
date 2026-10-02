# ZylForge Wave C — Execution & Commissioning Report (2026-09-29)

Protected baseline: `feaf8f360ee740b43b726932be6fb69c2c155b6a` (Wave B checkpoint).
Nothing committed, pushed, reset, or cleaned. Website-track dirty work untouched.

---

## 1. Forensic targets — final classifications

| # | Allegation / target | Classification | Evidence |
|---|---|---|---|
| 1 | Fillet: "zero valid edge matches could silently succeed" | **NOT_REPRODUCED** | At `feaf8f3` the guards `BLEND_BELOW_MINIMUM` (occt_ffi.rs ~L283) and `BLEND_EXCEEDS_MAXIMUM` (~L288), the empty-selection test `an_empty_edge_selection_fails_instead_of_silently_doing_nothing` (~L1954), and a parametrized 0.0/5000.0-radius test (~L2099) all pre-exist. 12 new edge-selection tests added this session (git diff proves all `+`); 3 of them initially asserted a guessed code `BLEND_RADIUS_INVALID` and failed — the failures were **test bugs, not product defects**. Corrected to the real codes; suite green. |
| 2 | Telemetry: events never persisted | **CONFIRMED** (distinct defect, latent) | At `feaf8f3`, `emit_with_session` did `let event = Event::new(...); drop(event);` — never inserted into `EVENTS`. Zero production callers at baseline (Tauri uses `telemetry::emit(Event::new(...))`, always correct), so latent. **Fixed**; 4 full-contract regression tests added (emit→buffer→flush→dir→JSONL→fields deserialize; multi-event append order; no-env no-file; empty-buffer no-ops). Isolated temp dirs, env-var save/restore, serialized module, zero debug prints. |
| 3 | "3 pre-existing failures" (785/782/3) | **INCORRECT_ATTRIBUTION** | The 3 failures were `zero_radius_fails`, `negative_radius_fails`, `excessive_radius_fails` — tests added *this session* with wrong expected error codes. They cannot exist at baseline. Count reconciliation: kernel lib default-features = 785 at that moment (773 baseline-era + 12 fillet); 823 under `--workspace` because `apps/desktop/src-tauri` depends on the kernel with `features = ["cloud-http"]` (feature unification pulls gated AI tests, +20). Wave B's 890 was an earlier-tree workspace invocation. Like-for-like fresh numbers below. |
| 4 | EntityRef lifecycle staleness | **NOT_REPRODUCED** (contract holds) | State machine re-derives per regeneration; no silent retargeting, no sticky state. 6 new lifecycle tests (below) + pre-existing geometry-level resolution tests (exact-match / invalidated-on-destroy / ambiguous-symmetric) + v3 save/reopen state preservation. |

## 2. New tests this session (30 total, all in kernel, uncommitted)

- `geometry/occt_ffi.rs` — 12: empty/nonexistent/mixed selection, impossible/zero/negative/excessive radius, valid selection, at_z no-match, chamfer ×3.
- `telemetry.rs` — 4: `emitted_event_enters_buffer_then_flush_writes_deserializable_jsonl`, `multiple_events_append_across_flushes_in_order`, `flush_without_evidence_env_var_writes_no_file`, `flush_with_empty_buffer_creates_nothing`.
- `model/reference.rs` — 6 lifecycle: resolved→resolved; resolved→invalidated (named reason, identity untouched); resolved→ambiguous; invalidated→re-resolves on restore; save/reopen preserves all three states; feature-origin identity (never transient ids) survives round-trip.
- `model/graph.rs` — 6 (first direct coverage of this file): 3-channel edge derivation; self-edge ignore + dedup; fail-closed missing refs on every channel; Kahn order + authored-index tie-break (dependency order overrides authored order — proven); cycle fail-closed naming stuck features; `depends_on_any` transitive/self-excluding.
- `model/history_tests.rs` — 2 torture: 4-cut fan-out from one root edit adds **exactly five slabs** (measured volumes); interleaved edit/regen cycles (20→15→20→10→30→10) return **exactly** to the fresh-model volume (zero drift, 1e-9).

## 3. Fresh automated results (2026-09-29, cwd `C:\Projects\zylforge-mr`)

| Command | Result |
|---|---|
| `cargo test --workspace -- --test-threads=1` | **927 passed / 0 failed** (kernel 823 workspace-unified, desktop-tauri 69, step-parser 12, release-verifier 17, daemon 6) |
| `cargo test -p zylforge-kernel --lib` | 789/0 pre-additions; subsets: telemetry 4/0, edge_selection 4/0, radius 7/0 after fix, model::reference 11/0, model::graph 6/0, model::history_tests 7/0, plan::undo 11/0, round_trip 23/0; **post-formatting reconfirmation: see §8** |
| `node ./node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=1 --fileParallelism=false` (apps/desktop) | First truncated run: 100 files / 852 passed / "2 unhandled errors". **Complete untruncated rerun: 102 files / 879 passed / 0 failed / zero unhandled errors.** The 2 errors never reproduced; no test failed in either run; classification UNKNOWN origin, behavior consistent with worker teardown noise — not a product defect. |
| `cargo fmt --all --check` | **FAILS repo-wide: 76 violations** — pre-existing at baseline (files untouched by Wave C: workplane.rs, regenerate.rs, sketch/mod.rs, plan/mod.rs, ai/chat.rs, main.rs, src-tauri commands/*, …). Wave C's 5 kernel files formatted clean this session (whitespace-only). |
| `cargo clippy -p zylforge-kernel --lib` | 0 errors; 32 warnings, **all pre-existing, zero in Wave C files** |

No production code changed during commissioning (formatting-only), but the kernel suite was rerun fresh after formatting anyway (§8).

## 4. Runtime commissioning (release build, real OCCT 8.0.0)

**Commissioning finding C0 (defect, fixed in procedure):** `cargo build --release -p zylforge-desktop` alone produces a shell that loads `devUrl` → `ERR_CONNECTION_REFUSED`. The canonical release path requires `--features custom-protocol` (Tauri's embedded-asset feature). Relinked and relaunched successfully (PID 19712, window "ZylForge Engineering OS").

**Parametric journey executed through the real UI (UIA-driven, release build):**

| Step | Action | Runtime result |
|---|---|---|
| 1 | Extrude 150×100×12 (typed via UI) | Plan summary exact: "Extrude a closed 4-point profile 12 mm along (0, 0, 12). Expected volume 180000 mm³". Approve → **"Built. Measured volume 180000 … watertight."** |
| 2 | Operation palette before/after body exists | **Capability graph live**: 9 ops offered with no body; **24 ops** (Cut Extrude, Fillet, Chamfer, Hole, Shell, Rect/Circ Pattern, Mirror, Work Plane/Axis, Sphere, Cone, Torus, Scale, Rotate, Offset, Sew, Clean, Draft) unlocked after the extrude. |
| 3 | Approval gate | After planning and letting the token age out: **"Unauthorized execution: approval token has expired"** — fail-closed, honestly displayed. |
| 4 | Hole Ø10 (r5, depth 20) | Built; measured volume change = **π·5²·12/4 exactly** (quarter-cylinder). Parameter propagation from the automation harness was partial (see C1); kernel execution itself correct and fail-safe. |
| 5 | Fillet R3, all edges | **"Built. Measured volume 177785.3934428815 … watertight"** (removed 1 979 mm³ — consistent with R3 on the plate's edge loops). |
| 6 | Chamfer 2 mm attempted | **Fail-closed error surfaced in UI**: `OP_EXECUTION_FAILED → BLEND_FAILED: OCCT could not apply a 3 mm chamfer to 72 edge(s)` (tangent fillet edges cannot be chamfered). Error propagation kernel→UI honest. (Note "3 mm": the harness's value did not reach this field — same as C1.) |
| 7 | Mirror | Op selection under the automation harness did not register (panel stayed on Extrude). Mirror remains **kernel-TESTED** (Wave B suites), not runtime-verified this pass — harness limitation, no product-defect claim. |

**C1 (harness-vs-product, unresolved):** UIA `ValuePattern.SetValue` reliably updated some React controlled fields (extrude width/height/depth) but not others (hole position/direction, chamfer distance) — builds consistently used prior/default values for the latter. DOM read-back showed the new values, so this is most consistent with a WebView2→React synthetic-event gap **in the automation harness**, not a product defect — but it is NOT yet proven; verification requires real keyboard input or devtools tracing. Recorded as an open verification item, not as a defect.

**Reference-stability runtime check:** attempted through the same journey. The UI exposes no feature-parameter edit, so the runtime upstream-mutation leg is **NOT_UI_WIRED** (see ladder). Runtime evidence of reference truthfulness comes from: fillet-after-hole succeeding on the live model (references to surviving topology re-resolve), chamfer failure surfacing explicitly (no silent retarget), and the kernel-side tests (`resolve_face_reference` exact/invalidated/ambiguous; EntityRef lifecycle). Destructive-reference runtime leg: not reproducible through the UI (no topology-delete control on this screen) — kernel behavior remains TESTED.

**Save / close / reopen:** **BLOCKED at runtime** — File → New Project produced no dialog and no project; File → Save produced no confirmation; model context honestly reads "Bundled sample — real OCCT geometry, not a saved project" and the hierarchy shows "Project COMING ONLINE — no project store yet". The project store is not wired in this build, therefore shell Undo/Redo buttons are **disabled** (ElementNotEnabled observed) and save/reopen/undo-redo journeys cannot run in-app. Kernel-level equivalents are TESTED (v3 round-trip 23/23; undo/redo 11/11).

**Solver DOF UI:** kernel solver exposes `SolverStatus` (fully/under/over-constrained with Jacobian-rank DOF) mirrored in `domain/sketch.ts`; `SketchScreen` (routed at `/engineering/sketch`) renders kernel-authoritative diagnostics on Solve ("a partial solve can never display as a fully-verified one"). **However: no Go-menu/nav entry leads to the sketch route** (full Go menu dumped; no sketch item), so it is not reachable by normal navigation. Ladder: **IMPLEMENTED / TESTED / NOT_UI_WIRED** (not runtime-verified).

**History UI:** viewport MODEL TREE lists topology (faces/edges with geometric descriptors) of the loaded shape; the modelling panel shows last-operation status (planning/summary/built/error). A **feature-history tree of the session model is not surfaced** in the UI; sidebar validation context stayed bound to the bundled sample ("6 faces") while the session model evolved. Ladder: **NOT_UI_WIRED** for feature-history; topology tree RUNTIME_VERIFIED for the loaded sample.

**AI provider (Z.ai) — configured and validated:**
- Settings → AI Providers: endpoint `https://api.z.ai/api/paas/v4`, model `glm-4.7-flash`, API key stored via `credential_set` into the OS keyring (never renderer-localStorage). Save configuration → registry chip: **"OpenAI-compatible - ready (glm-4.7-flash)"**.
- Direct API validation: `glm-4.7-flash` → **HTTP 200, "KEY_OK"** (key valid, model live; earlier 429/1305 were transient rate limits).
- `glm-4.6v-flash`: valid Z.ai vision model id, but **no vision/image-provider slot exists in this build's UI** (one model per provider) and the direct test hit transient 1305. Recorded as future scope.
- `glm-5.3`: **not usable** — account error 1113 "Insufficient balance or no resource package" (paid model). Per instruction, only the free flash models are used.

## 5. Evidence ladder (not collapsed)

| Capability | IMPLEMENTED | TESTED | UI_WIRED | RUNTIME_VERIFIED | EVIDENCE_RECORDED | BLOCKED / UNVERIFIED / NOT_IMPLEMENTED |
|---|---|---|---|---|---|---|
| EntityRef stability | ✔ | ✔ (6 new + geometry + v3) | n/a (kernel contract) | partially (fillet-after-hole on live model) | ✔ | upstream-mutation via UI NOT_UI_WIRED |
| Dependency graph | ✔ | ✔ (6 new direct + history suite) | ✔ (capability graph drives op list) | ✔ (9→24 ops unlock live) | ✔ | — |
| Deterministic regeneration | ✔ | ✔ (determinism + drift tests) | ✔ (plan summaries exact) | ✔ (plan = 180 000 exact) | ✔ | — |
| Destructive topology behavior | ✔ | ✔ (fail-closed suite) | ✔ (error surfaced) | ✔ (BLEND_FAILED surfaced in UI) | ✔ | delete-reference control NOT_IMPLEMENTED in UI |
| Torture model | ✔ | ✔ (fan-out + zero-drift) | n/a | — | ✔ | — |
| Persistence (kernel) | ✔ | ✔ (23 round-trip) | — (no project store) | ✗ | ✔ | BLOCKED: project store "COMING ONLINE" |
| Undo/redo (kernel) | ✔ | ✔ (11) | buttons exist but disabled without project | ✗ | ✔ | BLOCKED: same |
| History UI | ✔ (kernel state) | ✔ | ✗ feature-history not surfaced | ✗ | ✔ | NOT_UI_WIRED |
| Solver DOF UI | ✔ | ✔ | partial (route exists, no nav entry) | ✗ | ✔ | NOT_UI_WIRED (navigation) |
| Fillet fail-closed | ✔ | ✔ (12 new + pre-existing) | ✔ | ✔ (built R3; error path via chamfer) | ✔ | — |
| Telemetry | ✔ (fixed) | ✔ (4 contract tests) | n/a (JSONL sink) | — | ✔ | — |
| AI parity (in-app) | ✔ | ✔ (registries) | ✔ (Settings form) | ✔ (Z.ai saved + registry ready) | ✔ | vision slot NOT_IMPLEMENTED |
| MCP parity | ✔ (18 tools) | ✔ | ✔ | — | ✔ | **PARTIAL**: 10 kinds lack tools (cut_extrude, draft_angle, sphere, cone, torus, scale, rotate, offset, sew, clean) |

## 6. Defect ledger (final)

| # | Finding | Classification | Disposition |
|---|---|---|---|
| 1 | Fillet silent-success | NOT_REPRODUCED | closed |
| 2 | `emit_with_session` drops events | CONFIRMED (latent) | fixed + 4 tests |
| 3 | "3 pre-existing failures" | INCORRECT_ATTRIBUTION (session test bugs) | fixed + green |
| 4 | Release build loads devUrl | CONFIRMED (build-procedure defect) | commissioning uses `--features custom-protocol`; canonical `tauri build` unaffected |
| 5 | Shell undo/redo + project store inactive | CONFIRMED (product gap, honestly labelled "COMING ONLINE") | future scope — Wave D candidate |
| 6 | Feature-history UI + sketch nav entry missing | CONFIRMED (UI-wiring gaps) | future scope |
| 7 | MCP 10 missing tools | PARTIAL (accepted scope) | future scope decision |
| 8 | UIA value propagation on some fields | UNKNOWN (harness-suspected) | open verification item |

## 7. Wave D gate

**Is Wave C ready for owner acceptance?** **YES, with recorded gaps.** Wave C's scope (kernel forensics, EntityRef/graph/torture/persistence/undo-redo truth, telemetry, fillet validation) is complete with all automated gates green and runtime evidence recorded. The gaps that remain (project store inactive, feature-history UI, sketch nav entry, MCP 10 tools) are outside Wave C's kernel-forensics scope and are individually recorded with honest ladder states.

**Is the engineering program ready to enter Wave D?** **YES — conditionally.** Core parametric behavior is runtime-proven (plan→approve→build→measure with exact volumes, capability-graph gating, fail-closed approval and blend errors). The recommended Wave D entry condition: **wire the project store (save/reopen) and the shell undo/redo that depends on it**, because persistence-by-runtime is the one core-loop element currently only kernel-proven. Full MCP parity does NOT block Wave D (it was not Wave C's approved scope).

## 8. Post-commissioning reconfirmation

`cargo fmt` reformatted the 5 Wave C kernel files (whitespace-only) after the workspace run; per the commissioning rule the kernel suite was rerun fresh anyway:

- `cargo test -p zylforge-kernel --lib` → **803 passed / 0 failed** (571.7 s, default features — 789 measured earlier + 14 tests added since, exact match).
