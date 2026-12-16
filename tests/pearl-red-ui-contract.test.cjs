const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Apps Script loader includes the Pearl Red theme after component styles', () => {
  const html = read('appscript/Index.html');
  assert.match(html, /assets\/css\/08-pearl-red\.css/);
  assert.doesNotMatch(html, /02-layout-aurora\.css/);
  assert.ok(html.indexOf('08-pearl-red.css') > html.indexOf('07-design-system.css'));
  assert.match(html, /wmkui=408-pearl-red-2/);
  assert.match(read('appscript/10-WebApp.gs'), /wmk-v4-0-8-pearl-red-2/);
});

test('login surface uses the new shell and preserves the username login contract', () => {
  const auth = read('github/assets/js/auth.js');
  assert.match(auth, /wmk-login-shell/);
  assert.doesNotMatch(auth, /login-aurora-shell|aurora-layer|aurora-wave/);
  assert.match(auth, /id="login-form"/);
  assert.match(auth, /id="login-username"/);
  assert.match(auth, /id="mobile-access-help"/);
  assert.match(auth, /gasCall\('wmkLoginStep'/);
});

test('dashboard surface preserves role-aware workflow controls and uses the new app layout', () => {
  const dashboard = read('github/assets/js/dashboard.js');
  assert.match(dashboard, /wmk-app-shell/);
  for (const id of [
    'logout-btn', 'refresh-btn', 'wmk-sidebar-home', 'wmk-sidebar-collapse-btn',
    'wmk-sidebar-download', 'settings-btn', 'wmk-paper-counter', 'upload-btn',
    'telegram-manual-btn', 'wmk-telegram-tab', 'wmk-worklinks-btn', 'wmk-portal-btn',
    'calendar-sort-btn', 'search-input', 'doc-filter', 'wmk-ack-progress',
    'calendar-active-filter', 'document-tbody', 'document-pagination'
  ]) assert.match(dashboard, new RegExp(`id="${id}"`), `missing #${id}`);
  assert.match(dashboard, /data-tab="inbox"/);
  assert.match(dashboard, /data-go-tab="all"/);
});

test('Pearl Red theme defines the approved palette and accessible responsive states', () => {
  const css = read('github/assets/css/08-pearl-red.css');
  assert.match(css, /--wmk-pearl:\s*#fff/i);
  assert.match(css, /--wmk-pearl-bg:\s*#f7f7f5/i);
  assert.match(css, /--wmk-red:\s*#e31837/i);
  assert.match(read('github/assets/js/core.js'), /wmk-pearl-red/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@media\s*\(max-width:\s*\d+px\)/);
});

test('public landing page presents the Pearl White and Vivid Red identity', () => {
  const html = read('github/index.html');
  assert.match(html, /#E31837/i);
  assert.match(html, /#F7F7F5/i);
  assert.match(html, /PEARL WHITE/i);
  assert.match(html, /VIVID RED/i);
  assert.match(html, /script\.google\.com\/macros\/s\//);
});


test('legacy Aurora and red-gold theme selectors are no longer loaded by the new shell', () => {
  const support = read('github/assets/css/02-layout-support.css') + read('github/assets/css/07-design-system.css');
  assert.doesNotMatch(support, /aurora|rainbow/i);
  assert.doesNotMatch(read('github/assets/js/core.js'), /wmk-red-gold/);
  assert.match(read('github/assets/css/08-pearl-red.css'), /wmk-v303-upload-backdrop \.wmk-v303-upload-panel/);
  assert.match(read('github/assets/css/08-pearl-red.css'), /wmk-v303-settings-sidebar \.settings-nav-item\.active/);
});


test('primary dashboard and settings navigation use SVG icons instead of decorative emoji', () => {
  const dashboard = read('github/assets/js/dashboard.js');
  const settings = read('github/assets/js/settings.js');
  const pdfEditor = read('github/assets/js/pdf-editor.js');
  assert.doesNotMatch(dashboard, /📄|📂|📎|🔔/);
  assert.doesNotMatch(settings, /👤|✍️|👥|📥|🔢|🩺|🔗|✈️|🗂️/);
  assert.match(pdfEditor, /function settingsNavIcon\(id\)/);
  assert.match(pdfEditor, /WORK_LINK_ICON_PATHS/);
});
