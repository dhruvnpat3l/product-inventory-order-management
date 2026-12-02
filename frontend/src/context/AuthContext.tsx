import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AxiosInstance } from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { createAuthAxios, createGuestAxios } from '../api/axios';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  axiosInstance: AxiosInstance;
  axiosInstanceGuest: AxiosInstance;
  setSession: (authData: AuthResponse) => User;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const clearSession = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const logout = useCallback(() => {
    clearSession();
    toast.success('Signed out successfully.');
  }, [clearSession]);

  const handleSessionExpired = useCallback(() => {
    clearSession();
    toast.error('Session expired. Please sign in again.');
  }, [clearSession]);

  // Keep latest callbacks in refs so Axios instances stay stable across renders
  const clearSessionRef = useRef(clearSession);
  const sessionExpiredRef = useRef(handleSessionExpired);
  useEffect(() => {
    clearSessionRef.current = clearSession;
    sessionExpiredRef.current = handleSessionExpired;
  }, [clearSession, handleSessionExpired]);

  const axiosInstanceGuest = useMemo(() => createGuestAxios(), []);
  const axiosInstance = useMemo(
    () => createAuthAxios(axiosInstanceGuest, () => sessionExpiredRef.current()),
    [axiosInstanceGuest]
  );

  useEffect(() => {
    const restoreSession = async () => {
      const access = localStorage.getItem('access_token');
      if (!access) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await axiosInstance.get<User>('/auth/me/');
        setUser(data);
      } catch {
        clearSessionRef.current();
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, [axiosInstance]);

  const setSession = useCallback(
    (authData: AuthResponse): User => {
      queryClient.clear();
      localStorage.setItem('access_token', authData.access);
      localStorage.setItem('refresh_token', authData.refresh);
      setUser(authData.user);
      return authData.user;
    },
    [queryClient]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'ADMIN',
        axiosInstance,
        axiosInstanceGuest,
        setSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
