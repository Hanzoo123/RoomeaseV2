import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, CalendarDays, Check, CircleCheck, Clock, Compass, Heart, KeyRound,
  MapPin, MessageCircle, Moon, ReceiptText, Search, Sun, Wallet,
} from 'lucide-react'
import { ProgressRing } from '../../components/dashboard/Overview'
import { photo } from '../../components/site/SiteParts'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../data/mockData'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'
import { moveInMessage, reservationAnchor, reservationLink } from '../../data/reservations'

function StayPhoto({ request, listing, room }) {
  const [night, setNight] = useState(false)
  const [failed, setFailed] = useState([])
  const cover = [request?.roomPhotos?.[0], room?.photos?.[0], listing?.photos?.[0], listing?.photo]
    .find((src) => src && !failed.includes(src))
  const pending = request?.status === 'Pending'
  const Badge = !request ? Compass : pending ? Clock : CircleCheck
  const name = request ? listing?.name ?? request.listingName ?? 'Your reservation' : 'Find your next room'
  const address = [listing?.area, listing?.city].filter(Boolean).join(', ') || request?.address
  const details = [request?.roomName ?? room?.name, request?.roomType ?? room?.type].filter(Boolean).join(' · ')

  return (
    <section className="stay-photo">
      {cover ? (
        <img src={cover} alt="" onError={() => setFailed((items) => [...items, cover])} />
      ) : (
        <>
          <img alt="" src={photo('pages/rooms-day-night')} className="daytime" />
          <img alt="" src={photo('pages/rooms-day-night')} className="evening" data-visible={night} />
        </>
      )}
      <div className="stay-row">
        <span className="stay-status" data-pending={pending}>
          <Badge size={15} /> {request?.stayStatus === 'moved_in' ? 'Moved in' : request?.status ?? 'Discover'}
        </span>
        {!cover && (
          <button type="button" aria-label={night ? 'Show daytime' : 'Show evening'} aria-pressed={night}
            className="stay-light" onClick={() => setNight(!night)}>
            <Sun /><Moon />
          </button>
        )}
      </div>
      <Link className="stay-row stay-open" to={!request ? '/boarder/browse' : pending ? reservationLink(request.id) : `/boarder/my-room#${reservationAnchor(request.id)}`}>
        <div>
          <small><KeyRound size={14} /> {details || (request ? 'Reservation' : 'Browse rooms')}</small>
          <h2>{name}</h2>
          <p><MapPin size={15} />{address || (request ? 'View details' : 'Baybay City')}</p>
        </div>
        <ArrowUpRight />
      </Link>
      {!cover && request && <span className="stay-caption">Sample photo</span>}
    </section>
  )
}

