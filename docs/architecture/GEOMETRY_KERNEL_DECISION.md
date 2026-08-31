# GEOMETRY KERNEL DECISION

**Status:** DECIDED — `cadrum` (OCCT 8.0.0, prebuilt native binaries)
**Date:** 2026-08-15
**Scope:** Replacement of the Phase 0A mock geometry engine (`crates/kernel/src/geometry/mod.rs`) with a real, physically-verified B-rep kernel. Governed by the ZylForge MASTER IMPLEMENTATION DIRECTIVE (no mocks, no fabricated values, kernel is the authority).

---

## 1. Decision Summary

**Adopt `cadrum` v0.8.16** as the geometry kernel backend.

- Native OCCT 8.0.0 statically linked, **prebuilt `x86_64-pc-windows-msvc` binary auto-downloaded at build time** — no system OCCT install, no C++ toolchain setup required (only a C compiler for the cxx bridge, which MSVC provides).
- Crate license: **MIT**. Embedded OCCT: **LGPL-2.1** (see §6 Licensing).
- Empirically verified working on THIS machine (2026-08-15): build succeeds, analytic geometry values exact, STEP write/read round-trip works, invalid STEP correctly rejected.

---

## 2. Evaluation Criteria

1. **Real STEP parsing** (actual B-rep topology, not file-size heuristics).
2. **Real physical queries**: volume, surface area, center of mass, bounding box, containment.
3. **Validity determination** from kernel geometry, not hard-coded `true`.
4. **Builds on this machine** (Windows, x86_64-pc-windows-msvc, Rust nightly 1.96) with the available toolchain (VS 2022 MSVC 14.44, cmake 3.29.2).
5. **Redistributable** in a single native Tauri binary.
6. **License** compatible with a commercial desktop product.
7. **Runtime health** — no sandbox/runtime shim that can fail independently of the kernel.

---

## 3. Candidates Evaluated

### 3.1 `occt-wasm` v3.3.0 — REJECTED (empirically broken at runtime)
- Prebuilt OCCT V8 WASM (~4.9 MB brotli) run via `wasmtime`.
- **Empirical result on this machine (spike):** dependency resolution OK; release build OK (7m50s); **runtime init FAILS**:
  `WASM runtime error: unknown import: env::emscripten_get_preloaded_image_data has not been defined`.
- Root cause (crate source `kernel.rs`): `Linker::new(&engine)` creates an **empty linker with no `env` namespace**, but the Emscripten-built WASM imports `env::emscripten_get_preloaded_image_data`. The published crate cannot initialize as-is.
- Adds a runtime wasmtime dependency + WASM exception-handling constraints; two extra failure layers between app and geometry.
- LGPL-2.1-only embedded WASM (no relink path offered for native distribution).

