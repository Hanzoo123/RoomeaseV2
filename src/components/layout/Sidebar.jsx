import { useLayoutEffect, useRef } from 'react'
import { Link, matchPath, NavLink, useLocation } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { NAVIGATION, ROLE_META } from '../../config/navigation'
import { useData } from '../../context/DataContext'
import { prefersReducedMotion, useLingering } from '../../hooks/useMotion'
import useArrival from '../../pages/boarder/useArrival'
import { bedCounts } from '../../pages/landlord/landlordOverview'
import { useTheme } from '../../context/ThemeContext'
import Logo, { LogoMark } from '../ui/Logo'
import { Veranda } from '../illustrations/WorkspaceArt'
import UserMenu from './UserMenu'

function Summary({ title, percent, children }) {
  return (
    <div className="workspace-summary">
      <strong>{title}{percent != null && <span>{percent}%</span>}</strong>
      {percent != null && <div><span style={{ width: percent + '%' }} /></div>}
      {children}
    </div>
  )
}

function BoarderSummary() {
  const { myReservationsReady, myReservationsError, myReservations, favorites, favoritesReady, favoritesError } = useData()
  const { tasks, done, percent } = useArrival()
  if (!myReservationsReady || myReservationsError) return null
  if (tasks.length) {
    return <Summary title="Move-in progress" percent={percent}>{done.length} of {tasks.length} steps done</Summary>
  }
  const pending = myReservations.filter((item) => item.status === 'Pending').length
  return (
    <Summary title="Your shortlist">
      {favoritesReady && !favoritesError && <>{favorites.length} saved · </>}{pending} pending {pending === 1 ? 'request' : 'requests'}
    </Summary>
  )
}

function LandlordSummary() {
  const { myListings, myListingsReady, myListingsError } = useData()
  if (!myListingsReady || myListingsError) return null
  const live = myListings.filter((listing) => listing.approval === 'Approved' && !listing.removed)
  const beds = bedCounts(live.flatMap((listing) => listing.rooms))
  if (!beds.total) return null
  return <Summary title="Occupancy" percent={beds.percent}>{beds.taken} of {beds.total} beds taken</Summary>
}

function SidebarContent({ role, onClose }) {
  const { appearance } = useTheme()
  const collapsed = !onClose && appearance.sidebar === 'collapsed'
  const { counts } = useData()
  const { pathname } = useLocation()
  const active = NAVIGATION[role].find(({ to, sections = [] }) =>
    [to, ...sections].some((path) => matchPath(path, pathname)),
  )
  return (
    <div className="sidebar-panel">
      <div className="workspace-brand">
        <Link to={`/${role}`} onClick={onClose} aria-label="RoomEase dashboard">
          {collapsed ? <LogoMark size={34} tone="brand" /> : <Logo tone="brand" />}
          <small>{ROLE_META[role].label} portal</small>
        </Link>
        {onClose && <button type="button" className="ui-dismiss" onClick={onClose} aria-label="Close menu" />}
      </div>

      <div className="workspace-scroll">
        <span className="workspace-label">Workspace</span>
        <nav aria-label="Main">
          {NAVIGATION[role].map(({ label, to, icon: Icon, badge }) => {
            const count = badge ? counts[badge] : 0
            return (
              <Link key={to} to={to} onClick={onClose} viewTransition={!onClose && !prefersReducedMotion()}
                title={label} aria-current={active?.to === to ? 'page' : undefined}
                className={active?.to === to ? 'sidebar-link active' : 'sidebar-link'}>
                <Icon size={18} strokeWidth={1.6} className="tw:shrink-0" aria-hidden="true" />
                <span className="tw:grow">{label}</span>
                {count > 0 && <span className="count-badge">
                  <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
                  <span className="tw:sr-only"> {count} {badge === 'messages' ? 'unread' : 'pending'}</span>
                </span>}
              </Link>
            )
          })}
        </nav>
        {role === 'boarder' ? <BoarderSummary /> : <LandlordSummary />}
        <Veranda />
      </div>
      <NavLink to={`/${role}/settings`} onClick={onClose} title="Settings" className="sidebar-link">
        <Settings size={18} strokeWidth={1.6} aria-hidden="true" /><span>Settings</span>
      </NavLink>
      <UserMenu role={role} onNavigate={onClose} />
    </div>
  )
}

export default function Sidebar({ role, open, onClose, onExited }) {
  const [drawer, leaving] = useLingering(open)
  const dialogRef = useRef(null)

  // React may remove the dialog before the browser restores native focus.
  // Return to the actual trigger only after the exit transition ends.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!drawer) {
      onExited()
      return
    }
    if (!dialog) return
    dialog.showModal()
    dialog.querySelector('.ui-dismiss')?.focus({ preventScroll: true })
    return () => dialog.close()
  }, [drawer, onExited])

  return (
    <>
      <aside className="app-sidebar tw:hidden tw:lg:block">
        <SidebarContent role={role} />
      </aside>
      {drawer && (
        <dialog
          ref={dialogRef}
          className="ui-drawer ui-drawer-start show app-drawer"
          aria-label="Menu"
          data-leaving={leaving || undefined}
          inert={leaving}
          onCancel={(event) => { event.preventDefault(); if (!event.currentTarget.querySelector('[aria-expanded="true"]')) onClose() }}
          onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
          <SidebarContent role={role} onClose={onClose} />
        </dialog>
      )}
    </>
  )
}
