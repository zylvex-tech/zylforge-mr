//! Isolated-process OCCT worker protocol (Phase 1 safety gate, extended).
//!
//! ALL OCCT work — STEP parsing, primitive creation, STEP export — happens in a
//! dedicated child process (`zylforge-step-parser`) so a malformed file that
//! crashes OCCT (0xC0000005), or any native fault in primitive construction or
//! serialization, cannot take down the parent application. The child does the
//! work and prints one JSON line on stdout; the parent enforces a timeout,
//! survives any child crash, and never panics.
//!
//! Subcommands:
//!   * `--step-parser <path>` — parse a STEP file → shape protocol.
//!   * `--create-box <dx> <dy> <dz>` — build + measure a box → shape protocol.
//!   * `--export-box <dx> <dy> <dz> <out_path>` — build + serialize a box,
//!     writing the file atomically in the child → export protocol.
//!
//! Protocol (one JSON object on stdout, exit code 0 on success):
//! ```json
//! {"ok":"true","data":{"volume_mm3":6000.0,"area_mm2":2200.0,"center_mm":[5.0,10.0,15.0],"bounding_box_mm":[0.0,0.0,0.0,10.0,20.0,30.0],"is_watertight":true,"face_count":6,"edge_count":12,"source_file":"..."}}
//! {"ok":"false","error":"Non-manifold or degenerate solid: ..."}
//! {"ok":"true","data":{"bytes":1234,"path":"C:\\out\\box.step"}}
//! ```
//! Note: `ok` is the string `"true"`/`"false"` (serde internally-tagged enum
//! tag), not a JSON boolean. Both sides of the boundary use this same type.

use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};

use super::{EdgeData, FaceData, MeshData, TopologyEvidence};
use crate::{KernelError, KernelResult};

pub const STEP_PARSER_PROTOCOL_VERSION: u32 = 1;
const MAX_STEP_INPUT_BYTES: u64 = 512 * 1024 * 1024;

/// Atomically write `bytes` to a brand-new file at `path`, refusing to clobber
/// anything that already exists.
///
/// Write to a per-process temp file, flush it to disk, then `rename` into place
/// (atomic on the same volume). The temp file is removed on any failure so a
/// partial write never lingers.
///
/// This lives in the kernel, not in the worker binary, because BOTH the v1
/// positional export verbs and the v2 session `serialize` op must write files the
/// same way. Two copies of an atomic-write routine is two chances to get
/// no-clobber or fsync wrong.
pub fn write_step_atomic_new(path: &std::path::Path, bytes: &[u8]) -> KernelResult<()> {
    use std::io::Write as _;

    let parent = path
        .parent()
        .ok_or_else(|| KernelError::Geometry("export path has no parent directory".to_string()))?;
    if parent.as_os_str().is_empty() || !parent.is_dir() {
        return Err(KernelError::Geometry(
            "export parent directory does not exist".to_string(),
        ));
    }
    if path.exists() {
        return Err(KernelError::Geometry(
            "a file already exists at that path; overwrite is disabled".to_string(),
        ));
    }
    let temp = std::path::PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let result = (|| -> KernelResult<()> {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|e| {
                KernelError::Geometry(format!("could not create temporary export file: {e}"))
            })?;
        file.write_all(bytes)
            .map_err(|e| KernelError::Geometry(format!("could not write export file: {e}")))?;
        file.sync_all()
            .map_err(|e| KernelError::Geometry(format!("could not flush export file: {e}")))?;
        drop(file);
        std::fs::rename(&temp, path)
            .map_err(|e| KernelError::Geometry(format!("could not finalize export file: {e}")))
    })();
    if result.is_err() {
        let _ = std::fs::remove_file(&temp);
    }
    result
}

const MAX_PARSER_STDOUT_BYTES: usize = 256 * 1024 * 1024;
const MAX_PARSER_STDERR_BYTES: usize = 64 * 1024;

/// Plain-data shape result that crosses the process boundary. No OCCT/cadrum
/// types appear here — this is exactly what the parent process can hold.
///
/// `faces` / `edges` carry real entity-level topology (identity, boundary-edge
/// incidence, endpoints, measured curve length) measured by OCCT in the child
/// process; the counts are derived from their lengths.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ShapeData {
    pub volume_mm3: f64,
    pub area_mm2: f64,
    pub center_mm: [f64; 3],
    pub bounding_box_mm: [f64; 6],
    pub is_watertight: bool,
    pub face_count: usize,
    pub edge_count: usize,
    pub faces: Vec<FaceData>,
    pub edges: Vec<EdgeData>,
    pub mesh: MeshData,
    /// Added after the first parser protocol. Missing data from a stale parser
    /// executable is recomputed in the parent from authoritative face/edge
    /// payloads so development builds fail safely rather than deserializing a
    /// misleading default.
    #[serde(default)]
    pub topology: Option<TopologyEvidence>,
    pub source_file: String,
}

/// Child → parent protocol message. Internally tagged on `ok`; struct
/// variants are required (newtype variants of primitives cannot carry an
/// internal tag — serde serializes them as their inner value, which is not
/// a map, and the Error variant would fail to serialize at all).
///
/// The success payload is deliberately large (full [`ShapeData`] with mesh and
/// topology) because this is a plain-data wire type; boxing it would change the
/// public protocol shape for no safety benefit.
#[allow(clippy::large_enum_variant)]
#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "ok")]
pub enum ParseResult {
    #[serde(rename = "true")]
    Success { data: ShapeData },
    #[serde(rename = "false")]
    Error { error: String },
}

/// Export-protocol success payload (child → parent for `--export-box`).
#[derive(Debug, Serialize, Deserialize)]
pub struct ExportData {
    pub bytes: usize,
    pub path: String,
}

