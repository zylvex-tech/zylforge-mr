//! Durable persistence for native v3 model definitions.
//!
//! Provides the disk boundary between an in-memory [`Model`] and a persisted
//! v3 JSON document. The file format is the same v3 schema produced by
//! [`serde_v3::to_v3_document`]; no format conversion or wrapping occurs.
//!
//! # Atomic write strategy
//!
//! Saves write to a temporary file (same directory, `.tmp` suffix), call
//! `sync_all`, then `rename` into place. On any failure the temp file is
//! removed so a corrupt destination never lingers. Overwrite of an existing
//! file is permitted (unlike STEP export which refuses clobbering) because
//! model saves are expected to update in place.

use crate::model::regenerate::{regenerate_model, RegenerationResult};
use crate::model::serde_v3::{from_v3_document, to_v3_document};
use crate::model::{Model, ProjectId};
use crate::{KernelError, KernelResult};
use std::path::Path;

/// Maximum persisted model document size (10 MiB).
const MAX_MODEL_DOCUMENT_BYTES: usize = 10 * 1024 * 1024;

/// Persist a v3 model definition to disk atomically.
///
/// The file content is the v3 JSON document produced by
/// [`to_v3_document`] — no wrapping, no envelope, no approval material.
///
/// # Errors
///
/// Returns `Err` if serialization fails, the parent directory is missing,
/// or the atomic write cannot complete. On error the destination file is
/// never left in a partially written state.
pub fn save_v3_model_document(
    path: &Path,
    project_id: &ProjectId,
    model: &Model,
) -> KernelResult<()> {
    let document = to_v3_model_json(project_id, model)?;
    write_json_atomic(path, &document)
}

/// Load a v3 model definition from disk.
///
/// Reads the file, parses JSON, and validates through
/// [`from_v3_document`]. Malformed JSON, unsupported schema versions, or
/// structurally invalid model data are rejected with a typed error.
/// No silent repair of corrupted engineering data occurs.
pub fn load_v3_model_document(path: &Path) -> KernelResult<Model> {
    let bytes = std::fs::read(path).map_err(|e| {
        KernelError::Planning(format!(
            "load model document: cannot read {}: {e}",
            path.display()
        ))
    })?;
    if bytes.len() > MAX_MODEL_DOCUMENT_BYTES {
        return Err(KernelError::Planning(format!(
            "load model document: file is {} bytes, exceeds {} byte limit",
            bytes.len(),
            MAX_MODEL_DOCUMENT_BYTES
        )));
    }
    let value: serde_json::Value = serde_json::from_slice(&bytes).map_err(|e| {
        KernelError::Planning(format!(
            "load model document: malformed JSON in {}: {e}",
            path.display()
        ))
    })?;
    from_v3_document(&value).map_err(|e| {
        KernelError::Planning(format!(
            "load model document: invalid v3 model in {}: {e}",
            path.display()
        ))
    })
}

