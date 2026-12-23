import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/services';
import type { UserSummary } from '../types';

interface AuthContextValue {
  user: UserSummary | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('nexdesk_token'));
  const [user, setUser] = useState<UserSummary | null>(() => {
    const raw = localStorage.getItem('nexdesk_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem('nexdesk_token'));

  const refreshUser = async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      localStorage.setItem('nexdesk_user', JSON.stringify(me));
    } catch {
      localStorage.removeItem('nexdesk_token');
      localStorage.removeItem('nexdesk_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    localStorage.setItem('nexdesk_token', res.accessToken);
    localStorage.setItem('nexdesk_user', JSON.stringify(res.user));
    setToken(res.accessToken);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore error on logout
    } finally {
      localStorage.removeItem('nexdesk_token');
      localStorage.removeItem('nexdesk_user');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
