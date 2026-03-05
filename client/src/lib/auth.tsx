import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { apiFetch, ApiError } from './api';

interface User {
  id: string;
  email: string | null;
  name: string;
  avatarUrl: string | null;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: User }>('/auth/refresh', { method: 'POST' });
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  // On mount, try to get current user
  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch<{ user: User }>('/auth/me');
        setUser(data.user);
      } catch {
        // Try refresh
        try {
          const data = await apiFetch<{ user: User }>('/auth/refresh', { method: 'POST' });
          setUser(data.user);
        } catch {
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Silent refresh every 13 minutes
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(refreshAuth, 13 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user, refreshAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(data.user);
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string) => {
    const data = await apiFetch<{ user: User }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    setUser(data.user);
  }, []);

  const logoutFn = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout: logoutFn,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
