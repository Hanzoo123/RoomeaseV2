import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { prefersReducedMotion } from '../hooks/useMotion'

import { useData } from './DataContext'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { defaults } from '../config/appearance'

// index.html applies the saved theme before React loads, so there's no flash.
const THEME_KEY = 'roomease.theme'
const ThemeContext = createContext(null)

function guestMode() {
  try {
    const mode = localStorage.getItem(THEME_KEY)
    if (mode === 'dark' || mode === 'light') return mode
  } catch { /* Use the system setting when storage is blocked. */ }
  return 'system'
}

let latestReveal = null

function revealTheme(x, y, apply) {
  const root = document.documentElement
  // While this is set, the stylesheet keeps everything in one picture and lets the circle do the work.
  root.dataset.themeSwitching = ''
  const transition = document.startViewTransition(apply)
  latestReveal = transition
  transition.ready
    .then(() => {
      const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
  transition.finished
    .catch(() => {})
    .finally(() => {
      if (latestReveal !== transition) return
      latestReveal = null
      delete root.dataset.themeSwitching
    })
}

export function ThemeProvider({ children }) {
  const { user } = useAuth()
  const { preferences, setPreferences } = useData()
  const toast = useToast()
  const [guest, setGuest] = useState(guestMode)
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const saved = user ? { ...defaults, ...preferences } : { ...defaults, themeMode: guest }
  const changes = user && draft?.owner === user.id ? draft.values : {}
  const appearance = { ...saved, ...changes }
  const theme = appearance.themeMode === 'system' ? (systemDark ? 'dark' : 'light') : appearance.themeMode

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setSystemDark(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.mode = theme
    root.dataset.motion = appearance.motion
    root.dataset.fontSize = appearance.fontSize
    return () => {
      delete root.dataset.motion
      delete root.dataset.fontSize
    }
  }, [theme, appearance.motion, appearance.fontSize])

  function preview(patch) {
    const values = { ...changes, ...patch }
    for (const key of Object.keys(values)) if (saved[key] === values[key]) delete values[key]
    setDraft({ owner: user.id, values })
  }

  async function saveAppearance(patch = changes, quick = false) {
    if (saving) return
    setSaving(true)
    try {
      const result = await setPreferences(patch)
      if (result.stale) return
      if (!result.ok) {
        toast(result.error || 'Could not save appearance. Please try again.', 'error')
      } else if (!quick) {
        setDraft(null)
        toast('Appearance saved.')
      }
    } finally {
      if (quick) setDraft((current) => {
        if (current?.owner !== user.id) return current
        const values = { ...current.values }
        delete values.themeMode
        return { ...current, values }
      })
      setSaving(false)
    }
  }

  function toggleTheme(event) {
    if (saving) return
    const next = theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      if (user) {
        preview({ themeMode: next })
        saveAppearance({ themeMode: next }, true)
      } else {
        setGuest(next)
        try { localStorage.setItem(THEME_KEY, next) } catch { /* Session only. */ }
      }
    }
    const box = event?.currentTarget?.getBoundingClientRect()
    if (!box || !document.startViewTransition || prefersReducedMotion()) return apply()
    revealTheme(box.left + box.width / 2, box.top + box.height / 2, () => flushSync(apply))
  }

  const value = { theme, toggleTheme, appearance, preview, setDraft, saveAppearance, saving,
    dirty: Object.keys(changes).length > 0 }
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
