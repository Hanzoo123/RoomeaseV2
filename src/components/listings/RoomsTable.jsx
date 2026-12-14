import { formatPeso } from '../../data/mockData'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { freeSlotsOf } from '../../data/rooms'

// A listing's rooms: type, rent and free beds of each.
export default function RoomsTable({ rooms, showOccupancy = false, showMoveIn = false }) {
  return (
    <div className="ui-table-scroll">
      <table className="ui-table ui-table-compact tw:align-middle ui-small tw:mb-0">
        <thead>
          <tr>
            <th scope="col">Room</th>
            <th scope="col">Type</th>
            <th scope="col" className="tw:text-end">
              Monthly rent
            </th>
            {showMoveIn && <th scope="col" className="tw:text-end">Due at move-in</th>}
            {showOccupancy && (
              <th scope="col" className="tw:text-end">
                Occupied
              </th>
            )}
            <th scope="col" className="tw:text-end">
              Free slots
            </th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => {
            const free = room.freeSlots ?? freeSlotsOf(room)
            return (
              <tr key={room.id}>
                <td className="tw:font-medium">{room.name}</td>
                <td>{room.type}</td>
                <td className="tw:text-end tw:whitespace-nowrap">{formatPeso(room.rent)}</td>
                {showMoveIn && <td className="tw:text-end">{formatMoveInAmount(moveInTotal(room))}</td>}
                {showOccupancy && (
                  <td className="tw:text-end tw:whitespace-nowrap">
                    {room.slotsTaken} of {room.capacity}
                  </td>
                )}
                <td className="tw:text-end">
                  {free > 0 ? (
                    <span className="ui-tag ui-tint-success ui-ink-success">
                      {free} of {room.capacity}
                    </span>
                  ) : (
                    <span className="ui-tag ui-tint-secondary ui-ink-secondary">{room.isOpen ? 'Full' : 'Closed'}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