### 3.2 `opencascade-rs` (bschwind/opencascade-rs) — REJECTED
- Real OCCT bindings via cxx.rs; **crates.io release stale (0.2.0, 2023)**; active work is on GitHub git dependency.
- OCCT compiled **from source** (git submodule). docs.rs builds report 619 MB–4.5 GB of build output; Windows source build via CMake+MSVC is heavy and fragile.
- STEP import is recent GitHub work (issue #217, OCAF) not in any crates.io release.
- LGPL-2.1. Native build viable but high maintenance and slow to compile on every machine.

### 3.3 `truck` — REJECTED
- Pure-Rust B-rep kernel (MIT/Apache-2.0). NURBS-based.
- Research-grade/early; **STEP import capability is limited** and not production-grade for arbitrary industry STEP files.
- No topology-preserving STEP round-trip guarantee.

### 3.4 CadQuery / OCP (Python) — REJECTED
- Wraps OCCT in Python. Would require embedding a CPython interpreter in a native Rust/Tauri app.
- **Not** viable for a native single-binary distribution.
- Noted as a possible independent fixture generator (out of scope for the kernel itself).

### 3.5 Commercial kernels (Parasolid, ACIS/Spatial, CGM) — REJECTED
- Proprietary, royalty-bearing, closed licensing. No free/OSS distribution path for this product.

### 3.6 `cadrum` v0.8.16 — **SELECTED** ✅
- Native statically-linked headless **OCCT 8.0.0**; crate MIT.
- **Prebuilt binaries auto-downloaded** for `x86_64-pc-windows-msvc` (+ windows-gnu, linux, aarch64 linux, macos darwin, wasm32) — build is a plain `cargo build`, no OCCT source compile, no system OCCT.
- Capabilities required by this project (verified in docs + spike): STEP/BRep read/write, volume, area, center, inertia, bounding box, contains, topology iteration (faces/edges), validity signals (`is_null`, `clean`), booleans, mesh → STL/glTF/SVG, `write_multiview_png` for LLM render loop.
- `Solid` is `Send` but **not `Sync`** (auto-trait analysis) — each operation owns/consumes its shape; fits a per-call backend model.

---

## 4. Empirical Verification (2026-08-15, this machine)

Spike project: `%TEMP%\opencode\cadrum-spike` (`cadrum = "^0.8"`).

| Check | Expected | Actual | Result |
|---|---|---|---|
| Cube 10×20×30 `volume()` | 6000 mm³ | 6000 | ✅ exact |
| Cube `area()` | 2200 mm² | 2200 | ✅ exact |
| Cube `bounding_box()` | [0,0,0]–[10,20,30] | [-1e-7…]–[10.0000001, 20.0000001, 30.0000001] | ✅ (tolerance ~1e-7) |
| Cube `center()` | [5,10,15] | [5,10,15] | ✅ exact |
| Cube `is_null()` | false | false | ✅ |
| Sphere r=5 `volume()` | 523.599 | 523.598775598299 | ✅ analytic |
| Cylinder r=3 h=10 `volume()` | 282.743 | 282.7433388230814 | ✅ analytic |
| STEP write → read round-trip | volume preserved | 1 solid, volume 6000 | ✅ |
| Mesh → SVG export | renders | OK | ✅ |
| Header-only `assets/models/sample.step` (401 B, zero geometry) | rejected | `Error: STEP read failed` | ✅ real invalid-input rejection |
| Build time (release, cold) | — | 7m10s (one-time; cxx bridge + static link) | ✅ |

**Conclusion:** The selected backend produces exact analytic values, round-trips real STEP, and rejects the repo's pseudo-STEP fixture with a genuine kernel error — the exact contract the mock violates.

---

## 5. Integration Architecture (P0)

```
crates/kernel/src/geometry/
├── mod.rs              # GeometryEngine facade (kept) — new() no longer returns "[MOCK]"
├── occt_backend.rs     # NEW: cadrum-backed engine (StepMeshInput, StepMeshOutput)
└── validation.rs       # NEW: derived validity checks (see §7)
```

- `GeometryEngine::new()` → constructs OCCT-backed engine (no mock log).
- `load_step(&Path)` → `cadrum::Solid::read_step` → parse result into a kernel `ShapeHandle` carrying **real** `volume_mm3`, `area_mm2`, `center`, `bounding_box`, `is_valid`.
- `calculate_volume` → uses stored real volume (OCCT `GProp_GProps` via `Solid::volume()`).
- Kernel-owned `ShapeHandle` struct is extended (not dropped): adds area, center, bbox, source_file, parse status, geometry provenance (`kernel_verified: true`).
- Crate types stay behind the kernel facade; Tauri IPC surface unchanged in signature.

**Build note:** `cadrum` pulls `cxx-build`, `cc`, `minreq`, `tar`, `libflate` as build deps (auto-download of prebuilt OCCT tarball). Static OCCT links into the final binary → single self-contained `.exe`. Cold build ~7–8 min; incremental builds are fast.

---

## 6. Licensing

- **crate `cadrum`**: MIT (permissive).
- **embedded OpenCASCADE 8.0.0**: **LGPL-2.1**. `cadrum` statically links OCCT; the LGPL requires that downstream users be able to **replace/relink the OCCT component**.
- `cadrum`'s stated compliance path: since it builds OCCT from source, end users can rebuild and relink OCCT (`--features source` + `OCCT_ROOT`).
- Workspace license is currently `Proprietary`. **Action item (owner: product/legal):** confirm LGPL-2.1 static-linking policy for ZylForge distribution before GA release. For P0 internal/dev, MIT+LGPL is acceptable. This is a documented, manageable constraint — **not** a technical blocker (unlike occt-wasm, which had no relink path on native).
- MUST NOT be shipped inside the closed-source app in a way that prevents relinking (e.g. document relink procedure + offer `source` feature build in the release pipeline).

---

## 7. Validity Model (replaces `is_valid: true`)

`cadrum` does **not** expose OCCT's `BRepCheck_Analyzer` directly. Kernel-derived validity is assembled from real kernel signals (no fabrication):

1. `is_null()` == false (shape actually exists).
2. `read_step` succeeded without `Error`.
3. `volume() > 0` and finite (rejects empty/degenerate solids).
4. `area() > 0` and finite.
5. `bounding_box()` is finite and non-degenerate (min < max in each axis).
6. Optional `clean()` round-trip: shape survives OCCT cleanup unchanged in volume (within tolerance) — a cheap topology-health probe.

A shape is `is_valid = true` **only if all checks pass**. This is real geometry-derived data, not a hard-coded constant. If a deeper BRepCheck topology audit is ever required, it can be added behind the same facade (either via `opencascade-rs` git dep or a small custom OCCT bridge) without touching IPC.

**Documented limitation:** not a full `BRepCheck_Analyzer` audit (self-intersection/sharp-edge diagnostics). The derived model detects invalid/empty/degenerate input reliably; full topology audit is a future enhancement, explicitly stated, not silently claimed.

---

## 8. Rejected-Alternatives Rationale (recap)

| Candidate | Reject reason |
|---|---|
| `occt-wasm` | **Fails at runtime** on this machine (missing `env::emscripten_get_preloaded_image_data` in empty Linker); wasmtime sandbox layer; LGPL-2.1-only native distribution. |
| `opencascade-rs` | crates.io stale; OCCT source compile per machine (multi-GB, fragile on Windows); STEP import only on GitHub branch. |
| `truck` | STEP import not production-grade; early-stage B-rep kernel. |
| CadQuery/OCP | Requires embedded CPython — not native single-binary. |
| Parasolid/ACIS/CGM | Proprietary/royalty. |

---

## 9. Open Items / Risks

| Item | Type | Action |
|---|---|---|
| LGPL-2.1 static linking policy for distribution | Legal | Product/legal sign-off before GA; document relink path |
| `cadrum` is a young crate (208+ downloads) | Risk | Pin exact version `=0.8.16`; spike proven on this toolchain; keep `opencascade-rs` as fallback design behind facade |
| Prebuilt OCCT tarball downloaded at build time | Supply | Vendor/cache the tarball in CI; verify on clean build; checksum policy |
| No BRepCheck analyzer exposed | Capability | Documented; derived validity per §7; future enhancement behind facade |
| Cold build ~7 min | DX | One-time; incremental fast; cache in CI |
