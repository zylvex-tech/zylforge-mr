//! `zylforge-step-parser` — isolated-process geometry worker.
//!
//! The kernel spawns this binary for ALL OCCT work:
//!   * `--step-parser <path>`     — parse a user-supplied STEP file.
//!   * `--create-box <dx> <dy> <dz>` — build a box primitive and measure it.
//!   * `--export-box <dx> <dy> <dz> <out_path>` — build a box and serialize it
//!     to a STEP file at `out_path` (atomic, refuses overwrite).
//!
//! A structurally broken STEP can crash OCCT with an unrecoverable access
//! violation (0xC0000005), and a native fault in primitive construction or STEP
//! serialization can likewise take down the embedding process. All of that work
//! therefore happens here, in a throwaway child process, never inside the Tauri
//! app or the kernel test process.
//!
//! Protocol (see `crates/kernel/src/geometry/isolated_parser.rs`):
//! - Exactly ONE JSON object on stdout, exit code 0:
//!   - `{"ok":"true","data":{...}}` on success (shape protocol).
//!   - `{"ok":"false","error":"..."}` on a clean failure.
//! - `--export-box` success shape:
//!   - `{"ok":"true","data":{"bytes":N,"path":"..."}}`.
//! - Any other exit code (crash, panic) is reported by the parent as a
//!   hard worker failure. stdout/stderr text is not parsed in that case.
//!
//! This binary MUST NOT write anything else to stdout — no logs, no banners.
//! A logger is never initialized here.

