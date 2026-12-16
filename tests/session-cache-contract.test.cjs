const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'appscript', '05-Auth.gs'), 'utf8');

function makeSessionCacheContext({ cachedSession, row }) {
  const state = { raw: JSON.stringify(cachedSession), removed: false, written: null, revoked: null };
  const sheet = {
    getLastRow: () => 2,
    getRange: (rowNumber, column, rowCount, columnCount) => ({
      getValues: () => [row],
      setValue: (value) => { state.revoked = value; }
    })
  };
  const context = {
    APP: { WEB_SESSION_IDLE_SECONDS: 5 * 24 * 60 * 60, SHEETS: { WEB_SESSIONS: 'WebSessions' } },
    normalizeText_: (value) => String(value == null ? '' : value).trim(),
    sha256Hex_: (value) => 'hash:' + value,
    CacheService: {
      getScriptCache: () => ({
        get: () => state.raw,
        put: (key, value) => { state.written = JSON.parse(value); },
        remove: () => { state.removed = true; state.raw = null; }
      })
    },
    getOptionalSheet_: () => sheet,
    state
  };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: '05-Auth.gs' });
  return context;
}

function fixture(overrides = {}) {
  const now = Date.now();
  const session = {
    rowNumber: 2,
    sessionId: 'WEB-1',
    credentialBinding: 'binding-1',
    userId: 'user-1',
    username: 'teacher.one',
    name: 'Teacher',
    role: 'ครู',
    email: '',
    deviceId: '',
    platform: 'web',
    createdAt: new Date(now - 1000).toISOString(),
    lastActiveAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 5 * 24 * 60 * 60 * 1000).toISOString()
  };
  const row = [
    session.sessionId, session.credentialBinding, session.userId, '', 'web',
    new Date(session.createdAt), new Date(session.lastActiveAt),
    new Date(session.expiresAt), '', ''
  ];
  return { session: { ...session, ...overrides }, row };
}

test('valid cached session is returned only after its live WebSessions row is checked', () => {
  const { session, row } = fixture();
  const context = makeSessionCacheContext({ cachedSession: session, row });
  const result = context.readCachedPersistentSession_('secret-token');
  assert.equal(result.sessionId, 'WEB-1');
  assert.equal(result._rowVerified, true);
  assert.equal(context.state.removed, false);
  assert.ok(context.state.written);
});

test('revoked persistent session invalidates the cache entry', () => {
  const { session, row } = fixture();
  row[8] = new Date();
  const context = makeSessionCacheContext({ cachedSession: session, row });
  const result = context.readCachedPersistentSession_('secret-token');
  assert.equal(result, null);
  assert.equal(context.state.removed, true);
});

test('cached row moved by sorting triggers a cold lookup instead of a false session rejection', () => {
  const { session, row } = fixture();
  row[0] = 'ANOTHER-SESSION';
  const context = makeSessionCacheContext({ cachedSession: session, row });
  const result = context.readCachedPersistentSession_('secret-token');
  assert.equal(result, undefined);
  assert.equal(context.state.removed, true);
});

test('idle-expired cached session is revoked in the sheet', () => {
  const old = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const { session, row } = fixture({
    lastActiveAt: old.toISOString(),
    expiresAt: expires.toISOString()
  });
  row[6] = old;
  row[7] = expires;
  const context = makeSessionCacheContext({ cachedSession: session, row });
  const result = context.readCachedPersistentSession_('secret-token');
  assert.equal(result, null);
  assert.equal(typeof context.state.revoked?.getTime, 'function');
});
