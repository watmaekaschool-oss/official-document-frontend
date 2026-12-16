const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('heavy PDF and archive libraries are not eagerly loaded in the login shell', () => {
  const html = read('appscript/Index.html');
  for (const src of [
    'pdf.min.js',
    'pdf-lib.min.js',
    'html2canvas.min.js',
    'interact.min.js',
    'jszip.min.js'
  ]) {
    assert.doesNotMatch(html, new RegExp(`<script[^>]+src=["'][^"']*${src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`));
  }
  assert.match(read('github/assets/js/core.js'), /wmkEnsureLibraries/);
});

test('PDF features request only the libraries they use', () => {
  const checks = [
    ['github/assets/js/acknowledgement.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfjs['"]/],
    ['github/assets/js/documents.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfLib['"]/],
    ['github/assets/js/pdf-editor.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfjs['"]/],
    ['github/assets/js/pdf-editor.js', /wmkEnsureLibraries\(\s*\[\s*['"]interact['"]/],
    ['github/assets/js/pdf-editor.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfLib['"]/],
    ['github/assets/js/pdf-editor.js', /wmkEnsureLibraries\(\s*\[[^\]]*['"]html2canvas['"]/],
    ['github/assets/js/dashboard.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfLib['"]/],
    ['github/assets/js/settings.js', /wmkEnsureLibraries\(\s*\[\s*['"]jszip['"]/],
    ['github/assets/js/notifications.js', /wmkEnsureLibraries\(\s*\[\s*['"]pdfjs['"]/]
  ];
  for (const [file, pattern] of checks) {
    assert.match(read(file), pattern, `${file} should lazy-load its dependency`);
  }
});

test('single-document and recipient access do not read every row in the sheet', () => {
  const docs = read('appscript/07-Documents.gs');
  const workflow = read('appscript/08-Workflow.gs');
  const findDoc = docs.match(/function findDocument_\([\s\S]*?\n\}/)?.[0] || '';
  const access = docs.match(/function requireDocumentAccess_\([\s\S]*?\n\}/)?.[0] || '';
  const findRecipients = workflow.match(/function findRecipientsByDocId_\([\s\S]*?\n\}/)?.[0] || '';
  assert.match(findDoc, /createTextFinder/);
  assert.match(access, /findRecipient_/);
  assert.match(findRecipients, /createTextFinder/);
});


test('persistent sessions use a short-lived verified cache without bypassing live row checks', () => {
  const auth = read('appscript/05-Auth.gs');
  const config = read('appscript/01-Config.gs');
  assert.match(auth, /function readPersistentSession_\([\s\S]*?readCachedPersistentSession_\(/);
  assert.match(auth, /function readCachedPersistentSession_\([\s\S]*?getRange\(rowNumber, 1, 1, 9\)/);
  assert.match(auth, /function requireSession_\([\s\S]*?sessionTokenHash_\(token, user,/);
  assert.match(config, /WMK_SPREADSHEET_REQUEST_CACHE_/);
});

test('password and PIN setup controls are absent from the current user interface', () => {
  const settings = read('github/assets/js/settings.js');
  const editor = read('github/assets/js/pdf-editor.js');
  const setup = read('appscript/02-Setup.gs');
  for (const source of [settings, editor, setup]) {
    assert.doesNotMatch(source, /changeOwnPassword|adminResetUserPassword|setUserPasswordFromMenu_|เปลี่ยนรหัสผ่าน|ตั้งรหัสผ่าน/);
  }
});
