import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import type { WorkspaceTypeId } from '../domain/firstInteraction';
import { readNativeWorkspaceState, readWorkspaceMirror, saveWorkspaceState, writeWorkspaceMirror } from '../domain/workspacePersistence';

export interface Workspace {
  id: string;
  name: string;
  type: 'personal' | 'institutional' | 'collaborative';
  ownerId: string;
  memberCount: number;
  plan: 'free' | 'professional' | 'enterprise';
  createdAt: Date;
}

type WorkspaceRole = 'owner' | 'admin' | 'member' | 'guest';

interface WorkspaceState {
  currentWorkspaceId: string | null;
  availableWorkspaces: Workspace[];
  workspaceRoles: Record<string, WorkspaceRole>;
  defaultWorkspaceId: string | null;
  workspaceRequirement: WorkspaceTypeId | null;
}

interface WorkspaceContextType {
  workspace: WorkspaceState;
  setCurrentWorkspace: (workspaceId: string | null) => void;
  setWorkspaceRequirement: (requirement: WorkspaceTypeId | null) => void;
  addWorkspace: (workspace: Workspace) => void;
  removeWorkspace: (workspaceId: string) => void;
  updateWorkspace: (workspaceId: string, updates: Partial<Workspace>) => void;
  createWorkspace: (name: string, type: Workspace['type']) => Workspace;
  getWorkspaceRole: (workspaceId: string) => WorkspaceRole | null;
  hasWorkspace: () => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

const DEFAULT_WORKSPACE: WorkspaceState = {
  currentWorkspaceId: null,
  availableWorkspaces: [],
  workspaceRoles: {},
  defaultWorkspaceId: null,
  workspaceRequirement: null,
};

const DEFAULT_PERSONAL_WORKSPACE_NAME = "Personal Engineering";

function newWorkspaceId(): string {
  return `workspace-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const WorkspaceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // First paint is synchronous from the localStorage mirror so the UI never shows
  // an empty workspace while the native store is read. A guest is never stranded
  // with zero workspaces: an absent mirror means first run, so the default
  // personal workspace is created here rather than one render later.
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    const mirrored = readWorkspaceMirror();
    if (mirrored) return { ...DEFAULT_WORKSPACE, ...(mirrored as Partial<WorkspaceState>) };
    const personal: Workspace = {
      id: newWorkspaceId(),
      name: DEFAULT_PERSONAL_WORKSPACE_NAME,
      type: "personal",
      ownerId: "local-user",
      memberCount: 1,
      plan: "free",
      createdAt: new Date(),
    };
    return {
      currentWorkspaceId: personal.id,
      availableWorkspaces: [personal],
      workspaceRoles: { [personal.id]: "owner" },
      defaultWorkspaceId: personal.id,
      workspaceRequirement: null,
    };
  });

  // Native app-data is the store of record. Adopt it once it resolves; it wins over
  // the mirror because the mirror lives in the WebView2 profile and can be wiped
  // independently of the install.
  useEffect(() => {
    let alive = true;
    void readNativeWorkspaceState().then((native) => {
      if (alive && native) {
        setWorkspace((prev) => ({ ...prev, ...(native as Partial<WorkspaceState>) }));
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  // Persist on change: the mirror synchronously (so a reload is always covered),
  // the native store asynchronously (so an institution's backup covers it too).
  useEffect(() => {
    writeWorkspaceMirror(workspace);
    void saveWorkspaceState(workspace);
  }, [workspace]);

  const setCurrentWorkspace = useCallback((workspaceId: string | null) => {
    setWorkspace((prev) => ({ ...prev, currentWorkspaceId: workspaceId }));
  }, []);

  const setWorkspaceRequirement = useCallback((requirement: WorkspaceTypeId | null) => {
    setWorkspace((prev) => ({ ...prev, workspaceRequirement: requirement }));
  }, []);

  const addWorkspace = useCallback((newWorkspace: Workspace) => {
    setWorkspace((prev) => ({
      ...prev,
      availableWorkspaces: [...prev.availableWorkspaces, newWorkspace],
      workspaceRoles: {
        ...prev.workspaceRoles,
        [newWorkspace.id]: "owner",
      },
    }));
  }, []);

  /** Create a workspace synchronously and switch to it. No simulation. */
  const createWorkspace = useCallback((name: string, type: Workspace["type"]): Workspace => {
    const created: Workspace = {
      id: newWorkspaceId(),
      name: name.trim() || "Untitled Workspace",
      type,
      ownerId: "local-user",
      memberCount: 1,
      plan: "free",
      createdAt: new Date(),
    };
    setWorkspace((prev) => ({
      ...prev,
      currentWorkspaceId: created.id,
      availableWorkspaces: [...prev.availableWorkspaces, created],
      workspaceRoles: { ...prev.workspaceRoles, [created.id]: "owner" },
    }));
    return created;
  }, []);

  const removeWorkspace = useCallback((workspaceId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      availableWorkspaces: prev.availableWorkspaces.filter((w) => w.id !== workspaceId),
      workspaceRoles: Object.fromEntries(
        Object.entries(prev.workspaceRoles).filter(([id]) => id !== workspaceId),
      ),
      currentWorkspaceId: prev.currentWorkspaceId === workspaceId ? null : prev.currentWorkspaceId,
      defaultWorkspaceId: prev.defaultWorkspaceId === workspaceId ? null : prev.defaultWorkspaceId,
    }));
  }, []);

  const updateWorkspace = useCallback((workspaceId: string, updates: Partial<Workspace>) => {
    setWorkspace((prev) => ({
      ...prev,
      availableWorkspaces: prev.availableWorkspaces.map((w) =>
        w.id === workspaceId ? { ...w, ...updates } : w,
      ),
    }));
  }, []);

  const getWorkspaceRole = useCallback(
    (workspaceId: string): WorkspaceRole | null => workspace.workspaceRoles[workspaceId] || null,
    [workspace.workspaceRoles],
  );

  const hasWorkspace = useCallback((): boolean => workspace.currentWorkspaceId !== null, [workspace.currentWorkspaceId]);

  const value: WorkspaceContextType = {
    workspace,
    setCurrentWorkspace,
    setWorkspaceRequirement,
    addWorkspace,
    removeWorkspace,
    updateWorkspace,
    createWorkspace,
    getWorkspaceRole,
    hasWorkspace,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = (): WorkspaceContextType => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
};

/** Non-throwing variant for surfaces that render outside the provider tree
 *  (isolated component tests, future embedded panels). Returns null when no
 *  provider is mounted, so callers can state an honest unknown instead of
 *  inventing a workspace name. */
export const useOptionalWorkspace = (): WorkspaceContextType | null =>
  useContext(WorkspaceContext) ?? null;

// Hook for getting current workspace
export const useCurrentWorkspace = () => {
  const { workspace } = useWorkspace();
  return workspace.availableWorkspaces.find((w) => w.id === workspace.currentWorkspaceId) || null;
};

// Hook for checking if user has a workspace
export const useHasWorkspace = () => {
  const { hasWorkspace } = useWorkspace();
  return hasWorkspace();
};
