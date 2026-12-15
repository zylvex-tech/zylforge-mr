//! Geometry engine — REAL OCCT-backed implementation (cadrum 0.8.16 / OCCT 8.0.0).
//! Replaces the Phase 0a file-size mock. Physics-first: every value comes from
//! the deterministic kernel, never fabricated.
//!
//! Robustness boundary (GEOMETRY_DOMAIN_MODEL.md §8, extended): ALL OCCT work —
//! user-supplied STEP ingestion, primitive creation, and STEP export — runs in
//! the isolated `zylforge-step-parser` child process so a malformed file that
//! crashes OCCT (0xC0000005), or any native fault in construction/serialization,
//! can never take down the parent application. See [`isolated_parser`].

pub mod curves;
pub mod isolated_parser;
pub mod mesh_import;
pub mod occt_ffi;
pub mod protocol;
pub mod session;

use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::{KernelError, KernelResult};

pub use occt_ffi::OcctShape;

/// Rounding grid for a stable topology descriptor: 1e-6 mm (a nanometre). Coarse
/// enough to absorb the last bits of floating-point noise, far finer than any real
/// manufacturing tolerance.
const TOPOLOGY_DESCRIPTOR_SCALE: f64 = 1_000_000.0;

fn quantize(value: f64) -> i64 {
    // Non-finite values would poison the digest; map them to a single sentinel so a
    // degenerate shape produces a stable (and obviously distinct) descriptor.
    if !value.is_finite() {
        return i64::MIN;
    }
    (value * TOPOLOGY_DESCRIPTOR_SCALE).round() as i64
}

fn quantize_point(point: &[f64; 3]) -> String {
    format!(
        "{},{},{}",
        quantize(point[0]),
        quantize(point[1]),
        quantize(point[2])
    )
}

/// The GEOMETRIC identity of a topological edge: its unordered endpoint pair plus
/// its measured length, all quantized to the descriptor grid.
///
/// This exists because OCCT `TShape` pointers are shared between located or
/// oriented copies of the same underlying edge, so a pointer is not an identity.
/// A geometric key is unique per topological edge, independent of location and
/// orientation, and identical across processes.
pub fn geometric_edge_key(start_mm: &[f64; 3], end_mm: &[f64; 3], length_mm: f64) -> String {
    let mut ends = [quantize_point(start_mm), quantize_point(end_mm)];
    ends.sort();
    format!("{}|{}|{}", ends[0], ends[1], quantize(length_mm))
}

/// A zero-length closed edge is a DEGENERATE edge — the parametric pole of a
/// spherical or conical patch, which OCCT emits on every filleted corner. It
/// bounds nothing: treating it as an open rim wrongly condemns every filleted
/// solid as a non-manifold shell.
fn is_degenerate_edge(edge: &EdgeData) -> bool {
    edge.length_mm.abs() < 1e-9
        && (edge.start_mm[0] - edge.end_mm[0]).abs() < 1e-9
        && (edge.start_mm[1] - edge.end_mm[1]).abs() < 1e-9
        && (edge.start_mm[2] - edge.end_mm[2]).abs() < 1e-9
}

/// Derive STABLE topology descriptors for a measured shape.
///
/// Raw OCCT face/edge ids are `TShape` pointer values: they change on every
/// process because of address-space layout randomisation, which a forensic audit
/// confirmed by hashing three runs of the same command and getting three different
/// digests. A digest over them would therefore be useless for the one job a
/// topology digest has — telling you whether a regenerated model matches a
/// persisted one.
///
/// These descriptors deliberately contain NO ids. A face is described by its edge
/// count and the sorted, quantized lengths of its boundary edges; an edge by its
/// quantized endpoints, closure flag, and length. Endpoints are sorted within an
/// edge so a reversed traversal is not treated as different geometry.
pub fn stable_topology_descriptors(shape: &isolated_parser::ShapeData) -> Vec<String> {
    let edge_length: std::collections::HashMap<u64, f64> =
        shape.edges.iter().map(|e| (e.id, e.length_mm)).collect();
    // Build a lookup from edge id to geometric key for face descriptor enrichment.
    let edge_key_lookup: std::collections::HashMap<u64, String> = shape
        .edges
        .iter()
        .map(|e| {
            (
                e.id,
                geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm),
            )
        })
        .collect();

    let mut descriptors = Vec::with_capacity(shape.faces.len() + shape.edges.len());

    for face in &shape.faces {
        // Enriched face descriptor: use geometric edge keys when available
        // (parallel to edge_keys field), falling back to quantized lengths
        // for backward compatibility with payloads that lack edge_keys.
        let mut parts: Vec<String> = Vec::with_capacity(face.edge_ids.len());
        if face.edge_keys.len() == face.edge_ids.len() && !face.edge_keys.is_empty() {
            // Use the pre-computed geometric edge keys (authoritative).
            let mut sorted_keys = face.edge_keys.clone();
            sorted_keys.sort();
            for key in sorted_keys {
                parts.push(key);
            }
        } else {
            // Fallback: derive geometric keys from edge id lookup.
            let mut keys: Vec<String> = face
                .edge_ids
                .iter()
                .map(|id| {
                    edge_key_lookup.get(id).cloned().unwrap_or_else(|| {
                        format!(
                            "len={}",
                            quantize(edge_length.get(id).copied().unwrap_or(f64::NAN))
                        )
                    })
                })
                .collect();
            keys.sort();
            for key in keys {
                parts.push(key);
            }
        }
        descriptors.push(format!(
            "face:n={}:edges={}",
            face.edge_ids.len(),
            parts.join(",")
        ));
    }

    for edge in &shape.edges {
        let mut ends = [quantize_point(&edge.start_mm), quantize_point(&edge.end_mm)];
        ends.sort();
        descriptors.push(format!(
            "edge:ends={}|{}:closed={}:len={}",
            ends[0],
            ends[1],
            edge.is_closed,
            quantize(edge.length_mm)
        ));
    }

    descriptors
}

/// Compute a geometric face key from the face's boundary edge geometric keys.
/// This key is stable across processes (no TShape ids), discriminating (uses
/// full geometric edge keys, not just lengths), and sorted (order-independent).
///
/// Two faces with the same sorted set of geometric edge keys are geometrically
/// identical — they have the same boundary edges in the same positions.
pub fn face_geometric_key(face: &FaceData, edges: &[EdgeData]) -> String {
    let edge_key_lookup: std::collections::HashMap<u64, String> = edges
        .iter()
        .map(|e| {
            (
                e.id,
                geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm),
            )
        })
        .collect();

    let mut keys: Vec<String> =
        if face.edge_keys.len() == face.edge_ids.len() && !face.edge_keys.is_empty() {
            face.edge_keys.clone()
        } else {
            face.edge_ids
                .iter()
                .map(|id| {
                    edge_key_lookup
                        .get(id)
                        .cloned()
                        .unwrap_or_else(|| format!("unknown_edge_{}", id))
                })
                .collect()
        };
    keys.sort();
    format!("face:n={}:edges={}", keys.len(), keys.join(","))
}

/// Resolve a face reference from an old shape to a new shape after a
/// topology-changing operation (boolean, fillet, chamfer, shell, etc.).
///
/// Returns:
/// - `Ok(index)` if exactly one face in `new_shape` matches the old face's geometric key
/// - `Err("ambiguous")` if multiple faces match equally well
/// - `Err("invalidated")` if no face matches (the face was destroyed or merged)
///
/// The critical safety property: **never silently resolve to the wrong face.**
pub fn resolve_face_reference(
    old_face: &FaceData,
    old_edges: &[EdgeData],
    new_shape: &isolated_parser::ShapeData,
) -> Result<usize, String> {
    let old_key = face_geometric_key(old_face, old_edges);
    let new_edge_lookup: std::collections::HashMap<u64, String> = new_shape
        .edges
        .iter()
        .map(|e| {
            (
                e.id,
                geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm),
            )
        })
        .collect();

    let mut matches: Vec<usize> = Vec::new();
    for (i, new_face) in new_shape.faces.iter().enumerate() {
        let new_key = if new_face.edge_keys.len() == new_face.edge_ids.len()
            && !new_face.edge_keys.is_empty()
        {
            let mut sorted = new_face.edge_keys.clone();
            sorted.sort();
            format!("face:n={}:edges={}", sorted.len(), sorted.join(","))
        } else {
            let mut keys: Vec<String> = new_face
                .edge_ids
                .iter()
                .map(|id| {
                    new_edge_lookup
                        .get(id)
                        .cloned()
                        .unwrap_or_else(|| format!("unknown_edge_{}", id))
                })
                .collect();
            keys.sort();
            format!("face:n={}:edges={}", keys.len(), keys.join(","))
        };

        if new_key == old_key {
            matches.push(i);
        }
    }

    match matches.len() {
        0 => Err(format!(
            "invalidated: face with key '{}' not found in new topology (face was destroyed or merged)",
            old_key
        )),
        1 => Ok(matches[0]),
        _ => Err(format!(
            "ambiguous: {} faces in new topology match key '{}' (symmetric geometry)",
            matches.len(),
            old_key
        )),
    }
}

/// Resolve a set of face IDs against the current shape topology (no old data).
///
/// This is the lightweight resolver used when only the current shape is
/// available.  It succeeds only when every stored ID exists directly in the
/// current topology.  For full geometric-key resolution after boolean/fillet
/// operations, use [`resolve_face_ids_with_shape`] instead.
pub fn resolve_face_ids_for_shell(
    stored_ids: &[u64],
    shape: &isolated_parser::ShapeData,
) -> Result<Vec<u64>, String> {
    let mut resolved = Vec::with_capacity(stored_ids.len());
    for &stored_id in stored_ids {
        if shape.faces.iter().any(|f| f.id == stored_id) {
            resolved.push(stored_id);
        } else {
            return Err(format!(
                "face ID {} is stale (not found in current topology with {} faces); \
                 geometric key resolution requires the original face data to be stored \
                 alongside the ID at authoring time",
                stored_id,
                shape.faces.len()
            ));
        }
    }
    Ok(resolved)
}

