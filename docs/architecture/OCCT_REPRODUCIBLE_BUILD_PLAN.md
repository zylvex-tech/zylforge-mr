# OCCT Reproducible Build Plan

**Created:** 2026-09-15, Tier 2 forensic start at HEAD `f9175d6`
**Classification:** TIER 2 / P1 / ZYLFORGE 1.0 REQUIRED — prerequisite for IGES export

## Current State

| Fact | Value | Source |
|---|---|---|
| OCCT version | `V8_0_0` | `vendor/cadrum-0.8.16/build.rs:7` |
| cadrum build revision | `rev4` | `vendor/cadrum-0.8.16/build.rs:9` |
| cadrum crate version | 0.8.16 | `vendor/cadrum-0.8.16/Cargo.toml` |
| Prebuilt target | `occt-8_0_0_rev4-<target>.tar.gz` | cadrum GitHub Releases |
| Vendor header count | 7,122 `.hxx` files | `vendor/occt-8.0.0/inc/` |
| Vendor lib count | 24 static `.lib` files | `vendor/occt-8.0.0/win64/vc14/lib/` |
| DLL presence | None (static only) | vendor tree |
| OCCT_ROOT env | `vendor/occt-8.0.0` (relative) | `.cargo/config.toml:7` |
| IGES headers present | Yes (hundreds: IGESControl_Reader/Writer, IGESData_*, IGESGeom_*, IGESSolid_*, etc.) | `vendor/occt-8.0.0/inc/` |
| TKDEIGES.lib present | **No** | `vendor/occt-8.0.0/win64/vc14/lib/` |
| TKDEIGES in OCC_LIBS | **No** | `vendor/cadrum-0.8.16/build.rs:140-169` |
| cadrum `source` feature | Exists (cmake-based OCCT source build) | `vendor/cadrum-0.8.16/build.rs:348-484` |

## What Blocks IGES

The IGES export blocker chain:

```
vendor/occt-8.0.0/win64/vc14/lib/  (24 libs, no TKDEIGES.lib)
         ↓
cadrum build.rs OCC_LIBS            (20 base + 4 color = 24, no TKDEIGES)
         ↓
cadrum cpp/wrapper.cpp               (no IGESControl_Writer usage — STEP/XCAF only)
         ↓
Rust FFI                             (no write_iges_stream binding)
         ↓
kernel interop.rs                    (no IGES import/export)
         ↓
IPC                                  (no iges_* commands)
         ↓
frontend                             (no IGES in export dropdown)
```

Every layer is absent. Headers exist but are inert without the library.

## Current OCC_LIBS (for reference)

From `vendor/cadrum-0.8.16/build.rs:140-169`:

```
TKernel      TKMath       TKBRep       TKTopAlgo    TKPrim
TKBO         TKBool       TKShHealing  TKMesh       TKGeomBase
TKGeomAlgo   TKG3d        TKG2d        TKBin        TKXSBase
TKDE         TKDECascade  TKOffset     TKFillet     TKDESTEP
```

Conditional on `#[cfg(feature = "color")]` (enabled by default):

```
TKLCAF       TKXCAF       TKCAF        TKCDF
```

## Required Addition for IGES

```
TKDEIGES     (the DataExchange IGES toolkit)
```

And optionally, for IGES with XCAF color/layer support:

```
TKIGES       (lower-level IGES entity/tool toolkit — TKDEIGES may link it transitively)
```

The exact dependency chain needs to be confirmed by inspecting the OCCT 8.0.0 CMakeLists.txt for the `DataExchangeDEIGES` component.

## cadrum Source-Build Path

cadrum already supports building OCCT from source via the `source` Cargo feature (`build.rs:348-484`). The source build:

1. Downloads OCCT source tarball from the official GitHub release.
2. Runs CMake with a minimal configuration — most optional modules are OFF.
3. Produces static libs in the target directory.

Key CMake flags already set:

```cmake
BUILD_MODULE_ApplicationFramework=ON   // required for XCAF/color
BUILD_MODULE_DataExchange=ON           // STEP — but IGES needs explicit enablement
BUILD_MODULE_Draw=OFF
BUILD_MODULE_FoundationClasses=ON
BUILD_MODULE_Modeling=ON               // geometry kernel
BUILD_MODULE_Visualization=OFF
```

