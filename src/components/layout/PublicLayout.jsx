import { Suspense, useRef } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { PUBLIC_PATHS, SitePathsProvider } from '../../context/SitePaths'
import { useScrollReveal, useSmoothWheel, useSpotlightCards } from '../../hooks/useMotion'
import { useScrollRestoration } from '../../hooks/useScrollRestoration'
import { CompareBar, useCompareBarVisible } from '../listings/CompareControls'
import RoomsBanner from '../site/RoomsBanner'
import { BackToTop, ScrollProgress } from '../site/ScrollUi'
import SiteFooter from '../site/SiteFooter'
import SiteHeader from '../site/SiteHeader'
import { PageSkeleton } from '../ui/feedback'

// Pages that open with a photo banner: the header floats over it. Everywhere else
// (room details, compare) the header is a solid bar.
const BANNER_PAGES = new Set(['/', '/rooms', '/services', '/about', '/contact', '/privacy', '/terms'])

// Pages anyone can open without signing in: home, Find Place to Stay, services, About, Contact, legal.
export default function PublicLayout() {
  const { pathname } = useLocation()
  const listingMatch = useMatch('/rooms/:listingId/*')
  const isListing = listingMatch && listingMatch.params.listingId.toLowerCase() !== 'compare'
  const compareBarVisible = useCompareBarVisible()
  const overlay = BANNER_PAGES.has(pathname.replace(/\/+$/, '') || '/')
  const layout = useRef(null)
  useSmoothWheel(layout)
  useScrollReveal(layout)
  useSpotlightCards(layout)

  // New page: top (or its #section); Back: where you were.
  useScrollRestoration()

  return (
    <SitePathsProvider value={PUBLIC_PATHS}>
      <div ref={layout} data-theme="boarder" className={`landing site tw:relative tw:flex tw:flex-col tw:min-h-screen ${pathname === '/' ? 'home-page' : ''} ${isListing ? 'listing-site' : ''}`}>
        <ScrollProgress />
        <a href="#main" className="ui-skip tw:fixed tw:top-0 tw:start-0 tw:m-2 ui-button ui-button-primary tw:z-[1100]">
          Skip to content
        </a>
        <SiteHeader overlay={overlay} />
        <main id="main" className={`tw:grow ${compareBarVisible ? 'pb-compare' : ''}`}>
          <Suspense fallback={overlay ? <BannerSkeleton /> : <PublicPageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
        <SiteFooter />
        <CompareBar />
        <BackToTop raised={compareBarVisible} />
      </div>
    </SitePathsProvider>
  )
}

// Shown while a page's code loads. A full screen tall, so the footer stays below the fold and
// doesn't jump up the page, then back down, when the real page replaces it.
// Dark, so the see-through header stays readable.
function BannerSkeleton() {
  return <div className="site-banner" style={{ minHeight: '100vh' }} aria-busy="true" aria-label="Loading" />
}

function PublicPageSkeleton() {
  return (
    <div className="ui-wrap tw:py-6 tw:lg:py-12" style={{ minHeight: '100vh' }}>
      <PageSkeleton />
    </div>
  )
}

// Room pages (browse, details, compare) inside the public frame.
export function PublicContainer() {
  const { pathname } = useLocation()
  // Find Place to Stay opens with a banner and search bar; room details and compare don't.
  const isList = pathname.replace(/\/+$/, '') === '/rooms'
  return (
    <>
      {isList && <RoomsBanner />}
      <div className="ui-wrap tw:py-6 tw:lg:py-12">
        <div key={pathname} id={isList ? 'room-results' : undefined} tabIndex={isList ? -1 : undefined}>
          {isList ? (
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          ) : <Outlet />}
        </div>
      </div>
    </>
  )
}
