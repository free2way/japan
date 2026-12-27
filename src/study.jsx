import React, { useEffect, useState, useRef } from 'react'
import {
  Volume2,
  ArrowRight,
  Lightbulb,
  ChevronLeft,
  PencilLine,
  RotateCcw,
  BookOpen,
  CircleCheck,
} from 'lucide-react'
import { getScript, rows } from './course'
import { labels, levels, label, units, unitKey, num } from './levels'
import { options, matches, shuffle, idOf, recordAttempt, dictationHint } from './memory'
import { useApp, Listen, Recorder, Trace, Favorite, useLevels, PlayAll } from './common'
export function Progress({ at, total, title }) {
  return (
    <div className="stephead">
      <h3>{title}</h3>
      <small>
        {at} / {total}
      </small>
      <progress value={at} max={total} />
    </div>
  )
}
function Ruby({ text }) {
  return text.split(/(\{[^}]+\})/).map((s, i) => {
    if (!s.startsWith('{')) return s
    const [kanji, kana] = s.slice(1, -1).split('|')
    return (
      <ruby key={i}>
        {kanji}
        <rt>{kana}</rt>
      </ruby>
    )
  })
}
export function CardFace({ c }) {
  const { play } = useApp()
  const [trace, toggle] = useState(false)
  const [recall, hide] = useState(false)
  const kanji = c.kind === 1
  const writable = c.hi || kanji
  const example = c.example
  return (
    <div className="face">
      <div className="face-tools">
        {!trace && (
          <button className="link" onClick={() => hide(!recall)}>
            {recall ? '显示提示' : '隐藏提示'}
          </button>
        )}
        {writable && (
          <button className="link" onClick={() => toggle(!trace)}>
            {trace ? (
              <>
                <BookOpen size={16} />
                看读音
              </>
            ) : (
              <>
                <PencilLine size={16} />
                描一描
              </>
            )}
          </button>
        )}
        <Favorite c={c} />
      </div>
      {trace ? (
        <Trace c={c} />
      ) : (
        <>
          <button
            className={'large-ja ' + (writable ? 'glyph-lg' : '')}
            lang="ja"
            onClick={() => play(c)}
          >
            {c.pattern || c.j}
          </button>
          {recall ? (
            <div className="memo">试着读出上面的内容，再听示范音核对。</div>
          ) : (
            <>
              {c.hi === 'あ' && !c.kat && <p className="muted">下方字母是罗马音，帮你读出这个假名。</p>}
              <div className="pronounce">
                {c.sound && <span lang="ja">{c.sound}</span>}
                <em>{c.ro}</em>
                <Listen c={c} />
              </div>
              {c.hi ? (
                <>
                  <div className="memo">
                    <Lightbulb size={19} />
                    <span>{c.hint}</span>
                  </div>
                  <div className="word">
                    <span lang="ja">{c.word.j}</span>
                    <small>{c.word.ro}</small>
                    {c.word.zh}
                    <Listen c={c.word} />
                  </div>
                </>
              ) : (
                <>
                  <p className="meaning">
                    {c.zh}
                    {kanji && ' · 本课练习' + c.readingType}
                  </p>
                  {c.tip && <UsageTip text={c.tip} />}
                  {kanji && example && (
                    <div className="word">
                      例词 <span lang="ja">{example.j}</span>
                      {example.sound} · {example.zh.split('、')[0]}
                      <Listen c={example} />
                    </div>
                  )}
                  {c.pattern && (
                    <div className="grammar">
                      <button lang="ja" onClick={() => play(c)}>
                        <Ruby text={c.ruby} />
                      </button>
                      <p>{c.translation}</p>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
      <div className="listen-tools">
        <Listen c={c} slow label="慢速" />
        <Recorder />
      </div>
    </div>
  )
}
export function Study(props) {
  const pending = useLevels([props.level])
  return pending || <StudyCards {...props} />
}
function StudyCards({ level, kind, index, offset = 0 }) {
  const { play, open } = useApp()
  const all = units(level, kind),
    list = all[index]
  const [at, setAt] = useState(offset)
  const c = list[at]
  const basic = !!c.hi
  useEffect(() => {
    play(c)
  }, [at])
  function next() {
    if (at < list.length - 1) {
      setAt(at + 1)
      return
    }
    const key = unitKey(level, kind, index)
    const following =
      index + 1 < all.length
        ? { level, kind, index: index + 1 }
        : basic
          ? { level: 'N5', kind: 0, index: 0 }
          : { level, kind: kind + 1, index: 0 }
    const typing = basic ? [list[0].word] : kind === 0 ? [list[0]] : []
    open('practice', { list: shuffle(list), typing, unit: { key, following } })
  }
  return (
    <>
      <Progress
        title={
          (basic ? getScript(c.kat) : level + ' · ' + labels[kind]) +
          '　 第 ' +
          num(basic ? index % rows.length : index) +
          ' 课'
        }
        at={at + 1}
        total={list.length}
      />
      <CardFace c={c} key={at} />
      <div className="bottom">
        <button className="btn light" disabled={!at} onClick={() => setAt(at - 1)}>
          <ChevronLeft size={16} />
          上一个
        </button>
        <button className="btn primary" onClick={next}>
          {at === list.length - 1 ? '进入练习' : '下一个'}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  )
}
function QuizItem({ c, type, onNext, onGrade }) {
  const { play } = useApp()
  const [answers] = useState(() => options(c)),
    [value, set] = useState(''),
    [feedback, result] = useState(null)
  const reading = c.kind === 1 || c.kind === 2
  useEffect(() => {
    if (!reading) play(c)
  }, [])
  function check(correct) {
    if (feedback?.ok) return
    if (!feedback) onGrade(c, correct)
    result({ ok: correct, first: !feedback && correct })
    play(c)
  }
  const hint = type && dictationHint(c)
  const prompt = type
    ? '听音写出这个词'
    : c.kind === 1
      ? '本课练习的' + c.readingType + '是？'
      : c.kind === 2
        ? '例句中的语法表示什么？'
        : c.hi
          ? '听一听，你听到了哪个假名？'
          : '听一听，选出正确含义'
  return (
    <div className="quiz">
      <h2>{prompt}</h2>
      {reading ? (
        <p className="question-text" lang="ja">
          {c.pattern || c.j}
        </p>
      ) : (
        <button className="big-audio" aria-label="重新播放" onClick={() => play(c)}>
          <Volume2 size={40} />
        </button>
      )}
      {c.pattern && (
        <p lang="ja" className="example">
          {c.j}
        </p>
      )}
      {!reading && <Listen c={c} conceal slow label="慢速播放" />}
      {type ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!feedback?.ok) check(matches(c, value))
            else onNext(feedback.first)
          }}
        >
          {hint && <p className="memo">词义提示　{hint}</p>}
          <p>输入日语或罗马音，例如「いえ」可输入 ie。</p>
          <input
            autoFocus
            autoCapitalize="off"
            autoComplete="off"
            value={value}
            onChange={(e) => set(e.target.value)}
            placeholder="在这里输入"
            disabled={feedback?.ok}
            aria-label="听写答案"
          />
          {!feedback?.ok && (
            <button className="btn primary fill" disabled={!value.trim()}>
              检查答案
            </button>
          )}
        </form>
      ) : (
        <div className={'answers ' + (c.hi ? 'glyphs' : '')}>
          {answers.map((v) => (
            <button
              key={idOf(v)}
              disabled={feedback?.ok}
              className={feedback && v === c ? 'right' : feedback && value === v ? 'wrong' : ''}
              onClick={() => {
                set(v)
                check(c === v)
              }}
            >
              {label(v)}
            </button>
          ))}
        </div>
      )}
      {feedback && (
        <div className="feedback" aria-live="polite">
          <h3>{feedback.ok ? '答对了！' : '再试一次，留意正确答案'}</h3>
          <div className="word">
            <span lang="ja">{c.j}</span>
            {c.sound || c.ro} {c.zh}
            <Listen c={c} />
          </div>
          {!feedback.first && (
            <p>{c.hint || c.translation || '已经加入错题强化，10 分钟后再练一次。'}</p>
          )}
          {feedback.ok && (
            <button className="btn primary fill" onClick={() => onNext(feedback.first)}>
              继续
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
export function Practice({ list, typing = [], unit }) {
  const { open, stop, finish, grade } = useApp()
  const attempts = useRef(new Map())
  function onGrade(c, ok) {
    if (recordAttempt(attempts.current, c, ok)) grade(c, ok)
  }
  const [at, setAt] = useState(0),
    [score, setScore] = useState(0)
  const full = [...list, ...typing]
  const next = (first) => {
    const correct = score + Number(first)
    stop()
    if (at + 1 === full.length) {
      if (unit) {
        const { level, kind, index } = unit.following
        finish(
          unit.key,
          level === levels[0] ? { level, lesson: index, kind: 0 } : { level, kind, unit: index },
        )
      }
      open('result', {
        title: '练习完成',
        body:
          '首次答对 ' +
          correct +
          ' / ' +
          full.length +
          ' 题。' +
          (correct === full.length ? '下次复习时再挑战一次吧。' : '错题已加入复习计划。'),
        following: unit?.following,
      })
    } else {
      setAt(at + 1)
      setScore(correct)
    }
  }
  return (
    <>
      <Progress title={unit ? '课后练习' : '回忆练习'} at={at + 1} total={full.length} />
      <QuizItem key={at} c={full[at]} type={at >= list.length} onGrade={onGrade} onNext={next} />
    </>
  )
}
export function Result({ title, body, following, dialogue }) {
  const { close, start, go } = useApp()
  return (
    <div className="result">
      <CircleCheck size={52} />
      <h2>{title}</h2>
      <p>{body}</p>
      {dialogue && (
        <div className="replay">
          <PlayAll list={dialogue} />
        </div>
      )}
      <div className="bottom">
        <button className="btn light" onClick={close}>
          完成
        </button>
        {following ? (
          <button
            className="btn primary"
            onClick={() => start(following.level, following.kind, following.index)}
          >
            下一课
            <ArrowRight size={16} />
          </button>
        ) : (
          <button className="btn primary" onClick={() => go('review')}>
            复习中心
          </button>
        )}
      </div>
    </div>
  )
}
function UsageTip({ text }) {
  return (
    <div className="memo usage-tip">
      <Lightbulb size={18} />
      <span>{text}</span>
    </div>
  )
}
function Turn({ scene, n, next }) {
  const { play, grade } = useApp()
  const line = scene.turns[n * 2],
    reply = scene.turns[n * 2 + 1]
  const [parts] = useState(() => {
    const pieces = shuffle(reply.parts)
    return pieces.join('') === reply.j ? pieces.reverse() : pieces
  })
  const [used, set] = useState([]),
    [hint, show] = useState(false),
    [error, setError] = useState(false)
  const container = useRef(null)
  const finished = used.map((i) => parts[i]).join('') === reply.j
  useEffect(() => {
    const dialog = container.current.closest('dialog')
    if (dialog) dialog.scrollTop = 0
    play(line)
  }, [])
  function select(i) {
    const result = [...used, i]
    set(result)
    if (result.length === parts.length) {
      const ok = result.map((k) => parts[k]).join('') === reply.j
      if (!error) grade(reply, ok && !hint)
      if (ok) play(reply)
      else setError(true)
    } else play({ j: parts[i], chunk: true })
  }
  return (
    <div className="conversation" ref={container}>
      <small>{scene.role}</small>
      <div className="chat">
        <button lang="ja" onClick={() => play(line)}>
          {line.j}
        </button>
        <Listen c={line} />
        {line.sceneName && <Favorite c={line} />}
        <p>{line.ro}</p>
        <p>{line.zh}</p>
      </div>
      <div className="line">
        <b>你想说「{reply.zh}」</b>
        {!finished && (
          <button
            className="link"
            onClick={() => {
              show(true)
              play(reply)
            }}
          >
            <Lightbulb size={16} />
            提示
          </button>
        )}
      </div>
      {(hint || error) && !finished && (
        <p className="memo">
          {reply.j}　{reply.ro}
        </p>
      )}
      <div className="sentence">
        {used.length
          ? used.map((i) => (
              <button
                lang="ja"
                key={i}
                disabled={finished}
                onClick={() => set(used.filter((v) => v !== i))}
              >
                {parts[i]}
              </button>
            ))
          : '按顺序点选下方词块，拼出回答'}
      </div>
      {!finished ? (
        <>
          <div className="chunks">
            {parts.map((p, i) => (
              <button key={i} lang="ja" onClick={() => select(i)} disabled={used.includes(i)}>
                {p}
              </button>
            ))}
          </div>
          <div className="line">
            <span className="muted">
              {used.length === parts.length
                ? '顺序还差一点，参照提示再试试。'
                : '点已选的词块可以撤回。'}
            </span>
            <button className="link" onClick={() => set([])}>
              <RotateCcw size={15} />
              重排
            </button>
          </div>
        </>
      ) : (
        <>
          <p>{reply.ro}</p>
          {reply.tip && <UsageTip text={reply.tip} />}
          <div className="listen-tools">
            <Listen c={reply} label="听示范" />
            {reply.sceneName && (
              <>
                <Listen c={reply} slow label="慢速" />
                <Favorite c={reply} />
              </>
            )}
            <Recorder />
          </div>
          <button className="btn fill primary" onClick={next}>
            {n === 2 ? '完成对话' : '下一轮'}
            <ArrowRight size={17} />
          </button>
        </>
      )}
    </div>
  )
}
export function Conversation({ scene }) {
  const [n, set] = useState(0)
  const { finish, open } = useApp()
  function next() {
    if (n < 2) set(n + 1)
    else {
      finish('scene' + scene.id)
      open('result', {
        title: scene.name + ' · 完成',
        dialogue: scene.turns,
        body: scene.turns[0].sceneName
          ? '三轮对话已完成。到词句本的「IT 商务」里搜索「' + scene.name + '」，可以复习本场景的六句话。'
          : '你已完成三轮对话。可以在词句本里找到这些句子，再试着独立说一遍。',
      })
    }
  }
  return (
    <>
      <Progress title={scene.name} at={n + 1} total={3} />
      <div className="scene-strip" style={{ backgroundImage: 'url(' + scene.img + ')' }}>
        <span>{scene.goal}</span>
      </div>
      <Turn key={n} scene={scene} n={n} next={next} />
    </>
  )
}
