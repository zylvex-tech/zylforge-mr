pub mod ai;
pub mod gate;
pub mod geometry;
pub mod institution;
pub mod measurement;
pub mod projects;
pub mod startup;
pub mod store;
pub mod util;
pub mod window;

use std::fs;
use std::path::PathBuf;
use tauri::Manager;

pub use ai::*;
pub use gate::*;
pub use geometry::*;
pub use institution::*;
pub use measurement::*;
pub use projects::*;
pub use startup::*;
pub use store::*;
pub use util::*;
pub use window::*;

pub const VALIDATION_VERSION: &str = "1.0";
pub const VALIDATION_MIN_NOTES: usize = 30;

pub fn credential_path(app_data_dir: &PathBuf) -> PathBuf {
    let dir = app_data_dir.join("credentials");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}

pub fn education_path(app_data_dir: &PathBuf) -> PathBuf {
    let dir = app_data_dir.join("education");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}

pub fn institution_path(app_data_dir: &PathBuf) -> PathBuf {
    let dir = app_data_dir.join("institution");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}
