import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellOff, Building2, CalendarCheck, CheckCheck, MessageCircle, X } from 'lucide-react'
import { USE_API } from '../../config/api'
import { fetchUnreadNotifications } from '../../api/messages'
import { useAuth } from '../../context/AuthContext'
import usePolled from '../../context/usePolled'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../data/mockData'
import { exitMs, prefersReducedMotion } from '../../hooks/useMotion'
import { EmptyState, PageHeader, Tabs } from '../../components/ui'
import { Collection } from '../../components/dashboard/Collection'
import './account.css'
import { PageSkeleton } from '../../components/ui/feedback'

function ActivityIcon({ link = '' }) {
  const section = link?.split('/')[2]
  const Icon = { reservations: CalendarCheck, messages: MessageCircle, rooms: Building2, listings: Building2 }[section] ?? Bell
  return <span className="activity-icon"><Icon size={18} aria-hidden="true" /></span>
}

export default function Notifications() {
  const navigate = useNavigate()
  const { notifications, notificationsReady, notificationsError, reloadNotifications, counts, markNotificationRead, markAllRead, deleteNotification } = useData()
  const [tab, setTab] = useState('All')
  const toast = useToast()
  const { user } = useAuth()
  const [pages, setPages] = useState([0])
  const [revision, setRevision] = useState(0)
  const before = pages.at(-1)
  const paged = USE_API && tab === 'Unread'
  const fetchPage = useCallback(() => fetchUnreadNotifications(before), [before])
  const page = usePolled(paged ? `${user.id}/${before}/${revision}` : null, fetchPage)

  async function applyChange(action) {
    const result = await action
    if (result?.ok === false) {
      toast(result.error, 'error')
      return false
    }
    setRevision((value) => value + 1)
    return true
  }
  // Dismissed rows collapse first, then really go.
  const [leaving, setLeaving] = useState(() => new Set())

  function dismiss(id) {
    if (prefersReducedMotion()) return applyChange(deleteNotification(id))
    setLeaving((current) => new Set(current).add(id))
    setTimeout(() => {
      applyChange(deleteNotification(id))
      setLeaving((current) => {
        const next = new Set(current)
        next.delete(id)
        return next
      })
    }, exitMs() + 60)
  }

  const sorted = [...notifications].sort((a, b) => b.date.localeCompare(a.date))
  const visible = paged ? (page.data?.notifications ?? []) : tab === 'Unread' ? sorted.filter((item) => !item.read) : sorted

  function open(item) {
    if (!item.read) applyChange(markNotificationRead(item.id))
    if (item.link) navigate(item.link)
  }

  return (
    <div className="account-page account-alerts">
      <PageHeader
        title="Notifications" icon={Bell} eyebrow="Activity"
        subtitle={!notificationsReady || notificationsError ? undefined : counts.notifications ? `You have ${counts.notifications} unread ${counts.notifications === 1 ? 'notification' : 'notifications'}.` : 'You’re all caught up.'}
        actions={
          counts.notifications > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (!await applyChange(markAllRead())) return
                setPages([0])
                toast('All notifications marked as read.')
              }}
              className="ui-button ui-button-secondary"
            >
              <CheckCheck size={16} aria-hidden="true" />
              Mark all as read
            </button>
          )
        }
      />

      <Collection label="notifications" layout="rows" ready={notificationsReady} error={notificationsError} onRetry={reloadNotifications}>
        <Tabs
          tabs={[
            { value: 'All', label: 'All', count: notifications.length },
            { value: 'Unread', label: 'Unread', count: counts.notifications },
          ]}
          value={tab}
          onChange={(next) => { setPages([0]); setTab(next) }}
          label="Filter notifications"
        />

        <div className="tw:mt-6">
          {paged && !page.ready ? <PageSkeleton /> : paged && page.error ? (
            <div role="alert">{page.error} <button className="ui-button ui-button-link" onClick={page.reload}>Try again</button></div>
          ) : visible.length === 0 ? (
            <EmptyState icon={BellOff} title={paged && before ? 'No older unread notifications' : tab === 'Unread' ? 'No unread notifications' : 'No notifications yet'} body="Updates about your listings and reservations will appear here." />
          ) : (
            <ul className="ui-list activity-list">
              {visible.map((item) => (
                <li key={item.id} data-leaving={leaving.has(item.id) || undefined} className="ui-list-row notif-row tw:p-0" data-unread={!item.read || undefined}>
                  <div className="notif-clip">
                    <div className="notif-inner tw:flex tw:items-start tw:gap-4 tw:px-4 tw:sm:px-6 tw:py-4">
                      <ActivityIcon link={item.link} />
                      <button type="button" onClick={() => open(item)} className="ui-button ui-button-link tw:block tw:text-start tw:no-underline tw:text-ink tw:p-0 tw:grow" style={{ minWidth: 0 }}>
                        <span className={`tw:block ui-small ${item.read ? 'tw:font-medium' : 'tw:font-semibold'}`}>
                          {item.title}
                          {!item.read && <span className="activity-unread">Unread</span>}
                        </span>
                        <span className="tw:block ui-small tw:text-muted tw:mt-1 tw:font-normal">{item.body}</span>
                        <span className="tw:block text-xs tw:text-muted tw:mt-1">{formatDateTime(item.date)}</span>
                      </button>
                      <button type="button" onClick={() => dismiss(item.id)} aria-label={`Dismiss “${item.title}”`} className="activity-dismiss"><X size={16} aria-hidden="true" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {paged && (pages.length > 1 || page.data?.nextBefore) && (
            <nav aria-label="Unread notification pages" className="tw:flex tw:gap-2 tw:mt-4">
              {pages.length > 1 && <button className="ui-button ui-button-secondary" onClick={() => setPages(pages.slice(0, -1))}>Newer notifications</button>}
              {page.data?.nextBefore && <button className="ui-button ui-button-secondary" onClick={() => setPages([...pages, page.data.nextBefore])}>Older notifications</button>}
            </nav>
          )}
        </div>
      </Collection>
    </div>
  )
}
