//! ZylForge Engineering Kernel
//! Physics-first, deterministic core for engineering intelligence.

pub mod ai;
pub mod aero;
pub mod approval;
pub mod as_built;
pub mod assembly;
pub mod cam;
pub mod collaboration;
pub mod constraint;
pub mod decision;
pub mod digital_twin;
pub mod eim;
pub mod engdoc;
pub mod error;
pub mod fabrication;
pub mod fea;
pub mod gate;
pub mod geometry;
pub mod institution;
pub mod interop;
pub mod license;
pub mod manufacturing;
pub mod materials;
pub mod measurement;
pub mod model;
pub mod plan;
pub mod proof;
pub mod release;
pub mod sketch;
pub mod sync;
pub mod telemetry;
pub mod topopt;

pub use decision::log::DecisionLog;
pub use error::{KernelError, KernelResult};
pub use telemetry::{Event, EventType};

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
