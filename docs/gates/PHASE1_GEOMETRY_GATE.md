# Phase 1 Gate — Real Geometry Kernel

**Status:** PASSED (Tasks 1–2 of Phase 1)
**Date:** 2026-08-15
**Machine:** Windows 10/11, x86_64-pc-windows-msvc, MSVC 14.44, Rust nightly 1.96

---

## Gate criteria (master constitution)

> `cargo test -p zylforge-kernel -- geometry` passes with real OCCT. Desktop app shows exact volumes.
>
> Task 1 deliverable: `cargo test -p zylforge-kernel geometry::tests::test_box_volume` passes with V=6000.0±0.1 mm³.

## Evidence — test output (verbatim, 2026-08-15)

```
cargo test -p zylforge-kernel --lib geometry
running 7 tests
test geometry::tests::test_missing_file_error ... ok
test geometry::tests::test_header_only_step_rejected ... ok
test geometry::tests::test_box_center ... ok
test geometry::tests::test_box_surface_area ... ok
test geometry::tests::test_box_bounding_box ... ok
test geometry::tests::test_box_watertight ... ok
test geometry::tests::test_box_volume ... ok
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured
```

Full kernel suite: **14/14 passed** (geometry 7, eim 1, ai 2, sync 3, init 1).

## Fixture values achieved (box_10x20x30.step, AP214, mm)

| Property | Expected (closed-form) | Kernel result | Pass |
|---|---|---|---|
| Volume | 6000.0 mm³ | 6000.0 (exact) | ✅ |
| Surface area | 2200.0 mm² | 2200.0 | ✅ |
| Center | (5,10,15) | (5,10,15) | ✅ |
| Bounding box | [0,0,0]–[10,20,30] | within 1e-6 | ✅ |
| Watertight | true | true | ✅ |
| Header-only `sample.step` | rejected | `Err` | ✅ |

## How this was produced

- **Kernel:** `cadrum 0.8.16` (MIT) statically linked against **OCCT 8.0.0** prebuilt libs vendored at `vendor/occt-8.0.0/` (`inc/` + `win64/vc14/lib`, 758 MB, plus `LICENSE_LGPL_21.txt` + `OCCT_LGPL_EXCEPTION.txt`).
- **FFI boundary:** `crates/kernel/src/geometry/occt_ffi.rs` is the single cadrum-touching module; the app uses `ShapeHandle` + free functions (`load_step`, `calculate_volume`, `calculate_surface_area`, `check_watertight`, `get_bounding_box`).
- **Fixture:** hand-authored AP214 box via independent `gen_box.py` (no cadrum/OCCT involvement in expected values). Committed at `assets/models/box_10x20x30.step` (12,157 B).
- **Mock removed:** `geometry/mod.rs` no longer returns `[MOCK]` synthetic volumes; Tauri `load_step_file` now reports real volume/area/center/bbox (no `(mock)` label).

## Task 2 — Isolated-process STEP ingestion (implemented 2026-08-15)

All user-supplied STEP ingestion now runs in a throwaway child process.
`crates/kernel/src/geometry/mod.rs::load_step` no longer calls OCCT in-process:
it spawns `zylforge-step-parser` (new workspace binary crate, `crates/step-parser`),
reads exactly one JSON line from the child's stdout, and enforces a timeout (10 s
for files ≥ 50 MB, else 5 s). A crash, hang, or garbage output in the child is
mapped to a structured `Err` in the parent — the parent cannot die from bad input.

**Protocol** (`crates/kernel/src/geometry/isolated_parser.rs`):
- stdout: one JSON object, `{"ok":"true","data":{...}}` or `{"ok":"false","error":"..."}`
  (string tag — serde internally-tagged enum), exit code 0.
- Any non-zero exit → parent returns `STEP parser failed (exit N): <stderr>`.
- Parser binary resolution: `ZYLFORGE_STEP_PARSER` env override → sibling of the
  current exe (release layout) → walk-up to `target/{debug,release}` (dev/test).

**Containment evidence (verbatim, 2026-08-15):**

```
cargo test --workspace
running 20 tests
...
test geometry::isolated_parser::tests::test_parse_step_isolated_box ... ok
test geometry::isolated_parser::tests::test_invalid_mixed_orientation_rejected ... ok
test geometry::isolated_parser::tests::test_malformed_no_pcurves_rejected ... ok
test geometry::isolated_parser::tests::test_missing_file_error ... ok
test geometry::isolated_parser::tests::test_garbage_input_does_not_crash_parent ... ok
test geometry::isolated_parser::tests::test_abnormal_child_exit_is_contained ... ok
test result: ok. 20 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 2.49s
```

Kernel suite is now **20/20** (geometry 7 via the isolated path + isolated_parser
6 + eim 1 + ai 2 + sync 3 + init 1). All 7 Task 1 geometry tests were re-run
unchanged and pass with identical values — through the child process now. Ran
three consecutive times to shake out parallelism flakiness; one real race was
found and fixed during this work (an env-var override mutated process-global
state from a test thread; replaced with an explicit parameter, zero env mutation).

**Negative fixtures** (derived from the committed box by mechanical text
transformation — `scripts/gen_invalid_fixtures.py`; committed under
`assets/models/`):

| Fixture | Malformation class | Observed behavior (parser child) |
|---|---|---|
| `invalid_mixed_orientation.step` | ±X/±Y/±Z faces winding-flipped | clean rejection: "no solids" |
| `malformed_no_pcurves.step` | edges bound to bare LINE, no SURFACE_CURVE/PCURVE | clean rejection: "no solids" |

**Verdict on the documented crash claim:** the §4 caveat in
`GEOMETRY_TEST_FIXTURES.md` (0xC0000005 segfault on malformed STEP) is
**CONTRADICTED** by 2026-08-15 probing against the vendored OCCT 8.0.0 +
cadrum 0.8.16 this repo actually links: 14 malformation classes (truncation
25–99 %, empty pcurves, dangling refs, edge→vertex binding, open shell, flat z,
binary noise, bare-LINE edges, mixed orientation) were all rejected cleanly; no
crash was reproducible. The doc has been corrected to observed reality.
Isolation is **kept as defense-in-depth**: the containment branch is exercised
deterministically by pointing the parser slot at an executable that does not
speak the protocol (powershell.exe) and asserting the parent maps the abnormal
exit to `Err` without panicking (`test_abnormal_child_exit_is_contained`,
Windows-only).

**Not tested / known gaps:**
- Timeout branch: no reliable hanging input found; the code path exists but is
  not exercised by a test.
- Derived-validity branch (`Non-manifold or degenerate solid`) is unreachable
  through `read_step` today — every probed invalidity is rejected earlier by the
  reader; kept as defense-in-depth.
- Parser exe bundling in the Tauri installer (packaging task, Still open #3).

## Offline-first note

`OCCT_ROOT` is wired in `.cargo/config.toml` → `vendor/occt-8.0.0` (relative). Builds do not re-download the 732 MB tarball; the vendored libs are used directly. `crates/kernel/build.rs` fails fast with an actionable message if the vendored OCCT is missing.

## Still open (Phase 1 remaining tasks)

1. Benchmarks (50 MB STEP < 3 s on i5-8250U) — pending representative part.
2. `invalid_self_intersecting.step` fixture — requires a non-manifold file; derived validity currently catches degenerate shapes but no dedicated fixture yet.
3. VC++ runtime + parser-exe bundling in the Tauri MSI installer.
