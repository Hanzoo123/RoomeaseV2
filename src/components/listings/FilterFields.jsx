import FloatingSelect from '../ui/FloatingSelect'

export const digitsOnly = (value) => value.replace(/\D/g, '').slice(0, 6)
export const withCommas = (digits) => (digits ? Number(digits).toLocaleString('en-PH') : '')

export function SelectBox({ label, value, onChange, children }) {
  return (
    <FloatingSelect label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {children}
    </FloatingSelect>
  )
}

export function RentBox({ label, value, onChange }) {
  return (
    <label className="filter-box tw:flex-col tw:items-stretch tw:justify-center tw:gap-0">
      <span className="filter-label">{label}</span>
      <span className="tw:flex tw:items-center ui-small tw:font-semibold">
        ₱
        <input
          inputMode="numeric"
          value={withCommas(value)}
          onChange={(event) => onChange(digitsOnly(event.target.value))}
          placeholder="Any"
          className="tw:ps-1"
        />
      </span>
    </label>
  )
}
