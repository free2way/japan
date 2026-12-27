import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync, existsSync } from 'node:fs'
import { levels, groups, units, label, counts } from '../src/levels.js'
import { kana, words, lessons, rows, soundKey } from '../src/course.js'
import { businessScenes, businessSentences } from '../src/business.js'
import { scenes, sentences, dailyScenes, dailySentences } from '../src/scenes.js'
import { passages } from '../src/passages.js'
import {
  loadLevel,
  items,
  idOf,
  dueNow,
  updateMemory,
  matches,
  options,
  today,
  streak,
} from '../src/memory.js'
import { makeExam, mark, correct } from '../src/exam.js'
import voices from '../src/voices.json' with { type: 'json' }

import { audioFile } from '../src/audio.js'
await Promise.all(levels.slice(1).map(loadLevel))
const allCards = Object.values(groups).flat(2)
test('two kana systems and example words', () => {
  assert.equal(lessons.length, 52)
  assert.equal(rows.slice(0, 10).flat().length, 46)
  assert.equal(new Set(kana.map((c) => c.j)).size, 208)
  for (const c of kana) {
    assert.ok(c.ro && c.hint && c.word.zh && c.word.ro)
    assert.ok(matches(c, c.ro))
    assert.ok(matches(c, c.j))
    assert.ok(!matches(c, ''))
    assert.equal(soundKey(c), soundKey(kana.find((v) => v.hi === c.hi && !v.kat)))
  }
  assert.ok(matches(words[0], ' Ａ Ｉ '))
  assert.ok(
    matches(
      kana.find((c) => c.j === 'し'),
      'si',
    ),
  )
})
test('each level contains both receptive and productive material', () => {
  for (const level of levels.slice(1)) {
    const data = groups[level]
    assert.equal(data.length, 3)
    assert.deepEqual(
      data.map((g) => g.length),
      counts[level],
    )
    for (let n = 0; n < 3; n++) assert.deepEqual(units(level, n).flat(), data[n])
    for (const c of data[0]) assert.ok(c.zh && c.sound && c.j && c.ro)
    for (const g of data[2]) assert.ok(g.j && g.pattern && g.zh && g.translation && g.ruby)
    for (const mode of [false, true])
      assert.equal(passages[level].filter((p) => p.listen === mode).length, 6)
  }
  assert.equal(dailyScenes.length, 6)
  assert.equal(businessScenes.length, 6)
  assert.equal(new Set(scenes.map((s) => s.id)).size, 12)
  for (const s of scenes) {
    assert.equal(s.turns.length, 6)
    s.turns.forEach((line, i) => {
      if (i % 2) assert.ok(line.parts.length > 1)
      assert.equal(line.parts.join(''), line.j)
    })
  }
})
test('IT dialogues have searchable, playable phrases with separate review choices', () => {
  assert.equal(dailySentences.length, 51)
  assert.equal(businessSentences.length, 36)
  assert.equal(new Set(sentences.map(idOf)).size, sentences.length)
  for (const s of businessScenes) {
    assert.ok(existsSync('public' + s.img))
    s.turns.forEach((c, i) => {
      assert.equal(c.sceneName, s.name)
      assert.ok(c.zh && c.ro)
      if (i % 2) assert.ok(c.tip)
      assert.equal(items[idOf(c)], c)
      assert.ok(options(c).every((v) => businessSentences.includes(v)))
    })
  }
})
test('spaced practice prioritizes recently missed items', () => {
  const c = kana[0],
    id = idOf(c),
    now = 100
  const fresh = updateMemory(null, c, true, now)
  assert.equal(fresh.due, now + 86400000)
  const missed = updateMemory(fresh, c, false, now)
  assert.equal(missed.stage, 0)
  assert.deepEqual(dueNow({ [id]: missed }, now + 599999), [])
  assert.deepEqual(dueNow({ [id]: missed }, now + 600000), [c])
  const prev = new Date()
  prev.setDate(prev.getDate() - 1)
  assert.equal(streak([today(), today(prev)]), 2)
  assert.equal(streak([]), 0)
})
test('all practice items have a usable three-choice question', () => {
  for (const c of Object.values(items)) {
    const choices = options(c)
    assert.equal(choices.length, 3, c.j)
    assert.ok(choices.includes(c))
    assert.equal(new Set(choices.map(label)).size, 3)
    if (c.kind === 0) assert.ok(choices.filter((v) => v.sound === c.sound).length === 1)
  }
})
for (const level of levels)
  test(level + ' randomized exams, answers, thresholds and resume serialization', () => {
    for (let n = 0; n < 6; n++) {
      const paper = JSON.parse(JSON.stringify(makeExam(level)))
      assert.equal(paper.length, 16)
      const answers = paper.map((q) => q.answer)
      for (const q of paper) {
        assert.ok(q.note && q.answer)
        assert.ok(q.choices.includes(q.answer))
        assert.equal(new Set(q.choices).size, q.choices.length)
        assert.ok(q.input || q.choices.length >= 3)
        assert.ok(correct(q, q.answer))
        assert.ok(!correct(q, ''))
      }
      assert.equal(mark(paper, answers).total, 16)
      assert.equal(mark(paper, {}).passed, false)
      answers[0] = answers[1] = answers[2] = ''
      assert.equal(mark(paper, answers).passed, false, 'requires at least 2 per section')
      answers[2] = paper[2].answer
      answers[4] = answers[8] = ''
      assert.equal(mark(paper, answers).passed, true, '12/16 with at least 2 per section')
      answers[12] = ''
      assert.equal(mark(paper, answers).passed, false)
    }
  })
test('all playable text has a local nonempty MP3', () => {
  const parts = scenes.flatMap((s) => s.turns.flatMap((l) => l.parts.map((j) => ({ j }))))
  const keys = new Set(
    [...kana, ...words, ...sentences, ...allCards, ...Object.values(passages).flat(), ...parts].map(
      soundKey,
    ),
  )
  const missing = []
  for (const key of keys) {
    const path = voices[key] ? 'public/voice/' + voices[key] + '.mp3' : 'public/audio/' + audioFile(key)
    if (!existsSync(path) || statSync(path).size < 1000) missing.push(key)
  }
  console.log('unique sounds', keys.size)
  assert.deepEqual(missing.slice(0, 10), [])
})
