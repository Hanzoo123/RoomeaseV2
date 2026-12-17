import { ChevronDown } from 'lucide-react'
import './floating-select.css'

// Let the browser dismiss its picker before Escape reaches a surrounding dialog.
function handlePickerKey(event) {
  if (event.key !== 'Escape') return
  if (event.target.tagName === 'OPTION' || event.currentTarget.matches(':is(:open)')) {
    event.stopPropagation()
  }
}

export default function FloatingSelect({ label, className = '', children, ...props }) {
  return (
    <label className={`floating-select ${className}`} htmlFor={props.id}>
      <span className="select-caption">{label}</span>
      <select aria-label={label} onKeyDown={handlePickerKey} {...props}>{children}</select>
      <ChevronDown size={18} aria-hidden="true" />
    </label>
  )
}
