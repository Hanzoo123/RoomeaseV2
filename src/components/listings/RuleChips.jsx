import { Ban, Clock, CookingPot, Droplets, Users, UserCheck, UserX, Wallet } from 'lucide-react'
import { moveInCeiling, ruleChips } from '../../data/insights'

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

const MOVE_IN_NOTE = 'One month in advance plus at most two months as a deposit: the most a landlord may ask for a room of ₱10,000 a month or less under the rent-control rules. Ask what this landlord actually charges.'

// The most a boarder can be asked to pay before moving in. A ceiling, never a quote.
export function MoveInCost({ listing, detailed = false, className = '' }) {
  const cost = moveInCeiling(listing)
  if (!cost) return null
  return (
    <p className={`move-in ${className}`} title={MOVE_IN_NOTE}>
      <Wallet size={detailed ? 15 : 13} aria-hidden="true" />
      <span>
        Move-in cost <strong>{cost.label}</strong>
        {detailed && <span className="move-in-note"> · 1 month advance + up to 2 months deposit. Ask what this landlord actually charges.</span>}
      </span>
    </p>
  )
}
