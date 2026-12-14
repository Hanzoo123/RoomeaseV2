import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { newId } from '../data/storage'
import { exitMs, prefersReducedMotion } from '../hooks/useMotion'
import DrawCheck from '../components/ui/DrawCheck'

// Short confirmation messages using React toasts, shown top-right and auto-dismissed.
const ToastContext = createContext(null)
// How long a toast stays: errors longer, since they usually need reading twice.
const DURATION = { success: 3500, info: 3500, error: 6000 }

const TONES = {
  success: { icon: CircleCheck, className: 'tw:text-success' },
  error: { icon: CircleAlert, className: 'tw:text-danger' },
  info: { icon: Info, className: 'tw:text-action' },
}

// One toast. It dismisses itself when its time is up; a thin bar along the bottom shows how much is
// left. While `paused` (the pointer or keyboard focus is anywhere in the stack) both the timer and
// the bar stop, and they carry on from where they stopped.
function ToastItem({ id, message, tone, paused, leaving, onDismiss }) {
  const duration = DURATION[tone] ?? DURATION.info
  const remaining = useRef(duration)
  const { icon: Icon, className } = TONES[tone] ?? TONES.info

  useEffect(() => {
    if (paused || leaving) return undefined
    const startedAt = performance.now()
    const timer = setTimeout(() => onDismiss(id), remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= performance.now() - startedAt
    }
  }, [paused, leaving, id, onDismiss])

  return (
    <div
      className="ui-toast show toast-enter tw:border-0 tw:shadow"
      data-leaving={leaving || undefined}
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
    >
      <div className="tw:flex tw:items-start">
        <div className="ui-toast-body tw:flex tw:items-start tw:gap-2 ui-small">
          {tone === 'success' ? <DrawCheck ring size={18} className={`tw:shrink-0 ${className}`} /> : <Icon size={18} className={`tw:shrink-0 ${className}`} aria-hidden="true" />}
          <span>{message}</span>
        </div>
        <button type="button" className="ui-dismiss tw:me-2 tw:mt-2 tw:shrink-0" onClick={() => onDismiss(id)} aria-label="Close" />
      </div>
      <span className={`toast-progress ${className}`} style={{ '--toast-ms': `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }} aria-hidden="true" />
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  // The whole stack waits while it is being read, so toasts above the one under the pointer can't
  // expire and slide it away from the cursor.
  const [holding, setHolding] = useState(false)

  // A dismissed toast fades out first (flagged `leaving`), then is removed.
  const dismiss = useCallback((id) => {
    const remove = () => setToasts((current) => current.filter((item) => item.id !== id))
    if (prefersReducedMotion()) return remove()
    setToasts((current) => current.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
    setTimeout(remove, exitMs())
  }, [])

  const toast = useCallback(
    (message, tone = 'success') => {
      const id = newId('t')
      setToasts((current) => [...current.slice(-2), { id, message, tone }])
    },
    [],
  )

  // DataContext dispatches this when localStorage refuses a save (usually too many photos).
  useEffect(() => {
    const onStorageFull = () => toast('Browser storage is full, so your last change wasn’t saved. Try removing some photos.', 'error')
    window.addEventListener('roomease:storage-full', onStorageFull)
    return () => window.removeEventListener('roomease:storage-full', onStorageFull)
  }, [toast])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        className="ui-toasts tw:fixed toast-stack tw:p-4"
        onMouseEnter={() => setHolding(true)}
        onMouseLeave={() => setHolding(false)}
        onFocus={() => setHolding(true)}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHolding(false)}
      >
        {toasts.map(({ id, message, tone, leaving }) => (
          <ToastItem key={id} id={id} message={message} tone={tone} paused={holding} leaving={leaving} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
