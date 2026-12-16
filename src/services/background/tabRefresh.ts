import { claimDashboardRefreshLease } from './refreshCoordinator.mjs';

const tabId = `TAB-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function isDashboardRefreshLeader(token: string): boolean {
  try {
    return claimDashboardRefreshLease({
      storage: window.localStorage,
      tabId,
      token,
      hidden: document.hidden,
    });
  } catch {
    return !document.hidden;
  }
}
