import { Plus, Trash2 } from 'lucide-react'
import { formatPeso, ROOM_TYPES } from '../../data/mockData'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'
import { formRoom, freeSlotsOf, MAX_ROOMS, roomValues, summarizeRooms, TYPE_BEDS } from '../../data/rooms'
import { SelectField, TextArea, TextField } from '../../components/ui/form'

function nextName(rooms) {
  const taken = new Set(rooms.map((room) => room.name.trim().toLowerCase()))
  let number = rooms.length + 1
  while (taken.has(`room ${number}`)) number += 1
  return `Room ${number}`
}

// Each room's name, type, rent and beds. Used by the listing form in both modes.
export default function RoomsEditor({ rooms, errors, onChange, single = false }) {
  const values = rooms.map(roomValues)
  const valid = values.filter(({ rent, capacity, slotsTaken }) =>
    rent >= 100 && rent <= 100000 && capacity >= 1 && capacity <= 100 && slotsTaken <= capacity)
  const summary = summarizeRooms(valid)

  const change = (key, field, value) =>
    onChange(
      rooms.map((room) => {
        if (room.key !== key) return room
        // A new type brings its usual beds, unless the landlord already changed them.
        if (field === 'type' && Number(room.capacity) === (TYPE_BEDS[room.type] ?? 1)) return { ...room, type: value, capacity: String(TYPE_BEDS[value] ?? 1) }
        return { ...room, [field]: value }
      }),
      field,
    )
  const input = (key, field) => (event) => change(key, field, event.target.value)
  const add = () => {
    const last = values.at(-1)
    onChange([...rooms, formRoom({ name: nextName(rooms), type: last?.type, rent: last?.rent, capacity: last?.capacity || undefined })], 'rooms')
  }
  const remove = (key) => onChange(rooms.filter((room) => room.key !== key), 'rooms')

  return (
    <div className="tw:flex tw:flex-col tw:gap-4">
      {!single && <p className="ui-small tw:text-muted tw:mb-0">
        Add each room with its own type, rent and beds. Boarders see your lowest rent first, and the free beds of each room.
        {valid.length > 0 && (
          <span className="tw:block tw:font-medium tw:text-ink tw:mt-1">
            {rooms.length} {rooms.length === 1 ? 'room' : 'rooms'} · {summary.price === summary.priceMax ? formatPeso(summary.price) : `${formatPeso(summary.price)}–${formatPeso(summary.priceMax)}`} a month · {summary.availableSlots}{' '}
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
          return (
            <li key={room.key} id={room.id ? `edit-room-${room.id}` : undefined} className={single ? undefined : "room-fields"}>
              {!single && <h3 className="overview-date tw:mb-3">Room {index + 1}</h3>}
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
                  <TextField id={id('rent')} label="Monthly rent (₱)" inputMode="numeric" placeholder="2500" value={room.rent} onChange={input(room.key, 'rent')} error={error('rent')} />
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
                <p className="text-xs tw:text-muted tw:mb-2">Enter 0 when there’s no charge. Leave any unknown amount blank.</p>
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
                {rooms.length > 1 &&
                  (locked ? (
                    <span className="text-xs tw:text-muted">This room has reservation history. Turn off Taking boarders to close it instead.</span>
                  ) : (
                    <button type="button" className="ui-button ui-button-link ui-button-small tw:p-0 ui-link-danger tw:no-underline tw:inline-flex tw:items-center tw:gap-1" onClick={() => remove(room.key)}>
                      <Trash2 size={14} aria-hidden="true" />
                      Remove {room.name.trim() || `room ${index + 1}`}
                    </button>
                  ))}
              </div>
            </li>
          )
        })}
      </ol>
      {errors.rooms && <div className="ui-field-error tw:block tw:mt-0">{errors.rooms}</div>}
      {!single && rooms.length < MAX_ROOMS && (
        <div>
          <button type="button" className="ui-button ui-button-secondary" onClick={add}>
            <Plus size={16} aria-hidden="true" />
            Add a room
          </button>
        </div>
      )}
    </div>
  )
}
