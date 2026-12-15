import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { CountUp } from './CountUp'
import DrawCheck from './DrawCheck'
import HouseArt from '../illustrations/HouseArt'
import RoomArt from '../illustrations/RoomArt'
import { toneOf } from '../illustrations/tone'

export function SectionHeader({ title, subtitle, actionLabel = 'View All', actionTo, action }) {
  return (
    <div className="section-head">
      {subtitle ? (
        <div>
          <h2>{title}</h2>
          <p className="section-sub">{subtitle}</p>
        </div>
      ) : (
        <h2>{title}</h2>
      )}
      {action ??
        (actionTo && (
          <Link to={actionTo} className="arrow-link">
            {actionLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ))}
    </div>
  )
}

export function StatCard({ icon: Icon, value, label, iconClassName, filled = false }) {
  return (
    <div className="stat-card">
      <span className="stat-icon">
        <Icon size={24} className={iconClassName} fill={filled ? 'currentColor' : 'none'} aria-hidden="true" />
      </span>
      <p className="stat-value">{typeof value === 'number' ? <CountUp value={value} duration={700} /> : value}</p>
      <p className="stat-caption">{label}</p>
    </div>
  )
}

export function WelcomeBanner({ label, tone, title, subtitle, actionLabel, actionTo }) {
  return (
    <section className="ui-panel dashboard-welcome tw:wrap-anywhere">
      <div className="tw:flex-[1_1_22rem]">
        {label && <span className="tone-chip tw:mb-2" data-tone={tone}>{label}</span>}
        <h1 className="ui-page-title tw:mb-2">{title}</h1>
        {subtitle && <p className="tw:text-muted tw:mb-0">{subtitle}</p>}
      </div>
      <Link to={actionTo} className="ui-button ui-button-primary">
        {actionLabel}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  )
}

const AVAILABILITY_STYLES = {
  Available: 'ui-solid-success',
  'Limited Slots': 'ui-solid-warning',
  Full: 'ui-solid-secondary',
}

const APPROVAL_STYLES = {
  Approved: 'ui-solid-success',
  Pending: 'ui-solid-warning',
  Rejected: 'ui-solid-danger',
}

const RESERVATION_STYLES = {
  Pending: 'ui-tint-warning ui-ink-warning',
  Approved: 'ui-tint-success ui-ink-success',
  Declined: 'ui-tint-danger ui-ink-danger',
  Cancelled: 'ui-tint-secondary ui-ink-secondary',
}

export function Tag({ children, tone = 'availability', className = '' }) {
  const styles = tone === 'approval' ? APPROVAL_STYLES : AVAILABILITY_STYLES
  return <span className={`ui-tag ${styles[children] ?? 'ui-solid-secondary'} ${className}`}>{children}</span>
}

export function StatusPill({ status }) {
  return <span className={`ui-tag tw:rounded-full tw:px-4 tw:py-2 ${RESERVATION_STYLES[status] ?? 'ui-solid-secondary'}`}>{status}</span>
}

// Real photo when the listing has one, otherwise the matching illustration. `style` (for things like
// a view-transition-name) only applies to a photo; the illustrations take no style.
export function ListingImage({ listing, kind, className = '', style }) {
  const cover = listing.photos?.[0] ?? listing.photo
  const [failedCover, setFailedCover] = useState(null)
  if (cover && cover !== failedCover) {
    return <img src={cover} onError={() => setFailedCover(cover)} alt={listing.name} className={className} style={{ objectFit: 'cover', ...style }} loading="lazy" />
  }
  return kind === 'room' ? (
    <RoomArt variant={listing.art?.room} tone={toneOf(listing)} className={className} />
  ) : (
    <HouseArt variant={listing.art?.house} tone={toneOf(listing)} className={className} />
  )
}

// React controls dialog focus, scrolling and exit motion.
// `leaving` (see useLingering) plays the exit animation; the parent unmounts it afterwards.
export function Modal({ title, onClose, children, footer, leaving = false }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus({ preventScroll: true })
    document.body.classList.add('modal-open')
    const onKeyDown = (event) => event.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', onKeyDown)
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  return (
    <>
      <div className="ui-dialog-shade fade show" data-leaving={leaving || undefined} />
      <div
        ref={dialogRef}
        className="ui-dialog fade show tw:block"
        data-leaving={leaving || undefined}
        inert={leaving}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return
          const dialog = event.currentTarget
          const controls = [...dialog.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
            .filter((node) => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length)
          const first = controls[0] ?? dialog
          const last = controls.at(-1) ?? dialog
          if (event.shiftKey ? event.target === first || event.target === dialog : event.target === last) {
            event.preventDefault()
            const target = event.shiftKey ? last : first
            target.focus()
          }
        }}
        tabIndex={-1}
        onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      >
        <div className="ui-dialog-frame ui-dialog-center">
          <div className="ui-dialog-panel tw:border-0 tw:rounded-2xl tw:shadow">
            <div className="ui-dialog-header">
              <h2 id={titleId} className="ui-dialog-title tw:text-[1rem] tw:font-semibold">
                {title}
              </h2>
              <button type="button" className="ui-dismiss" onClick={onClose} aria-label="Close" />
            </div>
            <div className="ui-dialog-body">{children}</div>
            {footer && <div className="ui-dialog-actions">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  )
}

export function PageHeader({ title, subtitle, actions, back, eyebrow, icon: Icon }) {
  return (
    <div className="page-head">
      <div>
        {back}
        {eyebrow && <div className="overview-date tw:mb-2">{Icon && <Icon size={14} aria-hidden="true" />}{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="tw:flex tw:flex-wrap tw:gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="ui-panel">
      <div className="ui-panel-body empty-state tw:flex tw:flex-col tw:items-center tw:text-center tw:px-6 tw:py-12">
        <span className="icon-tile">
          <Icon size={24} aria-hidden="true" />
        </span>
        <p className="tw:font-semibold tw:mt-4 tw:mb-1">{title}</p>
        {body && (
          <p className="ui-small tw:text-muted tw:mb-0" style={{ maxWidth: '24rem' }}>
            {body}
          </p>
        )}
        {action && <div className="tw:mt-6">{action}</div>}
      </div>
    </div>
  )
}

export function Notice({ tone = 'success', children }) {
  const styles = { success: 'ui-notice-success', error: 'ui-notice-danger', info: 'ui-notice-primary' }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`ui-notice ${styles[tone]} ui-small tw:py-2 tw:px-4 tw:mb-0 ${tone === 'success' ? 'tw:flex tw:items-start tw:gap-2' : ''}`}>
      {tone === 'success' ? (
        <>
          <DrawCheck ring size={18} className="tw:shrink-0" />
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </div>
  )
}

export function Tabs({ tabs, value, onChange, label }) {
  const wrap = useSlidingIndicator(value)
  function moveFocus(event) {
    const index = tabs.findIndex((tab) => tab.value === value)
    const targets = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }
    const next = targets[event.key]
    if (next === undefined) return
    event.preventDefault()
    wrap.current.querySelectorAll('[role="tab"]')[next].focus()
    onChange(tabs[next].value)
  }
  return (
    <div ref={wrap} className="tabs-wrap tw:overflow-x-auto">
      <ul role="tablist" onKeyDown={moveFocus} aria-label={label} className="ui-tabs ui-tabs-pill tw:flex-nowrap tw:gap-1">
        {tabs.map((tab) => {
          const active = value === tab.value
          return (
            <li key={tab.value} role="presentation" className="ui-tabs-item">
              <button
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onChange(tab.value)}
                className={`ui-tab tw:flex tw:items-center tw:gap-2 tw:whitespace-nowrap ${active ? 'active' : ''}`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`ui-tag tw:rounded-full ${active ? 'tw:bg-white tw:text-accent' : 'ui-tint-secondary ui-ink-secondary'}`}>{tab.count}</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
