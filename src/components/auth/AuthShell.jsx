import { useRef, useState } from 'react'
import { useSmoothWheel } from '../../hooks/useMotion'
import { Link } from 'react-router-dom'
import { Building2, Check, Eye, EyeOff, Search } from 'lucide-react'
import { ThemeToggle } from '../ui/feedback'
import { ROLE_META } from '../../config/navigation'
import { useSlidingIndicator } from '../../hooks/useSlidingIndicator'
import { photo } from '../site/SiteParts'
import Logo from '../ui/Logo'

const YEAR = new Date().getFullYear()

const ROLES = {
  boarder: { label: 'Boarder', icon: Search },
  landlord: { label: 'Landlord', icon: Building2 },
}

const PANEL_COPY = {
  boarder: {
    heading: 'Find a room in',
    accent: 'Baybay City',
    body: 'Compare rent and open beds near VSU and around town.',
    points: ['Save houses to your favorites', 'Ask landlords about costs and house rules', 'Send and track room requests'],
  },
  landlord: {
    heading: 'Manage your',
    accent: 'boarding houses',
    body: 'List rooms, keep availability up to date and respond to reservation requests from boarders.',
    points: ['Submit listings for review', 'Update open beds and monthly rent', 'Approve or decline reservation requests'],
  },
}

// A photo for each role's side panel.
const PANEL_PHOTO = { boarder: 'pages/about-cta', landlord: 'pages/contact-header' }

// Split-screen frame shared by the sign-in and sign-up pages. Colors follow the selected role.
export default function AuthShell({ role, children }) {
  const copy = PANEL_COPY[role]
  const layout = useRef(null)
  useSmoothWheel(layout)
  return (
    <div ref={layout} data-theme={role} className="ui-fluid site auth-site">
      <div className="ui-grid tw:min-h-screen">
        <aside className="tw:lg:w-1/2 tw:hidden tw:lg:block auth-panel">
          <img key={role} src={photo(PANEL_PHOTO[role])} alt="" />
          <div className="shade" />
          <div className="inner">
            <Link to="/" className="site-logo" aria-label="RoomEase home">
              <Logo tone="light" />
            </Link>
            <div key={role} className="auth-intro" style={{ maxWidth: '32rem' }}>
              <span className="eyebrow">{ROLE_META[role].tagline}</span>
              <h1>{copy.heading} <em>{copy.accent}</em></h1>
              <p className="auth-lede">{copy.body}</p>
              <ul className="auth-points">
                {copy.points.map((point) => (
                  <li key={point}>
                    <span className="tick">
                      <Check size={14} aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <p className="auth-copy">© {YEAR} RoomEase · Baybay City, Leyte</p>
          </div>
        </aside>

        <main className="tw:lg:w-1/2 auth-main tw:flex tw:items-center tw:justify-center tw:py-12 tw:px-4">
          <div className="tw:w-full" style={{ maxWidth: '29rem' }}>
            <div className="tw:flex tw:items-center tw:justify-between tw:mb-6">
              <Link to="/" className="tw:no-underline tw:lg:hidden" aria-label="RoomEase home">
                <Logo height={40} tone="brand" />
              </Link>
              <Link to="/" className="tw:hidden tw:lg:inline arrow-link back-link">
                ← Back to home
              </Link>
              <ThemeToggle />
            </div>
            <div className="auth-card">{children}</div>
          </div>
        </main>
      </div>
    </div>
  )
}

export function RoleTabs({ role, onChange, label = 'Account type' }) {
  const wrap = useSlidingIndicator(role)
  return (
    <div ref={wrap} className="tabs-wrap">
      <ul role="tablist" aria-label={label} className="ui-tabs ui-tabs-pill ui-tabs-fill tw:gap-1">
        {Object.keys(ROLES).map((id) => {
          const { label: roleLabel, icon: Icon } = ROLES[id]
          const selected = role === id
          return (
            <li key={id} className="ui-tabs-item">
              <button
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onChange(id)}
                className={`ui-tab tw:w-full tw:flex tw:items-center tw:justify-center tw:gap-2 tw:font-semibold tw:py-2 ${selected ? 'active' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                {roleLabel}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function IconField({ id, label, icon: Icon, trailing, error, 'aria-describedby': describedBy, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="ui-label">
        {label}
      </label>
      <div className="input-icon">
        <Icon size={16} className="lead-icon" aria-hidden="true" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={[error && `${id}-error`, describedBy].filter(Boolean).join(' ') || undefined}
          className={`ui-field ${error ? 'ui-invalid' : ''}`}
          {...inputProps}
        />
        {trailing && <div className="trailing">{trailing}</div>}
      </div>
      {error && (
        <div id={`${id}-error`} className="ui-field-error tw:block">
          {error}
        </div>
      )}
    </div>
  )
}

export function usePasswordToggle() {
  const [visible, setVisible] = useState(false)
  const toggle = (
    <button
      type="button"
      onClick={() => setVisible((value) => !value)}
      aria-label={visible ? 'Hide password' : 'Show password'}
      className="ui-button ui-button-link tw:text-muted tw:p-2"
    >
      {visible ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  )
  return [visible ? 'text' : 'password', toggle]
}
