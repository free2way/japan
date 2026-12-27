import { audioFile } from '../src/audio.js'
import { kana, words, soundKey } from '../src/course.js'
import { businessSentences } from '../src/business.js'
import voices from '../src/voices.json' with { type: 'json' }
import { sentences } from '../src/scenes.js'
import { execFileSync as run } from 'node:child_process'
import { existsSync, statSync, unlinkSync } from 'node:fs'
const business = new Set(businessSentences.flatMap((c) => [c.j, ...c.parts]))
const list = process.argv.includes('--business')
  ? [...business]
  : [...new Set([...kana, ...words, ...sentences].map(soundKey).concat([...business]))]
function reading(key) {
  return key
    .replaceAll('CSV', 'シーエスブイ')
    .replaceAll('三十分後', 'さんじゅっぷんご')
    .replaceAll('十分ほど', 'じゅっぷんほど')
    .replaceAll('データが空', 'データがから')
    .replaceAll('本番環境', 'ほんばんかんきょう')
    .replaceAll('全件', 'ぜんけん')
    .replaceAll('進捗', 'しんちょく')
    .replaceAll('青空商事', 'あおぞらしょうじ')
    .replaceAll('午後九時', 'ごごくじ')
    .replaceAll('一部の', 'いちぶの')
    .replaceAll('何時から', 'なんじから')
    .replaceAll('分だけ', 'ぶんだけ')
}

let i = 0
for (const key of list) {
  if (voices[key] && !businessSentences.some((c) => c.j === key)) continue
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
    }[key] || reading(key)
  run('say', ['-v', 'Kyoko', '-r', key.length < 3 ? '95' : '138', '-o', tmp, '--', spoken])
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
