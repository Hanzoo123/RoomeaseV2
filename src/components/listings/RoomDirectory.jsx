import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, BedSingle } from 'lucide-react'
import { formatPeso } from '../../data/mockData'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf, openBedsLabel, roomProfilePath } from '../../data/rooms'

export function RoomStatus({ room }) {
  const open = freeSlotsOf(room)
  return <span className={`badge rounded-pill ${open ? 'bg-success-subtle text-success-emphasis' : 'bg-secondary-subtle text-secondary-emphasis'}`}>
    {open ? openBedsLabel(open) : room.isOpen ? 'Full' : 'Requests paused'}
  </span>
}

export default function RoomDirectory({ rooms, listingPath }) {
  const { state } = useLocation()
  const [type, setType] = useState('')
  const [available, setAvailable] = useState(false)
  const types = [...new Set(rooms.map((room) => room.type))]
  const visible = rooms.filter((room) => (!type || room.type === type) && (!available || freeSlotsOf(room) > 0))

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <label className="d-flex align-items-center gap-2 small">Type
          <select className="form-select form-select-sm w-auto" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All room types</option>
            {types.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="d-flex align-items-center gap-2 small">
          <input className="form-check-input mt-0" type="checkbox" checked={available} onChange={(event) => setAvailable(event.target.checked)} />
          Available only
        </label>
      </div>
      {visible.length === 0 && <p className="small text-body-secondary" role="status">No rooms match these filters.</p>}
      <ul className="list-unstyled d-grid gap-2 mb-0">
        {visible.map((room) => (
          <li key={room.id}>
            <Link state={state} className="inventory-link" to={roomProfilePath(listingPath, room.id)}>
              {room.photos?.[0] ? <img src={room.photos[0]} alt="" loading="lazy" /> : <span className="inventory-icon"><BedSingle size={22} aria-hidden="true" /></span>}
              <div className="flex-grow-1">
                <div className="d-flex align-items-center flex-wrap gap-2"><strong>{room.name}</strong><RoomStatus room={room} /></div>
                <small className="d-block text-body-secondary">{room.type} · {room.slotsTaken} of {room.capacity} beds taken</small>
                <small className="d-block text-body-secondary">Due at move-in · {formatMoveInAmount(moveInTotal(room))}</small>
              </div>
              <span className="inventory-price"><strong>{formatPeso(room.rent)}</strong><small> / month</small></span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