function MessageLandlord({ request, listing, owner }) {
  const { user } = useAuth()
  const { conversations, startConversation } = useData()
  const toast = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const conversation = conversations.find((item) => item.listingId === request.listingId)

  if (!conversation && !listing) {
    return <Link className="stay-action" to={reservationLink(request.id)}>View reservation <ArrowRight size={15} /></Link>
  }

  async function message() {
    const state = { draft: moveInMessage(request) }
    if (conversation) return navigate(`/boarder/messages/${conversation.id}`, { state })
    setBusy(true)
    try {
      const result = await startConversation({ listing, boarderId: user.id, boarderName: user.name, landlordName: owner?.name })
      if (result.ok) navigate(`/boarder/messages/${result.id}`, { state })
      else toast(result.error, 'error')
    } catch {
      toast('Couldn’t open the conversation. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" className="stay-action" onClick={message} aria-busy={busy} disabled={busy}>
      {busy ? 'Opening chat…' : 'Message landlord'} <ArrowRight size={15} />
    </button>
  )
}

export function StayPanel({ arrival, listing }) {
  const { ownerOf } = useData()
  const { request, done, tasks, toggle, percent } = arrival
  const owner = listing ? ownerOf(listing) : { name: request?.landlordName }
  const pending = request?.status === 'Pending'
  const movedIn = request?.stayStatus === 'moved_in'
  return (
    <section className="overview-dark stay-panel">
      {tasks.length > 0 ? (
        <>
          <div className="stay-row">
            <div>
              <h2 className="overview-title">Move-in progress</h2>
              <p aria-live="polite">{done.length} of {tasks.length} steps complete</p>
            </div>
            <ProgressRing percent={percent} />
          </div>
          <div className="stay-list">
            {tasks.map((task, index) => (
              <button type="button" key={task} aria-pressed={done.includes(index)} onClick={() => toggle(index)}>
                <span>{done.includes(index) && <Check size={13} />}</span>{task}
              </button>
            ))}
          </div>
        </>
      ) : request ? (
        <>
          <div>
            <h2 className="overview-title">{pending ? 'Awaiting approval' : 'Your stay'}</h2>
            <p>{pending ? 'We’ll notify you when the landlord replies.' : 'Your landlord confirmed your move-in.'}</p>
          </div>
          <div className="stay-list">
            {owner?.name && <div><MessageCircle size={16} />{owner.name}</div>}
            {request.date && <div><CalendarDays size={16} />Requested {formatDate(request.date)}</div>}
            {request.moveIn && <div><KeyRound size={16} />{movedIn ? 'Planned' : 'Requested'} move-in · {formatDate(request.moveIn)}</div>}
          </div>
        </>
      ) : (
        <>
          <div><h2 className="overview-title">Your room search</h2><p>Start with a location and a monthly budget.</p></div>
          <div className="stay-list">
            <Link to="/boarder/browse?available=1"><Search size={16} />Browse available rooms</Link>
            <Link to="/boarder/favorites"><Heart size={16} />Review your shortlist</Link>
            <Link to="/boarder/messages"><MessageCircle size={16} />Check messages</Link>
          </div>
        </>
      )}
      {pending ? (
        <Link className="stay-action" to={reservationLink(request.id)}>View reservation <ArrowRight size={15} /></Link>
      ) : request ? (
        <MessageLandlord request={request} listing={listing} owner={owner} />
      ) : (
        <Link className="stay-action" to="/boarder/browse">Find rooms <ArrowRight size={15} /></Link>
      )}
    </section>
  )
}

export default function StayOverview({ arrival, listing, room }) {
  return (
    <div className="overview-split">
      <StayPhoto request={arrival.request} listing={listing} room={room} />
      <StayPanel arrival={arrival} listing={listing} />
    </div>
  )
}

const costIcons = { advance: Wallet, deposit: KeyRound, fees: ReceiptText }

export function MoveInCosts({ request, room, listing }) {
  const terms = request.hasSnapshot ? request : room ?? request
  const total = moveInTotal(terms)
  const hasCosts = MOVE_IN_COST_FIELDS.some(({ key }) => terms.moveInCosts?.[key] != null)
  return (
    <section className="overview-panel stay-cost">
      <div className="stay-row">
        <h2 className="overview-title">Move-in costs</h2>
        <small>{request.hasSnapshot ? 'At request' : 'Listed'}</small>
      </div>
      <strong>{formatMoveInAmount(total)}</strong>
      {!hasCosts && <p>Confirm advance rent, the deposit and any required fees with the landlord.</p>}
      {hasCosts && MOVE_IN_COST_FIELDS.map(({ key, label }) => {
        const Icon = costIcons[key]
        return <div key={key} className="stay-row"><Icon size={16} />{label}<b>{formatMoveInAmount(terms.moveInCosts?.[key])}</b></div>
      })}
      {listing ? (
        <Link to={`/boarder/rooms/${listing.id}#stay-terms`}>View house rules <ArrowRight size={15} /></Link>
      ) : (
        <Link to={reservationLink(request.id)}>Reservation details <ArrowRight size={15} /></Link>
      )}
    </section>
  )
}
