import { useRef, useState } from 'react'
import { LocateFixed, MapPin } from 'lucide-react'

// Same coordinate envelope and precision as the listing API.
const validPin = ([lat, lng]) => lat >= 4.5 && lat <= 21.5 && lng >= 116 && lng <= 127
const roundPin = (pair) => pair.map((number) => Number(number.toFixed(6)))

export default function PinTools({ onPick }) {
  const [manual, setManual] = useState(false)
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [locating, setLocating] = useState(false)
  const [suggestion, setSuggestion] = useState(null)
  const trigger = useRef(null)

  function locate() {
    setMessage('')
    setSuggestion(null)
    setManual(false)
    if (!navigator.geolocation) {
      setMessage('Location is unavailable here. Enter coordinates or tap the map.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const pair = roundPin([coords.latitude, coords.longitude])
      setLocating(false)
      if (!validPin(pair)) return setMessage('This location is outside the Philippines. Place the pin manually.')
      // A device location may be approximate, or the owner could be away from the property.
      setSuggestion({ pair, accuracy: Math.ceil(coords.accuracy) })
    }, () => {
      setLocating(false)
      setMessage('Couldn’t access your location. Enter coordinates or tap the map.')
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })
  }

  function place() {
    const parts = text.trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*,\s*([0-9]+(?:\.[0-9]+)?)$/)
    const pair = suggestion?.pair ?? (parts && parts.slice(1).map(Number))
    if (!pair || !validPin(pair)) return setMessage('Enter latitude, longitude in the Philippines. For example, 10.6786, 124.8003.')
    onPick(roundPin(pair))
    setMessage('')
    setSuggestion(null)
    setManual(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return (
    <div className="tw:mb-3">
      <div className="tw:flex tw:flex-wrap tw:gap-2">
        <button type="button" ref={trigger} className="ui-button ui-button-secondary ui-button-small" disabled={locating} onClick={locate}>
          <LocateFixed size={16} aria-hidden="true" />{locating ? 'Locating…' : 'Use my location'}
        </button>
        <button type="button" className="ui-button ui-button-secondary ui-button-small" aria-expanded={manual}
          disabled={locating} onClick={() => { setManual(!manual); setSuggestion(null); setMessage('') }}>
          <MapPin size={16} aria-hidden="true" /> Enter coordinates
        </button>
      </div>
      {(manual || suggestion) && (
        <div className="tw:mt-3 tw:flex tw:flex-wrap tw:items-end tw:gap-2">
          {manual && (
            <label className="ui-small tw:min-w-0 tw:grow">
              Latitude, longitude
              <input className="ui-field tw:mt-1" placeholder="10.6786, 124.8003" value={text}
                onChange={(event) => { setMessage(''); setText(event.target.value) }}
                onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); place() } }} />
            </label>
          )}
          {suggestion && <p className="ui-small tw:mb-0" role="status">
            {suggestion.pair.join(', ')} · Accurate to about {suggestion.accuracy} m. Use this only if you’re at the property. Boarders will see this pin.
          </p>}
          <button type="button" className="ui-button ui-button-primary ui-button-small" onClick={place}>Place pin</button>
          {suggestion && <button type="button" className="ui-button ui-button-secondary ui-button-small" onClick={() => setSuggestion(null)}>Cancel</button>}
        </div>
      )}
      {message && <p role="alert" className="ui-small tw:mt-2 tw:mb-0 tw:text-danger">{message}</p>}
    </div>
  )
}
