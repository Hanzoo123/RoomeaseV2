import { BASE_PATH } from '../../config/base'
import { USE_API } from '../../config/api'

// Photos are resized data URLs. Keep them out of the synchronous localStorage budget.
function openDrafts() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('roomease.listingDrafts.v1')
    request.onupgradeneeded = () => request.result.createObjectStore('drafts')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function draftKey(user) {
  return [BASE_PATH, USE_API ? 'api' : 'demo', user.dbId ?? user.id]
}

// Compare revisions in the same transaction as the write. A stale tab cannot
// overwrite a newer draft, or recreate one after another tab submitted it.
export async function draftTransaction(key, revision, next) {
  const db = await openDrafts()
  return new Promise((resolve, reject) => {
    const reading = next === undefined
    const tx = db.transaction('drafts', reading ? 'readonly' : 'readwrite')
    db.close()
    const store = tx.objectStore('drafts')
    const request = store.get(key)
    request.onsuccess = () => {
      if (reading) return
      if (request.result?.revision !== revision) {
        reject(new Error('Draft changed in another tab. Reload to see the latest draft.'))
        return
      }
      if (next === null) store.delete(key)
      else store.put(next, key)
    }
    tx.oncomplete = () => resolve(reading ? request.result : next)
    tx.onabort = () => reject(tx.error)
  })
}
