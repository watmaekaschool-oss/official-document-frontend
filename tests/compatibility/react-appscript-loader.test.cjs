const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Apps Script serves the compiled React entry and stylesheet from the GitHub Pages React asset directory', () => {
  const html = read('appscript/Index.html');
  assert.match(html, /assets\/react\/assets\/wmk-react\.css/);
  assert.ok(html.includes('type="module"') && html.includes('/assets/react/assets/wmk-react.js'));
  assert.doesNotMatch(html, /assets\/js\/(?:core|auth|dashboard|documents|acknowledgement|notifications|pdf-editor|settings|app)\.js/);
});

test('Vite emits stable React entry and CSS names while keeping lazy chunks hashed', () => {
  const vite = read('vite.config.ts');
  assert.match(vite, /input:\s*['"]src\/main\.tsx['"]/);
  assert.match(vite, /entryFileNames:\s*['"]assets\/wmk-react\.js['"]/);
  assert.match(vite, /assetFileNames:\s*\(assetInfo\)[\s\S]*wmk-react\.css/);
  assert.match(vite, /chunkFileNames:\s*['"]assets\/\[name\]-\[hash\]\.js['"]/);
  assert.match(vite, /cssCodeSplit:\s*false/);
});
