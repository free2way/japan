import summary from './dictionary.json?summary' with { type: 'json' }
import { lessons } from './course.js'
export const levels = ['零基础', 'N5', 'N4', 'N3', 'N2']
export const levelTitles = [
  '初识五十音',
  '简单的日常表达',
  '熟悉的生活场景',
  '理解日常交流',
  '理解观点与意图',
]
export const labels = ['词汇', '汉字', '语法', '阅读', '听力']
// Vite serves only the counts for ?summary. Node reads the full JSON in tests.
export const counts = Object.fromEntries(
  Object.entries(summary).map(([level, data]) => [
    level,
    data.map((part) => (Array.isArray(part) ? part.length : part)),
  ]),
)
const loaders = {
  N5: () => import('./dictionary.json?level=N5'),
  N4: () => import('./dictionary.json?level=N4'),
  N3: () => import('./dictionary.json?level=N3'),
  N2: () => import('./dictionary.json?level=N2'),
}
export const groups = {}
export async function readLevel(level) {
  const [vocab, kanji, grammar] = Array.isArray(summary[level][0])
    ? (await import('../scripts/catalog.mjs')).levelData(summary, level)
    : (await loaders[level]()).default[level]
  return [
    vocab.map(([j, sound, zh, ro], i) => ({ id: level + 'v' + i, j, sound, zh, ro, level, kind: 0 })),
    kanji.map(([j, sound, strokes, examples, example], i) => ({
      id: level + 'k' + i,
      j,
      sound,
      zh: strokes + ' 画',
      examples,
      readingType: /^[ァ-ヶ]/.test(sound) ? '音读' : '训读',
      example: example && { j: example[0], sound: example[1], zh: example[2] },
      level,
      kind: 1,
    })),
    grammar.map(([pattern, zh, j, ruby, translation], i) => ({
      id: level + 'g' + i,
      pattern,
      zh,
      j,
      ruby,
      translation,
      level,
      kind: 2,
    })),
  ]
}
export const unitSize = 10
export const unitKey = (level, kind, index) => level + '-' + kind + '-' + index
export function units(level, kind) {
  if (!kind && level === levels[0]) return lessons
  const list = groups[level][kind]
  return Array.from({ length: Math.ceil(list.length / unitSize) }, (_, i) =>
    list.slice(i * unitSize, i * unitSize + unitSize),
  )
}
export function label(c) {
  if (c.hi) return c.j
  if (c.kind === 1) return c.sound
  return c.zh
}
export function poolFor(c) {
  return groups[c.level]?.[c.kind]
}
export const num = (i) => String(i + 1).padStart(2, '0')
