import { deletionConfirmed } from '../api/response'
import { reservationTerms } from '../data/moveInCosts'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  ACTIVITY,
  AREA_CENTERS,
  BAYBAY_CENTER,
  CONTACT_MESSAGES,
  CONVERSATIONS,
  INITIAL_FAVORITES,
  INITIAL_RECENTLY_VIEWED,
  LISTINGS,
  NOTIFICATIONS,
  OTHER_LANDLORDS,
  RESERVATIONS,
  REVIEWS,
  SHARED_ROOM_TYPES,
} from '../data/mockData'
import { loadJSON, newId, saveJSON } from '../data/storage'
import { countListingView, fetchPublicListings } from '../api/listings'
import { confirmMyAvailability, deleteMyListing, fetchMyListings, saveMyListing, saveInventoryRoom, updateMyRoom } from '../api/landlord'
import { cancelReservation, changeStay, decideReservation, fetchFavorites, fetchIncomingReservations, fetchMyReservations, requestRoom, saveFavorite } from '../api/reservations'
import {
  dismissNotification,
  fetchConversations,
  fetchNotifications,
  openConversation,
  readAllNotifications,
  readNotification,
  sendContact,
} from '../api/messages'
import { heldBeds, roomsFromTotals, summarizeRooms } from '../data/rooms'
import { activeReservationFor, hasStayed, reservationLink } from '../data/reservations'
import { USE_API } from '../config/api'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import usePolled from './usePolled'

// Stand-in for a backend: app data lives here and is saved to localStorage, so both roles
// see the same listings, reservations, reviews and messages in this browser. Other tabs pick
// up changes through the `storage` event, so two signed-in tabs stay in sync.
// With the API on (USE_API), all of it comes from MySQL instead (phases 2–5), notification
// settings included; what stays here is per browser: the compare list and recently viewed rooms.
const DATA_KEY = 'roomease.data.v3'
const DataContext = createContext(null)

const DEFAULT_PREFERENCES = { emailUpdates: true, reservationAlerts: true, listingTips: false }
export const MAX_COMPARE = 3
// The API's lists in the { ok, data } shape usePolled expects.
const loadPublicListings = async () => {
  const result = await fetchPublicListings()
  return result.ok ? { ok: true, data: result.listings } : result
}
const loadMyListings = async () => {
  const result = await fetchMyListings()
  return result.ok ? { ok: true, data: result.listings } : result
}
// Chats and notifications reload more often than the rest, so they feel live.
const CONVERSATIONS_RECHECK_MS = 20 * 1000
const NOTIFICATIONS_RECHECK_MS = 30 * 1000

function seedState() {
  return {
    listings: LISTINGS,
    reservations: RESERVATIONS,
    notifications: NOTIFICATIONS,
    reviews: REVIEWS,
    conversations: CONVERSATIONS,
    favorites: INITIAL_FAVORITES,
    recentlyViewed: INITIAL_RECENTLY_VIEWED,
    compare: {},
    preferences: {},
    activity: ACTIVITY,
    contactMessages: CONTACT_MESSAGES,
  }
}

// Fills in fields added after a listing was saved, so older saved data keeps working.
function normalizeListing(listing) {
  // Seed totals can overstate beds in single rooms. Use the same inventory as approvals.
  const rooms = listing.rooms ?? roomsFromTotals(listing)
  const { availableRooms, availableSlots, totalRooms } = summarizeRooms(rooms)
  return {
    ...listing,
    photos: listing.photos ?? (listing.photo ? [listing.photo] : []),
    coords: listing.coords ?? AREA_CENTERS[listing.area] ?? BAYBAY_CENTER,
    views: listing.views ?? 0,
    approval: listing.approval ?? 'Pending',
    removed: listing.removed ?? false,
    rejectionReason: listing.rejectionReason ?? null,
    houseRules: listing.houseRules ?? [],
    utilities: listing.utilities ?? [],
    paymentMethods: listing.paymentMethods ?? [],
    genderPolicy: listing.genderPolicy ?? 'any',
    curfew: listing.curfew ?? null,
    minimumStayMonths: listing.minimumStayMonths ?? null,
    visitorsAllowed: listing.visitorsAllowed ?? null,
    petsAllowed: listing.petsAllowed ?? null,
    cookingAllowed: listing.cookingAllowed ?? null,
    roomTypes: listing.roomTypes ?? [listing.roomType],
    rooms, availableRooms, availableSlots, totalRooms,
  }
}

function hydrate(saved) {
  const state = { ...seedState(), ...saved }
  // Upgrade only known demo records. Never guess a replacement for a missing room.
  const reservations = state.reservations.map((item) => {
    if (item.roomId || item.stayStatus) return item
    const seed = RESERVATIONS.find((r) => r.id === item.id && r.status === item.status && r.listingId === item.listingId)
    return seed && (seed.roomId || seed.stayStatus) ? { ...seed, ...item } : item
  })
  return { ...state, listings: state.listings.map(normalizeListing), reservations }
}

const heldConflict = { ok: false, error: 'The bed count must include reserved and moved-in boarders.' }

function withRoomChange(listing, roomId, changes) {
  const rooms = listing.rooms.map((room) => (room.id === roomId ? { ...room, ...changes } : room))
  return { ...listing, rooms, ...summarizeRooms(rooms) }
}

const now = () => new Date().toISOString()
// Local calendar date (YYYY-MM-DD), not UTC.
const today = () => new Date().toLocaleDateString('en-CA')

function notification(userId, title, body, link) {
  return { id: newId('n'), userId, date: now(), title, body, link, read: false }
}

// One audit-log entry. `targetLabel` keeps the name as it was, so the log still reads well after a rename.
function logEntry(actor, action, targetType, targetId, targetLabel, detail = null) {
  return {
    id: newId('a'),
    date: now(),
    actorId: actor?.id ?? null,
    actorName: actor?.name ?? 'System',
    actorRole: actor?.role ?? 'system',
    action,
    targetType,
    targetId,
    targetLabel,
    detail,
  }
}