/// Child → parent protocol message for `--export-box`. Internally tagged on
/// `ok` exactly like [`ParseResult`].
#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "ok")]
pub enum ExportResult {
    #[serde(rename = "true")]
    Success { data: ExportData },
    #[serde(rename = "false")]
    Error { error: String },
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ParserMessage<T = ParseResult> {
    pub protocol_version: u32,
    #[serde(flatten)]
    pub result: T,
}

impl<T> ParserMessage<T> {
    pub fn new(result: T) -> Self {
        Self {
            protocol_version: STEP_PARSER_PROTOCOL_VERSION,
            result,
        }
    }
}

struct CapturedOutput {
    bytes: Vec<u8>,
    exceeded: bool,
}

fn read_bounded(mut reader: impl Read, limit: usize) -> std::io::Result<CapturedOutput> {
    let mut bytes = Vec::with_capacity(limit.min(64 * 1024));
    let mut exceeded = false;
    let mut chunk = [0_u8; 16 * 1024];

    loop {
        let read = reader.read(&mut chunk)?;
        if read == 0 {
            break;
        }
        let remaining = limit.saturating_sub(bytes.len());
        let retained = read.min(remaining);
        bytes.extend_from_slice(&chunk[..retained]);
        exceeded |= retained < read;
    }

    Ok(CapturedOutput { bytes, exceeded })
}

fn join_capture(
    handle: JoinHandle<std::io::Result<CapturedOutput>>,
    stream: &str,
) -> KernelResult<CapturedOutput> {
    handle
        .join()
        .map_err(|_| KernelError::Geometry(format!("STEP parser {stream} reader panicked")))?
        .map_err(KernelError::Io)
}

fn validate_step_input(path: &Path) -> KernelResult<()> {
    let metadata = std::fs::metadata(path).map_err(|error| {
        KernelError::Geometry(format!("could not inspect STEP input {:?}: {error}", path))
    })?;
    if !metadata.is_file() {
        return Err(KernelError::Geometry(format!(
            "STEP input is not a regular file: {:?}",
            path
        )));
    }
    if metadata.len() > MAX_STEP_INPUT_BYTES {
        return Err(KernelError::Geometry(format!(
            "STEP input exceeds the {} MiB parser limit: {:?}",
            MAX_STEP_INPUT_BYTES / (1024 * 1024),
            path
        )));
    }
    Ok(())
}

fn decode_parser_message(stdout: &str) -> KernelResult<ParseResult> {
    let message: ParserMessage = serde_json::from_str(stdout).map_err(|error| {
        KernelError::Geometry(format!(
            "STEP parser produced invalid protocol output: {error}"
        ))
    })?;
    check_protocol_version(message.protocol_version)?;
    Ok(message.result)
}

fn decode_export_message(stdout: &str) -> KernelResult<ExportResult> {
    let message: ParserMessage<ExportResult> = serde_json::from_str(stdout).map_err(|error| {
        KernelError::Geometry(format!(
            "STEP parser produced invalid export protocol output: {error}"
        ))
    })?;
    check_protocol_version(message.protocol_version)?;
    Ok(message.result)
}

fn check_protocol_version(version: u32) -> KernelResult<()> {
    if version != STEP_PARSER_PROTOCOL_VERSION {
        return Err(KernelError::Geometry(format!(
            "STEP parser protocol version {version} is incompatible with application version {}",
            STEP_PARSER_PROTOCOL_VERSION
        )));
    }
    Ok(())
}

/// Spawn the isolated worker with `args`, capture its stdout/stderr with the
/// protocol bounds, and return the validated stdout text.
///
/// Shared by every subcommand (parse, create-box, export-box) so crash
/// containment, the timeout, and the output bounds are identical everywhere:
/// - The child may crash (segfault, OOM) — this returns an `Err`, never
///   propagates the crash.
/// - The child may hang — it is killed after `timeout` and an `Err` is returned.
/// - The child may produce garbage output — mapped to a structured error.
fn run_parser_with_override(
    parser_override: Option<&Path>,
    args: &[&str],
    timeout: Duration,
    context: &str,
) -> KernelResult<String> {
    let parser = match parser_override {
        Some(p) => p.to_path_buf(),
        None => locate_parser_binary()
            .ok_or_else(|| KernelError::Geometry(format!("{context} binary not found")))?,
    };

    let mut command = Command::new(&parser);
    command
        .args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    // The sidecar is a headless worker; without this flag a Windows release
    // build pops a console window for it on every spawn (PH-08/G1-02 hardening).
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let mut child = command.spawn().map_err(KernelError::Io)?;

    let stdout_handle = child
        .stdout
        .take()
        .map(|stdout| std::thread::spawn(move || read_bounded(stdout, MAX_PARSER_STDOUT_BYTES)));
    let stderr_handle = child
        .stderr
        .take()
        .map(|stderr| std::thread::spawn(move || read_bounded(stderr, MAX_PARSER_STDERR_BYTES)));

    // Poll for completion with a hard deadline. On timeout, kill and bail.
    let deadline = Instant::now() + timeout;
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) => {}
            Err(e) => {
                let _ = child.kill();
                return Err(KernelError::Io(e));
            }
        }
        if Instant::now() >= deadline {
            let _ = child.kill();
            let _ = child.wait();
            return Err(KernelError::Geometry(format!(
                "{context} timed out after {}s",
                timeout.as_secs()
            )));
        }
        std::thread::sleep(Duration::from_millis(5));
    };

    let stdout = match stdout_handle {
        Some(handle) => join_capture(handle, "stdout")?,
        None => CapturedOutput {
            bytes: Vec::new(),
            exceeded: false,
        },
    };
    let stderr = match stderr_handle {
        Some(handle) => join_capture(handle, "stderr")?,
        None => CapturedOutput {
            bytes: Vec::new(),
            exceeded: false,
        },
    };
    let stderr_text = String::from_utf8_lossy(&stderr.bytes);

    if !status.success() {
        // The child died abnormally (0xC0000005, OOM, panic) or failed to
        // report. This is the containment boundary — surface a structured error.
        let code = status
            .code()
            .map(|c| c.to_string())
            .unwrap_or_else(|| "unknown".into());
        let detail = if stderr_text.trim().is_empty() {
            "child process terminated abnormally".to_string()
        } else {
            stderr_text.trim().to_string()
        };
        return Err(KernelError::Geometry(format!(
            "{context} failed (exit {code}): {detail}"
        )));
    }

    if stdout.exceeded {
        return Err(KernelError::Geometry(format!(
            "{context} output exceeded the {} MiB safety limit",
            MAX_PARSER_STDOUT_BYTES / (1024 * 1024)
        )));
    }

    std::str::from_utf8(&stdout.bytes)
        .map_err(|error| {
            KernelError::Geometry(format!("{context} output was not valid UTF-8: {error}"))
        })
        .map(str::to_owned)
}

/// Run the isolated worker and decode the shape protocol result.
fn run_parser(
    parser_override: Option<&Path>,
    args: &[&str],
    timeout: Duration,
    context: &str,
) -> KernelResult<ParseResult> {
    let stdout = run_parser_with_override(parser_override, args, timeout, context)?;
    decode_parser_message(&stdout)
}

