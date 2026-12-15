import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'

// The monthly rate is separate. Only listed advance rent, deposit and fees are due at move-in.
export default function RoomCostLines({ room }) {
  return (
    <dl className="cost-lines">
      {MOVE_IN_COST_FIELDS.map(({ key, label }) => (
        <div key={key}><dt>{label}</dt><dd>{formatMoveInAmount(room.moveInCosts?.[key])}</dd></div>
      ))}
      <div><dt>Due at move-in</dt><dd>{formatMoveInAmount(moveInTotal(room))}</dd></div>
    </dl>
  )
}
