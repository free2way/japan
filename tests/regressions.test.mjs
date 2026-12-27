import test from 'node:test'
import assert from 'node:assert/strict'
import dictionary from '../src/dictionary.json' with { type: 'json' }
import voices from '../src/voices.json' with { type: 'json' }
import { extendIndex } from '../scripts/voice-index.mjs'
import { checkAudio } from '../scripts/check-audio.mjs'
import { levelData } from '../scripts/catalog.mjs'
import { audioFile } from '../src/audio.js'
import { restoreProfile } from '../src/profile.js'
import { makeExam, correct } from '../src/exam.js'
import { loadLevel, recordAttempt, updateMemory, dictationHint, matches } from '../src/memory.js'
import { units, levels } from '../src/levels.js'

test('legacy progress survives partial corruption before loading dictionaries', () => {
  const p = restoreProfile({
    lesson: 52,
    kind: 3,
    unit: -5,
    rate: 10,
    level: 'N6',
    days: null,
    done: ['scene0', 'N5-0-0', 'N5-0-68', null],
    saved: ['N5v0', 'N5v0', 'N5v674', 'k:あ', 7, 'constructor'],
    memory: { 'k:あ': null, N5v0: { stage: 0, due: 100 }, N5v1: { stage: -1, due: 80 } },
    scores: { N4: { record: { paper: [] } } },
    drafts: { N2: { paper: null } },
  })
  assert.equal(p.lesson, 0)
  assert.equal(p.level, '零基础')
  assert.equal(p.rate, 1)
  assert.deepEqual(p.done, ['scene0', 'N5-0-0'])
  assert.deepEqual(p.saved, ['N5v0', 'k:あ'])
  assert.deepEqual(p.memory, { N5v0: { stage: 0, due: 100 } })
  assert.deepEqual(p.scores, {})
  assert.deepEqual(p.drafts, {})
  assert.equal(restoreProfile({ level: 'N3', kind: 4, unit: 6 }).unit, 0)
})
test('saved exams resume and inconsistent results are recalculated', async () => {
  for (const level of levels) {
    await loadLevel(level)
    const paper = makeExam(level),
      answers = Object.fromEntries(paper.map((q, i) => [i, q.answer]))
    const attempt = { paper, answers, at: 14 }
    const p = restoreProfile(
      JSON.parse(
        JSON.stringify({ drafts: { [level]: attempt }, scores: { [level]: { record: attempt } } }),
      ),
    )
    assert.equal(p.drafts[level].at, 14)
    assert.equal(p.scores[level].record.total, 16)
    assert.equal(p.scores[level].passed, true)
    paper[0].id = 'N5v9999'
    assert.deepEqual(restoreProfile({ drafts: { [level]: attempt } }).drafts, {})
  }
})
test('choice and dictation share one interval, including both error orders', () => {
  const c = { id: 'N5v0' }
  for (const [pair, stage] of [
    [[true, true], 1],
    [[true, false], 0],
    [[false, true], 0],
    [[false, false], 0],
  ]) {
    const attempts = new Map()
    let memory
    for (const ok of pair) if (recordAttempt(attempts, c, ok)) memory = updateMemory(memory, c, ok, 0)
    assert.equal(memory.stage, stage)
    assert.equal(memory.due, stage ? 86400000 : 600000)
  }
})
test('homophones get meaning cues and interchangeable spellings are accepted', async () => {
  await loadLevel('N3')
  const c = units('N3', 0)[6][0]
  assert.equal(dictationHint(c), '意志、意图')
  assert.ok(matches(c, 'いし') && matches(c, 'ishi') && !matches(c, '医師'))
  assert.ok(matches(units('N3', 0)[23][0], '替える'))
  assert.ok(correct({ input: true, answer: 'ji' }, 'zi'))
  for (const level of levels.slice(1)) {
    await loadLevel(level)
    for (const [first, ...rest] of units(level, 0)) {
      if (rest.some((w) => w.sound === first.sound)) assert.equal(dictationHint(first), first.zh)
    }
  }
})
test('level chunks only show matching kanji examples', () => {
  const [vocab, kanji] = levelData(dictionary, 'N5')
  assert.equal(vocab.length, 674)
  assert.equal(kanji.find((row) => row[0] === '川')[4], undefined)
  assert.ok(kanji.some((row) => row[4]))
  for (const [j, , , , example] of kanji) if (example) assert.ok(example[0].includes(j))
})
test('voice IDs survive reordering, gaps and new readings', () => {
  const prior = { old: 1, first: 7, second: 3 }
  assert.deepEqual(extendIndex(prior, ['second', 'new', 'first'], [10]), { ...prior, new: 11 })
  assert.throws(() => extendIndex({ one: 1, two: 1 }, []))
  assert.deepEqual(extendIndex(voices, Object.keys(voices).reverse()), voices)
  assert.equal(audioFile('が'), audioFile('が'.normalize('NFD')))
  checkAudio()
})
