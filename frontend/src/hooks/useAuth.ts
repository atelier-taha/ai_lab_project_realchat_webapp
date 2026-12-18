import { useCallback, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import type { User } from '../types/chat';

const TOKEN_STORAGE_KEY = 'hearth_auth_token';
const DEMO_STORAGE_KEY = 'hearth_demo_mode';

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const savedDemo = localStorage.getItem(DEMO_STORAGE_KEY);
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (savedToken) return false;
    return savedDemo === null ? true : savedDemo === 'true';
  });
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    authApi
      .getMe(token)
      .then((me) => {
        if (!cancelled) {
          setUser({ ...me, online: true });
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const session = await authApi.login({ email, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
      localStorage.setItem(DEMO_STORAGE_KEY, 'false');
      setToken(session.access_token);
      setUser({ ...session.user, online: true });
      setIsDemoMode(false);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string, title: string): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        const session = await authApi.register({ name, email, password, title });
        localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
        localStorage.setItem(DEMO_STORAGE_KEY, 'false');
        setToken(session.access_token);
        setUser({ ...session.user, online: true });
        setIsDemoMode(false);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to register');
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateProfile = useCallback(
    async (payload: { name: string; title: string; avatar_color: string }): Promise<boolean> => {
      if (!token) {
        // Local update when running in offline demo mode
        setUser((prev) =>
          prev
            ? {
                ...prev,
                name: payload.name,
                shortName: payload.name.split(/\s+/)[0] || payload.name,
                role: payload.title,
                title: payload.title,
                bg: payload.avatar_color,
                initials: buildInitials(payload.name),
              }
            : null
        );
        return true;
      }

      setLoading(true);
      setError(null);
      try {
        const updated = await authApi.updateProfile(token, payload);
        setUser({ ...updated, online: true });
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update profile');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  const enterDemoMode = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.setItem(DEMO_STORAGE_KEY, 'true');
    setToken(null);
    setUser(null);
    setError(null);
    setIsDemoMode(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.setItem(DEMO_STORAGE_KEY, 'false');
    setToken(null);
    setUser(null);
    setError(null);
    setIsDemoMode(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    token,
    user,
    isDemoMode,
    isAuthenticated: Boolean(token && user),
    loading,
    error,
    login,
    register,
    updateProfile,
    enterDemoMode,
    logout,
    clearError,
  };
}
