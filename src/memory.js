import { groups, readLevel, poolFor, label } from './levels.js'
import { kana, words, lessons } from './course.js'
import { sentences, dailySentences } from './scenes.js'
import { businessSentences } from './business.js'
export const idOf = (c) => c.id || (c.hi ? 'k:' : 'w:') + c.j
export const items = Object.fromEntries([...kana, ...words, ...sentences].map((c) => [idOf(c), c]))
const loading = new Map()
export function loadLevel(level) {
  if (groups[level] || level === '零基础') return Promise.resolve()
  if (!loading.has(level)) {
    loading.set(
      level,
      readLevel(level)
        .then((data) => {
          for (const card of data.flat()) items[card.id] = card
          groups[level] = data
        })
        .finally(() => loading.delete(level)),
    )
  }
  return loading.get(level)
}
export const today = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
export function streak(days) {
  const date = new Date()
  if (!days.includes(today(date))) date.setDate(date.getDate() - 1)
  let count = 0
  while (days.includes(today(date))) {
    count++
    date.setDate(date.getDate() - 1)
  }
  return count
}
// A second task for the same card can reveal a mistake, never award a second interval.
export function recordAttempt(attempts, c, ok) {
  const id = idOf(c)
  if (attempts.has(id) && (ok || !attempts.get(id))) return false
  attempts.set(id, ok)
  return true
}
export function dictationHint(c) {
  return c.kind === 0 && poolFor(c)?.some((v) => v.id !== c.id && v.sound === c.sound) ? c.zh : ''
}
export function updateMemory(prev, c, ok, now = Date.now()) {
  const stage = !ok ? 0 : Math.min((prev?.stage || 0) + 1, 6)
  const delay = [10 / 1440, 1, 3, 7, 14, 30, 60][stage]
  return { stage, due: now + Math.round(delay * 86400000) }
}
export function dueNow(memory, now = Date.now()) {
  return Object.keys(memory)
    .filter((id) => items[id] && memory[id].due <= now)
    .sort((a, b) => memory[a].due - memory[b].due)
    .map((id) => items[id])
}
export function normalize(s) {
  return (s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s.,?!。、？！’']/g, '')
}
export function matches(c, s) {
  const input = normalize(s)
  return (
    !!input &&
    [
      c.j,
      c.ro,
      c.kind === 0 ? c.sound : '',
      ...(c.kind === 0
        ? (poolFor(c) || []).filter((v) => v.sound === c.sound && v.zh === c.zh).map((v) => v.j)
        : []),
      ...(c.hi
        ? {
            を: ['o'],
            じ: ['zi'],
            ぢ: ['di'],
            づ: ['du'],
            し: ['si'],
            ち: ['ti'],
            つ: ['tu'],
            ふ: ['hu'],
            ん: ['nn'],
          }[c.hi] || []
        : []),
    ].some((a) => normalize(a) === input)
  )
}
export function shuffle(arr) {
  const out = [...arr]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const similar = [
  ['不但', '不仅'],
  ['许可', '不介意'],
  ['提议', '邀请', '建议', '一起做', '最好'],
  ['目的', '用途', '为了能'],
  ['命令', '指令', '禁止'],
  ['计划', '打算', '想要做', '意志形'],
  ['感觉', '似乎', '好像', '看起来', '传闻推测', '听说', '推测', '也许'],
  ['能够', '可能态'],
  ['一定', '肯定', '必定'],
  ['每当', '每逢'],
  ['即便', '即使'],
  ['假定', '假设', '如果', '以此为前提', '必然结果'],
  ['似乎', '像', '仿佛'],
  ['转折', '虽然', '虽说', '但是', '尽管', '另一方面', '一边或虽然'],
  ['因为是', '正因为', '只因为', '由于', '因为…吧', '原因', '因果', '列举理由'],
  ['单从…看', '从…判断', '从…看', '从…来说'],
  ['不论', '无论', '暂且不谈'],
  ['名副其实', '不愧是'],
  ['…得不得了', '难以忍受'],
  ['难以', '不能做', '无从'],
  ['必须', '不得不', '只好'],
  ['逐渐', '不断'],
  ['恐有', '恐怕会', '可能性'],
]
export function distinctUsage(a, b) {
  return !a.includes(b) && !b.includes(a) && !similar.some((set) => set.includes(a) && set.includes(b))
}
export function options(c) {
  const pool =
    poolFor(c) ||
    (c.hi
      ? lessons.find((row) => row.includes(c))
      : c.j.endsWith('。') || c.j.endsWith('？')
        ? c.sceneName
          ? businessSentences
          : dailySentences
        : words)
  const others = pool.filter((v) => {
    if (v === c || label(v) === label(c)) return false
    if (c.hi) return v.ro !== c.ro
    if (c.sound && v.sound === c.sound) return false
    if (c.kind === 2) return distinctUsage(c.zh, v.zh)
    return !v.zh.split(/[、；]/).some((s) => s && c.zh.includes(s))
  })
  const picks = [c]
  for (const v of shuffle(others)) {
    if (!picks.some((o) => label(o) === label(v))) picks.push(v)
    if (picks.length === 3) break
  }
  return shuffle(picks)
}
