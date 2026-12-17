import { X } from 'lucide-react'
import { PASSWORD_RULES } from '../../data/validation'
import DrawCheck from '../ui/DrawCheck'

// Live list of the password rules (same as the PHP site), ticked off while typing.
export default function PasswordChecklist({ password, id }) {
  if (!password) return null
  return (
    <ul id={id} className="password-checklist tw:list-none tw:pl-0 ui-grid tw:*:w-1/2 tw:gutter-1 text-xs tw:mb-0" aria-label="Password requirements">
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password)
        return (
          <li key={rule.label} className={`tw:flex-1 tw:flex tw:items-center tw:gap-1 ${ok ? 'tw:text-success' : 'tw:text-muted'}`}>
            {ok ? <DrawCheck size={12} /> : <X size={12} aria-hidden="true" />}
            <span>
              {rule.label}
              <span className="tw:sr-only">{ok ? ' (done)' : ' (missing)'}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
