import { useEffect, useRef, useState } from 'react'
import { useViewTransitionState } from 'react-router-dom'

// Motion that is driven from JavaScript (count-up, parallax, smooth scroll to top) checks this
// first. CSS-only motion is handled by the prefers-reduced-motion rules in index.css and site.css.
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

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

const REVEAL = '.reveal, .reveal-stagger'

// Fades `.reveal` blocks (and the children of `.reveal-stagger`) in as they scroll into view, once.
// Watches the whole layout, so pages that load their content later (lazy routes, listings fetched
// from the API) are picked up as they appear. Blocks already on screen, or already scrolled past
// (the browser restored a lower scroll position), show at once.
export function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const show = (el) => el.classList.add('is-in')
    const seen = new WeakSet()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
            show(entry.target)
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
    )

    const watch = (el) => {
      if (seen.has(el) || el.classList.contains('is-in')) return
      seen.add(el)
      const { top, bottom } = el.getBoundingClientRect()
      if (bottom < 0 || top < window.innerHeight * 0.92) show(el)
      else io.observe(el)
    }
    const scan = (node) => {
      if (node.matches(REVEAL)) watch(node)
      node.querySelectorAll(REVEAL).forEach(watch)
    }

    // A MutationObserver callback runs before the browser paints, so blocks that start on screen
    // never flash their hidden state.
    const mo = new MutationObserver((records) => {
      for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) scan(node)
    })
    mo.observe(root, { childList: true, subtree: true })
    scan(root)
    return () => {
      mo.disconnect()
      io.disconnect()
    }
  }, [rootRef])
}

// Slides a banner's photo down slowly as the page scrolls up, so it trails the text. Sets --shift
// on the banner; the stylesheet turns that into a transform. Only runs while the banner is on screen.
export function useBannerParallax() {
  const ref = useRef(null)
  useEffect(() => {
    const banner = ref.current
    if (!banner || prefersReducedMotion()) return undefined
    let frame = 0
    let height = banner.offsetHeight
    const update = () => {
      frame = 0
      if (window.scrollY > height) return
      banner.style.setProperty('--shift', `${(window.scrollY * 0.2).toFixed(1)}px`)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      height = banner.offsetHeight
      onScroll()
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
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
  return useViewTransitionState(roomPath) ? { viewTransitionName: 'room-photo' } : undefined
}
