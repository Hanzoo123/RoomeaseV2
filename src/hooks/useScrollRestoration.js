import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { prefersReducedMotion } from './useMotion'

// Back and Forward should land where you were, not at the top. The browser can't do this alone
// here: listings and dashboards fill in after the page has rendered, so the page is still too short
// to scroll down to when the browser tries. So scrolling is handled here instead.
if (typeof history !== 'undefined' && 'scrollRestoration' in history) history.scrollRestoration = 'manual'

const STORE = 'roomease.scroll'
const MAX_ENTRIES = 60

function load() {
  try {
    return new Map(Object.entries(JSON.parse(sessionStorage.getItem(STORE) ?? '{}')))
  } catch {
    return new Map()
  }
}

// History entry key -> how far down it was scrolled. Kept for the tab's lifetime (also across a reload).
const positions = load()
// React Router reuses "default" for fresh document visits. A direct visit in this tab
// mustn't inherit another URL's position, but reload and history traversal should.
if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') positions.delete('default')

function persist() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(Object.fromEntries([...positions].slice(-MAX_ENTRIES))))
  } catch {
    // Storage can be blocked; positions then only live until the page is closed.
  }
}

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight

// Keep trying to reach a position for up to two seconds, since the page may still be loading and
// growing. `target()` returns the wanted scroll offset, or null while it can't be known yet.
// Stops early once the page has held the position for half a second, or as soon as the visitor
// scrolls themselves (`onSettled` runs then, and when the position is reached). Returns a function
// that abandons the attempt without calling `onSettled`.
function seek(target, onSettled) {
  const started = performance.now()
  let frame = 0
  let heldSince = 0
  const cancel = () => {
    cancelAnimationFrame(frame)
    for (const type of INTERRUPTS) window.removeEventListener(type, stop)
  }
  const stop = () => {
    cancel()
    onSettled()
  }
  const step = (now) => {
    const wanted = target()
    if (wanted !== null) {
      const y = Math.min(wanted, maxScroll())
      if (Math.abs(window.scrollY - y) > 1) {
        window.scrollTo({ top: y, behavior: 'instant' })
        heldSince = 0
      } else if (wanted <= maxScroll() + 1) {
        heldSince ||= now
        if (now - heldSince > 500) return stop()
      }
    }
    if (now - started > 2000) return stop()
    frame = requestAnimationFrame(step)
  }
  const INTERRUPTS = ['wheel', 'touchstart', 'keydown', 'pointerdown']
  for (const type of INTERRUPTS) window.addEventListener(type, stop, { passive: true, once: true })
  frame = requestAnimationFrame(step)
  return cancel
}

// Call once in each layout that owns the page scroll (public site and both dashboards):
//   new page (link click)   -> top of the page, or the #section the link points to
//   Back / Forward          -> where that page was left
//   same page, new filters  -> stay put
export function useScrollRestoration() {
  const { key, pathname, hash, state } = useLocation()
  const navigationType = useNavigationType()
  const entry = useRef(key)
  const previousPath = useRef(null)
  const seeking = useRef(null)

  // Remember the position of whichever page is showing. Nothing is saved while a restore is under
  // way, because the page is still too short and the browser would record a smaller number.
  useEffect(() => {
    const onScroll = () => {
      if (!seeking.current) positions.set(entry.current, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', persist)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', persist)
      persist()
    }
  }, [])

  const abandon = () => {
    seeking.current?.()
    seeking.current = null
  }

  // Layout effect, so a page change has its new scroll position before the browser paints (or before
  // a view transition takes its picture of the new page).
  useLayoutEffect(() => {
    entry.current = key
    abandon()
    const samePage = previousPath.current === pathname
    previousPath.current = pathname
    const done = () => {
      seeking.current = null
      positions.set(key, window.scrollY)
    }

    // Explicit search submissions can request a section without adding a hash
    // or replaying the scroll on Back, reload, or unrelated filter changes.
    const section = navigationType === 'REPLACE' && state?.scrollToId
      ? document.getElementById(state.scrollToId)
      : null
    if (section) {
      section.focus({ preventScroll: true })
      section.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth' })
      return
    }

    const restoreKey = navigationType === 'POP' ? key : state?.restoreScrollKey
    if (hash && !positions.has(restoreKey)) {
      const id = decodeURIComponent(hash.slice(1))
      const smooth = samePage && navigationType === 'PUSH' && !prefersReducedMotion()
      // Wait for the section to exist: its page may still be loading.
      const found = () => document.getElementById(id)
      if (smooth && found()) {
        found().scrollIntoView({ behavior: 'smooth' })
        return
      }
      seeking.current = seek(() => {
        const target = found()
        if (!target) return null
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
        return target.getBoundingClientRect().top + window.scrollY - margin
      }, done)
    } else if (positions.has(restoreKey)) {
      const wanted = positions.get(restoreKey)
      if (wanted > 0) seeking.current = seek(() => wanted, done)
      else window.scrollTo({ top: 0, behavior: 'instant' })
    } else if (navigationType === 'REPLACE' || (samePage && navigationType === 'PUSH')) {
      // Same page, just different filters or search: don't move.
      positions.set(key, window.scrollY)
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      positions.set(key, 0)
    }
    return abandon
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}
