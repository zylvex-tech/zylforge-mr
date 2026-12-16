//! Mesh intake (DATA-006 / REVERSE-001): parse STL (binary + ASCII) and OBJ
//! triangle meshes into a verified [`ImportMesh`].
//!
//! Honesty contract: mesh intake is NOT B-rep. There are no faces, no edges,
//! no OCCT topology — what IS produced is real verification of the triangle
//! soup itself: welded vertices, manifold-edge watertightness, signed-divergence
//! volume, area, and bounds. An open or non-manifold mesh is reported as such
//! (never silently "fixed"), and the caller decides whether to display it.

use std::collections::HashMap;

use crate::{KernelError, KernelResult};

/// A parsed, vertex-welded triangle mesh in millimetres.
#[derive(Debug, Clone, PartialEq)]
pub struct ImportMesh {
    pub vertices: Vec<[f64; 3]>,
    /// Each triangle is CCW when viewed from outside (winding as parsed; the
    /// volume's sign reports whether the global winding was outward).
    pub triangles: Vec<[u32; 3]>,
}

/// The kernel-verified facts of a triangle mesh.
#[derive(Debug, Clone, PartialEq)]
pub struct MeshVerification {
    pub volume_mm3: f64,
    pub area_mm2: f64,
    /// Every undirected edge is shared by exactly two triangles with opposite
    /// directions — the mesh is closed and consistently wound.
    pub watertight: bool,
    pub boundary_edge_count: usize,
    pub non_manifold_edge_count: usize,
    pub triangle_count: usize,
    pub vertex_count: usize,
    pub bounds_mm: [f64; 6],
}

#[derive(Debug, Clone, Copy)]
struct RawTri {
    a: [f64; 3],
    b: [f64; 3],
    c: [f64; 3],
}

fn key_of(p: [f64; 3]) -> [i64; 3] {
    // 1e-6 mm quantization: welds vertices that differ only by float noise
    // while keeping distinct geometry distinct at any engineering scale.
    const Q: f64 = 1e6;
    [
        (p[0] * Q).round() as i64,
        (p[1] * Q).round() as i64,
        (p[2] * Q).round() as i64,
    ]
}

fn weld(tris: Vec<RawTri>) -> KernelResult<ImportMesh> {
    let mut index: HashMap<[i64; 3], u32> = HashMap::new();
    let mut vertices: Vec<[f64; 3]> = Vec::new();
    let mut triangles: Vec<[u32; 3]> = Vec::new();
    let mut degenerate = 0usize;
    for t in tris {
        let mut tri = [0u32; 3];
        for (slot, p) in tri.iter_mut().zip([t.a, t.b, t.c]) {
            let k = key_of(p);
            let next = vertices.len() as u32;
            let id = *index.entry(k).or_insert_with(|| {
                vertices.push(p);
                next
            });
            *slot = id;
        }
        // Degenerate (zero-area) triangles carry no geometric information and
        // break the manifold check — dropped with a count, never silently kept.
        let [a, b, c] = tri.map(|i| vertices[i as usize]);
        let ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        let ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let cross = [
            ab[1] * ac[2] - ab[2] * ac[1],
            ab[2] * ac[0] - ab[0] * ac[2],
            ab[0] * ac[1] - ab[1] * ac[0],
        ];
        let area2 = (cross[0] * cross[0] + cross[1] * cross[1] + cross[2] * cross[2]).sqrt();
        if area2 <= 1e-12 {
            degenerate += 1;
            continue;
        }
        triangles.push(tri);
    }
    if triangles.is_empty() {
        return Err(KernelError::Geometry(format!(
            "MESH_EMPTY: no non-degenerate triangles found (dropped {degenerate})"
        )));
    }
    if degenerate > 0 {
        log::warn!("mesh intake dropped {degenerate} degenerate triangle(s)");
    }
    Ok(ImportMesh {
        vertices,
        triangles,
    })
}

