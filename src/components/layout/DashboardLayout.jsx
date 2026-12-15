import { Suspense, useCallback, useRef } from 'react'
import { Link, Outlet, useLocation, useMatch } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { PageSkeleton } from '../ui/feedback'
import { CompareBar, useCompareBarVisible } from '../listings/CompareControls'
import { useMenuState } from '../../hooks/useHeaderMenu'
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
    <footer className="app-footer tw:flex tw:flex-col tw:sm:flex-row tw:sm:items-center tw:justify-between tw:gap-2 tw:px-4 tw:sm:px-6 tw:lg:px-12 tw:py-4">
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
  const menuTrigger = useRef(null)
  const restoreMenuFocus = useCallback(() => {
    menuTrigger.current?.focus({ preventScroll: true })
    menuTrigger.current = null
  }, [])
  const menu = useMenuState('(min-width: 992px)')
  const { pathname } = useLocation()
  const isListing = useMatch('/boarder/rooms/:listingId/*')
  const compareBarVisible = useCompareBarVisible() && role === 'boarder'

  // New page: top. Back: where you were.
  useScrollRestoration()

  return (
    <div data-theme={role} className={`site app-site${isListing ? ' listing-site' : ''}`}>
      <Sidebar role={role} open={menu.open} onClose={menu.close} onExited={restoreMenuFocus} />
      <div className="app-shell">
        <Topbar role={role} menuOpen={menu.open} onMenu={(event) => {
          menuTrigger.current = event.currentTarget
          menu.toggle()
        }} />
        <main className={`tw:grow tw:px-4 tw:sm:px-6 tw:lg:px-12 tw:py-6 ${compareBarVisible ? 'pb-compare' : ''}`}>
          <div key={pathname} className="content-width">
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
        <Footer />
      </div>
      {role === 'boarder' && <CompareBar />}
    </div>
  )
}
