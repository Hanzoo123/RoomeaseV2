import { useEffect, useRef, useState } from 'react'
import { useLocation, useViewTransitionState } from 'react-router-dom'
import { easeMouseWheel } from './smoothWheel'

// Motion that is driven from JavaScript (count-up, parallax, smooth scroll to top) checks this
// first. CSS-only motion is handled by the prefers-reduced-motion rules in index.css and site.css.
export const prefersReducedMotion = () => typeof window !== 'undefined' && (document.documentElement.dataset.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)

// True once the page has scrolled further than `offset` pixels. Updates at most once a frame, and
// React skips the re-render while the answer stays the same.
export function useScrolledPast(offset) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      setPast(window.scrollY > offset)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [offset])
  return past
}

// A route change must cancel any remaining momentum before restoring the next page.
export function useSmoothWheel(rootRef) {
  const { key } = useLocation()
  useEffect(() => easeMouseWheel(rootRef.current), [rootRef, key])
}

const REVEAL = '.reveal, .reveal-stagger > *'

// Observe each item separately so mobile stacks and long result grids appear a row at a time.
// Content stays fully readable if the observer is unavailable, on initial paint and on Back.
export function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) return

    const seen = new WeakSet()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
        if (!isIntersecting && boundingClientRect.bottom >= 0) continue
        observer.unobserve(target)
        // Skip items already high in the viewport after a jump or restored position.
        if (isIntersecting && rootBounds && boundingClientRect.top > rootBounds.height * .65 && !prefersReducedMotion()) {
          target.classList.add('is-in')
        }
      }
    })

    const watch = (el) => {
      if (seen.has(el)) return
      seen.add(el)
      if (el.getBoundingClientRect().top >= window.innerHeight) observer.observe(el)
    }
    const scan = (node) => {
      if (node.matches(REVEAL)) watch(node)
      node.querySelectorAll(REVEAL).forEach(watch)
    }

    // Lazy routes and API responses can insert or remove cards after the first paint.
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.removedNodes) {
          if (node.nodeType === 1 && !node.isConnected) {
            observer.unobserve(node)
            node.querySelectorAll(REVEAL).forEach((el) => observer.unobserve(el))
          }
        }
        for (const node of record.addedNodes) if (node.nodeType === 1) scan(node)
      }
    })
    mutations.observe(root, { childList: true, subtree: true })
    scan(root)
    return () => {
      mutations.disconnect()
      observer.disconnect()
    }
  }, [rootRef])
}

// Slides a banner's photo down slowly as the page scrolls up, so it trails the text. Sets --shift
// on the banner; the stylesheet turns that into a transform. Only runs while the banner is on screen.
export function useBannerParallax() {
  const ref = useRef(null)
  useEffect(() => {
    const banner = ref.current
    if (!banner) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let height = banner.offsetHeight
    const update = () => {
      frame = 0
      if (prefersReducedMotion() || window.scrollY > height) return
      banner.style.setProperty('--shift', `${(Math.max(0, window.scrollY) * 0.16).toFixed(1)}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      height = banner.offsetHeight
      onScroll()
    }
    function syncPreference() {
      window.removeEventListener('scroll', onScroll)
      if (reduced.matches) banner.style.removeProperty('--shift')
      else {
        update()
        window.addEventListener('scroll', onScroll, { passive: true })
      }
    }
    syncPreference()
    reduced.addEventListener('change', syncPreference)
    window.addEventListener('resize', onResize)
    return () => {
      reduced.removeEventListener('change', syncPreference)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}

// A room's photo can fly from its card to the details page. During a page change to `roomPath` (a
// link with `viewTransition`), the card's photo and the details page's main photo both get the same
// view-transition-name, so the browser morphs one into the other. Spread the result into `style`.
export function useRoomPhotoTransition(roomPath) {
  return useViewTransitionState(roomPath) && !prefersReducedMotion() ? { viewTransitionName: 'room-photo' } : undefined
}

// How long an overlay takes to leave: --exit-ms in index.css, so the wait here and the exit
// animations there can't drift apart.
export const exitMs = () => {
  // The build may write 180ms as .18s, so read the unit too.
  const value = getComputedStyle(document.documentElement).getPropertyValue('--exit-ms').trim()
  const number = parseFloat(value)
  if (!number) return 180
  return value.endsWith('ms') ? number : number * 1000
}

// For something that is shown while `value` is set (a dialog, a drawer, a menu). When `value` is
// cleared it hands back the last one for a moment longer, with `leaving` true, so it can play its
// exit animation instead of vanishing. Use it as `const [shown, leaving] = useLingering(value)`,
// render `shown`, and pass `leaving` on as data-leaving. With reduced motion there is no wait.
export function useLingering(value) {
  const [held, setHeld] = useState(value || null)
  if (value && value !== held) setHeld(value)
  else if (!value && held && prefersReducedMotion()) setHeld(null)

  useEffect(() => {
    if (value || !held) return undefined
    const timer = setTimeout(() => setHeld(null), exitMs())
    return () => clearTimeout(timer)
  }, [value, held])

  return [value || held || null, !value && Boolean(held)]
}

// True once the element has come into view (and stays true). Pass the result of the callback ref to
// the element to watch. Without IntersectionObserver, or with reduced motion, it is true at once.
export function useInView({ margin = '0px 0px -12% 0px', threshold = 0.2 } = {}) {
  const [node, setNode] = useState(null)
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined' || prefersReducedMotion())

  useEffect(() => {
    if (inView || !node) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin: margin, threshold },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [node, inView, margin, threshold])

  return [setNode, inView]
}