use std::fs::OpenOptions;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use zylforge_kernel::geometry::isolated_parser::{
    ExportData, ExportResult, ParseResult, ParserMessage, ShapeData,
};
use zylforge_kernel::geometry::occt_ffi::{self, OcctShape};

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("usage: zylforge-step-parser <--step-parser <path> | --create-box <dx> <dy> <dz> | --export-box <dx> <dy> <dz> <out_path> | --create-cylinder <r> <h> | --export-cylinder <r> <h> <out_path> | --transform-step <path> <dx> <dy> <dz> | --export-transform-step <path> <dx> <dy> <dz> <out_path>>");
        return ExitCode::from(2);
    }

    match args[1].as_str() {
        "--step-parser" => {
            if args.len() != 3 {
                eprintln!("usage: zylforge-step-parser --step-parser <path>");
                return ExitCode::from(2);
            }
            let path = Path::new(&args[2]);
            match parse(path) {
                Ok(data) => print_message(ParseResult::Success { data }),
                Err(error) => print_message(ParseResult::Error { error }),
            }
        }
        "--create-box" => {
            if args.len() != 5 {
                eprintln!("usage: zylforge-step-parser --create-box <dx> <dy> <dz>");
                return ExitCode::from(2);
            }
            let (dx, dy, dz) = match parse_box_dims(&args[2..5]) {
                Ok(dims) => dims,
                Err(error) => {
                    print_message(ParseResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            match create_box(dx, dy, dz) {
                Ok(data) => print_message(ParseResult::Success { data }),
                Err(error) => print_message(ParseResult::Error { error }),
            }
        }
        "--export-box" => {
            if args.len() != 6 {
                eprintln!("usage: zylforge-step-parser --export-box <dx> <dy> <dz> <out_path>");
                return ExitCode::from(2);
            }
            let (dx, dy, dz) = match parse_box_dims(&args[2..5]) {
                Ok(dims) => dims,
                Err(error) => {
                    print_export_message(ExportResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            let out_path = Path::new(&args[5]);
            match export_box(dx, dy, dz, out_path) {
                Ok(data) => print_export_message(ExportResult::Success { data }),
                Err(error) => print_export_message(ExportResult::Error { error }),
            }
        }
        "--create-cylinder" => {
            if args.len() != 4 {
                eprintln!("usage: zylforge-step-parser --create-cylinder <r> <h>");
                return ExitCode::from(2);
            }
            let (r, h) = match parse_two_dims(&args[2..4], "radius", "height") {
                Ok(dims) => dims,
                Err(error) => {
                    print_message(ParseResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            match create_cylinder(r, h) {
                Ok(data) => print_message(ParseResult::Success { data }),
                Err(error) => print_message(ParseResult::Error { error }),
            }
        }
        "--export-cylinder" => {
            if args.len() != 5 {
                eprintln!("usage: zylforge-step-parser --export-cylinder <r> <h> <out_path>");
                return ExitCode::from(2);
            }
            let (r, h) = match parse_two_dims(&args[2..4], "radius", "height") {
                Ok(dims) => dims,
                Err(error) => {
                    print_export_message(ExportResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            let out_path = Path::new(&args[4]);
            match export_cylinder(r, h, out_path) {
                Ok(data) => print_export_message(ExportResult::Success { data }),
                Err(error) => print_export_message(ExportResult::Error { error }),
            }
        }
        "--transform-step" => {
            if args.len() != 6 {
                eprintln!("usage: zylforge-step-parser --transform-step <path> <dx> <dy> <dz>");
                return ExitCode::from(2);
            }
            let path = Path::new(&args[2]);
            let (dx, dy, dz) = match parse_box_dims(&args[3..6]) {
                Ok(dims) => dims,
                Err(error) => {
                    print_message(ParseResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            match transform_step(path, dx, dy, dz) {
                Ok(data) => print_message(ParseResult::Success { data }),
                Err(error) => print_message(ParseResult::Error { error }),
            }
        }
        "--export-transform-step" => {
            if args.len() != 7 {
                eprintln!("usage: zylforge-step-parser --export-transform-step <path> <dx> <dy> <dz> <out_path>");
                return ExitCode::from(2);
            }
            let path = Path::new(&args[2]);
            let (dx, dy, dz) = match parse_box_dims(&args[3..6]) {
                Ok(dims) => dims,
                Err(error) => {
                    print_export_message(ExportResult::Error { error });
                    return ExitCode::SUCCESS;
                }
            };
            let out_path = Path::new(&args[6]);
            match export_transform_step(path, dx, dy, dz, out_path) {
                Ok(data) => print_export_message(ExportResult::Success { data }),
                Err(error) => print_export_message(ExportResult::Error { error }),
            }
        }
        other => {
            eprintln!("unknown subcommand: {other}");
            ExitCode::from(2)
        }
    }
}

/// Print exactly one protocol JSON line (shape protocol) and exit 0.
/// Serialization of this enum is infallible in practice; if it ever fails, fall
/// back to a non-zero exit so the parent reports a hard worker failure instead
/// of hanging.
fn print_message(result: ParseResult) -> ExitCode {
    match serde_json::to_string(&ParserMessage::new(result)) {
        Ok(json) => {
            println!("{json}");
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("failed to serialize parse result: {e}");
            ExitCode::from(2)
        }
    }
}

/// Print exactly one protocol JSON line (export protocol) and exit 0.
fn print_export_message(result: ExportResult) -> ExitCode {
    match serde_json::to_string(&ParserMessage::<ExportResult>::new(result)) {
        Ok(json) => {
            println!("{json}");
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("failed to serialize export result: {e}");
            ExitCode::from(2)
        }
    }
}

/// Parse three dimension arguments; a non-numeric argument is a clean protocol
/// error (the parent maps it to a typed geometry failure, never a crash).
fn parse_box_dims(args: &[String]) -> Result<(f64, f64, f64), String> {
    let parse = |index: usize, label: &str| -> Result<f64, String> {
        args.get(index)
            .ok_or_else(|| format!("missing {label} dimension"))?
            .parse::<f64>()
            .map_err(|e| format!("box dimension {label} is not a number: {e}"))
    };
    Ok((parse(0, "dx")?, parse(1, "dy")?, parse(2, "dz")?))
}

/// Parse two dimension arguments (e.g. cylinder radius/height, or a 2-vector).
fn parse_two_dims(args: &[String], label0: &str, label1: &str) -> Result<(f64, f64), String> {
    let parse = |index: usize, label: &str| -> Result<f64, String> {
        args.get(index)
            .ok_or_else(|| format!("missing {label} dimension"))?
            .parse::<f64>()
            .map_err(|e| format!("{label} dimension is not a number: {e}"))
    };
    Ok((parse(0, label0)?, parse(1, label1)?))
}

/// Load the STEP file with the real OCCT kernel and package the plain-data
/// result. The kernel (not this file) is the authority on every value.
fn parse(path: &Path) -> Result<ShapeData, String> {
    let shape = occt_ffi::load_step(path).map_err(|e| e.to_string())?;
    shape_to_data(&shape, path.to_string_lossy().to_string())
}

/// Build a box primitive with the real OCCT kernel and measure it with the same
/// code path as a loaded STEP file. `source_file` carries the provenance label
/// the parent expects for a created primitive.
fn create_box(dx: f64, dy: f64, dz: f64) -> Result<ShapeData, String> {
    let shape = OcctShape::make_box(dx, dy, dz).map_err(|e| e.to_string())?;
    shape_to_data(&shape, format!("primitive:box({dx}x{dy}x{dz}mm)"))
}

/// Build a box, serialize it to STEP (AP242) bytes, and write the file
/// atomically (temp + rename, refuses overwrite). Returns the byte count and
/// destination path for the parent's confirmation.
fn export_box(dx: f64, dy: f64, dz: f64, out_path: &Path) -> Result<ExportData, String> {
    let shape = OcctShape::make_box(dx, dy, dz).map_err(|e| e.to_string())?;
    let bytes = shape.to_step_bytes().map_err(|e| e.to_string())?;
    write_atomic_new(out_path, &bytes)?;
    Ok(ExportData {
        bytes: bytes.len(),
        path: out_path.to_string_lossy().to_string(),
    })
}

/// Build a cylinder primitive with the real OCCT kernel and measure it with the
/// same code path as every other shape. `source_file` carries the provenance
/// label for a created cylinder.
fn create_cylinder(r: f64, h: f64) -> Result<ShapeData, String> {
    let shape = OcctShape::make_cylinder(r, h).map_err(|e| e.to_string())?;
    shape_to_data(&shape, format!("primitive:cylinder(r{r},h{h}mm)"))
}

/// Build a cylinder, serialize it to STEP (AP242), and write it atomically.
fn export_cylinder(r: f64, h: f64, out_path: &Path) -> Result<ExportData, String> {
    let shape = OcctShape::make_cylinder(r, h).map_err(|e| e.to_string())?;
    let bytes = shape.to_step_bytes().map_err(|e| e.to_string())?;
    write_atomic_new(out_path, &bytes)?;
    Ok(ExportData {
        bytes: bytes.len(),
        path: out_path.to_string_lossy().to_string(),
    })
}

/// Load a STEP file, translate the solid by `(dx, dy, dz)` mm, and measure the
/// result with the same code path as every other shape. This is how the parent
/// applies a transform to an EXISTING body: it re-ingests the body's serialized
/// STEP in a fresh child process (isolation preserved — no Solid ever lives in
/// the parent).
fn transform_step(path: &Path, dx: f64, dy: f64, dz: f64) -> Result<ShapeData, String> {
    let shape =
        OcctShape::load_step_transform(path, dx, dy, dz).map_err(|e| e.to_string())?;
    shape_to_data(&shape, format!("transformed({dx},{dy},{dz})mm"))
}

/// Load a STEP file, translate the solid, and write the result atomically.
fn export_transform_step(
    path: &Path,
    dx: f64,
    dy: f64,
    dz: f64,
    out_path: &Path,
) -> Result<ExportData, String> {
    let shape =
        OcctShape::load_step_transform(path, dx, dy, dz).map_err(|e| e.to_string())?;
    let bytes = shape.to_step_bytes().map_err(|e| e.to_string())?;
    write_atomic_new(out_path, &bytes)?;
    Ok(ExportData {
        bytes: bytes.len(),
        path: out_path.to_string_lossy().to_string(),
    })
}

/// Measure a shape into the plain-data `ShapeData` the parent consumes.
/// Shared by STEP parsing and primitive creation so both travel the identical
/// measurement path (volume, area, centroid, bbox, topology, mesh).
fn shape_to_data(shape: &OcctShape, source_file: String) -> Result<ShapeData, String> {
    // Derived validity (GEOMETRY_DOMAIN_MODEL.md §5): a shape that parses but
    // is degenerate (zero/negative/infinite volume or area, empty bbox) is
    // rejected here, in the child, before any value reaches the parent.
    if !shape.is_watertight() {
        return Err(format!(
            "Non-manifold or degenerate solid: {source_file} (kernel-derived validity failed)"
        ));
    }

    let faces = shape.faces();
    let edges = shape.edges();
    let topology = zylforge_kernel::geometry::topology_evidence(&faces, &edges);
    if !topology.closed_shell {
        return Err(format!(
            "non-manifold or open shell: {} boundary edges, {} non-manifold edges, {} invalid references",
            topology.boundary_edge_count,
            topology.non_manifold_edge_count,
            topology.invalid_reference_count
        ));
    }
    let mesh = shape.mesh_data().map_err(|e| e.to_string())?;

    Ok(ShapeData {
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
        source_file,
    })
}

/// Atomically write `bytes` to a brand-new file at `path`, refusing to clobber
/// anything that already exists. Write to a per-process temp file, flush it to
/// disk, then `rename` into place (atomic on the same volume). The temp file is
/// removed on any failure so a partial write never lingers.
fn write_atomic_new(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let parent = path
        .parent()
        .ok_or_else(|| "export path has no parent directory".to_string())?;
    if parent.as_os_str().is_empty() || !parent.is_dir() {
        return Err("export parent directory does not exist".to_string());
    }
    if path.exists() {
        return Err("a file already exists at that path; overwrite is disabled".to_string());
    }
    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| {
        let mut file = OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|e| format!("could not create temporary export file: {e}"))?;
        file.write_all(bytes)
            .map_err(|e| format!("could not write export file: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("could not flush export file: {e}"))?;
        std::fs::rename(&temp, path).map_err(|e| format!("could not finalize export file: {e}"))
    })();
    if result.is_err() {
        let _ = std::fs::remove_file(&temp);
    }
    result
}
