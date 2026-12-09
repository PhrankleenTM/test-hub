// who is logged in
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User, Workspace } from '../types';
import { getMe, logout as logoutApi } from '../api/auth.api';

type AuthValue = {
  user: User | null;
  workspace: Workspace | null;
  loading: boolean;
  setSession: (user: User, workspace: Workspace) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

  // restores the session on page load
  useEffect(() => {
    getMe()
      .then((data) => {
        setUser(data.user);
        setWorkspace(data.workspace);
      })
      .catch(() => {
        setUser(null);
        setWorkspace(null);
      })
      .finally(() => setLoading(false));
  }, []);

  function setSession(nextUser: User, nextWorkspace: Workspace) {
    setUser(nextUser);
    setWorkspace(nextWorkspace);
  }

  async function logout() {
    await logoutApi();
    setUser(null);
    setWorkspace(null);
  }

  return (
    <AuthContext.Provider value={{ user, workspace, loading, setSession, logout }}>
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
