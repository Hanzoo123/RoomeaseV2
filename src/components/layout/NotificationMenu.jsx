import { useId } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, BellOff } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime, timeAgo } from '../../data/mockData'
import useHeaderMenu from '../../hooks/useHeaderMenu'
import ActivityIcon from './ActivityIcon'

export default function NotificationMenu({ role }) {
  const { notifications, notificationsReady, notificationsError, reloadNotifications, counts, markNotificationRead } = useData()
  const { open, toggle, close, menuRef, triggerRef } = useHeaderMenu()
  const navigate = useNavigate()
  const toast = useToast()
  const id = useId()
  const unread = counts.notifications
  const inbox = `/${role}/notifications`
  const recent = open ? [...notifications].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10) : []

  async function visit(item) {
    close()
    navigate(item.link || inbox)
    if (!item.read) {
      const result = await markNotificationRead(item.id)
      if (result?.ok === false) toast(result.error, 'error')
    }
  }

  return (
    <>
      <button type="button" className="icon-btn" ref={triggerRef} onClick={toggle}
        aria-expanded={open} aria-controls={open ? id : undefined} title="Notifications"
        aria-label={`Notifications, ${unread} unread`}>
        <Bell size={20} aria-hidden="true" />
        {unread > 0 && <span className="count-badge count-badge-sm">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <section ref={menuRef} id={id} aria-label="Recent notifications" className="ui-menu ui-menu-end show notice-panel">
          <h2>Notifications</h2>
          <div className="notice-feed">
            {notificationsError ? (
              <div role="alert">Couldn’t load notifications. <button type="button" onClick={reloadNotifications}>Try again</button></div>
            ) : !notificationsReady ? (
              <div role="status">Loading notifications…</div>
            ) : !recent.length ? (
              <div role="status"><BellOff size={20} aria-hidden="true" /> No notifications yet</div>
            ) : recent.map((item) => (
              <button type="button" key={item.id} className="notice-item" data-unread={!item.read || undefined} onClick={() => visit(item)}>
                <ActivityIcon link={item.link} className="notice-icon" />
                <span className="notice-text">
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                  <time dateTime={item.date} title={formatDateTime(item.date)}>{timeAgo(item.date)}</time>
                </span>
                {!item.read && <span className="notice-dot"><span className="tw:sr-only">Unread</span></span>}
              </button>
            ))}
          </div>
          <Link to={inbox} onClick={close}>View all notifications</Link>
        </section>
      )}
    </>
  )
}
