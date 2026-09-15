# ZylForge Interoperability Matrix

**Created:** 2026-09-15, Tier 2 forensic start at HEAD `f9175d6`
**Status classifications:** VERIFIED / IMPLEMENTED / PARTIAL / STUB / MOCK / ABSENT / BLOCKED

## Format Coverage

| Format | Import | Export | Geometry | Assembly | Units | Colors | Materials | Metadata | Round-trip | Large-file | Tests | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **STEP AP214** | VERIFIED | VERIFIED | Full B-rep | Single-body only (multi-body via sequential) | mm (configurable) | No (XCAF available but unused) | No | No | VERIFIED | Isolated worker, 512 MB cap | 15+ | **VERIFIED** |
| **IGES** | ABSENT | ABSENT | — | — | — | — | — | — | — | — | 0 | **BLOCKED** |
| **STL** | ABSENT | IMPLEMENTED | Triangulated mesh | N/A | Implicit (mm) | No | No | No | ABSENT | Streamed binary | 2 | **PARTIAL** |
| **OBJ** | ABSENT | IMPLEMENTED | Triangulated mesh + normals | N/A | Implicit | No | No | No (no MTL file) | ABSENT | String in memory | 1 | **PARTIAL** |
| **glTF/GLB** | ABSENT | IMPLEMENTED | Triangulated mesh + normals | No | Implicit | No | No PBR | No extensions | ABSENT | In-memory buffer | 1 | **PARTIAL** |
| **DXF** | ABSENT | IMPLEMENTED | 3DFACE only (mesh) | No | Implicit | No | No | No layers/blocks | ABSENT | String in memory | 1 | **PARTIAL** |
| **SVG** | ABSENT | IMPLEMENTED | 2D edge projection | No | mm (SVG units) | No | No | No | ABSENT | String in memory | 1 | **PARTIAL** |
| **3MF** | ABSENT | IMPLEMENTED | Triangulated mesh | No | mm (declared) | No | No | Title only | ABSENT | ZIP (streamed CRC32) | 2 | **PARTIAL** |
| **G-code** | N/A | VERIFIED | N/A (toolpath) | N/A | mm (G21) | N/A | N/A | Program number, comments | N/A | Line-by-line | 5 | **VERIFIED** |
| **PDF** | ABSENT | ABSENT | — | — | — | — | — | — | — | — | 0 | **ABSENT** |
| **CSV** | ABSENT | ABSENT | — | — | — | — | — | — | — | — | 0 | **ABSENT** |
| **BREP** | ABSENT | ABSENT | (internal via STEP) | — | — | — | — | — | — | — | 0 | **ABSENT** |

## Proprietary Formats

| Format | Status | Evidence |
|---|---|---|
| DWG | ABSENT | Zero references in crates/ or apps/ |
| SolidWorks (.sldprt/.sldasm) | ABSENT | Zero references |
| CATIA (.CATPart) | ABSENT | Zero references |
| Autodesk Inventor (.ipt/.iam) | ABSENT | Zero references |
| PTC Creo (.prt/.asm) | ABSENT | Zero references |
| Parasolid (.x_t/.x_b) | ABSENT | Zero references |
| ACIS (.sat) | ABSENT | Zero references |
| JT (.jt) | ABSENT | Zero references |
| Siemens NX (.prt) | ABSENT | Zero references (the "nx" hit in mesher.rs is a mesh variable) |

## Import Gap Summary

The only import format is STEP. Every mesh-based export format (STL, OBJ, GLB, DXF, SVG, 3MF) is export-only. This means:

- A user cannot import an STL file received from a 3D printing service.
- A user cannot re-import their own exported OBJ/GLB for editing.
- A user cannot import DXF drawings from legacy CAD systems.

**Tier 2 recommendation:** Add STL import (the most commonly needed import after STEP). OCCT does not natively support STL import as B-rep, but cadrum's mesh reading could provide a triangulated mesh that can be displayed and measured. True B-rep import from STL is not feasible (STL is mesh-only).

## Export Gap Summary

Export formats exist but are mostly mesh-only with no color/material metadata:

- glTF/GLB: no PBR materials, no scene hierarchy
- 3MF: no materials, no build plate metadata
- OBJ: no MTL material file
- DXF: 3DFACE entities only (no LINE, ARC, CIRCLE, SPLINE)
- SVG: 2D projection only, no dimension annotation

**Tier 2 recommendation:** Improve glTF/GLB export with basic PBR materials (at minimum, per-face color from OCCT XCAF if available). This is the most widely used format for web 3D viewers.

## IGES Implementation Path

See `docs/architecture/OCCT_REPRODUCIBLE_BUILD_PLAN.md` for the full plan. Summary:

1. Verify OCCT 8.0.0 CMake IGES component name
2. Build OCCT from source with TKDEIGES (cadrum `source` feature)
3. Add `write_iges_stream` / `read_iges_stream` to cadrum C++ wrapper
4. Add Rust FFI bindings
5. Add kernel `export_iges` / `import_iges`
6. Add IPC + domain + UI
7. Round-trip validation
8. Rebuild prebuilt tarball

IGES implementation requires both import AND export with units handling, error recovery for malformed input, and geometry validation on import.

## Information Loss Documentation

| Export Path | Information Lost |
|---|---|
| STEP → STL | B-rep topology, exact curves/surfaces, color, material, metadata |
| STEP → OBJ | B-rep, color, material, UV coordinates |
| STEP → GLB | B-rep, PBR materials, animations, scene hierarchy |
| STEP → DXF | B-rep, true curves, dimensions, layers, blocks |
| STEP → SVG | 3D geometry (only 2D projection), depth, back-faces |
| STEP → 3MF | B-rep, color, materials, build metadata |
| STEP → G-code | Geometry (only toolpath), stock, fixtures |

All export paths from STEP to mesh formats are **lossy and irreversible**. Only STEP→STEP round-trip preserves full fidelity.
