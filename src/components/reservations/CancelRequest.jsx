import { useState } from 'react'
import { createPortal } from 'react-dom'
import { LoaderCircle } from 'lucide-react'
import { useData } from '../../context/DataContext'
import { useToast } from '../../context/ToastContext'
import { useLingering } from '../../hooks/useMotion'
import { Modal } from '../ui'
import RequestSummary from './RequestSummary'

// Render above the sticky room panel, keeping the signed-in theme and focus return.
export default function CancelRequest({ reservation, className = '' }) {
  const { listingById, setReservationStatus } = useData()
  const [host, setHost] = useState(null)
  const [dialog, leaving] = useLingering(host)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function confirmCancel() {
    if (busy) return
    setBusy(true)
    try {
      const result = await setReservationStatus(reservation, 'Cancelled')
      if (result.ok) setHost(null)
      toast(result.ok ? 'Reservation request cancelled.' : result.error, result.ok ? 'info' : 'error')
    } catch {
      toast('Couldn’t cancel the request. Try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className={`ui-button ui-button-danger-outline ${className}`}
        onClick={(event) => setHost(event.currentTarget.closest('.site'))}>
        Cancel request
      </button>
      {dialog && createPortal(
        <Modal title="Cancel this request?" leaving={leaving} onClose={() => !busy && setHost(null)}
          footer={
            <>
              <button type="button" onClick={() => setHost(null)} className="ui-button ui-button-secondary" disabled={busy}>Keep request</button>
              <button type="button" onClick={confirmCancel} aria-busy={busy} className="ui-button ui-button-danger" disabled={busy}>
                {busy && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                Cancel request
              </button>
            </>
          }>
          <RequestSummary reservation={reservation}>{listingById(reservation.listingId)?.name ?? reservation.listingName ?? 'Boarding house'}</RequestSummary>
          <p className="ui-small tw:text-muted tw:mb-0">The landlord will be notified. To request this room again, you’ll need to submit a new request.</p>
        </Modal>, dialog,
      )}
    </>
  )
}
