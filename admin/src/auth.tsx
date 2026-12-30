import { createContext, useContext, useMemo, useState, ReactNode } from 'react';
import { api } from './api/client';

export type AdminUser = { id: string; name: string; email: string; role: 'super_admin' | 'editor' };

type AuthContextValue = {
  admin: AdminUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(() => {
    try { return JSON.parse(localStorage.getItem('admin_user') || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('admin_token'));

  const value = useMemo<AuthContextValue>(() => ({
    admin,
    token,
    async login(email, password) {
      const res = await api.post('/auth/login', { email, password });
      const data = res.data.data;
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_user', JSON.stringify(data.admin));
      setToken(data.token);
      setAdmin(data.admin);
    },
    logout() {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      setToken(null);
      setAdmin(null);
      location.href = '/login';
    },
  }), [admin, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
