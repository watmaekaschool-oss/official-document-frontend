const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('login options expose active supported names sorted by Users column C', () => {
  const api = read('appscript/10-WebApp.gs');
  assert.match(api, /function getWmkLoginOptions\s*\(/);
  const fn = api.match(/function getWmkLoginOptions\s*\([\s\S]*?\n\}/)?.[0] || '';
  assert.match(fn, /readUsers_\(/);
  assert.match(fn, /isUsernameLoginEligible_\(/);
  assert.match(fn, /\.name/);
  assert.match(fn, /\.username/);
  assert.match(fn, /localeCompare/);
});

test('login uses a select and submits the selected existing username to the original RPC', () => {
  const auth = read('github/assets/js/auth.js');
  assert.match(auth, /<select[^>]+id="login-username"/);
  assert.match(auth, /getWmkLoginOptions/);
  assert.match(auth, /gasCall\('wmkLoginStep',\s*username/);
  assert.doesNotMatch(auth, /type="password"|PIN 4 หลัก/);
});

test('session token is shared between tabs through localStorage', () => {
  const core = read('github/assets/js/core.js');
  const auth = read('github/assets/js/auth.js');
  assert.match(core, /localStorage\.getItem\(['"]officialDocToken['"]\)/);
  assert.match(auth, /localStorage\.setItem\(['"]officialDocToken['"]/);
  assert.match(auth, /addEventListener\(['"]storage['"]/);
  assert.match(auth, /officialDocToken/);
});

test('acknowledgement stamp is clamped to the first page bottom-left after render', () => {
  const editor = read('github/assets/js/pdf-editor.js');
  assert.match(editor, /function placeAcknowledgementBoxBottomLeft_\(attempt = 0\)/);
  assert.match(editor, /placeAcknowledgementBoxBottomLeft_\(attempt \+ 1\)/);
  assert.match(editor, /Math\.max\(0, Math\.min/);
  assert.match(editor, /updateStampPageTarget\(box\)/);
});


test('multi-tab dashboard refresh uses a shared lease and skips hidden tabs', () => {
  const auth = read('github/assets/js/auth.js');
  assert.match(auth, /wmk-saraban-sync-leader-v1/);
  assert.match(auth, /function isDashboardSyncLeader_\(/);
  assert.match(auth, /if \(document\.hidden \|\| !navigator\.onLine\) return/);
  assert.match(auth, /isDashboardSyncLeader_\(\)/);
});

test('stamping workspace identifies retirement and stamping mode without changing save IDs', () => {
  const editor = read('github/assets/js/pdf-editor.js');
  assert.match(editor, /เกษียณหนังสือและประทับตรา/);
  assert.match(editor, /id="save-stamp"/);
  assert.match(editor, /id="download-current"/);
});


test('login directory returns only name and username for active supported users in name order', () => {
  const vm = require('node:vm');
  const api = read('appscript/10-WebApp.gs');
  const fn = api.match(/function getWmkLoginOptions\(\)\s*\{[\s\S]*?\n\}/)?.[0];
  assert.ok(fn);
  const context = {
    readUsers_: () => [
      { name: 'ครูสมใจ', username: 'somjai', active: true },
      { name: 'ครูอารี', username: 'aree', active: true },
      { name: 'ผู้ใช้ปิดแล้ว', username: 'disabled', active: false }
    ],
    isUsernameLoginEligible_: (u) => u.active,
    normalizeText_: (v) => String(v || '').trim()
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  const result = context.getWmkLoginOptions();
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [
    { name: 'ครูสมใจ', username: 'somjai' },
    { name: 'ครูอารี', username: 'aree' }
  ]);
  assert.deepEqual(Object.keys(result[0]).sort(), ['name', 'username']);
});

test('approved school student artwork is included as a separate frontend asset', () => {
  assert.ok(fs.existsSync(path.join(root, 'github/assets/images/wmk-students-wai.png')));
  assert.ok(fs.existsSync(path.join(root, 'github/assets/images/wmk-school-logo.png')));
  assert.match(read('appscript/Index.html'), /WMK_STUDENTS_IMAGE_URL/);
});


test('login directory is cached briefly for fast first paint and then refreshed', () => {
  const auth = read('github/assets/js/auth.js');
  assert.match(auth, /wmkLoginOptionsCache/);
  assert.match(auth, /5 \* 60 \* 1000/);
  assert.match(auth, /gasCall\('getWmkLoginOptions'\)/);
});