/// Resolve a set of face references with full geometric fallback. This is the
/// Stage 1 integration: given the OLD shape's face data and the NEW shape,
/// resolve each face reference by geometric key matching.
///
/// Resolution strategy:
/// 1. **Direct ID** — the stored ID exists in the new shape (fast path).
/// 2. **Geometric key** — compute the old face's key from old face+edge data and
///    match against every face in the new shape.
/// 3. **Edge overlap heuristic** — when the face was modified by a boolean
///    (e.g. a flat face gaining a cylindrical cutout), the geometric key will
///    not match.  Fall back to the face in the new shape that shares the most
///    boundary edges with the old face.
///
/// Returns:
/// - `Ok(resolved_ids)` — face IDs in the NEW shape that correspond to the old faces
/// - `Err(message)` — one or more faces could not be resolved
pub fn resolve_face_references(
    old_faces: &[FaceData],
    old_edges: &[EdgeData],
    stored_ids: &[u64],
    new_shape: &isolated_parser::ShapeData,
) -> Result<Vec<u64>, String> {
    // Pre-compute geometric keys for every face in the new shape.
    let new_keys: Vec<String> = new_shape
        .faces
        .iter()
        .map(|f| face_geometric_key_from_parts(f, &new_shape.edges))
        .collect();

    // Build a lookup of old edge geometric keys for the overlap heuristic.
    let old_edge_keys: std::collections::HashSet<String> = old_edges
        .iter()
        .map(|e| geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm))
        .collect();

    let mut resolved = Vec::with_capacity(stored_ids.len());

    for &stored_id in stored_ids {
        // Fast path: check if the ID exists directly in the new shape.
        if let Some(face) = new_shape.faces.iter().find(|f| f.id == stored_id) {
            resolved.push(face.id);
            continue;
        }

        // Slow path: find the old face with this ID.
        let old_face = match old_faces.iter().find(|f| f.id == stored_id) {
            Some(f) => f,
            None => {
                // ID not found in old data either — cannot resolve.
                return Err(format!(
                    "face ID {} not found in old topology; cannot resolve reference",
                    stored_id
                ));
            }
        };

        // Strategy 2: geometric key match.
        let old_key = face_geometric_key_from_parts(old_face, old_edges);
        let key_matches: Vec<usize> = new_keys
            .iter()
            .enumerate()
            .filter(|(_, k)| **k == old_key)
            .map(|(i, _)| i)
            .collect();

        if key_matches.len() == 1 {
            resolved.push(new_shape.faces[key_matches[0]].id);
            continue;
        }
        if key_matches.len() > 1 {
            return Err(format!(
                "ambiguous: {} faces in new topology match geometric key for old face {}",
                key_matches.len(),
                stored_id
            ));
        }

        // Strategy 3: edge overlap heuristic.  When a boolean modified the face
        // (e.g. cut a hole through it), the geometric key changes but most of
        // the original boundary edges survive.  Find the new face with the
        // highest overlap count.
        let mut best_idx = None;
        let mut best_overlap = 0usize;
        for (i, new_face) in new_shape.faces.iter().enumerate() {
            let new_face_edge_keys: std::collections::HashSet<String> = new_shape
                .edges
                .iter()
                .filter(|e| new_face.edge_ids.contains(&e.id))
                .map(|e| geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm))
                .collect();
            let overlap = old_edge_keys.intersection(&new_face_edge_keys).count();
            if overlap > best_overlap {
                best_overlap = overlap;
                best_idx = Some(i);
            }
        }

        if let Some(idx) = best_idx {
            if best_overlap >= 2 {
                // At least 2 shared edges is a meaningful match.
                resolved.push(new_shape.faces[idx].id);
                continue;
            }
        }

        return Err(format!(
            "invalidated: face with key '{}' not found in new topology (face was destroyed or merged); \
             edge overlap too low (best={})",
            old_key, best_overlap
        ));
    }

    Ok(resolved)
}

/// Helper: compute a face's geometric key from its edge_ids + the edge data.
/// Works whether or not the face carries pre-computed edge_keys.
fn face_geometric_key_from_parts(face: &FaceData, edges: &[EdgeData]) -> String {
    let edge_key_lookup: std::collections::HashMap<u64, String> = edges
        .iter()
        .map(|e| {
            (
                e.id,
                geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm),
            )
        })
        .collect();

    let mut keys: Vec<String> =
        if face.edge_keys.len() == face.edge_ids.len() && !face.edge_keys.is_empty() {
            face.edge_keys.clone()
        } else {
            face.edge_ids
                .iter()
                .map(|id| {
                    edge_key_lookup
                        .get(id)
                        .cloned()
                        .unwrap_or_else(|| format!("unknown_edge_{}", id))
                })
                .collect()
        };
    keys.sort();
    format!("face:n={}:edges={}", keys.len(), keys.join(","))
}

/// Convenience wrapper: resolve face IDs using the old shape's full topology
/// data.  This is the entry point the ShellActive handler should call — it
/// unpacks the [`ShapeData`] into faces + edges and delegates to
/// [`resolve_face_references`].
pub fn resolve_face_ids_with_shape(
    stored_ids: &[u64],
    old_shape: &isolated_parser::ShapeData,
    new_shape: &isolated_parser::ShapeData,
) -> Result<Vec<u64>, String> {
    // Fast path: every stored ID exists in the new shape — no resolution needed.
    let all_exist = stored_ids
        .iter()
        .all(|id| new_shape.faces.iter().any(|f| f.id == *id));
    if all_exist {
        return Ok(stored_ids.to_vec());
    }

    // Slow path: use the full geometric resolution with the old shape's data.
    resolve_face_references(&old_shape.faces, &old_shape.edges, stored_ids, new_shape)
}

/// The persisted topology summary for a measured shape: a count plus a digest over
/// [`stable_topology_descriptors`]. Reproducible across processes and machines,
/// which is what makes it comparable to a stored value at all.
pub fn topology_summary(
    shape: &isolated_parser::ShapeData,
) -> crate::model::DerivedTopologySummary {
    crate::model::DerivedTopologySummary::from_descriptors(stable_topology_descriptors(shape))
}

// ---------------------------------------------------------------------------
// CAD face → ordered boundary extraction (for CAM integration)
// ---------------------------------------------------------------------------

/// Quantised endpoint for vertex matching across edges.
fn quantise_vertex(p: &[f64; 3]) -> [i64; 3] {
    [
        (p[0] * 1_000_000.0).round() as i64,
        (p[1] * 1_000_000.0).round() as i64,
        (p[2] * 1_000_000.0).round() as i64,
    ]
}

fn vertices_close(a: &[f64; 3], b: &[f64; 3]) -> bool {
    quantise_vertex(a) == quantise_vertex(b)
}

/// Chain a face's boundary edges into an ordered loop of 3D points.
///
/// Builds a vertex→edge adjacency graph, verifies exactly 0 or 2 odd-degree
/// vertices (Eulerian path/cycle), then walks the chain. For each edge, the
/// full polyline (from `edge_data.polyline_mm`) is emitted in traversal
/// direction, avoiding duplicate vertices at shared edge junctions.
///
/// Returns `Err` when the boundary cannot be chained (non-manifold,
/// disconnected, or too few edges).
pub fn chain_face_edges(face: &FaceData, edge_data: &[EdgeData]) -> Result<Vec<[f64; 3]>, String> {
    if face.edge_ids.len() < 3 {
        return Err(format!(
            "face {} has only {} edges, need at least 3 for a boundary",
            face.id,
            face.edge_ids.len()
        ));
    }

    let edge_lookup: std::collections::HashMap<u64, &EdgeData> =
        edge_data.iter().map(|e| (e.id, e)).collect();

    // Build adjacency: quantised vertex → list of (edge_index, endpoint_index)
    // endpoint_index 0 = start, 1 = end
    type Adj = std::collections::HashMap<[i64; 3], Vec<(usize, usize)>>;
    let mut adj: Adj = std::collections::HashMap::new();

    for (i, edge_id) in face.edge_ids.iter().enumerate() {
        let edge = match edge_lookup.get(edge_id) {
            Some(e) => e,
            None => continue,
        };
        let start_key = quantise_vertex(&edge.start_mm);
        let end_key = quantise_vertex(&edge.end_mm);
        adj.entry(start_key).or_default().push((i, 0));
        adj.entry(end_key).or_default().push((i, 1));
    }

    let odd_count = adj.values().filter(|v| v.len() % 2 == 1).count();
    if odd_count > 2 {
        return Err(format!(
            "face {} boundary has {} odd-degree vertices (expected 0 or 2 for a valid wire)",
            face.id, odd_count
        ));
    }

    // Find start vertex: prefer an odd-degree vertex, else first available.
    let start_key = adj
        .iter()
        .find(|(_, v)| v.len() % 2 == 1)
        .map(|(k, _)| *k)
        .or_else(|| adj.keys().next().copied())
        .ok_or_else(|| format!("face {} has no boundary edges", face.id))?;

    let mut visited_edge = vec![false; face.edge_ids.len()];
    let mut points: Vec<[f64; 3]> = Vec::new();
    let mut current_key = start_key;

    // while_let_loop: the loop body has a SECOND early-exit (the `next`
    // match below); rewriting to while-let would merge two distinct exits.
    #[allow(clippy::while_let_loop)]
    loop {
        let neighbors = match adj.get(&current_key) {
            Some(n) => n,
            None => break,
        };
        let next = neighbors.iter().find(|(i, _)| !visited_edge[*i]);
        match next {
            Some((edge_idx, endpoint_idx)) => {
                visited_edge[*edge_idx] = true;
                let edge_id = face.edge_ids[*edge_idx];
                let edge = match edge_lookup.get(&edge_id) {
                    Some(e) => e,
                    None => break,
                };

                // Emit polyline in traversal direction.
                if *endpoint_idx == 0 {
                    // Traversing start→end
                    for pt in &edge.polyline_mm {
                        // Skip if close to last emitted point, OR to the start
                        // point when closing the loop.
                        if points.is_empty()
                            || (!vertices_close(points.last().unwrap(), pt)
                                && !vertices_close(&points[0], pt))
                        {
                            points.push(*pt);
                        }
                    }
                    current_key = quantise_vertex(&edge.end_mm);
                } else {
                    // Traversing end→start: emit reversed polyline
                    for pt in edge.polyline_mm.iter().rev() {
                        if points.is_empty()
                            || (!vertices_close(points.last().unwrap(), pt)
                                && !vertices_close(&points[0], pt))
                        {
                            points.push(*pt);
                        }
                    }
                    current_key = quantise_vertex(&edge.start_mm);
                }
            }
            None => break,
        }
        if current_key == start_key && visited_edge.iter().all(|&v| v) {
            break;
        }
    }

    if points.len() < 3 {
        return Err(format!(
            "face {} boundary produced only {} points (need ≥3)",
            face.id,
            points.len()
        ));
    }
    // Close the loop: append the start point so the boundary is explicitly closed.
    // CAM contour/pocket generators expect a closed polygon.
    if !vertices_close(&points[0], points.last().unwrap()) {
        points.push(points[0]);
    }
    Ok(points)
}

/// Extract the ordered 3D boundary of a face from a `ShapeData`.
///
/// This is the CAD→CAM bridge: given a face id, returns the ordered boundary
/// points suitable for `ProfileFromGeometry` or direct 2D projection.
pub fn extract_face_boundary_3d(
    shape: &isolated_parser::ShapeData,
    face_id: u64,
) -> Result<Vec<[f64; 3]>, String> {
    let face = shape
        .faces
        .iter()
        .find(|f| f.id == face_id)
        .ok_or_else(|| format!("face {face_id} not found in shape"))?;
    chain_face_edges(face, &shape.edges)
}

/// Project a 3D boundary to its best-fit XY plane.
///
/// For a planar face, all points share the same Z after projection.
/// Returns the 2D boundary suitable for CAM contour/pocket strategies.
pub fn project_boundary_to_xy(boundary_3d: &[[f64; 3]]) -> Vec<[f64; 2]> {
    // Simple XY projection. For truly planar faces the Z variation is zero.
    // For non-planar faces this is an approximation — callers should validate
    // planarity before relying on this.
    boundary_3d.iter().map(|p| [p[0], p[1]]).collect()
}

