export const MOVE_IN_COST_FIELDS = [
  { key: 'advance', label: 'Advance rent' },
  { key: 'deposit', label: 'Security deposit' },
  { key: 'fees', label: 'Required fees' },
]

const wholePesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 })
const exactPesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function formatMoveInAmount(amount) {
  if (amount == null) return 'Ask landlord'
  return (Number.isInteger(amount) ? wholePesos : exactPesos).format(amount)
}

// Only show a total when all three charges are known. Sum centavos to avoid float artifacts.
export function moveInTotal(room) {
  const amounts = MOVE_IN_COST_FIELDS.map(({ key }) => room?.moveInCosts?.[key])
  if (!amounts.every(Number.isFinite)) return null
  return amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100
}

// Send explicit nulls so an unknown charge never looks like a zero charge.
export function reservationTerms(room) {
  return {
    expectedRent: room.rent,
    expectedMoveInCosts: Object.fromEntries(MOVE_IN_COST_FIELDS.map(({ key }) => [key, room.moveInCosts?.[key] ?? null])),
  }
}

export function sameReservationTerms(before, after) {
  return before?.id === after?.id && before?.rent === after?.rent &&
    MOVE_IN_COST_FIELDS.every(({ key }) => (before?.moveInCosts?.[key] ?? null) === (after?.moveInCosts?.[key] ?? null))
}
