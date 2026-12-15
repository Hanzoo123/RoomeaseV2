import { useSyncExternalStore } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { activeReservationFor, awaitingMoveIn } from '../../data/reservations'
import { loadJSON, saveJSON } from '../../data/storage'

const TASKS = ['Confirm arrival time', 'Review house rules', 'Arrange key pickup', 'Pack a valid ID']
const CHANGE = 'roomease:arrival'
const temporary = new Map()

function subscribe(listener) {
  window.addEventListener(CHANGE, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(CHANGE, listener)
    window.removeEventListener('storage', listener)
  }
}

// Keep the sidebar and dashboard in sync. Personal reminders never change a reservation.
export default function useArrival(assignment) {
  const { user } = useAuth()
  const { myReservations } = useData()
  const request = assignment ?? myReservations.find((item) => awaitingMoveIn(item) && activeReservationFor([item], item.listingId))
    ?? myReservations.find((item) => item.status === 'Approved' && item.stayStatus === 'moved_in')
    ?? myReservations.find((item) => item.status === 'Pending')

  const tasks = awaitingMoveIn(request) ? TASKS : []
  const key = tasks.length ? `roomease.arrival.${user.id}.${request.id}` : null
  const mask = useSyncExternalStore(subscribe, () => {
    const value = key ? temporary.get(key) ?? loadJSON(key, 0) : 0
    return Number.isInteger(value) ? value : 0
  })
  const done = tasks.map((_, index) => index).filter((index) => mask & (1 << index))

  function toggle(index) {
    if (!key) return
    const next = mask ^ (1 << index)
    if (saveJSON(key, next)) temporary.delete(key)
    else temporary.set(key, next)
    window.dispatchEvent(new Event(CHANGE))
  }

  return { request, tasks, done, toggle, percent: tasks.length ? 100 * done.length / tasks.length : 0 }
}
