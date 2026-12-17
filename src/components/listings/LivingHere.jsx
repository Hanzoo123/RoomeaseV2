import { CalendarRange, Clock, ClipboardList, CookingPot, Droplets, Flame, Trash2, Wifi, Zap, ListChecks, PawPrint, Receipt, UserCheck, Users, Wallet } from 'lucide-react'
import { GENDER_POLICIES } from '../../data/mockData'

const utilityIcons = { Water: Droplets, Electricity: Zap, 'Trash Collection': Trash2, 'Internet / Wi-Fi': Wifi, 'Cooking Gas': Flame }

// null means the landlord didn't say (MySQL keeps "not stated" apart from "no").
const yesNo = (value, yes, no) => (value == null ? 'Ask the landlord' : value ? yes : no)

export function IncludedUtilities({ listing, tiles = false }) {
  if (!listing.utilities.length) {
    return <p className="ui-small tw:text-muted tw:mb-0">The landlord hasn’t listed which bills are included.</p>
  }

  return (
    <ul className={`tw:list-none tw:pl-0 ui-small tw:mb-0 ${tiles ? 'room-details-utilities' : 'tw:flex tw:flex-col tw:gap-2'}`}>
      {listing.utilities.map(({ name, billing }) => {
        const Icon = utilityIcons[name] ?? Receipt
        return (
          <li key={name} className={tiles ? 'fact-tile' : 'tw:flex tw:justify-between tw:gap-4 tw:border-b tw:pb-2'}>
            <span className={tiles ? 'tw:block tw:font-semibold' : undefined}>{tiles && <Icon size={17} className="tw:text-action tw:me-1" aria-hidden="true" />}{name}</span>
            <span className={`tw:text-muted ${tiles ? '' : 'tw:text-end'}`}>{billing || 'Included'}</span>
          </li>
        )
      })}
    </ul>
  )
}

// Stay terms set by the landlord in the listing form.
export default function LivingHere({ listing, title = 'Living here', id, showUtilities = true, plain = false }) {
  const terms = [
    { icon: Users, label: 'Who can stay', value: GENDER_POLICIES[listing.genderPolicy] ?? 'Anyone' },
    { icon: Clock, label: 'Curfew', value: listing.curfew || 'No curfew' },
    { icon: CalendarRange, label: 'Minimum stay', value: listing.minimumStayMonths ? `${listing.minimumStayMonths} ${listing.minimumStayMonths === 1 ? 'month' : 'months'}` : 'No minimum' },
    { icon: UserCheck, label: 'Visitors', value: yesNo(listing.visitorsAllowed, 'Allowed', 'Not allowed') },
    { icon: CookingPot, label: 'Cooking', value: yesNo(listing.cookingAllowed, 'Allowed', 'Not allowed') },
    { icon: PawPrint, label: 'Pets', value: yesNo(listing.petsAllowed, 'Allowed', 'Not allowed') },
    { icon: Wallet, label: 'Pay by', value: listing.paymentMethods.length ? listing.paymentMethods.join(', ') : 'Ask the landlord' },
  ]

  return (
    <section className={plain ? 'room-details-section' : 'ui-panel'} id={id}>
      <div className={plain ? undefined : 'ui-panel-body tw:p-6'}>
        <h2 className="ui-title-5 tw:font-semibold tw:mb-4">{plain && <ClipboardList aria-hidden="true" />}{title}</h2>
        <div className="stay-terms-grid ui-grid tw:gutter-2 tw:mb-0">
          {terms.map(({ icon: Icon, label, value }) => (
            <div key={label} className="tw:w-1/2 tw:md:w-1/3">
              <div className="fact-tile tw:h-full tw:flex tw:gap-2">
                <Icon size={16} className="tw:text-action tw:shrink-0 tw:mt-1" aria-hidden="true" />
                <dl className="tw:mb-0 tw:min-w-0">
                  <dt className="text-xs tw:font-normal tw:text-muted">{label}</dt>
                  <dd className="ui-small tw:font-semibold tw:mb-0">{value}</dd>
                </dl>
              </div>
            </div>
          ))}
        </div>

        <div className="ui-grid tw:gutter-6 tw:mt-1">
          {showUtilities && (
            <div className="tw:md:w-1/2">
              <h3 className="tw:flex tw:items-center tw:gap-2 tw:text-[1rem] tw:font-semibold tw:mb-2">
                <Receipt size={16} className="tw:text-action" aria-hidden="true" />
                What’s included
              </h3>
              <IncludedUtilities listing={listing} />
            </div>
          )}
          <div className={showUtilities ? 'tw:md:w-1/2' : 'tw:w-full'}>
            <h3 className="tw:flex tw:items-center tw:gap-2 tw:text-[1rem] tw:font-semibold tw:mb-2">
              <ListChecks size={16} className="tw:text-action" aria-hidden="true" />
              House rules
            </h3>
            {listing.houseRules.length ? (
              <ul className="ui-small tw:ps-4 tw:flex tw:flex-col tw:gap-1 tw:mb-0">
                {listing.houseRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            ) : (
              <p className="ui-small tw:text-muted tw:mb-0">No house rules listed yet.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
