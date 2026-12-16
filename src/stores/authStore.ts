import { create } from 'zustand';
import type { DashboardResult, WmkUser } from '../services/gas/authApi';

export const SESSION_STORAGE_KEY = 'officialDocToken';
export const SESSION_CHANNEL_NAME = 'wmk-saraban-session-v1';

interface AuthState {
  token: string;
  user: WmkUser | null;
  dashboard: DashboardResult | null;
  status: 'booting' | 'anonymous' | 'authenticated' | 'error';
  error: string | null;
  setAuthenticated: (token: string, user: WmkUser, dashboard: DashboardResult) => void;
  setDashboard: (dashboard: DashboardResult) => void;
  setError: (error: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: '',
  user: null,
  dashboard: null,
  status: 'booting',
  error: null,
  setAuthenticated: (token, user, dashboard) => set({ token, user, dashboard, status: 'authenticated', error: null }),
  setDashboard: (dashboard) => set({ dashboard, user: dashboard.user, status: 'authenticated', error: null }),
  setError: (error) => set({ error, status: 'error' }),
  clear: () => set({ token: '', user: null, dashboard: null, status: 'anonymous', error: null }),
}));