**Critical question:** Does `BUILD_MODULE_DataExchange=ON` in OCCT 8.0.0 build TKDEIGES, or does IGES require `BUILD_MODULE_DataExchangeDEIGES=ON` (separate component)? This must be answered from the OCCT CMakeLists.txt before attempting a source build.

## Third-Party Dependencies

The source build disables all optional third-party deps:

```
USE_FREETYPE=OFF    USE_FREEIMAGE=OFF   USE_OPENVR=OFF
USE_FFMPEG=OFF      USE_TBB=OFF         USE_VTK=OFF
USE_RAPIDJSON=OFF   USE_DRACO=OFF       USE_TK=OFF
USE_TCL=OFF         USE_XLIB=OFF        USE_OPENGL=OFF
USE_GLES2=OFF       USE_EGL=OFF         USE_D3D=OFF
```

Only cmake + a C/C++ toolchain (MSVC on Windows) are required. The vendored prebuilt eliminates all runtime third-party dependencies.

## Implementation Path

### Phase A: Build-System Proof (no C++ code changes)

1. Confirm OCCT 8.0.0 IGES CMake component name (inspect OCCT source CMakeLists.txt or run a test cmake configure with `BUILD_MODULE_DataExchange=ON` and check if TKDEIGES is produced).
2. Run cadrum's source build locally:
   ```
   cargo build -p cadrum --features source
   ```
   with `OCCT_ROOT` temporarily unset so cadrum downloads and builds from source.
3. Verify that TKDEIGES.lib (or libTKDEIGES.a) appears in the build output.
4. Verify that all 24 existing libs still build identically (no regression in STEP/geometry).
5. Update `OCC_LIBS` in `build.rs` to include `TKDEIGES`.
6. Rebuild cadrum + kernel. Verify all 606 kernel tests still pass.
7. Record the new lib count (25+) and checksum the artifact.

### Phase B: IGES C++/FFI Wrapper

8. Add `write_iges_stream` (and optionally `read_iges_stream`) to `vendor/cadrum-0.8.16/cpp/wrapper.cpp`, following the existing `write_step_stream` pattern.
9. Add the corresponding FFI declarations to `vendor/cadrum-0.8.16/src/occt/ffi.rs`.
10. Add `Solid::write_iges` (and optionally `Solid::read_iges`) to the Rust API.
11. Rebuild and verify existing tests pass.

### Phase C: Kernel Integration

12. Add `export_iges` and optionally `import_iges` to `crates/kernel/src/interop.rs`.
13. Add IPC commands (`manufacturing_export_iges` or similar) to `apps/desktop/src-tauri/src/main.rs`.
14. Add domain wrappers to the frontend.
15. Add IGES to the export format dropdown.

### Phase D: Round-Trip Validation

16. Export a known box to IGES, re-import, verify volume/face/edge counts match.
17. Export a boolean part to IGES, re-import, verify.
18. Test malformed IGES input (if import is implemented).
19. Add IGES round-trip test to the kernel test suite.

### Phase E: Prebuilt Tarball Update

20. Rebuild the OCCT prebuilt tarball with TKDEIGES included.
21. Update `BUILD_REVISION` in cadrum build.rs.
22. Publish new tarball to cadrum GitHub releases (or ZylForge's own artifact store).
23. Update `OCCT_ROOT` configuration if the artifact layout changes.

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| TKDEIGES has transitive deps not in current build | Medium | Build failure | Inspect CMake component deps before building |
| IGES C++ wrapper introduces link-order issues | Low | Build failure | Follow existing STEP wrapper pattern exactly |
| OCCT source build takes >1 hour on this machine | High | Slow iteration | Cache the build; only rebuild when cadrum C++ changes |
| cadrum upstream changes break vendored fork | Low | Integration delay | We vendor at a pinned commit; changes are deliberate |
| IGES import of malformed files crashes OCCT | Medium | Security | Run import in isolated worker, same as STEP |

## Licensing

OCCT 8.0.0 is LGPL 2.1 with the OCCT exception (allows static linking in proprietary software). The vendor directory contains `LICENSE_LGPL_21.txt` and `OCCT_LGPL_EXCEPTION.txt`. Adding TKDEIGES does not change the licensing posture — it is part of the same OCCT distribution under the same license.

## Checkpoint

This plan documents the architecture. Implementation begins at Phase A when the maintainer approves the first Tier 2 implementation slice. Do NOT begin the multi-hour OCCT source build during the forensic start.
