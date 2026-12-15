import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LoaderCircle, MessageCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { formatDate, formatPeso } from '../../data/mockData'
import { formatMoveInAmount, moveInTotal } from '../../data/moveInCosts'
import { Modal, StatusPill } from '../ui'
import { TextArea } from '../ui/form'

const DECLINE_SUGGESTIONS = ['All rooms are taken for that month.', 'This room is for female boarders only.', 'Please visit first so we can talk about the terms.']

// Landlord view of one request, with approve / decline (and an optional reason) while it is pending.
// onDecide(status, note) resolves to { ok } or { ok: false, error }; the parent closes the dialog.
export default function ReservationDialog({ reservation, listingName, onClose, onDecide, leaving }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { listingById, startConversation } = useData()
  const isPending = reservation.status === 'Pending'
  const listing = listingById(reservation.listingId)
  const toast = useToast()
  const [declining, setDeclining] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(null)

  async function decide(status) {
    setBusy(status)
    const result = await onDecide(status, status === 'Declined' ? note.trim() : '').catch(() => null)
    setBusy(null)
    if (!result?.ok) {
      toast(result?.error ?? 'That didn’t save. Please try again.', 'error')
      return
    }
    toast(status === 'Approved' ? `Approved ${reservation.boarder}’s request. They’ve been notified.` : `Declined ${reservation.boarder}’s request.`, status === 'Approved' ? 'success' : 'info')
  }
  const spinner = (status) => busy === status && <LoaderCircle size={16} className="spin" aria-hidden="true" />

  async function messageBoarder() {
    const result = await startConversation({ listing, boarderId: reservation.boarderId, boarderDbId: reservation.boarderDbId, boarderName: reservation.boarder, landlordName: user.name })
    if (!result.ok) return toast(result.error, 'error')
    navigate(`/landlord/messages/${result.id}`)
  }
  const details = [
    ['Request', `#${reservation.id}`],
    ['Boarder', reservation.boarder],
    ...(reservation.boarderPhone ? [['Phone', reservation.boarderPhone]] : []),
    ...(reservation.boarderEmail ? [['Email', reservation.boarderEmail]] : []),
    ['Property', listingName],
    ...(reservation.roomName ? [['Room', `${reservation.roomName} · ${reservation.roomType}`]] : [['Room type', reservation.roomType]]),
    ['Requested on', formatDate(reservation.date)],
    ...(reservation.moveIn ? [['Move-in date', formatDate(reservation.moveIn)]] : []),
    ...(reservation.rent != null ? [[reservation.hasSnapshot ? 'Monthly rent at request' : 'Current listed monthly rent', formatPeso(reservation.rent)]] : []),
    ...(reservation.hasSnapshot ? [['Move-in total at request', formatMoveInAmount(moveInTotal(reservation))]] : []),
  ]

  return (
    <Modal
      title="Reservation request"
      leaving={leaving}
      onClose={() => !busy && onClose()}
      footer={
        isPending && declining ? (
          <>
            <button type="button" disabled={Boolean(busy)} onClick={() => setDeclining(false)} className="ui-button ui-button-secondary tw:me-auto">
              Back
            </button>
            <button type="button" aria-busy={busy === 'Declined'} onClick={() => decide('Declined')} className="ui-button ui-button-danger" disabled={Boolean(busy)}>
              {spinner('Declined')}
              Decline request
            </button>
          </>
        ) : isPending ? (
          <>
            {listing && (
              <button type="button" disabled={Boolean(busy)} onClick={messageBoarder} className="ui-button ui-button-secondary tw:me-auto">
                <MessageCircle size={16} aria-hidden="true" />
                Message
              </button>
            )}
            <button type="button" onClick={() => setDeclining(true)} className="ui-button ui-button-danger-outline" disabled={Boolean(busy)}>
              Decline
            </button>
            <button type="button" aria-busy={busy === 'Approved'} onClick={() => decide('Approved')} className="ui-button ui-button-primary" disabled={Boolean(busy)}>
              {spinner('Approved')}
              Approve
            </button>
          </>
        ) : (
          <>
            {listing && (
              <button type="button" disabled={Boolean(busy)} onClick={messageBoarder} className="ui-button ui-button-secondary tw:me-auto">
                <MessageCircle size={16} aria-hidden="true" />
                Message boarder
              </button>
            )}
            <button type="button" onClick={onClose} className="ui-button ui-button-secondary">
              Close
            </button>
          </>
        )
      }
    >
      <dl className="ui-small tw:mb-0 tw:wrap-anywhere">
        {details.map(([term, value]) => (
          <div key={term} className="tw:flex tw:justify-between tw:gap-4 tw:mb-2">
            <dt className="tw:font-normal tw:text-muted tw:shrink-0 tw:max-w-1/2">{term}</dt>
            <dd className="tw:font-medium tw:text-end tw:mb-0">{value}</dd>
          </div>
        ))}
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-4">
          <dt className="tw:font-normal tw:text-muted tw:shrink-0 tw:max-w-1/2">Status</dt>
          <dd className="tw:mb-0">
            <StatusPill status={reservation.status} />
          </dd>
        </div>
      </dl>
      {reservation.message && <blockquote className="ui-small tw:wrap-anywhere bg-page tw:rounded-xl tw:px-4 tw:py-2 tw:mt-4 tw:mb-0">“{reservation.message}”</blockquote>}
      {reservation.status === 'Declined' && reservation.landlordNote && (
        <p className="ui-small tw:wrap-anywhere tw:text-muted tw:border-t tw:pt-4 tw:mt-4 tw:mb-0">
          <strong className="tw:text-ink">Your reason:</strong> {reservation.landlordNote}
        </p>
      )}
      {isPending && declining && (
        <div className="tw:border-t tw:pt-4 tw:mt-4">
          <p className="ui-small tw:font-medium tw:mb-2">Tell {reservation.boarder.split(' ')[0]} why (optional)</p>
          <div className="tw:flex tw:flex-wrap tw:gap-2 tw:mb-2" aria-label="Common reasons">
            {DECLINE_SUGGESTIONS.map((text) => (
              <button key={text} type="button" className="ui-button ui-button-small ui-button-secondary tw:rounded-full" disabled={Boolean(busy)} onClick={() => setNote(text)}>
                {text}
              </button>
            ))}
          </div>
          <TextArea
            id="decline-note"
            label="Reason shown to the boarder"
            rows={2}
            maxLength={300}
            placeholder="A short, kind reason helps them look elsewhere sooner."
            disabled={Boolean(busy)}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      )}
    </Modal>
  )
}
