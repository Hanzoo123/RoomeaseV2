import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, LoaderCircle, MessageCircle, TriangleAlert } from 'lucide-react'
import { dayCount, whenText } from '../../data/insights'
import { formatDate } from '../../data/mockData'
import { useToast } from '../../context/ToastContext'

const initials = (name) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function waitTone(days) {
  if (days >= 2) return 'bad'
  return days >= 1 ? 'warn' : 'wait'
}

function RequestRow({ item, onReview, onApprove }) {
  const { reservation, listing, waited, moveInIn, slotsLeft } = item
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const full = slotsLeft === 0

  async function approve() {
    setBusy(true)
    const result = await onApprove(reservation)
    setBusy(false)
    toast(result?.ok ? `Approved ${reservation.boarder}’s request. They’ve been notified.` : (result?.error ?? 'That didn’t save. Please try again.'), result?.ok ? 'success' : 'error')
  }

  return (
    <li className="queue-item">
      <span className="avatar avatar-soft tw:shrink-0" aria-hidden="true">
        {initials(reservation.boarder)}
      </span>
      <div className="queue-main">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
          <p className="queue-title">{reservation.boarder}</p>
          <span className="tone-chip" data-tone={waitTone(waited)}>
            {waited <= 0 ? 'Asked today' : `Waiting ${dayCount(waited)}`}
          </span>
        </div>
        <p className="queue-sub">
          {reservation.roomName ? `${reservation.roomName} · ` : ''}
          {reservation.roomType} at {listing?.name ?? reservation.listingName ?? 'a removed listing'}
        </p>
        {reservation.message && <p className="queue-quote">“{reservation.message}”</p>}
        <p className="queue-facts">
          {reservation.moveIn && (
            <span>
              Move-in {formatDate(reservation.moveIn)}
              {moveInIn !== null && ` (${whenText(reservation.moveIn)})`}
            </span>
          )}
          {slotsLeft !== null && (
            <span className={full ? 'ui-ink-danger tw:font-medium' : undefined}>{full ? 'No free beds left here' : `${slotsLeft} ${slotsLeft === 1 ? 'bed' : 'beds'} free here`}</span>
          )}
        </p>
      </div>
      <div className="queue-actions">
        <button type="button" className="ui-button ui-button-small ui-button-primary" onClick={approve} disabled={busy || full} title={full ? 'Free a bed first, or decline the request.' : undefined}>
          {busy && <LoaderCircle size={14} className="spin" aria-hidden="true" />}
          Approve
        </button>
        <button type="button" className="ui-button ui-button-small ui-button-secondary" onClick={() => onReview(reservation.id)}>
          Review
        </button>
      </div>
    </li>
  )
}

function ChatRow({ item }) {
  const { conversation } = item
  const last = conversation.lastMessage?.text
  return (
    <li className="queue-item">
      <span className="avatar avatar-soft tw:shrink-0" aria-hidden="true">
        <MessageCircle size={16} />
      </span>
      <div className="queue-main">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
          <p className="queue-title">{conversation.otherName}</p>
          <span className="tone-chip" data-tone="info">
            {conversation.unread === 1 ? 'New message' : `${conversation.unread} new messages`}
          </span>
        </div>
        {conversation.listing?.name && <p className="queue-sub">About {conversation.listing.name}</p>}
        {last && <p className="queue-quote">“{last.length > 110 ? `${last.slice(0, 110).trimEnd()}…` : last}”</p>}
      </div>
      <div className="queue-actions">
        <Link to={`/landlord/messages/${conversation.id}`} className="ui-button ui-button-small ui-button-primary">
          Reply
        </Link>
      </div>
    </li>
  )
}

function SentBackRow({ item }) {
  const { listing } = item
  return (
    <li className="queue-item">
      <span className="avatar avatar-soft tw:shrink-0" aria-hidden="true">
        <TriangleAlert size={16} />
      </span>
      <div className="queue-main">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
          <p className="queue-title">{listing.name}</p>
          <span className="tone-chip" data-tone="bad">
            Sent back
          </span>
        </div>
        <p className="queue-quote">{listing.rejectionReason ? `“${listing.rejectionReason}”` : 'An admin asked for changes before it can go live.'}</p>
      </div>
      <div className="queue-actions">
        <Link to={`/landlord/listings/${listing.id}/edit`} className="ui-button ui-button-small ui-button-primary">
          Fix listing
        </Link>
      </div>
    </li>
  )
}

// Everything only the landlord can move forward, oldest request first (see landlordQueue).
export function NeedsYou({ items, onReview, onApprove, limit = 5 }) {
  if (!items.length) {
    return (
      <div className="step-card" data-tone="good">
        <span className="tone-chip">All caught up</span>
        <h3 className="step-title tw:flex tw:items-center tw:gap-2">
          <CircleCheck size={20} aria-hidden="true" />
          No requests or messages are waiting for you.
        </h3>
        <p className="step-detail">New requests will appear here, oldest first.</p>
      </div>
    )
  }
  const shown = items.slice(0, limit)
  return (
    <>
      <ul className="queue">
        {shown.map((item) =>
          item.kind === 'request' ? <RequestRow key={item.key} item={item} onReview={onReview} onApprove={onApprove} /> : item.kind === 'chat' ? <ChatRow key={item.key} item={item} /> : <SentBackRow key={item.key} item={item} />,
        )}
      </ul>
      {items.length > shown.length && (
        <p className="ui-small tw:text-muted tw:mt-4 tw:mb-0">
          {items.length - shown.length} more waiting. <Link to="/landlord/reservations">See all requests</Link>
        </p>
      )}
    </>
  )
}
