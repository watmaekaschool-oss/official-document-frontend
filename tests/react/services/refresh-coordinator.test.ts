import { describe, expect, it } from 'vitest';
import {
  claimDashboardRefreshLease,
  DASHBOARD_REFRESH_LEASE_KEY,
  releaseDashboardRefreshLease,
  type LeaseStorage,
} from '../../../src/services/background/refreshCoordinator.mjs';

class MemoryStorage implements LeaseStorage {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

describe('dashboard refresh coordination', () => {
  it('does not elect a hidden tab as refresh leader', () => {
    expect(claimDashboardRefreshLease({
      storage: new MemoryStorage(), now: 1000, tabId: 'a', token: 't', hidden: true,
    })).toBe(false);
  });

  it('elects one tab and renews its own lease', () => {
    const storage = new MemoryStorage();

    expect(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't' })).toBe(true);
    expect(claimDashboardRefreshLease({ storage, now: 2000, tabId: 'b', token: 't' })).toBe(false);
    expect(claimDashboardRefreshLease({ storage, now: 3000, tabId: 'a', token: 't' })).toBe(true);
  });

  it('allows a new visible tab to take over an expired lease', () => {
    const storage = new MemoryStorage();

    expect(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't' })).toBe(true);
    expect(claimDashboardRefreshLease({ storage, now: 50001, tabId: 'b', token: 't' })).toBe(true);
  });

  it('does not share a lease across different session tokens', () => {
    const storage = new MemoryStorage();

    expect(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 'token-a' })).toBe(true);
    expect(claimDashboardRefreshLease({ storage, now: 2000, tabId: 'b', token: 'token-b' })).toBe(true);
  });

  it('releases only the lease owned by the same tab and session', () => {
    const storage = new MemoryStorage();

    expect(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't' })).toBe(true);
    expect(releaseDashboardRefreshLease({ storage, tabId: 'b', token: 't' })).toBe(false);
    expect(releaseDashboardRefreshLease({ storage, tabId: 'a', token: 'other' })).toBe(false);
    expect(releaseDashboardRefreshLease({ storage, tabId: 'a', token: 't' })).toBe(true);
    expect(storage.getItem(DASHBOARD_REFRESH_LEASE_KEY)).toBeNull();
    expect(claimDashboardRefreshLease({ storage, now: 2000, tabId: 'b', token: 't' })).toBe(true);
  });

  it('fails closed when shared storage throws', () => {
    const brokenStorage: LeaseStorage = {
      getItem() { throw new Error('storage unavailable'); },
      setItem() { throw new Error('storage unavailable'); },
    };

    expect(claimDashboardRefreshLease({
      storage: brokenStorage, now: 1000, tabId: 'a', token: 't',
    })).toBe(false);
  });

  it('recovers from malformed lease data', () => {
    const storage = new MemoryStorage();
    storage.setItem(DASHBOARD_REFRESH_LEASE_KEY, '{not-json');

    expect(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't' })).toBe(true);
  });
});
