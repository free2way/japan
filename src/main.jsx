import { Accounts, Identity, AuthForm } from './account.jsx'
import { createProfileStore } from './profile.js'
import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Flame,
  ChevronDown,
  ChevronRight,
  Clock3,
  BookOpen,
  ArrowRight,
  Volume2,
  Check,
  House,
  Map,
  Grid2X2,
  BookMarked,
  MessagesSquare,
  RotateCcw,
  Search,
  Bookmark,
  Headphones,
  GraduationCap,
  Settings2,
} from 'lucide-react'
import { lessons, rows, words, getScript, getType, soundKey } from './course'
import { dailyScenes, dailySentences } from './scenes'
import { businessScenes, businessSentences } from './business'
import { levels, groups, labels, num, units } from './levels'
import { streak, today, idOf, items, dueNow, updateMemory, shuffle } from './memory'
import { Context, useApp, usePlayer, useLevels, PlayAll, Listen, More, Modal, Favorite } from './common'
import { Study, Conversation, Practice, CardFace, Result } from './study'
import { Path, Exam, Passage } from './path'
import './style.css'

const nav = [
  ['home', '今日学习', House],
  ['course', '分级课程', Map],
  ['kana', '五十音图', Grid2X2],
  ['words', '词句本', BookMarked],
  ['scenes', '情景对话', MessagesSquare],
  ['review', '复习中心', RotateCcw],
]
function currentPage(hash) {
  if (hash === '#scenes/it') return 'scenes'
  return nav.find((n) => n[0] === hash.slice(1))?.[0] || 'home'
}
function App({ account }) {
  const [hash, setHash] = useState(location.hash)
  const page = currentPage(hash)
  const [modal, setModal] = useState(null),
    [message, setMessage] = useState(''),
    [filter, setFilter] = useState(0)
  const timer = useRef(),
    seq = useRef(0)
  const [, tick] = useState(0)
  function notify(msg) {
    setMessage(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMessage(''), 3000)
  }
  const [store] = useState(() =>
    createProfileStore(() => notify('浏览器存储不可用，进度暂时只在当前页保留。'), account.user?.id),
  )
  useEffect(() => {
    if (account.notice) {
      notify(account.notice)
      account.clearNotice()
    }
    return () => clearTimeout(timer.current)
  }, [])
  const profile = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const update = store.update
  const player = usePlayer(profile.rate, notify)
  function open(type, props = {}) {
    player.stop()
    setMessage('')
    setModal({ type, ...props, key: ++seq.current })
  }
  function close() {
    player.stop()
    setModal(null)
    setMessage('')
  }
  function change() {
    close()
    setHash(location.hash)
    window.scrollTo(0, 0)
  }
  function go(id, tab = 0) {
    if (page === id) {
      setFilter(tab)
      change()
    } else {
      location.hash = id
      setFilter(tab)
    }
  }
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 30000)
    window.addEventListener('hashchange', change)
    return () => {
      clearInterval(t)
      window.removeEventListener('hashchange', change)
    }
  }, [])
  function progress(changes = {}) {
    const day = today()
    update((prev) => ({
      days: [...new Set([...prev.days, day])],
      ...(typeof changes === 'function' ? changes(prev) : changes),
    }))
  }
  function grade(c, ok) {
    const id = idOf(c),
      now = Date.now()
    progress((prev) => ({ memory: { ...prev.memory, [id]: updateMemory(prev.memory[id], c, ok, now) } }))
  }
  function finish(key, more = {}) {
    progress((prev) => ({ done: [...new Set([...prev.done, key])], ...more }))
  }
  function start(level, kind, index, offset = 0) {
    if (level === levels[0]) update({ level, lesson: index, kind: 0, unit: 0 })
    else update({ level, kind, unit: index })
    if (kind > 2) open('passage', { level, kind, index })
    else open('study', { level, kind, index, offset })
  }
  function detail(c) {
    open('card', { c })
    player.play(c)
  }
  const now = Date.now()
  const due = Object.values(profile.memory).filter((m) => m.due <= now)
  const state = {
    ...player,
    account,
    page,
    go,
    profile,
    update,
    progress,
    grade,
    finish,
    start,
    detail,
    due,
    open,
    close,
    notify,
  }
  const pop =
    modal &&
    {
      study: Study,
      practice: Practice,
      scene: Conversation,
      exam: Exam,
      passage: Passage,
      card: Detail,
      account: Account,
      auth: AuthForm,
      result: Result,
    }[modal.type]
  const Page = {
    home: Home,
    course: Path,
    kana: KanaPage,
    words: Library,
    scenes: ScenePage,
    review: Review,
  }[page]
  const toast = message && (
    <div className="toast" role="status">
      {message}
    </div>
  )
  return (
    <Context.Provider value={state}>
      <header>
        <div className="wrap head">
          <button className="brand" onClick={() => go('home')}>
            <img src="/mark.svg" alt="" />
            日和日语
          </button>
          <nav>
            {nav.map(([key, name, Icon]) => (
              <a
                key={key}
                href={'#' + key}
                className={page === key ? 'active' : ''}
                aria-current={page === key ? 'page' : undefined}
                onClick={() => setFilter(0)}
              >
                <Icon size={20} />
                {name}
                {key === 'review' && due.length > 0 && <i />}
              </a>
            ))}
          </nav>
          <div className="user">
            <button onClick={() => open('account')} className="streak" title="连续学习天数">
              <Flame size={21} strokeWidth={1.7} fill="#ed7953" color="#df6240" />
              {streak(profile.days)} 天
            </button>
            <span className="sep" />
            {account.user ? (
              <button className="auth-name" onClick={() => open('account')}>
                {account.user.name}
              </button>
            ) : (
              <button className="link auth-entry" onClick={() => open('auth')}>
                登录
              </button>
            )}
            <button aria-label="学习记录与设置" className="avatar" onClick={() => open('account')}>
              <img src="/cat.svg" alt="" />
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" key={page}>
        <Page
          key={page + filter}
          initial={
            page === 'scenes'
              ? hash === '#scenes/it'
              : (page === 'course' && typeof filter === 'string') ||
                  (page === 'words' && typeof filter === 'number')
                ? filter
                : 0
          }
        />
      </main>
      <footer className="wrap">
        <span>日和日语</span>
        <button className="link" onClick={() => open('account')}>
          学习记录与设置
        </button>
      </footer>
      {pop ? (
        <Modal key={modal.key} wide={['exam', 'scene', 'passage'].includes(modal.type)}>
          {React.createElement(pop, { ...modal, account, profile })}
          {toast}
        </Modal>
      ) : (
        toast
      )}
    </Context.Provider>
  )
}
function Account() {
  const { profile, update, go, account, open } = useApp()
  return (
    <>
      <h2>我的学习</h2>
      <Identity account={account} open={open} />
      <div className="metrics">
        {[
          [streak(profile.days), '连续天数'],
          [profile.days.length, '学习天数'],
          [profile.done.length, '完成练习'],
        ].map(([n, t]) => (
          <div key={t}>
            <strong>{n}</strong>
            {t}
          </div>
        ))}
      </div>
      <div className="line">
        <span className="inline">
          <Settings2 size={18} />
          朗读速度
        </span>
        <div className="switch">
          {[0.75, 1, 1.2].map((rate) => (
            <button
              key={rate}
              className={profile.rate === rate ? 'chosen' : ''}
              onClick={() => update({ rate })}
            >
              {rate}×
            </button>
          ))}
        </div>
      </div>
      <button className="row-button" onClick={() => go('words', 3)}>
        <Bookmark size={18} />
        我的收藏 <small>{profile.saved.length}</small>
        <ChevronRight />
      </button>
      <button className="row-button" onClick={() => go('course')}>
        <GraduationCap size={19} />
        过级考试 <small>{Object.values(profile.scores).filter((s) => s.passed).length} / 5 通过</small>
        <ChevronRight />
      </button>
      <p className="muted">进度保存在本机浏览器。跟读录音不会上传，离开练习即清除。</p>
    </>
  )
}
function Detail({ c }) {
  const { start, close } = useApp()
  return (
    <>
      <h3>
        {c.hi
          ? getScript(c.kat)
          : c.level
            ? c.level + ' · ' + labels[c.kind]
            : c.sceneName || '词句练习'}
      </h3>
      <CardFace c={c} />
      <button
        className="btn primary fill"
        onClick={() => (c.hi ? start(levels[0], 0, c.row + (c.kat ? rows.length : 0)) : close())}
      >
        {c.hi ? '学习这一行' : '完成'}
        <Check size={17} />
      </button>
    </>
  )
}
function Flower() {
  return (
    <svg className="flower" width="25" height="25" viewBox="-20 -20 40 40" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          fill="currentColor"
          transform={'rotate(' + a + ')'}
          d="M0 -2 Q-11 -10 -4 -18 L0 -15 L4 -18 Q11 -10 0 -2"
        />
      ))}
    </svg>
  )
}
function Heading({ title, children }) {
  return (
    <div className="heading">
      <h2>
        <Flower />
        {title}
      </h2>
      <div className="tools">{children}</div>
    </div>
  )
}
function KanaCards({ list, compact = false }) {
  const { playing, play, detail, profile } = useApp()
  return (
    <div className={'cards ' + (compact ? 'compact' : '')} style={{ '--count': list.length }}>
      {list.map((c) => (
        <article className={'kana ' + (playing.key === soundKey(c) ? 'saying' : '')} key={c.j}>
          <button className="glyph" aria-label={'学习 ' + c.j} onClick={() => detail(c)}>
            <span className={c.j.length > 1 ? 'double' : ''} lang="ja">
              {c.j}
            </span>
            <em>{c.ro}</em>
          </button>
          <button className="speaker" aria-label={'播放' + c.j} onClick={() => play(c)}>
            <Volume2 size={18} />
          </button>
          {profile.memory[idOf(c)]?.stage > 0 && <Check className="learned" size={15} />}
        </article>
      ))}
    </div>
  )
}
function Home() {
  const { profile: p, start, go, due } = useApp()
  const pending = useLevels([p.level])
  if (pending) return pending
  const basic = p.level === levels[0]
  const group = lessons[p.lesson]
  const current = basic ? group : p.kind < 3 ? units(p.level, p.kind)[p.unit] : null
  const title = basic
    ? p.lesson === 0
      ? '初识五十音'
      : getScript(group[0].kat) + ' · ' + group[0].j + ' 行'
    : p.level + ' ' + labels[p.kind] + '训练'
  const sub = basic
    ? p.lesson === 0
      ? '从 5 个元音开始，读出第一个日语单词。'
      : '跟读、描写，再听音辨认这组' + getType(group[0].row) + '。'
    : [
        '通过听读和回忆，积累常用词汇。',
        '结合读音和书写，记住常用汉字。',
        '结合例句，理解语法在句子中的作用。',
        '阅读日语短文，找出解题线索。',
        '听一段日语，抓住关键信息。',
      ][p.kind]
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <button className="eyebrow" onClick={() => go('course')}>
            <BookOpen size={17} />
            {basic ? '零基础入门' : p.level + ' 阶段'}
            <span />第 {num(basic ? p.lesson % rows.length : p.unit)} 课
          </button>
          <h1>
            {title}
            {basic && p.lesson === 0 && (
              <span className="seal">
                入<br />門
              </span>
            )}
          </h1>
          <p>{sub}</p>
          <div className="actions">
            <button
              className="btn primary"
              onClick={() => start(p.level, p.kind, basic ? p.lesson : p.unit)}
            >
              {p.done.length ? '继续学习' : '开始学习'}
              <ArrowRight size={19} />
            </button>
            <span className="duration">
              <Clock3 size={16} />约 {basic ? 5 : p.kind < 3 ? 10 : 3} 分钟
            </span>
          </div>
        </div>
      </section>
      {due.length > 0 && (
        <button className="due" onClick={() => go('review')}>
          <RotateCcw size={16} />
          {due.length} 项到了复习时间
          <ChevronRight size={16} />
        </button>
      )}
      <section>
        <Heading title={basic ? '今日假名' : '今日练习'}>
          {current && (
            <>
              <PlayAll list={current} />
              <i className="sep" />
            </>
          )}
          <More onClick={() => go(basic ? 'kana' : 'course')}>{basic ? '五十音图' : '分级课程'}</More>
        </Heading>
        {basic ? (
          <KanaCards list={group} />
        ) : current ? (
          <div className="list">
            {current.slice(0, 4).map((c) => (
              <Entry key={idOf(c)} c={c} />
            ))}
          </div>
        ) : (
          <button className="row-button" onClick={() => start(p.level, p.kind, p.unit)}>
            {p.level} · {labels[p.kind]}第 {p.unit + 1} 篇<ChevronRight />
          </button>
        )}
      </section>
      <section>
        <Heading title="情景对话">
          <button className="link red" onClick={() => go('scenes/it')}>
            IT 商务
          </button>
          <i className="sep" />
          <More onClick={() => go('scenes')}>全部场景</More>
        </Heading>
        <SceneCards list={dailyScenes.slice(0, 3)} />
      </section>
      <section>
        <Heading title="学习路径">
          <More onClick={() => go('course')}>分级课程与考试</More>
        </Heading>
        <div className="path-links">
          {levels.map((level, i) => (
            <button key={level} onClick={() => go('course', level)}>
              <b>{level}</b>
              {p.scores[level]?.passed ? <Check size={17} /> : <ChevronRight size={16} />}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
function SceneCards({ list }) {
  const { open, profile } = useApp()
  return (
    <div className="scenes">
      {list.map((s) => (
        <button key={s.id} onClick={() => open('scene', { scene: s })}>
          <div className="scene-img">
            <img src={s.img} alt="" loading="lazy" />
          </div>
          <div className="scene-name">
            <h3>{s.name}</h3>
            {profile.done.includes('scene' + s.id) ? <Check size={18} /> : <ArrowRight size={19} />}
          </div>
          <span>{s.goal}</span>
        </button>
      ))}
    </div>
  )
}
function ScenePage({ initial: business }) {
  const { profile, go } = useApp()
  const list = business ? businessScenes : dailyScenes
  const completed = list.filter((scene) => profile.done.includes('scene' + scene.id)).length
  return (
    <>
      <h1>情景对话</h1>
      <p className="lead">
        {business
          ? '你是开发工程师。听同事或客户说话，拼出回答，再跟读练习。'
          : '选择一个场景，听对方说话，拼出你的回答，再用自己的声音说一遍。'}
      </p>
      <div className="line scene-toolbar">
        <div className="switch" role="group" aria-label="场景分类">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              aria-pressed={business === value}
              className={business === value ? 'chosen' : ''}
              onClick={() => {
                location.hash = value ? 'scenes/it' : 'scenes'
              }}
            >
              {value ? 'IT 商务' : '日常生活'}
            </button>
          ))}
        </div>
        <small className="muted">
          已完成 {completed} / {list.length}
        </small>
        {business && <More onClick={() => go('words', 2)}>商务句库</More>}
      </div>
      <SceneCards list={list} />
    </>
  )
}
function KanaPage() {
  const { profile, start, stop } = useApp()
  const [kat, setKat] = useState(lessons[profile.lesson][0].kat),
    [mode, setMode] = useState(0)
  return (
    <>
      <h1>五十音图</h1>
      <p className="lead">平假名和片假名读音相同，写法不同。点字看记法，点喇叭听发音。</p>
      <div className="line">
        <div className="switch">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              className={kat === v ? 'chosen' : ''}
              onClick={() => {
                stop()
                setKat(v)
              }}
            >
              {getScript(v)}
            </button>
          ))}
        </div>
        <div className="tabs">
          {['清音与拨音', '浊音与半浊音', '拗音'].map((s, i) => (
            <button
              className={mode === i ? 'selected' : ''}
              key={i}
              onClick={() => {
                stop()
                setMode(i)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <p className="note">
        {
          [
            '先从左到右学习五个元音。最后一行还包括单独占一拍的拨音。',
            '右上角的两点表示浊音，小圈表示半浊音。',
            '大字和右下方的小字合起来读，两个符号只占一拍。',
          ][mode]
        }
      </p>
      {lessons.map((list, i) => {
        const c = list[0]
        if (c.kat !== kat || (c.row < 10 ? 0 : c.row < 15 ? 1 : 2) !== mode) return null
        return (
          <div className="chart" key={i}>
            <button className="link" onClick={() => start(levels[0], 0, i)}>
              学习本行
              <ChevronRight size={15} />
            </button>
            <KanaCards list={list} compact />
            <PlayAll list={list} />
          </div>
        )
      })}
    </>
  )
}
export function Entry({ c }) {
  const { detail } = useApp()
  return (
    <div className="entry">
      <button onClick={() => detail(c)}>
        <strong lang="ja">{c.pattern || c.j}</strong>
        <small>{c.kind < 2 ? c.sound : c.ro}</small>
        <span>
          {c.sceneName && <small className="scene-source">{c.sceneName}</small>}
          {c.zh || c.hint}
        </span>
      </button>
      <Listen c={c} />
      <Favorite c={c} />
    </div>
  )
}
function Library({ initial }) {
  const { profile, open } = useApp()
  const [tab, setTab] = useState(initial),
    [text, setText] = useState(''),
    [count, setCount] = useState(30)
  const level = tab > 3 ? levels[tab - 3] : undefined
  const pending = useLevels(tab === 3 ? savedLevels(profile.saved) : [level])
  const pool =
    tab < 3
      ? [words, dailySentences, businessSentences][tab]
      : tab === 3
        ? profile.saved.map((id) => items[id]).filter(Boolean)
        : groups[level]?.[0] || []
  const list = pool.filter((c) =>
    [c.j, c.zh, c.ro, c.sound, c.pattern, c.sceneName]
      .join(' ')
      .toLowerCase()
      .includes(text.trim().toLowerCase()),
  )
  return (
    <>
      <h1>词句本</h1>
      <p className="lead">查找单词和常用句，点收藏图标加入自己的练习清单。</p>
      <div className="tabs">
        {['入门单词', '常用句', 'IT 商务', '我的收藏', ...levels.slice(1)].map((t, i) => (
          <button
            key={t}
            className={tab === i ? 'selected' : ''}
            onClick={() => {
              setTab(i)
              setText('')
              setCount(30)
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {pending || (
        <>
          <div className="line">
            <label className="search">
              <Search size={18} />
              <input
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setCount(30)
                }}
                placeholder={tab === 2 ? '搜索场景、日语、中文或罗马音' : '搜索日语、中文或罗马音'}
              />
            </label>
            {list.length > 0 && (
              <button
                className="btn small primary"
                onClick={() => open('practice', { list: shuffle(list).slice(0, 10) })}
              >
                <Headphones size={16} />
                随机练习
              </button>
            )}
          </div>
          <p className="muted">
            {list.length
              ? '共 ' + list.length + ' 条'
              : tab === 3 && !text
                ? '还没有收藏。点词句旁的书签即可保存。'
                : '没有匹配的词句，试试其他关键词。'}
          </p>
          <div className="list">
            {list.slice(0, count).map((c) => (
              <Entry key={idOf(c)} c={c} />
            ))}
          </div>
          {count < list.length && (
            <button className="btn light fill" onClick={() => setCount(count + 50)}>
              加载更多
            </button>
          )}
        </>
      )}
    </>
  )
}
function savedLevels(ids) {
  return levels.slice(1).filter((level) => ids.some((id) => id.startsWith(level)))
}
function Review() {
  const { profile: p, open } = useApp()
  const [tab, setTab] = useState(0)
  const pending = useLevels(savedLevels(Object.keys(p.memory)))
  if (pending) return pending
  const due = dueNow(p.memory)
  const all = Object.keys(p.memory)
    .filter((k) => items[k])
    .sort((a, b) => p.memory[a].due - p.memory[b].due)
  const list = [
    due,
    all.filter((k) => !p.memory[k].stage).map((k) => items[k]),
    all.map((k) => items[k]),
  ][tab]
  const practice = list.length ? list.slice(0, 10) : lessons[p.lesson]
  return (
    <>
      <h1>复习中心</h1>
      <p className="lead">先回想，再听音核对。答错的内容 10 分钟后重练，答对后逐渐延长间隔。</p>
      <div className="tabs">
        {['到期复习', '错题强化', '全部记录'].map((s, i) => (
          <button key={s} className={tab === i ? 'selected' : ''} onClick={() => setTab(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="note line">
        <span>
          {list.length
            ? '本轮练习 ' + practice.length + ' 项，共 ' + list.length + ' 项'
            : tab === 1
              ? '目前没有待巩固的错题。'
              : tab === 0
                ? '今天暂时没有到期内容。'
                : '完成练习后，记录会出现在这里。'}
        </span>
        <button className="btn primary small" onClick={() => open('practice', { list: practice })}>
          {list.length ? '开始复习' : '练一组假名'}
          <ArrowRight size={16} />
        </button>
      </div>
      {all.length > 0 && (
        <p className="muted">最早复习时间　{new Date(p.memory[all[0]].due).toLocaleString('zh-CN')}</p>
      )}
      <div className="list">
        {list.map((c) => (
          <Entry key={idOf(c)} c={c} />
        ))}
      </div>
    </>
  )
}
createRoot(document.getElementById('root')).render(
  <Accounts>{(account) => <App key={account.user?.id || 'guest'} account={account} />}</Accounts>,
)
