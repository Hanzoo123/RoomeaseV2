import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Palette, LogOut, Moon, Settings, Sun, User } from 'lucide-react'
import useHeaderMenu from '../../hooks/useHeaderMenu'
import { useAuth } from '../../context/AuthContext'
import { useLingering } from '../../hooks/useMotion'
import { useToast } from '../../context/ToastContext'
import { useTheme } from '../../context/ThemeContext'
import Avatar from '../ui/Avatar'

export default function UserMenu({ role }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { open, toggle, close, menuRef, triggerRef } = useHeaderMenu()
  const [menu, leaving] = useLingering(open)
  const menuId = useId()
  const initialItem = useRef(null)
  const [signingOut, setSigningOut] = useState(false)
  const toast = useToast()
  const { theme, toggleTheme } = useTheme()

  useLayoutEffect(() => {
    if (open && initialItem.current !== null) {
      const items = menuRef.current.querySelectorAll('[role="menuitem"]')
      items[initialItem.current === 'last' ? items.length - 1 : 0]?.focus()
      initialItem.current = null
    }
  }, [open, menuRef])

  function moveFocus(event) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const keys = ['ArrowUp', 'ArrowDown', 'Home', 'End']
    if (!keys.includes(event.key)) return
    if (!open && ['Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (!open) {
      initialItem.current = event.key === 'ArrowUp' ? 'last' : 'first'
      toggle()
      return
    }
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')]
    const current = items.indexOf(event.target)
    const last = items.length - 1
    const positions = {
      Home: 0, End: last,
      ArrowUp: current <= 0 ? last : current - 1,
      ArrowDown: current === last ? 0 : current + 1,
    }
    items[positions[event.key]]?.focus()
  }

  async function handleLogout() {
    if (signingOut) return
    setSigningOut(true)
    const outcome = await logout().catch(() => ({ ok: false }))
    setSigningOut(false)
    if (!outcome.ok) return toast('Sign-out could not be confirmed. Please try again.', 'error')
    toast('You’ve been signed out.', 'info')
    navigate('/login', { replace: true, state: { role } })
  }

  return (
    <div onKeyDown={moveFocus} className="ui-menu-anchor">
      <button
        type="button"
        ref={triggerRef}
        onClick={toggle}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className="icon-btn workspace-account"
      >
        <Avatar person={user} />
      </button>

      {menu && (
        <div ref={menuRef} role="menu" aria-label="Account" id={menuId} className="ui-menu ui-menu-end show tw:shadow" data-leaving={leaving || undefined} inert={leaving}>
          <div className="tw:px-4 tw:py-2 tw:border-b tw:mb-1">
            <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{user.name}</p>
            <p className="text-xs tw:text-muted tw:truncate tw:mb-0">{user.email}</p>
          </div>
          <Link role="menuitem" to={`/${role}/profile`} onClick={close} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <User size={16} className="tw:text-muted" /> My Profile
          </Link>
          <Link role="menuitem" to={`/${role}/settings`} onClick={close} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <Settings size={16} className="tw:text-muted" /> Settings
          </Link>
          <Link role="menuitem" to={`/${role}/settings#appearance`} onClick={close} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <Palette size={16} className="tw:text-muted" /> Appearance
          </Link>
          <button role="menuitem" type="button" onClick={toggleTheme} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            {theme === 'dark' ? <Sun size={16} className="tw:text-muted" /> : <Moon size={16} className="tw:text-muted" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <div className="ui-menu-divider" />
          <button role="menuitem" type="button" aria-disabled={signingOut} aria-busy={signingOut} onClick={handleLogout} className="ui-menu-item tw:flex tw:items-center tw:gap-2 tw:text-danger">
            <LogOut size={16} /> {signingOut ? 'Signing out…' : 'Log out'}
          </button>
        </div>
      )}
    </div>
  )
}
