/**
 * Collaboration domain model for ZylForge.
 *
 * This module provides:
 * 1. WebRTC data channel integration for peer-to-peer model synchronization
 * 2. CRDT-based change merging for conflict-free collaboration
 * 3. Abstract sync backend interface for local and remote sync
 *
 * For local network collaboration, WebRTC works without a signaling server.
 * For internet-wide collaboration, a signaling server would be required.
 */

import { invoke } from '@tauri-apps/api/core';

/**
 * A change that can be broadcast to peers.
 */
export interface CollaborationChange {
  id: string;
  featureId: string;
  operation: 'add' | 'update' | 'delete';
  timestamp: number;
  data: any;
}

/**
 * A peer in the collaboration session.
 */
export interface CollaborationPeer {
  id: string;
  name: string;
  connected: boolean;
  lastSeen: number;
}

/**
 * The collaboration session state.
 */
export interface CollaborationSession {
  id: string;
  peers: CollaborationPeer[];
  isHost: boolean;
  startedAt: number;
}

/**
 * Sync backend interface for persisting and syncing collaboration data.
 */
export interface SyncBackend {
  /**
   * Push a serialized document to the backend.
   */
  push(data: Uint8Array): Promise<void>;

  /**
   * Pull the latest document from the backend.
   */
  pull(): Promise<Uint8Array | null>;

  /**
   * Get the backend name for display.
   */
  getName(): string;
}

/**
 * Local file sync backend — syncs to a file path (USB drive, shared folder).
 */
export class LocalFileBackend implements SyncBackend {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async push(data: Uint8Array): Promise<void> {
    await invoke('sync_local_file_push', {
      path: this.filePath,
      data: Array.from(data)
    });
  }

  async pull(): Promise<Uint8Array | null> {
    try {
      const result = await invoke<number[] | null>('sync_local_file_pull', {
        path: this.filePath
      });
      return result ? new Uint8Array(result) : null;
    } catch {
      return null;
    }
  }

  getName(): string {
    return `Local File: ${this.filePath}`;
  }
}

/**
 * HTTP sync backend — syncs to a configurable URL.
 *
 * This requires deploying the ZylForge sync API.
 */
export class HttpBackend implements SyncBackend {
  private url: string;
  private authToken?: string;

  constructor(url: string, authToken?: string) {
    this.url = url;
    this.authToken = authToken;
  }

  async push(data: Uint8Array): Promise<void> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/octet-stream'
    };
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    const response = await fetch(`${this.url}/sync/push`, {
      method: 'POST',
      headers,
      body: data.buffer as ArrayBuffer
    });

    if (!response.ok) {
      throw new Error(`Sync push failed: ${response.statusText}`);
    }
  }

  async pull(): Promise<Uint8Array | null> {
    const headers: Record<string, string> = {};
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    const response = await fetch(`${this.url}/sync/pull`, {
      method: 'GET',
      headers
    });

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Sync pull failed: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  getName(): string {
    return `HTTP: ${this.url}`;
  }
}

/**
 * CRDT-based change merger for conflict-free collaboration.
 *
 * This uses a simple last-write-wins strategy for now.
 * In production, this would use a proper CRDT library.
 */
export class ChangeMerger {
  private changes: Map<string, CollaborationChange> = new Map();

  /**
   * Add a change from a peer.
   */
  addChange(change: CollaborationChange): void {
    const existing = this.changes.get(change.featureId);
    if (!existing || change.timestamp > existing.timestamp) {
      this.changes.set(change.featureId, change);
    }
  }

  /**
   * Get all changes that should be applied.
   */
  getChanges(): CollaborationChange[] {
    return Array.from(this.changes.values());
  }

  /**
   * Clear all changes (after applying them).
   */
  clear(): void {
    this.changes.clear();
  }
}

/**
 * Collaboration manager for coordinating WebRTC and sync backends.
 */
export class CollaborationManager {
  private session: CollaborationSession | null = null;
  private syncBackend: SyncBackend | null = null;
  private changeMerger: ChangeMerger = new ChangeMerger();
  private listeners: Set<(change: CollaborationChange) => void> = new Set();
  private transport: ((payload: string) => void) | null = null;

  /**
   * Set the sync backend.
   */
  setSyncBackend(backend: SyncBackend | null): void {
    this.syncBackend = backend;
  }

  /**
   * Get the current session.
   */
  getSession(): CollaborationSession | null {
    return this.session;
  }

  /**
   * Set the current session (called from the collaboration panel).
   */
  setSession(session: CollaborationSession | null): void {
    this.session = session;
  }

  /**
   * Register a transport (e.g. a WebRTC data-channel send) so broadcast
   * changes reach connected peers. The manager stays transport-agnostic;
   * the panel owns the RTCPeerConnection and supplies this sender.
   */
  setTransport(send: ((payload: string) => void) | null): void {
    this.transport = send;
  }

  /**
   * Broadcast a change to all connected peers.
   */
  broadcastChange(change: CollaborationChange): void {
    // Add to local merger
    this.changeMerger.addChange(change);

    // Notify listeners
    this.listeners.forEach(listener => listener(change));

    // Send to every connected peer over the registered transport (WebRTC
    // data channel). When no transport is registered the change is still
    // merged locally and pushed to the sync backend on the next sync().
    this.transport?.(JSON.stringify(change));
  }

  /**
   * Apply a change received from a peer.
   */
  applyRemoteChange(change: CollaborationChange): void {
    this.changeMerger.addChange(change);
    this.listeners.forEach(listener => listener(change));
  }

  /**
   * Sync with the configured backend.
   *
   * Pull: deserialize the remote change set (JSON-encoded CollaborationChange
   * array, the same format push() writes) and apply each change through the
   * CRDT merger so peers converge. Push: send the merged local change set.
   */
  async sync(): Promise<void> {
    if (!this.syncBackend) {
      return;
    }

    try {
      // Pull and apply remote changes.
      const remoteData = await this.syncBackend.pull();
      if (remoteData && remoteData.length > 0) {
        try {
          const text = new TextDecoder().decode(remoteData);
          const changes = JSON.parse(text) as unknown;
          if (Array.isArray(changes)) {
            for (const change of changes) {
              if (
                change &&
                typeof change === "object" &&
                typeof (change as CollaborationChange).featureId === "string" &&
                typeof (change as CollaborationChange).timestamp === "number"
              ) {
                // LWW merge: only applied if newer than what we have.
                this.applyRemoteChange(change as CollaborationChange);
              }
            }
          }
        } catch (err) {
          console.error("Failed to deserialize remote changes:", err);
        }
      }

      // Push local changes
      const localChanges = this.changeMerger.getChanges();
      if (localChanges.length > 0) {
        const data = new TextEncoder().encode(JSON.stringify(localChanges));
        await this.syncBackend.push(data);
        console.log('Pushed local changes:', data.length, 'bytes');
      }
    } catch (err) {
      console.error('Sync failed:', err);
    }
  }

  /**
   * Add a listener for incoming changes.
   */
  onChange(listener: (change: CollaborationChange) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Cleanup resources.
   */
  cleanup(): void {
    this.session = null;
    this.syncBackend = null;
    this.changeMerger.clear();
    this.listeners.clear();
  }
}

// Singleton instance
export const collaborationManager = new CollaborationManager();
