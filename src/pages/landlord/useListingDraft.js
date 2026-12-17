import { useCallback, useEffect, useRef, useState } from 'react'
import { newId } from '../../data/storage'
import { draftTransaction } from './listingDraft'

const unavailable = 'Draft storage unavailable. Stay on this page until you submit.'

export default function useListingDraft(source, form, step, pinMoved) {
  const [initial] = useState(form)
  const revision = useRef(source?.record?.revision)
  const clearing = useRef(false)
  const queue = useRef(Promise.resolve())
  const [error, setError] = useState(source?.unavailable ? unavailable : '')
  const [saved, setSaved] = useState(source?.record && { form, step, pinMoved })
  const changed = form !== initial || Boolean(source?.record)
  const busy = changed && (saved?.form !== form || saved?.step !== step || saved?.pinMoved !== pinMoved)

  const persist = useCallback((next) => {
    // A save can still be running when the landlord submits the form.
    if (!next) clearing.current = true
    queue.current = queue.current.then(async () => {
      try {
        await draftTransaction(source.key, revision.current, next)
        revision.current = next?.revision
        setSaved(next)
        setError('')
        return true
      } catch (failure) {
        if (!next) clearing.current = false
        setError(failure?.message?.startsWith('Draft changed') ? failure.message : unavailable)
        return false
      }
    })
    return queue.current
  }, [source])

  useEffect(() => {
    if (!source?.key || !busy) return
    const timer = setTimeout(() => {
      if (!clearing.current) persist({ form, step, pinMoved, revision: newId('draft') })
    }, 300)
    return () => clearTimeout(timer)
  }, [source, form, step, pinMoved, busy, persist])

  return { saved, busy, error, clear: () => persist(null) }
}
