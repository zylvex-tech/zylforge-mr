//! File interoperability — export mesh data to standard exchange formats.
//!
//! These functions take the kernel's `MeshData` (produced by OCCT tessellation)
//! and write industry-standard file formats. They operate purely on the
//! triangulated mesh — no OCCT dependency beyond the tessellation that produced
//! the mesh in the first place.
//!
//! Supported formats:
//! - **STL** (binary) — universal mesh exchange, 3D printing
//! - **OBJ** (text) — mesh with normals, widely supported
//! - **glTF/GLB** (binary) — modern PBR-capable 3D format
//! - **DXF** (text) — 2D/3D exchange for CAD systems
//! - **SVG** (text) — 2D projection export for documentation
//! - **3MF** (ZIP/XML) — modern 3D manufacturing format

use crate::geometry::MeshData;
use crate::{KernelError, KernelResult};

// ---------------------------------------------------------------------------
// STL (binary)
// ---------------------------------------------------------------------------

/// Export mesh to binary STL format.
///
/// Binary STL is the most universally supported mesh format for 3D printing
/// and mesh-based workflows. Each triangle gets a facet record with its
/// computed normal and three vertices.
pub fn export_stl_binary(mesh: &MeshData, name: &str) -> KernelResult<Vec<u8>> {
    if mesh.indices.len() < 3 {
        return Err(KernelError::Geometry(
            "STL export requires at least one triangle".into(),
        ));
    }

    let triangle_count = mesh.indices.len() / 3;
    // 80-byte header + 4-byte count + 50 bytes per triangle.
    let mut buf = Vec::with_capacity(84 + triangle_count * 50);

    // Header (80 bytes, padded with zeros).
    let header = format!("ZylForge STL export: {}", name);
    let header_bytes = header.as_bytes();
    let mut header_buf = [0u8; 80];
    let copy_len = header_bytes.len().min(80);
    header_buf[..copy_len].copy_from_slice(&header_bytes[..copy_len]);
    buf.extend_from_slice(&header_buf);

    // Triangle count (little-endian u32).
    buf.extend_from_slice(&(triangle_count as u32).to_le_bytes());

    for tri in 0..triangle_count {
        let i0 = mesh.indices[tri * 3] as usize;
        let i1 = mesh.indices[tri * 3 + 1] as usize;
        let i2 = mesh.indices[tri * 3 + 2] as usize;

        let v0 = mesh.vertices[i0];
        let v1 = mesh.vertices[i1];
        let v2 = mesh.vertices[i2];

        // Compute face normal from cross product.
        let e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
        let e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
        let n = [
            e1[1] * e2[2] - e1[2] * e2[1],
            e1[2] * e2[0] - e1[0] * e2[2],
            e1[0] * e2[1] - e1[1] * e2[0],
        ];
        let len = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt();
        let normal = if len > 1e-12 {
            [n[0] / len, n[1] / len, n[2] / len]
        } else {
            [0.0, 0.0, 1.0]
        };

        // Normal (3 × f32).
        for &c in &normal {
            buf.extend_from_slice(&(c as f32).to_le_bytes());
        }
        // Vertices (3 × 3 × f32).
        for v in [v0, v1, v2] {
            for &c in &v {
                buf.extend_from_slice(&(c as f32).to_le_bytes());
            }
        }
        // Attribute byte count (u16, always 0).
        buf.extend_from_slice(&0u16.to_le_bytes());
    }

    Ok(buf)
}

// ---------------------------------------------------------------------------
// OBJ (text)
// ---------------------------------------------------------------------------

