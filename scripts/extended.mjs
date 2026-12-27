import { audioFile } from '../src/audio.js'
import { extendIndex } from './voice-index.mjs'
import { readdirSync, renameSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync, writeFileSync, existsSync, statSync, unlinkSync, mkdirSync } from 'node:fs'
import { scenes } from '../src/scenes.js'
const run = promisify(execFile)
const all = new Set(scenes.flatMap((s) => s.turns.flatMap((t) => t.parts)))
for (const lv of [5, 4, 3, 2]) {
  const read = (type) => JSON.parse(readFileSync(process.argv[2] + '/' + type + lv + '.json'))
  for (const w of read('vocab')) all.add(w.reading)
  for (const g of read('grammar')) all.add(g.examples[0].ja)
  for (const k of read('kanji'))
    all.add((k.onyomi[0] || k.kunyomi[0] || k.character).replace(/[.-]/g, ''))
}
mkdirSync('public/voice', { recursive: true })
const list = [...all].filter((s) => !existsSync('public/audio/' + audioFile(s)))
const path = 'src/voices.json'
const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
const used = readdirSync('public/voice')
  .filter((file) => /^\d+\.mp3$/.test(file))
  .map((file) => parseInt(file, 10))
const index = extendIndex(previous, list, used)
const pending = path + '.' + process.pid + '.tmp'
writeFileSync(pending, JSON.stringify(index))
renameSync(pending, path)
console.log('recording', list.length)
let count = 0
async function worker(n) {
  const tmp = '/tmp/hiyori-' + process.pid + '-' + n + '.aiff'
  while (list.length) {
    const key = list.shift()
    const file = 'public/voice/' + index[key] + '.mp3'
    if (existsSync(file) && statSync(file).size > 900) continue
    try {
      await run('say', ['-v', 'Kyoko', '-r', key.length < 3 ? '105' : '145', '-o', tmp, '--', key])
      if (statSync(tmp).size < 4200) throw new Error('empty')
      await run('ffmpeg', [
        '-loglevel',
        'error',
        '-y',
        '-i',
        tmp,
        '-af',
        'adelay=80,apad=pad_dur=0.14,dynaudnorm=f=50:g=3:m=5:b=1',
        '-b:a',
        '56k',
        file,
      ])
      unlinkSync(tmp)
      if (++count % 400 === 0) console.log(count)
    } catch (e) {
      console.error(key, e.message)
      process.exitCode = 1
    }
  }
}
await Promise.all(Array.from({ length: 8 }, (_, i) => worker(i)))
