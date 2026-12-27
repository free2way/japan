import { readdirSync, readFileSync } from 'node:fs'
import { kana, words, soundKey } from '../src/course.js'
import { scenes, sentences } from '../src/scenes.js'
import { passages } from '../src/passages.js'
import { audioFile } from '../src/audio.js'
import { extendIndex } from './voice-index.mjs'

export function checkAudio(root = 'public') {
  const voices = JSON.parse(readFileSync('src/voices.json', 'utf8'))
  extendIndex(voices, [])
  const audio = new Set(readdirSync(root + '/audio'))
  const numbered = new Set(readdirSync(root + '/voice'))
  const basic = new Set(
    [...kana, ...words, ...sentences, ...Object.values(passages).flat()].map(soundKey),
  )
  const keys = new Set(scenes.flatMap((s) => s.turns.flatMap((t) => t.parts)))
  for (const [vocab, kanji, grammar] of Object.values(
    JSON.parse(readFileSync('src/dictionary.json', 'utf8')),
  )) {
    for (const [, reading] of [...vocab, ...kanji]) keys.add(reading)
    for (const [, , sentence] of grammar) keys.add(sentence)
  }
  for (const key of basic) if (!audio.has(audioFile(key))) throw Error('Missing audio: ' + key)
  for (const key of keys) {
    if (voices[key] ? !numbered.has(voices[key] + '.mp3') : !audio.has(audioFile(key)))
      throw Error('Missing voice: ' + key)
  }
}
