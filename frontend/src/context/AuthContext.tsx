import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminApi } from "../api/adminApi";
import type { AdminUser } from "../types/portfolio";

interface AuthContextValue {
  user: AdminUser | null;
  authenticated: boolean;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authenticated: false,
  loading: true,
  login: async () => {},
  logout: async () => {},
  refreshAuth: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await adminApi.status();
      setAuthenticated(res.authenticated);
      setUser(res.user);
    } catch {
      setAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await adminApi.login(identifier, password);
    setAuthenticated(res.authenticated);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    await adminApi.logout();
    setAuthenticated(false);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, authenticated, loading, login, logout, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
};
