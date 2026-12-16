const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React PDF workspace preserves teacher acknowledgement using existing signing and save RPC contracts', () => {
  const pdf = read('src/features/pdf/PdfWorkspace.tsx');
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  assert.match(pdf, /getSigningData\(/);
  assert.match(pdf, /acknowledgeLegacy\(/);
  assert.match(pdf, /saveAcknowledgement\(/);
  assert.match(pdf, /import\(['"]pdf-lib['"]\)/);
  assert.match(pdf, /expectedVersion/);
  assert.match(pdf, /ACK_VERSION_CONFLICT/);
  assert.match(dashboard, /isAcknowledged/);
});