/// Export mesh to Wavefront OBJ text format.
///
/// OBJ is widely supported and includes vertex normals. The output includes
/// vertex positions, vertex normals, and face indices (1-based).
pub fn export_obj(mesh: &MeshData, name: &str) -> KernelResult<String> {
    if mesh.vertices.is_empty() {
        return Err(KernelError::Geometry(
            "OBJ export requires at least one vertex".into(),
        ));
    }

    let mut out = String::with_capacity(mesh.vertices.len() * 40 + mesh.indices.len() * 10);

    out.push_str(&format!("# ZylForge OBJ export: {}\n", name));
    out.push_str(&format!("# Vertices: {}\n", mesh.vertices.len()));
    out.push_str(&format!("# Faces: {}\n\n", mesh.indices.len() / 3));

    // Vertex positions.
    for v in &mesh.vertices {
        out.push_str(&format!("v {} {} {}\n", v[0], v[1], v[2]));
    }

    out.push('\n');

    // Vertex normals.
    for n in &mesh.normals {
        out.push_str(&format!("vn {} {} {}\n", n[0], n[1], n[2]));
    }

    out.push('\n');

    // Faces (1-based indices, with normals).
    for tri in 0..mesh.indices.len() / 3 {
        let i0 = mesh.indices[tri * 3] + 1;
        let i1 = mesh.indices[tri * 3 + 1] + 1;
        let i2 = mesh.indices[tri * 3 + 2] + 1;
        out.push_str(&format!("f {}//{} {}//{} {}//{}\n", i0, i0, i1, i1, i2, i2));
    }

    Ok(out)
}

// ---------------------------------------------------------------------------
// glTF / GLB (binary)
// ---------------------------------------------------------------------------

/// A minimal glTF 2.0 binary (GLB) container.
///
/// GLB packs the JSON scene description and binary buffer into a single file.
/// This implementation produces a valid GLB with one mesh, one node, and
/// positions + normals in interleaved vertex attributes.
pub fn export_glb(mesh: &MeshData, name: &str) -> KernelResult<Vec<u8>> {
    if mesh.indices.is_empty() || mesh.vertices.is_empty() {
        return Err(KernelError::Geometry(
            "GLB export requires vertices and indices".into(),
        ));
    }

    // Binary buffer: positions (12 bytes/vertex) + normals (12 bytes/vertex) + indices (4 bytes/index).
    let vertex_count = mesh.vertices.len();
    let index_count = mesh.indices.len();
    let positions_byte_length = vertex_count * 12;
    let normals_byte_length = vertex_count * 12;
    let indices_byte_length = index_count * 4;
    // Pad each buffer view to 4-byte alignment.
    let positions_padded = (positions_byte_length + 3) & !3;
    let normals_padded = (normals_byte_length + 3) & !3;
    let indices_padded = (indices_byte_length + 3) & !3;
    let total_buffer_length = positions_padded + normals_padded + indices_padded;

    // Build binary buffer.
    let mut buffer = Vec::with_capacity(total_buffer_length);
    for v in &mesh.vertices {
        for &c in v {
            buffer.extend_from_slice(&c.to_le_bytes());
        }
    }
    while buffer.len() < positions_padded {
        buffer.push(0);
    }
    for n in &mesh.normals {
        for &c in n {
            buffer.extend_from_slice(&c.to_le_bytes());
        }
    }
    while buffer.len() < positions_padded + normals_padded {
        buffer.push(0);
    }
    for &idx in &mesh.indices {
        buffer.extend_from_slice(&idx.to_le_bytes());
    }
    while buffer.len() < total_buffer_length {
        buffer.push(0);
    }

    // Compute bounding box for position accessor.
    let mut min_pos = [f32::MAX; 3];
    let mut max_pos = [f32::MIN; 3];
    for v in &mesh.vertices {
        for i in 0..3 {
            min_pos[i] = min_pos[i].min(v[i]);
            max_pos[i] = max_pos[i].max(v[i]);
        }
    }

    // Build glTF JSON.
    let gltf_json = serde_json::json!({
        "asset": {
            "version": "2.0",
            "generator": "ZylForge v1.0"
        },
        "scene": 0,
        "scenes": [{
            "nodes": [0]
        }],
        "nodes": [{
            "name": name,
            "mesh": 0
        }],
        "meshes": [{
            "primitives": [{
                "attributes": {
                    "POSITION": 0,
                    "NORMAL": 1
                },
                "indices": 2
            }]
        }],
        "accessors": [
            {
                "bufferView": 0,
                "byteOffset": 0,
                "componentType": 5126,
                "count": vertex_count,
                "type": "VEC3",
                "min": [min_pos[0], min_pos[1], min_pos[2]],
                "max": [max_pos[0], max_pos[1], max_pos[2]]
            },
            {
                "bufferView": 1,
                "byteOffset": 0,
                "componentType": 5126,
                "count": vertex_count,
                "type": "VEC3"
            },
            {
                "bufferView": 2,
                "byteOffset": 0,
                "componentType": 5125,
                "count": index_count,
                "type": "SCALAR"
            }
        ],
        "bufferViews": [
            {
                "buffer": 0,
                "byteOffset": 0,
                "byteLength": positions_byte_length,
                "target": 34962
            },
            {
                "buffer": 0,
                "byteOffset": positions_padded,
                "byteLength": normals_byte_length,
                "target": 34962
            },
            {
                "buffer": 0,
                "byteOffset": positions_padded + normals_padded,
                "byteLength": indices_byte_length,
                "target": 34963
            }
        ],
        "buffers": [{
            "byteLength": total_buffer_length
        }]
    });

    let json_string = gltf_json.to_string();
    let json_bytes = json_string.as_bytes();
    let json_padded = (json_bytes.len() + 3) & !3;

    // GLB structure: header (12) + JSON chunk (8 + json_padded) + BIN chunk (8 + buffer.len()).
    let total_glb = 12 + 8 + json_padded + 8 + buffer.len();
    let mut glb = Vec::with_capacity(total_glb);

    // GLB header.
    glb.extend_from_slice(&0x46546C67u32.to_le_bytes()); // magic "glTF"
    glb.extend_from_slice(&2u32.to_le_bytes()); // version 2
    glb.extend_from_slice(&(total_glb as u32).to_le_bytes());

    // JSON chunk.
    glb.extend_from_slice(&(json_padded as u32).to_le_bytes());
    glb.extend_from_slice(&0x4E4F534Au32.to_le_bytes()); // "JSON"
    glb.extend_from_slice(json_bytes);
    for _ in 0..(json_padded - json_bytes.len()) {
        glb.push(b' ');
    }

    // BIN chunk.
    glb.extend_from_slice(&(buffer.len() as u32).to_le_bytes());
    glb.extend_from_slice(&0x004E4942u32.to_le_bytes()); // "BIN\0"
    glb.extend_from_slice(&buffer);

    Ok(glb)
}

