# Work Item — Release-mode geometry-worker discovery

**Classification: P1 / RELEASE ENGINEERING** (not a product defect)
**Created:** 2026-09-15, post-Tier-1 checkpoint at commit `11d0d1c`
**Status:** RESOLVED 2026-09-15 (Tier-1 baseline closure) — Option A implemented
and regression-tested; see below.

## Symptom

`cargo test --release -p zylforge-kernel` fails the worker-dependent tests
with a typed error before any geometry runs:

```
Geometry("geometry worker binary not found")
```

Evidence (produced 2026-09-15, Windows 10 10.0.26200 x64, Git Bash, cargo
release profile, repo at pre-checkpoint Tier 1 state):

```
test result: FAILED. 554 passed; 33 failed; 0 ignored
```

Representative failures (all identical error): `plan::tests::p01_topology_*`
(face-resolution tests), `plan::tests::p10_*_through_replay_bridge`
(clean/draft_angle/offset/rotate/scale/sew), `plan::tests::sweep_*`.
Debug-mode runs of the identical tree pass in full (587/587 pre-AP214-test;
588 with `export_step_declares_ap214_schema`).

## Root cause (verified 2026-09-15)

`crates/kernel/src/geometry/isolated_parser.rs`, `locate_parser_binary_from`
(line 723). The locator tries, in order:

1. `ZYLFORGE_STEP_PARSER` env override — only accepted when
   `allow_env_override` (true only for debug builds);
2. sibling of the current executable — release **test** binaries live in
   `target/release/deps/`, while `zylforge-step-parser.exe` is produced at
   `target/release/`, so no sibling exists;
3. walk up to `target/{debug,release}/` — hard-gated at line 747:

```rust
if !cfg!(debug_assertions) && !allow_env_override {
    return None;
}
```

A release-mode test binary therefore has no lookup path that can succeed.
The gate is intentional for release **installations** (sibling-only lookup
keeps installed apps from depending on a build tree), but it also disables
release-mode **test** runs.

## Resolution (implemented 2026-09-15, Option A)

`locate_parser_binary_from` gained an explicit
`allow_build_tree_search` parameter; the production caller passes
`cfg!(debug_assertions) || cfg!(test)`:

- **Test binaries** (debug and release) walk the build tree — release test
  runs now resolve `target/release/zylforge-step-parser.exe`.
- **Debug binaries** keep the previous behavior (env override + walk).
- **Non-test release binaries (installed apps)** are unchanged: sibling-only,
  no env override, no build-tree reach-back. Installed-runtime isolation is
  preserved.
- The walk now prefers the running profile's worker (`release` first for
  release test runs) so a release gate exercises the release worker rather
  than a stale debug sidecar.

Regression tests (`crates/kernel/src/geometry/isolated_parser.rs` tests
module):

- `build_tree_search_resolves_debug_profile_worker` (debug/test discovery)
- `release_test_discovery_resolves_release_worker` (the release-test fix)
- `installed_release_discovery_stays_sibling_only` (production invariant,
  including build-tree and env-decoy rejection)
- `invalid_override_and_missing_worker_resolve_to_none` (safe failure)
- `discovery_never_searches_path_or_cwd` (no arbitrary PATH search)

## Residual note

`cargo test --release -p zylforge-kernel` does not itself build the
`zylforge-step-parser` binary (it is a separate package with no dev-dependency
edge); the release worker must already exist under `target/release/` (any
prior `cargo build`/`cargo test` of the workspace produces it). The debug
suite has the same implicit precondition today. Release-mode runs of OTHER
packages' test binaries (e.g. the desktop suite under `--release --workspace`)
still compile the kernel without `cfg(test)` and remain sibling-only; that is
out of scope for this work item.

## Impact (post-fix)

The 33 worker-dependent tests (replay bridge, session protocol, sweep) can be
exercised under the release configuration, and
`cargo test --release -p zylforge-kernel` becomes a deterministic
release-verification gate (verified in the Tier-1 baseline closure run).
