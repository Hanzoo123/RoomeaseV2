import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronDown, Copy, Plus, Trash2 } from 'lucide-react'
import { formatPeso, ROOM_TYPES } from '../../data/mockData'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf, MAX_ROOMS, roomValues, summarizeRooms, TYPE_BEDS } from '../../data/rooms'
import { SelectField, TextArea, TextField } from '../../components/ui/form'
import { roomTemplate } from './roomTemplate'
import './room-entry.css'

// Each room's name, type, rent and beds. Used by the listing form in both modes.
export default function RoomsEditor({ rooms, errors, onChange, single = false }) {
  const { hash } = useLocation()
  const [expanded, setExpanded] = useState(() =>
    rooms.find((room) => room.id && hash === `#edit-room-${room.id}`)?.key ?? rooms[0]?.key)
  const values = rooms.map(roomValues)
  const valid = values.filter(({ rent, capacity, slotsTaken }) =>
    rent >= 100 && rent <= 100000 && capacity >= 1 && capacity <= 100 && slotsTaken <= capacity)
  const summary = summarizeRooms(valid)

  const change = (key, field, value) => {
    setExpanded(key)
    onChange(
      rooms.map((room) => {
        if (room.key !== key) return room
        // A new type brings its usual beds, unless the landlord already changed them.
        if (field === 'type' && Number(room.capacity) === (TYPE_BEDS[room.type] ?? 1)) return { ...room, type: value, capacity: String(TYPE_BEDS[value] ?? 1) }
        return { ...room, [field]: value }
      }),
      field,
    )
  }
  const input = (key, field) => (event) => change(key, field, event.target.value)
  function add(source) {
    const next = roomTemplate(rooms, source)
    onChange([...rooms, next], 'rooms')
    setExpanded(next.key)
    requestAnimationFrame(() => {
      const name = document.getElementById(next.key + '-name')
      name?.scrollIntoView({ block: 'center' })
      name?.select()
    })
  }
  function remove(room, index) {
    if ((room.id || room.rent || room.description || Object.values(room.moveInCosts).some(Boolean)) &&
      !window.confirm(`Remove ${room.name.trim() || 'this room'} from this listing? Its details will be lost when you save.`)) return
    const kept = rooms.filter((item) => item.key !== room.key)
    onChange(kept, 'rooms')
    setExpanded(kept[Math.max(0, index - 1)].key)
  }

  return (
    <div className="tw:flex tw:flex-col tw:gap-4">
      {!single && <p className="ui-small tw:text-muted tw:mb-0">
        Enter the rent one boarder pays each month. Duplicate a room to reuse its rates and bed capacity without copying occupants.
        {valid.length > 0 && (
          <span className="tw:block tw:font-medium tw:text-ink tw:mt-1">
            {valid.length} {valid.length === 1 ? 'room' : 'rooms'} · {summary.price === summary.priceMax ? formatPeso(summary.price) : `${formatPeso(summary.price)}–${formatPeso(summary.priceMax)}`} a month · {summary.availableSlots}{' '}
            free {summary.availableSlots === 1 ? 'bed' : 'beds'}
          </span>
        )}
      </p>}
      <ol className="tw:list-none tw:pl-0 tw:flex tw:flex-col tw:gap-4 tw:mb-0">
        {rooms.map((room, index) => {
          const error = (field) => errors[`rooms.${index}.${field}`]
          const id = (field) => `${room.key}-${field}`
          const free = freeSlotsOf(values[index]) || 0
          const locked = room.hasReservationHistory || room.activeRequests > 0
          const dueAtMoveIn = moveInTotal(values[index])
          const hasError = Object.keys(errors).some((key) => key.startsWith(`rooms.${index}.`))
          const open = single || rooms.length === 1 || expanded === room.key || hasError
          const rent = values[index].rent
          return (
            <li key={room.key} id={room.id ? `edit-room-${room.id}` : undefined} className={single ? undefined : "room-fields"}>
              {!single && rooms.length > 1 && (
                <h3 className="room-summary">
                  <button type="button" aria-expanded={open} aria-controls={id('fields')}
                    disabled={hasError} onClick={() => setExpanded(open ? null : room.key)}>
                    <span>{room.name.trim() || `Room ${index + 1}`}</span>
                    <small>{hasError ? 'Check details' : `${room.type} · ${Number.isFinite(rent) ? formatPeso(rent) : 'Set rent'} · ${room.isOpen ? free + ' free' : 'Closed'}`}</small>
                    <ChevronDown size={17} aria-hidden="true" />
                  </button>
                </h3>
              )}
              <div id={id('fields')} hidden={!open}>
                {open && <>
                  <div className="ui-grid tw:gutter-4">
                    <div className="tw:sm:w-1/2">
                      <TextField id={id('name')} label="Room name" maxLength={60} placeholder="e.g. Room 1" value={room.name} onChange={(event) => change(room.key, 'name', event.target.value)} error={error('name')} />
                    </div>
                    <div className="tw:sm:w-1/2">
                      <SelectField id={id('type')} label="Room type" value={room.type} onChange={(event) => change(room.key, 'type', event.target.value)} error={error('type')}>
                        {ROOM_TYPES.map((type) => (
                          <option key={type}>{type}</option>
                        ))}
                      </SelectField>
                    </div>
                    <div className="tw:sm:w-1/3">
                      <TextField id={id('rent')} label="Monthly rent (₱)" hint={single ? "Per boarder" : undefined} inputMode="numeric" placeholder="2500" value={room.rent} onChange={input(room.key, 'rent')} error={error('rent')} />
                    </div>
                    <div className="tw:w-1/2 tw:sm:w-1/3">
                      <TextField id={id('capacity')} label="Beds" inputMode="numeric" value={room.capacity} onChange={input(room.key, 'capacity')} error={error('capacity')} />
                    </div>
                    <div className="tw:w-1/2 tw:sm:w-1/3">
                      <TextField id={id('slotsTaken')} label="Beds taken" inputMode="numeric" value={room.slotsTaken} onChange={input(room.key, 'slotsTaken')} error={error('slotsTaken')} />
                    </div>
                  </div>
                  <div className="tw:mt-4">
                    <TextArea id={id('description')} label="About this room" rows={2} maxLength={500}
                      hint="Describe the layout, furnishings, or features specific to this room."
                      value={room.description} onChange={(event) => change(room.key, 'description', event.target.value)} error={error('description')} />
                  </div>
                  <fieldset className="tw:border-t tw:mt-4 tw:pt-4">
                    <legend className="tw:float-none tw:w-auto ui-small tw:font-semibold tw:mb-1">Move-in charges per boarder</legend>
                    <p className="ui-small tw:text-muted tw:mb-2">Enter 0 for no charge. Leave unknown amounts blank.</p>
                    <div className="ui-grid tw:gutter-2">
                      {MOVE_IN_COST_FIELDS.map(({ key, label }) => (
                        <div className="tw:sm:w-1/3" key={key}>
                          <TextField
                            id={id(key)}
                            label={`${label} (₱)`}
                            inputMode="decimal"
                            maxLength={9}
                            value={room.moveInCosts[key]}
                            onChange={(event) => change(room.key, 'moveInCosts', { ...room.moveInCosts, [key]: event.target.value })}
                            error={error(`moveInCosts.${key}`)}
                          />
                          {key !== 'fees' && rent >= 100 && rent <= 100000 &&
                            <button type="button" className="use-rent" aria-label={`Use one month’s rent for ${label.toLowerCase()}`}
                              onClick={() => change(room.key, 'moveInCosts', { ...room.moveInCosts, [key]: String(rent) })}>
                              Use {formatPeso(rent)}
                            </button>}
                        </div>
                      ))}
                    </div>
                    <p className="room-total ui-small tw:mb-0">Due at move-in <strong>{formatMoveInAmount(dueAtMoveIn)}</strong></p>
                  </fieldset>
                  <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2 tw:mt-4">
                    <div className="ui-check ui-switch tw:mb-0">
                      <input id={id('open')} type="checkbox" role="switch" className="ui-checkbox" checked={room.isOpen} onChange={(event) => change(room.key, 'isOpen', event.target.checked)} />
                      <label htmlFor={id('open')} className="ui-check-label ui-small">
                        Taking boarders
                        <span className="tw:text-muted"> · {room.isOpen ? `${free} free ${free === 1 ? 'bed' : 'beds'}` : 'closed'}</span>
                      </label>
                    </div>
                    {!single && rooms.length < MAX_ROOMS &&
                      <button type="button" className="ui-button ui-button-secondary ui-button-small" onClick={() => add(room)}>
                        <Copy size={15} aria-hidden="true" /> Duplicate room
                      </button>}
                    {rooms.length > 1 &&
                      (locked ? (
                        <span className="text-xs tw:text-muted">This room has reservation history. Turn off Taking boarders to close it instead.</span>
                      ) : (
                        <button type="button" className="ui-button ui-button-link ui-button-small tw:p-0 ui-link-danger tw:no-underline tw:inline-flex tw:items-center tw:gap-1" onClick={() => remove(room, index)}>
                          <Trash2 size={14} aria-hidden="true" />
                          Remove {room.name.trim() || `room ${index + 1}`}
                        </button>
                      ))}
                  </div>
                </>}
              </div>
            </li>
          )
        })}
      </ol>
      {errors.rooms && <div className="ui-field-error tw:block tw:mt-0">{errors.rooms}</div>}
      {!single && rooms.length < MAX_ROOMS && (
        <div>
          <button type="button" className="ui-button ui-button-secondary" onClick={() => add()}>
            <Plus size={16} aria-hidden="true" />
            Add a room
          </button>
        </div>
      )}
    </div>
  )
}