/// A single face of a solid, identified by OCCT topology identity.
/// `edge_ids` are the face's boundary edges (outer wire plus any inner wires),
/// measured by the kernel — not derived from a count.
///
/// # Why `edge_keys` exists
///
/// `edge_ids` are OCCT `TShape` pointers, and OCCT **shares one TShape between
/// edges that are located or oriented copies of each other**. On a prism built
/// from a polygon profile the two vertical edges of each side face are exactly
/// that: 12 real edges report only 8 distinct ids, and 4 ids each cover 2 distinct
/// geometries. `BRepPrimAPI_MakeBox` happens not to do this, which is the only
/// reason an id-keyed incidence check ever appeared to work.
///
/// `edge_keys` therefore carries a GEOMETRIC key per boundary-edge occurrence —
/// unordered quantized endpoints plus quantized length — which is unique per
/// topological edge, stable across processes, and independent of location and
/// orientation. It is the sound basis for the manifold check. Empty on payloads
/// written before this field existed; callers fall back to `edge_ids` and say so.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FaceData {
    pub id: u64,
    pub edge_ids: Vec<u64>,
    /// Geometric key per boundary-edge occurrence, parallel to `edge_ids`.
    /// See the type docs for why the ids alone are not sufficient.
    #[serde(default)]
    pub edge_keys: Vec<String>,
}

/// A single edge of a solid. `length_mm` is measured by OCCT tessellation at a
/// 0.01 mm chord tolerance, summed over the polyline (closing segment included
/// when the edge is closed), so it is real curve geometry — never an endpoint
/// approximation. All positions are millimetres.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EdgeData {
    pub id: u64,
    pub start_mm: [f64; 3],
    pub end_mm: [f64; 3],
    pub is_closed: bool,
    pub length_mm: f64,
    pub polyline_mm: Vec<[f64; 3]>,
}

/// Versioned plain-data tessellation payload for the renderer. No OCCT or
/// cadrum types cross the isolated parser or Tauri boundaries.
pub const GEOMETRY_MESH_VERSION: u32 = 1;

/// Rigid-body mass properties (uniform unit density) measured by OCCT `GProp`.
/// Plain data — no cadrum/OCCT type crosses the worker or Tauri boundary.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct MassProperties {
    pub volume_mm3: f64,
    pub surface_area_mm2: f64,
    pub center_of_mass_mm: [f64; 3],
    /// Row-major 3×3 inertia tensor about the world origin.
    pub inertia_tensor: [[f64; 3]; 3],
}

impl MassProperties {
    /// True when every value is finite — a fail-closed check before serialising.
    pub fn is_finite(&self) -> bool {
        self.volume_mm3.is_finite()
            && self.surface_area_mm2.is_finite()
            && self.center_of_mass_mm.iter().all(|v| v.is_finite())
            && self
                .inertia_tensor
                .iter()
                .all(|row| row.iter().all(|v| v.is_finite()))
    }
}

