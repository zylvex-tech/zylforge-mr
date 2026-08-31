import { useState } from 'react';
import { useWorkspace } from '../contexts/WorkspaceContext';
import { useAuthentication } from '../contexts/AuthenticationContext';
import WorkspaceSwitcher from './WorkspaceSwitcher';

function ProjectSwitcher() {
  const { workspace } = useWorkspace();
  const { authentication } = useAuthentication();
  const [showWorkspaceSwitcher, setShowWorkspaceSwitcher] = useState(false);

  const currentWorkspace = workspace.availableWorkspaces.find(w => w.id === workspace.currentWorkspaceId);

  const handleWorkspaceSwitcherOpen = () => {
    setShowWorkspaceSwitcher(true);
  };

  const handleWorkspaceSwitcherClose = () => {
    setShowWorkspaceSwitcher(false);
  };

  const getWorkspaceIcon = (type: string) => {
    switch (type) {
      case 'personal': return '👤';
      case 'institutional': return '🏛️';
      case 'collaborative': return '👥';
      default: return '📁';
    }
  };

  return (
    <div className="project-switcher">
      {authentication.isAuthenticated ? (
        <button 
          className="project-switcher-button"
          onClick={handleWorkspaceSwitcherOpen}
          title="Switch workspace"
        >
          {currentWorkspace ? (
            <>
              <span className="workspace-icon">{getWorkspaceIcon(currentWorkspace.type)}</span>
              <span className="project-name">{currentWorkspace.name}</span>
              <span className="project-switcher-icon">▼</span>
            </>
          ) : (
            <>
              <span className="workspace-icon">📁</span>
              <span className="project-name">No Workspace</span>
              <span className="project-switcher-icon">▼</span>
            </>
          )}
        </button>
      ) : (
        <button
          className="project-switcher-button guest-mode"
          onClick={handleWorkspaceSwitcherOpen}
          title="Local demo workspace — saved on this device only. Click to switch or create a workspace."
          aria-label="Local demo workspace — open workspace switcher"
          aria-haspopup="dialog"
        >
          <span className="workspace-icon" aria-hidden="true">⌂</span>
          <span className="project-name">Local Demo</span>
          <span className="project-switcher-icon">▼</span>
        </button>
      )}
      
      {showWorkspaceSwitcher && (
        <WorkspaceSwitcher onClose={handleWorkspaceSwitcherClose} />
      )}
    </div>
  );
}

export default ProjectSwitcher;
