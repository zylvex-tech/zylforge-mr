import { useExperience } from "../contexts/ExperienceContext";
import { useAuthentication } from "../contexts/AuthenticationContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { useAppVersion } from "../hooks/useAppVersion";

function StatusBar() {
  const { experience } = useExperience();
  const { authentication } = useAuthentication();
  const { workspace } = useWorkspace();
  const version = useAppVersion();

  const workspaceName =
    workspace.availableWorkspaces.find((w) => w.id === workspace.currentWorkspaceId)?.name ??
    "No workspace";
  const authLabel = authentication.isAuthenticated
    ? authentication.displayName ?? authentication.email ?? "Signed in"
    : "Guest";

  return (
    <div className="status-bar">
      <div className="status-bar-left">
        <span className="status-item">Ready</span>
        <span className="status-item">{authLabel}</span>
        <span className="status-item">Workspace: {workspaceName}</span>
      </div>
      <div className="status-bar-center">
        <span className="status-item">Experience: {experience.mode}</span>
        <span className="status-item">Local-first · no cloud dependency</span>
      </div>
      <div className="status-bar-right">
        <span className="status-item">v{version}</span>
        <span className="status-item">Tauri 2.0</span>
      </div>
    </div>
  );
}

export default StatusBar;