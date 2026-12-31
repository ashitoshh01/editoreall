import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { adminRequest } from '@/services/adminApi';

interface SessionResponse {
  authenticated: boolean;
  email: string;
  authConfigured: boolean;
  dbConfigured: boolean;
  emailConfigured: boolean;
}

interface AuthContextValue {
  adminEmail: string;
  isAdmin: boolean;
  loading: boolean;
  authConfigured: boolean;
  dbConfigured: boolean;
  emailConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [adminEmail, setAdminEmail] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [emailConfigured, setEmailConfigured] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await adminRequest<SessionResponse>('session');
      setIsAdmin(Boolean(data.authenticated));
      setAdminEmail(data.email || '');
      setAuthConfigured(Boolean(data.authConfigured));
      setDbConfigured(Boolean(data.dbConfigured));
      setEmailConfigured(Boolean(data.emailConfigured));
    } catch {
      setIsAdmin(false);
      setAdminEmail('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signIn = async (email: string, password: string) => {
    const res = await adminRequest<{
      success: boolean;
      email: string;
      dbConfigured: boolean;
      emailConfigured: boolean;
    }>('login', { email: email.trim(), password });

    if (!res.success) {
      throw new Error('Sign in failed.');
    }
    setIsAdmin(true);
    setAdminEmail(res.email || email.trim());
    setDbConfigured(Boolean(res.dbConfigured));
    setEmailConfigured(Boolean(res.emailConfigured));
  };

  const signOut = async () => {
    try {
      await adminRequest('logout');
    } finally {
      setIsAdmin(false);
      setAdminEmail('');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        adminEmail,
        isAdmin,
        loading,
        authConfigured,
        dbConfigured,
        emailConfigured,
        signIn,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
