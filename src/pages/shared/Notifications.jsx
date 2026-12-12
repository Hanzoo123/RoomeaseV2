import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BellOff, CheckCheck } from 'lucide-react'
import { USE_API } from '../../config/api'
import { fetchUnreadNotifications } from '../../api/messages'
import { useAuth } from '../../context/AuthContext'
import usePolled from '../../context/usePolled'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../data/mockData'
import { exitMs, prefersReducedMotion } from '../../hooks/useMotion'
import { EmptyState, PageHeader, Tabs } from '../../components/ui'
import { PageSkeleton } from '../../components/ui/feedback'

export default function Notifications() {
  const navigate = useNavigate()
  const { notifications, notificationsReady, counts, markNotificationRead, markAllRead, deleteNotification } = useData()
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

  if (!notificationsReady) return <PageSkeleton />

  return (
    <div className="content-narrow">
      <PageHeader
        title="Notifications"
        subtitle={counts.notifications ? `You have ${counts.notifications} unread ${counts.notifications === 1 ? 'notification' : 'notifications'}.` : 'You’re all caught up.'}
        actions={
          counts.notifications > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (!await applyChange(markAllRead())) return
                setPages([0])
                toast('All notifications marked as read.')
              }}
              className="btn btn-outline-secondary"
            >
              <CheckCheck size={16} aria-hidden="true" />
              Mark all as read
            </button>
          )
        }
      />

      <Tabs
        tabs={[
          { value: 'All', label: 'All', count: notifications.length },
          { value: 'Unread', label: 'Unread', count: counts.notifications },
        ]}
        value={tab}
        onChange={(next) => { setPages([0]); setTab(next) }}
        label="Filter notifications"
      />

      <div className="mt-4">
        {paged && !page.ready ? <PageSkeleton /> : paged && page.error ? (
          <div role="alert">{page.error} <button className="btn btn-link" onClick={page.reload}>Try again</button></div>
        ) : visible.length === 0 ? (
          <EmptyState icon={BellOff} title={paged && before ? 'No older unread notifications' : tab === 'Unread' ? 'No unread notifications' : 'No notifications yet'} body="Updates about your listings and reservations will appear here." />
        ) : (
          <ul className="list-group shadow-sm rounded-4">
            {visible.map((item) => (
              <li key={item.id} data-leaving={leaving.has(item.id) || undefined} className={`list-group-item notif-row p-0 ${item.read ? '' : 'bg-primary-subtle bg-opacity-50'}`}>
                <div className="notif-clip">
                  <div className="notif-inner d-flex align-items-start gap-3 px-3 px-sm-4 py-3">
                    <span
                      className={`rounded-circle flex-shrink-0 mt-2 ${item.read ? '' : 'bg-primary'}`}
                      style={{ width: '0.625rem', height: '0.625rem' }}
                      aria-hidden="true"
                    />
                    <button type="button" onClick={() => open(item)} className="btn btn-link d-block text-start text-decoration-none text-body p-0 flex-grow-1" style={{ minWidth: 0 }}>
                      <span className={`d-block small ${item.read ? 'fw-medium' : 'fw-semibold'}`}>
                        {item.title}
                        {!item.read && <span className="visually-hidden"> (unread)</span>}
                      </span>
                      <span className="d-block small text-body-secondary">{item.body}</span>
                      <span className="d-block text-xs text-body-secondary mt-1">{formatDateTime(item.date)}</span>
                    </button>
                    <button type="button" onClick={() => dismiss(item.id)} aria-label={`Dismiss “${item.title}”`} className="btn-close flex-shrink-0" style={{ fontSize: '0.625rem' }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {paged && (pages.length > 1 || page.data?.nextBefore) && (
          <nav aria-label="Unread notification pages" className="d-flex gap-2 mt-3">
            {pages.length > 1 && <button className="btn btn-outline-secondary" onClick={() => setPages(pages.slice(0, -1))}>Newer notifications</button>}
            {page.data?.nextBefore && <button className="btn btn-outline-secondary" onClick={() => setPages([...pages, page.data.nextBefore])}>Older notifications</button>}
          </nav>
        )}
      </div>
    </div>
  )
}