/// Regenerate a model from a persisted v3 file using a fresh approval authority.
///
/// This is the production restart path: load from disk, then regenerate with
/// a new process-local authority. Proves that durable persistence does not
/// require persisted approval material.
pub fn reopen_and_regenerate(path: &Path) -> KernelResult<RegenerationResult> {
    let model = load_v3_model_document(path)?;
    let authority = crate::approval::ApprovalAuthority::generate();
    regenerate_model(&model, &authority)
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/// Serialize a model to v3 JSON via the canonical serialization path.
fn to_v3_model_json(project_id: &ProjectId, model: &Model) -> KernelResult<String> {
    let value = to_v3_document(project_id, model);
    serde_json::to_string_pretty(&value).map_err(|e| {
        KernelError::Planning(format!(
            "save model document: failed to serialize v3 JSON: {e}"
        ))
    })
}

/// Write a JSON string to `path` with safe existing-file replacement.
///
/// # Replacement strategy (recoverable transaction)
///
/// When the destination already exists, the sequence is:
///
/// 1. Write and `sync_all` a new temp file.
/// 2. Copy the existing destination to a `.bak` sidecar (recovery state).
/// 3. Remove the existing destination.
/// 4. Rename the temp file into place.
/// 5. On rename failure: restore the `.bak` copy to the destination.
/// 6. On any failure: remove the temp file; the `.bak` sidecar is left
///    for manual recovery if the restore also failed.
///
/// This is **not** a single atomic filesystem operation. It is a
/// recoverable replacement transaction that protects the last known-good
/// file if finalization fails.
///
/// # Recovery sidecar (`.bak`)
///
/// The `.bak` file is **recovery state**, not disposable stale data. It is
/// only created during an active replacement transaction (step 2) and only
/// removed after a successful replacement (step 6, success path). It is
/// never deleted before a new transaction begins.
///
/// If a previous transaction was interrupted, the `.bak` may contain the
/// last known-good project. The writer detects this condition and refuses
/// to proceed, preventing destruction of recoverable engineering data.
///
/// # Crash durability window
///
/// A crash between step 3 (remove destination) and step 4 (rename) leaves
/// both a `.bak` and a `.tmp` file; the destination is absent. This is the
/// same durability window as `atomic_replace_project` in
/// `commands/projects.rs`.
fn write_json_atomic(path: &Path, json: &str) -> KernelResult<()> {
    use std::io::Write as _;

    let parent = path.parent().ok_or_else(|| {
        KernelError::Planning(format!(
            "save model document: path {} has no parent directory",
            path.display()
        ))
    })?;
    if parent.as_os_str().is_empty() || !parent.is_dir() {
        return Err(KernelError::Planning(format!(
            "save model document: parent directory {} does not exist",
            parent.display()
        )));
    }

    let temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
    let backup = PathBuf::from(format!("{}.bak", path.display()));

    // CASE B: destination missing, recovery backup exists.
    // This indicates a previously interrupted replacement. The backup may
    // contain the last known-good engineering project. Do NOT destroy it.
    if !path.exists() && backup.exists() {
        return Err(KernelError::Planning(format!(
            "save model document: destination {} is missing but recovery backup {} exists — \
             manual recovery required before saving",
            path.display(),
            backup.display()
        )));
    }

    // Remove stale temp from a previous failed attempt (same destination,
    // same process or a crashed prior attempt). Temp files are disposable
    // candidates; they are NOT recovery state.
    if temp.exists() {
        let _ = std::fs::remove_file(&temp);
    }

    let result = (|| -> KernelResult<()> {
        // 1. Write new contents to temp.
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp)
            .map_err(|e| {
                KernelError::Planning(format!(
                    "save model document: could not create temp file {}: {e}",
                    temp.display()
                ))
            })?;
        file.write_all(json.as_bytes()).map_err(|e| {
            KernelError::Planning(format!(
                "save model document: could not write temp file: {e}"
            ))
        })?;
        file.sync_all().map_err(|e| {
            KernelError::Planning(format!("save model document: could not flush to disk: {e}"))
        })?;
        drop(file);

        // 2–4. Replace existing destination with backup/rollback.
        if path.exists() {
            // 2. Back up the existing known-good file (overwrites any prior
            //    stale .bak — this is safe because the destination is live).
            std::fs::copy(path, &backup).map_err(|e| {
                KernelError::Planning(format!(
                    "save model document: could not back up {}: {e}",
                    path.display()
                ))
            })?;
            // 3. Remove the existing destination.
            std::fs::remove_file(path).map_err(|e| {
                KernelError::Planning(format!(
                    "save model document: could not remove old file {}: {e}",
                    path.display()
                ))
            })?;
        }
        // 4. Rename temp into place; on failure, attempt rollback.
        std::fs::rename(&temp, path).map_err(|e| {
            // Rollback: restore backup if destination is now absent.
            if backup.exists() && !path.exists() {
                let _ = std::fs::copy(&backup, path);
            }
            KernelError::Planning(format!(
                "save model document: could not finalize {}: {e}",
                path.display()
            ))
        })
    })();

    if result.is_err() {
        let _ = std::fs::remove_file(&temp);
    } else {
        // Success: clean up the backup sidecar.
        let _ = std::fs::remove_file(&backup);
    }
    result
}

use std::path::PathBuf;

#[cfg(test)]
mod tests {
    use super::*;
    use crate::approval::ApprovalAuthority;
    use crate::model::regenerate::regenerate_model;
    use crate::model::{
        EdgeSetValue, Feature, FeatureId, FeatureKind, Model, ModelId, ParameterValue, ProfileValue,
    };

    use std::sync::atomic::{AtomicU64, Ordering};

    static DIR_SEQ: AtomicU64 = AtomicU64::new(0);

