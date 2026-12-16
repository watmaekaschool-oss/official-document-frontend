const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React dashboard exposes legacy acknowledgement status filtering and page navigation', () => {
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  assert.match(dashboard, /selectDashboardDocuments</);
  assert.match(dashboard, /value=\{acknowledgementFilter\}/);
  assert.match(dashboard, /value="unread"/);
  assert.match(dashboard, /value="incomplete"/);
  assert.match(dashboard, /selection\.page/);
  assert.match(dashboard, /ก่อนหน้า/);
  assert.match(dashboard, /ถัดไป/);
});

test('React dashboard preserves the row-level acknowledgement entry point for pending inbox items', () => {
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  assert.match(dashboard, /needsAcknowledgement/);
  assert.match(dashboard, /acknowledgedAt/);
  assert.match(dashboard, /รับทราบ/);
  assert.match(dashboard, /setSelectedDocument\(doc\)/);
});