// ---------------------------------------------------------------------------
// DXF (text, 3DFACE entities)
// ---------------------------------------------------------------------------

/// Export mesh to DXF format using 3DFACE entities.
///
/// DXF is the standard exchange format for 2D/3D CAD. This implementation
/// writes each triangle as a 3DFACE entity in the ENTITIES section.
pub fn export_dxf(mesh: &MeshData, _name: &str) -> KernelResult<String> {
    if mesh.indices.is_empty() {
        return Err(KernelError::Geometry(
            "DXF export requires at least one triangle".into(),
        ));
    }

    let mut out = String::with_capacity(mesh.indices.len() * 60);

    // DXF header.
    out.push_str("0\nSECTION\n2\nHEADER\n0\nENDSEC\n");
    out.push_str("0\nSECTION\n2\nENTITIES\n");

    let triangle_count = mesh.indices.len() / 3;
    for tri in 0..triangle_count {
        let i0 = mesh.indices[tri * 3] as usize;
        let i1 = mesh.indices[tri * 3 + 1] as usize;
        let i2 = mesh.indices[tri * 3 + 2] as usize;

        let v0 = mesh.vertices[i0];
        let v1 = mesh.vertices[i1];
        let v2 = mesh.vertices[i2];

        // 3DFACE entity.
        out.push_str("0\n3DFACE\n8\nZylForge\n");
        out.push_str(&format!("10\n{}\n20\n{}\n30\n{}\n", v0[0], v0[1], v0[2]));
        out.push_str(&format!("11\n{}\n21\n{}\n31\n{}\n", v1[0], v1[1], v1[2]));
        out.push_str(&format!("12\n{}\n22\n{}\n32\n{}\n", v2[0], v2[1], v2[2]));
        // Fourth vertex same as third (triangle, not quad).
        out.push_str(&format!("13\n{}\n23\n{}\n33\n{}\n", v2[0], v2[1], v2[2]));
    }

    out.push_str("0\nENDSEC\n0\nEOF\n");
    Ok(out)
}

