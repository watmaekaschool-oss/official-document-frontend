const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('PDF viewer is lazy-loaded and fetches document bytes through the existing fast RPC', () => {
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  const pdf = read('src/features/pdf/PdfWorkspace.tsx');
  assert.match(dashboard, /lazy\(\(\)\s*=>\s*import\(['"]\.\.\/pdf\/PdfWorkspace['"]\)/);
  assert.match(dashboard, /<Suspense/);
  assert.match(pdf, /getFileFast\(/);
  assert.match(pdf, /getDocument\(/);
  assert.match(pdf, /GlobalWorkerOptions\.workerSrc/);
  assert.match(pdf, /destroy\(/);
});
