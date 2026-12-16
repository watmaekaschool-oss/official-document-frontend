export const DASHBOARD_REFRESH_LEASE_KEY = 'wmk-saraban-sync-leader-v1';
export const DASHBOARD_REFRESH_LEASE_MS = 45_000;

function tokenFingerprint(token) {
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function claimDashboardRefreshLease({ storage, now = Date.now(), tabId, token, hidden = false }) {
  if (!storage || !tabId || !token || hidden) return false;
  const tokenKey = tokenFingerprint(token);
  try {
    const current = JSON.parse(storage.getItem(DASHBOARD_REFRESH_LEASE_KEY) || 'null');
    const expired = !current || Number(current.expiresAt || 0) <= now;
    const sessionChanged = !!current && current.tokenKey !== tokenKey;
    const ownedByThisTab = current?.id === tabId && current?.tokenKey === tokenKey;
    if (expired || sessionChanged || ownedByThisTab) {
      storage.setItem(DASHBOARD_REFRESH_LEASE_KEY, JSON.stringify({
        id: tabId,
        tokenKey,
        expiresAt: now + DASHBOARD_REFRESH_LEASE_MS,
      }));
      const confirmed = JSON.parse(storage.getItem(DASHBOARD_REFRESH_LEASE_KEY) || 'null');
      return confirmed?.id === tabId && confirmed?.tokenKey === tokenKey;
    }
    return false;
  } catch {
    // If localStorage is unavailable, allow a visible tab to refresh rather than freeze data.
    return true;
  }
}
