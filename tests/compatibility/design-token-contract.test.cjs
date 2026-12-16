const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React design tokens exactly preserve the approved Pearl White and Vivid Red palette', () => {
  const legacy = read('github/assets/css/08-pearl-red.css');
  const tokens = read('src/styles/tokens.css');
  for (const name of ['--wmk-pearl', '--wmk-pearl-bg', '--wmk-red', '--wmk-red-dark', '--wmk-red-soft', '--wmk-yellow', '--wmk-yellow-soft', '--wmk-text', '--wmk-text-muted', '--wmk-border', '--wmk-radius-md', '--wmk-motion-fast']) {
    const expected = legacy.match(new RegExp(`${name.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}\\s*:\\s*([^;]+)`));
    const actual = tokens.match(new RegExp(`${name.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}\\s*:\\s*([^;]+)`));
    assert.ok(expected, `legacy token ${name} exists`);
    assert.ok(actual, `React token ${name} exists`);
    assert.equal(actual[1].trim().toLowerCase(), expected[1].trim().toLowerCase(), `${name} stays unchanged`);
  }
});

test('React global styles retain keyboard focus and reduced-motion support', () => {
  const styles = read('src/styles/react-overrides.css');
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
});

test('shared React UI primitives are accessible and use the existing application class system', () => {
  const button = read('src/components/ui/Button.tsx');
  const input = read('src/components/ui/Input.tsx');
  const select = read('src/components/ui/Select.tsx');
  const modal = read('src/components/ui/Modal.tsx');
  const spinner = read('src/components/ui/Spinner.tsx');
  const toast = read('src/components/ui/Toast.tsx');
  assert.match(button, /ButtonHTMLAttributes/);
  assert.match(input, /aria-invalid/);
  assert.match(select, /aria-invalid/);
  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(spinner, /role="status"/);
  assert.match(toast, /aria-live/);
});
