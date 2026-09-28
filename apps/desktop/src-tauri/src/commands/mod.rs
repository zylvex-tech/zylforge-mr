pub mod ai;
pub mod gate;
pub mod geometry;
pub mod institution;
pub mod interop;
pub mod measurement;
pub mod projects;
pub mod sketch;
pub mod startup;
pub mod store;
pub mod sync;
pub mod telemetry;
pub mod util;
pub mod window;

use std::fs;
use std::path::{Path, PathBuf};

pub use ai::*;
pub use gate::*;
pub use geometry::*;
// interop and sketch types are imported explicitly where needed to avoid unused warnings.
pub use institution::*;
pub use measurement::*;
pub use projects::*;
pub use startup::*;
pub use store::*;
pub use window::*;

#[allow(dead_code)]
pub const VALIDATION_VERSION: &str = "1.0";
#[allow(dead_code)]
pub const VALIDATION_MIN_NOTES: usize = 30;

#[allow(dead_code)]
pub fn credential_path(app_data_dir: &Path) -> PathBuf {
    let dir = app_data_dir.join("credentials");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}

#[allow(dead_code)]
pub fn education_path(app_data_dir: &Path) -> PathBuf {
    let dir = app_data_dir.join("education");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}

#[allow(dead_code)]
pub fn institution_path(app_data_dir: &Path) -> PathBuf {
    let dir = app_data_dir.join("institution");
    fs::create_dir_all(&dir).ok();
    dir.join("store.json")
}
