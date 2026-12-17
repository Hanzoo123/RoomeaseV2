import { useEffect, useState, useRef } from 'react'
import { PanelsTopLeft, X, Maximize2, Minimize2 } from 'lucide-react'
import './preview.css'

import Classic from './Classic'
import Atelier from './Atelier'
import Orbit from './Orbit'
import Maison from './Maison'
import Lucent from './Lucent'

function Signature(props) {
  return <Classic {...props} signature />
}

const views = { Classic, Atelier, Orbit, Maison, Lucent, Signature }
function displayName(design) {
  return design === 'Signature' ? 'Classic × Maison' : design
}
const designs = Object.keys(views)
const roles = ['Admin', 'Boarder', 'Landlord']
function availableRoles(design) {
  return ['Maison', 'Lucent', 'Signature'].includes(design) ? roles.slice(1) : roles
}

function getChoice() {
  const [design, role] = location.hash.slice(1).toLowerCase().split('/')
  const chosen = designs.find((d) => d.toLowerCase() === design) || 'Signature'
  const available = availableRoles(chosen)
  return [chosen, available.find((r) => r.toLowerCase() === role) || available[0]]
}

function Selector({ options, active, label, select }) {
  return (
    <div className="chooser" role="group" aria-label={label}>
      {options.map((option, i) => (
        <button key={option} aria-pressed={active === option} onClick={() => select(option)}>
          {options === designs && <span>0{i + 1}</span>}
          {displayName(option)}
        </button>
      ))}
      <select aria-label={label} value={active} onChange={(e) => select(e.target.value)}>
        {options.map((option, i) => (
          <option key={option} value={option}>
            {options === designs ? '0' + (i + 1) + ' · ' : ''}
            {displayName(option)}
          </option>
        ))}
      </select>
    </div>
  )
}

function PreviewDetail({ info, close }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  return (
    <dialog
      className="preview-detail"
      aria-labelledby="preview-title"
      ref={dialog}
      onClose={close}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close()
      }}
    >
      <div>
        {info.photo && <img alt="" src={info.photo} />}
        <section>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X size={18} />
          </button>
          <small>RoomEase · Sample data</small>
          <h2 id="preview-title">{info.title}</h2>
          {info.rows.map((item, i) => {
            const [label, ...value] = item.split('|')
            return value.length ? (
              <div className="preview-row" key={i}>
                <span>{label}</span>
                <strong>{value.join(' ')}</strong>
              </div>
            ) : (
              <p key={i}>{label}</p>
            )
          })}
        </section>
      </div>
    </dialog>
  )
}

export default function App() {
  const [[design, role], setChoice] = useState(getChoice)
  const [info, setInfo] = useState(null)
  const [hide, setHide] = useState(false)
  useEffect(() => {
    const onChange = () => {
      setInfo(null)
      setChoice(getChoice())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  useEffect(() => {
    document.title = 'RoomEase • ' + displayName(design) + ' / ' + role
  }, [role, design])
  const Dashboard = views[design]
  return (
    <div className={'preview-shell theme-' + design} style={{ '--bar': hide ? '0px' : '52px' }}>
      {hide ? (
        <button className="preview-show" aria-label="Show prototype selector" onClick={() => setHide(false)}>
          <Minimize2 size={16} />
        </button>
      ) : (
        <header className="preview-toolbar">
          <div>
            <PanelsTopLeft size={17} /> <b>Prototypes</b>
          </div>
          <Selector
            options={designs}
            active={design}
            label="Design"
            select={(d) =>
              (location.hash =
                d.toLowerCase() + '/' + (availableRoles(d).includes(role) ? role : 'Boarder').toLowerCase())
            }
          />
          <Selector
            options={availableRoles(design)}
            active={role}
            label="Dashboard"
            select={(r) => (location.hash = design.toLowerCase() + '/' + r.toLowerCase())}
          />
          <div>
            <small>Sample data</small>
            <button
              aria-label="Hide prototype selector"
              title="Hide prototype selector"
              onClick={() => setHide(true)}
            >
              <Maximize2 size={15} />
            </button>
          </div>
        </header>
      )}
      {Dashboard && (
        <Dashboard
          key={design + role}
          role={role.toLowerCase()}
          open={(title, rows = [], photo) => setInfo({ title, rows, photo })}
        />
      )}
      {info && <PreviewDetail info={info} close={() => setInfo(null)} />}
    </div>
  )
}
