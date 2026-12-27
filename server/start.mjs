import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { createAuth } from './auth.mjs'

const auth = createAuth()
const root = resolve('dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
}
function serve(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  let path
  try {
    path = decodeURIComponent(req.url.split('?')[0])
  } catch {
    return res.writeHead(400).end()
  }
  if (path === '/') path = '/index.html'
  if (!/^\/(?:assets\/|voice\/|audio\/)?[^/\\\0]+$/u.test(path) || !types[extname(path)])
    return res.writeHead(404).end()
  const file = root + path
  const stat = statSync(file, { throwIfNoEntry: false })
  if (!stat?.isFile()) return res.writeHead(404).end()
  res.setHeader('Content-Type', types[extname(path)])
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Length', stat.size)
  if (req.method === 'HEAD') return res.end()
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res)
}
const server = createServer((req, res) => auth.handle(req, res, () => serve(req, res)))
server.on('close', auth.close)
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || '127.0.0.1'
server.listen(port, host, () => console.log('日和日语 http://' + host + ':' + server.address().port))