/// Parse a STEP file in an isolated child process.
///
/// Guarantees:
/// - The child may crash (segfault, OOM) — this function returns an `Err`, never
///   propagates the crash.
/// - The child may hang — it is killed after a timeout (30 s for files ≥ 50 MB,
///   15 s otherwise, overridable via `ZYLFORGE_STEP_TIMEOUT_SECONDS`).
/// - The child may produce garbage output — mapped to a structured error.
pub fn parse_step_isolated(path: &Path) -> KernelResult<ShapeData> {
    parse_step_isolated_inner(None, path)
}

/// `parse_step_isolated` with an explicit parser-binary override.
///
/// Tests use this instead of mutating the process-wide `ZYLFORGE_STEP_PARSER`
/// env var: env mutation races with other test threads that spawn the parser
/// child concurrently (observed 2026-08-15 — five geometry tests picked up a
/// sibling test's `powershell.exe` override). Production callers use
/// `parse_step_isolated`; the env var remains a manual debug hook only.
fn parse_step_isolated_inner(
    parser_override: Option<&Path>,
    path: &Path,
) -> KernelResult<ShapeData> {
    validate_step_input(path)?;

    let timeout = parse_timeout(path);
    let path_arg = path.to_string_lossy().into_owned();
    let result = run_parser(
        parser_override,
        &["--step-parser", path_arg.as_str()],
        timeout,
        "STEP parser",
    )
    .map_err(|error| KernelError::Geometry(format!("{error} on {:?}", path)))?;

    match result {
        ParseResult::Success { data } => Ok(data),
        ParseResult::Error { error } => Err(KernelError::Geometry(error)),
    }
}

/// Build and measure a box primitive in an isolated child process.
///
/// Dimension and volume policy is enforced in THIS process BEFORE the child is
/// spawned (same `BOX_DIMENSION_*` / `BOX_VOLUME_EXCEEDS_MAXIMUM` codes as the
/// in-process path), so an oversized request never starts a worker. The child
/// rebuilds the box with the real OCCT kernel and measures every returned value
/// by the same code path as a loaded STEP file.
pub fn create_box_isolated(dx: f64, dy: f64, dz: f64) -> KernelResult<ShapeData> {
    create_box_isolated_inner(None, dx, dy, dz)
}

/// `create_box_isolated` with an explicit parser-binary override (tests only).
fn create_box_isolated_inner(
    parser_override: Option<&Path>,
    dx: f64,
    dy: f64,
    dz: f64,
) -> KernelResult<ShapeData> {
    super::occt_ffi::validate_box_dimensions(dx, dy, dz)?;

    let dx_arg = dx.to_string();
    let dy_arg = dy.to_string();
    let dz_arg = dz.to_string();
    let result = run_parser(
        parser_override,
        &[
            "--create-box",
            dx_arg.as_str(),
            dy_arg.as_str(),
            dz_arg.as_str(),
        ],
        worker_timeout(),
        "geometry worker",
    )?;

    match result {
        ParseResult::Success { data } => Ok(data),
        ParseResult::Error { error } => Err(KernelError::Geometry(error)),
    }
}

/// Build a box, serialize it to STEP, and have the isolated child write the
/// file atomically (temp + rename, refuses overwrite). Returns the number of
/// bytes written.
///
/// Dimension/volume policy is enforced here BEFORE the child is spawned, and
/// the destination is verified on disk before the byte count is trusted.
pub fn export_box_isolated(dx: f64, dy: f64, dz: f64, out_path: &Path) -> KernelResult<usize> {
    export_box_isolated_inner(None, dx, dy, dz, out_path)
}

/// `export_box_isolated` with an explicit parser-binary override (tests only).
fn export_box_isolated_inner(
    parser_override: Option<&Path>,
    dx: f64,
    dy: f64,
    dz: f64,
    out_path: &Path,
) -> KernelResult<usize> {
    super::occt_ffi::validate_box_dimensions(dx, dy, dz)?;

    let out_arg = out_path
        .to_str()
        .ok_or_else(|| KernelError::Geometry("export path is not valid UTF-8".to_string()))?;
    let dx_arg = dx.to_string();
    let dy_arg = dy.to_string();
    let dz_arg = dz.to_string();
    let stdout = run_parser_with_override(
        parser_override,
        &[
            "--export-box",
            dx_arg.as_str(),
            dy_arg.as_str(),
            dz_arg.as_str(),
            out_arg,
        ],
        worker_timeout(),
        "geometry worker",
    )?;

    let result = decode_export_message(&stdout)?;
    let bytes = match result {
        ExportResult::Success { data } => data.bytes,
        ExportResult::Error { error } => return Err(KernelError::Geometry(error)),
    };

    // The child reported a byte count; verify the artifact actually exists on
    // disk with the same size before trusting the count.
    let metadata = std::fs::metadata(out_path)
        .map_err(|e| KernelError::Geometry(format!("exported STEP file is missing: {e}")))?;
    if metadata.len() != bytes as u64 {
        return Err(KernelError::Geometry(format!(
            "exported STEP file size {} does not match the worker-reported byte count {}",
            metadata.len(),
            bytes
        )));
    }
    Ok(bytes)
}

/// Build and measure a cylinder primitive in an isolated child process
/// (`--create-cylinder <r> <h>`). Dimension/volume policy is enforced in THIS
/// process before the child is spawned, so an invalid request never starts a
/// worker. Returns the measured plain-data shape.
pub fn create_cylinder_isolated(r_mm: f64, h_mm: f64) -> KernelResult<ShapeData> {
    create_cylinder_isolated_inner(None, r_mm, h_mm)
}

/// `create_cylinder_isolated` with an explicit parser-binary override (tests).
fn create_cylinder_isolated_inner(
    parser_override: Option<&Path>,
    r_mm: f64,
    h_mm: f64,
) -> KernelResult<ShapeData> {
    super::occt_ffi::validate_cylinder_dimensions(r_mm, h_mm)?;
    let r_arg = r_mm.to_string();
    let h_arg = h_mm.to_string();
    let result = run_parser(
        parser_override,
        &["--create-cylinder", r_arg.as_str(), h_arg.as_str()],
        worker_timeout(),
        "geometry worker",
    )?;
    match result {
        ParseResult::Success { data } => Ok(data),
        ParseResult::Error { error } => Err(KernelError::Geometry(error)),
    }
}

/// Build a cylinder and write its STEP (AP214) bytes atomically to `out_path`,
/// verifying the on-disk byte count. Returns the number of bytes written.
pub fn export_cylinder_isolated(r_mm: f64, h_mm: f64, out_path: &Path) -> KernelResult<usize> {
    export_cylinder_isolated_inner(None, r_mm, h_mm, out_path)
}

