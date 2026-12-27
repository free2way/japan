import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Eye, EyeOff, LogOut } from 'lucide-react'
import { storageKey, profileKey } from './profile.js'

const signal = 'hiyori.auth.changed'
async function request(action, body) {
  const response = await fetch('/api/auth/' + action, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json', 'X-Hiyori': '1' } : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error('账号服务暂时不可用，请稍后再试。')
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || '请求失败，请稍后重试。')
  return data.user
}

export function Accounts({ children }) {
  const [user, setUser] = useState(undefined)
  const [notice, setNotice] = useState('')
  const revision = useRef(0)
  const busy = useRef(false)
  useEffect(() => {
    async function refresh() {
      if (busy.current) return
      const n = ++revision.current
      try {
        const next = await request('session')
        if (n === revision.current) setUser(next)
      } catch {
        if (n === revision.current) setUser((current) => (current === undefined ? null : current))
      }
    }
    const onStorage = (e) => {
      if (e.key === signal) refresh()
    }
    refresh()
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', refresh)
    const timer = setInterval(refresh, 60000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  async function change(action, body, copy) {
    if (busy.current) throw new Error('正在处理上一次请求。')
    busy.current = true
    revision.current++
    try {
      const next = await request(action, body)
      let message =
        action === 'register' ? '注册成功，已登录' : next ? '已登录' : '已退出，已切换到游客进度'
      try {
        if (copy && action === 'register') {
          const guest = localStorage.getItem(storageKey)
          if (guest) localStorage.setItem(profileKey(next.id), guest)
        }
        localStorage.setItem(signal, String(Date.now()))
      } catch {
        message += '。浏览器存储不可用，无法保存本机进度。'
      }
      setNotice(message)
      setUser(next)
    } finally {
      busy.current = false
    }
  }
  if (user === undefined)
    return (
      <main className="wrap">
        <p className="muted" role="status">
          正在打开日和日语…
        </p>
      </main>
    )
  return children({ user, change, notice, clearNotice: () => setNotice('') })
}

function errorText(error) {
  return error.name === 'Error' ? error.message : '无法连接账号服务，请检查网络后重试。'
}
export function Identity({ account, open }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const { user, change } = account
  async function logout() {
    setPending(true)
    try {
      await change('logout', {})
    } catch (e) {
      setError(errorText(e))
      setPending(false)
    }
  }
  return (
    <>
      <div className="identity">
        <img src="/cat.svg" alt="" width="42" height="42" />
        <div>
          <strong>{user?.name || '游客'}</strong>
          <small>{user ? '当前账号的本机进度' : '注册后可单独保存本机进度'}</small>
        </div>
        {user ? (
          <button className="link" disabled={pending} onClick={logout}>
            <LogOut size={16} />
            退出登录
          </button>
        ) : (
          <button className="btn small primary" onClick={() => open('auth')}>
            登录 / 注册
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="red">
          {error}
        </p>
      )}
    </>
  )
}

export function AuthForm({ account, profile, register = false }) {
  const [creating, setCreating] = useState(register)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [visible, show] = useState(false)
  const [name, setName] = useState('')
  const hasProgress =
    profile.saved.length ||
    profile.done.length ||
    profile.days.length ||
    Object.keys(profile.drafts).length
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (creating && form.get('confirm') !== password) {
      setError('两次输入的密码不一致。')
      return
    }
    setError('')
    setPending(true)
    try {
      await account.change(creating ? 'register' : 'login', { name, password }, form.has('copy'))
    } catch (e) {
      setError(errorText(e))
      setPending(false)
    }
  }
  return (
    <div className="auth">
      <h2>{creating ? '注册账号' : '登录日和日语'}</h2>
      <p className="muted">学习进度按账号保存在当前浏览器，不跨设备同步。</p>
      <form key={String(creating)} onSubmit={submit}>
        <label>
          用户名
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            placeholder="3–24 个中英文字、数字、_ 或 -"
          />
        </label>
        <label htmlFor="auth-password">密码</label>
        <div className="password">
          <input
            id="auth-password"
            name="password"
            type={visible ? 'text' : 'password'}
            required
            autoComplete={creating ? 'new-password' : 'current-password'}
            placeholder="8–128 个字符"
          />
          <button
            type="button"
            className="icon"
            aria-label={visible ? '隐藏密码' : '显示密码'}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {creating && (
          <label>
            确认密码
            <input
              name="confirm"
              autoComplete="new-password"
              required
              type={visible ? 'text' : 'password'}
              placeholder="再次输入密码"
            />
          </label>
        )}
        {creating && !!hasProgress && (
          <label className="copy-progress">
            <input name="copy" type="checkbox" />
            复制此浏览器的游客进度，保留原记录
          </label>
        )}
        {error && (
          <p className="red" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary fill" disabled={pending}>
          {pending ? '请稍候…' : creating ? '注册并登录' : '登录'}
          <ArrowRight size={17} />
        </button>
      </form>
      <button
        className="link auth-switch"
        disabled={pending}
        onClick={() => {
          setCreating(!creating)
          setError('')
          show(false)
        }}
      >
        {creating ? '已有账号，去登录' : '还没有账号？立即注册'}
      </button>
    </div>
  )
}
