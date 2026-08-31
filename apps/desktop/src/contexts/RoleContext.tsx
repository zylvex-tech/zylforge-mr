import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type UserRole = 'student' | 'instructor' | 'engineer' | 'administrator' | 'developer';

interface RoleState {
  currentRole: UserRole | null;
  availableRoles: UserRole[];
}

interface RoleContextType {
  role: RoleState;
  setCurrentRole: (role: UserRole | null) => void;
  hasRole: (role: UserRole) => boolean;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

const DEFAULT_ROLE: RoleState = {
  currentRole: null,
  availableRoles: ['engineer'] // Default role for new users
};

export const RoleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<RoleState>(DEFAULT_ROLE);

  // Load role state from localStorage on mount
  useEffect(() => {
    const savedRole = localStorage.getItem('zylforge-roles');
    
    if (savedRole) {
      try {
        const parsed = JSON.parse(savedRole) as Partial<RoleState>;
        setRoleState(prev => ({
          currentRole: parsed.currentRole ?? prev.currentRole,
          availableRoles: parsed.availableRoles ?? prev.availableRoles
        }));
      } catch (e) {
        console.error('Failed to parse saved role state:', e);
      }
    }
  }, []);

  // Save role state to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('zylforge-roles', JSON.stringify(role));
  }, [role]);

  const setCurrentRole = (newRole: UserRole | null) => {
    setRoleState(prev => ({ ...prev, currentRole: newRole }));
  };


  const hasRole = (targetRole: UserRole): boolean => {
    return role.currentRole === targetRole;
  };

  const value: RoleContextType = {
    role,
    setCurrentRole,
    hasRole
  };

  return (
    <RoleContext.Provider value={value}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = (): RoleContextType => {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};

// Hook for checking if user is a student
export const useIsStudent = () => {
  const { hasRole } = useRole();
  return hasRole('student');
};

// Hook for checking if user is an instructor
export const useIsInstructor = () => {
  const { hasRole } = useRole();
  return hasRole('instructor');
};


