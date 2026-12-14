import { useEffect, useId, useRef, useState } from 'react'
import { BedDouble, Building2, Check, MapPin, Mic, Search, SlidersHorizontal, Square, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AREAS, ROOM_TYPES, formatPeso } from '../../data/mockData'
import { useLingering } from '../../hooks/useMotion'
import SearchSuggestions from './SearchSuggestions'
import './HeroSearch.css'

const shortLabels = { location: 'Area', roomType: 'Type', max: 'Rent', available: 'Beds' }
const choices = (values) => values.map((value) => [value, value])
const filters = [
  { key: 'location', label: 'Location', icon: MapPin, options: [['', 'All of Baybay City'], ...choices(AREAS)] },
  { key: 'roomType', label: 'Room type', icon: Building2, options: [['', 'All room types'], ...choices(ROOM_TYPES)] },
  { key: 'max', label: 'Budget', icon: Wallet, options: [['', 'Any monthly rent'], ...[2000, 3000, 4000].map((rent) => [String(rent), `Up to ${formatPeso(rent)}`])] },
  { key: 'available', label: 'Availability', icon: BedDouble, options: [['', 'All houses'], ['1', 'Open beds only']] },
]

function VoiceSearch({ onResult }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const session = useRef(null)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => session.current?.abort(), [])
  if (!Recognition) return null

  function toggle() {
    if (session.current) {
      session.current.stop()
      return
    }
    setError('')
    try {
      const speech = new Recognition()
      speech.lang = 'en-PH'
      speech.onresult = (event) => onResult(event.results[0][0].transcript)
      speech.onerror = (event) => {
        if (event.error !== 'aborted') setError('Voice search unavailable. Check microphone access or type your search.')
      }
      speech.onend = () => {
        session.current = null
        setListening(false)
      }
      speech.start()
      session.current = speech
      setListening(true)
    } catch {
      setError('Voice search unavailable. Type your search instead.')
    }
  }

  return (
    <>
      <button type="button" className="hs-voice" aria-label={listening ? 'Stop listening' : 'Voice search'} onClick={toggle}>
        {listening ? <Square size={16} fill="currentColor" /> : <Mic size={19} />}
      </button>
      {error && <button type="button" className="hs-error" onClick={() => setError('')}><span role="alert">{error}</span> ×</button>}
    </>
  )
}

