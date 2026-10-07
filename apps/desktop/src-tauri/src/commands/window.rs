//! Window control commands: minimize, maximize-toggle, close, and app version.

use tauri::{AppHandle, Manager};

/// Validate a window-control action without touching a window (pure, testable).
pub fn validate_window_action(action: &str) -> Result<(), String> {
    match action {
        "minimize" | "maximize-toggle" | "close" => Ok(()),
        other => Err(format!("unsupported window action: {other}")),
    }
}

/// The canonical application version, baked in at compile time from the crate
/// manifest.
#[tauri::command]
pub fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// Build provenance — the git commit and UTC build time this binary was
/// compiled from (set by the release build command via ZLF_GIT_SHA /
/// ZLF_BUILD_TIME). Surfaced in the status bar so a stale or mismatched
/// binary is identifiable ON SCREEN: the D1.4 owner gate failed twice on a
/// binary that was not the one under test (the `.verified-install` copy was
/// a September build whose registry predated the Sketch commands).
#[tauri::command]
pub fn get_build_provenance() -> String {
    build_provenance()
}

/// Pure form so tests and callers can assert the format without a Tauri
/// state. Unset environment (dev/test builds) falls back to an honest
/// "dev" marker — never a fabricated hash.
pub fn build_provenance() -> String {
    let sha = option_env!("ZLF_GIT_SHA").unwrap_or("dev");
    let time = option_env!("ZLF_BUILD_TIME").unwrap_or("dev");
    format!("build {sha} · {time}")
}

/// Control the main application window: `"minimize"`, `"maximize-toggle"`, or
/// `"close"`.
#[tauri::command]
pub fn window_control(app: AppHandle, action: String) -> Result<(), String> {
    validate_window_action(&action)?;
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "main window not found".to_string())?;
    match action.as_str() {
        "minimize" => window.minimize().map_err(|e| e.to_string()),
        "maximize-toggle" => {
            if window.is_maximized().map_err(|e| e.to_string())? {
                window.unmaximize().map_err(|e| e.to_string())
            } else {
                window.maximize().map_err(|e| e.to_string())
            }
        }
        "close" => window.close().map_err(|e| e.to_string()),
        _ => unreachable!("validated above"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validate_window_action_accepts_known_actions() {
        assert!(validate_window_action("minimize").is_ok());
        assert!(validate_window_action("maximize-toggle").is_ok());
        assert!(validate_window_action("close").is_ok());
    }

    #[test]
    fn validate_window_action_rejects_unknown() {
        assert!(validate_window_action("explode").is_err());
        assert!(validate_window_action("").is_err());
    }
}
