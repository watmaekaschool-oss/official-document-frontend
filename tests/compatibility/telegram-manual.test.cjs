const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React Telegram manual send preserves clerk-only PDF attachment contract', () => {
  const modal = read('src/features/telegram/TelegramManualModal.tsx');
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  assert.match(modal, /sendTelegramDocument\(/);
  assert.match(modal, /attachPdf:\s*true/);
  assert.match(modal, /docId/);
  assert.match(dashboard, /TelegramManualModal/);
  assert.match(dashboard, /role === 'ธุรการ'/);
});
