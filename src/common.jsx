import { audioURL } from './audio.js'
import { groups } from './levels.js'
import React, { useState, useEffect, useRef, useContext, createContext } from 'react'
import {
  Volume2,
  Bookmark,
  Mic,
  Square,
  AudioLines,
  RotateCcw,
  Play,
  Pause,
  ChevronRight,
  X,
} from 'lucide-react'
import { soundKey } from './course'
import { idOf, loadLevel } from './memory'
export const Context = createContext(null)
export const useApp = () => useContext(Context)
export function useLevels(requested) {
  const key = [...new Set(requested.filter((l) => l && l !== '零基础' && !groups[l]))].sort().join(',')
  const [failed, setFailed] = useState('')
  const [, render] = useState(0)
  useEffect(() => {
    if (!key || failed === key) return
    let live = true
    Promise.all(key.split(',').map(loadLevel))
      .then(() => {
        if (live) render((n) => n + 1)
      })
      .catch(() => {
        if (live) setFailed(key)
      })
    return () => {
      live = false
    }
  }, [key, failed])
  if (!key) return null
  return failed === key ? (
    <div role="alert">
      课程加载失败，请检查网络。{' '}
      <button className="link" onClick={() => setFailed('')}>
        重试
      </button>
    </div>
  ) : (
    <p role="status" className="muted">
      正在加载课程…
    </p>
  )
}