export default function HeroSearch({ params, onMore, filterCount = 0 }) {
  const navigate = useNavigate()
  const id = useId()
  const input = useRef(null)
  const [query, setQuery] = useState(params?.get('q') ?? '')
  const [selected, setSelected] = useState(() =>
    Object.fromEntries(filters.map(({ key }) => [key, params?.get(key) || ''])),
  )
  const [open, setOpen] = useState(null)
  const [above, setAbove] = useState(false)

  const suggesting = open === 'suggestions'
  const [showPanel, leaving] = useLingering(suggesting)

  function suggestionKeys(event) {
    if (!suggesting) return
    if (event.key === 'Escape') {
      event.preventDefault()
      input.current.focus({ preventScroll: true })
      setOpen(null)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const links = [...event.currentTarget.querySelectorAll('.suggestion-link')]
    if (!links.length) return
    event.preventDefault()
    const index = links.indexOf(event.target)
    const next = index + (event.key === 'ArrowDown' ? 1 : -1)
    const target = index === -1 && event.key === 'ArrowUp' ? links.at(-1) : links[next] ?? input.current
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  function searchParams() {
    // Keep advanced filters, sort order and map settings on the results page.
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries({ q: query.trim(), ...selected })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }

  function submit(event) {
    event.preventDefault()
    setOpen(null)
    const next = searchParams()
    const url = `/rooms${next.size ? `?${next}` : ''}`
    const showResults = event.nativeEvent.submitter?.name === 'showResults'
    navigate(!params && (showResults || next.size > 0) ? url + '#room-results' : url, params
      ? { replace: true, state: { scrollToId: 'room-results' } }
      : { viewTransition: true })
  }

  function close(group) {
    setOpen(null)
    group.querySelector('button').focus({ preventScroll: true })
  }

  const chosen = params ? [] : filters.filter(({ key }) => selected[key])
  const compact = chosen.length >= 3
  return (
    <form className={compact ? 'hero-search is-compact' : 'hero-search'} role="search" onSubmit={submit}
      onKeyDown={suggestionKeys}
      onBlur={(event) => {
        if (suggesting && !event.currentTarget.contains(event.relatedTarget)) setOpen(null)
      }}
      onFocus={(event) => {
        if (suggesting && event.target !== input.current && !event.target.closest('.hs-suggestions')) setOpen(null)
      }}
    >
      <label className="hs-query">
        <input ref={input} name="q" value={query} type="search" aria-label="Search by house name, street or barangay"
          placeholder=" " autoComplete="off" aria-controls={suggesting ? id : undefined}
          aria-description="Use the arrow keys to browse suggestions. Press Enter to open a house or Escape to close suggestions."
          onFocus={() => setOpen('suggestions')}
          onClick={() => setOpen('suggestions')}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen('suggestions')
          }}
        />
        <span aria-hidden="true">
          <span>House name, street or barangay</span>
          <span>Try “Poblacion”</span>
          <span>Try “San Isidro”</span>
        </span>
      </label>
      {filters.map(({ key, label, icon: Icon, options }) => {
        const expanded = open === key
        const value = selected[key] || ''
        const text = options.find(([v]) => v === value)?.[1] ?? (key === 'max' ? `Up to ${formatPeso(value)}` : value)
        return (
          <div key={key} className="hs-filter"
            onBlur={(event) => {
              if (expanded && !event.currentTarget.contains(event.relatedTarget)) setOpen(null)
            }}
            onKeyDown={(event) => {
              if (expanded && event.key === 'Escape') close(event.currentTarget)
            }}
          >
            <button type="button" className="hs-trigger" aria-label={value ? `${label}: ${text}` : label}
              aria-expanded={expanded} aria-controls={id + key} data-selected={!!value}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                const bottom = event.currentTarget.getBoundingClientRect().bottom
                if (!expanded) setAbove(window.innerHeight - bottom < 325 && bottom > 390)
                setOpen(expanded ? null : key)
              }}
            >
              <Icon size={19} />
              <span><span>{value ? text : label}</span></span>
              {!params && <small aria-hidden="true">{shortLabels[key]}</small>}
            </button>
            <div id={id + key} className="hs-options" role="group" aria-label={label} inert={!expanded} data-above={above}>
              <strong>{label}</strong>
              {options.map(([option, name]) => (
                <button key={option} type="button" aria-pressed={value === option}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(event) => {
                    setSelected({ ...selected, [key]: option })
                    close(event.currentTarget.closest('.hs-filter'))
                  }}
                >
                  <Icon size={17} /> {name} {value === option && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>
        )
      })}
      {onMore && (
        <button type="button" className="hs-more" aria-label={`More filters (${filterCount} active)`}
          aria-haspopup="dialog" onClick={() => onMore(searchParams())}>
          <SlidersHorizontal size={19} />
          <span>Filters</span>
          {filterCount > 0 && <b>{filterCount}</b>}
        </button>
      )}
      <VoiceSearch onResult={(text) => {
        setQuery(text)
        input.current.focus()
      }} />
      <button className="hs-submit" type="submit" aria-label="Search rooms"><Search size={21} />{!params && <span>Search</span>}</button>
      {chosen.length > 0 && (
        <output className="hs-summary">
          {chosen.map(({ key, options }) => options.find(([value]) => value === selected[key])?.[1]).join(' · ')}
        </output>
      )}
      {showPanel && <SearchSuggestions id={id} params={searchParams()} leaving={leaving} />}
    </form>
  )
}
