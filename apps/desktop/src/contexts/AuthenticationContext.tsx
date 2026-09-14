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

const LOCAL_USER_KEY = "zylforge-local-user";
const LOCAL_MODE_KEY = "zylforge-local-mode";

interface LocalUser {
  userId: string;
  email: string;
  displayName: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

function loadLocalUser(): LocalUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) as LocalUser : null;
  } catch { return null; }
}

function saveLocalUser(user: LocalUser): void {
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(salt + password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateSalt(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array).map(b => b.toString(16).padStart(2, "0")).join("");
}

function generateUserId(): string {
  const array = new Uint8Array(8);
  crypto.getRandomValues(array);
  return "local-" + Array.from(array).map(b => b.toString(16).padStart(2, "0")).join("");
}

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

  // Restore session from localStorage on mount.
  useEffect(() => {
    try {
      const sessionRaw = localStorage.getItem("zylforge-session");
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw) as {
          userId: string;
          email: string;
          displayName: string;
          lastLogin: string;
        };
        setAuthentication({
          isAuthenticated: true,
          isLocalMode: true,
          userId: session.userId,
          email: session.email,
          displayName: session.displayName,
          avatar: null,
          authProvider: "email",
          lastLogin: new Date(session.lastLogin),
        });
      }
    } catch { /* ignore */ }
  }, []);

  /**
   * Sign in with email + password. If no local user exists, this creates one
   * (register-on-first-login). If a user exists, the password is verified.
   */
  const signIn = useCallback(async (credentials: { email: string; password: string }): Promise<void> => {
    const { email, password } = credentials;

    if (!email || !password) {
      throw new Error("Email and password are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const existingUser = loadLocalUser();

    if (existingUser && existingUser.email === email) {
      // Verify password against stored hash.
      const computedHash = await hashPassword(password, existingUser.salt);
      if (computedHash !== existingUser.passwordHash) {
        throw new Error("Incorrect password.");
      }
      // Sign in succeeded.
      const now = new Date();
      setAuthentication({
        isAuthenticated: true,
        isLocalMode: true,
        userId: existingUser.userId,
        email: existingUser.email,
        displayName: existingUser.displayName,
        avatar: null,
        authProvider: "email",
        lastLogin: now,
      });
      try {
        localStorage.setItem("zylforge-session", JSON.stringify({
          userId: existingUser.userId,
          email: existingUser.email,
          displayName: existingUser.displayName,
          lastLogin: now.toISOString(),
        }));
        localStorage.setItem(LOCAL_MODE_KEY, "true");
      } catch { /* ignore */ }
      return;
    }

    if (existingUser && existingUser.email !== email) {
      throw new Error(
        `A local account already exists for ${existingUser.email}. ` +
        "ZylForge supports one local account per workstation. Sign in with the existing email, or clear the stored account in Settings."
      );
    }

    // Register: first-time sign-in creates the local account.
    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);
    const userId = generateUserId();
    const displayName = email.split("@")[0];

    const newUser: LocalUser = {
      userId,
      email,
      displayName,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    };
    saveLocalUser(newUser);

    const now = new Date();
    setAuthentication({
      isAuthenticated: true,
      isLocalMode: true,
      userId,
      email,
      displayName,
      avatar: null,
      authProvider: "email",
      lastLogin: now,
    });
    try {
      localStorage.setItem("zylforge-session", JSON.stringify({
        userId,
        email,
        displayName,
        lastLogin: now.toISOString(),
      }));
      localStorage.setItem(LOCAL_MODE_KEY, "true");
    } catch { /* ignore */ }
  }, []);

  const enterLocalMode = useCallback(() => {
    setAuthentication(prev => ({ ...prev, isLocalMode: true }));
    try {
      localStorage.setItem(LOCAL_MODE_KEY, "true");
    } catch { /* ignore */ }
  }, []);

  const signOut = useCallback(() => {
    setAuthentication(DEFAULT_AUTHENTICATION);
    try {
      localStorage.removeItem(LOCAL_MODE_KEY);
      localStorage.removeItem("zylforge-session");
    } catch { /* ignore */ }
  }, []);

  const updateProfile = useCallback((updates: Partial<AuthenticationState>) => {
    setAuthentication(prev => {
      const updated = { ...prev, ...updates };
      // Persist display name changes to the stored local user.
      if (updates.displayName && updated.email) {
        const user = loadLocalUser();
        if (user && user.email === updated.email) {
          user.displayName = updates.displayName;
          saveLocalUser(user);
        }
      }
      return updated;
    });
  }, []);

  const isGuest = useCallback((): boolean => {
    return !authentication.isAuthenticated && !authentication.isLocalMode;
  }, [authentication.isAuthenticated, authentication.isLocalMode]);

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
