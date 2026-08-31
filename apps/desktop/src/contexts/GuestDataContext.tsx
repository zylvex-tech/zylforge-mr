import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface GuestProject {
  id: string;
  name: string;
  createdAt: Date;
  data: any; // Project data
}

interface GuestPreferences {
  // Guest-specific preferences subset
  demoMode: boolean;
  showWelcome: boolean;
}

interface GuestWorkState {
  // Current work state
  currentProjectId: string | null;
  recentProjects: string[];
}

interface GuestDataState {
  projects: GuestProject[];
  preferences: GuestPreferences;
  workState: GuestWorkState;
  migrationStatus: 'none' | 'pending' | 'completed' | 'failed';
}

interface GuestDataContextType {
  guestData: GuestDataState;
  addGuestProject: (project: GuestProject) => void;
  removeGuestProject: (projectId: string) => void;
  updateGuestPreferences: (preferences: Partial<GuestPreferences>) => void;
  setCurrentProject: (projectId: string | null) => void;
  setMigrationStatus: (status: GuestDataState['migrationStatus']) => void;
  migrateToUser: (userId: string) => Promise<boolean>;
  clearGuestData: () => void;
  hasGuestData: () => boolean;
}

const GuestDataContext = createContext<GuestDataContextType | undefined>(undefined);

const DEFAULT_GUEST_DATA: GuestDataState = {
  projects: [],
  preferences: {
    demoMode: true,
    showWelcome: true
  },
  workState: {
    currentProjectId: null,
    recentProjects: []
  },
  migrationStatus: 'none'
};

export const GuestDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [guestData, setGuestData] = useState<GuestDataState>(DEFAULT_GUEST_DATA);

  // Load guest data from localStorage on mount
  useEffect(() => {
    const savedGuestData = localStorage.getItem('zylforge-guest-data');
    
    if (savedGuestData) {
      try {
        const parsed = JSON.parse(savedGuestData);
        setGuestData(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error('Failed to parse saved guest data:', e);
      }
    }
  }, []);

  // Save guest data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('zylforge-guest-data', JSON.stringify(guestData));
  }, [guestData]);

  const addGuestProject = (project: GuestProject) => {
    setGuestData(prev => ({
      ...prev,
      projects: [...prev.projects, project],
      workState: {
        ...prev.workState,
        currentProjectId: project.id,
        recentProjects: [project.id, ...prev.workState.recentProjects.slice(0, 4)]
      }
    }));
  };

  const removeGuestProject = (projectId: string) => {
    setGuestData(prev => ({
      ...prev,
      projects: prev.projects.filter(p => p.id !== projectId),
      workState: {
        ...prev.workState,
        currentProjectId: prev.workState.currentProjectId === projectId ? null : prev.workState.currentProjectId,
        recentProjects: prev.workState.recentProjects.filter(id => id !== projectId)
      }
    }));
  };

  const updateGuestPreferences = (preferences: Partial<GuestPreferences>) => {
    setGuestData(prev => ({
      ...prev,
      preferences: { ...prev.preferences, ...preferences }
    }));
  };

  const setCurrentProject = (projectId: string | null) => {
    setGuestData(prev => ({
      ...prev,
      workState: {
        ...prev.workState,
        currentProjectId: projectId
      }
    }));
  };

  const setMigrationStatus = (status: GuestDataState['migrationStatus']) => {
    setGuestData(prev => ({ ...prev, migrationStatus: status }));
  };

  const migrateToUser = async (_userId: string): Promise<boolean> => {
    // Simulate migration (replace with real backend logic)
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // In real implementation, this would:
      // 1. Send guest projects to backend
      // 2. Associate them with the new user account
      // 3. Clear local guest data
      // 4. Set migration status to completed
      
      setGuestData(prev => ({ ...prev, migrationStatus: 'completed' }));
      
      // Clear guest data after successful migration
      // clearGuestData(); // Uncomment when backend integration is ready
      
      return true;
    } catch (error) {
      console.error('Migration failed:', error);
      setGuestData(prev => ({ ...prev, migrationStatus: 'failed' }));
      return false;
    }
  };

  const clearGuestData = () => {
    setGuestData(DEFAULT_GUEST_DATA);
    localStorage.removeItem('zylforge-guest-data');
  };

  const hasGuestData = (): boolean => {
    return guestData.projects.length > 0 || guestData.workState.currentProjectId !== null;
  };

  const value: GuestDataContextType = {
    guestData,
    addGuestProject,
    removeGuestProject,
    updateGuestPreferences,
    setCurrentProject,
    setMigrationStatus,
    migrateToUser,
    clearGuestData,
    hasGuestData
  };

  return (
    <GuestDataContext.Provider value={value}>
      {children}
    </GuestDataContext.Provider>
  );
};

export const useGuestData = (): GuestDataContextType => {
  const context = useContext(GuestDataContext);
  if (!context) {
    throw new Error('useGuestData must be used within a GuestDataProvider');
  }
  return context;
};

// Hook for checking if user has guest data
export const useHasGuestData = () => {
  const { hasGuestData } = useGuestData();
  return hasGuestData();
};

// Hook for getting guest projects
export const useGuestProjects = () => {
  const { guestData } = useGuestData();
  return guestData.projects;
};

// IMPORTANT: All guest data must be clearly labeled as "LOCAL DEMO PERSISTENCE"
// This is NOT cloud synchronization. It is browser-local storage only.
// Do not make claims about cloud sync for guest data.
