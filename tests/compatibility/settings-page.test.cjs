const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React settings page preserves role-gated admin settings and existing GAS save APIs', () => {
  const settings = read('src/features/settings/SettingsPage.tsx');
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  for (const section of ['account', 'signature', 'users', 'import', 'receive', 'system', 'telegram', 'worklinks', 'data']) assert.match(settings, new RegExp(section));
  for (const api of ['saveImportDefaults', 'saveReceiveSettings', 'saveTelegramSettings', 'sendTelegramTest', 'saveWorkLinks']) assert.match(settings, new RegExp(api));
  assert.match(settings, /isAdmin/);
  assert.match(settings, /isClerk/);
  assert.match(dashboard, /SettingsPage/);
});
