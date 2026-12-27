import { levels, groups } from './levels.js'
import { items, shuffle, idOf, normalize, distinctUsage } from './memory.js'
import { kana, words } from './course.js'
import { passages } from './passages.js'

export const sections = (level) =>
  level === levels[0] ? ['认读', '听辨', '拼读', '输入'] : ['文字词汇', '语法', '阅读', '听力']
export const threshold = 12
function question(c, part, q, question, answer, pool, note, extra = {}) {
  const choices = [answer]
  for (const v of shuffle(pool)) {
    if (!choices.includes(v)) choices.push(v)
    if (choices.length === 4) break
  }
  return { part, q, question, answer, choices: shuffle(choices), note, id: idOf(c), ...extra }
}
const skip = ['を', 'ぢ', 'づ']
function introExam() {
  const pool = kana.filter((c) => !skip.includes(c.hi))
  // Sample each skill across basic, voiced and contracted sounds.
  const pick = (start, end, n) =>
    shuffle(pool.filter((c) => !c.kat && c.row >= start && c.row < end)).slice(0, n)
  const basic = pick(0, 10, 6),
    voiced = pick(10, 15, 3),
    combined = pick(15, 26, 3)
  const sounds = voiced.flatMap((v, i) =>
    shuffle([basic[2 * i].ro, basic[2 * i + 1].ro, v.ro, combined[i].ro]),
  )
  const cards = sounds.map((r, i) => pool.find((c) => c.ro === r && c.kat === (i % 2 === 1)))
  const same = (c) => pool.filter((v) => v.kat === c.kat)
  const simple = words.filter(
    (c) => c.j.length > 1 && c.j.length <= 4 && /^[ぁ-ん]+$/.test(c.j) && !/[っをゃゅょ]/.test(c.j),
  )
  return [
    ...cards.slice(0, 4).map((c) =>
      question(
        c,
        0,
        '选出这个假名的罗马音',
        c.j,
        c.ro,
        same(c).map((v) => v.ro),
        c.hint,
      ),
    ),
    ...cards.slice(4, 8).map((c) =>
      question(
        c,
        1,
        '听发音，选择对应的假名',
        '',
        c.j,
        same(c).map((v) => v.j),
        c.hint,
        { listen: true },
      ),
    ),
    ...shuffle(simple)
      .slice(0, 4)
      .map((c) =>
        question(
          c,
          2,
          '这个词怎么读？',
          c.j,
          c.ro,
          simple.map((v) => v.ro),
          c.j + ' · ' + c.zh + '，按假名依次拼读。',
        ),
      ),
    ...cards
      .slice(8)
      .map((c) => question(c, 3, '看假名，输入罗马音', c.j, c.ro, [], c.hint, { input: true })),
  ]
}
export function makeExam(level) {
  if (level === levels[0]) return introExam()
  const [vocab, , grammar] = groups[level]
  const clean = vocab.filter(
    (c) =>
      c.zh.length < 22 &&
      /[一-龠]/.test(c.j) &&
      c.j !== c.sound &&
      vocab.filter((k) => k.j === c.j).length === 1,
  )
  const chosen = shuffle(clean).slice(0, 4)
  return [
    ...chosen.map((c, i) =>
      i < 2
        ? question(
            c,
            0,
            '选出这个词的读音',
            c.j,
            c.sound,
            clean.map((v) => v.sound),
            c.j + '（' + c.sound + '）表示「' + c.zh + '」。',
          )
        : question(
            c,
            0,
            '选出这个词的含义',
            c.j,
            c.zh,
            clean
              .filter((v) => v.zh !== c.zh && !v.zh.split('、').some((m) => c.zh.includes(m)))
              .map((v) => v.zh),
            c.j + ' 的读音是 ' + c.sound + '，意思是「' + c.zh + '」。',
          ),
    ),
    ...shuffle(grammar)
      .slice(0, 4)
      .map((c) =>
        question(
          c,
          1,
          '结合例句，判断「' + c.pattern + '」的用法',
          c.j,
          c.zh,
          grammar.filter((v) => distinctUsage(v.zh, c.zh)).map((v) => v.zh),
          '「' + c.pattern + '」表示「' + c.zh + '」。' + c.translation,
        ),
      ),
    ...[false, true].flatMap((listen, i) =>
      shuffle(passages[level].filter((p) => p.listen === listen))
        .slice(0, 4)
        .map((p) => ({ ...p, part: i + 2, question: listen ? '' : p.j, choices: shuffle(p.choices) })),
    ),
  ]
}
export function soundFor(q) {
  return q.id ? items[q.id] : q
}
export function correct(q, value) {
  if (!q.input) return q.answer === value
  return [
    q.answer,
    ...({ ji: ['zi'], shi: ['si'], tsu: ['tu'], chi: ['ti'], fu: ['hu'], n: ['nn'] }[q.answer] || []),
  ].includes(normalize(value))
}
export function mark(paper, answers) {
  const parts = [0, 0, 0, 0]
  const errors = []
  paper.forEach((q, i) => {
    if (correct(q, answers[i])) parts[q.part]++
    else errors.push(i)
  })
  const total = paper.length - errors.length
  return { parts, errors, total, passed: total >= threshold && parts.every((n) => n >= 2) }
}
