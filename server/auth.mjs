import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'

const derive = promisify(scrypt)
const lifetime = 14 * 86400
const cookieName = 'hiyori_session'
const digest = (token) => createHash('sha256').update(token).digest('hex')
const hashPassword = (password, salt) =>
  derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
    throw new RequestError(415, '请使用 JSON 提交。')
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 4096) throw new RequestError(413, '提交内容过长。')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new RequestError(400, '请检查提交内容。')
  }
}

export function createAuth({
  file = process.env.HIYORI_DB || join(homedir(), '.hiyori', 'accounts.sqlite'),
  secure = process.env.HIYORI_SECURE_COOKIE === '1',
  now = Date.now,
} = {}) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT UNIQUE NOT NULL,
      salt BLOB NOT NULL, password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expire ON sessions(expires);
  `)
  const findUser = db.prepare('SELECT * FROM users WHERE name_key=?')
  const addUser = db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?,?)')
  const session = db.prepare(
    'SELECT id,name FROM users JOIN sessions ON users.id=sessions.user_id WHERE token_hash=? AND expires>?',
  )
  const addSession = db.prepare('INSERT INTO sessions VALUES (?,?,?)')
  const remove = db.prepare('DELETE FROM sessions WHERE token_hash=?')
  const purge = db.prepare('DELETE FROM sessions WHERE expires<=?')
  const attempts = new Map()
  const dummySalt = randomBytes(16)
  let active = 0
  async function handle(req, res, next) {
    const path = req.url.split('?')[0]
    if (!path.startsWith('/api/auth/')) return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    function send(status, body) {
      res.statusCode = status
      res.end(JSON.stringify(body))
    }
    function cookie(value, age) {
      res.setHeader(
        'Set-Cookie',
        cookieName +
          '=' +
          value +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          age +
          (secure || req.socket.encrypted ? '; Secure' : ''),
      )
    }
    try {
      const token = req.headers.cookie
        ?.split(';')
        .map((v) => v.trim())
        .find((v) => v.startsWith(cookieName + '='))
        ?.slice(cookieName.length + 1)
      const prior = digest(token || '')
      const action = path.slice('/api/auth/'.length)
      if (action === 'session' && req.method === 'GET')
        return send(200, { user: session.get(prior, now()) || null })
      if (!['register', 'login', 'logout'].includes(action)) return send(404, { error: '找不到接口。' })
      if (req.method !== 'POST') return send(405, { error: '请求方式不正确。' })
      // Cross-origin HTML forms cannot set this header. Do not allow credentialed CORS.
      const origin = req.headers.origin
      if (
        req.headers['x-hiyori'] !== '1' ||
        (origin && !['https://' + req.headers.host, 'http://' + req.headers.host].includes(origin)) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
      )
        return send(403, { error: '请从本站提交。' })
      if (action === 'logout') {
        remove.run(prior)
        cookie('', 0)
        return send(200, { user: null })
      }
      const body = await readBody(req)
      const name = typeof body?.name === 'string' ? body.name.trim().normalize('NFKC') : ''
      const password = body?.password
      if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(name))
        return send(400, { error: '用户名需为 3 至 24 个字母、汉字、数字、下划线或短横线。' })
      if (
        typeof password !== 'string' ||
        [...password].length < 8 ||
        [...password].length > 128 ||
        !password.trim()
      )
        return send(400, { error: '密码需为 8 至 128 个字符，不能全是空格。' })
      const key = name.toLowerCase()
      const ip = req.socket.remoteAddress
      const time = now()
      for (const [src, limit] of attempts) if (limit.until <= time) attempts.delete(src)
      const rate = attempts.get(ip) || { count: 0, until: time + 60000 }
      attempts.set(ip, rate)
      if (++rate.count > 20 || active >= 4) return send(429, { error: '操作过于频繁，请稍后再试。' })
      const registering = action === 'register'
      const existing = findUser.get(key)
      const salt = registering ? randomBytes(16) : existing?.salt || dummySalt
      let hash
      active++
      try {
        hash = await hashPassword(password, salt)
      } finally {
        active--
      }
      let user
      if (registering) {
        user = { id: randomUUID(), name }
        if (!addUser.run(user.id, name, key, salt, hash).changes)
          return send(409, { error: '这个用户名已被使用，请换一个。' })
      } else {
        if (!existing || !timingSafeEqual(hash, existing.password_hash))
          return send(401, { error: '用户名或密码错误。' })
        user = { id: existing.id, name: existing.name }
      }
      const fresh = randomBytes(32).toString('base64url')
      purge.run(now())
      remove.run(prior)
      addSession.run(digest(fresh), user.id, now() + lifetime * 1000)
      cookie(fresh, lifetime)
      return send(registering ? 201 : 200, { user })
    } catch (error) {
      if (error instanceof RequestError) return send(error.status, { error: error.message })
      console.error('Account request failed', error.code || error.name)
      send(500, { error: '账号服务暂时不可用，请稍后再试。' })
    }
  }
  return { handle, close: () => db.close() }
}

export function attachAuth(server) {
  const auth = createAuth()
  server.middlewares.use(auth.handle)
  server.httpServer?.once('close', auth.close)
}
