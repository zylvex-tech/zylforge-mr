# T2.1B-R2 — DURABLE CXX BRIDGE CLOSURE

**Gate:** ZYLFORGE T2.1B-R2 — Durable CXX Bridge Closure
**Date:** 2026-09-17
**Repository:** `C:\Projects\zylforge-mr`
**Starting HEAD:** `de59ece` (T2.1B OCCT/IGES reproducible build proof)
**Status:** R2 fix IMPLEMENTED and COMMITTED. IGES **read** path root-caused — see §9.

---

## 0. Scope restatement

R2 covers two problems that were explicitly declared **separate** by the maintainer:

| # | Problem | Question to answer |
|---|---|---|
| **P1** | **Durable CXX bridge** | Can a fresh Windows build destroy `wrapper.h`, without relying on Windows Developer Mode? |
| **P2** | **OCCT/TKDEIGES reproducibility** | Can a clean clone obtain/build the required OCCT artifacts? |

The maintainer's directive was to implement the source-level solution rather than make ZylForge depend on Windows Developer Mode, and **not** to blindly set `include_prefix = ""`.

---

## 1. P1 — Root cause (restated with evidence)

`cxx-build` computes an include root for the generated `*.rs.h` bridge headers. On a non-unix host, when it cannot create a symlink `<out>/cxxbridge/crate/<prefix>` → `CARGO_MANIFEST_DIR`, it falls back to `best_effort_copy_headers`, which does:

```
remove_file(dst) ; copy(src, dst)
```

When the destination resolves **through** the symlink back into the vendored source tree, `remove_file(dst)` **deletes the vendored `wrapper.h` itself**. That is a destructive, self-inflicted build failure — `C1083: Cannot open include file: 'cadrum/cpp/wrapper.h'`.

---

## 2. P1 — Rejected options

| Option | Verdict | Reason |
|---|---|---|
| Windows Developer Mode | **Rejected** | Makes correctness depend on a per-machine OS setting. Not reproducible in CI. |
| `include_prefix = ""` | **Rejected (blindly)** | Returns `prj.manifest_dir` directly as the crate root, so `-I <manifest_dir>` requires `<manifest_dir>/cadrum/cpp/wrapper.h`, which does not exist. Wrong include-root layout. |
| `CFG.exported_header_dirs.push(&manifest_dir)` | **Rejected** | `cxxbridge error: if CFG.exported_header_dirs is nonempty then 'links' needs to be set in Cargo.toml`. Would force a `links` key and a single-consumer linkage model on a leaf crate. |
| Narrow `build.include()` of an OUT_DIR mirror | **Accepted** | No `links` key. No symlink dependency. Additive only. |

---

## 3. P1 — Implemented fix (COMMITTED as `15c212a`)

`vendor/cadrum-0.8.16/build.rs`, new helper `materialize_include_root`, called from `link_occt_libraries` before `cxx_build::bridge("src/occt/ffi.rs")`:

```rust
let header_root = materialize_include_root(&manifest_dir, &out_dir);

let mut build = cxx_build::bridge("src/occt/ffi.rs");
build
    .file("cpp/wrapper.cpp")
    .include(occt_include)
    .include(&header_root)
    .std("c++17")
    .define("_USE_MATH_DEFINES", None);
```

The helper creates `<OUT_DIR>/cadrum-include/cadrum/cpp/` and copies each `.h/.hh/.hpp` from `CARGO_MANIFEST_DIR/cpp` via a **temp file + rename**, then emits `cargo:rerun-if-changed=<cpp dir>`.

**Why the nested `cadrum/` directory is required:** the only include in the crate is `ffi.rs:25 → include!("cadrum/cpp/wrapper.h")`. The include root must therefore contain a directory literally named `cadrum`. A bare `-I <manifest_dir>` does not satisfy that; `<OUT_DIR>/cadrum-include` does.

**Direction of data flow:** copies run **OUT_DIR ← source tree**, strictly additive. The source tree is never a destination. The cxx crate symlink is no longer on the resolution path at all.

---

## 4. P1 — Verification (direct compiler evidence)

