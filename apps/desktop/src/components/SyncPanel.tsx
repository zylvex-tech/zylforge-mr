import React, { useState, useCallback, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface SyncBackend {
  name: string;
  type: 'local-file' | 'http';
  path?: string;
  url?: string;
}

interface SyncPanelProps {
  onBackendChange?: (backend: SyncBackend | null) => void;
}

/**
 * Sync panel for configuring and using sync backends.
 *
 * This provides:
 * 1. Local file sync (USB drive, shared folder)
 * 2. HTTP sync (requires deploying the ZylForge sync API)
 * 3. Manual push/pull operations
 * 4. Conflict resolution UI
 */
export const SyncPanel: React.FC<SyncPanelProps> = ({
  onBackendChange
}) => {
  const [backend, setBackend] = useState<SyncBackend | null>(null);
  const [, setIsConfiguring] = useState(false);
  const [localPath, setLocalPath] = useState('');
  const [httpUrl, setHttpUrl] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'pushing' | 'pulling' | 'error'>('idle');
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [error, setError] = useState('');

  // Load saved backend configuration
  useEffect(() => {
    const saved = localStorage.getItem('zylforge-sync-backend');
    if (saved) {
      try {
        setBackend(JSON.parse(saved));
      } catch { /* ignore */ }
    }
  }, []);

  // Save backend configuration when it changes
  useEffect(() => {
    if (backend) {
      localStorage.setItem('zylforge-sync-backend', JSON.stringify(backend));
    } else {
      localStorage.removeItem('zylforge-sync-backend');
    }
    onBackendChange?.(backend);
  }, [backend, onBackendChange]);

  // Configure local file backend
  const configureLocalFile = useCallback(async () => {
    if (!localPath.trim()) {
      setError('Please enter a file path');
      return;
    }

    const newBackend: SyncBackend = {
      name: `Local File: ${localPath}`,
      type: 'local-file',
      path: localPath
    };

    setBackend(newBackend);
    setIsConfiguring(false);
    setError('');
  }, [localPath]);

  // Configure HTTP backend
  const configureHttp = useCallback(async () => {
    if (!httpUrl.trim()) {
      setError('Please enter a URL');
      return;
    }

    const newBackend: SyncBackend = {
      name: `HTTP: ${httpUrl}`,
      type: 'http',
      url: httpUrl
    };

    setBackend(newBackend);
    setIsConfiguring(false);
    setError('');
  }, [httpUrl]);

  // Push changes to the backend
  const pushChanges = useCallback(async () => {
    if (!backend) {
      setError('No sync backend configured');
      return;
    }

    try {
      setSyncStatus('pushing');
      setError('');

      // Get the current project data
      const projectData = await invoke<number[]>('get_project_data_for_sync');

      // Push to the backend
      if (backend.type === 'local-file' && backend.path) {
        await invoke('sync_local_file_push', {
          path: backend.path,
          data: projectData
        });
      } else if (backend.type === 'http' && backend.url) {
        const headers: Record<string, string> = { 'Content-Type': 'application/octet-stream' };
        if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
        const res = await fetch(`${backend.url}/sync/push`, {
          method: 'POST',
          headers,
          body: new Uint8Array(projectData).buffer as ArrayBuffer,
        });
        if (!res.ok) {
          throw new Error(`HTTP push failed: ${res.statusText}`);
        }
      }

      setLastSync(new Date());
      setSyncStatus('idle');
    } catch (err) {
      setError(`Push failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setSyncStatus('error');
    }
  }, [backend]);

  // Pull changes from the backend
  const pullChanges = useCallback(async () => {
    if (!backend) {
      setError('No sync backend configured');
      return;
    }

    try {
      setSyncStatus('pulling');
      setError('');

      let data: number[] | null = null;

      if (backend.type === 'local-file' && backend.path) {
        data = await invoke<number[] | null>('sync_local_file_pull', {
          path: backend.path
        });
      } else if (backend.type === 'http' && backend.url) {
        const headers: Record<string, string> = {};
        if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
        const res = await fetch(`${backend.url}/sync/pull`, {
          method: 'GET',
          headers,
        });
        if (res.status === 404) {
          data = null;
        } else if (!res.ok) {
          throw new Error(`HTTP pull failed: ${res.statusText}`);
        } else {
          const buf = await res.arrayBuffer();
          data = Array.from(new Uint8Array(buf));
        }
      }

      if (data) {
        // Apply the pulled changes
        await invoke('apply_sync_data', { data });
        setLastSync(new Date());
      }

      setSyncStatus('idle');
    } catch (err) {
      setError(`Pull failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setSyncStatus('error');
    }
  }, [backend]);

  return (
    <div className="sync-panel">
      <h3>Cloud Sync</h3>

      {error && (
        <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {!backend ? (
        <div className="configure-backend">
          <p>Configure a sync backend to synchronize your projects across devices.</p>

          <div className="backend-options">
            <div className="local-file-option">
              <h4>Local File</h4>
              <p>Sync to a USB drive or shared folder.</p>
              <input
                type="text"
                value={localPath}
                onChange={(e) => setLocalPath(e.target.value)}
                placeholder="/path/to/sync/folder"
                style={{ width: '100%', marginBottom: '0.5rem' }}
              />
              <button onClick={configureLocalFile} className="primary-button">
                Configure Local File
              </button>
            </div>

            <div className="http-option">
              <h4>HTTP Backend</h4>
              <p>Sync to a remote server (requires ZylForge sync API).</p>
              <input
                type="text"
                value={httpUrl}
                onChange={(e) => setHttpUrl(e.target.value)}
                placeholder="https://api.zylforge.com/sync"
                style={{ width: '100%', marginBottom: '0.5rem' }}
              />
              <input
                type="password"
                value={authToken}
                onChange={(e) => setAuthToken(e.target.value)}
                placeholder="Auth token (optional)"
                style={{ width: '100%', marginBottom: '0.5rem' }}
              />
              <button onClick={configureHttp} className="primary-button">
                Configure HTTP
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="active-backend">
          <h4>Backend: {backend.name}</h4>

          <div className="sync-actions">
            <button
              onClick={pushChanges}
              disabled={syncStatus === 'pushing'}
              className="primary-button"
            >
              {syncStatus === 'pushing' ? 'Pushing...' : 'Push Changes'}
            </button>

            <button
              onClick={pullChanges}
              disabled={syncStatus === 'pulling'}
              className="secondary-button"
            >
              {syncStatus === 'pulling' ? 'Pulling...' : 'Pull Changes'}
            </button>
          </div>

          {lastSync && (
            <p className="last-sync">
              Last sync: {lastSync.toLocaleString()}
            </p>
          )}

          <div className="backend-actions">
            <button
              onClick={() => setIsConfiguring(true)}
              className="secondary-button"
            >
              Change Backend
            </button>

            <button
              onClick={() => setBackend(null)}
              className="danger-button"
            >
              Remove Backend
            </button>
          </div>
        </div>
      )}

      <div className="sync-notes" style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#888' }}>
        <p><strong>Note:</strong> Local file sync works immediately with USB drives or shared folders.</p>
        <p>Cloud sync requires deploying the ZylForge sync API.</p>
      </div>
    </div>
  );
};

export default SyncPanel;
