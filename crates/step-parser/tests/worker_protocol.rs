use std::process::Command;

use serde_json::Value;

#[test]
fn cargo_workspace_builds_a_current_geometry_worker() {
    let output = Command::new(env!("CARGO_BIN_EXE_zylforge-step-parser"))
        .args(["--create-box", "1", "1", "1"])
        .output()
        .expect("Cargo-built geometry worker must launch");

    assert!(
        output.status.success(),
        "worker exited unsuccessfully: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    let message: Value = serde_json::from_slice(&output.stdout)
        .expect("worker must return the current JSON protocol");
    assert_eq!(message["protocol_version"], 1);
    assert_eq!(message["ok"], "true");
    let volume = message["data"]["volume_mm3"]
        .as_f64()
        .expect("worker must report a numeric volume");
    assert!(
        (volume - 1.0).abs() < 1e-9,
        "unexpected unit-box volume: {volume}"
    );
}
