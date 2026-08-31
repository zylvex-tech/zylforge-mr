import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWorkspace, type Workspace } from "../contexts/WorkspaceContext";
import { useAuthentication } from "../contexts/AuthenticationContext";

interface WorkspaceSwitcherProps {
  onClose?: () => void;
}

const WORKSPACE_TYPES: { value: Workspace["type"]; label: string; icon: string; hint: string }[] = [
  { value: "personal", label: "Personal", icon: "👤", hint: "Local engineering work on this device" },
  { value: "institutional", label: "Institutional", icon: "🏛️", hint: "Courses, learners, and institutional admin" },
  { value: "collaborative", label: "Collaborative", icon: "👥", hint: "Shared project space for a team" },
];

function WorkspaceSwitcher({ onClose }: WorkspaceSwitcherProps) {
  const navigate = useNavigate();
  const { workspace, setCurrentWorkspace, createWorkspace, getWorkspaceRole } = useWorkspace();
  const { authentication } = useAuthentication();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newWorkspaceType, setNewWorkspaceType] = useState<Workspace["type"]>("personal");
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !overlayRef.current?.contains(event.target)) {
        onClose?.();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [onClose]);

  const handleWorkspaceSelect = (workspaceId: string) => {
    setCurrentWorkspace(workspaceId);
    if (onClose) onClose();
    navigate("/app/workspace");
  };

  // Real synchronous creation — the workspace is created, selected, and
  // persisted immediately. No simulated delay.
  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    const created = createWorkspace(newWorkspaceName, newWorkspaceType);
    setNewWorkspaceName("");
    setShowCreateForm(false);
    if (onClose) onClose();
    navigate("/app/workspace", { state: { createdWorkspaceId: created.id } });
  };

  const owner = authentication.userId || "local-user";

  return (
    <div className="workspace-switcher" role="presentation">
      <div className="workspace-switcher-container" ref={overlayRef}>
        <div className="workspace-switcher-header">
          <h2>Switch Workspace</h2>
          <button className="close-button" onClick={onClose} aria-label="Close workspace switcher">✕</button>
        </div>

        <div className="workspace-list">
          {workspace.availableWorkspaces.length === 0 ? (
            <div className="no-workspaces">
              <p>No workspaces yet</p>
              <p className="no-workspaces-subtitle">Create your first workspace to get started</p>
            </div>
          ) : (
            workspace.availableWorkspaces.map((ws) => {
              const typeMeta = WORKSPACE_TYPES.find((t) => t.value === ws.type);
              return (
                <button
                  key={ws.id}
                  className={`workspace-item ${workspace.currentWorkspaceId === ws.id ? "active" : ""}`}
                  onClick={() => handleWorkspaceSelect(ws.id)}
                >
                  <div className="workspace-icon" aria-hidden="true">{typeMeta?.icon ?? "📁"}</div>
                  <div className="workspace-info">
                    <div className="workspace-name">{ws.name}</div>
                    <div className="workspace-meta">
                      <span className="workspace-type">{typeMeta?.label ?? ws.type}</span>
                      <span className="workspace-separator">•</span>
                      <span className="workspace-role">{getWorkspaceRole(ws.id) || "Member"}</span>
                    </div>
                  </div>
                  {workspace.currentWorkspaceId === ws.id && (
                    <span className="active-indicator" aria-label="Active workspace">✓</span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="workspace-actions">
          {!showCreateForm ? (
            <button className="create-workspace-button" onClick={() => setShowCreateForm(true)}>
              <span className="create-icon" aria-hidden="true">+</span>
              <span>Create New Workspace</span>
            </button>
          ) : (
            <form onSubmit={handleCreateWorkspace} className="create-workspace-form">
              <div className="form-group">
                <label htmlFor="workspaceName">Workspace Name</label>
                <input
                  type="text"
                  id="workspaceName"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="e.g. Drive-link Housing Team"
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label htmlFor="workspaceType">Workspace Type</label>
                <select
                  id="workspaceType"
                  value={newWorkspaceType}
                  onChange={(e) => setNewWorkspaceType(e.target.value as Workspace["type"])}
                >
                  {WORKSPACE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.icon} {t.label} — {t.hint}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="cancel-button" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="submit-button" disabled={!newWorkspaceName.trim()}>
                  Create Workspace
                </button>
              </div>
              <p className="workspace-owner-note">Created by {owner} · stored on this device</p>
            </form>
          )}
        </div>

        <div className="workspace-switcher-footer">
          <p className="workspace-count">
            {workspace.availableWorkspaces.length} workspace{workspace.availableWorkspaces.length !== 1 ? "s" : ""} · local
          </p>
        </div>
      </div>
    </div>
  );
}

export default WorkspaceSwitcher;
