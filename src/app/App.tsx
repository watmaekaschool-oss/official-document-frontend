import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { LoginPage } from '../features/auth/LoginPage';
import { authApi } from '../services/gas/authApi';
import { DASHBOARD_REFRESH_LEASE_KEY, isDashboardRefreshLeader } from '../services/background/tabRefresh';
import { SESSION_CHANNEL_NAME, SESSION_STORAGE_KEY, useAuthStore } from '../stores/authStore';

export function App() {
  const status = useAuthStore((state) => state.status);
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [startupMessage, setStartupMessage] = useState('กำลังตรวจสอบเซสชัน…');

  useEffect(() => {
    let active = true;
    let restoreGeneration = 0;

    const restoreSession = async (candidateToken: string) => {
      const nextToken = candidateToken.trim();
      if (!nextToken) return;

      const current = useAuthStore.getState();
      if (current.status === 'authenticated' && current.token === nextToken) return;

      const generation = ++restoreGeneration;
      setStartupMessage('กำลังตรวจสอบเซสชัน…');

      try {
        const dashboard = await authApi.getDashboard(nextToken);
        if (!active || generation !== restoreGeneration) return;

        const latestSharedToken = localStorage.getItem(SESSION_STORAGE_KEY);
        if (latestSharedToken && latestSharedToken !== nextToken) {
          void restoreSession(latestSharedToken);
          return;
        }

        const previousToken = useAuthStore.getState().token;
        if (previousToken && previousToken !== nextToken) {
          queryClient.removeQueries({ queryKey: ['dashboard', previousToken] });
        }

        localStorage.setItem(SESSION_STORAGE_KEY, nextToken);
        sessionStorage.setItem(SESSION_STORAGE_KEY, nextToken);
        queryClient.setQueryData(['dashboard', nextToken], dashboard);
        useAuthStore.getState().setAuthenticated(nextToken, dashboard.user, dashboard);
        setStartupMessage('');
      } catch (error: unknown) {
        if (!active || generation !== restoreGeneration) return;

        // Prefer the latest shared login if an older restore request finishes late.
        const latestSharedToken = localStorage.getItem(SESSION_STORAGE_KEY);
        if (latestSharedToken && latestSharedToken !== nextToken) {
          void restoreSession(latestSharedToken);
          return;
        }

        if (latestSharedToken === nextToken) {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        if (sessionStorage.getItem(SESSION_STORAGE_KEY) === nextToken) {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }

        queryClient.removeQueries({ queryKey: ['dashboard', nextToken] });
        useAuthStore.getState().clear();
        useAuthStore.getState().setError(
          error instanceof Error ? error.message : 'ไม่สามารถตรวจสอบเซสชันได้',
        );
        setStartupMessage('');
      }
    };

    const clearSession = () => {
      const newerSharedToken = localStorage.getItem(SESSION_STORAGE_KEY);
      if (newerSharedToken) {
        void restoreSession(newerSharedToken);
        return;
      }
      restoreGeneration += 1;
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      queryClient.removeQueries({ queryKey: ['dashboard'] });
      useAuthStore.getState().clear();
      setStartupMessage('');
    };

    const handleSessionMessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'logout') {
        clearSession();
        return;
      }
      if (event.data?.type === 'login') {
        const sharedToken = localStorage.getItem(SESSION_STORAGE_KEY);
        if (sharedToken) void restoreSession(sharedToken);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_STORAGE_KEY) return;
      // Read the current value instead of trusting a possibly delayed storage event.
      const latestSharedToken = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!latestSharedToken) {
        clearSession();
        return;
      }
      void restoreSession(latestSharedToken);
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
      channel.addEventListener('message', handleSessionMessage);
    } catch {
      // localStorage storage events remain the cross-tab fallback.
    }
    window.addEventListener('storage', onStorage);

    const storedToken = localStorage.getItem(SESSION_STORAGE_KEY)
      || sessionStorage.getItem(SESSION_STORAGE_KEY)
      || '';
    if (storedToken) {
      void restoreSession(storedToken);
    } else {
      useAuthStore.getState().clear();
      setStartupMessage('');
    }

    return () => {
      active = false;
      restoreGeneration += 1;
      window.removeEventListener('storage', onStorage);
      channel?.removeEventListener('message', handleSessionMessage);
      channel?.close();
    };
  }, [queryClient]);

  useEffect(() => {
    if (!token) return;

    let changeChannel: BroadcastChannel | null = null;
    const invalidateDashboard = () => {
      if (!document.hidden && isDashboardRefreshLeader(token)) {
        void queryClient.invalidateQueries({ queryKey: ['dashboard', token] });
      }
    };

    try {
      changeChannel = new BroadcastChannel('wmk-saraban-changed-v406');
      changeChannel.addEventListener('message', invalidateDashboard);
    } catch {
      // The storage event is the fallback.
    }

    const onStorageChange = (event: StorageEvent) => {
      if (event.key === 'wmk-saraban-changed-v406' && event.newValue) {
        invalidateDashboard();
      } else if (event.key === DASHBOARD_REFRESH_LEASE_KEY && !document.hidden) {
        // A leader released its lease (hidden/closed); let a visible tab claim it.
        invalidateDashboard();
      }
    };
    const onVisibility = () => {
      if (!document.hidden) invalidateDashboard();
    };
    const onOnline = () => invalidateDashboard();

    window.addEventListener('storage', onStorageChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    return () => {
      window.removeEventListener('storage', onStorageChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      changeChannel?.removeEventListener('message', invalidateDashboard);
      changeChannel?.close();
    };
  }, [queryClient, token]);

  if (status === 'authenticated' && token) return <DashboardPage />;
  if (startupMessage) return <div className="wmk-app-loading" role="status">{startupMessage}</div>;
  return <LoginPage />;
}