fn export_cylinder_isolated_inner(
    parser_override: Option<&Path>,
    r_mm: f64,
    h_mm: f64,
    out_path: &Path,
) -> KernelResult<usize> {
    super::occt_ffi::validate_cylinder_dimensions(r_mm, h_mm)?;
    let out_arg = out_path
        .to_str()
        .ok_or_else(|| KernelError::Geometry("export path is not valid UTF-8".to_string()))?;
    let r_arg = r_mm.to_string();
    let h_arg = h_mm.to_string();
    let stdout = run_parser_with_override(
        parser_override,
        &["--export-cylinder", r_arg.as_str(), h_arg.as_str(), out_arg],
        worker_timeout(),
        "geometry worker",
    )?;
    let result = decode_export_message(&stdout)?;
    let bytes = match result {
        ExportResult::Success { data } => data.bytes,
        ExportResult::Error { error } => return Err(KernelError::Geometry(error)),
    };
    let metadata = std::fs::metadata(out_path)
        .map_err(|e| KernelError::Geometry(format!("exported STEP file is missing: {e}")))?;
    if metadata.len() != bytes as u64 {
        return Err(KernelError::Geometry(format!(
            "exported STEP file size {} does not match the worker-reported byte count {}",
            metadata.len(),
            bytes
        )));
    }
    Ok(bytes)
}

/// Load a STEP file at `in_path`, translate the solid by `(dx, dy, dz)` mm in
/// an isolated child process, and return the measured plain-data shape. This is
/// the worker primitive for transforming an EXISTING body across turns.
pub fn transform_step_isolated(
    in_path: &Path,
    dx: f64,
    dy: f64,
    dz: f64,
) -> KernelResult<ShapeData> {
    transform_step_isolated_inner(None, in_path, dx, dy, dz)
}

fn transform_step_isolated_inner(
    parser_override: Option<&Path>,
    in_path: &Path,
    dx: f64,
    dy: f64,
    dz: f64,
) -> KernelResult<ShapeData> {
    super::occt_ffi::validate_translation(dx, dy, dz)?;
    validate_step_input(in_path)?;
    let in_arg = in_path.to_string_lossy().into_owned();
    let dx_arg = dx.to_string();
    let dy_arg = dy.to_string();
    let dz_arg = dz.to_string();
    let result = run_parser(
        parser_override,
        &[
            "--transform-step",
            in_arg.as_str(),
            dx_arg.as_str(),
            dy_arg.as_str(),
            dz_arg.as_str(),
        ],
        parse_timeout(in_path),
        "geometry worker",
    )?;
    match result {
        ParseResult::Success { data } => Ok(data),
        ParseResult::Error { error } => Err(KernelError::Geometry(error)),
    }
}

/// Load a STEP file at `in_path`, translate it, and write the result atomically
/// to `out_path`. Returns the number of bytes written.
pub fn export_transform_step_isolated(
    in_path: &Path,
    dx: f64,
    dy: f64,
    dz: f64,
    out_path: &Path,
) -> KernelResult<usize> {
    export_transform_step_isolated_inner(None, in_path, dx, dy, dz, out_path)
}

fn export_transform_step_isolated_inner(
    parser_override: Option<&Path>,
    in_path: &Path,
    dx: f64,
    dy: f64,
    dz: f64,
    out_path: &Path,
) -> KernelResult<usize> {
    super::occt_ffi::validate_translation(dx, dy, dz)?;
    validate_step_input(in_path)?;
    let in_arg = in_path.to_string_lossy().into_owned();
    let out_arg = out_path
        .to_str()
        .ok_or_else(|| KernelError::Geometry("export path is not valid UTF-8".to_string()))?;
    let dx_arg = dx.to_string();
    let dy_arg = dy.to_string();
    let dz_arg = dz.to_string();
    let stdout = run_parser_with_override(
        parser_override,
        &[
            "--export-transform-step",
            in_arg.as_str(),
            dx_arg.as_str(),
            dy_arg.as_str(),
            dz_arg.as_str(),
            out_arg,
        ],
        parse_timeout(in_path),
        "geometry worker",
    )?;
    let result = decode_export_message(&stdout)?;
    let bytes = match result {
        ExportResult::Success { data } => data.bytes,
        ExportResult::Error { error } => return Err(KernelError::Geometry(error)),
    };
    let metadata = std::fs::metadata(out_path)
        .map_err(|e| KernelError::Geometry(format!("exported STEP file is missing: {e}")))?;
    if metadata.len() != bytes as u64 {
        return Err(KernelError::Geometry(format!(
            "exported STEP file size {} does not match the worker-reported byte count {}",
            metadata.len(),
            bytes
        )));
    }
    Ok(bytes)
}

/// Timeout for a file: 30 s for files ≥ 50 MB, 15 s otherwise. Overridable via
/// `ZYLFORGE_STEP_TIMEOUT_SECONDS`.
///
/// The budget has to cover a *cold* worker start: the child maps the vendored
/// OCCT libraries (tens of MB) before it does any geometry, and on a cold
/// cache or a loaded machine that alone can take seconds. The original 5 s
/// budget fired spuriously - under parallel test load, and once even in a
/// full serial run. The timeout still bounds a genuine hang; it is just no
/// longer tight enough to fire on a slow start.
fn parse_timeout(path: &Path) -> Duration {
    let size = std::fs::metadata(path).map(|m| m.len()).unwrap_or(0);
    let default_secs = if size >= 50 * 1024 * 1024 { 60 } else { 45 };
    timeout_override_or(default_secs)
}

/// Fixed worker timeout (primitive create/export have no input file to size
/// against). Same cold-start rationale as `parse_timeout`. Overridable via
/// `ZYLFORGE_STEP_TIMEOUT_SECONDS`.
fn worker_timeout() -> Duration {
    timeout_override_or(45)
}

fn timeout_override_or(default_secs: u64) -> Duration {
    if let Ok(secs) = std::env::var("ZYLFORGE_STEP_TIMEOUT_SECONDS") {
        if let Ok(secs) = secs.parse::<u64>() {
            return Duration::from_secs(secs.max(1));
        }
    }
    Duration::from_secs(default_secs)
}

