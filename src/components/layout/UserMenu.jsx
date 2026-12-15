import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronUp, LogOut, Moon, Settings, Sun, User } from 'lucide-react'
import { ROLE_META } from '../../config/navigation'
import { useAuth } from '../../context/AuthContext'
import { useLingering } from '../../hooks/useMotion'
import { useToast } from '../../context/ToastContext'
import { useTheme } from '../../context/ThemeContext'
import Avatar from '../ui/Avatar'

export default function UserMenu({ role, onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menu, leaving] = useLingering(open)
  const menuRef = useRef(null)
  const menuId = useId()
  const initialItem = useRef(null)
  const [signingOut, setSigningOut] = useState(false)
  const toast = useToast()
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event) => !menuRef.current?.contains(event.target) && setOpen(false)
    const onFocus = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault() // Close the account menu before its parent dialog.
      setOpen(false)
      menuRef.current?.querySelector('.workspace-account')?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useLayoutEffect(() => {
    if (open && initialItem.current !== null) {
      const items = menuRef.current.querySelectorAll('[role="menuitem"]')
      items[initialItem.current === 'last' ? items.length - 1 : 0]?.focus()
      initialItem.current = null
    }
  }, [open])

  function moveFocus(event) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const keys = ['ArrowUp', 'ArrowDown', 'Home', 'End']
    if (!keys.includes(event.key)) return
    if (!open && ['Home', 'End'].includes(event.key)) return
    event.preventDefault()
    if (!open) {
      initialItem.current = event.key === 'ArrowUp' ? 'last' : 'first'
      setOpen(true)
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

  function followLink() {
    setOpen(false)
    onNavigate?.()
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
    <div onKeyDown={moveFocus} ref={menuRef} className="ui-menu-anchor">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className="workspace-account"
      >
        <Avatar person={user} />
        <span className="tw:min-w-0 tw:text-start tw:leading-tight">
          <span className="tw:block tw:truncate tw:font-semibold">{user.name}</span>
          <span className="tw:block text-xs tw:text-muted tw:font-normal">{ROLE_META[role].label}</span>
        </span>
        <ChevronUp size={16} className="tw:ms-auto tw:shrink-0 tw:text-muted" aria-hidden="true" />
      </button>

      {menu && (
        <div role="menu" aria-label="Account" id={menuId} className="ui-menu ui-menu-end show tw:shadow" data-leaving={leaving || undefined} inert={leaving}>
          <div className="tw:px-4 tw:py-2 tw:border-b tw:mb-1">
            <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{user.name}</p>
            <p className="text-xs tw:text-muted tw:truncate tw:mb-0">{user.email}</p>
          </div>
          <Link role="menuitem" to={`/${role}/profile`} onClick={followLink} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <User size={16} className="tw:text-muted" /> My Profile
          </Link>
          <Link role="menuitem" to={`/${role}/settings`} onClick={followLink} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <Settings size={16} className="tw:text-muted" /> Settings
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
