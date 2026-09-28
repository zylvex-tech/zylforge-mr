// CapabilityContext — local-first capability STATE, not authorization.
//
// HONESTY NOTE: nothing in the product currently gates a UI action or an IPC
// command on these values. The desktop app is local-first with no accounts or
// roles at runtime; this provider only stores a capability/permission draft
// (persisted to localStorage) and answers read queries about it. Role →
// permission mapping (`setPermissionsByRole`) produces capability DEFAULTS,
// never hard entitlement. The previous `useCan*` hooks that hard-coded
// `true`/`false` were removed on 2026-09-23 (Phase 1 honesty pass): they had
// zero consumers, and wiring one as authorization would have shipped a lie.
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Capability {
  resource: string;
  action: string;
  granted: boolean;
  scope: 'global' | 'workspace' | 'project';
}

export interface PermissionSet {
  canCreateProjects: boolean;
  canEditProjects: boolean;
  canDeleteProjects: boolean;
  canInviteMembers: boolean;
  canManageSettings: boolean;
  canRunValidation: boolean;
  canExportData: boolean;
  canViewAnalytics: boolean;
  canManageAssignments: boolean; // Education-specific
  canGradeAssignments: boolean; // Education-specific
}

interface CapabilityState {
  currentCapabilities: Capability[];
  workspacePermissions: Record<string, PermissionSet>;
}

export interface CapabilityContextType {
  capabilities: CapabilityState;
  hasCapability: (resource: string, action: string) => boolean;
  hasWorkspacePermission: (workspaceId: string, permission: keyof PermissionSet) => boolean;
  setWorkspacePermissions: (workspaceId: string, permissions: PermissionSet) => void;
  getWorkspacePermissions: (workspaceId: string) => PermissionSet | null;
}

const CapabilityContext = createContext<CapabilityContextType | undefined>(undefined);

const DEFAULT_CAPABILITIES: CapabilityState = {
  currentCapabilities: [],
  workspacePermissions: {}
};

// Default permission sets for different roles
const DEFAULT_PERMISSIONS: Record<string, PermissionSet> = {
  owner: {
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: true,
    canInviteMembers: true,
    canManageSettings: true,
    canRunValidation: true,
    canExportData: true,
    canViewAnalytics: true,
    canManageAssignments: true,
    canGradeAssignments: true
  },
  admin: {
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: true,
    canInviteMembers: true,
    canManageSettings: true,
    canRunValidation: true,
    canExportData: true,
    canViewAnalytics: true,
    canManageAssignments: true,
    canGradeAssignments: true
  },
  member: {
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: false,
    canInviteMembers: false,
    canManageSettings: false,
    canRunValidation: true,
    canExportData: true,
    canViewAnalytics: false,
    canManageAssignments: false,
    canGradeAssignments: false
  },
  guest: {
    canCreateProjects: false,
    canEditProjects: false,
    canDeleteProjects: false,
    canInviteMembers: false,
    canManageSettings: false,
    canRunValidation: true,
    canExportData: false,
    canViewAnalytics: false,
    canManageAssignments: false,
    canGradeAssignments: false
  },
  student: {
    canCreateProjects: false,
    canEditProjects: true, // For assigned projects
    canDeleteProjects: false,
    canInviteMembers: false,
    canManageSettings: false,
    canRunValidation: true,
    canExportData: false,
    canViewAnalytics: false,
    canManageAssignments: false,
    canGradeAssignments: false
  },
  instructor: {
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: true,
    canInviteMembers: false,
    canManageSettings: true,
    canRunValidation: true,
    canExportData: true,
    canViewAnalytics: true,
    canManageAssignments: true,
    canGradeAssignments: true
  }
};

export const CapabilityProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [capabilities, setCapabilities] = useState<CapabilityState>(DEFAULT_CAPABILITIES);

  // Load capability state from localStorage on mount
  useEffect(() => {
    const savedCapabilities = localStorage.getItem('zylforge-capabilities');
    
    if (savedCapabilities) {
      try {
        const parsed = JSON.parse(savedCapabilities);
        setCapabilities(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error('Failed to parse saved capability state:', e);
      }
    }
  }, []);

  // Save capability state to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('zylforge-capabilities', JSON.stringify(capabilities));
  }, [capabilities]);

  const hasCapability = (resource: string, action: string): boolean => {
    return capabilities.currentCapabilities.some(
      cap => cap.resource === resource && cap.action === action && cap.granted
    );
  };

  const hasWorkspacePermission = (workspaceId: string, permission: keyof PermissionSet): boolean => {
    const permissions = capabilities.workspacePermissions[workspaceId];
    return permissions ? permissions[permission] : false;
  };

  const setWorkspacePermissions = (workspaceId: string, permissions: PermissionSet) => {
    setCapabilities(prev => ({
      ...prev,
      workspacePermissions: {
        ...prev.workspacePermissions,
        [workspaceId]: permissions
      }
    }));
  };

  const getWorkspacePermissions = (workspaceId: string): PermissionSet | null => {
    return capabilities.workspacePermissions[workspaceId] || null;
  };

  const value: CapabilityContextType = {
    capabilities,
    hasCapability,
    hasWorkspacePermission,
    setWorkspacePermissions,
    getWorkspacePermissions
  };

  return (
    <CapabilityContext.Provider value={value}>
      {children}
    </CapabilityContext.Provider>
  );
};

export const useCapability = (): CapabilityContextType => {
  const context = useContext(CapabilityContext);
  if (!context) {
    throw new Error('useCapability must be used within a CapabilityProvider');
  }
  return context;
};

// Helper function to set permissions based on role: maps a role name to its
// capability DEFAULTS. Unknown roles fall back to the guest set (most
// restrictive). This is a data mapping only — it does not enforce anything.
export const setPermissionsByRole = (role: string): PermissionSet => {
  return DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.guest;
};
