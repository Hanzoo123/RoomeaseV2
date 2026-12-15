import { useEffect, useRef, useState } from 'react'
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

  function followLink() {
    setOpen(false)
    onNavigate?.()
  }

  async function handleLogout() {
    const outcome = await logout()
    if (!outcome.ok) return toast('Sign-out could not be confirmed. Please try again.', 'error')
    toast('You’ve been signed out.', 'info')
    navigate('/login', { replace: true, state: { role } })
  }

  return (
    <div ref={menuRef} className="ui-menu-anchor">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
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
        <div role="menu" className="ui-menu ui-menu-end show tw:shadow" data-leaving={leaving || undefined} inert={leaving}>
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
          <button role="menuitem" type="button" onClick={handleLogout} className="ui-menu-item tw:flex tw:items-center tw:gap-2 tw:text-danger">
            <LogOut size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  )
}
