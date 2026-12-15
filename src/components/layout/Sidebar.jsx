import { useLayoutEffect, useRef } from 'react'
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
      <div className="sidebar-header tw:flex tw:items-center tw:justify-between tw:gap-4">
        <div className="sidebar-brand">
          <Logo tone="brand" height={30} />
          <small>{meta.label} workspace</small>
        </div>
        {onClose && <button type="button" className="ui-dismiss" onClick={onClose} aria-label="Close menu" />}
      </div>

      <nav aria-label="Main" className="tw:grow tw:overflow-y-auto tw:px-4 tw:flex tw:flex-col tw:gap-1">
        {NAVIGATION[role].map(({ label, to, icon: Icon, end, badge }) => {
          const count = badge ? counts[badge] : 0
          return (
            <NavLink viewTransition key={to} to={to} end={end} onClick={onNavigate} className="sidebar-link">
              <Icon size={18} className="tw:shrink-0" aria-hidden="true" />
              <span className="tw:grow">{label}</span>
              {count > 0 && (
                <span className="count-badge">
                  {count}
                  <span className="tw:sr-only"> new</span>
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default function Sidebar({ role, open, onClose, trigger }) {
  const [drawer, leaving] = useLingering(open)
  const dialogRef = useRef(null)

  // React may remove the dialog before the browser restores native focus.
  // Return to the actual trigger only after the exit transition ends.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!drawer) {
      trigger.current?.focus({ preventScroll: true })
      trigger.current = null
      return
    }
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [drawer, trigger])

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
          onCancel={(event) => { event.preventDefault(); onClose() }}
          onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
        >
          <SidebarContent role={role} onNavigate={onClose} onClose={onClose} />
        </dialog>
      )}
    </>
  )
}
