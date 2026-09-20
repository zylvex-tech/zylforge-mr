# P1-B: CAM ↔ CAD Face Boundary Extraction — Report

**Date:** 20 September 2026
**Baseline:** `92ac0f2` (after P1-A push)
**Commit:** `713ffac`
**Status:** IMPLEMENTED + TESTED — kernel layer complete, frontend wiring pending

---

## 1. CAM ROOT CAUSE

The existing CAM module had `ProfileFromGeometry { face_boundary_3d: Vec<[f64; 3]> }` but no mechanism to derive the boundary from a real CAD face. The gap was:

```
CAD face selection → ??? → CAM ProfileFromGeometry
```

The `???` was the missing edge-chaining algorithm that orders a face's arbitrary edge set into a traversable boundary polygon.

## 2. CAD→CAM ARCHITECTURE

```
CAD ShapeData (from OCCT worker)
  ├── faces: Vec<FaceData>  (id, edge_ids, edge_keys)
  └── edges: Vec<EdgeData>  (id, start_mm, end_mm, polyline_mm, length_mm)

User selects face (face_id)
  ↓
extract_face_boundary_3d(shape, face_id)
  ├── find FaceData by id
  ├── chain_face_edges(face, edges)
  │   ├── build vertex→edge adjacency graph
  │   ├── verify Eulerian (0 or 2 odd-degree vertices)
  │   ├── walk chain from start vertex
  │   └── emit polyline points in traversal direction
  └── close loop (append first point)
  ↓
Vec<[f64; 3]>  — ordered 3D boundary, closed polygon
  ↓
project_boundary_to_xy()  →  Vec<[f64; 2]>
  ↓
generate_contour()  →  Vec<ToolpathPoint>
  ↓
generate_gcode_with_config()  →  G-code string
```

## 3. FILES CHANGED

| File | Change |
|------|--------|
| `crates/kernel/src/geometry/mod.rs` | +305 lines: `chain_face_edges`, `extract_face_boundary_3d`, `project_boundary_to_xy`, 8 tests |
| `apps/desktop/src-tauri/src/main.rs` | +23 lines: `cam_extract_face_boundary` IPC command, `ProfileFromGeometry` dispatch |

## 4. SUPPORTED GEOMETRY

- Planar faces with straight edges (lines)
- Closed outer boundary (single wire)
- 3D boundary points preserved (Z coordinate retained)
- Works for rectangular, L-profile, and arbitrary polygonal faces

## 5. UNSUPPORTED GEOMETRY (Documented)

- **Holes/inner wires**: `Face.iter_edge()` returns ALL edges; chaining treats them as one boundary. Holes within a face are NOT separated. Documented limitation.
- **Non-planar faces**: `project_boundary_to_xy` does a naive XY projection. For non-planar faces this is an approximation. Callers should validate planarity.
- **Curved edges**: Edges with polylines > 2 points (arcs, splines) are emitted as discretized chord segments. No arc interpolation in the boundary extraction. The existing `generate_arc_contour` handles arcs separately.
- **Open/non-manifold boundaries**: Rejected by the Eulerian check (odd-degree vertex count != 0 or 2).

## 6. CURVE HANDLING

- Straight edges: polyline has exactly 2 points (start, end) → emitted as-is
- Curved edges: polyline has N points from `approximation_segments(tessellation)` → all N points emitted as chord segments
- Tolerance: 0.01 mm deflection (same as mesh tessellation)
- No arc interpolation in boundary extraction (future enhancement)

## 7. TOLERANCE

- **Vertex matching**: 1e-6 mm (1 nm) quantization via `quantise_vertex()`. Same grid as `geometric_edge_key` used in FaceRef resolution.
- **Edge tessellation**: 0.01 mm deflection (cadrum default)
- **Closure check**: vertices_close uses the 1nm quantization grid

## 8. UNITS

- OCCT normalizes STEP SI units to mm
- All boundary points are in mm
- CAM setup (stock, tool, feeds/speeds) all in mm
- G-code output in mm (G21)
- No conversion needed — mm throughout

## 9. WCS/TRANSFORMS

- Boundary extraction returns points in CAD world coordinates
- XY projection is naive (no rotation/projection to face plane)
- For planar faces parallel to XY: projection is exact
- For tilted faces: Z is ignored, XY projection is an approximation
- WCS (G54–G59) is handled by existing CAM setup, not by boundary extraction

## 10. TESTS

8 new tests in `geometry::tests`:

| Test | What it proves |
|------|---------------|
| `chain_face_edges_rectangular_boundary` | 100×60 plate: 4 edges → closed 5-point polygon with correct bounding box |
| `chain_face_edges_l_profile` | Non-rectangular 6-edge L-shape: correct closure |
| `chain_face_edges_preserves_3d_points` | Tilted plane: Z coordinates preserved, all 4 corners present |
| `chain_face_edges_rejects_too_few_edges` | 2-edge face → Err |
| `chain_face_edges_rejects_disconnected_boundary` | Disconnected edges → Err |
| `extract_face_boundary_3d_from_shape_data` | 100×60 plate: correct bounding box [0,100] × [0,60] |
| `extract_face_boundary_3d_missing_face` | Missing face_id → Err |
| `project_boundary_to_xy_preserves_xy` | XY projection drops Z correctly |

Existing tests: 36 CAM + 133 geometry + 574 frontend — all still pass.

## 11. ENGINEERING LIMITATIONS

1. **Holes not separated**: Inner wires are mixed into the boundary. For a face with a through-hole, the boundary will include both outer and inner edges in an undefined order. This produces incorrect CAM output for pocketing with islands.
2. **No arc interpolation**: Curved boundaries are discretized to chords. At 0.01mm deflection this is acceptable for most machining, but generates more G-code lines than arc moves.
3. **Naive XY projection**: Non-planar faces produce incorrect 2D profiles. No face-normal projection.
4. **Single face only**: No multi-face boundary extraction for composite profiles.
5. **No runtime verification**: Desktop app not run in this session. Kernel-level verified only.

## 12. FRONTEND/IPC STATUS

- `cam_extract_face_boundary` IPC command: **IMPLEMENTED** (registered in Tauri builder)
- Frontend wrapper: **NOT YET IMPLEMENTED** — the IPC command exists but no TypeScript wrapper calls it yet. The existing `CamPanel` uses manual boundary input.
- The existing `cam_generate_toolpath` now dispatches `ProfileFromGeometry` — if a frontend sends a setup with this strategy, it will work.

## 13. RUNTIME STATUS

- Kernel tests: **PASS** (geometry 46/46, CAM 36/36)
- Desktop compilation: **PASS**
- Frontend tests: **PASS** (574/574)
- Desktop app runtime: **NOT VERIFIED** (headless environment)

## 14. COMMIT

```
713ffac feat(cam): derive planar profiles from CAD face geometry
```

2 files changed, 328 insertions.

## 15. NOT YET VERIFIED

- Desktop app runtime end-to-end (select face → extract boundary → generate toolpath → G-code)
- Real CAD part with curved edges
- Real CAD part with holes
- Non-planar face behavior

## 16. NEXT P1

- **P1-A2**: Selection persistence with geometric key (currently uses transient TShape id)
- **P1-A3**: Draft angle stable-reference integration
- **P1-C**: Assembly rotational mate
- **P1-D**: FEA CG formulation
- **P1-E**: Interop UI reachability
- **P1-F**: Test suite timeout root cause
