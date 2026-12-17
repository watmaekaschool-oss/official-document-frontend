import {
  DASHBOARD_REFRESH_LEASE_KEY,
  claimDashboardRefreshLease,
  releaseDashboardRefreshLease as releaseLease,
} from './refreshCoordinator.mjs';

const tabId = `TAB-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
let currentLeaderToken: string | null = null;

export function isDashboardRefreshLeader(token: string): boolean {
  let leader = false;
  try {
    leader = claimDashboardRefreshLease({
      storage: window.localStorage,
      tabId,
      token,
      hidden: document.hidden,
    });
  } catch {
    // Fail closed: manual refresh remains available, but background polling
    // must not fan out to every tab when shared storage is unavailable.
    leader = false;
  }

  if (leader) currentLeaderToken = token;
  else if (currentLeaderToken === token) currentLeaderToken = null;
  return leader;
}

/** Returns true only when this tab has just acquired leadership. */
export function didBecomeDashboardRefreshLeader(token: string): boolean {
  const wasLeader = currentLeaderToken === token;
  const isLeader = isDashboardRefreshLeader(token);
  return isLeader && !wasLeader;
}

export function releaseDashboardRefreshLease(token: string): void {
  try {
    releaseLease({ storage: window.localStorage, tabId, token });
  } catch {
    // Releasing a lease is best-effort; it will expire automatically.
  } finally {
    if (currentLeaderToken === token) currentLeaderToken = null;
  }
}

export { DASHBOARD_REFRESH_LEASE_KEY };
