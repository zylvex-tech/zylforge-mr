import { useEffect, useState } from "react";
import { useExperience } from "../contexts/ExperienceContext";
import { useAuthentication } from "../contexts/AuthenticationContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { useAppVersion } from "../hooks/useAppVersion";

function StatusBar() {
  const { experience } = useExperience();
  const { authentication } = useAuthentication();
  const { workspace } = useWorkspace();
  const version = useAppVersion();
  // Build provenance — git commit + build time of THIS binary. The D1.4
  // owner gate failed twice on a stale binary launched from a different
  // path; the stamp makes such a mismatch identifiable on screen.
  const [provenance, setProvenance] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    import("@tauri-apps/api/core")
      .then(({ invoke }) => invoke<string>("get_build_provenance"))
      .then((p) => {
        if (alive && typeof p === "string" && p.length > 0) setProvenance(p);
      })
      .catch(() => {
        /* non-Tauri context — keep hidden */
      });
    return () => {
      alive = false;
    };
  }, []);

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
        {provenance && (
          <span className="status-item" data-testid="build-provenance">
            {provenance}
          </span>
        )}
        <span className="status-item">v{version}</span>
        <span className="status-item">Tauri 2.0</span>
      </div>
    </div>
  );
}

export default StatusBar;