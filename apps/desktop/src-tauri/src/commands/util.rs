//! Shared utility functions used by multiple command modules.
//! Extracted from main.rs to reduce coupling and enable module extraction.

use std::fs;
use std::path::Path;
use zylforge_kernel::geometry::{isolated_parser::ShapeData, ShapeHandle};

// ---------------------------------------------------------------------------
// File system utilities
// ---------------------------------------------------------------------------

#[cfg(windows)]
pub fn replace_file_with_backup(path: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::{ReplaceFileW, REPLACEFILE_WRITE_THROUGH};

    let wide = |value: &Path| {
        value
            .as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect::<Vec<_>>()
    };
    let path_wide = wide(path);
    let temp_wide = wide(temp);
    let backup_wide = wide(backup);
    if backup.exists() {
        fs::remove_file(backup).map_err(|e| format!("could not rotate backup: {e}"))?;
    }
    let replaced = unsafe {
        ReplaceFileW(
            path_wide.as_ptr(),
            temp_wide.as_ptr(),
            backup_wide.as_ptr(),
            REPLACEFILE_WRITE_THROUGH,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    };
    if replaced == 0 {
        return Err(format!(
            "could not atomically replace file: {}",
            std::io::Error::last_os_error()
        ));
    }
    Ok(())
}

#[cfg(not(windows))]
pub fn replace_file_with_backup(path: &Path, temp: &Path, backup: &Path) -> Result<(), String> {
    fs::copy(path, backup).map_err(|e| format!("could not back up file: {e}"))?;
    fs::rename(temp, path).map_err(|e| format!("could not finalize file: {e}"))
}

pub fn has_step_extension(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|ext| ext.to_str())
            .map(str::to_ascii_lowercase)
            .as_deref(),
        Some("step" | "stp")
    )
}

pub fn has_iges_extension(path: &Path) -> bool {
    matches!(
        path.extension()
            .and_then(|ext| ext.to_str())
            .map(str::to_ascii_lowercase)
            .as_deref(),
        Some("igs" | "iges")
    )
}

pub fn has_project_extension(path: &Path) -> bool {
    path.to_string_lossy()
        .to_ascii_lowercase()
        .ends_with(".zylforge.json")
}

pub fn unix_time_ms() -> u128 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis()
}

// ---------------------------------------------------------------------------
// Shape serialization
// ---------------------------------------------------------------------------

/// Serialize a kernel [`ShapeHandle`] into the structured JSON the frontend
/// consumes (source_file, measured facts, entity topology, mesh).
pub fn serialize_shape(shape: &ShapeHandle, volume: f64) -> Result<String, String> {
    let faces = shape
        .faces
        .iter()
        .map(|face| {
            serde_json::json!({
                "id": face.id.to_string(),
                "edge_ids": face.edge_ids.iter().map(u64::to_string).collect::<Vec<_>>(),
            })
        })
        .collect::<Vec<_>>();
    let edges = shape
        .edges
        .iter()
        .map(|edge| {
            serde_json::json!({
                "id": edge.id.to_string(),
                "start_mm": edge.start_mm,
                "end_mm": edge.end_mm,
                "is_closed": edge.is_closed,
                "length_mm": edge.length_mm,
                "polyline_mm": edge.polyline_mm,
            })
        })
        .collect::<Vec<_>>();
    let mesh_edges = shape
        .mesh
        .edges
        .iter()
        .map(|edge| {
            serde_json::json!({
                "id": edge.id.to_string(),
                "points_mm": edge.points_mm,
            })
        })
        .collect::<Vec<_>>();
    serde_json::to_string(&serde_json::json!({
        "source_file": shape.source_file,
        "volume_mm3": volume,
        "area_mm2": shape.area_mm2,
        "center_mm": shape.center_mm,
        "bounding_box_mm": shape.bounding_box_mm,
        "is_valid": shape.is_valid,
        "is_watertight": shape.is_watertight,
        "face_count": shape.face_count,
        "edge_count": shape.edge_count,
        "faces": faces,
        "edges": edges,
        "mesh": {
            "schema_version": shape.mesh.schema_version,
            "vertices": shape.mesh.vertices,
            "normals": shape.mesh.normals,
            "indices": shape.mesh.indices,
            "face_ids": shape.mesh.face_ids.iter().map(u64::to_string).collect::<Vec<_>>(),
            "edges": mesh_edges,
            "bounds_mm": shape.mesh.bounds_mm,
        },
        "topology": &shape.topology,
    }))
    .map_err(|e| e.to_string())
}

/// Serialize raw isolated-worker plain data into the SAME JSON shape as
/// [`serialize_shape`].
pub fn serialize_shape_data(data: &ShapeData) -> Result<String, String> {
    let handle = ShapeHandle::from_shape_data(data.clone());
    serialize_shape(&handle, handle.volume_mm3)
}

/// Serialize shape data with an explicit volume (used when the volume is already known).
pub fn serialize_shape_data_with_volume(data: &ShapeData, volume: f64) -> Result<String, String> {
    let handle = ShapeHandle::from_shape_data(data.clone());
    serialize_shape(&handle, volume)
}
