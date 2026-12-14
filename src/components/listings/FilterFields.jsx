import { ChevronDown } from 'lucide-react'

export const digitsOnly = (value) => value.replace(/\D/g, '').slice(0, 6)
export const withCommas = (digits) => (digits ? Number(digits).toLocaleString('en-PH') : '')

export function SelectBox({ label, showLabel = true, icon: Icon, value, onChange, children }) {
  return (
    <label className="filter-box">
      {Icon && <Icon size={16} className="tw:shrink-0 tw:text-muted" aria-hidden="true" />}
      <span className="tw:flex tw:flex-col tw:grow" style={{ minWidth: 0 }}>
        {showLabel && <span className="filter-label">{label}</span>}
        <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
          {children}
        </select>
      </span>
      <ChevronDown size={16} className="filter-chevron" aria-hidden="true" />
    </label>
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
