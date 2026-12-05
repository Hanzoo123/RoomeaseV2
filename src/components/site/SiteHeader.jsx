import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Mail, MapPin, Menu, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { LogoMark } from '../ui/Logo'
import { useScrolledPast } from '../../hooks/useMotion'
import { ThemeToggle } from '../ui/feedback'

export const SITE_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/rooms', label: 'Find Place to Stay' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

// Contact strip + logo + menu. Over a photo banner it is see-through (`overlay`); on pages
// without a banner (room details, legal) it is a solid bar that stays at the top.
export default function SiteHeader({ overlay }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  // Once the banner starts to scroll away, the contact strip slides out and the bar turns solid.
  const stuck = useScrolledPast(48) && overlay

  return (
    <header className={`site-header ${overlay ? 'is-overlay' : 'is-solid'} ${stuck ? 'is-stuck' : ''}`}>
      {overlay && (
        <div className="container" inert={stuck}>
          <div className="site-topbar">
            <div className="inner">
              <div className="group">
                <a href="mailto:hello@roomease.ph">
                  <Mail size={16} aria-hidden="true" />
                  hello@roomease.ph
                </a>
                <span className="d-inline-flex align-items-center gap-2 d-none d-sm-inline-flex">
                  <MapPin size={16} aria-hidden="true" />
                  Baybay City, Leyte
                </span>
              </div>
              <div className="group right">
                <Link viewTransition to="/signup" state={{ role: 'landlord' }}>
                  List your property
                </Link>
                <Link viewTransition to="/contact#faq">FAQ</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="container">
        <div className="site-bar">
          <Link viewTransition to="/" className="site-logo" aria-label="RoomEase home" onClick={close}>
            <LogoMark size={36} tone="light" />
            <span className="word">RoomEase</span>
          </Link>

          <nav aria-label="Main" className="d-none d-lg-block mx-auto">
            <ul className="site-nav">
              {SITE_NAV.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink viewTransition to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-actions">
            <ThemeToggle />
            {user ? (
              <Link viewTransition to={`/${user.role}`} className="pill pill-light pill-sm hide-md">
                My dashboard
              </Link>
            ) : (
              <>
                <Link viewTransition to="/login" className="site-link hide-md">
                  Sign in
                </Link>
                <Link viewTransition to="/signup" className="pill pill-light pill-sm hide-md">
                  Get started
                </Link>
              </>
            )}
            <button type="button" className="site-burger" aria-expanded={open} aria-controls="site-menu" aria-label="Toggle navigation" onClick={() => setOpen((value) => !value)}>
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {open && (
          <nav id="site-menu" className="site-menu" aria-label="Mobile">
            {SITE_NAV.map(({ to, label, end }) => (
              <NavLink viewTransition key={to} to={to} end={end} onClick={close} className={({ isActive }) => `m-link ${isActive ? 'active' : ''}`}>
                {label}
              </NavLink>
            ))}
            <div className="d-flex gap-2 pt-3">
              {user ? (
                <Link viewTransition to={`/${user.role}`} className="pill pill-light pill-sm flex-grow-1" onClick={close}>
                  My dashboard
                </Link>
              ) : (
                <>
                  <Link viewTransition to="/login" className="pill pill-ghost pill-sm flex-grow-1" onClick={close}>
                    Sign in
                  </Link>
                  <Link viewTransition to="/signup" className="pill pill-light pill-sm flex-grow-1" onClick={close}>
                    Get started
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  )
}
