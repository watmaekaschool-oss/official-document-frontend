const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('React foundation declares a reproducible Vite/TypeScript toolchain', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies.react, '18.3.1');
  assert.equal(pkg.dependencies['react-dom'], '18.3.1');
  assert.ok(pkg.devDependencies.vite);
  assert.ok(pkg.devDependencies.typescript);
  assert.ok(pkg.scripts.build);
});

test('Vite emits the React application into the existing GitHub Pages asset origin', () => {
  const vite = read('vite.config.ts');
  assert.match(vite, /outDir:\s*['"]github\/assets\/react['"]/);
  assert.match(vite, /emptyOutDir:\s*true/);
  assert.match(vite, /manifest:\s*true/);
});

test('React entry mounts into the existing Apps Script app-root', () => {
  const entry = read('src/main.tsx');
  assert.match(entry, /createRoot/);
  assert.match(entry, /getElementById\(['"]app-root['"]\)/);
  assert.match(entry, /StrictMode/);
});

test('Apps Script bootstrap retains existing server bridge and app bootstrap config', () => {
  const adapter = read('src/services/gas/gasRpc.ts');
  assert.match(adapter, /window\.google\?\.script\?\.run/);
  assert.match(adapter, /withSuccessHandler/);
  assert.match(adapter, /withFailureHandler/);
  const login = read('src/features/auth/LoginPage.tsx');
  assert.match(login, /APP_BOOTSTRAP/);
});

test('GitHub Actions builds the frontend without deploying production', () => {
  const workflow = read('.github/workflows/react-build.yml');
  assert.match(workflow, /npm install/);
  assert.match(workflow, /npm run typecheck/);
  assert.match(workflow, /npm run build/);
  assert.doesNotMatch(workflow, /firebase deploy|clasp deploy|gh-pages -d/i);
});
