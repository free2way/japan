import { audioFile } from '../src/audio.js'
import { kana, words, soundKey } from '../src/course.js'
import { sentences } from '../src/scenes.js'
import { execFileSync as run } from 'node:child_process'
import { existsSync, statSync, unlinkSync } from 'node:fs'
const list = [...new Set([...kana, ...words, ...sentences].map(soundKey))]
let i = 0
for (const key of list) {
  const file = 'public/audio/' + audioFile(key)
  if (existsSync(file) && statSync(file).size > 900) continue
  const tmp = '/tmp/hiyori-' + process.pid + '.aiff'
  const spoken =
    {
      '一枚ください。': 'いちまいください。',
      '一人です。': 'ひとりです。',
      '一泊ですね。': 'いっぱくですね。',
      '五分くらいです。': 'ごふんくらいです。',
      '小林です。': 'こばやしです。',
      みずをのむ: 'みずをのむ',
      ぢ: 'じ',
      づ: 'ず',
    }[key] || key
  run('say', ['-v', 'Kyoko', '-r', key.length < 3 ? '95' : '138', '-o', tmp, spoken])
  if (statSync(tmp).size < 4200) throw new Error('Empty speech: ' + key)
  run('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    tmp,
    '-af',
    'adelay=80,apad=pad_dur=0.14,dynaudnorm=f=50:g=3:m=5:b=1',
    '-b:a',
    '80k',
    file,
  ])
  unlinkSync(tmp)
  if (++i % 30 === 0) console.log(i, key)
}
console.log(list.length, 'sounds')
