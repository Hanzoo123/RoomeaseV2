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
