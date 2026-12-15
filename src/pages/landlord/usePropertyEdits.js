import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router-dom'

// A section jump stays inside the current editor. Successful saves bypass the discard prompt.
export default function usePropertyEdits(dirty) {
  const saved = useRef(false)
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname && nextLocation.pathname.startsWith('/landlord'))
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Discard your unsaved changes and leave this page?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => {
      if (saved.current) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return () => { saved.current = true }
}

export function focusPropertyError() {
  requestAnimationFrame(() => {
    const first = document.querySelector('.property-workspace form .ui-invalid, .property-workspace form .ui-field-error')
    first?.scrollIntoView({ block: 'center' })
    first?.focus({ preventScroll: true })
  })
}
