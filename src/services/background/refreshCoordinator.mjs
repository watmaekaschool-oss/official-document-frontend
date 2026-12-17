export const DASHBOARD_REFRESH_LEASE_KEY = 'wmk-saraban-sync-leader-v1';
export const DASHBOARD_REFRESH_LEASE_MS = 45_000;

function tokenFingerprint(token) {
  // This is only a lease partition key, never an authentication credential.
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function readLease(storage) {
  const raw = storage.getItem(DASHBOARD_REFRESH_LEASE_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value.id !== 'string' || typeof value.tokenKey !== 'string') return null;
    return {
      id: value.id,
      tokenKey: value.tokenKey,
      expiresAt: Number(value.expiresAt) || 0,
    };
  } catch {
    return null;
  }
}

/**
 * Best-effort single-tab lease using shared localStorage.
 * Storage failures fail closed so every tab does not start refreshing at once.
 */
export function claimDashboardRefreshLease({ storage, now = Date.now(), tabId, token, hidden = false }) {
  if (!storage || !tabId || !token || hidden) return false;

  const tokenKey = tokenFingerprint(token);
  try {
    const current = readLease(storage);
    const leaseActive = !!current && current.expiresAt > now;
    const ownedByThisTab = leaseActive && current.id === tabId && current.tokenKey === tokenKey;
    const ownedByAnotherTabForSameSession = leaseActive
      && current.id !== tabId
      && current.tokenKey === tokenKey;

    if (ownedByAnotherTabForSameSession) return false;

    if (!leaseActive || current?.tokenKey !== tokenKey || ownedByThisTab) {
      storage.setItem(DASHBOARD_REFRESH_LEASE_KEY, JSON.stringify({
        id: tabId,
        tokenKey,
        expiresAt: now + DASHBOARD_REFRESH_LEASE_MS,
      }));

      // Verify the write because localStorage has no native compare-and-swap.
      const confirmed = readLease(storage);
      return confirmed?.id === tabId
        && confirmed?.tokenKey === tokenKey
        && confirmed.expiresAt > now;
    }

    return false;
  } catch {
    return false;
  }
}

/** Release only the lease owned by this tab and this session. */
export function releaseDashboardRefreshLease({ storage, tabId, token }) {
  if (!storage || !tabId || !token) return false;

  const tokenKey = tokenFingerprint(token);
  try {
    const current = readLease(storage);
    if (current?.id !== tabId || current?.tokenKey !== tokenKey) return false;

    if (typeof storage.removeItem === 'function') {
      storage.removeItem(DASHBOARD_REFRESH_LEASE_KEY);
    } else {
      storage.setItem(DASHBOARD_REFRESH_LEASE_KEY, JSON.stringify({
        id: tabId,
        tokenKey,
        expiresAt: 0,
      }));
    }
    return true;
  } catch {
    return false;
  }
}
