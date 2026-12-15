// Pixel-mode wheel notches commonly arrive in 100px or 120px steps. Preserve native
// momentum for precise gestures and for devices whose wheel input is ambiguous.
export function wheelDistance(event) {
  if (!event.cancelable || event.defaultPrevented || event.deltaX ||
    event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return 0

  const { deltaMode, deltaY } = event
  if (deltaMode === 1) return deltaY * 40
  if (deltaMode === 0 && (deltaY % 100 === 0 || deltaY % 120 === 0)) return deltaY
  return 0
}

export function easeMouseWheel(page) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const skip = [
    'input', 'select', 'textarea', '[contenteditable]', 'dialog', '[role="dialog"]',
    '.leaflet-container', '.map-list', '.room-details-booking-card', '.site-menu', '.hs-suggestions', '.hs-options',
  ].join(',')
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
    if (Math.abs(window.scrollY - writtenY) > 1 || reduced.matches) return stop()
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
    const delta = wheelDistance(event)
    if (!delta || document.documentElement.dataset.motion === 'reduced' || reduced.matches || !(event.target instanceof Element) ||
      event.target.closest(skip) || document.body.classList.contains('modal-open')) {
      stop()
      return
    }

    const y = window.scrollY
    const continuing = frame && Math.abs(y - writtenY) <= 1 && Math.sign(target - y) === Math.sign(delta)
    const end = Math.min(maxY(), Math.max(0, (continuing ? target : y) + delta))
    if (end === y) return stop()

    event.preventDefault()
    target = end
    writtenY = y
    if (!frame) frame = requestAnimationFrame(step)
  }

  function syncPreference() {
    stop()
    page.removeEventListener('wheel', onWheel)
    if (!reduced.matches) page.addEventListener('wheel', onWheel, { passive: false })
  }
  syncPreference()
  reduced.addEventListener('change', syncPreference)
  const interrupts = ['keydown', 'pointerdown', 'touchstart']
  interrupts.forEach((type) => window.addEventListener(type, stop, { passive: true }))
  return () => {
    stop()
    page.removeEventListener('wheel', onWheel)
    reduced.removeEventListener('change', syncPreference)
    interrupts.forEach((type) => window.removeEventListener(type, stop))
  }
}