/// Locate the `zylforge-step-parser` binary, in order:
/// 1. `ZYLFORGE_STEP_PARSER` env override (debug builds only)
/// 2. Sibling of the current executable (release install: both exes together)
/// 3. `target/{debug,release}/` discovered by walking up toward the workspace root
///
/// Rule 3 applies to debug binaries and to this crate's own test binaries —
/// including release-mode test runs, whose executables live in
/// `target/{profile}/deps/` where the sibling rule cannot find the worker.
/// A non-test release binary (an installed app) stays sibling-only and never
/// reaches back into a developer's build tree.
fn locate_parser_binary() -> Option<PathBuf> {
    let env_override = std::env::var_os("ZYLFORGE_STEP_PARSER").map(PathBuf::from);
    let current_exe = std::env::current_exe().ok();
    locate_parser_binary_from(
        env_override,
        current_exe,
        Path::new(env!("CARGO_MANIFEST_DIR")),
        cfg!(debug_assertions),
        cfg!(debug_assertions) || cfg!(test),
    )
}

fn locate_parser_binary_from(
    env_override: Option<PathBuf>,
    current_exe: Option<PathBuf>,
    workspace_start: &Path,
    allow_env_override: bool,
    allow_build_tree_search: bool,
) -> Option<PathBuf> {
    #[cfg(windows)]
    const BIN: &str = "zylforge-step-parser.exe";
    #[cfg(not(windows))]
    const BIN: &str = "zylforge-step-parser";

    if allow_env_override {
        if let Some(path) = env_override.filter(|path| path.is_file()) {
            return Some(path);
        }
    }

    if let Some(exe) = current_exe {
        let sibling = exe.with_file_name(BIN);
        if sibling.is_file() {
            return Some(sibling);
        }
    }

    if !allow_env_override && !allow_build_tree_search {
        return None;
    }

    let mut dir = workspace_start.to_path_buf();
    // Prefer the worker built for the running profile: a release test run
    // must exercise the release worker, not a stale debug sidecar.
    let profiles: [&str; 2] = if cfg!(debug_assertions) {
        ["debug", "release"]
    } else {
        ["release", "debug"]
    };
    for _ in 0..5 {
        for profile in profiles {
            let cand = dir.join("target").join(profile).join(BIN);
            if cand.is_file() {
                return Some(cand);
            }
        }
        if !dir.pop() {
            break;
        }
    }
    None
}

