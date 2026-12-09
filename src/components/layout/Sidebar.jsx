import { NavLink } from 'react-router-dom'
import { NAVIGATION, ROLE_META } from '../../config/navigation'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import Logo from '../ui/Logo'

function SidebarContent({ role, onNavigate, onClose }) {
  const { counts } = useData()
  const meta = ROLE_META[role]

  return (
    <div className="sidebar-panel">
      <div className="sidebar-header d-flex align-items-center justify-content-between gap-3">
        <div className="sidebar-brand">
          <Logo tone="brand" height={30} />
          <small>{meta.label} workspace</small>
        </div>
        {onClose && <button type="button" className="btn-close" onClick={onClose} aria-label="Close menu" />}
      </div>

      <nav aria-label="Main" className="flex-grow-1 overflow-y-auto px-3 d-flex flex-column gap-1">
        {NAVIGATION[role].map(({ label, to, icon: Icon, end, badge }) => {
          const count = badge ? counts[badge] : 0
          return (
            <NavLink viewTransition key={to} to={to} end={end} onClick={onNavigate} className="sidebar-link">
              <Icon size={18} className="flex-shrink-0" aria-hidden="true" />
              <span className="flex-grow-1">{label}</span>
              {count > 0 && (
                <span className="count-badge">
                  {count}
                  <span className="visually-hidden"> new</span>
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default function Sidebar({ role, open, onClose }) {
  const [drawer, leaving] = useLingering(open)
  return (
    <>
      <aside className="app-sidebar d-none d-lg-block">
        <SidebarContent role={role} />
      </aside>

      {drawer && (
        <div className="d-lg-none">
          <div className="offcanvas-backdrop fade show" data-leaving={leaving || undefined} onClick={onClose} aria-hidden="true" />
          <aside className="offcanvas offcanvas-start show app-drawer" data-leaving={leaving || undefined} inert={leaving} aria-label="Menu">
            <SidebarContent role={role} onNavigate={onClose} onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  )
}
