import { Link } from 'react-router-dom'

// A rate or a count with the sentence that says what to do about it, instead of a bare number.
// `tone` colours the dot in front of the hint: good | warn | bad | info (default: quiet).
export function Kpi({ label, value, suffix = '', hint, tone, to }) {
  const body = (
    <>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">
        {typeof value === 'number' ? `${value.toLocaleString()}${suffix}` : value}
      </p>
      <p className="kpi-hint" data-tone={tone}>
        {hint}
      </p>
    </>
  )
  return to ? (
    <Link to={to} className="kpi">
      {body}
    </Link>
  ) : (
    <div className="kpi">{body}</div>
  )
}
