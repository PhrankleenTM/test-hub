// who is logged in
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AuthSession, Membership, User, Workspace } from '../types';
import {
  getMe,
  logout as logoutApi,
  switchWorkspace as switchWorkspaceApi,
} from '../api/auth.api';

type AuthValue = {
  user: User | null;
  workspace: Workspace | null;
  memberships: Membership[];
  loading: boolean;
  paymentsEnabled: boolean;
  setSession: (session: AuthSession) => void;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  // loads the session from the cookie
  async function refresh() {
    try {
      setSessionState(await getMe());
    } catch {
      setSessionState(null);
    }
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setSession(next: AuthSession) {
    setSessionState(next);
  }

  async function switchWorkspace(workspaceId: string) {
    await switchWorkspaceApi(workspaceId);
    await refresh();
  }

  async function logout() {
    await logoutApi();
    setSessionState(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        workspace: session?.workspace ?? null,
        memberships: session?.memberships ?? [],
        loading,
        paymentsEnabled: session?.paymentsEnabled ?? false,
        setSession,
        switchWorkspace,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
