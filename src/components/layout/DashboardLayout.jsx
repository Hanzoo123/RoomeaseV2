import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useMatch } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { PageSkeleton } from '../ui/feedback'
import { CompareBar, useCompareBarVisible } from '../listings/CompareControls'
import { useScrollRestoration } from '../../hooks/useScrollRestoration'

const FOOTER_LINKS = [
  ['/about', 'About Us'],
  ['/contact', 'Contact'],
  ['/contact#faq', 'FAQ'],
  ['/privacy', 'Privacy Policy'],
  ['/terms', 'Terms & Conditions'],
]
const YEAR = new Date().getFullYear()

function Footer() {
  return (
    <footer className="app-footer tw:flex tw:flex-col tw:sm:flex-row tw:sm:items-center tw:justify-between tw:gap-2 tw:py-4">
      <nav aria-label="Footer" className="tw:flex tw:flex-wrap tw:gap-x-6 tw:gap-y-1">
        {FOOTER_LINKS.map(([to, label]) => (
          <Link key={label} to={to}>
            {label}
          </Link>
        ))}
      </nav>
      <p className="tw:mb-0">© {YEAR} RoomEase. All rights reserved.</p>
    </footer>
  )
}

export default function DashboardLayout({ role }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const menuButton = useRef(null)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia('(min-width: 992px)')
    const button = menuButton.current
    desktop.addEventListener('change', closeMenu)
    document.body.classList.add('modal-open')
    return () => {
      desktop.removeEventListener('change', closeMenu)
      document.body.classList.remove('modal-open')
      button?.focus({ preventScroll: true })
    }
  }, [menuOpen, closeMenu])
  const isListing = useMatch('/boarder/rooms/:listingId/*')
  const compareBarVisible = useCompareBarVisible() && role === 'boarder'

  // New page: top. Back: where you were.
  useScrollRestoration()

  return (
    <div data-theme={role} className={`site app-site${isListing ? ' listing-site' : ''}`}>
      <Sidebar role={role} open={menuOpen} onClose={closeMenu} />
      <div className="app-shell" inert={menuOpen}>
        <Topbar role={role} menuButton={menuButton} onMenu={() => setMenuOpen(true)} />
        <main className={`tw:grow tw:pb-6 ${compareBarVisible ? 'pb-compare' : ''}`}>
          <div key={pathname} className="content-width">
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
        <Footer />
      </div>
      {role === 'boarder' && !menuOpen && <CompareBar />}
    </div>
  )
}
