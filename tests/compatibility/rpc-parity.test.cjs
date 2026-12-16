const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('typed React RPC catalog covers every literal endpoint used by the existing frontend', () => {
  const legacy = fs.readdirSync(path.join(root, 'github/assets/js'))
    .filter((file) => file.endsWith('.js'))
    .map((file) => read(`github/assets/js/${file}`))
    .join('\n');
  const gasCallNames = [...legacy.matchAll(/gasCall\(\s*['"]([A-Za-z_$][\w$]*)['"]/g)].map((match) => match[1]);
  const uploadNames = [...legacy.matchAll(/uploadFileForm\(\s*['"]([A-Za-z_$][\w$]*)['"]/g)].map((match) => match[1]);
  const legacyNames = [...new Set([...gasCallNames, ...uploadNames])].sort();
  const catalog = read('src/services/gas/rpcContracts.ts');
  const typedNames = [...new Set([...catalog.matchAll(/^  ([A-Za-z_$][\w$]*): \{ args:/gm)].map((match) => match[1]))].sort();
  assert.deepEqual(typedNames, legacyNames);

  const backendFiles = fs.readdirSync(path.join(root, 'appscript')).filter((file) => file.endsWith('.gs'));
  const backend = backendFiles.map((file) => read(`appscript/${file}`)).join('\n');
  const backendNames = new Set([...backend.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map((match) => match[1]));
  assert.deepEqual(typedNames.filter((name) => !backendNames.has(name)), []);
});
