import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createAuth } from '../server/auth.mjs'
import { profileKey, storageKey } from '../src/profile.js'

function fixture(t, options = {}) {
  const auth = createAuth({ file: ':memory:', ...options })
  t.after(() => auth.close())
  return async (action, body, cookie, headers = {}) => {
    const req = Readable.from([Buffer.from(JSON.stringify(body || {}))])
    Object.assign(req, {
      url: '/api/auth/' + action,
      method: body ? 'POST' : 'GET',
      socket: { remoteAddress: '127.0.0.1' },
      headers: {
        host: 'localhost',
        origin: 'http://localhost',
        'content-type': 'application/json',
        'x-hiyori': '1',
        cookie,
        ...headers,
      },
    })
    const res = {
      setHeader(k, v) {
        this[k] = v
      },
      end(text) {
        this.body = JSON.parse(text)
      },
    }
    await auth.handle(req, res, () => assert.fail('no handler'))
    assert.equal(res['Cache-Control'], 'no-store')
    return {
      status: res.statusCode,
      body: res.body,
      cookie: res['Set-Cookie']?.split(';')[0],
      flags: res['Set-Cookie'],
    }
  }
}

test('registration, username normalization, session rotation, logout and expiry', async (t) => {
  let clock = 10000
  const call = fixture(t, { secure: true, now: () => clock })
  const credentials = { name: '学习者ABC', password: 'test-phrase-2026' }
  const initial = await call('register', credentials)
  assert.equal(initial.status, 201)
  assert.equal(initial.body.user.name, credentials.name)
  assert.deepEqual(Object.keys(initial.body.user).sort(), ['id', 'name'])
  assert.match(initial.flags, /HttpOnly/)
  assert.match(initial.flags, /Secure/)
  assert.match(initial.flags, /SameSite=Lax/)
  const normalized = { ...credentials, name: '  学习者ａｂｃ ' }
  assert.equal((await call('register', normalized)).status, 409)
  assert.equal((await call('login', { ...credentials, password: 'mismatch123' })).status, 401)
  assert.equal((await call('login', { ...credentials, name: '无此用户' })).status, 401)
  const logged = await call('login', normalized, initial.cookie)
  assert.equal(logged.status, 200)
  assert.notEqual(logged.cookie, initial.cookie)
  assert.equal((await call('session', null, initial.cookie)).body.user, null)
  assert.deepEqual((await call('session', null, logged.cookie)).body, initial.body)
  const out = await call('logout', {}, logged.cookie)
  assert.match(out.flags, /Max-Age=0/)
  assert.equal((await call('session', null, logged.cookie)).body.user, null)
  const fresh = await call('login', credentials)
  clock += 15 * 86400000
  assert.equal((await call('session', null, fresh.cookie)).body.user, null)
})
test('rejects invalid submissions before creating accounts', async (t) => {
  const call = fixture(t)
  const credentials = { name: 'test_user', password: 'test-password' }
  assert.equal(
    (await call('register', credentials, null, { origin: 'https://other.example' })).status,
    403,
  )
  assert.equal((await call('register', credentials, null, { 'x-hiyori': undefined })).status, 403)
  assert.equal((await call('register', credentials, null, { 'content-type': 'text/plain' })).status, 415)
  for (const c of [
    { name: 'a b' },
    { name: 'ab' },
    { password: 'short' },
    { password: ' '.repeat(10) },
    { password: 123 },
  ]) {
    assert.equal((await call('register', { ...credentials, ...c })).status, 400)
  }
  assert.equal((await call('register', { ...credentials, password: 'a'.repeat(5000) })).status, 413)
  assert.equal((await call('register', credentials)).status, 201)
})
test('guest and user progress are separate', () => {
  assert.equal(profileKey(), storageKey)
  assert.notEqual(profileKey('one'), profileKey('two'))
  assert.notEqual(profileKey('one'), storageKey)
})
