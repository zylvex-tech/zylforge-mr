//! Kernel build script.
//!
//! Static OCCT linking is performed by the `cadrum` build script
//! (`cargo:rustc-link-lib=static=...` for the OCCT 8.0.0 toolkits in
//! `win64/vc14/lib`). This build script only sanity-checks the vendored
//! OCCT_ROOT that cadrum consumes, so the offline-first requirement fails fast
//! with an actionable message instead of a cryptic linker error.

use std::env;
use std::path::PathBuf;

fn main() {
    println!("cargo:rerun-if-env-changed=OCCT_ROOT");

    // OCCT_ROOT is set in .cargo/config.toml (relative to the workspace root).
    if let Ok(root) = env::var("OCCT_ROOT") {
        let root = PathBuf::from(root);
        let has_inc = root.join("inc").is_dir();
        let has_libs = root.join("win64/vc14/lib").is_dir();
        if !(has_inc && has_libs) {
            panic!(
                "OCCT_ROOT set to {:?} but does not contain `inc/` and `win64/vc14/lib/`. \
                 Restore the vendored prebuilt OCCT 8.0.0 (see docs/THIRD_PARTY_LICENSES.md \
                 and the emergency protocol in the master constitution).",
                root.display()
            );
        }
    }
}
