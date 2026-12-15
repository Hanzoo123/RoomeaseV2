import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const calendar = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

function jumpTo(label) {
  const target = document.getElementById(label.toLowerCase())
  target.focus({ preventScroll: true })
  target.scrollIntoView()
}

export function Greeting({ subtitle, section }) {
  const { user } = useAuth()
  const [today] = useState(() => new Date())
  const hour = today.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="overview-greeting">
      <div>
        <div className="overview-date">
          <CalendarDays size={14} aria-hidden="true" />
          {calendar.format(today)}
        </div>
        <h1>{greeting}, <em>{user.firstName}.</em></h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="overview-tabs" role="group" aria-label="Dashboard sections">
        <button type="button" aria-pressed="true" onClick={() => window.scrollTo(0, 0)}>Overview</button>
        {[section, 'Updates'].map((label) => (
          <button type="button" key={label} onClick={() => jumpTo(label)}>{label}</button>
        ))}
      </div>
    </div>
  )
}

export function Metric({ label, value, hint, icon: Icon, to }) {
  const Card = to ? Link : 'div'
  return (
    <Card className="overview-panel overview-metric" to={to}>
      <span>{label}{Icon && <Icon size={19} strokeWidth={1.6} aria-hidden="true" />}</span>
      <strong>{value}</strong>
      {hint && <span>{hint}</span>}
    </Card>
  )
}

export function ProgressRing({ percent }) {
  return (
    <div className="overview-ring">
      <svg viewBox="0 0 100 100" fill="none" strokeWidth="6" aria-hidden="true">
        <circle cx="50" cy="50" r="46" stroke="#ffffff30" />
        <circle cx="50" cy="50" r="46" pathLength="100" stroke="#6285f7" strokeLinecap="round"
          strokeDasharray={`${percent} 100`} strokeOpacity={percent ? 1 : 0} />
      </svg>
      <strong>{percent}%</strong>
    </div>
  )
}
