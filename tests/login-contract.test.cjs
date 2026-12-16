const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appRoles = {
  CLERK: 'ธุรการ',
  DEPUTY: 'รองผู้อำนวยการ',
  DIRECTOR: 'ผู้อำนวยการ',
  TEACHER: 'ครู',
  FINISHED: 'สิ้นสุด',
  SYSTEM_ADMIN: 'ผู้ดูแลระบบสารบรรณ'
};

function makeContext(user) {
  const calls = { limited: [], sessions: [], audits: [], props: {} };
  const context = {
    APP: { ROLES: appRoles, WRITE_LOCK_TIMEOUT_MS: 1000 },
    normalizeText_: (v) => String(v == null ? '' : v).trim(),
    findUserByUsername_: (username) => user && user.username === username ? user : null,
    isDecisionRole_: (role) => [
      appRoles.CLERK, appRoles.DEPUTY, appRoles.DIRECTOR, appRoles.SYSTEM_ADMIN
    ].includes(role),
    isTeacherLoginEligible_: (u) => !!u && !!u.active && u.role === appRoles.TEACHER,
    isUsernameLoginEligible_: (u) => !!u && !!u.active && [
      appRoles.TEACHER, appRoles.CLERK, appRoles.DEPUTY, appRoles.DIRECTOR, appRoles.SYSTEM_ADMIN
    ].includes(u.role),
    limitUsernameOnlyLogin_: (u) => calls.limited.push(u.username),
    limitTeacherLogin_: (u) => calls.limited.push(u.username),
    createSession_: (u, info) => {
      calls.sessions.push({ username: u.username, role: u.role, info });
      return 'session-token';
    },
    appendAudit_: (u, action, docId, details) => calls.audits.push({ username: u.username, action, details }),
    publicUser_: (u) => ({ username: u.username, role: u.role }),
    getScriptProps_: () => ({
      getProperty: (key) => calls.props[key] || null,
      setProperty: (key, value) => { calls.props[key] = value; }
    }),
    withWriteLock_: (work) => work(),
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    sha256Hex_: (value) => 'hash-' + String(value),
    Utilities: { sleep() {} },
    calls
  };
  vm.createContext(context);
  const source = fs.readFileSync(path.join(__dirname, '..', 'appscript', '10-WebApp.gs'), 'utf8');
  vm.runInContext(source, context, { filename: '10-WebApp.gs' });
  return context;
}

for (const role of [
  appRoles.TEACHER,
  appRoles.CLERK,
  appRoles.DEPUTY,
  appRoles.DIRECTOR,
  appRoles.SYSTEM_ADMIN
]) {
  test(`active ${role} signs in with username only`, () => {
    const user = { username: 'wmk.user', userId: 'u-1', name: 'Test', role, active: true };
    const context = makeContext(user);
    const result = context.wmkLoginStep(' WMK.USER ', { platform: 'web' });
    assert.equal(result.success, true);
    assert.equal(result.mode, 'username-only');
    assert.equal(result.token, 'session-token');
    assert.equal(result.user.role, role);
    assert.equal(context.calls.sessions.length, 1);
    assert.equal(Object.keys(context.calls.props).some((key) => key.startsWith('WMK_USERNAME_LOGIN_')), true);
    assert.equal(context.calls.audits[0].details.method, 'username-only');
  });
}

test('inactive account is rejected without creating a session', () => {
  const context = makeContext({ username: 'inactive', userId: 'u-2', role: appRoles.CLERK, active: false });
  const result = context.wmkLoginStep('inactive', {});
  assert.equal(result.success, false);
  assert.equal(context.calls.sessions.length, 0);
});

test('unknown and unsupported roles are rejected', () => {
  const unknown = makeContext(null);
  assert.equal(unknown.wmkLoginStep('missing', {}).success, false);

  const finished = makeContext({ username: 'former', userId: 'u-3', role: appRoles.FINISHED, active: true });
  assert.equal(finished.wmkLoginStep('former', {}).success, false);
  assert.equal(finished.calls.sessions.length, 0);
});

test('frontend no longer contains PIN or password enrollment flow', () => {
  const auth = fs.readFileSync(path.join(__dirname, '..', 'github', 'assets', 'js', 'auth.js'), 'utf8');
  assert.doesNotMatch(auth, /wmkLoginPin|wmkEnrollPin|wmk-login-second|wmk-secret|wmk-old|PIN 4 หลัก/);
  assert.match(auth, /gasCall\('wmkLoginStep'/);
});


test('username-only login rate limit is applied to every role', () => {
  const user = { username: 'clerk.one', userId: 'u-clerk', name: 'Clerk', role: appRoles.CLERK, active: true };
  const context = makeContext(user);
  for (let i = 0; i < 10; i++) {
    assert.equal(context.wmkLoginStep('clerk.one', {}).success, true);
  }
  assert.throws(() => context.wmkLoginStep('clerk.one', {}), /รอ 1 นาที/);
});
