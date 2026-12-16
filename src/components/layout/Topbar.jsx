import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, Building2, MapPin, Menu, Plus, Search } from 'lucide-react'
import { ROLE_META } from '../../config/navigation'
import { useData } from '../../context/DataContext'
import { ThemeToggle } from '../ui/feedback'

const SEARCH_TARGET = { boarder: '/boarder/browse', landlord: '/landlord/listings' }

export default function Topbar({ role, onMenu, menuOpen }) {
  const navigate = useNavigate()
  const { counts } = useData()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const onResults = pathname === SEARCH_TARGET[role]
  const initialQuery = onResults ? params.get('q') || '' : ''
  const notifications = counts.notifications

  const search = useRef(null)
  const boarder = role === 'boarder'
  const creating = pathname === '/landlord/add-listing'
  const ActionIcon = boarder ? Search : creating ? Building2 : Plus

  useEffect(() => {
    const focusSearch = (event) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open], [aria-modal="true"]')) {
        event.preventDefault()
        search.current?.focus()
        search.current?.select()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function handleSearch(event) {
    event.preventDefault()
    const q = search.current.value.trim()
    // Keep the map, sort order and other active filters when refining a search.
    const next = new URLSearchParams(onResults ? params : undefined)
    if (q) next.set('q', q)
    else next.delete('q')
    navigate({ pathname: SEARCH_TARGET[role], search: next.toString() })
  }

  return (
    <header className="topbar tw:sticky tw:top-0 tw:z-[1020] tw:border-b">
      <div className="workspace-bar">
        <button aria-expanded={menuOpen} aria-haspopup="dialog" type="button" onClick={onMenu} aria-label="Open menu" className="icon-btn tw:lg:hidden">
          <Menu size={20} />
        </button>

        <form role="search" onSubmit={handleSearch} className="input-icon tw:min-w-0 tw:w-full topbar-search">
          <Search size={16} className="lead-icon" aria-hidden="true" />
          <input
            ref={search}
            type="search"
            enterKeyHint="search"
            key={JSON.stringify([pathname, initialQuery])}
            defaultValue={initialQuery}
            placeholder="Search"
            aria-label={ROLE_META[role].searchPlaceholder.replace('...', '')}
            className="ui-field"
            aria-keyshortcuts="Control+k Meta+k"
          />
          <span className="workspace-prompt" aria-hidden="true">{ROLE_META[role].searchPlaceholder}</span>
          <kbd aria-hidden="true">{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
        </form>

        <div className="tw:ms-auto tw:flex tw:items-center tw:gap-1 tw:sm:gap-2">
          <span className="workspace-place"><MapPin size={14} aria-hidden="true" />Baybay City</span>
          <ThemeToggle className="icon-btn tw:hidden tw:sm:inline-grid" />
          <Link to={`/${role}/notifications`} aria-label={`Notifications, ${notifications} unread`} className="icon-btn">
            <Bell size={20} />
            {notifications > 0 && <span className="count-badge count-badge-sm">{notifications > 99 ? '99+' : notifications}</span>}
          </Link>
          <Link className="workspace-action" to={boarder ? '/boarder/browse' : creating ? '/landlord/listings' : '/landlord/add-listing'}>
            <ActionIcon size={16} aria-hidden="true" />
            {boarder ? 'Find rooms' : creating ? 'My listings' : 'Add listing'}
          </Link>
        </div>
      </div>
    </header>
  )
}
