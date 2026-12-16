import { useLayoutEffect } from 'react'
import { Check, Monitor, Moon, Palette, RotateCcw, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { defaults } from '../../config/appearance'
import { USE_API } from '../../config/api'
import AccountHeading from './AccountHeading'
import './appearance.css'

const groups = [
  ['themeMode', 'Theme mode', [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]]],
  ['colorTheme', 'Color theme', [['blue', 'Modern Blue'], ['teal', 'Teal'], ['indigo', 'Indigo'], ['amber', 'Amber'], ['rose', 'Rose']]],
  ['fontSize', 'Font size', [['small', 'Small'], ['default', 'Default'], ['large', 'Large']]],
  ['density', 'Dashboard density', [['comfortable', 'Comfortable'], ['compact', 'Compact']]],
  ['sidebar', 'Sidebar', [['expanded', 'Expanded'], ['collapsed', 'Collapsed']]],
  ['motion', 'Animations', [['on', 'On'], ['reduced', 'Reduced motion']]],
]

export default function Appearance() {
  const { appearance, preview, setDraft, saveAppearance, dirty, saving } = useTheme()
  // Preview only while Settings is open. Committed preferences live in the account.
  useLayoutEffect(() => () => setDraft(null), [setDraft])
  return (
    <section id="appearance" className="ui-panel appearance">
      <div className="ui-panel-body">
        <AccountHeading icon={Palette}>Appearance</AccountHeading>
        <p>Preview changes instantly. {USE_API ? 'Save to use them across your devices.' : 'Demo preferences are saved in this browser.'}</p>
        {groups.map(([key, title, options]) => (
          <div key={key} role="radiogroup" aria-labelledby={`appearance-${key}`} className="appearance-group">
            <span id={`appearance-${key}`}>{title}</span>
            <div className="appearance-options">
              {options.map(([value, label, Icon]) => (
                <label key={value} data-palette={key === 'colorTheme' ? value : undefined}>
                  <input className="tw:sr-only" type="radio" disabled={saving} name={key} value={value}
                    checked={appearance[key] === value} onChange={() => preview({ [key]: value })} />
                  {Icon && <Icon size={16} aria-hidden="true" />}
                  {key === 'colorTheme' && <span className="appearance-dot" aria-hidden="true">
                    {appearance[key] === value && <Check size={15} strokeWidth={3} />}
                  </span>}
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
        <div className="appearance-actions">
          <button type="button" disabled={saving} onClick={() => preview(defaults)}>
            <RotateCcw size={15} aria-hidden="true" /> Reset to default
          </button>
          {dirty && <button type="button" disabled={saving} onClick={() => setDraft(null)}>Cancel</button>}
          <button type="button" className="ui-button ui-button-primary" disabled={!dirty || saving}
            onClick={() => saveAppearance()}>{saving ? 'Saving…' : 'Save preferences'}</button>
        </div>
      </div>
    </section>
  )
}
