import { Ban, Clock, CookingPot, Droplets, Users, UserCheck, UserX, Wallet } from 'lucide-react'
import { ruleChips } from '../../data/insights'
import { formatMoveInAmount, MOVE_IN_COST_FIELDS, moveInTotal } from '../../data/moveInCosts'

const RULE_ICONS = {
  gender: Users,
  curfew: Clock,
  visitors: UserCheck,
  'no-visitors': UserX,
  utilities: Droplets,
  cooking: CookingPot,
  'no-cooking': Ban,
}

// The house rules boarders ask about first (curfew, visitors, what the rent covers), on the card
// itself so they don't have to open every listing to find out.
export function RuleChips({ listing, limit = 4, className = '' }) {
  const chips = ruleChips(listing).slice(0, limit)
  if (!chips.length) return null
  return (
    <ul className={`rule-chips ${className}`} aria-label="House rules">
      {chips.map(({ key, text }) => {
        const Icon = RULE_ICONS[key]
        return (
          <li key={key}>
            <Icon size={12} aria-hidden="true" />
            {text}
          </li>
        )
      })}
    </ul>
  )
}

export function MoveInCost({ room, detailed = false, showRoomName = false, className = '' }) {
  const total = formatMoveInAmount(moveInTotal(room))
  const heading = (
    <span className="move-in tw:flex tw:items-center tw:gap-2">
      <Wallet size={detailed ? 15 : 13} aria-hidden="true" />
      <span>
        Due at move-in <strong>{total}</strong>
      </span>
    </span>
  )
  if (!detailed || !room) return <p className={`tw:mb-0 ${className}`}>{heading}</p>

  return (
    <div className={`tw:border tw:rounded-xl tw:px-4 tw:py-2 ui-small ${className}`}>
      {showRoomName && <p className="tw:font-semibold tw:mb-1">{room.name}</p>}
      {heading}
      <dl className="tw:grid tw:gap-1 tw:mt-2 tw:mb-0 tw:text-muted">
        {MOVE_IN_COST_FIELDS.map(({ key, label }) => (
          <div className="tw:flex tw:justify-between tw:flex-wrap tw:gap-1" key={key}>
            <dt className="tw:font-normal">{label}</dt>
            <dd className="tw:mb-0 tw:font-medium">{formatMoveInAmount(room.moveInCosts?.[key])}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
