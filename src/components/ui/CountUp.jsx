import { useEffect, useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../hooks/useMotion'

// A number that counts up from 0 the first time it scrolls into view. A value that isn't a number
// yet (a dash while listings load) is shown as it is, and counts up once it arrives. The digits are
// written straight into the DOM, so counting doesn't re-render anything; screen readers get the
// final value from the visually hidden copy. `duration` is in milliseconds.
export function CountUp({ value, format = (amount) => amount.toLocaleString(), duration = 1100 }) {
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
      const t = Math.min(1, (now - start) / duration)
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