// ---------------------------------------------------------------------------
// SVG (2D projection)
// ---------------------------------------------------------------------------

/// Project mesh edges to a 2D SVG orthographic view.
///
/// Takes the mesh edge polylines and projects them onto the XY plane,
/// producing an SVG document suitable for engineering diagrams.
pub fn export_svg_projection(
    mesh: &MeshData,
    width: f64,
    height: f64,
    name: &str,
) -> KernelResult<String> {
    if mesh.edges.is_empty() {
        return Err(KernelError::Geometry(
            "SVG export requires at least one edge".into(),
        ));
    }

    let b = mesh.bounds_mm;
    let mesh_width = b[3] - b[0];
    let mesh_height = b[4] - b[1];

    if mesh_width < 1e-9 || mesh_height < 1e-9 {
        return Err(KernelError::Geometry(
            "SVG export: mesh has zero extent in XY plane".into(),
        ));
    }

    // Scale to fit with margin.
    let margin = 20.0;
    let scale_x = (width - 2.0 * margin) / mesh_width;
    let scale_y = (height - 2.0 * margin) / mesh_height;
    let scale = scale_x.min(scale_y);

    let offset_x = margin + (width - 2.0 * margin - mesh_width * scale) / 2.0;
    let offset_y = margin + (height - 2.0 * margin - mesh_height * scale) / 2.0;

    let project = |p: &[f32; 3]| -> (f64, f64) {
        let x = offset_x + (p[0] as f64 - b[0]) * scale;
        let y = height - (offset_y + (p[1] as f64 - b[1]) * scale); // Flip Y for SVG.
        (x, y)
    };

    let mut out = format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{}" height="{}" viewBox="0 0 {} {}">
  <title>{}</title>
  <style>
    .edge {{ stroke: #1a2a3a; stroke-width: 0.5; fill: none; }}
    .title {{ font-family: monospace; font-size: 12px; fill: #666; }}
  </style>
"#,
        width, height, width, height, name
    );

    for edge in &mesh.edges {
        if edge.points_mm.len() < 2 {
            continue;
        }
        let (sx, sy) = project(&edge.points_mm[0]);
        out.push_str(&format!(r#"  <path class="edge" d="M {:.3} {:.3}"#, sx, sy));
        for pt in edge.points_mm.iter().skip(1) {
            let (px, py) = project(pt);
            out.push_str(&format!(" L {:.3} {:.3}", px, py));
        }
        out.push_str("\" />\n");
    }

    // Title label.
    out.push_str(&format!(
        r#"  <text class="title" x="{}" y="15">{}</text>"#,
        margin, name
    ));
    out.push_str("\n</svg>\n");

    Ok(out)
}

// ---------------------------------------------------------------------------
// 3MF (3D Manufacturing Format)
// ---------------------------------------------------------------------------

/// Export mesh to 3MF format (XML inside a ZIP container).
///
/// 3MF is the modern replacement for STL in additive manufacturing workflows.
/// It supports full color, materials, and metadata. This implementation writes
/// a minimal valid 3MF package with a single mesh object.
///
/// Returns the raw bytes of the 3MF ZIP archive.
pub fn export_3mf(mesh: &MeshData, name: &str) -> KernelResult<Vec<u8>> {
    if mesh.indices.is_empty() {
        return Err(KernelError::Geometry(
            "3MF export requires at least one triangle".into(),
        ));
    }

    // Build the 3D model XML.
    let mut xml = String::with_capacity(mesh.vertices.len() * 60 + mesh.indices.len() * 20);
    xml.push_str(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US"
  xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"
  xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02">
  <metadata name="Title">"#,
    );
    xml.push_str(name);
    xml.push_str("</metadata>\n  <metadata name=\"Application\">ZylForge v1.0</metadata>\n");
    xml.push_str(
        "  <resources>\n    <object id=\"1\" type=\"model\">\n      <mesh>\n        <vertices>\n",
    );

    for (i, v) in mesh.vertices.iter().enumerate() {
        xml.push_str(&format!(
            "          <vertex id=\"{}\" x=\"{}\" y=\"{}\" z=\"{}\" />\n",
            i, v[0], v[1], v[2]
        ));
    }

    xml.push_str("        </vertices>\n        <triangles>\n");

    for tri in 0..mesh.indices.len() / 3 {
        let i0 = mesh.indices[tri * 3];
        let i1 = mesh.indices[tri * 3 + 1];
        let i2 = mesh.indices[tri * 3 + 2];
        xml.push_str(&format!(
            "          <triangle id=\"{}\" v1=\"{}\" v2=\"{}\" v3=\"{}\" />\n",
            tri, i0, i1, i2
        ));
    }

    xml.push_str("        </triangles>\n      </mesh>\n    </object>\n  </resources>\n");
    xml.push_str("  <build>\n    <item objectid=\"1\" />\n  </build>\n</model>\n");

    // Create a minimal ZIP archive.
    // ZIP format: local file header + data + central directory + end of central directory.
    let xml_bytes = xml.as_bytes();
    let xml_len = xml_bytes.len() as u32;
    let crc = crc32(xml_bytes);

    let mut zip = Vec::with_capacity(xml_bytes.len() + 200);

    // Local file header for the 3D model payload.
    let filename = b"3D/3dmodel.model";
    let filename_len = filename.len() as u16;

    // Local file header.
    zip.extend_from_slice(&0x04034b50u32.to_le_bytes()); // Local file header signature.
    zip.extend_from_slice(&20u16.to_le_bytes()); // Version needed (2.0).
    zip.extend_from_slice(&0u16.to_le_bytes()); // Flags.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Compression (stored).
    zip.extend_from_slice(&0u16.to_le_bytes()); // Mod time.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Mod date.
    zip.extend_from_slice(&crc.to_le_bytes());
    zip.extend_from_slice(&xml_len.to_le_bytes()); // Compressed size.
    zip.extend_from_slice(&xml_len.to_le_bytes()); // Uncompressed size.
    zip.extend_from_slice(&filename_len.to_le_bytes());
    zip.extend_from_slice(&0u16.to_le_bytes()); // Extra field length.
    zip.extend_from_slice(filename);
    zip.extend_from_slice(xml_bytes);

    // Central directory entry.
    let cd_offset = zip.len();
    zip.extend_from_slice(&0x02014b50u32.to_le_bytes()); // Central directory signature.
    zip.extend_from_slice(&20u16.to_le_bytes()); // Version made by.
    zip.extend_from_slice(&20u16.to_le_bytes()); // Version needed.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Flags.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Compression.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Mod time.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Mod date.
    zip.extend_from_slice(&crc.to_le_bytes());
    zip.extend_from_slice(&xml_len.to_le_bytes());
    zip.extend_from_slice(&xml_len.to_le_bytes());
    zip.extend_from_slice(&filename_len.to_le_bytes());
    zip.extend_from_slice(&0u16.to_le_bytes()); // Extra field length.
    zip.extend_from_slice(&0u16.to_le_bytes()); // File comment length.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Disk number start.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Internal file attributes.
    zip.extend_from_slice(&0u32.to_le_bytes()); // External file attributes.
    zip.extend_from_slice(&0u32.to_le_bytes()); // Relative offset of local header.
    zip.extend_from_slice(filename);

    let cd_end = zip.len() as u32;

    // End of central directory.
    zip.extend_from_slice(&0x06054b50u32.to_le_bytes());
    zip.extend_from_slice(&0u16.to_le_bytes()); // Disk number.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Disk with central directory.
    zip.extend_from_slice(&1u16.to_le_bytes()); // Entries on this disk.
    zip.extend_from_slice(&1u16.to_le_bytes()); // Total entries.
    zip.extend_from_slice(&(cd_end - cd_offset as u32).to_le_bytes()); // Central directory size.
    zip.extend_from_slice(&(cd_offset as u32).to_le_bytes()); // Central directory offset.
    zip.extend_from_slice(&0u16.to_le_bytes()); // Comment length.

    Ok(zip)
}

/// CRC-32 (ISO 3309) for 3MF ZIP integrity.
fn crc32(data: &[u8]) -> u32 {
    let mut crc: u32 = 0xFFFFFFFF;
    for &byte in data {
        crc ^= byte as u32;
        for _ in 0..8 {
            if crc & 1 != 0 {
                crc = (crc >> 1) ^ 0xEDB88320;
            } else {
                crc >>= 1;
            }
        }
    }
    !crc
}

// ---------------------------------------------------------------------------
// IGES export/import (T2.1C)
// ---------------------------------------------------------------------------

/// Export a single OCCT shape to IGES bytes. The shape is converted through
/// OCCT's IGESControl_Writer, which handles B-Rep → IGES entity mapping.
/// IGES does not support face colors or metadata — geometry only.
pub fn export_iges(
    shape: &crate::geometry::occt_ffi::OcctShape,
    _name: &str,
) -> KernelResult<Vec<u8>> {
    shape.to_iges_bytes()
}

/// Import an IGES file from disk and return the first solid shape.
/// The IGES file is parsed by OCCT's IGESControl_Reader, which converts
/// IGES entities back to B-Rep topology. Returns an error if the file
/// contains no transferable solids.
pub fn import_iges(path: &std::path::Path) -> KernelResult<crate::geometry::occt_ffi::OcctShape> {
    crate::geometry::occt_ffi::OcctShape::load_iges(path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::{EdgePolylineData, MeshData};

    fn test_mesh() -> MeshData {
        // A single triangle.
        MeshData {
            schema_version: 1,
            vertices: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0], [5.0, 10.0, 0.0]],
            normals: vec![[0.0, 0.0, 1.0], [0.0, 0.0, 1.0], [0.0, 0.0, 1.0]],
            indices: vec![0, 1, 2],
            face_ids: vec![1],
            edges: vec![
                EdgePolylineData {
                    id: 1,
                    points_mm: vec![[0.0, 0.0, 0.0], [10.0, 0.0, 0.0]],
                },
                EdgePolylineData {
                    id: 2,
                    points_mm: vec![[10.0, 0.0, 0.0], [5.0, 10.0, 0.0]],
                },
                EdgePolylineData {
                    id: 3,
                    points_mm: vec![[5.0, 10.0, 0.0], [0.0, 0.0, 0.0]],
                },
            ],
            bounds_mm: [0.0, 0.0, 0.0, 10.0, 10.0, 0.0],
        }
    }

    #[test]
    fn stl_export_produces_valid_header() {
        let mesh = test_mesh();
        let stl = export_stl_binary(&mesh, "test").unwrap();
        assert!(stl.len() > 84);
        // Triangle count = 1.
        let count = u32::from_le_bytes([stl[80], stl[81], stl[82], stl[83]]);
        assert_eq!(count, 1);
        // Each triangle = 50 bytes (normal 12 + vertices 36 + attribute 2).
        assert_eq!(stl.len(), 84 + 50);
    }

    #[test]
    fn obj_export_contains_vertices_and_faces() {
        let mesh = test_mesh();
        let obj = export_obj(&mesh, "test").unwrap();
        assert!(obj.contains("v 0 0 0"));
        assert!(obj.contains("v 10 0 0"));
        assert!(obj.contains("f 1//1 2//2 3//3"));
    }

    #[test]
    fn glb_export_starts_with_magic() {
        let mesh = test_mesh();
        let glb = export_glb(&mesh, "test").unwrap();
        assert!(glb.len() > 12);
        // GLB magic: 0x46546C67 ("glTF").
        assert_eq!(&glb[0..4], b"glTF");
        // Version 2.
        assert_eq!(glb[4], 2);
    }

    #[test]
    fn dxf_export_contains_entities() {
        let mesh = test_mesh();
        let dxf = export_dxf(&mesh, "test").unwrap();
        assert!(dxf.contains("3DFACE"));
        assert!(dxf.contains("ENDSEC"));
        assert!(dxf.contains("EOF"));
    }

    #[test]
    fn svg_export_produces_valid_svg() {
        let mesh = test_mesh();
        let svg = export_svg_projection(&mesh, 400.0, 300.0, "test").unwrap();
        assert!(svg.contains("<svg"));
        assert!(svg.contains("</svg>"));
        assert!(svg.contains("class=\"edge\""));
    }

    #[test]
    fn three_mf_export_produces_zip() {
        let mesh = test_mesh();
        let mf = export_3mf(&mesh, "test").unwrap();
        assert!(mf.len() > 30);
        // ZIP local file header magic.
        assert_eq!(&mf[0..4], &[0x50, 0x4B, 0x03, 0x04]);
        // Contains the 3D model filename.
        let content = String::from_utf8_lossy(&mf);
        assert!(content.contains("3dmodel.model"));
    }

    #[test]
    fn stl_export_rejects_empty_mesh() {
        let mesh = MeshData {
            schema_version: 1,
            vertices: vec![],
            normals: vec![],
            indices: vec![],
            face_ids: vec![],
            edges: vec![],
            bounds_mm: [0.0; 6],
        };
        assert!(export_stl_binary(&mesh, "empty").is_err());
    }

    #[test]
    fn crc32_produces_known_value() {
        // CRC-32 of "hello" is 0x3610a686.
        assert_eq!(crc32(b"hello"), 0x3610a686);
    }

    /// The desktop "Export IGES" command's data path, minus the Tauri
    /// plumbing: a document body's STEP payload is re-derived into a shape,
    /// written to a real `.igs` file, and read back. This is the only place
    /// `interop::export_iges` / `import_iges` are exercised, and it pins the
    /// file a user actually gets - not just the in-memory bytes.
    #[test]
    fn a_document_body_exports_to_a_real_iges_file_and_round_trips() {
        use crate::geometry::occt_ffi::{load_step_bytes, BooleanOp, OcctShape};

        // A modelled part: a plate with a through hole.
        let plate = OcctShape::make_box(60.0, 40.0, 8.0).expect("plate");
        let hole = OcctShape::make_cylinder(5.0, 24.0)
            .expect("hole")
            .translate_by(30.0, 20.0, -8.0);
        let part = plate
            .boolean_with(BooleanOp::Subtract, &hole)
            .expect("drill");
        let expected_volume = part.volume_mm3();

        // What a DocumentBody holds, and what the command re-derives from it.
        let step_bytes = part.to_step_bytes().expect("STEP serialization");
        let shape = load_step_bytes(&step_bytes).expect("re-derive from STEP");

        let iges = export_iges(&shape, "part").expect("IGES export");
        assert!(!iges.is_empty(), "IGES export produced zero bytes");

        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!(
            "zylforge-interop-iges-{}-{nanos}",
            std::process::id()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("part.igs");
        std::fs::write(&path, &iges).unwrap();

        // The bytes on disk must be a real IGES document, not just any bytes.
        let text = String::from_utf8_lossy(&iges);
        assert!(
            text.contains("S      1"),
            "an IGES file must carry a Start section"
        );

        let reimported = import_iges(&path).expect("IGES import");
        let actual_volume = reimported.volume_mm3();
        let rel_err = (actual_volume - expected_volume).abs() / expected_volume;
        assert!(
            rel_err < 0.001,
            "IGES volume must survive within 0.1%: {actual_volume} vs {expected_volume}"
        );
        assert!(
            reimported.is_watertight(),
            "the re-imported solid must be watertight"
        );

        let _ = std::fs::remove_dir_all(dir);
    }
}
