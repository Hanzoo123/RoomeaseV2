import { useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../hooks/useMotion'

// Pixel-mode wheel notches commonly arrive in 100px or 120px steps. Preserve native
// momentum for precise gestures and for devices whose wheel input is ambiguous.
function isWheelNotch(event) {
  const delta = Math.abs(event.deltaY)
  return event.deltaMode === 1 || (event.deltaMode === 0 && delta >= 100 && (delta % 100 === 0 || delta % 120 === 0))
}

function easeMouseWheel(page) {
  const skip = 'input, select, textarea, [contenteditable], dialog, [role="dialog"], .leaflet-container, .room-details-booking-card'
  let frame = 0
  let target = 0
  let writtenY = 0
  let lastFrameTime = 0
  const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
    lastFrameTime = 0
  }

  function step(now) {
    // Native scrolls, including section links and scroll restoration, take over immediately.
    if (Math.abs(window.scrollY - writtenY) > 1 || prefersReducedMotion()) return stop()
    target = Math.min(target, maxY())
    const remaining = target - window.scrollY
    const elapsed = lastFrameTime ? now - lastFrameTime : 16.7
    const fraction = 1 - Math.exp(-elapsed / 70)
    const done = Math.abs(remaining) < 3
    const distance = Math.sign(remaining) * Math.max(1, Math.round(Math.abs(remaining) * fraction))
    window.scrollTo({ top: done ? target : window.scrollY + distance, behavior: 'instant' })
    writtenY = window.scrollY
    if (done) stop()
    else {
      lastFrameTime = now
      frame = requestAnimationFrame(step)
    }
  }

  function onWheel(event) {
    if (
      !event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
      Math.abs(event.deltaX) > 0 || !isWheelNotch(event) || prefersReducedMotion() ||
      !(event.target instanceof Element) || event.target.closest(skip) || document.body.classList.contains('modal-open')
    ) {
      stop()
      return
    }

    const y = window.scrollY
    const delta = event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY
    const continuing = frame && Math.abs(y - writtenY) <= 1 && Math.sign(target - y) === Math.sign(delta)
    const end = Math.min(maxY(), Math.max(0, (continuing ? target : y) + delta))
    if (end === y) return stop()

    event.preventDefault()
    target = end
    writtenY = y
    if (!frame) frame = requestAnimationFrame(step)
  }

  page.addEventListener('wheel', onWheel, { passive: false })
  const interrupts = ['keydown', 'pointerdown', 'touchstart']
  interrupts.forEach((type) => window.addEventListener(type, stop, { passive: true }))
  return () => {
    stop()
    page.removeEventListener('wheel', onWheel)
    interrupts.forEach((type) => window.removeEventListener(type, stop))
  }
}

export default function useListingScroll(listingId, sectionLinks) {
  const rootRef = useRef(null)
  const [currentSection, setCurrentSection] = useState(sectionLinks[0].id)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!listingId || !root) return undefined
    const nav = root.querySelector('.room-details-nav')
    const header = root.closest('.listing-site')?.querySelector('.site-header, .topbar')
    const sections = sectionLinks.map(({ id }) => root.querySelector(`#${id}`)).filter(Boolean)
    let frame = 0
    let navBottom = 0

    function highlightSection() {
      frame = 0
      const current = sections.findLast((section) => section.getBoundingClientRect().top <= navBottom + 24)
      setCurrentSection(current?.id ?? sectionLinks[0].id)
    }

    function updateOffsets() {
      const top = header?.offsetHeight ?? 0
      const navHeight = nav.offsetHeight
      navBottom = top + navHeight
      root.style.setProperty('--listing-sticky-top', `${top}px`)
      root.style.setProperty('--listing-nav-height', `${navHeight}px`)
      onScroll()
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(highlightSection)
    }

    updateOffsets()
    const sizing = new ResizeObserver(updateOffsets)
    sizing.observe(nav)
    if (header) sizing.observe(header)
    window.addEventListener('scroll', onScroll, { passive: true })
    const stopWheel = easeMouseWheel(root)

    // Only animate sections that enter from below. Visible content and deep links stay readable.
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        reveal.unobserve(entry.target)
        if (prefersReducedMotion()) continue
        entry.target.animate(
          [{ opacity: 0.68, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
      }
    }, { threshold: 0.08 })
    for (const section of root.querySelectorAll('.room-details-section, .room-details-stat, #reviews')) {
      if (section.getBoundingClientRect().top > window.innerHeight) reveal.observe(section)
    }

    return () => {
      stopWheel()
      cancelAnimationFrame(frame)
      sizing.disconnect()
      reveal.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [listingId, sectionLinks])

  return { rootRef, currentSection }
}
