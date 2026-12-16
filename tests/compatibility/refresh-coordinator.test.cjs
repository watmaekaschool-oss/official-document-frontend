const test = require('node:test');
const assert = require('node:assert/strict');

test('dashboard refresh lease elects one visible leader and expires safely', async () => {
  const { claimDashboardRefreshLease } = await import('../../src/services/background/refreshCoordinator.mjs');
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.equal(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't', hidden: true }), false);
  assert.equal(claimDashboardRefreshLease({ storage, now: 1000, tabId: 'a', token: 't' }), true);
  assert.equal(claimDashboardRefreshLease({ storage, now: 2000, tabId: 'b', token: 't' }), false);
  assert.equal(claimDashboardRefreshLease({ storage, now: 3000, tabId: 'a', token: 't' }), true);
  assert.equal(claimDashboardRefreshLease({ storage, now: 50_001, tabId: 'b', token: 't' }), true);
  assert.equal(claimDashboardRefreshLease({ storage, now: 50_002, tabId: 'c', token: 'another-token' }), true);
});
