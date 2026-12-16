import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import '../../components/ui/floating-select.css'

export default function PropertySelect({ listings, value, onChange, label = 'Property', allowAll = true, className = '' }) {
  const options = allowAll ? [{ id: '', name: 'All properties' }, ...listings] : listings
  const selected = Math.max(0, options.findIndex((item) => item.id === value))
  const [cursor, setCursor] = useState(null)
  const active = cursor === null ? selected : Math.min(cursor, options.length - 1)
  const open = cursor !== null
  const root = useRef(null)
  const menu = useRef(null)
  const typed = useRef({ text: '', time: 0 })
  const id = useId()

  useLayoutEffect(() => {
    if (!open) return
    const position = () => {
      const rect = root.current.getBoundingClientRect()
      const above = rect.top - 86
      const below = window.innerHeight - rect.bottom - 16
      const popup = menu.current
      const up = below < Math.min(240, popup.scrollHeight) && above > below
      popup.dataset.up = String(up)
      popup.style.maxHeight = Math.max(48, Math.min(280, up ? above : below)) + 'px'
    }
    const outside = (event) => {
      if (!root.current.contains(event.target)) setCursor(null)
    }
    position()
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open])

  useLayoutEffect(() => {
    if (open) menu.current.children[active]?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [open, active])

  function choose(index) {
    setCursor(null)
    onChange(options[index].id)
  }

  function navigate(event) {
    const { key } = event
    if (key === 'Escape' && open) {
      event.stopPropagation()
      setCursor(null)
    } else if (key === 'Enter' || key === ' ') {
      if (open) choose(active)
      else setCursor(selected)
    } else if (key === 'Home') setCursor(0)
    else if (key === 'End') setCursor(options.length - 1)
    else if (key === 'ArrowDown') setCursor(Math.min(active + 1, options.length - 1))
    else if (key === 'ArrowUp') setCursor(Math.max(active - 1, 0))
    else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const time = Date.now()
      const text = (time - typed.current.time < 700 ? typed.current.text : '') + key.toLowerCase()
      typed.current = { text, time }
      const index = options.findIndex((item) => item.name.toLowerCase().startsWith(text))
      if (index >= 0) setCursor(index)
    } else return
    event.preventDefault()
  }

  return (
    <div className={'property-select ' + className} ref={root}>
      <span aria-hidden="true" className="property-caption">Property</span>
      <button type="button" role="combobox" aria-label={label} aria-expanded={open} aria-haspopup="listbox"
        aria-controls={open ? id : undefined} aria-activedescendant={open ? id + '-' + active : undefined}
        onClick={() => setCursor(open ? null : selected)} onKeyDown={navigate} onBlur={() => setCursor(null)}>
        <span>{options[selected].name}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="property-options" ref={menu} id={id} role="listbox" aria-label={label}
          onMouseDown={(event) => event.preventDefault()}>
          {options.map((item, index) => (
            <div role="option" id={id + '-' + index} key={item.id} aria-selected={selected === index}
              data-active={active === index} onClick={() => choose(index)}>
              {item.name}
              {selected === index && <Check size={17} aria-hidden="true" />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
