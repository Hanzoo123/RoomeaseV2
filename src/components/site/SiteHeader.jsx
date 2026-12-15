import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Mail, MapPin, Menu, Search, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Logo from '../ui/Logo'
import { useScrolledPast } from '../../hooks/useMotion'
import useHeaderMenu from '../../hooks/useHeaderMenu'
import { ThemeToggle } from '../ui/feedback'

export const SITE_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/rooms', label: 'Find a Place to Stay' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

// Contact strip + logo + menu. Over a photo banner it is see-through (`overlay`); on pages
// without a banner (room details, legal) it is a solid bar that stays at the top.
export default function SiteHeader({ overlay }) {
  const { user } = useAuth()
  const { open, triggerRef, menuRef, close, toggle } = useHeaderMenu('(min-width: 1200px)')
  // Keep the same navigation mounted as it settles into the floating bar.
  const stuck = useScrolledPast(48)
  const [intro, setIntro] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setIntro(false), 2400)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <header className={`site-header ${overlay ? 'is-overlay' : 'is-solid'} ${stuck ? 'is-stuck' : ''}`}>
      {overlay && (
        <div className={intro ? 'contact-strip is-intro' : 'contact-strip'}>
          <div className="ui-wrap">
            <div className="site-topbar">
              <div className="inner">
                <div className="group">
                  <a href="mailto:hello@roomease.ph">
                    <Mail size={16} aria-hidden="true" />
                    hello@roomease.ph
                  </a>
                  <span className="tw:inline-flex tw:items-center tw:gap-2 tw:hidden tw:sm:inline-flex">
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
        </div>
      )}

      <div className="ui-wrap tw:relative">
        <div className="site-bar">
          <Link viewTransition to="/" className="site-logo" aria-label="RoomEase home" onClick={close}>
            <Logo tone={stuck ? 'brand' : 'light'} />
          </Link>

          <nav aria-label="Main" className="tw:hidden tw:xl:block tw:mx-auto">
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
            <NavLink viewTransition to="/rooms" className="icon-btn site-search tw:xl:hidden" aria-label="Search rooms" onClick={close}>
              <Search size={20} aria-hidden="true" />
            </NavLink>
            <ThemeToggle />
            {user ? (
              <Link viewTransition to={`/${user.role}`} className={`pill ${stuck ? 'pill-primary' : 'pill-light'} pill-sm hide-md`}>
                My dashboard
              </Link>
            ) : (
              <>
                <Link viewTransition to="/login" className="site-link hide-md">
                  Sign in
                </Link>
                <Link viewTransition to="/signup" className={`pill ${stuck ? 'pill-primary' : 'pill-light'} pill-sm hide-md`}>
                  Get started
                </Link>
              </>
            )}
            <button type="button" ref={triggerRef} className="site-burger" aria-expanded={open} aria-controls="site-menu" aria-label="Toggle navigation" onClick={toggle}>
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {open && (
          <nav ref={menuRef} id="site-menu" className="site-menu" aria-label="Mobile">
            {SITE_NAV.map(({ to, label, end }) => (
              <NavLink viewTransition key={to} to={to} end={end} onClick={close} className={({ isActive }) => `m-link ${isActive ? 'active' : ''}`}>
                {label}
              </NavLink>
            ))}
            <div className="tw:flex tw:flex-wrap tw:gap-2 tw:pt-4">
              {user ? (
                <Link viewTransition to={`/${user.role}`} className="pill pill-light pill-sm tw:grow" onClick={close}>
                  My dashboard
                </Link>
              ) : (
                <>
                  <Link viewTransition to="/login" className="pill pill-ghost pill-sm tw:grow" onClick={close}>
                    Sign in
                  </Link>
                  <Link viewTransition to="/signup" className="pill pill-light pill-sm tw:grow" onClick={close}>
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