| Check | Result |
|---|---|
| Second design error (wrong layout) caught by real `cl.exe /E` preprocess | Mirror-only root resolved to `…\cadrum-include\cadrum/cpp/wrapper.h` ✔ |
| Control: crate-symlink-only root | Resolved to `…\cxxbridge\crate\cadrum/cpp/wrapper.h` (the fragile path, now unneeded) |
| `cargo check --workspace` after fix | **PASS**, 9 m 07 s |
| `wrapper.h` byte-stability across the build | **UNCHANGED** — sha256 `af3f24b923d473a5db2c1d2aae194b4e44e425072837b09f025b41ed9a7cd187` |
| Developer Mode required? | **No** |

---

## 5. P1 — Answer to the gate question

> *"a fresh Windows build cannot destroy `wrapper.h`, without relying on Developer Mode"*

**ESTABLISHED.** The destructive path (`best_effort_copy_headers` writing through the crate symlink) is no longer reachable, because header resolution now uses a build-local mirror inside `OUT_DIR`, which is disposable by definition. Developer Mode is not required.

**Correction of an earlier overstatement.** A prior audit reported `vendor/cadrum-0.8.16/cpp/wrapper.h` as **deleted**. Re-verified at R2: `wrapper.h` is **intact in HEAD** (blob 21,649 bytes) and the working copy is simply `HEAD + 5` added IGES declaration lines. The deletion was a transient state produced by the earlier broken `include_prefix` attempt, and the R2 fix has already removed the mechanism that caused it. No source recovery was required.

---

## 6. P2 — Root cause (REVISED — earlier diagnosis was incomplete)

A prior report asserted that the upstream OCCT prebuilt tarball `occt-8_0_0_rev4-x86_64_pc_windows_msvc.tar.gz` ships **22** libraries while the local `vendor/occt-8.0.0` ships **25**, and that three libraries (`TKDEIGES`, `TKG2d`, `TKG3d`) exist **only** locally. That comparison was **against the wrong upstream artifact class** and is corrected here.

**What the upstream tarball actually is:** `occt-source-inspect.tar.gz` / `occt-v800.tar.gz` (44,992,697 bytes) extracts to `OCCT-8_0_0/` — 36,462 entries of **source** (`.cxx`, `.hxx`, `CMakeLists.txt`), **not** prebuilt binaries. Comparing its `.lib` count against a prebuilt tree is a category error.

**The decisive local evidence:** the repository contains a **complete, runnable OCCT source build** at `vendor/occt-build-iges/`:

| Artefact | Finding |
|---|---|
| `OCCT-8_0_0/` | Full source checkout — every toolkit's source present, including `ModelingAlgorithms/TKFillet` (116 `.cxx`) and `ApplicationFramework/TKBin` |
| `build/` | CMake-configured, MSVC-generated, **3,151 `.obj` files compiled** |
| `build/win64/vc14/lib/` | **24 `.lib` files produced** — including `TKDEIGES.lib` |
| Configuration | `BUILD_MODULE_DataExchange=ON`, `FoundationClasses=ON`, `ModelingAlgorithms=ON`, `ModelingData=ON`; `ApplicationFramework=OFF`, `Draw=OFF`, `Visualization=OFF`; `BUILD_LIBRARY_TYPE=Static` |

**TKDEIGES provenance — PROVEN, not assumed:**

```
vendor/occt-8.0.0/win64/vc14/lib/TKDEIGES.lib            37,983,374 bytes
vendor/occt-build-iges/build/win64/vc14/lib/TKDEIGES.lib  37,983,374 bytes
sha256 (both) = 78fb8f425ee24b5511d37aac93a0169ab497fc0c1f99d6457c752a71cacca2a8
```

**Byte-identical.** The `TKDEIGES.lib` in the vendor tree is a genuine artifact **compiled from OCCT 8.0.0 source on this machine**, not an opaque binary of unknown origin.

