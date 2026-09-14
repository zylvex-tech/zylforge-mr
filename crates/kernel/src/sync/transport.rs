//! Sync transport layer — WebSocket and local file transports.

use crate::{KernelError, KernelResult};
use serde::{Deserialize, Serialize};

/// A message sent over the sync transport.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncMessage {
    pub session_id: String,
    pub peer_id: String,
    pub payload: SyncPayload,
}

/// The payload of a sync message.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SyncPayload {
    /// A change to apply.
    Change(super::SyncChange),
    /// A request for the full state.
    RequestState,
    /// The full state response.
    FullState(Vec<u8>),
    /// A heartbeat to keep the connection alive.
    Heartbeat,
}

/// Trait for sync transports (WebSocket, local file, etc.).
pub trait SyncTransport: Send + Sync {
    /// Send a message to a specific peer.
    fn send(&self, peer_id: &str, message: &SyncMessage) -> KernelResult<()>;

    /// Broadcast a message to all connected peers.
    fn broadcast(&self, message: &SyncMessage) -> KernelResult<()>;

    /// Check if a peer is connected.
    fn is_connected(&self, peer_id: &str) -> bool;

    /// Get the list of connected peers.
    fn connected_peers(&self) -> Vec<String>;
}

/// Local file transport — reads/writes messages to files.
///
/// Useful for USB drive or shared folder sync.
pub struct LocalFileTransport {
    directory: std::path::PathBuf,
    peer_id: String,
}

impl LocalFileTransport {
    pub fn new(directory: impl Into<std::path::PathBuf>, peer_id: String) -> Self {
        Self {
            directory: directory.into(),
            peer_id,
        }
    }

    fn message_path(&self, peer_id: &str) -> std::path::PathBuf {
        self.directory.join(format!("{}.sync.json", peer_id))
    }
}

impl SyncTransport for LocalFileTransport {
    fn send(&self, peer_id: &str, message: &SyncMessage) -> KernelResult<()> {
        let path = self.message_path(peer_id);
        let json = serde_json::to_vec_pretty(message).map_err(|e| {
            KernelError::SyncConflict(format!("Failed to serialize message: {}", e))
        })?;
        std::fs::write(&path, json).map_err(|e| {
            KernelError::SyncConflict(format!("Failed to write message: {}", e))
        })
    }

    fn broadcast(&self, message: &SyncMessage) -> KernelResult<()> {
        // Write to a broadcast file that all peers can read
        let path = self.directory.join("broadcast.sync.json");
        let json = serde_json::to_vec_pretty(message).map_err(|e| {
            KernelError::SyncConflict(format!("Failed to serialize message: {}", e))
        })?;
        std::fs::write(&path, json).map_err(|e| {
            KernelError::SyncConflict(format!("Failed to write broadcast: {}", e))
        })
    }

    fn is_connected(&self, peer_id: &str) -> bool {
        self.message_path(peer_id).exists()
    }

    fn connected_peers(&self) -> Vec<String> {
        // List all .sync.json files in the directory
        match std::fs::read_dir(&self.directory) {
            Ok(entries) => entries
                .filter_map(|entry| {
                    let entry = entry.ok()?;
                    let path = entry.path();
                    if path.extension()? == "json" {
                        let stem = path.file_stem()?.to_str()?;
                        if stem.ends_with(".sync") {
                            let peer_id = stem.replace(".sync", "");
                            if peer_id != self.peer_id {
                                return Some(peer_id);
                            }
                        }
                    }
                    None
                })
                .collect(),
            Err(_) => Vec::new(),
        }
    }
}
