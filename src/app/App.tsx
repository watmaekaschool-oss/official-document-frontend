import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { LoginPage } from '../features/auth/LoginPage';
import { authApi } from '../services/gas/authApi';
import { SESSION_CHANNEL_NAME, SESSION_STORAGE_KEY, useAuthStore } from '../stores/authStore';

export function App() {
  const { status, token, setAuthenticated, setError, clear } = useAuthStore();
  const queryClient = useQueryClient();
  const [startupMessage, setStartupMessage] = useState('กำลังตรวจสอบเซสชัน…');

  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(SESSION_STORAGE_KEY) || sessionStorage.getItem(SESSION_STORAGE_KEY) || '';
    if (!storedToken) {
      clear();
      setStartupMessage('');
      return;
    }
    authApi.getDashboard(storedToken)
      .then((dashboard) => {
        if (!active) return;
        localStorage.setItem(SESSION_STORAGE_KEY, storedToken);
        sessionStorage.setItem(SESSION_STORAGE_KEY, storedToken);
        queryClient.setQueryData(['dashboard', storedToken], dashboard);
        setAuthenticated(storedToken, dashboard.user, dashboard);
        setStartupMessage('');
      })
      .catch((error: unknown) => {
        if (!active) return;
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        const currentToken = useAuthStore.getState().token;
        if (currentToken) queryClient.removeQueries({ queryKey: ['dashboard', currentToken] });
        clear();
        setStartupMessage('');
        setError(error instanceof Error ? error.message : 'ไม่สามารถตรวจสอบเซสชันได้');
      });
    return () => { active = false; };
  }, [clear, queryClient, setAuthenticated, setError]);

  useEffect(() => {
    if (!token) return;
    let changeChannel: BroadcastChannel | null = null;
    const invalidateDashboard = () => {
      if (!document.hidden) void queryClient.invalidateQueries({ queryKey: ['dashboard', token] });
    };
    try {
      changeChannel = new BroadcastChannel('wmk-saraban-changed-v406');
      changeChannel.addEventListener('message', invalidateDashboard);
    } catch { /* The storage event is the fallback. */ }
    const onStorageChange = (event: StorageEvent) => {
      if (event.key === 'wmk-saraban-changed-v406' && event.newValue) invalidateDashboard();
    };
    const onVisibility = () => { if (!document.hidden) invalidateDashboard(); };
    const onOnline = () => invalidateDashboard();
    window.addEventListener('storage', onStorageChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('storage', onStorageChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      changeChannel?.close();
    };
  }, [queryClient, token]);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(SESSION_CHANNEL_NAME);
      channel.addEventListener('message', (event) => {
        if (event.data?.type === 'logout') {
          const currentToken = useAuthStore.getState().token;
          localStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
          if (currentToken) queryClient.removeQueries({ queryKey: ['dashboard', currentToken] });
          clear();
        }
      });
    } catch { /* Storage event remains the fallback. */ }
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_STORAGE_KEY) return;
      if (!event.newValue) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        const currentToken = useAuthStore.getState().token;
        if (currentToken) queryClient.removeQueries({ queryKey: ['dashboard', currentToken] });
        clear();
      } else if (event.newValue !== useAuthStore.getState().token) {
        window.location.reload();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, [clear, queryClient]);

  if (status === 'authenticated' && token) return <DashboardPage />;
  if (startupMessage) return <div className="wmk-app-loading" role="status">{startupMessage}</div>;
  return <LoginPage />;
}
