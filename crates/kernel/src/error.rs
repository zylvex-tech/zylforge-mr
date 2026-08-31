use thiserror::Error;

#[derive(Error, Debug)]
pub enum KernelError {
    #[error("Geometry error: {0}")]
    Geometry(String),

    #[error("Planning error: {0}")]
    Planning(String),

    #[error("Unauthorized execution: {0}")]
    UnauthorizedExecution(String),

    #[error("AI inference error: {0}")]
    AiInference(String),

    #[error("Sync conflict: {0}")]
    SyncConflict(String),

    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),
}

pub type KernelResult<T> = Result<T, KernelError>;
