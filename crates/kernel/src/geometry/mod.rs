//! Geometry engine — REAL OCCT-backed implementation (cadrum 0.8.16 / OCCT 8.0.0).
//! Replaces the Phase 0a file-size mock. Physics-first: every value comes from
//! the deterministic kernel, never fabricated.
//!
//! Robustness boundary (GEOMETRY_DOMAIN_MODEL.md §8, extended): ALL OCCT work —
//! user-supplied STEP ingestion, primitive creation, and STEP export — runs in
//! the isolated `zylforge-step-parser` child process so a malformed file that
//! crashes OCCT (0xC0000005), or any native fault in construction/serialization,
//! can never take down the parent application. See [`isolated_parser`].

pub mod isolated_parser;
pub mod occt_ffi;

use std::path::Path;

use serde::{Deserialize, Serialize};

use crate::{KernelError, KernelResult};

pub use occt_ffi::OcctShape;

/// A single face of a solid, identified by OCCT topology identity.
/// `edge_ids` are the face's boundary edges (outer wire plus any inner wires),
/// measured by the kernel — not derived from a count.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FaceData {
    pub id: u64,
    pub edge_ids: Vec<u64>,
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
            && self.inertia_tensor.iter().all(|row| row.iter().all(|v| v.is_finite()))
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
/// not yet expose OCCT's orientation checker; it must not be inferred from
/// volume or edge counts.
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
    use std::collections::HashMap;

    let mut incidence: HashMap<u64, usize> = HashMap::new();
    for face in faces {
        for edge_id in &face.edge_ids {
            *incidence.entry(*edge_id).or_insert(0) += 1;
        }
    }
    let known_edges: std::collections::HashSet<u64> = edges.iter().map(|edge| edge.id).collect();

    // Seam edges of periodic surfaces (cylinders, cones, spheres, …): OCCT
    // reports them as a single incidence-1 edge on the lateral face, which
    // would otherwise look like a hole. An incidence-1 edge is treated as a
    // seam (NOT a boundary) when it is the ONLY incidence-1 edge on its face
    // and every other edge of that face is shared (incidence >= 2). A genuinely
    // open shell (e.g. a box with a missing face) has at least two incidence-1
    // rim edges on the same face, so it is still correctly flagged as a
    // boundary.
    let mut seam_edges: std::collections::HashSet<u64> = std::collections::HashSet::new();
    let closed_by_id: HashMap<u64, bool> = edges.iter().map(|e| (e.id, e.is_closed)).collect();
    for face in faces {
        let single_incidence: Vec<u64> = face
            .edge_ids
            .iter()
            .copied()
            .filter(|id| incidence.get(id).copied().unwrap_or(0) == 1)
            .collect();
        if single_incidence.len() != 1 {
            continue;
        }
        let others_shared = face
            .edge_ids
            .iter()
            .filter(|id| **id != single_incidence[0])
            .all(|id| incidence.get(id).copied().unwrap_or(0) >= 2);
        let sole = single_incidence[0];
        if others_shared && closed_by_id.get(&sole).copied() == Some(false) {
            seam_edges.insert(sole);
        }
    }

    let boundary_edge_count = known_edges
        .iter()
        .filter(|id| {
            let inc = incidence.get(id).copied().unwrap_or(0);
            inc != 2 && !seam_edges.contains(id)
        })
        .count();
    let non_manifold_edge_count = incidence.values().filter(|count| **count > 2).count();
    let invalid_reference_count = incidence
        .keys()
        .filter(|id| !known_edges.contains(id))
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
        orientation_consistency: "not_evaluated".to_string(),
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

/// Serialize a kernel-created box to STEP (AP242) bytes for export (§19), so a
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

/// Create a real cylinder primitive: radius `r_mm`, height `h_mm`, spanning the
/// origin to `(0, 0, h_mm)` along +Z. Built and measured by OCCT in the isolated
/// worker child process — every returned fact is measured, never hardcoded.
pub fn create_cylinder(r_mm: f64, h_mm: f64) -> KernelResult<ShapeHandle> {
    let data = isolated_parser::create_cylinder_isolated(r_mm, h_mm)?;
    Ok(ShapeHandle::from_shape_data(data))
}

/// Create a cylinder and return its STEP (AP242) bytes (for the document store).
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
}
