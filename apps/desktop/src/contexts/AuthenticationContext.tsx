import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

interface AuthenticationState {
  isAuthenticated: boolean;
  /** true when the user explicitly chose "Continue in Local Mode". */
  isLocalMode: boolean;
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
  /** Enter local engineering mode — the Fusion-style "Work Offline" choice. */
  enterLocalMode: () => void;
  updateProfile: (updates: Partial<AuthenticationState>) => void;
  isGuest: () => boolean;
  hostedIdentityConfigured: boolean;
}

/** Hosted identity is intentionally not configured in this local-first build. */
const HOSTED_IDENTITY_CONFIGURED = false;

const LOCAL_MODE_KEY = "zylforge-local-mode";

const AuthenticationContext = createContext<AuthenticationContextType | undefined>(undefined);

const DEFAULT_AUTHENTICATION: AuthenticationState = {
  isAuthenticated: false,
  isLocalMode: false,
  userId: null,
  email: null,
  displayName: null,
  avatar: null,
  authProvider: null,
  lastLogin: null
};

export const AuthenticationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [authentication, setAuthentication] = useState<AuthenticationState>(() => {
    // Restore local mode choice from localStorage on first render.
    try {
      if (localStorage.getItem(LOCAL_MODE_KEY) === "true") {
        return { ...DEFAULT_AUTHENTICATION, isLocalMode: true };
      }
    } catch { /* ignore */ }
    return DEFAULT_AUTHENTICATION;
  });

  // Account sessions are not available in this offline-first build.
  useEffect(() => {
    setAuthentication(prev => ({ ...DEFAULT_AUTHENTICATION, isLocalMode: prev.isLocalMode }));
  }, []);

  const signIn = async (credentials: { email: string; password: string }): Promise<void> => {
    void credentials;
    throw new Error('Hosted identity is not configured. Use Local Engineering Mode for offline CAD.');
  };

  const enterLocalMode = useCallback(() => {
    setAuthentication(prev => ({ ...prev, isLocalMode: true }));
    try {
      localStorage.setItem(LOCAL_MODE_KEY, "true");
    } catch { /* ignore */ }
  }, []);

  const signOut = () => {
    setAuthentication(DEFAULT_AUTHENTICATION);
    try {
      localStorage.removeItem(LOCAL_MODE_KEY);
    } catch { /* ignore */ }
  };

  const updateProfile = (updates: Partial<AuthenticationState>) => {
    setAuthentication(prev => {
      const updated = { ...prev, ...updates };
      return updated;
    });
  };

  const isGuest = (): boolean => {
    return !authentication.isAuthenticated && !authentication.isLocalMode;
  };

  const value: AuthenticationContextType = {
    authentication,
    signIn,
    signOut,
    enterLocalMode,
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