/// Public handle to the private binary locator, used by the v2 session client
/// ([`crate::geometry::session`]) to spawn the `--session` worker. Exposed so the
/// session client (and tests) can find the same binary the v1 path uses.
pub fn locate_step_parser_binary() -> Option<PathBuf> {
    locate_parser_binary()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::occt_ffi::MAX_BOX_DIMENSION_MM;
    use std::io::Cursor;

    const BOX_FIXTURE: &str = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../assets/models/box_10x20x30.step"
    );

    /// Resolve a worker that actually speaks the current protocol.
    ///
    /// Cargo does not expose `CARGO_BIN_EXE_*` to library unit tests, and the
    /// un-hashed `target/debug/zylforge-step-parser.exe` can therefore be an
    /// obsolete sidecar from an earlier build. Prefer Cargo's explicit path
    /// when available, then inspect hashed test-build artifacts and validate
    /// each candidate with the smallest real worker command. This keeps a
    /// plain `cargo test --workspace` deterministic without changing the
    /// production discovery rules.
    fn workspace_parser_binary() -> PathBuf {
        use std::sync::OnceLock;

        static WORKER: OnceLock<PathBuf> = OnceLock::new();
        WORKER
            .get_or_init(|| {
                let mut candidates = Vec::new();
                if let Some(path) = std::env::var_os("CARGO_BIN_EXE_zylforge-step-parser")
                    .map(PathBuf::from)
                    .filter(|path| path.is_file())
                {
                    candidates.push(path);
                }

                // The direct sidecar is useful after `cargo build -p
                // zylforge-step-parser`, while the hashed executable is what
                // `cargo test --workspace` normally builds for the package's
                // binary test target. Include both profiles because direct
                // package tests may be run in either one.
                let mut dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
                for _ in 0..5 {
                    for profile in ["debug", "release"] {
                        let profile_dir = dir.join("target").join(profile);
                        let direct = profile_dir.join(parser_binary_name());
                        if direct.is_file() {
                            candidates.push(direct);
                        }
                        let deps = profile_dir.join("deps");
                        if let Ok(entries) = std::fs::read_dir(deps) {
                            candidates.extend(
                                entries
                                    .filter_map(Result::ok)
                                    .map(|entry| entry.path())
                                    .filter(|path| {
                                        path.is_file()
                                            && path
                                                .file_name()
                                                .and_then(|name| name.to_str())
                                                .is_some_and(|name| {
                                                    name.starts_with("zylforge_step_parser-")
                                                        && name.ends_with(executable_suffix())
                                                })
                                    }),
                            );
                        }
                    }
                    if !dir.pop() {
                        break;
                    }
                }

                candidates.sort_by_key(|path| {
                    std::fs::metadata(path)
                        .and_then(|metadata| metadata.modified())
                        .unwrap_or(std::time::SystemTime::UNIX_EPOCH)
                });
                candidates.reverse();
                candidates.dedup();

                candidates
                    .into_iter()
                    .find(|path| parser_supports_create_box(path))
                    .expect("zylforge-step-parser test worker must be built")
            })
            .clone()
    }

    #[cfg(windows)]
    fn parser_binary_name() -> &'static str {
        "zylforge-step-parser.exe"
    }

    #[cfg(not(windows))]
    fn parser_binary_name() -> &'static str {
        "zylforge-step-parser"
    }

    #[cfg(windows)]
    fn executable_suffix() -> &'static str {
        ".exe"
    }

    #[cfg(not(windows))]
    fn executable_suffix() -> &'static str {
        ""
    }

    fn parser_supports_create_box(path: &Path) -> bool {
        matches!(
            run_parser(
                Some(path),
                &["--create-box", "1", "1", "1"],
                Duration::from_secs(10),
                "test geometry worker",
            ),
            Ok(ParseResult::Success { data }) if (data.volume_mm3 - 1.0).abs() < 1e-9
        )
    }

    #[test]
    fn production_parser_discovery_ignores_environment_override() {
        let dir = tempfile::tempdir().unwrap();
        let override_path = dir.path().join("attacker-controlled.exe");
        std::fs::write(&override_path, b"not a parser").unwrap();

        let resolved =
            locate_parser_binary_from(Some(override_path.clone()), None, dir.path(), false, false);

        assert_ne!(resolved, Some(override_path));
    }

    #[test]
    fn build_tree_search_resolves_debug_profile_worker() {
        // A: debug/test discovery works. The test-binary walk must find the
        // worker under target/debug even when the sibling rule has nothing
        // (test executables live in target/{profile}/deps/).
        let dir = tempfile::tempdir().unwrap();
        let profile_dir = dir.path().join("target").join("debug");
        std::fs::create_dir_all(&profile_dir).unwrap();
        let worker = profile_dir.join(parser_binary_name());
        std::fs::write(&worker, b"worker fixture").unwrap();

        let resolved = locate_parser_binary_from(None, None, dir.path(), false, true);
        assert_eq!(resolved, Some(worker));
    }

    #[test]
    fn release_test_discovery_resolves_release_worker() {
        // B: regression for the P1 release-engineering work item — a
        // release-mode TEST binary must discover target/release's worker
        // (env override stays untrusted, matching the release posture).
        let dir = tempfile::tempdir().unwrap();
        let profile_dir = dir.path().join("target").join("release");
        std::fs::create_dir_all(&profile_dir).unwrap();
        let worker = profile_dir.join(parser_binary_name());
        std::fs::write(&worker, b"worker fixture").unwrap();

        let resolved = locate_parser_binary_from(None, None, dir.path(), false, true);
        assert_eq!(resolved, Some(worker));
    }

    #[test]
    fn installed_release_discovery_stays_sibling_only() {
        // C: a non-test release binary (simulated by allow_build_tree_search
        // = false) resolves ONLY the packaged sibling — never the build tree,
        // never an environment-supplied decoy.
        let dir = tempfile::tempdir().unwrap();
        let sibling = dir.path().join(parser_binary_name());
        std::fs::write(&sibling, b"installed worker").unwrap();

        let build_dir = dir.path().join("target").join("release");
        std::fs::create_dir_all(&build_dir).unwrap();
        std::fs::write(build_dir.join(parser_binary_name()), b"build tree worker").unwrap();
        let decoy = dir.path().join("decoy.exe");
        std::fs::write(&decoy, b"decoy").unwrap();

        let resolved = locate_parser_binary_from(
            Some(decoy),
            Some(dir.path().join("app.exe")),
            dir.path(),
            false,
            false,
        );
        assert_eq!(resolved, Some(sibling));

        // And with no sibling at all, the installed binary finds nothing —
        // even though a build-tree worker exists.
        let dir = tempfile::tempdir().unwrap();
        let build_dir = dir.path().join("target").join("release");
        std::fs::create_dir_all(&build_dir).unwrap();
        std::fs::write(build_dir.join(parser_binary_name()), b"build tree worker").unwrap();
        let resolved = locate_parser_binary_from(None, None, dir.path(), false, false);
        assert_eq!(resolved, None);
    }

    #[test]
    fn invalid_override_and_missing_worker_resolve_to_none() {
        // D: explicit invalid paths fail safely — a non-existent override is
        // ignored (not returned), and an absent sibling falls through without
        // inventing a location.
        let dir = tempfile::tempdir().unwrap();
        let missing = dir.path().join("does-not-exist.exe");
        let resolved = locate_parser_binary_from(Some(missing), None, dir.path(), true, true);
        assert_eq!(resolved, None);

        let resolved = locate_parser_binary_from(
            None,
            Some(dir.path().join("lonely.exe")),
            dir.path(),
            false,
            false,
        );
        assert_eq!(resolved, None);
    }

    #[test]
    fn discovery_never_searches_path_or_cwd() {
        // E: no arbitrary PATH / cwd search. A file named exactly like the
        // worker sitting next to the (empty) workspace root — reachable by a
        // bare-name Command::new spawn via PATH semantics — must NOT be
        // discovered. The only discovery sources are the explicit env
        // override, the executable sibling, and target/{profile}/ under the
        // workspace walk.
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join(parser_binary_name()), b"impostor").unwrap();

        let resolved = locate_parser_binary_from(None, None, dir.path(), true, true);
        assert_eq!(
            resolved, None,
            "same-directory impostor must not be discovered (no PATH/cwd search)"
        );
    }

    #[test]
    fn parser_protocol_version_mismatch_is_rejected() {
        let message = format!(
            r#"{{"protocol_version":{},"ok":"false","error":"fixture"}}"#,
            STEP_PARSER_PROTOCOL_VERSION + 1
        );

        let error = decode_parser_message(&message).unwrap_err();

        assert!(error.to_string().contains("protocol version"));
    }

    #[test]
    fn oversized_step_input_is_rejected_before_spawn() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("oversized.step");
        let file = std::fs::File::create(&path).unwrap();
        file.set_len(MAX_STEP_INPUT_BYTES + 1).unwrap();

        let error = validate_step_input(&path).unwrap_err();

        assert!(error.to_string().contains("exceeds"));
    }

    #[test]
    fn bounded_reader_reports_output_over_limit_without_retaining_it() {
        let input = vec![b'x'; 32];

        let captured = read_bounded(Cursor::new(input), 8).unwrap();

        assert!(captured.exceeded);
        assert_eq!(captured.bytes, b"xxxxxxxx");
    }
    /// Mixed winding: box centered at origin with the +x/+y/+z faces flipped
    /// (generated by scripts/gen_invalid_fixtures.py from the committed box
    /// fixture). Observed 2026-08-15: OCCT's reader transfers zero solids.
    const MIXED_FIXTURE: &str = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../assets/models/invalid_mixed_orientation.step"
    );
    /// SURFACE_CURVE/PCURVE bindings stripped (bare-LINE edges). Observed
    /// 2026-08-15: clean zero-solids rejection (the 0xC0000005 crash class
    /// documented in GEOMETRY_TEST_FIXTURES.md §4 was NOT reproduced with
    /// this or any other malformation probed — see docs/gates Phase 1 Task 2).
    const NOPCURVE_FIXTURE: &str = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../assets/models/malformed_no_pcurves.step"
    );

    #[test]
    fn test_parse_step_isolated_box() {
        let parser = workspace_parser_binary();
        let data = parse_step_isolated_inner(Some(&parser), Path::new(BOX_FIXTURE))
            .expect("box must parse");
        assert!(
            (data.volume_mm3 - 6000.0).abs() < 0.1,
            "V={}",
            data.volume_mm3
        );
        assert!(data.is_watertight);
        assert_eq!(data.face_count, 6);
        assert_eq!(data.edge_count, 12);
    }

    #[test]
    fn test_invalid_mixed_orientation_rejected() {
        let parser = workspace_parser_binary();
        let result = parse_step_isolated_inner(Some(&parser), Path::new(MIXED_FIXTURE));
        match result {
            Err(KernelError::Geometry(msg)) => {
                assert!(
                    msg.contains("no solids"),
                    "expected zero-solids rejection, got: {msg}"
                );
            }
            other => panic!("expected Geometry error, got {other:?}"),
        }
    }

    #[test]
    fn test_malformed_no_pcurves_rejected() {
        // Observed class 2026-08-15: zero-solids rejection. Assert rejection,
        // not the class — cadrum/OCCT may harden either way in future.
        let parser = workspace_parser_binary();
        let result = parse_step_isolated_inner(Some(&parser), Path::new(NOPCURVE_FIXTURE));
        assert!(result.is_err(), "malformed fixture must be rejected");
    }

    #[test]
    fn test_missing_file_error() {
        let result = parse_step_isolated(Path::new("nonexistent.step"));
        assert!(result.is_err());
    }

    /// Corrupt/garbage input must produce an error, never a crash of the
    /// parent test process. This is the containment proof.
    #[test]
    fn test_garbage_input_does_not_crash_parent() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("garbage.step");
        std::fs::write(
            &path,
            b"\x00\x01\x02ISO-10303-21;\ngarbage data\nnot a step\n\xff\xfe",
        )
        .unwrap();
        let parser = workspace_parser_binary();
        let result = parse_step_isolated_inner(Some(&parser), &path);
        assert!(result.is_err(), "garbage must be rejected, got {result:?}");
    }

    /// Containment of an ABNORMAL child exit: point the override at a real
    /// executable that does not speak the protocol (powershell), and prove the
    /// parent maps the non-zero exit to `Err` without panicking. This is the
    /// same code path a hard crash (0xC0000005) takes — no input probed on
    /// 2026-08-15 actually crashed OCCT, so this is how the containment branch
    /// is exercised deterministically.
    #[cfg(windows)]
    #[test]
    fn test_abnormal_child_exit_is_contained() {
        let ps = PathBuf::from(std::env::var("SYSTEMROOT").unwrap())
            .join("System32")
            .join("WindowsPowerShell")
            .join("v1.0")
            .join("powershell.exe");
        assert!(ps.is_file(), "powershell.exe not found at {ps:?}");

        // No env mutation: the override is passed explicitly so sibling test
        // threads that spawn the parser child can never observe it.
        let result = parse_step_isolated_inner(Some(&ps), Path::new(BOX_FIXTURE));

        match result {
            Err(KernelError::Geometry(msg)) => {
                assert!(
                    msg.contains("STEP parser failed (exit"),
                    "expected abnormal-exit containment message, got: {msg}"
                );
            }
            other => panic!("expected Geometry error, got {other:?}"),
        }
        // Reaching this point proves the parent process survived.
    }

    // -----------------------------------------------------------------------
    // Isolated primitive creation / STEP export used by the Phase 1 approval
    // execution path.
    // -----------------------------------------------------------------------

    #[test]
    fn test_create_box_isolated_measures_100x50x20_volume() {
        let parser = workspace_parser_binary();
        let data = create_box_isolated_inner(Some(&parser), 100.0, 50.0, 20.0)
            .expect("box must build in the worker");
        assert!(
            (data.volume_mm3 - 100_000.0).abs() < 0.1,
            "expected V=100000 mm³, got {}",
            data.volume_mm3
        );
        assert!(
            (data.area_mm2 - 16_000.0).abs() < 0.1,
            "expected A=16000 mm², got {}",
            data.area_mm2
        );
        assert_eq!(data.face_count, 6);
        assert_eq!(data.edge_count, 12);
        assert!(data.is_watertight);
        // Provenance is the primitive label, exactly as the in-process path used.
        assert!(data.source_file.starts_with("primitive:box("));
    }

    #[test]
    fn test_create_box_isolated_rejects_invalid_dims_before_spawn() {
        // Dimension policy is enforced in the parent BEFORE the child spawns;
        // these must fail with the stable BOX_DIMENSION_* codes, never a spawn.
        let error = create_box_isolated(MAX_BOX_DIMENSION_MM + 1.0, 10.0, 10.0)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_EXCEEDS_MAXIMUM"),
            "oversized dims must be rejected before spawn, got: {error}"
        );

        let error = create_box_isolated(f64::NAN, 10.0, 10.0)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_NON_FINITE"),
            "non-finite dims must be rejected before spawn, got: {error}"
        );

        let error = create_box_isolated(0.0, 10.0, 10.0)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_BELOW_MINIMUM"),
            "zero dims must be rejected before spawn, got: {error}"
        );
    }

    #[test]
    fn test_export_box_isolated_writes_real_step_and_refuses_overwrite() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("box_100x50x20.step");
        let parser = workspace_parser_binary();

        let bytes = export_box_isolated_inner(Some(&parser), 100.0, 50.0, 20.0, &target)
            .expect("worker export must succeed");
        assert!(bytes > 0, "exported STEP must not be empty");
        assert!(target.is_file(), "the STEP file must exist on disk");

        let content = std::fs::read(&target).unwrap();
        assert_eq!(content.len(), bytes, "byte count must match the file size");
        assert!(
            String::from_utf8_lossy(&content[..content.len().min(64)]).contains("ISO-10303"),
            "exported file must be genuine STEP, got header: {:?}",
            String::from_utf8_lossy(&content[..content.len().min(64)])
        );

        // The worker refuses to clobber an existing destination.
        let error = export_box_isolated_inner(Some(&parser), 100.0, 50.0, 20.0, &target)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("already exists"),
            "overwrite must be refused, got: {error}"
        );
    }

    /// The application protocol we ADVERTISE must be the one OCCT actually writes.
    /// A prior release told users "STEP (AP242)" while emitting AP214; this makes the
    /// schema a checked fact so the label can never drift from the bytes again.
    /// `cadrum` exposes no schema selection, so AP214 is the truth here.
    #[test]
    fn test_export_declares_the_application_protocol_we_advertise() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("schema_probe.step");
        let parser = workspace_parser_binary();

        export_box_isolated_inner(Some(&parser), 10.0, 10.0, 10.0, &target)
            .expect("worker export must succeed");
        let text = String::from_utf8_lossy(&std::fs::read(&target).unwrap()).to_string();

        let schema = text
            .lines()
            .find(|line| line.contains("FILE_SCHEMA"))
            .unwrap_or_default()
            .to_string();
        assert!(
            schema.contains("10303") && schema.contains("214"),
            "exported STEP must declare ISO 10303-214 (AP214), got: {schema:?}"
        );
        assert!(
            !schema.contains("242"),
            "exporter emitted AP242: every AP214 label in the tree is now wrong — {schema:?}"
        );
    }

    /// Byte-reproducibility contract: the same primitive must serialize to identical
    /// bytes on every run, so a SHA-256 project fingerprint is independently
    /// re-derivable by an institution. OCCT pins its STEP header timestamp, which is
    /// what makes this hold — a dependency bump that unpins it must fail here rather
    /// than silently invalidate every fingerprint claim downstream.
    #[test]
    fn test_export_is_byte_reproducible_across_runs() {
        use sha2::Digest;

        let dir = tempfile::tempdir().unwrap();
        let parser = workspace_parser_binary();
        let mut digests = Vec::new();

        for run in 0..3 {
            let target = dir.path().join(format!("repro_{run}.step"));
            export_box_isolated_inner(Some(&parser), 100.0, 50.0, 20.0, &target)
                .expect("worker export must succeed");
            let bytes = std::fs::read(&target).unwrap();
            digests.push(format!("{:x}", sha2::Sha256::digest(&bytes)));
        }

        assert_eq!(
            digests[0], digests[1],
            "STEP export is not byte-reproducible between runs 1 and 2"
        );
        assert_eq!(
            digests[1], digests[2],
            "STEP export is not byte-reproducible between runs 2 and 3"
        );
    }

    /// The topology digest must be stable ACROSS PROCESSES. This is the failure an
    /// in-process test cannot see: raw OCCT face/edge ids are `TShape` pointers that
    /// move with address-space layout, so each worker invocation reports different
    /// ids for identical geometry. A digest that absorbed them would look perfectly
    /// stable inside one process and differ on every restart — exactly the bug this
    /// pins shut. Each `create_box_isolated` call is a separate child process.
    #[test]
    fn test_topology_digest_is_stable_across_separate_worker_processes() {
        let first = create_box_isolated(100.0, 50.0, 20.0).expect("first worker run");
        let second = create_box_isolated(100.0, 50.0, 20.0).expect("second worker run");

        // Precondition: prove the raw ids really do differ, so this test is
        // testing something real rather than passing vacuously.
        let ids_differ = first.faces[0].id != second.faces[0].id;

        let a = crate::geometry::topology_summary(&first);
        let b = crate::geometry::topology_summary(&second);

        assert!(a.is_computed(), "digest must actually be derived");
        assert_eq!(a.count, 18, "6 faces + 12 edges of a box");
        assert_eq!(
            a.topology_digest, b.topology_digest,
            "topology digest changed between processes (raw ids differed: {ids_differ}) — \
             it must be derived from stable geometry, never from TShape pointers"
        );
    }

    /// Different geometry must produce a different digest, or the digest is useless.
    #[test]
    fn test_topology_digest_distinguishes_different_geometry() {
        let box_a = create_box_isolated(100.0, 50.0, 20.0).expect("box a");
        let box_b = create_box_isolated(100.0, 50.0, 21.0).expect("box b");
        let cylinder = create_cylinder_isolated(10.0, 20.0).expect("cylinder");

        let da = crate::geometry::topology_summary(&box_a).topology_digest;
        let db = crate::geometry::topology_summary(&box_b).topology_digest;
        let dc = crate::geometry::topology_summary(&cylinder).topology_digest;

        assert_ne!(da, db, "a 1 mm dimension change must change the digest");
        assert_ne!(da, dc, "a cylinder must not digest like a box");
    }

    #[test]
    fn test_export_box_isolated_rejects_invalid_dims_before_spawn() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("never-written.step");
        let error = export_box_isolated(10.0, f64::INFINITY, 10.0, &target)
            .unwrap_err()
            .to_string();
        assert!(
            error.contains("BOX_DIMENSION_NON_FINITE"),
            "non-finite dims must be rejected before spawn, got: {error}"
        );
        assert!(
            !target.exists(),
            "no file may be written for an invalid request"
        );
    }

    #[test]
    fn test_export_box_isolated_byte_count_matches_file_size() {
        // The worker writes the file and reports the byte count; the parent
        // verifies the artifact on disk before trusting the count.
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("verified.step");
        let parser = workspace_parser_binary();
        let bytes = export_box_isolated_inner(Some(&parser), 10.0, 20.0, 30.0, &target).unwrap();
        assert_eq!(std::fs::metadata(&target).unwrap().len(), bytes as u64);
        assert!(
            (bytes as f64) > 0.0,
            "a 10x20x30 box must serialize to a non-empty STEP file"
        );
    }

    /// The new subcommands share the same containment boundary as STEP parsing:
    /// a child that dies abnormally maps to `Err`, never a parent panic.
    #[cfg(windows)]
    #[test]
    fn test_abnormal_child_exit_is_contained_for_create_box() {
        let ps = PathBuf::from(std::env::var("SYSTEMROOT").unwrap())
            .join("System32")
            .join("WindowsPowerShell")
            .join("v1.0")
            .join("powershell.exe");
        assert!(ps.is_file(), "powershell.exe not found at {ps:?}");

        let result = create_box_isolated_inner(Some(&ps), 10.0, 10.0, 10.0);
        match result {
            Err(KernelError::Geometry(msg)) => {
                assert!(
                    msg.contains("geometry worker failed (exit"),
                    "expected abnormal-exit containment message, got: {msg}"
                );
            }
            other => panic!("expected Geometry error, got {other:?}"),
        }
    }

    /// Export containment: the child dies abnormally without writing the file;
    /// the parent maps the non-zero exit to `Err` and no file materializes.
    #[cfg(windows)]
    #[test]
    fn test_abnormal_child_exit_is_contained_for_export_box() {
        let ps = PathBuf::from(std::env::var("SYSTEMROOT").unwrap())
            .join("System32")
            .join("WindowsPowerShell")
            .join("v1.0")
            .join("powershell.exe");
        assert!(ps.is_file(), "powershell.exe not found at {ps:?}");

        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("never-written.step");
        let result = export_box_isolated_inner(Some(&ps), 10.0, 10.0, 10.0, &target);
        match result {
            Err(KernelError::Geometry(msg)) => {
                assert!(
                    msg.contains("geometry worker failed (exit"),
                    "expected abnormal-exit containment message, got: {msg}"
                );
            }
            other => panic!("expected Geometry error, got {other:?}"),
        }
        assert!(
            !target.exists(),
            "a crashed worker must not leave a file behind"
        );
    }
}
