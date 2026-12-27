import React, { useState } from 'react'
import {
  Check,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Volume2,
  GraduationCap,
  Search,
  RotateCcw,
} from 'lucide-react'
import { useApp, Listen, Recorder, useLevels } from './common'
import { Progress } from './study'
import { levels, groups, levelTitles, labels, units, unitKey, num } from './levels'
import { lessons, rows, getType, rowName } from './course'
import { passages } from './passages'
import { updateMemory, items, shuffle } from './memory'
import { sections, makeExam, soundFor, mark } from './exam'
export function Path({ initial }) {
  const { profile: p, start, open, stop } = useApp()
  const [level, set] = useState(initial || p.examLevel || p.level)
  const [kind, tab] = useState(
    level === levels[0] ? Number(lessons[p.lesson][0].kat) : level === p.level ? p.kind : 0,
  )
  const [query, search] = useState('')
  const pending = useLevels([level])
  if (pending) return pending
  const basic = level === levels[0],
    score = p.scores[level]
  const list = basic
    ? lessons
    : kind > 2
      ? passages[level].slice((kind - 3) * 6, (kind - 2) * 6)
      : units(level, kind)
  const category = basic ? 0 : kind
  const titles = basic ? ['平假名', '片假名'] : labels

  const progress = p.done.filter((k) => k.startsWith(level + '-')).length
  const total = basic
    ? lessons.length
    : groups[level].reduce((s, l, i) => s + units(level, i).length, 12)
  function select(v) {
    stop()
    set(v)
    tab(0)
    search('')
  }
  const includes = (str) => str.toLowerCase().includes(query.trim().toLowerCase())
  const shown = list
    .map((unit, i) => ({ unit, i }))
    .filter(({ unit, i }) =>
      basic
        ? unit[0].kat === !!kind
        : kind > 2 ||
          !query ||
          unit.some((c) => includes([c.j, c.sound, c.ro, c.zh, c.pattern].join(' '))),
    )
  return (
    <>
      <h1>分级课程</h1>
      <div className="levels">
        {levels.map((v, i) => (
          <button className={v === level ? 'chosen' : ''} key={v} onClick={() => select(v)}>
            {v}
            {p.scores[v]?.passed && <Check size={16} />}
          </button>
        ))}
      </div>
      <div className="course-banner">
        <div>
          <h2>{levelTitles[levels.indexOf(level)]}</h2>
          <p>
            {basic
              ? '用假名拼读单词，熟悉两套日语文字。'
              : groups[level]
                  .map((l, i) => l.length + ' ' + ['个词汇', '个汉字', '项语法'][i])
                  .join('　·　') + '　·　12 篇读听练习'}
          </p>
          <div className="inline">
            <progress value={progress} max={total} />
            <small>
              完成 {progress} / {total} 课
            </small>
          </div>
        </div>
        <div className="test-start">
          <button className="btn primary" onClick={() => open('exam', { level })}>
            <GraduationCap size={20} />
            {level} 过级考试
          </button>
          <small>
            {p.drafts?.[level]
              ? '有未完成的考试'
              : score
                ? (score.passed ? '已过级' : '尚未通过') + ' · 最佳 ' + score.best + ' / 16'
                : '共 16 题 · 可随时参加'}
          </small>
        </div>
      </div>
      <div className="line">
        <div className="tabs">
          {titles.map((name, k) => (
            <button
              onClick={() => {
                tab(k)
                search('')
              }}
              key={k}
              className={k === kind ? 'selected' : ''}
            >
              {name}
            </button>
          ))}
        </div>
        {!basic && kind < 3 && (
          <label className="search">
            <Search size={17} />
            <input value={query} onChange={(e) => search(e.target.value)} placeholder="查找课程内容" />
          </label>
        )}
      </div>
      {basic && (
        <div className="note">
          先学平假名，再用片假名读外来词。小「っ」要停一拍，长音符「ー」把前面的音延长一拍。
          <span className="inline">
            きっぷ
            <Listen c={{ j: 'きっぷ' }} />
            コーヒー
            <Listen c={{ j: 'コーヒー' }} />
          </span>
        </div>
      )}
      {shown.length === 0 && <p className="muted">没有找到相关课程，试试其他关键词。</p>}
      <div className="unit-list">
        {shown.map(({ unit, i }) => {
          const done = p.done.includes(unitKey(level, category, i))
          const selected =
            p.level === level && (basic ? p.lesson === i : p.unit === i && p.kind === kind)
          const c = unit[0]
          const title = basic
            ? rowName(unit)
            : kind > 2
              ? unit.q
              : kind === 2
                ? c.pattern + '　' + c.zh
                : unit
                    .slice(0, 4)
                    .map((v) => v.j)
                    .join('　')
          const sub = basic
            ? getType(c.row) + '　' + unit.map((v) => v.j).join(' ')
            : kind > 2
              ? kind === 3
                ? '短文理解'
                : '听音判断'
              : unit.length +
                ' 项 · ' +
                (kind === 2
                  ? unit
                      .slice(1, 4)
                      .map((v) => v.zh)
                      .join('、')
                  : '跟读与回忆')
          return (
            <button
              className={'unit ' + (selected ? 'current' : '')}
              key={i}
              onClick={() =>
                start(
                  level,
                  category,
                  i,
                  query && kind < 3
                    ? Math.max(
                        0,
                        unit.findIndex((c) => includes([c.j, c.sound, c.ro, c.zh, c.pattern].join(' '))),
                      )
                    : 0,
                )
              }
            >
              <span>{num(basic ? i % rows.length : i)}</span>
              <div>
                <b>{title}</b>
                <small>{sub}</small>
              </div>
              {done ? <Check color="#397463" size={19} /> : <ChevronRight size={17} />}
            </button>
          )
        })}
      </div>
      {!basic && (
        <p className="credit">
          分级仅作学习参考。词汇、汉字及语法例句由{' '}
          <a href="https://github.com/evanclan/OpenJLPT" target="_blank" rel="noreferrer">
            OpenJLPT
          </a>{' '}
          精简改编，基于 EDRDG 的 JMdict、KANJIDIC2、Jonathan Waller 分级表和 Tatoeba，衍生数据遵循{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。中文释义参考{' '}
          <a href="/jamdict-license.txt" target="_blank">
            jamdict-cn
          </a>
          。
          <a href="/NOTICE.txt" target="_blank">
            来源说明
          </a>
        </p>
      )}
    </>
  )
}
function AudioPrompt({ c }) {
  const { play } = useApp()
  return (
    <div className="audio-prompt">
      <button className="big-audio" aria-label="播放听力" onClick={() => play(c)}>
        <Volume2 size={32} />
      </button>
      <button className="link red" onClick={() => play(c, 0.75)}>
        慢速播放
      </button>
    </div>
  )
}
export function Passage({ level, kind, index }) {
  const p = passages[level][index + (kind - 3) * 6]
  const { finish, start, close } = useApp()
  const [choices] = useState(() => shuffle(p.choices))
  const [answer, set] = useState('')
  function choose(v) {
    set(v)
    if (v === p.answer) {
      const next =
        index < 5
          ? { level, kind, unit: index + 1 }
          : kind === 3
            ? { level, kind: 4, unit: 0 }
            : { level, kind, unit: index }
      finish(unitKey(level, kind, index), next)
    }
  }
  return (
    <>
      <Progress title={level + ' · ' + labels[kind] + '训练'} at={index + 1} total={6} />
      <div className="exam-body">
        <h3>{p.q}</h3>
        {p.listen ? (
          <AudioPrompt c={p} />
        ) : (
          <p className="passage" lang="ja">
            {p.j} <Listen c={p} />
          </p>
        )}
        <div className="answers">
          {choices.map((v) => (
            <button
              key={v}
              className={!answer ? '' : v === p.answer ? 'right' : v === answer ? 'wrong' : ''}
              onClick={() => choose(v)}
              disabled={answer === p.answer}
            >
              {v}
            </button>
          ))}
        </div>
        {answer && (
          <div className="feedback">
            <b>{answer === p.answer ? '回答正确' : '再试一次'}</b>
            {p.listen && <p lang="ja">{p.j}</p>}
            <p>{p.note}</p>
            <div className="listen-tools">
              <Listen c={p} label="听原文" />
              <Recorder />
            </div>
          </div>
        )}
        {answer === p.answer && (
          <button
            className="btn primary fill"
            onClick={() => (index === 5 ? close() : start(level, kind, index + 1))}
          >
            {index === 5 ? '完成' : '下一篇'}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </>
  )
}
function Answers({ q, value, set }) {
  return (
    <div className="exam-body">
      <h3>{q.q}</h3>
      {q.listen ? (
        <AudioPrompt c={soundFor(q)} />
      ) : (
        <p className={q.question.length > 14 ? 'passage' : 'question-text'} lang="ja">
          {q.question} {q.part === 2 && q.j && <Listen c={q} />}
        </p>
      )}
      {q.input ? (
        <input
          autoFocus
          autoCapitalize="off"
          value={value || ''}
          onChange={(e) => set(e.target.value)}
          aria-label="罗马音"
          placeholder="输入罗马音"
          autoComplete="off"
        />
      ) : (
        <div className="answers">
          {q.choices.map((v, i) => (
            <button
              key={i}
              className={value === v ? 'marked' : ''}
              aria-pressed={value === v}
              onClick={() => set(v)}
            >
              <small>{'ABCD'[i]}</small>
              {v}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
function Report({ level, record, retry }) {
  const { go, close } = useApp()
  const { parts, total, passed, errors, paper, answers } = record
  const names = sections(level)
  const next = levels[levels.indexOf(level) + 1]
  return (
    <div className="report">
      <h2>
        {level} · {passed ? '过级成功' : '继续加油'}
      </h2>
      <p>
        答对 {total} / 16 题　
        {passed
          ? '已达到本站过级标准。'
          : '建议先复习「' + names[parts.indexOf(Math.min(...parts))] + '」。'}
      </p>
      <div className="metrics">
        {names.map((v, i) => (
          <div key={v}>
            <strong className={parts[i] < 2 ? 'red' : ''}>{parts[i]} / 4</strong>
            {v}
          </div>
        ))}
      </div>
      {errors.length > 0 && <h3>错题解析</h3>}
      {errors.map((i) => {
        const q = paper[i],
          c = soundFor(q)
        return (
          <div className="mistake" key={i}>
            <b>
              {i + 1}. {q.q}
            </b>
            <p lang="ja">
              {c.j} <Listen c={c} />
            </p>
            <p>
              你的答案　{answers[i]}
              <br />
              <strong>正确答案　{q.answer}</strong>
            </p>
            <span>{q.note}</span>
          </div>
        )
      })}
      {passed && next && (
        <button className="btn primary fill" onClick={() => go('course', next)}>
          进入 {next} 课程
          <ArrowRight size={17} />
        </button>
      )}
      <div className="bottom">
        <button className="btn light" onClick={close}>
          返回课程
        </button>
        <button className="btn primary" onClick={retry}>
          <RotateCcw size={16} />
          重新考试
        </button>
      </div>
    </div>
  )
}
export function Exam({ level }) {
  const { profile, progress, update, stop } = useApp()
  const old = profile.scores[level],
    draft = profile.drafts?.[level]
  const [state, setState] = useState('start')
  const { paper, answers, at } = draft || {}
  function editDraft(change) {
    update((p) => {
      const current = p.drafts[level]
      if (!current) return {}
      return { examLevel: level, drafts: { ...p.drafts, [level]: { ...current, ...change(current) } } }
    })
  }
  function begin() {
    const fresh = { paper: makeExam(level), answers: {}, at: 0 }
    update((p) => ({ examLevel: level, drafts: { ...p.drafts, [level]: p.drafts[level] || fresh } }))
    setState('test')
  }
  function jump(index) {
    stop()
    editDraft(() => ({ at: index }))
  }
  function answer(v) {
    editDraft((current) => ({ answers: { ...current.answers, [at]: v } }))
  }
  function submit() {
    stop()
    const now = Date.now()
    progress((p) => {
      const current = p.drafts[level]
      if (!current) return {}
      const { paper, answers } = current
      const result = mark(paper, answers)
      const previous = p.scores[level]
      const memory = { ...p.memory }
      for (const i of result.errors) {
        const id = paper[i].id
        if (id) memory[id] = updateMemory(memory[id], items[id], false, now)
      }
      const record = { ...result, paper, answers }
      return {
        memory,
        examLevel: p.examLevel === level ? null : p.examLevel,
        drafts: { ...p.drafts, [level]: null },
        scores: {
          ...p.scores,
          [level]: {
            passed: !!previous?.passed || result.passed,
            best: Math.max(previous?.best || 0, result.total),
            attempts: (previous?.attempts || 0) + 1,
            record,
          },
        },
      }
    })
    setState('result')
  }
  const names = sections(level)
  if (state === 'start')
    return (
      <div className="exam-intro">
        <GraduationCap size={42} />
        <h2>{level} 过级考试</h2>
        <p>{names.join('、')}各 4 题，共 16 题。请独立作答，交卷后查看解析。</p>
        <div className="note">
          站内过级标准为答对至少 12 题，并且每项至少答对 2 题。成绩只用于本站学习，不等同于 JLPT
          官方成绩。
        </div>
        <p className="muted">答题进度自动保存。关掉窗口后可继续作答。</p>
        {old && (
          <button className="row-button" onClick={() => setState('result')}>
            查看上次成绩与解析 <small>{old.record.total} / 16</small>
            <ChevronRight size={16} />
          </button>
        )}
        <button className="btn primary fill" onClick={() => (draft ? setState('test') : begin())}>
          {draft ? '继续考试' : old ? '再次考试' : '开始考试'}
          <ArrowRight size={17} />
        </button>
      </div>
    )
  if (state === 'test' && !draft && !old) return <p>本次考试已在其他页面结束，请重新打开考试。</p>
  if (state === 'result' && !old) return <p>当前考试记录已清除。</p>
  if (state === 'result' || !draft)
    return (
      <Report level={level} record={old.record} retry={() => (draft ? setState('test') : begin())} />
    )
  const q = paper[at],
    last = at === paper.length - 1
  return (
    <>
      <Progress title={level + ' · ' + names[q.part]} at={at + 1} total={16} />
      <Answers key={at} q={q} value={answers[at]} set={answer} />
      <div className="bottom">
        <button className="btn light" onClick={() => jump(at - 1)} disabled={!at}>
          <ChevronLeft size={16} />
          上一题
        </button>
        <button
          className="btn primary"
          disabled={!answers[at]?.trim()}
          onClick={() => (last ? submit() : jump(at + 1))}
        >
          {last ? '交卷并查看成绩' : '下一题'}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}
