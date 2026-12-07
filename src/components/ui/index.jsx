import { useEffect, useId, useRef } from 'react'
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

// Photo banner at the top of a dashboard (falls back to the illustration when there is no photo).
export function WelcomeBanner({ title, subtitle, art, image }) {
  if (image) {
    return (
      <section className="welcome-hero">
        <img src={image} alt="" />
        <div className="shade" />
        <div className="welcome-body">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </section>
    )
  }
  return (
    <section className="card welcome-banner">
      <div className="welcome-art">{art}</div>
      <div className="welcome-text position-relative px-4 pb-4 pt-1 p-sm-5">
        <h1 className="h3 fw-bold tracking-tight mb-2">{title}</h1>
        <p className="text-body-secondary mb-0">{subtitle}</p>
      </div>
    </section>
  )
}

const AVAILABILITY_STYLES = {
  Available: 'text-bg-success',
  'Limited Slots': 'text-bg-warning',
  Full: 'text-bg-secondary',
}

const APPROVAL_STYLES = {
  Approved: 'text-bg-success',
  Pending: 'text-bg-warning',
  Rejected: 'text-bg-danger',
}

const RESERVATION_STYLES = {
  Pending: 'bg-warning-subtle text-warning-emphasis',
  Approved: 'bg-success-subtle text-success-emphasis',
  Declined: 'bg-danger-subtle text-danger-emphasis',
  Cancelled: 'bg-secondary-subtle text-secondary-emphasis',
}

export function Tag({ children, tone = 'availability', className = '' }) {
  const styles = tone === 'approval' ? APPROVAL_STYLES : AVAILABILITY_STYLES
  return <span className={`badge ${styles[children] ?? 'text-bg-secondary'} ${className}`}>{children}</span>
}

export function StatusPill({ status }) {
  return <span className={`badge rounded-pill px-3 py-2 ${RESERVATION_STYLES[status] ?? 'text-bg-secondary'}`}>{status}</span>
}

// Real photo when the listing has one, otherwise the matching illustration. `style` (for things like
// a view-transition-name) only applies to a photo; the illustrations take no style.
export function ListingImage({ listing, kind, className = '', style }) {
  const cover = listing.photos?.[0] ?? listing.photo
  if (cover) {
    return <img src={cover} alt={listing.name} className={className} style={{ objectFit: 'cover', ...style }} loading="lazy" />
  }
  return kind === 'room' ? (
    <RoomArt variant={listing.art.room} tone={toneOf(listing)} className={className} />
  ) : (
    <HouseArt variant={listing.art.house} tone={toneOf(listing)} className={className} />
  )
}

// Bootstrap modal markup, opened and closed by React state instead of bootstrap.js.
// `leaving` (see useLingering) plays the exit animation; the parent unmounts it afterwards.
export function Modal({ title, onClose, children, footer, leaving = false }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    dialogRef.current?.focus()
    document.body.classList.add('modal-open')
    const onKeyDown = (event) => event.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  return (
    <>
      <div className="modal-backdrop fade show" data-leaving={leaving || undefined} />
      <div
        ref={dialogRef}
        className="modal fade show d-block"
        data-leaving={leaving || undefined}
        inert={leaving}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(event) => event.target === event.currentTarget && onClose()}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 rounded-4 shadow">
            <div className="modal-header">
              <h2 id={titleId} className="modal-title fs-6 fw-semibold">
                {title}
              </h2>
              <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
    </>
  )
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="page-head">
      <div>
        {back}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="card">
      <div className="card-body empty-state d-flex flex-column align-items-center text-center px-4 py-5">
        <span className="icon-tile">
          <Icon size={24} aria-hidden="true" />
        </span>
        <p className="fw-semibold mt-3 mb-1">{title}</p>
        {body && (
          <p className="small text-body-secondary mb-0" style={{ maxWidth: '24rem' }}>
            {body}
          </p>
        )}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}

export function Notice({ tone = 'success', children }) {
  const styles = { success: 'alert-success', error: 'alert-danger', info: 'alert-primary' }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`alert ${styles[tone]} small py-2 px-3 mb-0 ${tone === 'success' ? 'd-flex align-items-start gap-2' : ''}`}>
      {tone === 'success' ? (
        <>
          <DrawCheck ring size={18} className="flex-shrink-0" />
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
  return (
    <div ref={wrap} className="tabs-wrap overflow-x-auto">
      <ul role="tablist" aria-label={label} className="nav nav-pills flex-nowrap gap-1">
        {tabs.map((tab) => {
          const active = value === tab.value
          return (
            <li key={tab.value} className="nav-item">
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(tab.value)}
                className={`nav-link d-flex align-items-center gap-2 text-nowrap ${active ? 'active' : ''}`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`badge rounded-pill ${active ? 'bg-white bg-opacity-25' : 'bg-secondary-subtle text-secondary-emphasis'}`}>{tab.count}</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