    fn tmp_dir() -> PathBuf {
        let seq = DIR_SEQ.fetch_add(1, Ordering::Relaxed);
        // Unique within this run (`seq`) AND across runs: a recycled PID with
        // leftovers from a crashed run must never hand a test stale files.
        let nanos = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let dir = std::env::temp_dir().join(format!(
            "zylforge-persistence-test-{}-{}-{}",
            std::process::id(),
            nanos,
            seq
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn cleanup(dir: &Path) {
        let _ = std::fs::remove_dir_all(dir);
    }

    /// Build a model with CreateBox → TranslateActive.
    fn box_translate_model() -> Model {
        let mut model = Model::new(ModelId::from_string("m-persist-box"));

        let mut box_f = Feature::new(FeatureId::from_string("f-box"), FeatureKind::PrimitiveBox);
        box_f.authored_index = 0;
        box_f
            .parameters
            .insert("dx_mm".into(), ParameterValue::literal(100.0));
        box_f
            .parameters
            .insert("dy_mm".into(), ParameterValue::literal(50.0));
        box_f
            .parameters
            .insert("dz_mm".into(), ParameterValue::literal(30.0));

        let mut tx = Feature::new(FeatureId::from_string("f-tx"), FeatureKind::TranslateBody);
        tx.authored_index = 1;
        tx.parameters
            .insert("dx_mm".into(), ParameterValue::literal(0.0));
        tx.parameters
            .insert("dy_mm".into(), ParameterValue::literal(25.0));
        tx.parameters
            .insert("dz_mm".into(), ParameterValue::literal(0.0));
        tx.inputs.push(crate::model::FeatureInput {
            source_feature: FeatureId::from_string("f-box"),
            slot: "body".into(),
            body_key: None,
        });

        model.features = vec![box_f, tx];
        model
    }

    /// Build a model with ExtrudeProfile → FilletEdges.
    fn extrude_fillet_model() -> Model {
        let mut model = Model::new(ModelId::from_string("m-persist-extrude"));

        let mut plate = Feature::new(
            FeatureId::from_string("f-plate"),
            FeatureKind::ExtrudeProfile,
        );
        plate.authored_index = 0;
        plate.parameters.insert(
            "profile".into(),
            ParameterValue::profile(ProfileValue::Polygon {
                points_mm: vec![
                    [0.0, 0.0, 0.0],
                    [100.0, 0.0, 0.0],
                    [100.0, 60.0, 0.0],
                    [0.0, 60.0, 0.0],
                ],
            }),
        );
        plate
            .parameters
            .insert("dx_mm".into(), ParameterValue::literal(0.0));
        plate
            .parameters
            .insert("dy_mm".into(), ParameterValue::literal(0.0));
        plate
            .parameters
            .insert("dz_mm".into(), ParameterValue::literal(10.0));

        let mut fillet = Feature::new(FeatureId::from_string("f-fillet"), FeatureKind::FilletEdges);
        fillet.authored_index = 1;
        fillet
            .parameters
            .insert("radius_mm".into(), ParameterValue::literal(2.0));
        fillet
            .parameters
            .insert("edges".into(), ParameterValue::edge_set(EdgeSetValue::All));

        model.features = vec![plate, fillet];
        model
    }

    // -----------------------------------------------------------------------
    // Restart-equivalent persistence test
    // -----------------------------------------------------------------------

    /// Prove the full durable persistence boundary:
    ///
    ///   Model → v3 JSON → disk → discard → read → NEW authority → regenerate
    ///
    /// with real OCCT geometry assertions.
    #[test]
    fn durable_persist_box_translate_reopen_equivalent() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-persist-box");

        let model = box_translate_model();

        // 1. Save to disk.
        save_v3_model_document(&path, &project, &model).expect("save must succeed");

        // 2. File must exist and contain data.
        assert!(path.exists(), "saved file must exist on disk");
        let meta = std::fs::metadata(&path).unwrap();
        assert!(meta.len() > 100, "file must contain meaningful data");

        // 3. Discard original model (drop out of scope).
        drop(model);

        // 4. Load from disk — new authority means new process.
        let reopened = load_v3_model_document(&path).expect("load must succeed");

        // 5. Regenerate with a NEW ApprovalAuthority.
        let authority = ApprovalAuthority::generate();
        let result = regenerate_model(&reopened, &authority).expect("regeneration must succeed");

        // 6. Assert real engineering invariants.
        let active = result
            .document
            .active_body()
            .expect("must produce an active body");

        // 100×50×30 = 150000 mm³
        assert!(
            (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "volume must be 150000 mm³, got {}",
            active.shape.volume_mm3
        );
        assert!(active.shape.is_watertight, "must be watertight");

        // After translate (0, 25, 0): center (50, 50, 15)
        assert!(
            (active.shape.center_mm[1] - 50.0).abs() < 0.1,
            "center Y must be ~50, got {}",
            active.shape.center_mm[1]
        );

        // Feature attribution preserved.
        assert_eq!(
            active.feature_id.as_deref(),
            Some("f-tx"),
            "active body must be attributed to the translate feature"
        );

        // 7. Prove no approval material is in the file.
        let raw = std::fs::read_to_string(&path).unwrap();
        let parsed: serde_json::Value = serde_json::from_str(&raw).unwrap();
        assert!(
            !parsed.to_string().contains("approval_token"),
            "persisted document must not contain approval_token"
        );
        assert!(
            !parsed.to_string().contains("signature"),
            "persisted document must not contain signature"
        );

        cleanup(&dir);
    }

    /// Restart-equivalent test with stateful modelling (Extrude → Fillet).
    #[test]
    fn durable_persist_extrude_fillet_reopen_equivalent() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-persist-extrude");

        let model = extrude_fillet_model();

        save_v3_model_document(&path, &project, &model).expect("save must succeed");
        drop(model);

        let reopened = load_v3_model_document(&path).expect("load must succeed");
        let authority = ApprovalAuthority::generate();
        let result = regenerate_model(&reopened, &authority).expect("regeneration must succeed");

        let active = result
            .document
            .active_body()
            .expect("must produce an active body");

        // 100×60×10 = 60000 mm³, minus 2mm fillet material.
        assert!(
            active.shape.volume_mm3 > 58_000.0 && active.shape.volume_mm3 < 60_000.0,
            "filleted plate volume must be in 58000–60000 mm³, got {}",
            active.shape.volume_mm3
        );
        assert!(active.shape.is_watertight, "must be watertight");
        assert_eq!(
            active.feature_id.as_deref(),
            Some("f-fillet"),
            "active body must be attributed to the fillet feature"
        );

        cleanup(&dir);
    }

    // -----------------------------------------------------------------------
    // Corruption / failure tests
    // -----------------------------------------------------------------------

    #[test]
    fn load_rejects_malformed_json() {
        let dir = tmp_dir();
        let path = dir.join("bad.json");
        std::fs::write(&path, "{ not valid json {{{").unwrap();

        let err = load_v3_model_document(&path).expect_err("malformed JSON must be rejected");
        let msg = err.to_string();
        assert!(
            msg.contains("malformed JSON"),
            "error must mention malformed JSON: {msg}"
        );

        cleanup(&dir);
    }

    #[test]
    fn load_rejects_wrong_schema_version() {
        let dir = tmp_dir();
        let path = dir.join("wrong-version.json");
        let doc = serde_json::json!({
            "schema_version": 99,
            "project_id": "p",
            "model_id": "m",
            "model_fingerprint": "fp",
            "imports": [],
            "parameters": [],
            "features": [],
            "rollback": null,
            "verification": { "model_fingerprint": "fp", "recomputed_on_load": true }
        });
        std::fs::write(&path, serde_json::to_string(&doc).unwrap()).unwrap();

        let err = load_v3_model_document(&path).expect_err("wrong schema version must be rejected");
        let msg = err.to_string();
        assert!(
            msg.contains("unsupported") || msg.contains("schema") || msg.contains("version"),
            "error must mention schema/version issue: {msg}"
        );

        cleanup(&dir);
    }

    #[test]
    fn load_rejects_truncated_file() {
        let dir = tmp_dir();
        let path = dir.join("truncated.json");
        std::fs::write(&path, r#"{"schema_version": 3, "project": "#).unwrap();

        let err = load_v3_model_document(&path).expect_err("truncated JSON must be rejected");
        let msg = err.to_string();
        assert!(
            msg.contains("malformed JSON") || msg.contains("invalid"),
            "error must mention parse failure: {msg}"
        );

        cleanup(&dir);
    }

    #[test]
    fn save_rejects_missing_parent_directory() {
        let path = PathBuf::from("/nonexistent-dir-abc123/model.json");
        let project = ProjectId::from_string("p");
        let model = Model::new(ModelId::from_string("m"));

        let err =
            save_v3_model_document(&path, &project, &model).expect_err("missing parent must fail");
        let msg = err.to_string();
        assert!(
            msg.contains("parent directory") || msg.contains("does not exist"),
            "error must mention missing directory: {msg}"
        );
    }

    // -----------------------------------------------------------------------
    // Overwrite regression
    // -----------------------------------------------------------------------

    /// Prove safe existing-file replacement: save Model A, overwrite with
    /// Model B (different geometry), load and verify Model B's geometry.
    #[test]
    fn overwrite_existing_file_replaces_model_contents() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-overwrite");

        // Model A: 100 × 50 × 30 box, translate (0, 25, 0) → volume 150000, center Y=50.
        let model_a = box_translate_model();
        save_v3_model_document(&path, &project, &model_a).expect("save A must succeed");
        drop(model_a);

        // Verify Model A loaded correctly.
        let reopened_a = load_v3_model_document(&path).expect("load A must succeed");
        let auth_a = ApprovalAuthority::generate();
        let result_a = regenerate_model(&reopened_a, &auth_a).expect("regen A must succeed");
        let active_a = result_a.document.active_body().unwrap();
        assert!(
            (active_a.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "Model A volume must be 150000, got {}",
            active_a.shape.volume_mm3
        );

        // Model B: 80 × 40 × 20 box, translate (0, 0, 0) → volume 64000, center (40, 20, 10).
        let mut model_b = Model::new(ModelId::from_string("m-overwrite-b"));
        let mut box_b = Feature::new(FeatureId::from_string("f-box"), FeatureKind::PrimitiveBox);
        box_b.authored_index = 0;
        box_b
            .parameters
            .insert("dx_mm".into(), ParameterValue::literal(80.0));
        box_b
            .parameters
            .insert("dy_mm".into(), ParameterValue::literal(40.0));
        box_b
            .parameters
            .insert("dz_mm".into(), ParameterValue::literal(20.0));

        let mut tx_b = Feature::new(FeatureId::from_string("f-tx"), FeatureKind::TranslateBody);
        tx_b.authored_index = 1;
        tx_b.parameters
            .insert("dx_mm".into(), ParameterValue::literal(0.0));
        tx_b.parameters
            .insert("dy_mm".into(), ParameterValue::literal(0.0));
        tx_b.parameters
            .insert("dz_mm".into(), ParameterValue::literal(0.0));
        tx_b.inputs.push(crate::model::FeatureInput {
            source_feature: FeatureId::from_string("f-box"),
            slot: "body".into(),
            body_key: None,
        });
        model_b.features = vec![box_b, tx_b];

        // Overwrite the same path with Model B.
        save_v3_model_document(&path, &project, &model_b).expect("save B must succeed");
        drop(model_b);

        // Load and verify it's Model B, not Model A.
        let reopened_b = load_v3_model_document(&path).expect("load B must succeed");
        let auth_b = ApprovalAuthority::generate();
        let result_b = regenerate_model(&reopened_b, &auth_b).expect("regen B must succeed");
        let active_b = result_b.document.active_body().unwrap();

        // 80 × 40 × 20 = 64000 mm³ (NOT 150000).
        assert!(
            (active_b.shape.volume_mm3 - 64_000.0).abs() < 1.0,
            "Model B volume must be 64000, got {} — overwrite did not replace contents",
            active_b.shape.volume_mm3
        );
        assert!(active_b.shape.is_watertight);
        // Center: (40, 20, 10) — NOT (50, 50, 15).
        assert!(
            (active_b.shape.center_mm[0] - 40.0).abs() < 0.1,
            "Model B center X must be 40, got {}",
            active_b.shape.center_mm[0]
        );
        assert!(
            (active_b.shape.center_mm[1] - 20.0).abs() < 0.1,
            "Model B center Y must be 20, got {}",
            active_b.shape.center_mm[1]
        );
        assert!(
            (active_b.shape.center_mm[2] - 10.0).abs() < 0.1,
            "Model B center Z must be 10, got {}",
            active_b.shape.center_mm[2]
        );

        // Backup sidecar must be cleaned up after successful overwrite.
        assert!(
            !PathBuf::from(format!("{}.bak", path.display())).exists(),
            "backup sidecar must be removed after successful save"
        );

        cleanup(&dir);
    }

    /// A stale temp file from a previous crashed attempt must not prevent
    /// a subsequent save (create_new would fail if the temp still existed).
    #[test]
    fn stale_temp_file_does_not_block_save() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-stale-temp");

        // Plant a stale temp file to simulate a crashed prior attempt.
        let stale_temp = PathBuf::from(format!("{}.{}.tmp", path.display(), std::process::id()));
        std::fs::write(&stale_temp, "stale data").unwrap();
        assert!(stale_temp.exists(), "stale temp must be planted");

        // Save should succeed despite the stale temp.
        let model = box_translate_model();
        save_v3_model_document(&path, &project, &model)
            .expect("save must succeed despite stale temp");

        // The stale temp must have been cleaned up.
        assert!(
            !stale_temp.exists(),
            "stale temp file must be removed by the save operation"
        );

        // The saved file must be valid.
        let reopened = load_v3_model_document(&path).expect("load must succeed");
        let authority = ApprovalAuthority::generate();
        let result = regenerate_model(&reopened, &authority).expect("regen must succeed");
        let active = result.document.active_body().unwrap();
        assert!(
            (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "volume must be 150000, got {}",
            active.shape.volume_mm3
        );

        cleanup(&dir);
    }

    /// When the destination is missing but a `.bak` recovery sidecar exists,
    /// the save must fail closed rather than destroying recoverable data.
    /// This simulates a crash between destination removal and temp rename in
    /// a previous transaction.
    #[test]
    fn backup_is_preserved_when_destination_is_missing() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-recovery");

        // Step 1: Save Model A normally (creates destination).
        let model_a = box_translate_model();
        save_v3_model_document(&path, &project, &model_a).expect("save A must succeed");

        // Step 2: Simulate interrupted transaction — copy destination to .bak,
        // then remove destination. This leaves: destination MISSING, .bak VALID.
        let backup = PathBuf::from(format!("{}.bak", path.display()));
        std::fs::copy(&path, &backup).expect("copy to .bak must succeed");
        std::fs::remove_file(&path).expect("remove destination must succeed");
        assert!(!path.exists(), "destination must be absent");
        assert!(backup.exists(), "backup must exist");

        // Step 3: Attempt to save Model B. Must fail closed.
        let mut model_b = Model::new(ModelId::from_string("m-recovery-b"));
        let mut box_b = Feature::new(FeatureId::from_string("f-box"), FeatureKind::PrimitiveBox);
        box_b.authored_index = 0;
        box_b
            .parameters
            .insert("dx_mm".into(), ParameterValue::literal(80.0));
        box_b
            .parameters
            .insert("dy_mm".into(), ParameterValue::literal(40.0));
        box_b
            .parameters
            .insert("dz_mm".into(), ParameterValue::literal(20.0));
        model_b.features = vec![box_b];

        let err = save_v3_model_document(&path, &project, &model_b)
            .expect_err("must fail when destination missing and backup exists");
        let msg = err.to_string();
        assert!(
            msg.contains("missing") && msg.contains("backup") && msg.contains("recovery"),
            "error must mention missing destination, backup, and recovery: {msg}"
        );

        // Step 4: Backup must be untouched and loadable.
        assert!(backup.exists(), "backup must still exist after failed save");
        let recovered = load_v3_model_document(&backup).expect("backup must be loadable");
        let auth = ApprovalAuthority::generate();
        let result = regenerate_model(&recovered, &auth).expect("backup regen must succeed");
        let active = result.document.active_body().unwrap();
        assert!(
            (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "recovered backup must contain Model A (150000 mm³), got {}",
            active.shape.volume_mm3
        );

        // Step 5: Clean up.
        let _ = std::fs::remove_file(&backup);
        cleanup(&dir);
    }

    // -----------------------------------------------------------------------
    // reopen_and_regenerate convenience
    // -----------------------------------------------------------------------

    #[test]
    fn reopen_and_regenerate_produces_real_geometry() {
        let dir = tmp_dir();
        let path = dir.join("model.json");
        let project = ProjectId::from_string("p-reopen");
        let model = box_translate_model();

        save_v3_model_document(&path, &project, &model).expect("save must succeed");
        drop(model);

        let result = reopen_and_regenerate(&path).expect("reopen must succeed");

        let active = result
            .document
            .active_body()
            .expect("must produce an active body");
        assert!(
            (active.shape.volume_mm3 - 150_000.0).abs() < 1.0,
            "volume must be 150000 mm³, got {}",
            active.shape.volume_mm3
        );
        assert!(active.shape.is_watertight);
        assert_eq!(active.feature_id.as_deref(), Some("f-tx"));

        cleanup(&dir);
    }
}
