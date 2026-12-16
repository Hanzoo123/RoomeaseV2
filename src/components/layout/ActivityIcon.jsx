import { Bell, Building2, CalendarCheck, MessageCircle } from 'lucide-react'

export default function ActivityIcon({ link = '', className = 'activity-icon' }) {
  const section = link?.split('/')[2]
  const Icon = { reservations: CalendarCheck, messages: MessageCircle, rooms: Building2, listings: Building2 }[section] ?? Bell
  return <span className={className}><Icon size={18} aria-hidden="true" /></span>
}
