import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { prefersReducedMotion } from '../hooks/useMotion'

// Light / dark mode via Bootstrap 5.3's data-bs-theme attribute on <html>.
// index.html applies the saved theme before React loads, so there's no flash.
const THEME_KEY = 'roomease.theme'
const ThemeContext = createContext(null)

function initialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage unavailable: fall back to the system setting.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let latestReveal = null

function revealTheme(next, x, y, apply) {
  const root = document.documentElement
  // While this is set, the stylesheet keeps everything in one picture and lets the circle do the work.
  root.dataset.themeSwitching = ''
  const transition = document.startViewTransition(() => {
    apply()
    root.setAttribute('data-bs-theme', next)
  })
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
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme)
  }, [theme])

  // Pass the click event and the new theme grows out of the button as a circle (the browser's View
  // Transitions API: it keeps a picture of the old look and the new one, and we only grow a circle
  // over the first). Without that API, or with reduced motion, the theme simply switches.
  const toggleTheme = useCallback(
    (event) => {
      const next = theme === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(THEME_KEY, next)
      } catch {
        // Not saved; the choice lasts for this visit.
      }
      const button = event?.currentTarget
      if (!button?.getBoundingClientRect || !document.startViewTransition || prefersReducedMotion()) {
        setTheme(next)
        return
      }
      const box = button.getBoundingClientRect()
      revealTheme(next, box.left + box.width / 2, box.top + box.height / 2, () => flushSync(() => setTheme(next)))
    },
    [theme],
  )

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
