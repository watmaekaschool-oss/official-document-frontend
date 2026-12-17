export interface LeaseStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface RefreshLeaseOptions {
  storage: LeaseStorage | null;
  now?: number;
  tabId: string;
  token: string;
  hidden?: boolean;
}

export interface ReleaseRefreshLeaseOptions {
  storage: LeaseStorage | null;
  tabId: string;
  token: string;
}

export const DASHBOARD_REFRESH_LEASE_KEY: string;
export const DASHBOARD_REFRESH_LEASE_MS: number;
export function claimDashboardRefreshLease(options: RefreshLeaseOptions): boolean;
export function releaseDashboardRefreshLease(options: ReleaseRefreshLeaseOptions): boolean;
