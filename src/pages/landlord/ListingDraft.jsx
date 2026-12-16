import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FilePenLine, RotateCcw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { PageSkeleton } from '../../components/ui/feedback'
import { draftKey, draftTransaction } from './listingDraft'
import './listing-draft.css'

function DraftLoader({ children, summary = false }) {
  const { user } = useAuth()
  const { id, dbId } = user
  const [state, setState] = useState(null)
  useEffect(() => {
    let active = true
    const key = draftKey({ id, dbId })
    draftTransaction(key).then(
      (record) => { if (active) setState({ key, record }) },
      () => { if (active) setState({ unavailable: true }) },
    )
    return () => { active = false }
  }, [id, dbId])
  if (!state) return summary ? null : <PageSkeleton />
  if (summary) {
    if (!state.record) return null
    const { form, step } = state.record
    return (
      <Link className="draft-resume" to="/landlord/add-listing">
        <FilePenLine size={20} aria-hidden="true" />
        <span><b>{form.name.trim() || 'Untitled boarding house'}</b> · Draft on this device · Step {step + 1} of 4</span>
        <strong>Resume draft <ArrowRight size={16} aria-hidden="true" /></strong>
      </Link>
    )
  }
  return children(state, () => setState({ key: state.key, generation: (state.generation ?? 0) + 1 }))
}

export function NewListing({ children }) {
  const { user } = useAuth()
  return <DraftLoader key={user.id}>{children}</DraftLoader>
}

export function ResumeDraft() {
  return <DraftLoader summary />
}

export function DraftStatus({ draft, saving, onReset }) {
  const { error, saved, busy, clear } = draft
  const [discarding, setDiscarding] = useState(false)
  async function discard() {
    if (!window.confirm('Delete this draft and its photos from this browser?')) return
    setDiscarding(true)
    if (await clear()) onReset()
    else setDiscarding(false)
  }
  return (
    <div className="draft-status">
      <span role="status" className={error ? 'tw:text-danger' : ''}>
        {error || (busy ? 'Saving draft…' : saved ? 'Draft saved in this browser' : 'Drafts save automatically in this browser')}
      </span>
      {saved && !error && (
        <button type="button" disabled={busy || saving || discarding} onClick={discard}>
          <RotateCcw size={14} aria-hidden="true" /> Start over
        </button>
      )}
    </div>
  )
}
