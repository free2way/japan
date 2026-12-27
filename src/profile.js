import { lessons } from './course.js'
import { levels, counts, unitSize } from './levels.js'
import { items } from './memory.js'
import { mark } from './exam.js'
import { scenes } from './scenes.js'

export const storageKey = 'hiyori.v1'
const object = (v) => v && typeof v === 'object' && !Array.isArray(v)
const index = (n, size) => Number.isInteger(n) && n >= 0 && n < size
const strings = (a, valid) => [
  ...new Set(Array.isArray(a) ? a.filter((v) => typeof v === 'string' && valid(v)) : []),
]
function validId(id) {
  if (typeof id !== 'string') return false
  const match = /^(N[2-5])([vkg])(0|[1-9]\d*)$/.exec(id)
  if (!match) return Object.hasOwn(items, id) && !items[id].level
  return index(Number(match[3]), counts[match[1]]['vkg'.indexOf(match[2])])
}
function unitCount(level, kind) {
  if (level === levels[0]) return kind === 0 ? lessons.length : 0
  return kind < 3 ? Math.ceil(counts[level][kind] / unitSize) : 6
}
function validDone(key) {
  if (scenes.some((s) => key === 'scene' + s.id)) return true
  const m = /^(零基础|N[2-5])-([0-4])-(0|[1-9]\d*)$/.exec(key)
  return m && index(Number(m[3]), unitCount(m[1], Number(m[2])))
}
function validAttempt(data, level) {
  if (!object(data) || !object(data.answers) || !Array.isArray(data.paper) || data.paper.length !== 16)
    return false
  return data.paper.every((q, i) => {
    if (
      !object(q) ||
      q.part !== Math.floor(i / 4) ||
      ![q.q, q.question, q.answer, q.note].every((v) => typeof v === 'string')
    )
      return false
    if (
      !Array.isArray(q.choices) ||
      !q.choices.includes(q.answer) ||
      !q.choices.every((v) => typeof v === 'string')
    )
      return false
    if ((q.input && typeof q.input !== 'boolean') || (q.listen && typeof q.listen !== 'boolean'))
      return false
    if (data.answers[i] !== undefined && typeof data.answers[i] !== 'string') return false
    if (level !== levels[0] && i >= 8)
      return !q.id && typeof q.j === 'string' && typeof q.sound === 'string'
    return (
      validId(q.id) &&
      (level === levels[0] ? !items[q.id]?.level && !!items[q.id] : q.id.startsWith(level))
    )
  })
}

// Upgrade the original unversioned profile field by field, keeping independent records intact.
export function restoreProfile(raw) {
  const p = object(raw) ? raw : {}
  const level = levels.includes(p.level) ? p.level : levels[0]
  const kind = level !== levels[0] && index(p.kind, 5) ? p.kind : 0
  const memory = {},
    drafts = {},
    scores = {}
  if (object(p.memory))
    for (const [id, m] of Object.entries(p.memory)) {
      if (validId(id) && index(m?.stage, 7) && Number.isFinite(m.due) && m.due >= 0 && m.due <= 8.64e15)
        memory[id] = { stage: m.stage, due: m.due }
    }
  for (const l of levels) {
    const d = p.drafts?.[l],
      s = p.scores?.[l]
    if (validAttempt(d, l))
      drafts[l] = { paper: d.paper, answers: d.answers, at: index(d.at, 16) ? d.at : 0 }
    if (validAttempt(s?.record, l)) {
      const { paper, answers } = s.record
      const result = mark(paper, answers)
      scores[l] = {
        record: { paper, answers, ...result },
        best: Math.max(index(s.best, 17) ? s.best : 0, result.total),
        passed: s.passed === true || result.passed,
        attempts: Number.isSafeInteger(s.attempts) && s.attempts > 0 ? s.attempts : 1,
      }
    }
  }
  return {
    version: 1,
    level,
    kind,
    lesson: index(p.lesson, lessons.length) ? p.lesson : 0,
    unit: level !== levels[0] && index(p.unit, unitCount(level, kind)) ? p.unit : 0,
    days: strings(p.days, (d) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d)),
    rate: [0.75, 1, 1.2].includes(p.rate) ? p.rate : 1,
    saved: strings(p.saved, validId),
    done: strings(p.done, validDone),
    memory,
    drafts,
    scores,
    examLevel: levels.includes(p.examLevel) && drafts[p.examLevel] ? p.examLevel : null,
  }
}

export const profileKey = (id) => (id ? storageKey + '.user.' + id : storageKey)
export function createProfileStore(onError, userId) {
  const key = profileKey(userId)
  let cached,
    base,
    snapshot,
    offline = false
  const listeners = new Set()
  const pending = []
  function read() {
    const raw = localStorage.getItem(key)
    if (raw === cached) return
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      data = null
    }
    base = restoreProfile(data)
    cached = raw
  }
  try {
    read()
  } catch {
    base = restoreProfile(null)
  }
  snapshot = base
  function publish() {
    snapshot = pending.reduce((p, apply) => apply(p), base)
    for (const listener of listeners) listener()
  }
  function refresh() {
    if (offline) return
    try {
      read()
      publish()
    } catch {
      onError()
    }
  }
  function sync(e) {
    if (e.key === key || e.key === null) refresh()
  }
  function fallback() {
    offline = true
    base = snapshot
    pending.length = 0
    onError()
  }
  function commit() {
    if (offline) return
    try {
      read()
      const next = pending[0](base)
      const raw = JSON.stringify(next)
      localStorage.setItem(key, raw)
      cached = raw
      base = next
      pending.shift()
      publish()
    } catch {
      fallback()
    }
  }
  return {
    subscribe(listener) {
      listeners.add(listener)
      window.addEventListener('storage', sync)
      refresh()
      return () => {
        listeners.delete(listener)
        window.removeEventListener('storage', sync)
      }
    },
    getSnapshot: () => snapshot,
    update(changes) {
      const apply = (p) => ({ ...p, ...(typeof changes === 'function' ? changes(p) : changes) })
      if (offline) {
        base = apply(base)
        publish()
        return
      }
      pending.push(apply)
      // Paint immediately. Reapply each change against the latest saved revision under the lock.
      publish()
      if (navigator.locks) navigator.locks.request(key, commit).catch(fallback)
      else commit()
    },
  }
}