fn verify_mesh(mesh: &ImportMesh) -> MeshVerification {
    // Directed edges: (from, to) as emitted by winding. A closed, consistently
    // wound mesh has every directed edge matched by exactly one reversed twin.
    let mut directed: HashMap<(u32, u32), usize> = HashMap::new();
    for t in &mesh.triangles {
        for e in [(t[0], t[1]), (t[1], t[2]), (t[2], t[0])] {
            *directed.entry(e).or_insert(0) += 1;
        }
    }
    let mut boundary = 0usize;
    let mut non_manifold = 0usize;
    let mut watertight = true;
    for (&(a, b), &count) in directed.iter() {
        if count > 1 {
            non_manifold += 1;
            watertight = false;
            continue;
        }
        if !directed.contains_key(&(b, a)) {
            boundary += 1;
            watertight = false;
        }
    }
    // Volume by the divergence theorem: V = Σ (1/6) a · (b × c) over triangles.
    let mut vol6 = 0.0f64;
    let mut area2 = 0.0f64;
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    for t in &mesh.triangles {
        let [a, b, c] = t.map(|i| mesh.vertices[i as usize]);
        vol6 += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0])
            + a[2] * (b[0] * c[1] - b[1] * c[0]);
        let ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        let ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let cx = ab[1] * ac[2] - ab[2] * ac[1];
        let cy = ab[2] * ac[0] - ab[0] * ac[2];
        let cz = ab[0] * ac[1] - ab[1] * ac[0];
        area2 += (cx * cx + cy * cy + cz * cz).sqrt();
        for p in [a, b, c] {
            for k in 0..3 {
                min[k] = min[k].min(p[k]);
                max[k] = max[k].max(p[k]);
            }
        }
    }
    MeshVerification {
        volume_mm3: (vol6 / 6.0).abs(),
        area_mm2: area2 / 2.0,
        watertight,
        boundary_edge_count: boundary,
        non_manifold_edge_count: non_manifold,
        triangle_count: mesh.triangles.len(),
        vertex_count: mesh.vertices.len(),
        bounds_mm: [min[0], min[1], min[2], max[0], max[1], max[2]],
    }
}

impl ImportMesh {
    /// Kernel-verified facts of this mesh (volume, area, watertightness).
    pub fn verify(&self) -> MeshVerification {
        verify_mesh(self)
    }

    /// Parse STL bytes, auto-detecting binary vs ASCII. Binary STL is the
    /// 84-byte header + triangle records; ASCII is `solid … facet normal …`.
    pub fn parse_stl(data: &[u8]) -> KernelResult<ImportMesh> {
        if is_binary_stl(data) {
            parse_stl_binary(data)
        } else {
            let text = std::str::from_utf8(data).map_err(|e| {
                KernelError::Geometry(format!("MESH_NOT_UTF8: ASCII STL expected: {e}"))
            })?;
            parse_stl_ascii(text)
        }
    }

    /// Parse OBJ text: `v x y z` vertices and `f i j k …` faces (fan
    /// triangulated; 1-based indices and negative relative indices supported).
    pub fn parse_obj(data: &str) -> KernelResult<ImportMesh> {
        let mut raw: Vec<[f64; 3]> = Vec::new();
        let mut tris: Vec<RawTri> = Vec::new();
        for (line_no, line) in data.lines().enumerate() {
            let line = line.trim();
            if let Some(rest) = line.strip_prefix("v ") {
                let nums: Vec<f64> = rest
                    .split_whitespace()
                    .take(3)
                    .filter_map(|t| t.parse().ok())
                    .collect();
                if nums.len() != 3 {
                    return Err(KernelError::Geometry(format!(
                        "MESH_MALFORMED: OBJ line {} is not a parseable vertex: {line:?}",
                        line_no + 1
                    )));
                }
                raw.push([nums[0], nums[1], nums[2]]);
            } else if let Some(rest) = line.strip_prefix("f ") {
                let mut idx: Vec<i64> = Vec::new();
                for tok in rest.split_whitespace() {
                    let face_tok = tok.split('/').next().unwrap_or("");
                    let v: i64 = face_tok.parse().map_err(|_| {
                        KernelError::Geometry(format!(
                            "MESH_MALFORMED: OBJ face index {face_tok:?} on line {}",
                            line_no + 1
                        ))
                    })?;
                    let resolved = if v > 0 { v - 1 } else { raw.len() as i64 + v };
                    if resolved < 0 || resolved >= raw.len() as i64 {
                        return Err(KernelError::Geometry(format!(
                            "MESH_MALFORMED: OBJ face index {v} out of range on line {}",
                            line_no + 1
                        )));
                    }
                    idx.push(resolved);
                }
                if idx.len() < 3 {
                    return Err(KernelError::Geometry(format!(
                        "MESH_MALFORMED: OBJ face on line {} has fewer than 3 vertices",
                        line_no + 1
                    )));
                }
                // Fan triangulation of the polygon.
                for k in 1..idx.len() - 1 {
                    tris.push(RawTri {
                        a: raw[idx[0] as usize],
                        b: raw[idx[k] as usize],
                        c: raw[idx[k + 1] as usize],
                    });
                }
            }
        }
        if raw.is_empty() {
            return Err(KernelError::Geometry(
                "MESH_EMPTY: the OBJ file declares no vertices".into(),
            ));
        }
        let tris = tris
            .into_iter()
            .map(|t| RawTri {
                a: t.a,
                b: t.b,
                c: t.c,
            })
            .collect();
        weld(tris)
    }
}

