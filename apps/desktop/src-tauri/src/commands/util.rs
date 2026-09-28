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
    use windows_sys::Win32::Storage::FileSystem::{
        MoveFileExW, ReplaceFileW, MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH,
        REPLACEFILE_WRITE_THROUGH,
    };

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
    if replaced != 0 {
        return Ok(());
    }

    // `ReplaceFileW` is preferred because it creates the backup as part of the
    // replacement. Some Windows filesystems reject it with ERROR_ACCESS_DENIED
    // for a normal same-directory replacement. Preserve the original explicitly
    // before using MoveFileExW, so a failed fallback never discards user state.
    let replace_error = std::io::Error::last_os_error();
    fs::copy(path, backup).map_err(|e| {
        format!(
            "could not atomically replace file ({replace_error}); could not preserve backup: {e}"
        )
    })?;
    let moved = unsafe {
        MoveFileExW(
            temp_wide.as_ptr(),
            path_wide.as_ptr(),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    };
    if moved == 0 {
        return Err(format!(
            "could not atomically replace file ({replace_error}); fallback replacement failed: {}",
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

pub fn has_project_extension(path: &Path) -> bool {
    path.to_string_lossy()
        .to_ascii_lowercase()
        .ends_with(".zylforge.json")
}

/// Resolve a user-typed export path to an absolute one.
///
/// A relative path is resolved against the process working directory, so
/// `exports/box.step` lands somewhere predictable instead of inside whatever
/// directory the Tauri process happens to have been launched from.
pub fn resolve_export_path(path: &str) -> Result<std::path::PathBuf, String> {
    let candidate = std::path::PathBuf::from(path);
    if candidate.is_absolute() {
        return Ok(candidate);
    }
    Ok(std::env::current_dir()
        .map_err(|e| format!("could not resolve working directory: {e}"))?
        .join(candidate))
}

/// Validate a resolved export destination and make it writable.
///
/// Shared by every "write a CAD file to a user-typed path" command so the
/// behaviour cannot drift between formats (it previously did: STEP and IGES
/// each carried their own copy of this logic, with no test on either):
///   * the extension must be one of `allowed_extensions`, case-insensitively;
///   * an existing file is refused - an export never clobbers;
///   * a missing parent directory is created, so a user can type
///     `C:/exports/box.step` without mkdir-ing first.
///
/// The error text names the allowed extensions, so a caller passing
/// `&["step", "stp"]` reports exactly `export path must end with .step or .stp`.
pub fn prepare_export_target(target: &Path, allowed_extensions: &[&str]) -> Result<(), String> {
    let extension = target
        .extension()
        .and_then(|ext| ext.to_str())
        .map(str::to_ascii_lowercase);
    let extension_ok = extension
        .as_deref()
        .map(|ext| allowed_extensions.contains(&ext))
        .unwrap_or(false);
    if !extension_ok {
        let list = allowed_extensions
            .iter()
            .map(|ext| format!(".{ext}"))
            .collect::<Vec<_>>()
            .join(" or ");
        return Err(format!("export path must end with {list}"));
    }
    if target.exists() {
        return Err(format!(
            "a file already exists at {}; remove it first or choose a different name",
            target.display()
        ));
    }
    if let Some(parent) = target.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| {
                format!(
                    "could not create export directory {}: {e}",
                    parent.display()
                )
            })?;
        }
    }
    Ok(())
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

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::{Path, PathBuf};

    /// A fresh empty directory for one test, unique per label so tests cannot
    /// collide with each other or with a leftover run.
    fn scratch_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "zylforge-util-{label}-{}-{}",
            std::process::id(),
            unix_time_ms()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn an_absolute_export_path_is_returned_unchanged() {
        let absolute = std::env::temp_dir().join("zylforge-abs-check.step");
        let resolved = resolve_export_path(&absolute.to_string_lossy()).unwrap();
        assert_eq!(resolved, absolute);
    }

    #[test]
    fn a_relative_export_path_is_resolved_against_the_working_directory() {
        let resolved = resolve_export_path("exports/box.step").unwrap();
        assert!(
            resolved.is_absolute(),
            "a relative path must be resolved, got {resolved:?}"
        );
        assert!(
            resolved.ends_with(Path::new("exports").join("box.step")),
            "the relative tail must survive resolution, got {resolved:?}"
        );
    }

    #[test]
    fn prepare_accepts_the_allowed_extensions_case_insensitively() {
        let dir = scratch_dir("ext-ok");
        for name in ["a.step", "b.STP", "c.Step"] {
            let target = dir.join(name);
            assert!(
                prepare_export_target(&target, &["step", "stp"]).is_ok(),
                "{name} must be accepted"
            );
        }
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn prepare_accepts_the_iges_extensions() {
        let dir = scratch_dir("iges");
        for name in ["part.igs", "part.IGES"] {
            let target = dir.join(name);
            assert!(
                prepare_export_target(&target, &["igs", "iges"]).is_ok(),
                "{name} must be accepted"
            );
        }
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn prepare_rejects_a_disallowed_extension_and_names_the_allowed_ones() {
        let dir = scratch_dir("ext-bad");
        let err = prepare_export_target(&dir.join("box.igs"), &["step", "stp"]).unwrap_err();
        assert!(err.contains(".step"), "error must name .step, got: {err}");
        assert!(err.contains(".stp"), "error must name .stp, got: {err}");

        // A file with no extension at all is refused too.
        let err = prepare_export_target(&dir.join("box"), &["step", "stp"]).unwrap_err();
        assert!(err.contains("export path must end with"), "{err}");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn prepare_refuses_to_clobber_an_existing_file() {
        let dir = scratch_dir("clobber");
        let target = dir.join("box.step");
        fs::write(&target, b"already here").unwrap();

        let err = prepare_export_target(&target, &["step", "stp"]).unwrap_err();
        assert!(err.contains("already exists"), "{err}");
        // The existing bytes must be untouched: an export never overwrites.
        assert_eq!(fs::read(&target).unwrap(), b"already here");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn prepare_creates_a_missing_parent_directory() {
        let dir = scratch_dir("mkdir");
        let target = dir.join("nested").join("deeper").join("box.step");
        assert!(!target.parent().unwrap().exists());

        prepare_export_target(&target, &["step", "stp"]).unwrap();
        assert!(
            target.parent().unwrap().exists(),
            "a missing parent directory must be created"
        );
        let _ = fs::remove_dir_all(dir);
    }
}
