//! ZylForge Engineering Kernel
//! Physics-first, deterministic core for engineering intelligence.

pub mod ai;
pub mod approval;
pub mod cam;
pub mod constraint;
pub mod decision;
pub mod eim;
pub mod engdoc;
pub mod error;
pub mod fea;
pub mod gate;
pub mod geometry;
pub mod institution;
pub mod model;
pub mod measurement;
pub mod plan;
pub mod release;
pub mod sync;

pub use error::{KernelError, KernelResult};
pub use decision::log::DecisionLog;

/// Initialize kernel with logging
pub fn init() -> KernelResult<()> {
    env_logger::Builder::from_env(env_logger::Env::default().default_filter_or("info")).init();
    log::info!("ZylForge Kernel initialized");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_kernel_init() {
        assert!(init().is_ok());
    }
}