const withLog = (activity, entry) => [entry, ...activity].slice(0, 400)
const ADMINS = 'role:admin'

function lastMessageDate(conversation) {
  return conversation.messages.at(-1)?.date ?? ''
}

export function DataProvider({ children }) {
  const { user, findAccount, updatePreferences } = useAuth()
  const [state, setState] = useState(() => hydrate(loadJSON(DATA_KEY, {})))
  const persistedState = useRef(null)

  useEffect(() => {
    if (persistedState.current === state) return
    persistedState.current = null
    if (!saveJSON(DATA_KEY, state)) window.dispatchEvent(new Event('roomease:storage-full'))
  }, [state])

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== DATA_KEY || !event.newValue) return
      try {
        persistedState.current = hydrate(JSON.parse(event.newValue))
        setState(persistedState.current)
      } catch {
        persistedState.current = null
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Recipes return only the slices they change; returning {} leaves state untouched (no re-render).
  const update = useCallback(
    (recipe) =>
      setState((current) => {
        const changes = recipe(current)
        return Object.keys(changes).length ? { ...current, ...changes } : current
      }),
    [],
  )

  // Confirm the demo write before the heart changes or a success toast appears.
  const toggleFavorite = useCallback((userId, listingId) => {
    const mine = state.favorites[userId] ?? []
    const next = mine.includes(listingId) ? mine.filter((id) => id !== listingId) : [...mine, listingId]
    const updated = { ...state, favorites: { ...state.favorites, [userId]: next } }
    if (!saveJSON(DATA_KEY, updated)) {
      window.dispatchEvent(new Event('roomease:storage-full'))
      return false
    }
    persistedState.current = updated
    setState(updated)
    return true
  }, [state])

  // Counts a view only when the boarder opens a different listing than last time.
  const recordView = useCallback(
    (userId, listingId) =>
      update(({ recentlyViewed, listings }) => {
        const mine = recentlyViewed[userId] ?? []
        if (mine[0] === listingId) return {}
        return {
          recentlyViewed: { ...recentlyViewed, [userId]: [listingId, ...mine.filter((id) => id !== listingId)].slice(0, 10) },
          listings: listings.map((item) => (item.id === listingId ? { ...item, views: item.views + 1 } : item)),
        }
      }),
    [update],
  )

  const toggleCompare = useCallback(
    (userId, listingId, roomId) =>
      update(({ compare }) => {
        const mine = compare[userId] ?? []
        const remaining = mine.filter((entry) => (entry.listingId ?? entry) !== listingId)
        if (remaining.length !== mine.length) return { compare: { ...compare, [userId]: remaining } }
        if (mine.length >= MAX_COMPARE) return {}
        return { compare: { ...compare, [userId]: [...mine, { listingId, roomId }] } }
      }),
    [update],
  )

  const clearCompare = useCallback((userId) => update(({ compare }) => ({ compare: { ...compare, [userId]: [] } })), [update])

  const createReservation = useCallback(
    ({ boarder, listing, room, moveIn, message }) =>
      update(({ reservations, notifications }) => {
        const roomType = room?.type ?? listing.roomType
        const reservation = {
          id: newId('r'),
          date: today(),
          boarderId: boarder.id,
          boarder: boarder.name,
          listingId: listing.id,
          roomId: room?.id ?? null,
          roomName: room?.name ?? null,
          rent: room.rent,
          moveInCosts: reservationTerms(room).expectedMoveInCosts,
          hasSnapshot: true,
          roomType,
          moveIn,
          message,
          status: 'Pending',
        }
        return {
          reservations: [reservation, ...reservations],
          notifications: [
            notification(listing.ownerId, 'New reservation request', `${boarder.name} wants a ${roomType} at ${listing.name}.`, '/landlord/reservations'),
            notification(boarder.id, 'Reservation request sent', `Your request for ${listing.name} is waiting for the landlord’s response.`, reservationLink(reservation.id)),
            ...notifications,
          ],
        }
      }),
    [update],
  )

  const setReservationStatus = useCallback(
    (actor, reservationId, status, note = '') =>
      update(({ reservations, notifications, listings, activity }) => {
        const reservation = reservations.find((item) => item.id === reservationId)
        if (reservation?.status !== 'Pending') return {}
        const listing = listings.find((item) => item.id === reservation.listingId)
        const listingName = listing?.name ?? 'the boarding house'
        const message =
          status === 'Cancelled'
            ? notification(listing?.ownerId, 'Reservation cancelled', `${reservation.boarder} cancelled their request for ${listingName}.`, '/landlord/reservations')
            : notification(
                reservation.boarderId,
                `Reservation ${status.toLowerCase()}`,
                status === 'Approved'
                  ? `Good news! ${listingName} approved your request. Contact the landlord to arrange your move-in.`
                  : `${listingName} declined your request${note ? `: “${note}”` : '.'} You can browse other rooms.`,
                reservationLink(reservationId),
              )
        const approvedRoom = status === 'Approved' && listing?.rooms.find((r) => r.id === reservation.roomId)
        if (status === 'Approved' && (!approvedRoom?.isOpen || approvedRoom.slotsTaken >= approvedRoom.capacity)) return {}
        return {
          listings: approvedRoom ? listings.map((l) => l.id === listing.id ? withRoomChange(l, approvedRoom.id, { slotsTaken: approvedRoom.slotsTaken + 1 }) : l) : listings,
          reservations: reservations.map((item) =>
            item.id === reservationId ? { ...item, status, ...(approvedRoom && { stayStatus: 'reserved' }), landlordNote: status === 'Declined' ? note || null : item.landlordNote ?? null, decidedAt: now() } : item,
          ),
          notifications: [message, ...notifications],
          activity: withLog(activity, logEntry(actor, `reservation.${status.toLowerCase()}`, 'reservation', reservationId, `${reservation.boarder} · ${listingName}`, note || null)),
        }
      }),
    [update],
  )

  // New listings go to the admin queue. Editing a listing that was sent back resubmits it.
  const saveListing = useCallback(
    (actor, form, listingId) => {
      const id = listingId ?? newId('l')
      const rooms = form.rooms.map((room) => (room.id ? room : { ...room, id: newId('r') }))
      const fields = { ...form, rooms, ...summarizeRooms(rooms) }
      update(({ listings, notifications, activity }) => {
        if (listingId) {
          const existing = listings.find((item) => item.id === listingId)
          if (!existing) return {}
          const resubmit = existing.approval === 'Rejected'
          return {
            listings: listings.map((item) =>
              item.id === listingId ? { ...item, ...fields, ...(resubmit ? { approval: 'Pending', rejectionReason: null, submittedAt: now(), moderatedAt: null } : {}) } : item,
            ),
            notifications: resubmit
              ? [notification(ADMINS, 'Listing resubmitted', `${actor.name} updated ${fields.name} after it was sent back.`, `/admin/listings/${listingId}`), ...notifications]
              : notifications,
            activity: withLog(activity, logEntry(actor, resubmit ? 'listing.resubmitted' : 'listing.updated', 'listing', listingId, fields.name)),
          }
        }
        const listing = normalizeListing({
          ...fields,
          id,
          ownerId: actor.id,
          city: 'Baybay City',
          approval: 'Pending',
          submittedAt: now(),
          views: 0,
          art: { house: listings.length % 3, room: SHARED_ROOM_TYPES.includes(fields.roomType) ? 'bunk' : 'single' },
        })
        return {
          listings: [listing, ...listings],
          notifications: [
            notification(actor.id, 'Listing submitted for review', `${fields.name} will be visible to boarders once an admin approves it.`, `/landlord/listings/${id}`),
            notification(ADMINS, 'New listing to review', `${actor.name} submitted ${fields.name}.`, `/admin/listings/${id}`),
            ...notifications,
          ],
          activity: withLog(activity, logEntry(actor, 'listing.submitted', 'listing', id, fields.name)),
        }
      })
      return id
    },
    [update],
  )

  // For actions that live outside this store (e.g. deactivating an account in AuthContext).
  const logEvent = useCallback(
    (actor, action, targetType, targetId, targetLabel, detail) =>
      update(({ activity }) => ({ activity: withLog(activity, logEntry(actor, action, targetType, targetId, targetLabel, detail)) })),
    [update],
  )

  const sendContactMessage = useCallback(
    (fields) =>
      update(({ contactMessages, notifications }) => ({
        contactMessages: [{ id: newId('cm'), date: now(), read: false, ...fields }, ...contactMessages],
        notifications: [notification(ADMINS, 'New contact message', `${fields.name}: ${fields.topic}`, '/admin/inbox'), ...notifications],
      })),
    [update],
  )

  const deleteListing = useCallback(
    (actor, listingId) =>
      update(({ listings, activity }) => {
        const listing = listings.find((item) => item.id === listingId)
        return {
          listings: listings.filter((item) => item.id !== listingId),
          activity: withLog(activity, logEntry(actor, 'listing.deleted', 'listing', listingId, listing?.name ?? 'Listing')),
        }
      }),
    [update],
  )

  // One room's occupied beds or open/closed, and the listing's totals with it.
  const updateRoom = useCallback(
    (listingId, roomId, changes) =>
      update(({ listings }) => ({ listings: listings.map((item) => (item.id === listingId ? withRoomChange(item, roomId, changes) : item)) })),
    [update],
  )

  // One review per boarder per listing; saving again edits it.
  const saveReview = useCallback(
    (author, listing, { rating, comment }) =>
      update(({ reviews, notifications, reservations }) => {
        if (!hasStayed(reservations, author.id, listing.id)) return {}
        const existing = reviews.find((item) => item.listingId === listing.id && item.userId === author.id)
        if (existing) {
          return { reviews: reviews.map((item) => (item.id === existing.id ? { ...item, rating, comment, date: now() } : item)) }
        }
        const created = { id: newId('v'), listingId: listing.id, userId: author.id, name: author.name, rating, comment, date: now(), reply: null }
        return {
          reviews: [created, ...reviews],
          notifications: [
            notification(listing.ownerId, 'New review', `${author.name} rated ${listing.name} ${rating} out of 5.`, `/landlord/listings/${listing.id}`),
            ...notifications,
          ],
        }
      }),
    [update],
  )

  const deleteReview = useCallback((reviewId) => update(({ reviews }) => ({ reviews: reviews.filter((item) => item.id !== reviewId) })), [update])

  const replyToReview = useCallback(
    (reviewId, text) =>
      update(({ reviews }) => ({
        reviews: reviews.map((item) => (item.id === reviewId ? { ...item, reply: text ? { text, date: now() } : null } : item)),
      })),
    [update],
  )

  // Returns the conversation id for this boarder and listing, creating it if needed.
  const startConversation = useCallback(
    ({ listing, boarderId, boarderName, landlordName }, existing) => {
      if (existing) return existing.id
      const id = newId('c')
      update(({ conversations }) => ({
        conversations: [
          { id, listingId: listing.id, boarderId, boarderName, landlordId: listing.ownerId, landlordName, lastRead: {}, messages: [] },
          ...conversations,
        ],
      }))
      return id
    },
    [update],
  )

  const sendMessage = useCallback(
    (senderId, conversationId, text) =>
      update(({ conversations }) => {
        const date = now()
        return {
          conversations: conversations.map((item) =>
            item.id === conversationId
              ? { ...item, messages: [...item.messages, { id: newId('m'), senderId, text, date }], lastRead: { ...item.lastRead, [senderId]: date } }
              : item,
          ),
        }
      }),
    [update],
  )

  const markConversationRead = useCallback(
    (userId, conversationId) =>
      update(({ conversations }) => {
        const conversation = conversations.find((item) => item.id === conversationId)
        const latest = conversation && lastMessageDate(conversation)
        if (!conversation || !latest || (conversation.lastRead[userId] ?? '') >= latest) return {}
        return {
          conversations: conversations.map((item) => (item.id === conversationId ? { ...item, lastRead: { ...item.lastRead, [userId]: latest } } : item)),
        }
      }),
    [update],
  )

  const markNotificationRead = useCallback(
    (notificationId) =>
      update(({ notifications }) => ({ notifications: notifications.map((item) => (item.id === notificationId ? { ...item, read: true } : item)) })),
    [update],
  )

  const markAllRead = useCallback(
    (userIds) => update(({ notifications }) => ({ notifications: notifications.map((item) => (userIds.includes(item.userId) ? { ...item, read: true } : item)) })),
    [update],
  )

  const deleteNotification = useCallback(
    (notificationId) => update(({ notifications }) => ({ notifications: notifications.filter((item) => item.id !== notificationId) })),
    [update],
  )

  const setPreferences = useCallback(
    (userId, changes) =>
      update(({ preferences }) => ({ preferences: { ...preferences, [userId]: { ...DEFAULT_PREFERENCES, ...preferences[userId], ...changes } } })),
    [update],
  )

  // ---------- From the API (USE_API) ----------
  // Each list loads at start, when the tab regains focus and every minute (see usePolled), for
  // the account it belongs to. Writes wait for the API and then update the list they changed.
  const role = USE_API ? user?.role : null
  const isLandlord = role === 'landlord'
  const isBoarder = role === 'boarder'
  const publicApi = usePolled(USE_API ? 'public' : null, loadPublicListings)
  const mineApi = usePolled(isLandlord ? user.id : null, loadMyListings)
  const incomingApi = usePolled(isLandlord ? user.id : null, fetchIncomingReservations)
  const requestsApi = usePolled(isBoarder ? user.id : null, fetchMyReservations)
  const favoritesApi = usePolled(isBoarder ? user.id : null, fetchFavorites)
  const conversationsApi = usePolled(role ? user.id : null, fetchConversations, CONVERSATIONS_RECHECK_MS)
  const notificationsApi = usePolled(role ? user.id : null, fetchNotifications, NOTIFICATIONS_RECHECK_MS)
  const { reload: reloadPublic } = publicApi
  const { reload: reloadMine, mutate: mutateMine } = mineApi
  const { reload: reloadIncoming, mutate: mutateIncoming } = incomingApi
  const { mutate: mutateRequests, reload: reloadRequests } = requestsApi
  const { reload: reloadFavorites, mutate: mutateFavorites } = favoritesApi
  const { mutate: mutateConversations } = conversationsApi
  const { reload: reloadNotifications, mutate: mutateNotifications } = notificationsApi

  // Puts a listing the API just sent back in place (or first, if it's new).
  const putMine = useCallback(
    (listing) =>
      mutateMine((listings) => (listings.some((item) => item.dbId === listing.dbId) ? listings.map((item) => (item.dbId === listing.dbId ? listing : item)) : [listing, ...listings])),
    [mutateMine],
  )
  const putReservation = (mutate) => (reservation) => mutate((list) => (list.some((item) => item.id === reservation.id) ? list.map((item) => (item.id === reservation.id ? reservation : item)) : [reservation, ...list]))

  // Saving, deleting and room changes resolve to { ok, … } or { ok: false, error, fields }.
  const saveOwnListing = useCallback(
    async (actor, fields, existing) => {
      if (!USE_API) {
        let rooms = fields.rooms
        if (existing) {
          const current = state.listings.find((l) => l.id === existing.id)?.rooms ?? []
          const original = new Map(existing.rooms.map((room) => [room.id, room]))
          const live = new Map(current.map((room) => [room.id, room]))
          const conflict = { ok: false, error: 'Room inventory changed. Reload the listing before editing bed counts.' }
          if (original.size !== live.size || current.some((room) => !original.has(room.id))) return conflict
          for (const room of current) {
            const before = original.get(room.id)
            const changed = ['name', 'type', 'capacity', 'description'].some((key) => (room[key] ?? '') !== (before[key] ?? ''))
            const chargesChanged = ['advance', 'deposit', 'fees'].some((key) => (room.moveInCosts?.[key] ?? null) !== (before.moveInCosts?.[key] ?? null))
            if (changed || chargesChanged) return { ok: false, error: 'Room details changed. Reload the listing before saving.' }
          }
          const kept = new Set(fields.rooms.map((room) => room.id))
          if (state.reservations.some((r) => r.listingId === existing.id && live.has(r.roomId) && !kept.has(r.roomId))) {
            return { ok: false, error: 'A room you removed has reservation history. Reload the listing and turn off Taking boarders instead.' }
          }
          rooms = []
          for (const room of fields.rooms) {
            const before = original.get(room.id)
            const latest = live.get(room.id)
            if (!before) {
              rooms.push(room)
              continue
            }
            const taken = room.slotsTaken === before.slotsTaken ? latest.slotsTaken : room.slotsTaken
            if (taken < heldBeds(state.reservations, existing.id, room.id)) return heldConflict
            if (taken > room.capacity || (before.slotsTaken !== latest.slotsTaken && taken !== latest.slotsTaken)) return conflict
            const rent = room.rent === before.rent ? latest.rent : room.rent
            if (before.rent !== latest.rent && rent !== latest.rent) {
              return { ok: false, error: 'Room rent changed. Reload the listing before editing the price.' }
            }
            rooms.push({ ...room, photos: latest.photos, slotsTaken: taken, rent, isOpen: room.isOpen === before.isOpen ? latest.isOpen : room.isOpen })
          }
        }
        return { ok: true, id: saveListing(actor, { ...fields, rooms }, existing?.id), resubmitted: existing?.approval === 'Rejected' }
      }
      const result = await saveMyListing(fields, existing)
      if (!result.ok) return result
      putMine(result.listing)
      reloadPublic()
      return { ok: true, id: result.listing.id, resubmitted: result.resubmitted }
    },
    [state.listings, state.reservations, saveListing, putMine, reloadPublic],
  )

  const saveRoom = useCallback(async (listing, existing, fields, photos) => {
    if (USE_API) {
      const result = await saveInventoryRoom(listing.dbId, existing, fields, photos)
      if (result.ok) {
        putMine(result.listing)
        reloadPublic()
      }
      return result
    }
    const current = state.listings.find((item) => item.id === listing.id)
    const latest = existing && current?.rooms.find((item) => item.id === existing.id)
    // The single-room editor retains its opening snapshot while other tabs can approve a stay.
    if (!current || (existing && JSON.stringify(existing) !== JSON.stringify(latest))) {
      return { ok: false, error: 'Room details changed. Reload the room before saving.' }
    }
    if (existing && fields.slotsTaken < heldBeds(state.reservations, listing.id, existing.id)) return heldConflict
    const room = { ...fields, id: existing?.id ?? newId('r'), photos: photos.map((photo) => photo.src) }
    update(({ listings }) => ({ listings: listings.map((item) => {
      if (item.id !== listing.id) return item
      const rooms = existing ? item.rooms.map((old) => old.id === room.id ? room : old) : [...item.rooms, room]
      return { ...item, rooms, ...summarizeRooms(rooms) }
    }) }))
    return { ok: true, roomId: room.id }
  }, [putMine, reloadPublic, update, state.listings, state.reservations])

  const deleteOwnListing = useCallback(
    async (actor, listing) => {
      if (!USE_API) {
        const incoming = state.reservations.filter((r) => r.listingId === listing.id)
        if (incoming.some((r) => r.status === 'Approved' && r.stayStatus !== 'moved_out')) {
          return { ok: false, error: 'This listing has an approved arrival or an active stay. Open the room to resolve the arrival or record move-out before deleting the listing.' }
        }
        deleteListing(actor, listing.id)
        return { ok: true }
      }
      const result = await deleteMyListing(listing)
      if (deletionConfirmed(result)) {
        mutateMine((listings) => listings.filter((item) => item.dbId !== listing.dbId))
        reloadPublic()
        return { ok: true }
      }
      return result
    },
    [state.reservations, deleteListing, mutateMine, reloadPublic],
  )

  // The change shows at once; the server's answer then replaces it (only the latest answer
  // per room counts, so quick clicks can't end up out of order).
  const roomRequests = useRef({})
  const updateOwnRoom = useCallback(
    async (listing, roomId, changes) => {
      if (!USE_API) {
        if (changes.slotsTaken < heldBeds(state.reservations, listing.id, roomId)) return heldConflict
        if (changes.coverPhoto) {
          const room = listing.rooms.find((item) => item.id === roomId)
          updateRoom(listing.id, roomId, { photos: [changes.coverPhoto, ...(room?.photos ?? []).slice(1)] })
        } else {
          updateRoom(listing.id, roomId, { ...changes, availabilityConfirmedAt: now() })
        }
        return { ok: true }
      }
      if (!changes.coverPhoto) mutateMine((listings) => listings.map((item) => (item.dbId === listing.dbId ? withRoomChange(item, roomId, changes) : item)))
      const request = (roomRequests.current[roomId] ?? 0) + 1
      roomRequests.current[roomId] = request
      const result = await updateMyRoom(roomId, changes)
      if (roomRequests.current[roomId] !== request) return result
      if (result.ok) {
        putMine(result.listing)
        reloadPublic()
      } else {
        reloadMine()
      }
      return result
    },
    [updateRoom, mutateMine, putMine, reloadPublic, reloadMine, state.reservations],
  )

  const confirmAvailability = useCallback(
    async (listing) => {
      if (!USE_API) {
        const confirmedAt = now()
        update(({ listings }) => ({
          listings: listings.map((item) => (
            item.id === listing.id
              ? { ...item, rooms: item.rooms.map((room) => ({ ...room, availabilityConfirmedAt: confirmedAt })) }
              : item
          )),
        }))
        return { ok: true }
      }
      const result = await confirmMyAvailability(listing)
      if (result.ok) {
        putMine(result.listing)
        reloadPublic()
      }
      return result
    },
    [update, putMine, reloadPublic],
  )

  // A boarder's request for one room. In the demo, the room is noted on the request.
  const requestReservation = useCallback(
    async (boarder, { listing, room, moveIn, message }) => {
      if (!USE_API) {
        const mine = state.reservations.filter((item) => item.boarderId === boarder.id)
        if (activeReservationFor(mine, listing.id)) return { ok: false, error: 'You already have an active request or stay at this property.' }
        createReservation({ boarder, listing, room, moveIn, message })
        return { ok: true }
      }
      const result = await requestRoom({ roomId: room.id, moveIn, message, ...reservationTerms(room) })
      if (result.ok) putReservation(mutateRequests)(result.reservation)
      else if (result.status === 409) reloadRequests()
      return result
    },
    [state.reservations, createReservation, mutateRequests, reloadRequests],
  )

  // Cancelled (by the boarder), or Approved / Declined (by the landlord, with an optional
  // reason). Approving takes a bed, so the landlord's rooms and the public counts reload.
  const changeReservation = useCallback(
    async (actor, reservation, status, note = '') => {
      if (!USE_API) {
        const current = state.reservations.find((item) => item.id === reservation.id)
        if (current?.status !== 'Pending') return { ok: false, error: 'This request is no longer pending.' }
        if (status === 'Approved') {
          const room = state.listings.find((l) => l.id === current.listingId)?.rooms.find((r) => r.id === current.roomId)
          if (!room) return { ok: false, error: 'The requested room is unavailable. Decline this request and ask for a new one.' }
          if (!room.isOpen || room.slotsTaken >= room.capacity) return { ok: false, error: 'This room has no free bed.' }
        }
        setReservationStatus(actor, reservation.id, status, note)
        return { ok: true }
      }
      if (status === 'Cancelled') {
        const result = await cancelReservation(reservation)
        if (result.ok) putReservation(mutateRequests)(result.reservation)
        else if (result.status === 409) reloadRequests()
        return result
      }
      const result = await decideReservation(reservation, status === 'Approved' ? 'accept' : 'decline', note)
      if (result.ok) {
        putReservation(mutateIncoming)(result.reservation)
        if (status === 'Approved') {
          reloadMine()
          reloadPublic()
        }
      } else if (result.status === 409) {
        // The boarder cancelled meanwhile, or the room filled up: show what is true now.
        reloadIncoming()
      }
      return result
    },
    [state.listings, state.reservations, setReservationStatus, mutateRequests, mutateIncoming, reloadRequests, reloadMine, reloadPublic, reloadIncoming],
  )

  // Saved listings are kept by MySQL id; the heart changes at once and is put back if the
  // server says no.
  const updateStay = useCallback(async (reservation, action) => {
    if (USE_API) {
      const result = await changeStay(reservation.id, action)
      if (result.ok) putReservation(mutateIncoming)(result.reservation)
      await Promise.all([reloadMine(), reloadPublic(), reloadIncoming()])
      return result
    }
    if (action === 'no_show') {
      const current = state.reservations.find((r) => r.id === reservation.id)
      if (current?.status !== 'Approved' || ['moved_in', 'moved_out'].includes(current.stayStatus)) {
        return { ok: false, error: 'Only an approved reservation awaiting move-in can be cancelled as a no-show.' }
      }
      update(({ listings, reservations, notifications, preferences }) => {
        const r = reservations.find((item) => item.id === current.id)
        if (r?.status !== 'Approved' || ['moved_in', 'moved_out'].includes(r.stayStatus)) return {}
        const property = listings.find((l) => l.id === r.listingId)?.name ?? 'the boarding house'
        return {
          notifications: preferences[r.boarderId]?.reservationAlerts === false ? notifications : [
            notification(r.boarderId, 'Reservation cancelled', `The landlord cancelled your reservation at ${property} before move-in (no-show). Your bed is no longer reserved.`, reservationLink(r.id)),
            ...notifications,
          ],
          reservations: reservations.map((item) => item.id !== r.id ? item : { ...item, status: 'Cancelled', stayStatus: null, landlordNote: 'Cancelled by the landlord before move-in (no-show).' }),
          listings: listings.map((l) => {
            const room = l.id === r.listingId && l.rooms.find((item) => item.id === r.roomId)
            return room && r.stayStatus === 'reserved' ? withRoomChange(l, room.id, { slotsTaken: Math.max(0, room.slotsTaken - 1) }) : l
          }),
        }
      })
      return { ok: true }
    }
    const status = action === 'move_in' ? 'moved_in' : 'moved_out'
    const listing = state.listings.find((l) => l.id === reservation.listingId)
    const room = listing?.rooms.find((r) => r.id === reservation.roomId)
    if (!room) return { ok: false, error: 'Room unavailable.' }
    const held = heldBeds(state.reservations, listing.id, room.id)
    const active = state.reservations.filter((r) => r.stayStatus === 'moved_in')
    if (status === 'moved_in' && (active.some((r) => r.boarderId === reservation.boarderId) ||
        (reservation.stayStatus !== 'reserved' && held >= room.capacity))) return { ok: false, error: 'Check the existing assignments and room capacity.' }
    if (reservation.stayStatus === 'moved_out' || (status === 'moved_out' && reservation.stayStatus !== 'moved_in')) return { ok: false, error: 'This stay has already changed.' }
    const taken = status === 'moved_in' ? Math.max(room.slotsTaken, held + (reservation.stayStatus === 'reserved' ? 0 : 1)) : Math.max(0, room.slotsTaken - 1)
    update(({ reservations, listings }) => ({
      reservations: reservations.map((r) => r.id === reservation.id ? { ...r, stayStatus: status } : r),
      listings: listings.map((l) => l.id === listing.id ? withRoomChange(l, room.id, { slotsTaken: taken }) : l),
    }))
    return { ok: true }
  }, [mutateIncoming, reloadMine, reloadPublic, reloadIncoming, state, update])

  const toast = useToast()
  // The same listing can appear in several places. Lock it before the next
  // render and share the pending state with every copy of its heart button.
  const favoriteActions = useRef(new Set())
  const [pendingFavorites, setPendingFavorites] = useState([])
  const favoriteOwner = useRef(user?.id)
  useEffect(() => {
    favoriteOwner.current = user?.id
  }, [user?.id])

  const runFavoriteAction = useCallback(async (key, action) => {
    const pending = favoriteActions.current
    if (pending.has(key)) return false
    pending.add(key)
    setPendingFavorites([...pending])
    try {
      return await action()
    } catch {
      if (user?.id === favoriteOwner.current) toast('Couldn’t update favorites. Please try again.', 'error')
      return false
    } finally {
      pending.delete(key)
      setPendingFavorites([...pending])
    }
  }, [toast, user])

  const toggleSaved = useCallback(
    async (listing, saved) => {
      const result = await saveFavorite(listing.dbId, saved)
      if (user?.id !== favoriteOwner.current) return false // account changed
      if (!result.ok || !Array.isArray(result.data) || result.data.includes(listing.dbId) !== saved) {
        toast(result.error || 'Couldn’t update favorites. Please try again.', 'error')
        return false
      }
      // Different listings can finish in either order. Only apply this write.
      mutateFavorites((ids) => {
        const others = ids.filter((id) => id !== listing.dbId)
        return saved ? [listing.dbId, ...others] : others
      })
      return true
    },
    [mutateFavorites, toast, user],
  )

  // Opens the chat about a listing, starting it if needed. Resolves to { ok, id }.
  // details: { listing, boarderId, boarderName, landlordName, boarderDbId (a landlord's chat) }.
  const openChat = useCallback(
    async (details, existing) => {
      if (!USE_API) return { ok: true, id: startConversation(details, existing) }
      const result = await openConversation({ listingDbId: details.listing.dbId, boarderDbId: details.boarderDbId })
      if (!result.ok) return result
      const opened = result.conversation
      mutateConversations((list) => (list.some((item) => item.id === opened.id) ? list : [opened, ...list]))
      return { ok: true, id: opened.id }
    },
    [startConversation, mutateConversations],
  )

  // After a message is sent or read in the open chat (see useChat), the list follows. Nothing
  // changes (and nothing re-renders) when it already says so; messages compare by id.
  const noteChat = useCallback(
    (conversationId, changes) =>
      mutateConversations((list) => {
        const differs = (item) => Object.entries(changes).some(([key, value]) => (value?.id !== undefined ? item[key]?.id !== value.id : item[key] !== value))
        return list.some((item) => item.id === conversationId && differs(item)) ? list.map((item) => (item.id === conversationId ? { ...item, ...changes } : item)) : list
      }),
    [mutateConversations],
  )
  const changeNotifications = useCallback(
    async (call) => {
      const result = await call()
      if (result.ok) mutateNotifications(() => result.data)
      else reloadNotifications()
      return result
    },
    [mutateNotifications, reloadNotifications],
  )

  // Contact Us. Resolves to { ok } or { ok: false, error, fields }.
  const submitContact = useCallback(
    async (fields) => {
      if (USE_API) return sendContact(fields)
      if (!fields.website) sendContactMessage({ name: fields.name, email: fields.email, topic: fields.topic, message: fields.message })
      return { ok: true }
    },
    [sendContactMessage],
  )

  const resetDemoData = useCallback(() => setState(hydrate({})), [])

  const value = useMemo(() => {
    const { listings, reservations, notifications, conversations, favorites, recentlyViewed, compare, preferences, activity, contactMessages } = state
    const reviews = USE_API ? [] : state.reviews.filter((review) =>
      REVIEWS.some((seed) => seed.id === review.id) || hasStayed(reservations, review.userId, review.listingId))
    const userId = user?.id
    // Personal notifications plus ones sent to the whole role (e.g. every admin).
    const myNotificationIds = user ? [user.id, `role:${user.role}`] : []
    const myNotifications = USE_API ? (notificationsApi.data?.notifications ?? []).map((item) => ({ ...item, userId })) : notifications.filter((item) => myNotificationIds.includes(item.userId))
    const myListings = USE_API ? (mineApi.data ?? []).map((listing) => ({ ...listing, ownerId: userId })) : listings.filter((item) => item.ownerId === userId)
    const myListingIds = new Set(myListings.map((item) => item.id))

    // Boarders only see listings an admin has approved.
    const publicListings = USE_API ? (publicApi.data ?? []) : listings.filter((item) => item.approval === 'Approved' && !item.removed)
    // With the API, a listing that isn't public any more reads as removed, except to its landlord.
    const listingById = (id) => (USE_API ? (publicListings.find((item) => item.id === id) ?? myListings.find((item) => item.id === id)) : listings.find((item) => item.id === id))
    const ownerOf = (listing) => {
      if (listing.landlord) return { name: listing.landlord.name, phone: listing.landlord.phone ?? '' }
      const account = findAccount(listing.ownerId)
      return account ? { name: account.name, phone: account.phone, email: account.email } : (OTHER_LANDLORDS[listing.ownerId] ?? { name: 'Landlord' })
    }

    // With the API each listing carries its rating; the demo counts its own reviews.
    const ratingTotals = {}
    for (const item of reviews) {
      const total = (ratingTotals[item.listingId] ??= { sum: 0, count: 0 })
      total.sum += item.rating
      total.count += 1
    }
    const ratingOf = (listingId) => {
      if (USE_API) return listingById(listingId)?.rating ?? { average: 0, count: 0 }
      const total = ratingTotals[listingId]
      return total ? { average: total.sum / total.count, count: total.count } : { average: 0, count: 0 }
    }

    const myReservations = USE_API ? (requestsApi.data ?? []) : reservations.filter((r) => r.boarderId === userId).map((r) => ({
      ...r, roommates: r.stayStatus === 'moved_in' ? reservations
        .filter((peer) => peer.stayStatus === 'moved_in' && peer.boarderId !== userId && peer.roomId === r.roomId && peer.listingId === r.listingId)
        .map((peer) => ({ id: peer.boarderId, name: peer.boarder, avatar: findAccount(peer.boarderId)?.avatar })) : [],
    }))
    const incomingReservations = USE_API ? (incomingApi.data ?? []) : reservations.filter((item) => myListingIds.has(item.listingId))
    // Saved listings: MySQL ids from the API, shown for the listings that are still public.
    const appIdOf = new Map(publicListings.map((listing) => [listing.dbId, listing.id]))
    const reloadKey = `reload/${userId}`
    const favoriteKey = (listingId) => `${userId}/${listingId}`
    const myFavorites = USE_API ? (favoritesApi.data ?? []).map((id) => appIdOf.get(id)).filter(Boolean) : (favorites[userId] ?? [])

    // Each with its other person, its listing (if still shown), last message and unread count.
    const myConversations = USE_API
      ? (conversationsApi.data ?? []).map((item) => ({
          ...item,
          otherName: user?.role === 'boarder' ? item.landlordName : item.boarderName,
          otherAvatar: user?.role === 'boarder' ? item.landlordAvatar : item.boarderAvatar,
          listing: listingById(item.listingId),
        }))
      : conversations
          .filter((item) => item.boarderId === userId || item.landlordId === userId)
          .map((item) => {
            const read = item.lastRead[userId] ?? ''
            const unread = item.messages.filter((message) => message.senderId !== userId && message.date > read).length
            const isBoarder = item.boarderId === userId
            return { ...item, unread, lastMessage: item.messages.at(-1), otherName: isBoarder ? item.landlordName : item.boarderName, listing: listingById(item.listingId) }
          })
          .sort((a, b) => lastMessageDate(b).localeCompare(lastMessageDate(a)))

    // Guests can compare rooms too; their picks are kept under "guest".
    const compareKey = userId ?? 'guest'
    // Older saved comparisons contain only listing IDs.
    const myCompare = (compare[compareKey] ?? [])
      .map((entry) => entry.listingId == null ? { listingId: entry } : entry)
      .filter(({ listingId }) => publicListings.some((item) => item.id === listingId))

    return {
      listings,
      reservations,
      // The demo's reviews (with the API, reviews load per listing: see useListingReviews).
      reviews,
      publicListings,
      // False while the public listings are loading from the API; error if they couldn't.
      listingsReady: publicApi.ready,
      listingsError: publicApi.error,
      reloadListings: publicApi.reload,
      activity,
      contactMessages,
      myListings,
      // False while a landlord's own listings are loading from the API.
      myListingsReady: mineApi.ready,
      myListingsError: mineApi.error,
      reloadMyListings: mineApi.reload,
      myReservations,
      myReservationsReady: requestsApi.ready,
      myReservationsError: requestsApi.error,
      reloadMyReservations: requestsApi.reload,
      incomingReservations,
      incomingReservationsReady: incomingApi.ready,
      incomingReservationsError: incomingApi.error,
      reloadIncomingReservations: incomingApi.reload,
      notifications: myNotifications,
      notificationsReady: notificationsApi.ready,
      conversations: myConversations,
      conversationsReady: conversationsApi.ready,
      conversationsError: conversationsApi.error,
      reloadConversations: conversationsApi.reload,
      notificationsError: notificationsApi.error,
      reloadNotifications: notificationsApi.reload,
      favorites: myFavorites,
      favoritesReady: favoritesApi.ready && !pendingFavorites.includes(reloadKey),
      favoritesError: favoritesApi.error,
      reloadFavorites: () => runFavoriteAction(reloadKey, reloadFavorites),
      isFavoritePending: (listingId) => pendingFavorites.includes(favoriteKey(listingId)),
      recentlyViewed: recentlyViewed[userId] ?? [],
      compare: myCompare.map((entry) => entry.listingId),
      comparedRoomIds: Object.fromEntries(myCompare.map(({ listingId, roomId }) => [listingId, roomId])),
      // With the API they're on the account (so emails and notifications can follow them).
      preferences: { ...DEFAULT_PREFERENCES, ...(USE_API ? user?.preferences : preferences[userId]) },
      listingById,
      ownerOf,
      ratingOf,
      reviewsFor: (listingId) => reviews.filter((item) => item.listingId === listingId).sort((a, b) => b.date.localeCompare(a.date)),
      canReview: (listingId) => hasStayed(reservations, userId, listingId),
      counts: {
        notifications: USE_API ? (notificationsApi.data?.unread ?? 0) : myNotifications.filter((item) => !item.read).length,
        pendingReservations: incomingReservations.filter((item) => item.status === 'Pending').length,
        messages: myConversations.reduce((sum, item) => sum + item.unread, 0),
      },
      toggleFavorite: (listingId) => {
        if (!USE_API) return toggleFavorite(userId, listingId)
        const listing = publicListings.find((item) => item.id === listingId)
        return listing && runFavoriteAction(favoriteKey(listingId), () => toggleSaved(listing, !myFavorites.includes(listingId)))
      },
      recordView: (listingId) => {
        recordView(compareKey, listingId)
        const listing = USE_API && publicListings.find((item) => item.id === listingId)
        if (listing) countListingView(listing.dbId)
      },
      toggleCompare: (listingId, roomId) => toggleCompare(compareKey, listingId, roomId),
      clearCompare: () => clearCompare(compareKey),
      // { listing, room, moveIn, message }. Resolves to { ok } or { ok: false, error, fields }.
      createReservation: (details) => requestReservation(user, details),
      // status: 'Cancelled', 'Approved' or 'Declined'. Resolves to { ok } or { ok: false, error }.
      setReservationStatus: (reservation, status, note) => changeReservation(user, reservation, status, note),
      // existing: the listing being edited, or null for a new one.
      saveListing: (fields, existing) => saveOwnListing(user, fields, existing),
      deleteListing: (listing) => deleteOwnListing(user, listing),
      saveRoom,
      updateStay,
      updateRoom: updateOwnRoom,
      confirmAvailability,
      // For the moment right after sign-up, before the new account is the signed-in user.
      logEventAs: logEvent,
      // { name, email, topic, message, website }. Resolves to { ok } or { ok: false, error, fields }.
      sendContactMessage: submitContact,
      saveReview: (listing, fields) => saveReview(user, listing, fields),
      deleteReview,
      replyToReview,
      // Resolves to { ok, id } (the conversation to open) or { ok: false, error }.
      startConversation: (details) =>
        openChat(
          details,
          conversations.find((item) => item.listingId === details.listing.id && item.boarderId === details.boarderId),
        ),
      sendMessage: (conversationId, text) => sendMessage(userId, conversationId, text),
      noteChat,
      markConversationRead: (conversationId) => markConversationRead(userId, conversationId),
      markNotificationRead: (id) =>
        USE_API ? changeNotifications(() => readNotification(id)) : markNotificationRead(id),
      markAllRead: () => (USE_API ? changeNotifications(readAllNotifications) : markAllRead(myNotificationIds)),
      deleteNotification: (id) => (USE_API ? changeNotifications(() => dismissNotification(id)) : deleteNotification(id)),
      // Resolves to { ok } or { ok: false, error }.
      setPreferences: async (changes) => {
        if (USE_API) return updatePreferences(changes)
        setPreferences(userId, changes)
        return { ok: true }
      },
      resetDemoData,
    }
  }, [
    state,
    publicApi,
    mineApi,
    incomingApi,
    requestsApi,
    favoritesApi,
    pendingFavorites,
    runFavoriteAction,
    reloadFavorites,
    conversationsApi,
    notificationsApi,
    user,
    findAccount,
    toggleFavorite,
    toggleSaved,
    recordView,
    toggleCompare,
    clearCompare,
    requestReservation,
    changeReservation,
    saveOwnListing,
    deleteOwnListing,
    updateOwnRoom,
    updateStay,
    saveRoom,
    confirmAvailability,
    logEvent,
    submitContact,
    saveReview,
    deleteReview,
    replyToReview,
    openChat,
    sendMessage,
    noteChat,
    markConversationRead,
    markNotificationRead,
    markAllRead,
    deleteNotification,
    changeNotifications,
    setPreferences,
    updatePreferences,
    resetDemoData,
  ])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used inside <DataProvider>')
  return context
}
