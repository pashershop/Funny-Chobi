'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { AdminProfile, EnvironmentStatus } from '@/lib/types';

interface AdminSessionState {
  loading: boolean;
  initialized: boolean;
  requiresSetupSecret: boolean;
  authenticated: boolean;
  admin: AdminProfile | null;
  csrfToken: string | null;
  envStatus: EnvironmentStatus | null;
}

interface AdminContextValue extends AdminSessionState {
  refreshSession: () => Promise<void>;
  setSessionFromAuthResponse: (payload: {
    admin: AdminProfile;
    csrfToken: string;
  }) => void;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminSessionState>({
    loading: true,
    initialized: true,
    requiresSetupSecret: false,
    authenticated: false,
    admin: null,
    csrfToken: null,
    envStatus: null,
  });

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/session', { cache: 'no-store' });
      const data = (await res.json()) as {
        initialized: boolean;
        requiresSetupSecret: boolean;
        authenticated: boolean;
        admin: AdminProfile | null;
        csrfToken: string | null;
        envStatus: EnvironmentStatus | null;
      };
      setState({
        loading: false,
        initialized: data.initialized,
        requiresSetupSecret: data.requiresSetupSecret,
        authenticated: data.authenticated,
        admin: data.admin,
        csrfToken: data.csrfToken,
        envStatus: data.envStatus,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then(
        (data: {
          initialized: boolean;
          requiresSetupSecret: boolean;
          authenticated: boolean;
          admin: AdminProfile | null;
          csrfToken: string | null;
          envStatus: EnvironmentStatus | null;
        }) => {
          if (!active) return;
          setState({
            loading: false,
            initialized: data.initialized,
            requiresSetupSecret: data.requiresSetupSecret,
            authenticated: data.authenticated,
            admin: data.admin,
            csrfToken: data.csrfToken,
            envStatus: data.envStatus,
          });
        }
      )
      .catch(() => {
        if (!active) return;
        setState((prev) => ({ ...prev, loading: false }));
      });
    return () => {
      active = false;
    };
  }, []);

  const setSessionFromAuthResponse = useCallback(
    (payload: { admin: AdminProfile; csrfToken: string }) => {
      setState((prev) => ({
        ...prev,
        loading: false,
        initialized: true,
        authenticated: true,
        admin: payload.admin,
        csrfToken: payload.csrfToken,
      }));
    },
    []
  );

  const logout = useCallback(async () => {
    if (state.csrfToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: {
          'X-CSRF-Token': state.csrfToken,
        },
      }).catch(() => {});
    }
    setState((prev) => ({
      ...prev,
      authenticated: false,
      admin: null,
      csrfToken: null,
    }));
  }, [state.csrfToken]);

  return (
    <AdminContext.Provider
      value={{
        ...state,
        refreshSession,
        setSessionFromAuthResponse,
        logout,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
