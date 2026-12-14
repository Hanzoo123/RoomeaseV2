import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Settings, Sun, User } from 'lucide-react'
import { ROLE_META } from '../../config/navigation'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useLingering } from '../../hooks/useMotion'
import { useToast } from '../../context/ToastContext'
import { useTheme } from '../../context/ThemeContext'
import Avatar from '../ui/Avatar'
import { ThemeToggle } from '../ui/feedback'

const SEARCH_TARGET = { boarder: '/boarder/browse', landlord: '/landlord/listings' }

function UserMenu({ role }) {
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
    const onKeyDown = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const displayName = role === 'boarder' ? `Hi, ${user.firstName}` : user.name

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
        className="ui-button ui-button-link tw:no-underline tw:text-ink tw:flex tw:items-center tw:gap-2 tw:p-1 tw:rounded-full"
      >
        <Avatar person={user} />
        <span className="tw:hidden tw:sm:block tw:text-start tw:leading-tight">
          <span className="tw:block ui-small tw:font-semibold">{displayName}</span>
          <span className="tw:block text-xs tw:text-muted tw:font-normal">{ROLE_META[role].label}</span>
        </span>
        <ChevronDown size={16} className="tw:hidden tw:sm:block tw:text-muted" aria-hidden="true" />
      </button>

      {menu && (
        <div role="menu" className="ui-menu ui-menu-end show tw:shadow" data-leaving={leaving || undefined} inert={leaving} style={{ minWidth: '13rem' }}>
          <div className="tw:px-4 tw:py-2 tw:border-b tw:mb-1">
            <p className="ui-small tw:font-semibold tw:truncate tw:mb-0">{user.name}</p>
            <p className="text-xs tw:text-muted tw:truncate tw:mb-0">{user.email}</p>
          </div>
          <Link role="menuitem" to={`/${role}/profile`} onClick={() => setOpen(false)} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
            <User size={16} className="tw:text-muted" /> My Profile
          </Link>
          <Link role="menuitem" to={`/${role}/settings`} onClick={() => setOpen(false)} className="ui-menu-item tw:flex tw:items-center tw:gap-2">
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

export default function Topbar({ role, onMenu }) {
  const navigate = useNavigate()
  const { counts } = useData()
  const [query, setQuery] = useState('')
  const notifications = counts.notifications

  function handleSearch(event) {
    event.preventDefault()
    const q = query.trim()
    navigate(q ? `${SEARCH_TARGET[role]}?q=${encodeURIComponent(q)}` : SEARCH_TARGET[role])
  }

  return (
    <header className="topbar tw:sticky tw:top-0 tw:z-[1020] tw:border-b">
      <div className="tw:flex tw:items-center tw:gap-2 tw:sm:gap-4 tw:px-4 tw:sm:px-6 tw:lg:px-12" style={{ height: '4rem' }}>
        <button type="button" onClick={onMenu} aria-label="Open menu" className="icon-btn tw:lg:hidden">
          <Menu size={20} />
        </button>

        <form role="search" onSubmit={handleSearch} className="input-icon tw:w-full topbar-search">
          <Search size={16} className="lead-icon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={ROLE_META[role].searchPlaceholder}
            aria-label={ROLE_META[role].searchPlaceholder.replace('...', '')}
            className="ui-field tw:rounded-full"
            style={{ height: '2.5rem' }}
          />
        </form>

        <div className="tw:ms-auto tw:flex tw:items-center tw:gap-1 tw:sm:gap-2">
          <ThemeToggle className="icon-btn tw:hidden tw:sm:inline-grid" />
          <Link to={`/${role}/notifications`} aria-label={`Notifications, ${notifications} unread`} className="icon-btn">
            <Bell size={20} />
            {notifications > 0 && <span className="count-badge count-badge-sm">{notifications}</span>}
          </Link>
          <UserMenu role={role} />
        </div>
      </div>
    </header>
  )
}
