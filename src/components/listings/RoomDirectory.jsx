import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowUpDown, BedDouble, Check, ChevronRight, CircleCheck, DoorOpen, PauseCircle, Scale, Users, X } from 'lucide-react'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf, openBedsLabel, roomProfilePath } from '../../data/rooms'
import { comparisonRooms, directoryRooms, ROOM_COMPARE_LIMIT } from '../../data/roomDirectory'
import { FEATURE_ICONS } from './RoomCard'

export function RoomStatus({ room }) {
  const open = freeSlotsOf(room)
  const Icon = open ? CircleCheck : PauseCircle
  return (
    <span className="room-status" data-open={open > 0}>
      <Icon size={15} aria-hidden="true" /> {open ? openBedsLabel(open) : room.isOpen ? 'Full' : 'Requests paused'}
    </span>
  )
}

const comparisonRows = (rooms) => [
  ['Availability', (room) => <RoomStatus room={room} />],
  ['Room type', (room) => room.type],
  ['Capacity', (room) => `${room.capacity} ${room.capacity === 1 ? 'bed' : 'beds'}`],
  ['Monthly rent', (room) => <strong>{formatMoveInAmount(room.rent)}</strong>],
  ...MOVE_IN_COST_FIELDS
    .filter(({ key }) => rooms.some((room) => room.moveInCosts?.[key] != null))
    .map(({ key, label }) => [label, (room) => formatMoveInAmount(room.moveInCosts?.[key])]),
  ['Due at move-in', (room) => <strong>{formatMoveInAmount(moveInTotal(room))}</strong>],
]

function RoomComparison({ rooms, roomLink, onClose }) {
  const dialog = useRef(null)
  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog ref={dialog} className="room-comparison" aria-labelledby="compare-heading"
      onCancel={onClose} onClick={(event) => { if (event.target === dialog.current) onClose() }}>
      <div>
        <header>
          <h2 id="compare-heading">Compare rooms</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close comparison"><X size={21} /></button>
        </header>
        <div className="comparison-scroll" tabIndex={0} role="region" aria-label="Room costs and availability">
          <table>
            <thead><tr>
              <th scope="col">Room</th>
              {rooms.map((room) => <th key={room.id} scope="col">{room.name}</th>)}
            </tr></thead>
            <tbody>
              {comparisonRows(rooms).map(([label, cell]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {rooms.map((room) => <td key={room.id}>{cell(room)}</td>)}
                </tr>
              ))}
              <tr>
                <th scope="row">Details</th>
                {rooms.map((room) => (
                  <td key={room.id}><Link {...roomLink(room)} aria-label={`View ${room.name}`}>View room <ChevronRight size={15} /></Link></td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p>Move-in costs include advance rent, the deposit and required fees. Confirm any unlisted charges with the landlord.</p>
      </div>
    </dialog>
  )
}

export default function RoomDirectory({ rooms, listingPath }) {
  const { state, search, key } = useLocation()
  const [params, setParams] = useSearchParams()
  const [comparing, setComparing] = useState(false)
  const types = [...new Set(rooms.map((room) => room.type))]
  const type = types.includes(params.get('type')) ? params.get('type') : ''
  const openOnly = params.get('open') === '1'
  const order = params.get('order') || ''
  const matchId = params.get('room')
  const visible = directoryRooms(rooms, { type, openOnly, order, matchId })
  const picked = comparisonRooms(rooms, params.getAll('pick'))
  const roomLink = (room) => ({
    to: roomProfilePath(listingPath, room.id),
    state: { ...state, houseSearch: search, houseKey: key },
    viewTransition: true,
  })

  function update(changes) {
    const next = new URLSearchParams(params)
    for (const [name, value] of Object.entries(changes)) {
      next.delete(name)
      if (Array.isArray(value)) value.forEach((id) => next.append(name, id))
      else if (value) next.set(name, value)
    }
    setParams(next, { replace: true, state: { ...state, restoreScrollKey: undefined } })
  }

  function toggle(room) {
    const next = picked.includes(room) ? picked.filter((item) => item !== room) : [...picked, room]
    if (next.length <= ROOM_COMPARE_LIMIT) update({ pick: next.map((item) => item.id) })
  }

  return (
    <div className="room-directory">
      <div className="room-tools">
        {types.length > 1 && (
          <label><DoorOpen size={17} aria-hidden="true" />
            <select name="type" aria-label="Room type" value={type} onChange={(e) => update({ type: e.target.value })}>
              <option value="">All room types</option>
              {types.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        )}
        <label><ArrowUpDown size={17} aria-hidden="true" />
          <select name="order" aria-label="Sort rooms" value={order} onChange={(e) => update({ order: e.target.value })}>
            <option value="">Available first</option>
            <option value="rent">Lowest rent</option>
            <option value="move-in">Move-in cost ↑</option>
            <option value="beds">Most open beds</option>
          </select>
        </label>
        <label><input type="checkbox" name="open" checked={openOnly} onChange={() => update({ open: openOnly ? '' : '1' })} />Available only</label>
      </div>
      {picked.length > 0 && (
        <div className="picked-rooms">
          <span aria-live="polite">{picked.length} of {ROOM_COMPARE_LIMIT} selected</span>
          <button type="button" className="ui-button ui-button-small ui-button-link" onClick={() => update({ pick: [] })}>Clear</button>
          <button type="button" className="ui-button ui-button-primary ui-button-small" disabled={picked.length < 2} onClick={() => setComparing(true)}>
            <Scale size={16} aria-hidden="true" /> Compare
          </button>
        </div>
      )}
      {comparing && picked.length >= 2 && <RoomComparison rooms={picked} roomLink={roomLink} onClose={() => setComparing(false)} />}
      {visible.length === 0 && <p className="ui-small" role="status">No rooms match. <button type="button" className="ui-button ui-button-link tw:p-0" onClick={() => update({ type: '', open: '' })}>Reset filters</button></p>}
      <ul key={JSON.stringify([type, openOnly, order])} className="tw:list-none tw:pl-0 tw:grid tw:gap-4 tw:mb-0">
        {visible.map((room) => {
          const Icon = FEATURE_ICONS[room.type] ?? BedDouble
          const selected = picked.includes(room)
          const total = moveInTotal(room)
          return (
            <li key={room.id} className="directory-row" data-selected={selected}>
              <Link className="directory-main" {...roomLink(room)}>
                {room.photos?.[0] ? <img src={room.photos[0]} alt="" loading="lazy" /> : <span className="directory-icon"><Icon size={26} aria-hidden="true" /></span>}
                <div className="directory-description">
                  <div><strong>{room.name}</strong><RoomStatus room={room} /></div>
                  <small>{room.type} <span>·</span> <Users size={14} aria-hidden="true" /> {room.capacity} {room.capacity === 1 ? 'bed' : 'beds'}</small>
                </div>
                <span className="directory-rent"><strong>{formatMoveInAmount(room.rent)}</strong> / month</span>
                <ChevronRight size={19} aria-hidden="true" />
              </Link>
              <div className="directory-meta">
                <span>{total == null ? 'Ask about move-in costs' : `${formatMoveInAmount(total)} due at move-in`}</span>
                {rooms.length > 1 && (
                  <button type="button" aria-pressed={selected} disabled={!selected && picked.length >= ROOM_COMPARE_LIMIT}
                    aria-label={`Compare ${room.name}`} onClick={() => toggle(room)}>
                    {selected ? <Check size={16} /> : <Scale size={16} />} {selected ? 'Selected' : 'Compare'}
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