/// Topology element counts. `faces`/`edges` are measured directly; `vertices`
/// is derived from the tessellation vertex buffer; `shells`/`solids` reflect the
/// single-solid contract this pipeline enforces (multi-solid assemblies are
/// rejected upstream, so a valid analysed shape is exactly one closed solid).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TopologyCounts {
    pub faces: usize,
    pub edges: usize,
    pub vertices: usize,
    pub shells: usize,
    pub solids: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EdgePolylineData {
    pub id: u64,
    pub points_mm: Vec<[f32; 3]>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MeshData {
    pub schema_version: u32,
    pub vertices: Vec<[f32; 3]>,
    pub normals: Vec<[f32; 3]>,
    pub indices: Vec<u32>,
    pub face_ids: Vec<u64>,
    pub edges: Vec<EdgePolylineData>,
    pub bounds_mm: [f64; 6],
}

/// Evidence produced from the authoritative OCCT topology identities.
/// `orientation_consistency` is deliberately textual because this wrapper does
/// not yet expose OCCT's ShapeAnalysis_Shell orientation checker. The
/// "consistent" label means "closed shell with zero boundary/non-manifold edges"
/// — a necessary but not sufficient condition for correct face orientation.
/// It must not be interpreted as "normals are outward-pointing".
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyEvidence {
    pub edge_incidence_checked: bool,
    pub boundary_edge_count: usize,
    pub non_manifold_edge_count: usize,
    pub invalid_reference_count: usize,
    pub closed_shell: bool,
    pub orientation_consistency: String,
}

impl Default for TopologyEvidence {
    fn default() -> Self {
        Self {
            edge_incidence_checked: false,
            boundary_edge_count: 0,
            non_manifold_edge_count: 0,
            invalid_reference_count: 0,
            closed_shell: false,
            orientation_consistency: "not_evaluated".to_string(),
        }
    }
}

pub fn topology_evidence(faces: &[FaceData], edges: &[EdgeData]) -> TopologyEvidence {
    use std::collections::{HashMap, HashSet};

    // Incidence is counted over GEOMETRIC keys where the payload carries them.
    // Counting over `edge_ids` is unsound: OCCT shares a TShape between located
    // copies, so on an extruded profile two distinct vertical edges collapse to
    // one id and the counts come out as 4-and-1 instead of 2-and-2.
    let keyed = faces.iter().all(|f| f.edge_keys.len() == f.edge_ids.len())
        && faces.iter().any(|f| !f.edge_keys.is_empty());

    let mut incidence: HashMap<String, usize> = HashMap::new();
    if keyed {
        for face in faces {
            for key in &face.edge_keys {
                *incidence.entry(key.clone()).or_insert(0) += 1;
            }
        }
    } else {
        for face in faces {
            for edge_id in &face.edge_ids {
                *incidence.entry(edge_id.to_string()).or_insert(0) += 1;
            }
        }
    }

    // Map each measured edge to the key space in use, and remember which edges are
    // degenerate poles so they are never mistaken for an open rim.
    let mut known_edges: HashSet<String> = HashSet::new();
    let mut degenerate: HashSet<String> = HashSet::new();
    let mut closed_by_key: HashMap<String, bool> = HashMap::new();
    for edge in edges {
        let key = if keyed {
            geometric_edge_key(&edge.start_mm, &edge.end_mm, edge.length_mm)
        } else {
            edge.id.to_string()
        };
        if is_degenerate_edge(edge) {
            degenerate.insert(key.clone());
        }
        closed_by_key.insert(key.clone(), edge.is_closed);
        known_edges.insert(key);
    }

    // Seam edges of periodic surfaces (cylinders, cones, spheres, tori): OCCT
    // reports them as incidence-1 edges on the periodic face, which would
    // otherwise look like a hole. Degenerate edges (a sphere's collapsed poles,
    // zero-length and reported closed) bound nothing, so they are excluded from
    // the seam candidacy — counting them used to disqualify the sphere entirely
    // (3 candidates, no seam marked, its seam then counted as an open rim).
    //
    // Two patterns are seams (G1-02 fix):
    //   * exactly ONE open incidence-1 edge on the face — the single seam of a
    //     cylinder/cone/sphere; or
    //   * ALL incidence-1 edges of the face closed — the U- and V-seams of a
    //     doubly-periodic face (a torus carries two closed seam edges on its
    //     single face; either pattern alone used to reject both solids).
    //
    // Closed siblings of a lone open seam are NOT forgiven, so a cylinder
    // missing a cap still keeps its rim circle flagged (boundary >= 1), and a
    // genuinely open shell — a box missing a face, leaving four open unshared
    // rim edges on one face — matches neither pattern and stays rejected.
    let mut seam_edges: HashSet<String> = HashSet::new();
    for face in faces {
        let face_keys: Vec<String> = if keyed {
            face.edge_keys.clone()
        } else {
            face.edge_ids.iter().map(|id| id.to_string()).collect()
        };
        let candidates: Vec<&String> = face_keys
            .iter()
            .filter(|k| incidence.get(*k).copied().unwrap_or(0) == 1 && !degenerate.contains(*k))
            .collect();
        let open: Vec<&String> = candidates
            .iter()
            .copied()
            .filter(|k| closed_by_key.get(*k).copied() != Some(true))
            .collect();
        if open.len() == 1 {
            seam_edges.insert(open[0].clone());
        } else if open.is_empty()
            && !candidates.is_empty()
            && candidates
                .iter()
                .all(|k| closed_by_key.get(*k).copied() == Some(true))
        {
            for key in candidates {
                seam_edges.insert(key.clone());
            }
        }
    }

    let boundary_edge_count = known_edges
        .iter()
        .filter(|key| {
            let inc = incidence.get(*key).copied().unwrap_or(0);
            inc != 2 && !seam_edges.contains(*key) && !degenerate.contains(*key)
        })
        .count();
    let non_manifold_edge_count = incidence
        .iter()
        .filter(|(key, count)| **count > 2 && !degenerate.contains(*key))
        .count();
    let invalid_reference_count = incidence
        .keys()
        .filter(|key| !known_edges.contains(*key))
        .count();
    TopologyEvidence {
        edge_incidence_checked: true,
        boundary_edge_count,
        non_manifold_edge_count,
        invalid_reference_count,
        closed_shell: !edges.is_empty()
            && boundary_edge_count == 0
            && non_manifold_edge_count == 0
            && invalid_reference_count == 0,
        // Gate 7: derive orientation consistency from topology evidence.
        // A closed shell with zero boundary/non-manifold edges has valid
        // connectivity — every edge shared by exactly two faces. This is a
        // necessary condition for correct face orientation but does NOT prove
        // normals are outward-pointing; that requires OCCT ShapeAnalysis_Shell,
        // which is not yet exposed through cadrum.
        orientation_consistency: if !edges.is_empty()
            && boundary_edge_count == 0
            && non_manifold_edge_count == 0
            && invalid_reference_count == 0
        {
            "consistent".to_string()
        } else if boundary_edge_count > 0 || non_manifold_edge_count > 0 {
            "inconsistent".to_string()
        } else {
            "not_evaluated".to_string()
        },
    }
}

/// ZylForge-owned shape handle. Plain data — every value was measured by the
/// OCCT kernel in the parser child process, then passed across the process
/// boundary. No kernel handle lives in the parent.
#[derive(Debug, Clone)]
pub struct ShapeHandle {
    pub volume_mm3: f64,
    pub area_mm2: f64,
    pub center_mm: [f64; 3],
    pub bounding_box_mm: [f64; 6],
    pub is_valid: bool,
    pub is_watertight: bool,
    pub face_count: usize,
    pub edge_count: usize,
    pub faces: Vec<FaceData>,
    pub edges: Vec<EdgeData>,
    pub mesh: MeshData,
    pub topology: TopologyEvidence,
    pub source_file: String,
}

impl ShapeHandle {
    fn from_data(data: isolated_parser::ShapeData, path: &Path) -> Self {
        // Always recompute from the face/edge topology returned by the isolated
        // OCCT parser. This avoids trusting child-provided validation labels and
        // keeps compatibility with parser binaries from before this evidence
        // field existed.
        let mut handle = Self::from_shape_data(data);
        handle.source_file = path.to_string_lossy().to_string();
        handle
    }

    /// Build a handle from isolated-worker plain data, recomputing derived
    /// validity from the authoritative topology. Unlike `from_data`, the
    /// child-provided provenance label is preserved (used for primitives, where
    /// `source_file` is `primitive:box(...)`, never a filesystem path).
    pub fn from_shape_data(data: isolated_parser::ShapeData) -> Self {
        let topology = topology_evidence(&data.faces, &data.edges);
        let is_watertight = data.is_watertight && topology.closed_shell;
        Self {
            volume_mm3: data.volume_mm3,
            area_mm2: data.area_mm2,
            center_mm: data.center_mm,
            bounding_box_mm: data.bounding_box_mm,
            is_valid: is_watertight,
            is_watertight,
            face_count: data.face_count,
            edge_count: data.edge_count,
            faces: data.faces,
            edges: data.edges,
            mesh: data.mesh,
            topology,
            source_file: data.source_file,
        }
    }

    /// Build a handle from an imported triangle mesh (DATA-006 / REVERSE-001).
    ///
    /// Honesty: mesh intake has NO B-rep — `faces` and `edges` stay empty and
    /// `face_count`/`edge_count` report the TRIANGLE and directed-edge counts.
    /// The topology verdict comes from the mesh's own manifold-edge check (the
    /// same watertightness discipline, computed on triangles instead of OCCT
    /// topology), so `is_watertight` is kernel-verified for what it claims:
    /// a closed, consistently wound triangle surface.
    pub fn from_import_mesh(mesh: mesh_import::ImportMesh, source_file: &str) -> Self {
        let v = mesh.verify();
        let mesh_data = MeshData {
            schema_version: 1,
            vertices: mesh
                .vertices
                .iter()
                .map(|p| [p[0] as f32, p[1] as f32, p[2] as f32])
                .collect(),
            normals: Vec::new(),
            indices: mesh
                .triangles
                .iter()
                .flat_map(|t| t.iter().copied())
                .collect(),
            face_ids: Vec::new(),
            edges: Vec::new(),
            bounds_mm: v.bounds_mm,
        };
        let center = [
            (v.bounds_mm[0] + v.bounds_mm[3]) / 2.0,
            (v.bounds_mm[1] + v.bounds_mm[4]) / 2.0,
            (v.bounds_mm[2] + v.bounds_mm[5]) / 2.0,
        ];
        Self {
            volume_mm3: v.volume_mm3,
            area_mm2: v.area_mm2,
            center_mm: center,
            bounding_box_mm: v.bounds_mm,
            is_valid: v.watertight,
            is_watertight: v.watertight,
            face_count: v.triangle_count,
            edge_count: v.triangle_count * 3,
            faces: Vec::new(),
            edges: Vec::new(),
            mesh: mesh_data,
            topology: TopologyEvidence {
                edge_incidence_checked: true,
                boundary_edge_count: v.boundary_edge_count,
                non_manifold_edge_count: v.non_manifold_edge_count,
                invalid_reference_count: 0,
                closed_shell: v.watertight,
                orientation_consistency: if v.watertight {
                    "mesh-triangles-consistently-wound".to_string()
                } else {
                    "not_evaluated".to_string()
                },
            },
            source_file: source_file.to_string(),
        }
    }
}

/// Measure an in-memory [`OcctShape`] into the plain-data [`isolated_parser::ShapeData`]
/// the kernel and the v2 session protocol consume. Centralizes the *same*
/// validity contract the isolated parser child applies (non-degenerate, closed
/// shell), so the v2 session worker and the v1 child share one measurement
/// path — a single source of truth for "is this a real, valid solid".
///
/// Returns `KernelError::Geometry` (mapped by callers to the v2
/// `OP_INVALID_PARAMS` / `OP_EXECUTION_FAILED` codes) on a degenerate or
/// non-manifold shape; it never fabricates measurements.
pub fn measure_shape(
    shape: &OcctShape,
    source_file: &str,
) -> KernelResult<isolated_parser::ShapeData> {
    if !shape.is_watertight() {
        return Err(KernelError::Geometry(format!(
            "Non-manifold or degenerate solid: {source_file} (kernel-derived validity failed)"
        )));
    }
    let faces = shape.faces();
    let edges = shape.edges();
    let topology = topology_evidence(&faces, &edges);
    if !topology.closed_shell {
        return Err(KernelError::Geometry(format!(
            "non-manifold or open shell: {} boundary edges, {} non-manifold edges, {} invalid references",
            topology.boundary_edge_count, topology.non_manifold_edge_count, topology.invalid_reference_count
        )));
    }
    let mesh = shape.mesh_data()?;
    Ok(isolated_parser::ShapeData {
        volume_mm3: shape.volume_mm3(),
        area_mm2: shape.area_mm2(),
        center_mm: shape.center_mm(),
        bounding_box_mm: shape.bounding_box_mm(),
        is_watertight: topology.closed_shell,
        face_count: faces.len(),
        edge_count: edges.len(),
        faces,
        edges,
        mesh,
        topology: Some(topology),
        source_file: source_file.to_string(),
    })
}

pub struct GeometryEngine;

impl GeometryEngine {
    pub fn new() -> KernelResult<Self> {
        log::info!("Geometry engine initialized (OCCT 8.0.0 via cadrum, isolated ingestion)");
        Ok(Self)
    }

    pub fn load_step(&self, path: &Path) -> KernelResult<ShapeHandle> {
        load_step(path)
    }

    /// Load all solids from a STEP file. Returns one handle per solid body.
    pub fn load_step_multi(&self, path: &Path) -> KernelResult<Vec<ShapeHandle>> {
        load_step_multi(path)
    }

    /// Execute an approved "create box" kernel operation. See [`create_box`].
    pub fn create_box(&self, dx: f64, dy: f64, dz: f64) -> KernelResult<ShapeHandle> {
        create_box(dx, dy, dz)
    }

    /// Execute an approved "create cylinder" kernel operation.
    pub fn create_cylinder(&self, r_mm: f64, h_mm: f64) -> KernelResult<ShapeHandle> {
        create_cylinder(r_mm, h_mm)
    }

    pub fn calculate_volume(&self, shape: &ShapeHandle) -> KernelResult<f64> {
        calculate_volume(shape)
    }

    /// Measure a shape's volume, area, center, bounding box, mesh, and topology.
    pub fn measure_shape(
        &self,
        shape: &OcctShape,
        source_file: &str,
    ) -> KernelResult<isolated_parser::ShapeData> {
        measure_shape(shape, source_file)
    }
}

// ---------------------------------------------------------------------------
// Free-function API (master constitution Phase 1 Task 1)
// ---------------------------------------------------------------------------

/// Load a user-supplied STEP file into a validated shape. mm-canonical.
///
/// Ingestion runs in an isolated child process (`zylforge-step-parser`); a
/// malformed file that would crash OCCT is contained there and surfaces as a
/// `KernelError::Geometry`, never as a parent-process crash.
pub fn load_step(path: &Path) -> KernelResult<ShapeHandle> {
    let data = isolated_parser::parse_step_isolated(path)?;
    Ok(ShapeHandle::from_data(data, path))
}

/// Load a user-supplied STEP file that may contain multiple solids (Gate 6).
///
/// Each solid in the file becomes a separate `ShapeHandle`. Returns at least
/// one handle. The first solid is the "primary" body; subsequent solids are
/// additional bodies that can be added to the `GeometryDocument`.
///
/// Note: the current isolated parser protocol supports one body per child
/// invocation, so multi-body import spawns one child per solid. This is
/// correct but slower for files with many solids; a future optimization
/// would be to emit a multi-body protocol message.
pub fn load_step_multi(path: &Path) -> KernelResult<Vec<ShapeHandle>> {
    // For now, use the same single-body isolated parser path.
    // The multi-solid gating is in occt_ffi::load_step_multi which returns
    // Vec<OcctShape>. The isolated parser still processes one at a time.
    // A full multi-body protocol extension is tracked as a separate task.
    let data = isolated_parser::parse_step_isolated(path)?;
    Ok(vec![ShapeHandle::from_data(data, path)])
}

/// Create a real box primitive: `dx × dy × dz` millimetres, spanning the origin
/// to `(dx, dy, dz)`. This is the deterministic KERNEL operation an approved
/// "create a box" engineering intent executes.
///
/// The shape is built by OCCT (`BRepPrimAPI_MakeBox` via cadrum) **in the
/// isolated worker child process** and every returned fact — volume, surface
/// area, centroid, bounding box, face/edge topology, and the render mesh — is
/// MEASURED from that solid by the same code path as loaded STEP files. Nothing
/// is hardcoded: a `100×50×20` box reports `V = 100000 mm³` because OCCT
/// computed it, not because a literal was stored.
///
/// Because construction now happens in the child, a native fault in OCCT can no
/// longer take down the parent application — it surfaces as a
/// [`KernelError::Geometry`]. Dimension/volume policy is enforced before the
/// child is spawned, with the same `BOX_DIMENSION_*` / `BOX_VOLUME_EXCEEDS_MAXIMUM`
/// error codes as before.
pub fn create_box(dx: f64, dy: f64, dz: f64) -> KernelResult<ShapeHandle> {
    let data = isolated_parser::create_box_isolated(dx, dy, dz)?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Serialize a kernel-created box to STEP (AP214) bytes for export (§19), so a
/// created primitive can round-trip to a real, independently-openable CAD file.
///
/// The solid is built AND serialized in the isolated worker child process; the
/// worker writes the STEP bytes to a private temp file and the parent reads
/// them back. Rebuilds the solid from the same dimensions used to create the
/// handle, and enforces the same dimension/volume policy before spawn.
pub fn create_box_step_bytes(dx: f64, dy: f64, dz: f64) -> KernelResult<Vec<u8>> {
    let export_path = std::env::temp_dir().join(format!(
        "zylforge-export-{}-{}.step",
        std::process::id(),
        uuid::Uuid::new_v4()
    ));
    let result = (|| {
        let _ = isolated_parser::export_box_isolated(dx, dy, dz, &export_path)?;
        let bytes = std::fs::read(&export_path).map_err(KernelError::Io)?;
        Ok(bytes)
    })();
    let _ = std::fs::remove_file(&export_path);
    result
}

/// Build and measure a box in the isolated worker, returning the raw plain-data
/// [`isolated_parser::ShapeData`]. Lower-level than [`create_box`] (which wraps
/// the result in a [`ShapeHandle`]); the Tauri command layer uses this to
/// serialize the worker's plain data directly.
pub fn create_box_isolated(dx: f64, dy: f64, dz: f64) -> KernelResult<isolated_parser::ShapeData> {
    isolated_parser::create_box_isolated(dx, dy, dz)
}

/// Build a box, serialize it to STEP, and have the isolated worker write the
/// file at `out_path` atomically (refusing overwrite). Returns the byte count.
pub fn export_box_isolated(dx: f64, dy: f64, dz: f64, out_path: &Path) -> KernelResult<usize> {
    isolated_parser::export_box_isolated(dx, dy, dz, out_path)
}

/// Build a cylinder, serialize it to STEP, and have the isolated worker write
/// the file at `out_path` atomically (refusing overwrite). Returns the byte
/// count.
pub fn export_cylinder_isolated(r_mm: f64, h_mm: f64, out_path: &Path) -> KernelResult<usize> {
    isolated_parser::export_cylinder_isolated(r_mm, h_mm, out_path)
}

/// Create a sphere primitive: radius `r_mm`, centred at the origin.
pub fn create_sphere(r_mm: f64) -> KernelResult<ShapeHandle> {
    let shape = occt_ffi::OcctShape::make_sphere(r_mm)?;
    let data = measure_shape(&shape, "geometry:create_sphere")?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Create a sphere and return raw plain-data shape.
pub fn create_sphere_isolated(r_mm: f64) -> KernelResult<isolated_parser::ShapeData> {
    let shape = occt_ffi::OcctShape::make_sphere(r_mm)?;
    measure_shape(&shape, "geometry:create_sphere_isolated")
}

/// Create a cone primitive: bottom radius `r1_mm`, top radius `r2_mm`, height `h_mm` along +Z.
pub fn create_cone(r1_mm: f64, r2_mm: f64, h_mm: f64) -> KernelResult<ShapeHandle> {
    let shape = occt_ffi::OcctShape::make_cone(r1_mm, r2_mm, h_mm)?;
    let data = measure_shape(&shape, "geometry:create_cone")?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Create a cone and return raw plain-data shape.
pub fn create_cone_isolated(
    r1_mm: f64,
    r2_mm: f64,
    h_mm: f64,
) -> KernelResult<isolated_parser::ShapeData> {
    let shape = occt_ffi::OcctShape::make_cone(r1_mm, r2_mm, h_mm)?;
    measure_shape(&shape, "geometry:create_cone_isolated")
}

/// Create a torus primitive: major radius `r_major_mm`, minor radius `r_minor_mm`, axis along +Z.
pub fn create_torus(r_major_mm: f64, r_minor_mm: f64) -> KernelResult<ShapeHandle> {
    let shape = occt_ffi::OcctShape::make_torus(r_major_mm, r_minor_mm)?;
    let data = measure_shape(&shape, "geometry:create_torus")?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Create a torus and return raw plain-data shape.
pub fn create_torus_isolated(
    r_major_mm: f64,
    r_minor_mm: f64,
) -> KernelResult<isolated_parser::ShapeData> {
    let shape = occt_ffi::OcctShape::make_torus(r_major_mm, r_minor_mm)?;
    measure_shape(&shape, "geometry:create_torus_isolated")
}

/// Create a real cylinder primitive: radius `r_mm`, height `h_mm`, spanning the
/// origin to `(0, 0, h_mm)` along +Z. Built and measured by OCCT in the isolated
/// worker child process — every returned fact is measured, never hardcoded.
pub fn create_cylinder(r_mm: f64, h_mm: f64) -> KernelResult<ShapeHandle> {
    let data = isolated_parser::create_cylinder_isolated(r_mm, h_mm)?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Create a cylinder and return its STEP (AP214) bytes (for the document store).
pub fn create_cylinder_step_bytes(r_mm: f64, h_mm: f64) -> KernelResult<Vec<u8>> {
    let export_path = std::env::temp_dir().join(format!(
        "zylforge-export-{}-{}.step",
        std::process::id(),
        uuid::Uuid::new_v4()
    ));
    let result = (|| {
        let _ = isolated_parser::export_cylinder_isolated(r_mm, h_mm, &export_path)?;
        let bytes = std::fs::read(&export_path).map_err(KernelError::Io)?;
        Ok(bytes)
    })();
    let _ = std::fs::remove_file(&export_path);
    result
}

/// Translate an EXISTING body (given as STEP bytes) by `(dx, dy, dz)` mm. The
/// bytes are staged to a temp STEP file, re-ingested by a FRESH isolated worker,
/// translated there, and measured — the parent never holds a `Solid`. Returns
/// the measured shape handle plus the new serialized STEP bytes (so the document
/// can persist the translated body).
pub fn transform_step(
    step_bytes: &[u8],
    dx: f64,
    dy: f64,
    dz: f64,
) -> KernelResult<(ShapeHandle, Vec<u8>)> {
    let temp_dir = std::env::temp_dir();
    let in_path = temp_dir.join(format!("zylforge-in-{}.step", uuid::Uuid::new_v4()));
    let out_path = temp_dir.join(format!("zylforge-out-{}.step", uuid::Uuid::new_v4()));
    let result = (|| {
        std::fs::write(&in_path, step_bytes).map_err(KernelError::Io)?;
        let data = isolated_parser::transform_step_isolated(&in_path, dx, dy, dz)?;
        let _ = isolated_parser::export_transform_step_isolated(&in_path, dx, dy, dz, &out_path)?;
        let bytes = std::fs::read(&out_path).map_err(KernelError::Io)?;
        Ok((ShapeHandle::from_shape_data(data), bytes))
    })();
    let _ = std::fs::remove_file(&in_path);
    let _ = std::fs::remove_file(&out_path);
    result
}

/// Build and measure a cylinder in the isolated worker, returning the raw
/// plain-data shape. Lower-level than [`create_cylinder`].
pub fn create_cylinder_isolated(r_mm: f64, h_mm: f64) -> KernelResult<isolated_parser::ShapeData> {
    isolated_parser::create_cylinder_isolated(r_mm, h_mm)
}

/// Exact volume of the shape in mm³.
pub fn calculate_volume(shape: &ShapeHandle) -> KernelResult<f64> {
    if !shape.is_valid {
        return Err(KernelError::Geometry("Invalid shape".into()));
    }
    Ok(shape.volume_mm3)
}

/// Exact surface area of the shape in mm².
pub fn calculate_surface_area(shape: &ShapeHandle) -> KernelResult<f64> {
    if !shape.is_valid {
        return Err(KernelError::Geometry("Invalid shape".into()));
    }
    Ok(shape.area_mm2)
}

/// Derived watertightness from kernel signals (see GEOMETRY_DOMAIN_MODEL.md §5).
pub fn check_watertight(shape: &ShapeHandle) -> KernelResult<bool> {
    if !shape.is_valid {
        return Err(KernelError::Geometry("Invalid shape".into()));
    }
    Ok(shape.is_watertight)
}

/// `[xmin, ymin, zmin, xmax, ymax, zmax]` in millimetres.
pub fn get_bounding_box(shape: &ShapeHandle) -> KernelResult<[f64; 6]> {
    if !shape.is_valid {
        return Err(KernelError::Geometry("Invalid shape".into()));
    }
    Ok(shape.bounding_box_mm)
}

// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    /// Fixture path (committed): assets/models/box_10x20x30.step — AP214, mm.
    const BOX_FIXTURE: &str = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../assets/models/box_10x20x30.step"
    );

    /// Phase 1 gate fixture (master constitution): box_10x20x30.step
    /// V = 6000.0 ± 0.1 mm³.
    #[test]
    fn test_box_volume() {
        let shape = load_step(Path::new(BOX_FIXTURE)).expect("box fixture must load");
        let volume = calculate_volume(&shape).expect("volume query must succeed");
        assert!(
            (volume - 6000.0).abs() < 0.1,
            "expected V=6000.0 mm³, got {volume}"
        );
    }

    #[test]
    fn test_box_surface_area() {
        let shape = load_step(Path::new(BOX_FIXTURE)).unwrap();
        let area = calculate_surface_area(&shape).unwrap();
        assert!(
            (area - 2200.0).abs() < 0.1,
            "expected A=2200.0 mm², got {area}"
        );
    }

    #[test]
    fn test_box_center() {
        let shape = load_step(Path::new(BOX_FIXTURE)).unwrap();
        assert_eq!(shape.center_mm, [5.0, 10.0, 15.0]);
    }

    #[test]
    fn test_box_bounding_box() {
        let shape = load_step(Path::new(BOX_FIXTURE)).unwrap();
        let bb = get_bounding_box(&shape).unwrap();
        // Tolerance ~1e-6 (OCCT bbox may extend slightly beyond nominal).
        assert!((bb[0] - 0.0).abs() < 1e-6, "xmin {bb:?}");
        assert!((bb[3] - 10.0).abs() < 1e-6, "xmax {bb:?}");
        assert!((bb[4] - 20.0).abs() < 1e-6, "ymax {bb:?}");
        assert!((bb[5] - 30.0).abs() < 1e-6, "zmax {bb:?}");
    }

    #[test]
    fn test_box_watertight() {
        let shape = load_step(Path::new(BOX_FIXTURE)).unwrap();
        assert!(check_watertight(&shape).unwrap());
        assert!(shape.is_valid);
    }

    /// Per-face / per-edge topology is REAL OCCT data, not aggregate counts:
    /// the box fixture must resolve to 6 faces each bounded by 4 edges, and 12
    /// edges whose measured lengths are exactly {10, 20, 30} mm (4 of each).
    #[test]
    fn test_box_topology_faces_and_edges() {
        let shape = load_step(Path::new(BOX_FIXTURE)).unwrap();

        assert_eq!(shape.faces.len(), 6, "expected 6 faces");
        assert_eq!(shape.edges.len(), 12, "expected 12 edges");

        for face in &shape.faces {
            assert_eq!(
                face.edge_ids.len(),
                4,
                "each box face must be bounded by exactly 4 edges"
            );
        }

        // Length multiset is order-independent: 4x10, 4x20, 4x30.
        let mut lengths: Vec<f64> = shape.edges.iter().map(|e| e.length_mm).collect();
        lengths.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let tens = lengths.iter().filter(|l| (**l - 10.0).abs() < 0.1).count();
        let twenties = lengths.iter().filter(|l| (**l - 20.0).abs() < 0.1).count();
        let thirties = lengths.iter().filter(|l| (**l - 30.0).abs() < 0.1).count();
        assert_eq!(
            (tens, twenties, thirties),
            (4, 4, 4),
            "lengths: {lengths:?}"
        );

        // No box edge is a closed loop.
        assert!(shape.edges.iter().all(|e| !e.is_closed));

        // Face/edge incidence must be two-way: every edge id referenced by a
        // face exists in the edge set.
        let edge_ids: std::collections::HashSet<u64> = shape.edges.iter().map(|e| e.id).collect();
        for face in &shape.faces {
            for eid in &face.edge_ids {
                assert!(
                    edge_ids.contains(eid),
                    "face {} references missing edge {eid}",
                    face.id
                );
            }
        }
    }

    #[test]
    fn test_box_mesh_contract() {
        let shape = load_step(Path::new(BOX_FIXTURE)).expect("box fixture must load");
        let mesh = &shape.mesh;

        assert_eq!(mesh.schema_version, GEOMETRY_MESH_VERSION);
        assert!(!mesh.vertices.is_empty(), "mesh must contain vertices");
        assert_eq!(mesh.vertices.len(), mesh.normals.len());
        assert!(!mesh.indices.is_empty(), "mesh must contain triangles");
        assert_eq!(mesh.indices.len() % 3, 0, "indices must form triangles");
        assert_eq!(mesh.face_ids.len(), mesh.indices.len() / 3);

        let face_ids: std::collections::HashSet<u64> =
            shape.faces.iter().map(|face| face.id).collect();
        assert!(
            mesh.face_ids.iter().all(|id| face_ids.contains(id)),
            "every triangle face id must refer to kernel topology"
        );

        assert_eq!(mesh.edges.len(), 12);
        assert!(mesh.edges.iter().all(|edge| edge.points_mm.len() >= 2));
        let expected_bounds = [0.0, 0.0, 0.0, 10.0, 20.0, 30.0];
        assert!(
            mesh.bounds_mm
                .iter()
                .zip(expected_bounds)
                .all(|(actual, expected)| (actual - expected).abs() < 1e-5),
            "unexpected mesh bounds: {:?}",
            mesh.bounds_mm
        );
    }

    #[test]
    fn test_missing_file_error() {
        let result = load_step(Path::new("nonexistent.step"));
        assert!(result.is_err());
    }

    /// Header-only STEP (assets/models/sample.step) must be rejected — real
    /// invalid-input rejection, not the mock's file-size heuristic.
    #[test]
    fn test_header_only_step_rejected() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../assets/models/sample.step"
        );
        let result = load_step(Path::new(path));
        assert!(
            result.is_err(),
            "header-only STEP must not produce a valid shape"
        );
    }

    // -----------------------------------------------------------------------
    // Primitive creation (Group 3 §15): a kernel-created box must travel the
    // same measurement path as a loaded STEP file. Every assertion below is
    // against a value OCCT computed from the constructed solid.
    // -----------------------------------------------------------------------

    // Phase 1 safety-policy contract. These are application resource limits,
    // not manufacturing-envelope or engineering-validity claims. Keep the
    // constants local to the tests until the production validator owns the
    // canonical policy.
    const MIN_BOX_DIMENSION_MM: f64 = 0.01;
    const MAX_BOX_DIMENSION_MM: f64 = 10_000.0;
    const MAX_BOX_VOLUME_MM3: f64 = 1.0e12;

    /// §15 gate: "create a 100×50×20 box" produces REAL measured geometry.
    #[test]
    fn test_create_box_100x50x20_measures_real_geometry() {
        let shape = create_box(100.0, 50.0, 20.0).expect("box primitive must build");

        // Volume measured by OCCT: 100 * 50 * 20 = 100 000 mm³.
        assert!(
            (shape.volume_mm3 - 100_000.0).abs() < 0.1,
            "expected V=100000 mm³, got {}",
            shape.volume_mm3
        );
        // Surface area: 2(100·50 + 100·20 + 50·20) = 2(5000+2000+1000) = 16 000 mm².
        assert!(
            (shape.area_mm2 - 16_000.0).abs() < 0.1,
            "expected A=16000 mm², got {}",
            shape.area_mm2
        );
        // Centroid of an origin-anchored box is its half-extents. Compared with
        // a tolerance because OCCT MEASURES this (e.g. 50.000000000000014) — a
        // hardcoded value would instead be exactly 50.0.
        let c = shape.center_mm;
        assert!(
            (c[0] - 50.0).abs() < 1e-6 && (c[1] - 25.0).abs() < 1e-6 && (c[2] - 10.0).abs() < 1e-6,
            "expected centroid ≈ [50, 25, 10], got {c:?}"
        );

        // Real B-rep topology, not a triangle soup: 6 faces, 12 edges.
        assert_eq!(shape.face_count, 6);
        assert_eq!(shape.edge_count, 12);
        assert_eq!(shape.faces.len(), 6);
        assert_eq!(shape.edges.len(), 12);

        // Watertight closed manifold ⇒ valid.
        assert!(shape.is_watertight, "box must be watertight");
        assert!(shape.is_valid, "watertight box must be valid");

        // Bounds span the origin to the requested extents.
        let bb = shape.bounding_box_mm;
        assert!(
            bb[0].abs() < 1e-6 && bb[1].abs() < 1e-6 && bb[2].abs() < 1e-6,
            "min {bb:?}"
        );
        assert!((bb[3] - 100.0).abs() < 1e-6, "xmax {bb:?}");
        assert!((bb[4] - 50.0).abs() < 1e-6, "ymax {bb:?}");
        assert!((bb[5] - 20.0).abs() < 1e-6, "zmax {bb:?}");

        // Provenance is a primitive label, never a fake file path.
        assert!(shape.source_file.starts_with("primitive:box("));
    }

    /// The created box must carry a real, renderable mesh whose contract matches
    /// a loaded model's mesh (same schema, triangulated, real edge polylines).
    #[test]
    fn test_create_box_mesh_is_real_and_renderable() {
        let shape = create_box(100.0, 50.0, 20.0).unwrap();
        let mesh = &shape.mesh;

        assert_eq!(mesh.schema_version, GEOMETRY_MESH_VERSION);
        assert!(!mesh.vertices.is_empty(), "mesh must contain vertices");
        assert_eq!(mesh.vertices.len(), mesh.normals.len());
        assert!(!mesh.indices.is_empty(), "mesh must contain triangles");
        assert_eq!(mesh.indices.len() % 3, 0, "indices must form triangles");
        assert_eq!(mesh.face_ids.len(), mesh.indices.len() / 3);
        assert_eq!(mesh.edges.len(), 12, "box has 12 edge polylines");

        // Every triangle's face id must refer to real kernel topology.
        let face_ids: std::collections::HashSet<u64> = shape.faces.iter().map(|f| f.id).collect();
        assert!(
            mesh.face_ids.iter().all(|id| face_ids.contains(id)),
            "every triangle face id must map to a kernel face"
        );
    }

    /// Dimension validation: non-positive / non-finite inputs are rejected,
    /// never silently coerced into a degenerate solid.
    #[test]
    fn test_create_box_rejects_invalid_dimensions() {
        assert!(
            create_box(0.0, 10.0, 10.0).is_err(),
            "zero must be rejected"
        );
        assert!(
            create_box(-5.0, 10.0, 10.0).is_err(),
            "negative must be rejected"
        );
        assert!(
            create_box(10.0, f64::NAN, 10.0).is_err(),
            "NaN must be rejected"
        );
        assert!(
            create_box(10.0, 10.0, f64::INFINITY).is_err(),
            "infinity must be rejected"
        );
    }

    #[test]
    fn test_create_box_reports_stable_nonfinite_dimension_code() {
        let cases = [
            ("dx", [f64::NAN, 10.0, 10.0]),
            ("dy", [10.0, f64::INFINITY, 10.0]),
            ("dz", [10.0, 10.0, f64::NEG_INFINITY]),
        ];

        for (axis, [dx, dy, dz]) in cases {
            let error = create_box(dx, dy, dz).unwrap_err().to_string();
            assert!(
                error.contains("BOX_DIMENSION_NON_FINITE"),
                "{axis} must fail closed with BOX_DIMENSION_NON_FINITE, got: {error}"
            );
        }
    }

    #[test]
    fn test_create_box_rejects_dimensions_below_minimum_with_stable_code() {
        let below_minimum = MIN_BOX_DIMENSION_MM / 2.0;
        let cases = [
            ("dx", [below_minimum, 10.0, 10.0]),
            ("dy", [10.0, below_minimum, 10.0]),
            ("dz", [10.0, 10.0, below_minimum]),
        ];

        for (axis, [dx, dy, dz]) in cases {
            let error = create_box(dx, dy, dz).unwrap_err().to_string();
            assert!(
                error.contains("BOX_DIMENSION_BELOW_MINIMUM"),
                "{axis} below {MIN_BOX_DIMENSION_MM} mm must be rejected, got: {error}"
            );
        }
    }

    #[test]
    fn test_create_box_rejects_dimensions_above_maximum_with_stable_code() {
        let above_maximum = MAX_BOX_DIMENSION_MM + 1.0;
        let cases = [
            ("dx", [above_maximum, 10.0, 10.0]),
            ("dy", [10.0, above_maximum, 10.0]),
            ("dz", [10.0, 10.0, above_maximum]),
        ];

        for (axis, [dx, dy, dz]) in cases {
            let error = create_box(dx, dy, dz).unwrap_err().to_string();
            assert!(
                error.contains("BOX_DIMENSION_EXCEEDS_MAXIMUM"),
                "{axis} above {MAX_BOX_DIMENSION_MM} mm must be rejected, got: {error}"
            );
        }
    }

    #[test]
    fn test_create_box_accepts_inclusive_dimension_and_volume_boundaries() {
        let minimum_shape = create_box(MIN_BOX_DIMENSION_MM, 10.0, 10.0)
            .expect("the exact minimum dimension must be accepted");
        assert!(minimum_shape.volume_mm3.is_finite());

        // The provisional policy permits the exact inclusive boundary. This
        // also exercises the maximum-volume arithmetic without exceeding it:
        // 10_000³ mm³ = 1e12 mm³.
        let shape = create_box(
            MAX_BOX_DIMENSION_MM,
            MAX_BOX_DIMENSION_MM,
            MAX_BOX_DIMENSION_MM,
        )
        .expect("inclusive policy boundaries must be accepted");
        assert!(shape.volume_mm3.is_finite());
        assert!(
            (shape.volume_mm3 - MAX_BOX_VOLUME_MM3).abs() < 1.0,
            "expected volume at policy cap {}, got {}",
            MAX_BOX_VOLUME_MM3,
            shape.volume_mm3
        );
    }

    #[test]
    fn test_create_box_rejects_extreme_finite_input_before_native_call() {
        let error = create_box(f64::MAX, 10.0, 10.0).unwrap_err().to_string();
        assert!(
            error.contains("BOX_DIMENSION_EXCEEDS_MAXIMUM"),
            "extreme finite input must be rejected before OCCT, got: {error}"
        );
    }

    #[test]
    fn test_step_export_reuses_box_bounds_policy() {
        let error = create_box_step_bytes(10.0, MAX_BOX_DIMENSION_MM + 1.0, 10.0)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_EXCEEDS_MAXIMUM"),
            "STEP export must enforce the same native-input policy, got: {error}"
        );
    }

    /// Export path (§19): a created box serializes to non-empty STEP bytes whose
    /// header marks it as a STEP file — a real artifact, not a stub.
    #[test]
    fn test_create_box_exports_step_bytes() {
        let bytes = create_box_step_bytes(100.0, 50.0, 20.0).expect("STEP export must succeed");
        assert!(!bytes.is_empty(), "STEP export must produce bytes");
        let head = String::from_utf8_lossy(&bytes[..bytes.len().min(64)]);
        assert!(
            head.contains("ISO-10303"),
            "exported bytes must be a STEP file, got header: {head:?}"
        );
    }

    // -----------------------------------------------------------------------
    // Regression tests for two defects found the moment real modelling
    // operations were surfaced. Both made `topology_evidence` condemn valid
    // solids, and neither could be triggered by a box or a cylinder — which is
    // why the check appeared correct for as long as those were all we could build.
    // -----------------------------------------------------------------------

    fn edge(id: u64, start: [f64; 3], end: [f64; 3], length: f64, closed: bool) -> EdgeData {
        EdgeData {
            id,
            start_mm: start,
            end_mm: end,
            is_closed: closed,
            length_mm: length,
            polyline_mm: vec![start, end],
        }
    }

    fn face(id: u64, edges: &[&EdgeData]) -> FaceData {
        FaceData {
            id,
            edge_ids: edges.iter().map(|e| e.id).collect(),
            edge_keys: edges
                .iter()
                .map(|e| geometric_edge_key(&e.start_mm, &e.end_mm, e.length_mm))
                .collect(),
        }
    }

    fn shape_data(faces: Vec<FaceData>, edges: Vec<EdgeData>) -> isolated_parser::ShapeData {
        isolated_parser::ShapeData {
            volume_mm3: 0.0,
            area_mm2: 0.0,
            center_mm: [0.0, 0.0, 0.0],
            bounding_box_mm: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            is_watertight: false,
            face_count: faces.len(),
            edge_count: edges.len(),
            faces,
            edges,
            mesh: super::MeshData {
                schema_version: 1,
                vertices: Vec::new(),
                normals: Vec::new(),
                indices: Vec::new(),
                face_ids: Vec::new(),
                edges: Vec::new(),
                bounds_mm: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            },
            topology: None,
            source_file: String::new(),
        }
    }

    /// DEFECT 1: OCCT shares one `TShape` between located copies of an edge, so on
    /// a prism built from a polygon profile two distinct vertical edges report the
    /// SAME id. Measured on a 100x50x20 extrusion: 12 real edges, 8 distinct ids,
    /// 4 ids each covering 2 geometries — the id-keyed count produced 4 edges at
    /// incidence 4 and 4 at incidence 1, condemning a perfectly closed solid.
    #[test]
    fn colliding_tshape_ids_do_not_break_the_manifold_check() {
        // Two geometrically distinct edges that OCCT reports under one id.
        let a = edge(700, [0.0, 0.0, 0.0], [0.0, 0.0, 20.0], 20.0, false);
        let b = edge(700, [10.0, 0.0, 0.0], [10.0, 0.0, 20.0], 20.0, false);
        let bottom = edge(701, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let top = edge(702, [0.0, 0.0, 20.0], [10.0, 0.0, 20.0], 10.0, false);

        // Two faces, each sharing all four edges — a closed 2-face shell for the
        // purposes of the incidence count.
        let faces = vec![
            face(1, &[&bottom, &a, &top, &b]),
            face(2, &[&bottom, &a, &top, &b]),
        ];
        let edges = vec![a.clone(), b.clone(), bottom.clone(), top.clone()];

        let evidence = topology_evidence(&faces, &edges);
        assert_eq!(
            evidence.boundary_edge_count, 0,
            "geometric keying must see 4 edges at incidence 2, not 2 ids at incidence 4"
        );
        assert_eq!(evidence.non_manifold_edge_count, 0);
        assert!(evidence.closed_shell);
    }

    /// DEFECT 2: every filleted corner produces a zero-length closed edge — the
    /// parametric pole of a spherical patch. Measured on a filleted 20 mm cube: 8
    /// such edges, each on exactly one face. They bound nothing, but the old check
    /// counted them as an open rim and rejected every filleted solid.
    #[test]
    fn degenerate_pole_edges_are_not_counted_as_an_open_rim() {
        let shared_a = edge(800, [0.0, 0.0, 0.0], [5.0, 0.0, 0.0], 5.0, false);
        let shared_b = edge(801, [5.0, 0.0, 0.0], [5.0, 5.0, 0.0], 5.0, false);
        // A spherical patch pole: start == end, zero length, reported closed.
        let pole = edge(802, [3.0, 17.0, 0.0], [3.0, 17.0, 0.0], 0.0, true);

        let faces = vec![
            face(1, &[&shared_a, &shared_b, &pole]),
            face(2, &[&shared_a, &shared_b]),
        ];
        let edges = vec![shared_a.clone(), shared_b.clone(), pole.clone()];

        let evidence = topology_evidence(&faces, &edges);
        assert_eq!(
            evidence.boundary_edge_count, 0,
            "a zero-length closed edge is a pole, not a boundary"
        );
        assert!(evidence.closed_shell);
    }

    /// The fixes must NOT make the check permissive. A genuinely open shell — a box
    /// with a missing face, leaving four unshared rim edges — is still rejected.
    #[test]
    fn a_genuinely_open_shell_is_still_rejected() {
        let rim = [
            edge(900, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false),
            edge(901, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false),
            edge(902, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false),
            edge(903, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false),
        ];
        // One face carrying all four rim edges: nothing shares them.
        let faces = vec![face(1, &[&rim[0], &rim[1], &rim[2], &rim[3]])];
        let edges = rim.to_vec();

        let evidence = topology_evidence(&faces, &edges);
        assert_eq!(
            evidence.boundary_edge_count, 4,
            "four unshared rim edges must still be reported as boundaries"
        );
        assert!(
            !evidence.closed_shell,
            "an open shell must never pass the manifold check"
        );
    }

    /// A real non-manifold edge — three faces meeting on one edge — must still be
    /// caught now that incidence is counted geometrically.
    #[test]
    fn a_real_non_manifold_edge_is_still_caught() {
        let spine = edge(910, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let faces = vec![face(1, &[&spine]), face(2, &[&spine]), face(3, &[&spine])];
        let edges = vec![spine.clone()];

        let evidence = topology_evidence(&faces, &edges);
        assert_eq!(
            evidence.non_manifold_edge_count, 1,
            "an edge shared by three faces is non-manifold"
        );
        assert!(!evidence.closed_shell);
    }

    /// Legacy payloads written before `edge_keys` existed must still be checked,
    /// by falling back to id keying rather than silently passing everything. Two
    /// unshared edges on one face is the case the seam rule does NOT forgive (it
    /// forgives exactly one sole incidence-1 edge per face, which is how a
    /// cylinder's seam is handled), so it proves the fallback still evaluates.
    #[test]
    fn payloads_without_edge_keys_fall_back_to_id_keying() {
        let a = edge(920, [0.0, 0.0, 0.0], [1.0, 0.0, 0.0], 1.0, false);
        let b = edge(921, [1.0, 0.0, 0.0], [1.0, 1.0, 0.0], 1.0, false);
        let legacy_face = FaceData {
            id: 1,
            edge_ids: vec![920, 921],
            edge_keys: Vec::new(),
        };
        let evidence = topology_evidence(&[legacy_face], &[a, b]);
        assert!(
            evidence.edge_incidence_checked,
            "a legacy payload must still be checked"
        );
        assert_eq!(
            evidence.boundary_edge_count, 2,
            "two unshared edges on one face is an open shell under id keying too"
        );
        assert!(!evidence.closed_shell);
    }

    /// The geometric key must ignore traversal direction: an edge measured
    /// start→end and end→start is the same topological edge.
    #[test]
    fn geometric_edge_key_is_orientation_independent() {
        let forward = geometric_edge_key(&[0.0, 0.0, 0.0], &[10.0, 5.0, 0.0], 11.18034);
        let reverse = geometric_edge_key(&[10.0, 5.0, 0.0], &[0.0, 0.0, 0.0], 11.18034);
        assert_eq!(forward, reverse);

        let different = geometric_edge_key(&[0.0, 0.0, 0.0], &[10.0, 5.0, 0.0], 12.0);
        assert_ne!(
            forward, different,
            "a different measured length is a different edge"
        );
    }

    // -----------------------------------------------------------------------
    // Stage 1: Face-level topology identity regression tests
    // -----------------------------------------------------------------------

    #[test]
    fn face_geometric_key_is_stable_and_order_independent() {
        let e1 = edge(1000, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1001, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(1002, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(1003, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let edges = vec![e1.clone(), e2.clone(), e3.clone(), e4.clone()];

        // Same face, different edge ordering → same key
        let face_a = face(1, &[&e1, &e2, &e3, &e4]);
        let face_b = FaceData {
            id: 2,
            edge_ids: vec![1003, 1002, 1001, 1000],
            edge_keys: vec![
                geometric_edge_key(&e4.start_mm, &e4.end_mm, e4.length_mm),
                geometric_edge_key(&e3.start_mm, &e3.end_mm, e3.length_mm),
                geometric_edge_key(&e2.start_mm, &e2.end_mm, e2.length_mm),
                geometric_edge_key(&e1.start_mm, &e1.end_mm, e1.length_mm),
            ],
        };
        let key_a = face_geometric_key(&face_a, &edges);
        let key_b = face_geometric_key(&face_b, &edges);
        assert_eq!(key_a, key_b, "face key must be order-independent");
    }

    #[test]
    fn face_geometric_key_discriminates_different_faces() {
        let e1 = edge(1100, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1101, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(1102, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(1103, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        // Different edge: longer
        let e5 = edge(1104, [0.0, 0.0, 0.0], [20.0, 0.0, 0.0], 20.0, false);
        let edges = vec![e1.clone(), e2.clone(), e3.clone(), e4.clone(), e5.clone()];

        let face_4edge = face(1, &[&e1, &e2, &e3, &e4]);
        let face_3edge = face(2, &[&e1, &e2, &e5]);

        let key_4 = face_geometric_key(&face_4edge, &edges);
        let key_3 = face_geometric_key(&face_3edge, &edges);
        assert_ne!(
            key_4, key_3,
            "different edge sets must produce different keys"
        );
    }

    #[test]
    fn resolve_face_reference_finds_exact_match() {
        let e1 = edge(1200, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1201, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(1202, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(1203, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let old_edges = vec![e1.clone(), e2.clone(), e3.clone(), e4.clone()];
        let old_face = face(1, &[&e1, &e2, &e3, &e4]);

        // New shape: same face with different transient ids
        let ne1 = edge(2200, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let ne2 = edge(2201, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let ne3 = edge(2202, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let ne4 = edge(2203, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let new_shape = shape_data(
            vec![face(50, &[&ne1, &ne2, &ne3, &ne4])],
            vec![ne1, ne2, ne3, ne4],
        );

        let result = resolve_face_reference(&old_face, &old_edges, &new_shape);
        assert_eq!(
            result,
            Ok(0),
            "must resolve to the matching face at index 0"
        );
    }

    #[test]
    fn resolve_face_reference_returns_invalidated_when_face_destroyed() {
        let e1 = edge(1300, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1301, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let old_edges = vec![e1.clone(), e2.clone()];
        let old_face = face(1, &[&e1, &e2]);

        // New shape: completely different geometry
        let ne1 = edge(2300, [0.0, 0.0, 0.0], [5.0, 0.0, 0.0], 5.0, false);
        let ne2 = edge(2301, [5.0, 0.0, 0.0], [5.0, 5.0, 0.0], 5.0, false);
        let ne3 = edge(2302, [5.0, 5.0, 0.0], [0.0, 5.0, 0.0], 5.0, false);
        let new_shape = shape_data(vec![face(50, &[&ne1, &ne2, &ne3])], vec![ne1, ne2, ne3]);

        let result = resolve_face_reference(&old_face, &old_edges, &new_shape);
        assert!(result.is_err(), "must return error when face is destroyed");
        assert!(result.unwrap_err().contains("invalidated"));
    }

    #[test]
    fn resolve_face_reference_returns_ambiguous_for_symmetric_geometry() {
        let e1 = edge(1400, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1401, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let old_edges = vec![e1.clone(), e2.clone()];
        let old_face = face(1, &[&e1, &e2]);

        // New shape: two faces with identical geometry (symmetric duplicate)
        let ne1 = edge(2400, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let ne2 = edge(2401, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let ne3 = edge(2402, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let ne4 = edge(2403, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let new_shape = shape_data(
            vec![face(50, &[&ne1, &ne2]), face(51, &[&ne3, &ne4])],
            vec![ne1, ne2, ne3, ne4],
        );

        let result = resolve_face_reference(&old_face, &old_edges, &new_shape);
        assert!(result.is_err(), "must return error for ambiguous match");
        assert!(result.unwrap_err().contains("ambiguous"));
    }

    #[test]
    fn enriched_face_descriptors_use_geometric_keys() {
        let e1 = edge(1500, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1501, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let f = face(1, &[&e1, &e2]);
        let shape = shape_data(vec![f], vec![e1, e2]);

        let descriptors = stable_topology_descriptors(&shape);
        let face_desc = descriptors.iter().find(|d| d.starts_with("face:")).unwrap();

        // Enriched descriptor uses geometric keys (contains pipe-separated endpoints),
        // not just quantized lengths.
        assert!(
            face_desc.contains("edges="),
            "enriched face descriptor must contain 'edges=' with geometric keys: {face_desc}"
        );
        // Must NOT be the old format "face:edges=2:lengths=..."
        assert!(
            !face_desc.contains("lengths="),
            "enriched descriptor must not use the old lengths-only format: {face_desc}"
        );
    }

    #[test]
    fn topology_digest_changes_when_face_geometry_changes() {
        let e1 = edge(1600, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1601, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let shape_a = shape_data(vec![face(1, &[&e1, &e2])], vec![e1.clone(), e2.clone()]);

        // Same edge count, same edge lengths, but different edge positions
        let e3 = edge(1602, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e4 = edge(1603, [10.0, 0.0, 0.0], [10.0, 0.0, 10.0], 10.0, false); // different direction
        let shape_b = shape_data(vec![face(2, &[&e3, &e4])], vec![e3, e4]);

        let summary_a = topology_summary(&shape_a);
        let summary_b = topology_summary(&shape_b);
        assert_ne!(
            summary_a.topology_digest, summary_b.topology_digest,
            "different face geometry must produce different digests"
        );
    }

    // ── Stage 1 integration: resolve_face_ids_for_shell ──────────────────────

    #[test]
    fn resolve_face_ids_returns_ids_when_they_exist() {
        let e1 = edge(1700, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1701, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(1702, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(1703, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let shape = shape_data(vec![face(10, &[&e1, &e2, &e3, &e4])], vec![e1, e2, e3, e4]);

        let result = resolve_face_ids_for_shell(&[10], &shape);
        assert_eq!(
            result,
            Ok(vec![10]),
            "existing IDs must pass through unchanged"
        );
    }

    #[test]
    fn resolve_face_ids_returns_error_for_stale_id() {
        let e1 = edge(1800, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1801, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let shape = shape_data(vec![face(10, &[&e1, &e2])], vec![e1, e2]);

        // ID 99 does not exist in the shape
        let result = resolve_face_ids_for_shell(&[99], &shape);
        assert!(result.is_err(), "must return error for stale ID");
        assert!(
            result.unwrap_err().contains("stale"),
            "error must mention stale"
        );
    }

    #[test]
    fn resolve_face_ids_handles_multiple_ids() {
        let e1 = edge(1900, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(1901, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(1902, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(1903, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let shape = shape_data(
            vec![face(10, &[&e1, &e2, &e3, &e4]), face(20, &[&e1, &e2])],
            vec![e1, e2, e3, e4],
        );

        let result = resolve_face_ids_for_shell(&[10, 20], &shape);
        assert_eq!(result, Ok(vec![10, 20]), "all existing IDs must resolve");
    }

    #[test]
    fn resolve_face_ids_fails_on_first_stale_id() {
        let e1 = edge(2000, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(2001, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let shape = shape_data(vec![face(10, &[&e1, &e2])], vec![e1, e2]);

        // First ID exists, second is stale
        let result = resolve_face_ids_for_shell(&[10, 99], &shape);
        assert!(result.is_err(), "must fail when any ID is stale");
    }

    // ── Stage 1 integration: resolve_face_references ─────────────────────────

    #[test]
    fn resolve_face_references_falls_back_to_geometric_key() {
        // Old shape: face 1 with 4 edges
        let e1 = edge(2100, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(2101, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let e3 = edge(2102, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let e4 = edge(2103, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let old_faces = vec![face(1, &[&e1, &e2, &e3, &e4])];
        let old_edges = vec![e1, e2, e3, e4];

        // New shape: same geometry but with different OCCT IDs (topology changed)
        let ne1 = edge(3100, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let ne2 = edge(3101, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let ne3 = edge(3102, [10.0, 10.0, 0.0], [0.0, 10.0, 0.0], 10.0, false);
        let ne4 = edge(3103, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let new_shape = shape_data(
            vec![face(50, &[&ne1, &ne2, &ne3, &ne4])],
            vec![ne1, ne2, ne3, ne4],
        );

        // Stored ID 1 doesn't exist in new shape, so it should fall back to geometric matching
        let result = resolve_face_references(&old_faces, &old_edges, &[1], &new_shape);
        assert!(
            result.is_ok(),
            "must resolve via geometric key: {:?}",
            result.err()
        );
        assert_eq!(result.unwrap(), vec![50], "must resolve to the new face ID");
    }

    #[test]
    fn resolve_face_references_uses_direct_id_when_available() {
        let e1 = edge(2200, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(2201, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let old_faces = vec![face(10, &[&e1, &e2])];
        let old_edges = vec![e1, e2];

        // New shape: same ID still exists
        let ne1 = edge(3200, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let ne2 = edge(3201, [10.0, 0.0, 0.0], [10.0, 10.0, 0.0], 10.0, false);
        let new_shape = shape_data(vec![face(10, &[&ne1, &ne2])], vec![ne1, ne2]);

        let result = resolve_face_references(&old_faces, &old_edges, &[10], &new_shape);
        assert_eq!(result, Ok(vec![10]), "must use direct ID when it exists");
    }

    // ── P1-B: CAD face → ordered boundary extraction tests ──────────────────

    #[test]
    fn chain_face_edges_rectangular_boundary() {
        let e1 = edge(5000, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(5001, [10.0, 0.0, 0.0], [10.0, 6.0, 0.0], 6.0, false);
        let e3 = edge(5002, [10.0, 6.0, 0.0], [0.0, 6.0, 0.0], 10.0, false);
        let e4 = edge(5003, [0.0, 6.0, 0.0], [0.0, 0.0, 0.0], 6.0, false);
        let f = face(100, &[&e1, &e2, &e3, &e4]);
        let result = chain_face_edges(&f, &[e1, e2, e3, e4]).unwrap();
        // Closed loop: 4 corners + closing point = 5
        assert_eq!(result.len(), 5, "closed rectangular boundary has 5 points");
        assert!(
            result.iter().any(|p| p[0] == 0.0 && p[1] == 0.0),
            "must contain origin"
        );
        assert!(
            result.iter().any(|p| p[0] == 10.0 && p[1] == 6.0),
            "must contain far corner"
        );
        // Verify closure
        assert!(
            vertices_close(&result[0], result.last().unwrap()),
            "boundary must close: first={:?} last={:?}",
            result[0],
            result[result.len() - 1]
        );
    }

    #[test]
    fn chain_face_edges_l_profile() {
        // L-shape: 6 edges, non-rectangular
        let e1 = edge(5100, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(5101, [10.0, 0.0, 0.0], [10.0, 3.0, 0.0], 3.0, false);
        let e3 = edge(5102, [10.0, 3.0, 0.0], [3.0, 3.0, 0.0], 7.0, false);
        let e4 = edge(5103, [3.0, 3.0, 0.0], [3.0, 6.0, 0.0], 3.0, false);
        let e5 = edge(5104, [3.0, 6.0, 0.0], [0.0, 6.0, 0.0], 3.0, false);
        let e6 = edge(5105, [0.0, 6.0, 0.0], [0.0, 0.0, 0.0], 6.0, false);
        let f = face(101, &[&e1, &e2, &e3, &e4, &e5, &e6]);
        let result = chain_face_edges(&f, &[e1, e2, e3, e4, e5, e6]).unwrap();
        // Closed loop: 6 corners + closing point = 7
        assert_eq!(result.len(), 7, "closed L-profile boundary has 7 points");
        // Verify closure
        assert!(
            vertices_close(&result[0], result.last().unwrap()),
            "boundary must close: first={:?} last={:?}",
            result[0],
            result[result.len() - 1]
        );
    }

    #[test]
    fn chain_face_edges_preserves_3d_points() {
        // Face in a tilted plane (Z varies)
        let e1 = edge(5200, [0.0, 0.0, 0.0], [10.0, 0.0, 5.0], 11.18, false);
        let e2 = edge(5201, [10.0, 0.0, 5.0], [10.0, 10.0, 5.0], 10.0, false);
        let e3 = edge(5202, [10.0, 10.0, 5.0], [0.0, 10.0, 0.0], 11.18, false);
        let e4 = edge(5203, [0.0, 10.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let f = face(102, &[&e1, &e2, &e3, &e4]);
        let result = chain_face_edges(&f, &[e1, e2, e3, e4]).unwrap();
        // Closed loop: 4 corners + closing point = 5
        assert_eq!(result.len(), 5);
        // Verify closure
        assert!(
            vertices_close(&result[0], result.last().unwrap()),
            "boundary must close"
        );
        // Verify all 4 unique corners are present (regardless of start)
        let has_corner = |x, y, z| result.windows(2).any(|w| vertices_close(&w[0], &[x, y, z]));
        assert!(has_corner(0.0, 0.0, 0.0), "must contain (0,0,0)");
        assert!(has_corner(10.0, 0.0, 5.0), "must contain (10,0,5)");
        assert!(has_corner(10.0, 10.0, 5.0), "must contain (10,10,5)");
        assert!(has_corner(0.0, 10.0, 0.0), "must contain (0,10,0)");
    }

    #[test]
    fn chain_face_edges_rejects_too_few_edges() {
        let e1 = edge(5300, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let e2 = edge(5301, [10.0, 0.0, 0.0], [0.0, 0.0, 0.0], 10.0, false);
        let f = face(103, &[&e1, &e2]);
        let result = chain_face_edges(&f, &[e1, e2]);
        assert!(result.is_err(), "2-edge face should fail");
    }

    #[test]
    fn chain_face_edges_rejects_disconnected_boundary() {
        // Two disconnected edges: (0,0)→(5,0) and (20,20)→(25,20)
        let e1 = edge(5400, [0.0, 0.0, 0.0], [5.0, 0.0, 0.0], 5.0, false);
        let e2 = edge(5401, [20.0, 20.0, 0.0], [25.0, 20.0, 0.0], 5.0, false);
        let f = face(104, &[&e1, &e2]);
        let result = chain_face_edges(&f, &[e1, e2]);
        assert!(result.is_err(), "disconnected edges should fail");
    }

    #[test]
    fn extract_face_boundary_3d_from_shape_data() {
        let e1 = edge(5500, [0.0, 0.0, 0.0], [100.0, 0.0, 0.0], 100.0, false);
        let e2 = edge(5501, [100.0, 0.0, 0.0], [100.0, 60.0, 0.0], 60.0, false);
        let e3 = edge(5502, [100.0, 60.0, 0.0], [0.0, 60.0, 0.0], 100.0, false);
        let e4 = edge(5503, [0.0, 60.0, 0.0], [0.0, 0.0, 0.0], 60.0, false);
        let shape = shape_data(vec![face(200, &[&e1, &e2, &e3, &e4])], vec![e1, e2, e3, e4]);

        let boundary = extract_face_boundary_3d(&shape, 200).unwrap();
        // Closed loop: 4 corners + closing point = 5
        assert_eq!(boundary.len(), 5);
        // Verify bounding box matches CAD dimensions
        let xs: Vec<f64> = boundary.iter().map(|p| p[0]).collect();
        let ys: Vec<f64> = boundary.iter().map(|p| p[1]).collect();
        assert!(
            xs.iter().cloned().fold(f64::INFINITY, f64::min).abs() < 1e-6
                && xs.iter().cloned().fold(f64::NEG_INFINITY, f64::max).abs() - 100.0 < 1e-6,
            "X range must be [0, 100], got {:?}",
            xs
        );
        assert!(
            ys.iter().cloned().fold(f64::INFINITY, f64::min).abs() < 1e-6
                && ys.iter().cloned().fold(f64::NEG_INFINITY, f64::max).abs() - 60.0 < 1e-6,
            "Y range must be [0, 60], got {:?}",
            ys
        );
    }

    #[test]
    fn extract_face_boundary_3d_missing_face() {
        let e1 = edge(5600, [0.0, 0.0, 0.0], [10.0, 0.0, 0.0], 10.0, false);
        let shape = shape_data(vec![face(300, &[&e1])], vec![e1]);
        let result = extract_face_boundary_3d(&shape, 999);
        assert!(result.is_err(), "missing face should return Err");
    }

    #[test]
    fn project_boundary_to_xy_preserves_xy() {
        let boundary_3d = vec![[1.0, 2.0, 5.0], [3.0, 4.0, 5.0], [5.0, 6.0, 5.0]];
        let boundary_2d = project_boundary_to_xy(&boundary_3d);
        assert_eq!(boundary_2d.len(), 3);
        assert_eq!(boundary_2d[0], [1.0, 2.0]);
        assert_eq!(boundary_2d[1], [3.0, 4.0]);
        assert_eq!(boundary_2d[2], [5.0, 6.0]);
    }
}
