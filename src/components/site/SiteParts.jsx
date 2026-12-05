import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { publicUrl } from '../../config/base'
import { prefersReducedMotion, useBannerParallax } from '../../hooks/useMotion'

// A photo from public/images, e.g. photo('pages/about-header') or photo('room-types/single-room').
export const photo = (name) => publicUrl(`images/${name}.webp`)

// The faint grid of dots the template scatters behind headings and photos.
export function Dots({ className = '', style }) {
  return <span className={`dots ${className}`} style={style} aria-hidden="true" />
}

export function Eyebrow({ children, className = '' }) {
  return <span className={`eyebrow ${className}`}>{children}</span>
}

// Small spaced capitals with an arrow ("See all rooms →").
export function ArrowLink({ to, state, children, className = '', ...rest }) {
  return (
    <Link viewTransition to={to} state={state} className={`arrow-link ${className}`} {...rest}>
      {children}
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  )
}

// A pill button that is a router link. variant: primary | light | outline | ghost.
export function PillLink({ to, state, variant = 'primary', small = false, arrow = false, children, className = '', ...rest }) {
  return (
    <Link viewTransition to={to} state={state} className={`pill pill-${variant} ${small ? 'pill-sm' : ''} ${arrow ? 'has-arrow' : ''} ${className}`} {...rest}>
      {children}
      {arrow && <ArrowRight size={16} aria-hidden="true" />}
    </Link>
  )
}

// Photo banner at the top of an inner page: breadcrumb, serif title with one accent word, lede.
export function PageBanner({ current, title, accent, lede, image, children }) {
  const banner = useBannerParallax()
  return (
    <header ref={banner} className="site-banner">
      {/* The banner photo is what the page paints first, so fetch it ahead of everything else. */}
      {image && <img src={image} alt="" fetchPriority="high" decoding="async" />}
      <div className="shade" />
      <div className="container body">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link viewTransition to="/">Homepage</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="current" aria-current="page">
            {current}
          </span>
        </nav>
        <h1>
          {title}
          {accent && <> <span>{accent}</span></>}
        </h1>
        {lede && <p className="lede">{lede}</p>}
        {children}
      </div>
    </header>
  )
}

// A number that counts up from 0 the first time it scrolls into view. A value that isn't a number
// yet (a dash while listings load) is shown as it is, and counts up once it arrives. The digits are
// written straight into the DOM, so counting doesn't re-render anything; screen readers get the
// final value from the visually hidden copy.
export function CountUp({ value, format = (amount) => amount.toLocaleString() }) {
  const text = useRef(null)
  const shown = useRef(0)
  const visible = useRef(false)
  const frame = useRef(0)
  const latest = useRef({ value, format })
  latest.current = { value, format }

  const write = (amount) => {
    if (text.current) text.current.textContent = latest.current.format(Math.round(amount))
  }
  const run = () => {
    cancelAnimationFrame(frame.current)
    const { value: target } = latest.current
    if (typeof target !== 'number') return
    const from = shown.current
    if (prefersReducedMotion() || from === target) {
      shown.current = target
      write(target)
      return
    }
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1100)
      shown.current = from + (target - from) * (1 - (1 - t) ** 3)
      write(t === 1 ? target : shown.current)
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  // Before the first paint: show 0 (or the dash) until the number is on screen.
  useLayoutEffect(() => {
    if (typeof value !== 'number') {
      cancelAnimationFrame(frame.current)
      shown.current = 0
      if (text.current) text.current.textContent = String(value)
    } else if (visible.current || prefersReducedMotion()) run()
    else write(shown.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  useEffect(() => {
    const el = text.current
    if (prefersReducedMotion()) {
      visible.current = true
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        visible.current = true
        io.disconnect()
        run()
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <span ref={text} aria-hidden="true" />
      <span className="visually-hidden">{typeof value === 'number' ? format(value) : String(value)}</span>
    </>
  )
}
