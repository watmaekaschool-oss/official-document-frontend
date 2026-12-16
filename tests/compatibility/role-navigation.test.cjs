const test = require('node:test');
const assert = require('node:assert/strict');

test('React navigation preserves the five existing WMK role menu contracts', async () => {
  const { getDashboardTabs, getActionLabel, getAcknowledgedLabel } = await import('../../src/features/dashboard/dashboardPermissions.mjs');
  assert.deepEqual(getDashboardTabs('ครู'), ['inbox', 'all', 'acknowledged']);
  assert.equal(getAcknowledgedLabel('ครู'), 'รับทราบแล้ว');
  assert.deepEqual(getDashboardTabs('ธุรการ'), ['action', 'inbox', 'all', 'acknowledged']);
  assert.equal(getActionLabel('ธุรการ'), 'งานรอดำเนินการ');
  assert.deepEqual(getDashboardTabs('รองผู้อำนวยการ'), ['action', 'inbox', 'all', 'acknowledged']);
  assert.equal(getActionLabel('รองผู้อำนวยการ'), 'รอพิจารณา');
  assert.deepEqual(getDashboardTabs('ผู้อำนวยการ'), ['action', 'inbox', 'all', 'acknowledged']);
  assert.deepEqual(getDashboardTabs('ผู้ดูแลระบบสารบรรณ'), ['all', 'acknowledged']);
});