fn is_binary_stl(data: &[u8]) -> bool {
    if data.len() < 84 {
        return false;
    }
    let count = u32::from_le_bytes([data[80], data[81], data[82], data[83]]) as usize;
    // Binary: 84 + 50·count must equal the file length exactly.
    data.len() == 84 + count * 50
}

fn parse_stl_binary(data: &[u8]) -> KernelResult<ImportMesh> {
    if data.len() < 84 {
        return Err(KernelError::Geometry(
            "MESH_MALFORMED: binary STL shorter than the 84-byte header".into(),
        ));
    }
    let count = u32::from_le_bytes([data[80], data[81], data[82], data[83]]) as usize;
    if data.len() != 84 + count * 50 {
        return Err(KernelError::Geometry(format!(
            "MESH_MALFORMED: binary STL length {} does not match {} triangles",
            data.len(),
            count
        )));
    }
    let mut tris = Vec::with_capacity(count);
    for i in 0..count {
        let off = 84 + i * 50;
        let read_f32 = |k: usize| {
            f32::from_le_bytes([
                data[off + k],
                data[off + k + 1],
                data[off + k + 2],
                data[off + k + 3],
            ])
        };
        let a = [
            read_f32(12) as f64,
            read_f32(16) as f64,
            read_f32(20) as f64,
        ];
        let b = [
            read_f32(24) as f64,
            read_f32(28) as f64,
            read_f32(32) as f64,
        ];
        let c = [
            read_f32(36) as f64,
            read_f32(40) as f64,
            read_f32(44) as f64,
        ];
        tris.push(RawTri { a, b, c });
    }
    weld(tris)
}

