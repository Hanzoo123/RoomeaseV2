import { useEffect, useRef } from 'react'
import { ArrowUp } from 'lucide-react'
import { prefersReducedMotion, useScrolledPast } from '../../hooks/useMotion'

// A thin line along the top of the screen that fills as the page is read.
export function ScrollProgress() {
  const bar = useRef(null)
  useEffect(() => {
    // Let the compositor drive the progress bar where scroll timelines are supported.
    if (CSS.supports('animation-timeline: scroll(root)') && CSS.supports('animation-duration: auto')) return
    const el = bar.current
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const done = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      el.style.transform = `scaleX(${done})`
      el.style.opacity = done > 0.004 ? '1' : '0'
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Pages grow as photos and listings arrive, which changes how far "all the way down" is.
    const resize = new ResizeObserver(schedule)
    resize.observe(document.body)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      resize.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])
  return <div ref={bar} className="scroll-progress" aria-hidden="true" />
}

// Appears after a screenful of scrolling. `raised` lifts it above the compare tray.
export function BackToTop({ raised }) {
  const show = useScrolledPast(700)
  return (
    <button
      type="button"
      className={`to-top ${show ? 'show' : ''} ${raised ? 'raised' : ''}`}
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' })}
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  )
}
