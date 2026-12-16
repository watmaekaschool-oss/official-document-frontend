const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React upload workflow preserves multi-file PDF validation and sequential existing backend uploads', () => {
  const upload = read('src/features/documents/UploadDocumentModal.tsx');
  const helper = read('src/features/documents/uploadFileForm.ts');
  const dashboard = read('src/features/dashboard/DashboardPage.tsx');
  assert.match(upload, /multiple/);
  assert.match(upload, /15\s*\*\s*1024\s*\*\s*1024/);
  assert.match(upload, /operationMode/);
  assert.match(upload, /for\s*\(let index = 0; index < jobs\.length; index \+= 1\)/);
  assert.match(helper, /DataTransfer/);
  assert.match(helper, /uploadNewDocument/);
  assert.match(dashboard, /UploadDocumentModal/);
});