export function usePlayer(rate, notice) {
  const [playing, set] = useState({})
  const control = useRef({ id: 0 })
  useEffect(() => () => stop(), [])
  function stop() {
    const p = control.current
    p.id++
    clearTimeout(p.timer)
    if (p.el) {
      p.el.onended = p.el.onerror = null
      p.el.pause()
    }
    if (p.speech) window.speechSynthesis?.cancel()
    set({})
  }
  function play(item, speed = rate) {
    stop()
    const ctrl = control.current,
      id = ctrl.id
    const list = Array.isArray(item) ? item : [item]
    const el = (ctrl.el ??= new Audio())
    async function run(i) {
      if (id !== ctrl.id) return
      if (i >= list.length) {
        set({})
        return
      }
      const c = list[i],
        key = soundKey(c)
      set({ key, all: list.length > 1, first: list[0] })
      let finished = false
      function end() {
        if (ctrl.id !== id || finished) return
        finished = true
        if (i === list.length - 1) set({})
        else ctrl.timer = setTimeout(() => run(i + 1), 550)
      }
      let failed = false
      function fallback() {
        if (ctrl.id !== id || failed || finished) return
        failed = true
        const error = () => {
          if (ctrl.id === id) {
            stop()
            notice('无法播放，请检查网络或安装日语语音包。')
          }
        }
        if (!window.speechSynthesis) return error()
        const u = new SpeechSynthesisUtterance(c.listen !== undefined ? c.j : key)
        ctrl.speech = u
        u.lang = 'ja-JP'
        u.rate = speed * 0.85
        u.onend = end
        u.onerror = error
        window.speechSynthesis.speak(u)
      }
      let voices
      if (c.level || c.chunk || (c.sound && c.listen === undefined)) {
        try {
          voices = (await import('./voices.json')).default
        } catch {
          fallback()
          return
        }
        if (ctrl.id !== id) return
      }
      el.onended = end
      el.onerror = fallback
      el.src = audioURL(key, voices)
      el.playbackRate = speed
      el.play().catch(fallback)
    }
    run(0)
  }
  return { playing, stop, play }
}
export function Listen({ c, label = '', slow = false, conceal = false }) {
  const { play, playing } = useApp()
  const active = playing.key === soundKey(c)
  return (
    <button
      type="button"
      className={'listen ' + (active ? 'sounding ' : '') + (label ? 'with-label' : '')}
      aria-label={(slow ? '慢速播放' : '播放') + (conceal ? '' : c.j)}
      onClick={() => play(c, slow ? 0.72 : undefined)}
    >
      <Volume2 size={19} />
      {label}
    </button>
  )
}
export function Favorite({ c }) {
  const { profile, update, notify } = useApp()
  const id = idOf(c),
    saved = profile.saved.includes(id)
  return (
    <button
      className={'icon ' + (saved ? 'red' : '')}
      aria-label={(saved ? '取消收藏' : '收藏') + c.j}
      aria-pressed={saved}
      onClick={() => {
        update((p) => ({
          saved: saved ? p.saved.filter((k) => k !== id) : [...new Set([...p.saved, id])],
        }))
        notify(saved ? '已取消收藏' : '已加入「我的收藏」')
      }}
    >
      <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function PlayAll({ list }) {
  const { playing, play, stop } = useApp()
  const active = playing.all && playing.first === list[0]
  return (
    <button className="link" onClick={() => (active ? stop() : play(list))}>
      <span className="circ">
        {active ? <Pause size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
      </span>
      {active ? '停止播放' : '连续播放'}
    </button>
  )
}
export function More({ onClick, children }) {
  return (
    <button className="link" onClick={onClick}>
      {children}
      <ChevronRight size={16} />
    </button>
  )
}
export function Modal({ children, wide = false }) {
  const { close } = useApp()
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      aria-label="学习窗口"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <button aria-label="关闭" className="icon close" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function Recorder() {
  const { stop, notify } = useApp()
  const [mode, setMode] = useState('idle'),
    [url, setUrl] = useState('')
  const ref = useRef({}),
    player = useRef()
  useEffect(() => {
    const handle = ref.current
    return () => {
      handle.dead = true
      clearTimeout(handle.timer)
      handle.cleanup?.()
      if (handle.url) URL.revokeObjectURL(handle.url)
    }
  }, [])
  async function record() {
    const h = ref.current
    if (mode === 'active') {
      h.recorder.stop()
      return
    }
    stop()
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      notify('请在支持录音的浏览器中通过 HTTPS 或本机地址访问。')
      return
    }
    setMode('pending')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      h.cleanup = () => stream.getTracks().forEach((t) => t.stop())
      if (h.dead) {
        h.cleanup()
        return
      }
      const rec = (h.recorder = new MediaRecorder(stream)),
        chunks = []
      rec.ondataavailable = (e) => chunks.push(e.data)
      rec.onstop = () => {
        h.cleanup()
        clearTimeout(h.timer)
        if (h.dead) return
        if (h.url) URL.revokeObjectURL(h.url)
        h.url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))
        setUrl(h.url)
        setMode('idle')
      }
      rec.start()
      setMode('active')
      h.timer = setTimeout(() => {
        if (rec.state === 'recording') rec.stop()
      }, 12000)
    } catch {
      h.cleanup?.()
      if (!h.dead) {
        setMode('idle')
        notify('未能使用麦克风，请允许录音权限，或直接跟读。')
      }
    }
  }
  return (
    <div className="recorder">
      <button
        disabled={mode === 'pending'}
        className={'btn small ' + (mode === 'active' ? 'primary' : 'light')}
        onClick={record}
      >
        {mode === 'active' ? (
          <>
            <Square size={14} fill="currentColor" />
            停止录音
          </>
        ) : (
          <>
            <Mic size={17} />
            {mode === 'pending' ? '等待授权' : url ? '重新录音' : '录音跟读'}
          </>
        )}
      </button>
      {url && mode === 'idle' && (
        <>
          <audio src={url} ref={player} />
          <button
            className="link red"
            onClick={() => {
              stop()
              player.current.currentTime = 0
              player.current.play().catch(() => notify('录音过短，请重新录音。'))
            }}
          >
            <AudioLines size={17} />
            听自己
          </button>
        </>
      )}
    </div>
  )
}
export function Trace({ c }) {
  const ref = useRef()
  const [hide, set] = useState(false)
  const pos = (e) => {
    const b = ref.current.getBoundingClientRect()
    return [((e.clientX - b.left) * 480) / b.width, ((e.clientY - b.top) * 480) / b.height]
  }
  function begin(e) {
    const el = ref.current,
      ctx = el.getContext('2d')
    el.setPointerCapture(e.pointerId)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 15
    ctx.strokeStyle = '#293746'
    ctx.beginPath()
    ctx.moveTo(...pos(e))
  }
  function draw(e) {
    if (!ref.current.hasPointerCapture(e.pointerId)) return
    const ctx = ref.current.getContext('2d')
    ctx.lineTo(...pos(e))
    ctx.stroke()
  }
  return (
    <div className="trace">
      <div className="paper">
        <span lang="ja" style={{ opacity: hide ? 0 : 0.13, fontSize: c.j.length === 2 ? 90 : 154 }}>
          {c.j}
        </span>
        <canvas
          aria-label="用手指或鼠标描写"
          width="480"
          height="480"
          ref={ref}
          onPointerDown={begin}
          onPointerMove={draw}
        />
      </div>
      <div className="inline">
        <button className="link" onClick={() => set(!hide)}>
          {hide ? '显示范字' : '隐藏范字'}
        </button>
        <button className="link" onClick={() => ref.current.getContext('2d').clearRect(0, 0, 480, 480)}>
          <RotateCcw size={15} />
          重写
        </button>
      </div>
    </div>
  )
}