fn parse_stl_ascii(text: &str) -> KernelResult<ImportMesh> {
    let mut tris: Vec<RawTri> = Vec::new();
    let mut current: Vec<[f64; 3]> = Vec::new();
    for (line_no, line) in text.lines().enumerate() {
        let line = line.trim();
        if let Some(rest) = line.strip_prefix("vertex ") {
            let nums: Vec<f64> = rest
                .split_whitespace()
                .filter_map(|t| t.parse().ok())
                .collect();
            if nums.len() != 3 {
                return Err(KernelError::Geometry(format!(
                    "MESH_MALFORMED: ASCII STL vertex on line {} is not three numbers",
                    line_no + 1
                )));
            }
            current.push([nums[0], nums[1], nums[2]]);
            if current.len() == 3 {
                let [a, b, c] = [current[0], current[1], current[2]];
                tris.push(RawTri { a, b, c });
                current.clear();
            }
        } else if line.starts_with("facet ") {
            current.clear();
        }
    }
    if tris.is_empty() {
        return Err(KernelError::Geometry(
            "MESH_EMPTY: the ASCII STL declares no triangles".into(),
        ));
    }
    weld(tris)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Build binary STL bytes for one triangle list.
    fn binary_stl(tris: &[[f32; 3]; 3]) -> Vec<u8> {
        let mut data = vec![0u8; 84];
        data[80..84].copy_from_slice(&1u32.to_le_bytes());
        let mut rec = Vec::with_capacity(50);
        for _ in 0..3 {
            rec.extend_from_slice(&0f32.to_le_bytes());
        } // normal
        for p in tris {
            for value in p {
                rec.extend_from_slice(&value.to_le_bytes());
            }
        }
        rec.extend_from_slice(&0u16.to_le_bytes());
        data.extend_from_slice(&rec);
        data
    }

    fn cube_tris_mm(side: f64) -> Vec<[[f32; 3]; 3]> {
        // 12 triangles of an axis-aligned cube [0,s]³, outward winding.
        let s = side as f32;
        let v: Vec<[f32; 3]> = vec![
            [0., 0., 0.],
            [s, 0., 0.],
            [s, s, 0.],
            [0., s, 0.], // bottom z=0
            [0., 0., s],
            [s, 0., s],
            [s, s, s],
            [0., s, s], // top z=s
        ];
        let f: [[usize; 3]; 12] = [
            [0, 2, 1],
            [0, 3, 2], // bottom (normal -z)
            [4, 5, 6],
            [4, 6, 7], // top (+z)
            [0, 1, 5],
            [0, 5, 4], // front (y=0)
            [3, 6, 2],
            [3, 7, 6], // back (y=s)
            [0, 4, 7],
            [0, 7, 3], // left (x=0)
            [1, 2, 6],
            [1, 6, 5], // right (x=s)
        ];
        f.iter().map(|t| [v[t[0]], v[t[1]], v[t[2]]]).collect()
    }

    fn stl_bytes_for(tris: &[[[f32; 3]; 3]]) -> Vec<u8> {
        let mut data = vec![0u8; 84];
        data[80..84].copy_from_slice(&(tris.len() as u32).to_le_bytes());
        for t in tris {
            let mut rec = Vec::with_capacity(50);
            for _ in 0..3 {
                rec.extend_from_slice(&0f32.to_le_bytes());
            }
            for p in t {
                for value in p {
                    rec.extend_from_slice(&value.to_le_bytes());
                }
            }
            rec.extend_from_slice(&0u16.to_le_bytes());
            data.extend_from_slice(&rec);
        }
        data
    }

    #[test]
    fn binary_stl_cube_measures_exactly_and_is_watertight() {
        let tris = cube_tris_mm(10.0);
        let mesh = ImportMesh::parse_stl(&stl_bytes_for(&tris)).expect("parse");
        let v = mesh.verify();
        assert!((v.volume_mm3 - 1000.0).abs() < 1e-6, "got {}", v.volume_mm3);
        assert!((v.area_mm2 - 600.0).abs() < 1e-4, "got {}", v.area_mm2);
        assert!(v.watertight);
        assert_eq!(v.triangle_count, 12);
        assert_eq!(
            v.vertex_count, 8,
            "corner welding must merge shared corners"
        );
        assert_eq!(v.bounds_mm, [0.0, 0.0, 0.0, 10.0, 10.0, 10.0]);
    }

    #[test]
    fn ascii_stl_cube_round_trips_the_same_facts() {
        let mut text = String::from("solid cube\n");
        for t in cube_tris_mm(10.0) {
            text.push_str("  facet normal 0 0 0\n    outer loop\n");
            for p in t {
                text.push_str(&format!("      vertex {} {} {}\n", p[0], p[1], p[2]));
            }
            text.push_str("    endloop\n  endfacet\n");
        }
        text.push_str("endsolid cube\n");
        let mesh = ImportMesh::parse_stl(text.as_bytes()).expect("parse");
        let v = mesh.verify();
        assert!((v.volume_mm3 - 1000.0).abs() < 1e-6);
        assert!(v.watertight);
    }

    #[test]
    fn open_box_is_reported_not_watertight_with_boundary_edges() {
        // Drop the top face: 10 triangles, open shell.
        let tris: Vec<_> = cube_tris_mm(10.0).into_iter().take(10).collect();
        let mesh = ImportMesh::parse_stl(&stl_bytes_for(&tris)).expect("parse");
        let v = mesh.verify();
        assert!(!v.watertight);
        assert!(v.boundary_edge_count > 0);
        // Volume is still reported (the divergence theorem does not refuse) —
        // the caller decides what an open mesh means for their workflow.
        assert!(v.volume_mm3 > 0.0);
    }

    #[test]
    fn obj_cube_with_quads_and_welded_vertices_measures_exactly() {
        let obj = "\
v 0 0 0
v 10 0 0
v 10 10 0
v 0 10 0
v 0 0 10
v 10 0 10
v 10 10 10
v 0 10 10
f 1 3 2
f 1 4 3
f 5 6 7
f 5 7 8
f 1 2 6
f 1 6 5
f 4 7 3
f 4 8 7
f 1 5 8
f 1 8 4
f 2 3 7
f 2 7 6
";
        let mesh = ImportMesh::parse_obj(obj).expect("parse");
        let v = mesh.verify();
        assert!((v.volume_mm3 - 1000.0).abs() < 1e-9);
        assert!(v.watertight);
        assert_eq!(v.vertex_count, 8);
    }

    #[test]
    fn obj_negative_relative_indices_resolve() {
        let obj = "\
v 0 0 0
v 10 0 0
v 0 10 0
f 1 2 3
f -3 -2 -1
";
        let mesh = ImportMesh::parse_obj(obj).expect("parse");
        assert_eq!(mesh.triangles.len(), 2);
        assert_eq!(mesh.vertices.len(), 3);
    }

    #[test]
    fn malformed_meshes_are_typed_refusals() {
        // Not binary (length mismatch), not ASCII either.
        assert!(ImportMesh::parse_stl(&[0u8; 10]).is_err());
        // Binary header lies about the triangle count.
        let mut data = vec![0u8; 84];
        data[80..84].copy_from_slice(&5u32.to_le_bytes());
        assert!(ImportMesh::parse_stl(&data).is_err());
        // OBJ with an out-of-range face index.
        assert!(ImportMesh::parse_obj("v 0 0 0\nf 1 2 9\n").is_err());
        // OBJ with no vertices.
        assert!(ImportMesh::parse_obj("f 1 2 3\n").is_err());
    }

    #[test]
    fn degenerate_triangles_are_dropped_and_counted_when_fatal() {
        // A single zero-area triangle: everything drops → MESH_EMPTY.
        let only_degenerate = binary_stl(&[[0., 0., 0.], [1., 0., 0.], [2., 0., 0.]]);
        let err = ImportMesh::parse_stl(&only_degenerate).unwrap_err();
        assert!(err.to_string().contains("MESH_EMPTY"), "{err}");
    }
}