**Why only 24 of the 26 toolkits appear:** `build.rs` `OCC_LIBS` names 25 libraries, but the source build was configured with `BUILD_MODULE_ApplicationFramework=OFF`, and `TKBin` lives in `ApplicationFramework`. The other four (`TKDECascade`, `TKDESTEP`, `TKFillet`, `TKOffset`) have complete source and a generated `.vcxproj` but **no `.dir` output directory** — i.e. they were configured but the MSBuild invocation did not compile them. Note `TKFillet`, `TKOffset`, `TKDESTEP` and `TKDECascade` were **not** needed for IGES to link, because **every one of `TKDEIGES`'s 16 declared `EXTERNAL_LIBS` is already present** in `vendor/occt-8.0.0/win64/vc14/lib/` (verified item-by-item: `TKBRep TKDE TKernel TKMath TKTopAlgo TKShHealing TKXSBase TKGeomBase TKGeomAlgo TKBool TKPrim TKCDF TKLCAF TKG2d TKG3d TKXCAF` — 16/16 PRESENT).

**Sibling libraries differ by hash** (`TKernel` local `84f4e273…` vs source-build `1604925802…`) because the source build used a different CMake configuration (ApplicationFramework OFF, no PCH). That does **not** invalidate `TKDEIGES`, whose hash matches exactly.

---

## 7. P2 — Answer to the gate question

> *"a clean clone can obtain/build the required OCCT artifacts"*

**PARTIALLY ESTABLISHED — and the honest answer is that it is not yet automated.**

| Layer | State |
|---|---|
| **Provenance of the local artifacts** | **VERIFIED** — `TKDEIGES.lib` is byte-identical to a locally-compiled OCCT 8.0.0 artifact |
| **Completeness of the dependency closure** | **VERIFIED** — all 16 `TKDEIGES` `EXTERNAL_LIBS` present; `build.rs`'s 25-entry `OCC_LIBS` list is fully satisfiable by the local tree (0 missing) |
| **Reproducible from a clean clone, unattended** | **NOT YET ESTABLISHED** |
| **Automated in CI** | **NOT YET ESTABLISHED** |

**Why not yet:** `vendor/occt-build-iges/` is **untracked and gitignored** — `.gitignore:16-19` excludes `vendor/occt-8.0.0/win64/` and all `*.lib/*.dll/*.exe`. Therefore a clean clone receives **7,124 committed `inc/` headers and zero `.lib` files**. `build.rs`'s `resolve_occt` will attempt an automatic download of the upstream prebuilt tarball and will **not** obtain `TKDEIGES`, because no upstream prebuilt asset containing `TKDEIGES` was found at the pinned revision. The build as it stands is a **warm-tree** build, not a cold-clone build.

**The remedy, now proven feasible rather than hypothetical:** the MSVC toolchain is present (`VC/Tools/MSVC/14.44.35207`, `vcvars64.bat` available) and the source tarball is reproducible (44,992,697 bytes, fixed hash). What is missing is **automation** — a scripted, non-interactive `cmake` configure + MSBuild of the required toolkit set, then a hash-verified vendoring step. Note `cmake` is **not on PATH** in this environment, which is itself a prerequisite to close.

---

## 8. Files changed at R2

| File | Change | State |
|---|---|---|
| `vendor/cadrum-0.8.16/build.rs` | `+93 / −1` — added `materialize_include_root`, rewired `link_occt_libraries` to `build.include(&header_root)`; removed now-unused `use cxx_build::CFG;` | **COMMITTED** `15c212a` |

---

## 9. IGES read path — new root cause found (T2.1C scope, reported for completeness)

R2 is a build-gate, not a feature gate. However, R2's investigation surfaced the true cause of the two failing T2.1C kernel tests, which is recorded here because it is a **build/ABI-level fact about OCCT**, not an application bug.

**Symptom:** `geometry::occt_ffi::tests::a_box_round_trips_through_iges` and `a_modelled_part_round_trips_through_iges` fail with `IGES read failed`. Export succeeds (12,312-byte structurally valid IGES; terminate section `S 1 G 3 D 98 P 49`; global parameter 14 = `2HMM`).

**Root cause — established with source and symbol-level proof:**

`IGESSelect_WorkLibrary` implements **only** `ReadFile(name, model, protocol)`. It does **not** override `ReadStream`. The inherited `IFSelect_WorkLibrary::ReadStream` is a stub that `return 1;` **without reading anything**, and `IFSelect_WorkSession::ReadStream` maps any positive return to `IFSelect_RetFail`. So `IGESControl_Reader::ReadStream` can **never** return `IFSelect_RetDone`.

