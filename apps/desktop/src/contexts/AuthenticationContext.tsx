import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AuthenticationState {
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  displayName: string | null;
  avatar: string | null;
  authProvider: 'email' | 'google' | 'github' | 'microsoft' | 'sso' | null;
  lastLogin: Date | null;
}

interface AuthenticationContextType {
  authentication: AuthenticationState;
  signIn: (credentials: { email: string; password: string }) => Promise<void>;
  signOut: () => void;
  updateProfile: (updates: Partial<AuthenticationState>) => void;
  isGuest: () => boolean;
  /**
   * Whether a hosted identity provider is configured in this build. It is
   * `false` here: ZylForge is local-first and no hosted identity backend
   * exists yet. The Sign In screen reads this to disable credential entry
   * rather than presenting a form that can never succeed.
   */
  hostedIdentityConfigured: boolean;
}

/** Hosted identity is intentionally not configured in this local-first build. */
const HOSTED_IDENTITY_CONFIGURED = false;

const AuthenticationContext = createContext<AuthenticationContextType | undefined>(undefined);

const DEFAULT_AUTHENTICATION: AuthenticationState = {
  isAuthenticated: false,
  userId: null,
  email: null,
  displayName: null,
  avatar: null,
  authProvider: null,
  lastLogin: null
};

export const AuthenticationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authentication, setAuthentication] = useState<AuthenticationState>(DEFAULT_AUTHENTICATION);

  // Account sessions are not available in this offline-first build. Local CAD
  // does not depend on this provider; hosted account surfaces must not mint a
  // browser-controlled session.
  useEffect(() => {
    setAuthentication(DEFAULT_AUTHENTICATION);
  }, []);

  const signIn = async (credentials: { email: string; password: string }): Promise<void> => {
    void credentials;
    throw new Error('Hosted identity is not configured. Use Local Engineering Mode for offline CAD.');
  };

  const signOut = () => {
    setAuthentication(DEFAULT_AUTHENTICATION);
    // Do NOT remove experience state - it must persist independently
    // localStorage.removeItem('zylforge-intent');
    // localStorage.removeItem('zylforge-experience-mode');
  };

  const updateProfile = (updates: Partial<AuthenticationState>) => {
    setAuthentication(prev => {
      const updated = { ...prev, ...updates };
      return updated;
    });
  };

  const isGuest = (): boolean => {
    return !authentication.isAuthenticated;
  };

  const value: AuthenticationContextType = {
    authentication,
    signIn,
    signOut,
    updateProfile,
    isGuest,
    hostedIdentityConfigured: HOSTED_IDENTITY_CONFIGURED
  };

  return (
    <AuthenticationContext.Provider value={value}>
      {children}
    </AuthenticationContext.Provider>
  );
};

export const useAuthentication = (): AuthenticationContextType => {
  const context = useContext(AuthenticationContext);
  if (!context) {
    throw new Error('useAuthentication must be used within an AuthenticationProvider');
  }
  return context;
};

// Hook for checking if user is guest
export const useGuest = () => {
  const { isGuest } = useAuthentication();
  return isGuest;
};

// Hook for getting current user info
export const useCurrentUser = () => {
  const { authentication } = useAuthentication();
  return authentication;
};
