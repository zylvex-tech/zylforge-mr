//! Window control commands: minimize, maximize-toggle, close, and app version.

use tauri::{AppHandle, Manager};

use crate::AppState;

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
