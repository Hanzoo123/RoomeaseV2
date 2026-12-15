import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// History and breakpoint changes dismiss navigation, even without a link click.
export function useMenuState(hideAt) {
  const { key } = useLocation()
  const [openedAt, setOpenedAt] = useState(null)
  const open = openedAt === key
  const close = useCallback(() => setOpenedAt(null), [])
  if (openedAt && !open) setOpenedAt(null)

  useEffect(() => {
    if (!open || !hideAt) return
    const desktop = window.matchMedia(hideAt)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [open, hideAt, close])

  return { open, close, toggle: () => setOpenedAt(open ? null : key) }
}

// A non-modal disclosure. Leave Tab order intact and only return focus on Escape.
export default function useHeaderMenu(hideAt) {
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const { open, close, toggle } = useMenuState(hideAt)

  useEffect(() => {
    if (!open) return
    const onOutside = ({ target }) => {
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) close()
    }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      close()
      triggerRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  return { open, triggerRef, menuRef, close, toggle }
}
