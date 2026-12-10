import { Suspense, useState } from 'react'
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
    <footer className="app-footer d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 px-3 px-sm-4 px-lg-5 py-3">
      <nav aria-label="Footer" className="d-flex flex-wrap column-gap-4 row-gap-1">
        {FOOTER_LINKS.map(([to, label]) => (
          <Link key={label} to={to}>
            {label}
          </Link>
        ))}
      </nav>
      <p className="mb-0">© {YEAR} RoomEase. All rights reserved.</p>
    </footer>
  )
}

export default function DashboardLayout({ role }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const isListing = useMatch('/boarder/rooms/:listingId/*')
  const compareBarVisible = useCompareBarVisible() && role === 'boarder'

  // New page: top. Back: where you were.
  useScrollRestoration()

  return (
    <div data-theme={role} className={`site app-site${isListing ? ' listing-site' : ''}`}>
      <Sidebar role={role} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="app-shell">
        <Topbar role={role} onMenu={() => setMenuOpen(true)} />
        <main className={`flex-grow-1 px-3 px-sm-4 px-lg-5 py-4 ${compareBarVisible ? 'pb-compare' : ''}`}>
          <div key={pathname} className="content-width page-enter">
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