Symbol-table proof (`dumpbin /symbols`):

| Library | `…WorkLibrary::ReadStream` override | `…WorkLibrary::ReadFile` override |
|---|---|---|
| `TKDESTEP.lib` (`StepSelect_WorkLibrary`) | **PRESENT** | PRESENT |
| `TKDEIGES.lib` (`IGESSelect_WorkLibrary`) | **0 symbols — ABSENT** | PRESENT |

This is why `read_step_stream` works and `read_iges_stream` did not. IT IS AN OCCT API ASYMMETRY, not a ZylForge logic error.

Compounding factor: IGES parsing is intrinsically two-pass (Directory Entry table, then Parameter Data records) and therefore needs a **seekable** source. `RustReadStreambuf::seekpos` deliberately returns `-1`.

**Fix applied (uncommitted at time of writing):** `read_iges_stream` now spools the Rust reader to a uniquely-named file under `std::filesystem::temp_directory_path()` and calls `IGESControl_Reader::ReadFile`, with an explicit `NbRootsForTransfer() > 0` guard and filesystem-error-code-based cleanup. Portable — no `<windows.h>` dependency introduced into the vendored fork.

---

## 10. Explicit non-claims

- No claim is made that CI is green. It is **red by construction**: `.github/workflows/ci.yml` runs `cargo check --workspace` and `cargo test --workspace` on `ubuntu-latest` against a Windows-only (`.lib`, `vc14`) OCCT dependency.
- No claim is made that a clean clone builds. It does not, yet — see §7.
- No claim is made that T2.1C IGES work is complete. The read fix is applied and under test; the IGES **kernel tests must not be committed until they pass**.
- The `include_prefix` default is left **unchanged**. R2 did not alter `include_prefix` in any direction.

---

## 11. Checklist (27 items)

| # | Item | State |
|---|---|---|
| 1 | P1 root cause identified with mechanism + code reference | DONE |
| 2 | P1 destructive path identified (`best_effort_copy_headers`) | DONE |
| 3 | Developer Mode dependency eliminated | DONE |
| 4 | `include_prefix = ""` NOT set blindly | DONE |
| 5 | `include_prefix` default left untouched | DONE |
| 6 | First attempt (`CFG.exported_header_dirs`) rejected with error text | DONE |
| 7 | `links` key avoided | DONE |
| 8 | Second design error (wrong include-root layout) caught pre-commit | DONE |
| 9 | Nested `cadrum/` directory requirement explained | DONE |
| 10 | Fix implemented in build.rs | DONE |
| 11 | Fix committed as isolated commit `15c212a` | DONE |
| 12 | Direct compiler evidence (`cl.exe /E`) captured | DONE |
| 13 | `wrapper.h` byte-stability verified | DONE |
| 14 | `cargo check --workspace` PASS after fix | DONE |
| 15 | Earlier "wrapper.h deleted" overstatement corrected | DONE |
| 16 | P2 upstream-artifact category error corrected | DONE |
| 17 | `TKDEIGES.lib` provenance proven by hash equality | DONE |
| 18 | `TKDEIGES` 16/16 `EXTERNAL_LIBS` present verified | DONE |
| 19 | `build.rs` `OCC_LIBS` satisfiability: 0 missing | DONE |
| 20 | Source-build configuration recorded from `CMakeCache.txt` | DONE |
| 21 | Reason for 24-of-26 toolkit output explained | DONE |
| 22 | Sibling-hash divergence explained (config difference, not corruption) | DONE |
| 23 | Cold-clone reproducibility honestly marked NOT YET ESTABLISHED | DONE |
| 24 | MSVC toolchain presence confirmed as prerequisite met | DONE |
| 25 | `cmake`-not-on-PATH recorded as open prerequisite | DONE |
| 26 | IGES read root cause established by symbol evidence | DONE |
| 27 | IGES kernel tests held back from commit until green | DONE |

---

**END OF R2 REPORT.**
