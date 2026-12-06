import { distanceKm, formatDistance, formatPeso, GENDER_POLICIES, VSU_COORDS } from './mockData'

// The numbers and sentences behind the dashboards. Everything here is plain functions of the
// data the app already holds (listings, requests, chats), so the same code serves the demo
// (localStorage) and the API. `now` is a parameter so the results can be checked at any date.

const DAY = 24 * 60 * 60 * 1000

// A calendar day as a whole number, so "days since" never drifts with the time of day or DST.
// Date-only strings ("2026-12-04") are local days; timestamps are read in local time.
function dayNumber(value) {
  if (value.length === 10) {
    const [year, month, day] = value.split('-').map(Number)
    return Date.UTC(year, month - 1, day) / DAY
  }
  const date = new Date(value)
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY
}

export const daysSince = (value, now = Date.now()) => dayNumber(new Date(now).toLocaleDateString('en-CA')) - dayNumber(value)
export const daysUntil = (value, now = Date.now()) => -daysSince(value, now)

export function dayCount(count) {
  if (count <= 0) return 'today'
  return count === 1 ? '1 day' : `${count} days`
}

// "today", "yesterday", "5 days ago".
export function sinceText(value, now) {
  const count = daysSince(value, now)
  if (count <= 0) return 'today'
  return count === 1 ? 'yesterday' : `${count} days ago`
}

// "today", "tomorrow", "in 30 days", "3 days ago".
export function whenText(value, now) {
  const count = daysUntil(value, now)
  if (count === 0) return 'today'
  if (count === 1) return 'tomorrow'
  if (count === -1) return 'yesterday'
  return count > 0 ? `in ${count} days` : `${-count} days ago`
}

const median = (numbers) => {
  if (!numbers.length) return null
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const initial = (text, length = 90) => (text.length > length ? `${text.slice(0, length).trimEnd()}…` : text)

// ---------- Rules and costs, for the listing cards ----------

// What a landlord may ask for up front under the rent-control rules for rooms of ₱10,000 a month
// and below: one month in advance and at most two months as a deposit. A ceiling, not a price:
// the listing does not say what this landlord actually asks. Check the wording against the
// current NHSB resolution before relying on it (see the note in the summary of this change).
export const RENT_CONTROL_LIMIT = 10000

export function moveInCeiling(listing) {
  if (!listing.price || listing.price > RENT_CONTROL_LIMIT) return null
  const low = listing.price * 3
  const high = (listing.priceMax > listing.price ? listing.priceMax : listing.price) * 3
  return { low, high, label: low === high ? `up to ${formatPeso(high)}` : `${formatPeso(low)}–${formatPeso(high)}` }
}

// Utilities the rent already covers, e.g. ["Water", "Internet / Wi-Fi"]; `capped` ones are
// covered only up to an amount ("Electricity up to ₱300").
export function includedUtilities(listing) {
  const included = []
  const capped = []
  for (const utility of Array.isArray(listing.utilities) ? listing.utilities : []) {
    const billing = String(utility.billing ?? '')
    const name = utility.name === 'Internet / Wi-Fi' ? 'Wi-Fi' : utility.name
    const cap = billing.match(/up to\s+(₱[\d,]+)/i)
    if (/^included\b/i.test(billing) && cap) capped.push(`${name} up to ${cap[1]}`)
    else if (/^included\b/i.test(billing)) included.push(name)
  }
  return { included, capped }
}

// The house rules a boarder asks about first, as short chips: { key, text }. Missing fields are
// left out rather than guessed at.
export function ruleChips(listing) {
  const chips = []
  if (listing.genderPolicy && listing.genderPolicy !== 'any') chips.push({ key: 'gender', text: GENDER_POLICIES[listing.genderPolicy] ?? listing.genderPolicy })
  if (listing.curfew) chips.push({ key: 'curfew', text: `Curfew ${listing.curfew}` })
  if (listing.visitorsAllowed === true) chips.push({ key: 'visitors', text: 'Visitors OK' })
  if (listing.visitorsAllowed === false) chips.push({ key: 'no-visitors', text: 'No visitors' })
  const { included } = includedUtilities(listing)
  if (included.length) chips.push({ key: 'utilities', text: `${included.slice(0, 2).join(' & ')} included` })
  if (listing.cookingAllowed === true) chips.push({ key: 'cooking', text: 'Cooking OK' })
  if (listing.cookingAllowed === false) chips.push({ key: 'no-cooking', text: 'No cooking' })
  return chips
}

// ---------- Boarder: recommendations with reasons ----------

// Listings the boarder already has a live request for, or only just heard back about.
function activeRequestIds(reservations, now) {
  return new Set(reservations.filter((item) => item.status === 'Pending' || (item.status === 'Approved' && daysSince(item.date, now) <= 60)).map((item) => item.listingId))
}

// What the boarder has shown interest in: saved, requested and recently viewed rooms.
function interestOf({ listings, favorites, reservations, recentlyViewed }) {
  const ids = new Set([...favorites, ...reservations.map((item) => item.listingId), ...recentlyViewed])
  return listings.filter((listing) => ids.has(listing.id))
}

// The rooms to show a boarder first, each with the reasons it was picked. With no history yet it
// is simply the closest open rooms to VSU, and says so (`basis: 'distance'`).
export function recommendRooms({ listings, favorites, reservations, recentlyViewed, ratingOf, count = 3, now = Date.now() }) {
  const interest = interestOf({ listings, favorites, reservations, recentlyViewed })
  const anchor = median(interest.map((listing) => listing.price).filter(Boolean))
  const roomTypes = new Map()
  const amenities = new Map()
  for (const listing of interest) {
    for (const type of listing.roomTypes ?? [listing.roomType]) roomTypes.set(type, (roomTypes.get(type) ?? 0) + 1)
    for (const amenity of listing.amenities ?? []) amenities.set(amenity, (amenities.get(amenity) ?? 0) + 1)
  }
  const usualType = [...roomTypes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  // Amenities at least half of the rooms they looked at have, leaving out the ones nearly every
  // listing has (saying "has Wi-Fi" tells nobody anything).
  const everyday = new Set([...new Set(listings.flatMap((listing) => listing.amenities ?? []))].filter((name) => listings.filter((listing) => listing.amenities?.includes(name)).length > listings.length * 0.7))
  const wanted = [...amenities.entries()].filter(([name, seen]) => seen * 2 >= interest.length && !everyday.has(name)).map(([name]) => name)
  // The app doesn't know a boarder's gender, so a male-only or female-only room is only
  // suggested over others when they have already looked at that kind of room.
  const seenPolicies = new Set(interest.map((listing) => listing.genderPolicy ?? 'any'))

  const busy = activeRequestIds(reservations, now)
  const saved = new Set(favorites)
  const open = listings.filter((listing) => listing.availableRooms > 0 && !busy.has(listing.id))

  const scored = open.map((listing) => {
    const km = distanceKm(listing.coords, VSU_COORDS)
    let score = 40 * Math.max(0, 1 - km / 8)
    const reasons = []

    if (anchor) {
      const gap = listing.price - anchor
      const share = Math.abs(gap) / anchor
      if (share <= 0.1) {
        score += 25
        reasons.push({ key: 'budget', text: `About your usual ${formatPeso(anchor)}` })
      } else if (gap < 0) {
        score += 25 + Math.min(10, share * 20)
        reasons.push({ key: 'budget', text: `${formatPeso(-gap)} under your usual ${formatPeso(anchor)}` })
      } else {
        score -= Math.min(30, share * 40)
      }
    }
    reasons.push({ key: 'distance', text: `${formatDistance(km)} from VSU` })

    const shared = wanted.filter((name) => listing.amenities?.includes(name)).slice(0, 2)
    if (shared.length) {
      score += 5 * shared.length
      reasons.push({ key: 'amenities', text: `Has ${shared.join(' & ')}, like rooms you looked at` })
    } else if (usualType && (listing.roomTypes ?? [listing.roomType]).includes(usualType) && interest.length) {
      score += 8
      reasons.push({ key: 'type', text: `${usualType}, like rooms you looked at` })
    }
    const rating = ratingOf(listing.id)
    if (rating.count >= 2 && rating.average >= 4.5) {
      score += 8
      reasons.push({ key: 'rating', text: `Rated ${rating.average.toFixed(1)} by ${rating.count} boarders` })
    }
    if (listing.availableRooms === 1) {
      score += 3
      reasons.push({ key: 'scarcity', text: '1 room left' })
    }
    const isSaved = saved.has(listing.id)
    if (isSaved) reasons.unshift({ key: 'saved', text: 'You saved this one' })
    return { listing, score, km, reasons: reasons.slice(0, 3), saved: isSaved, restricted: (listing.genderPolicy ?? 'any') !== 'any' && !seenPolicies.has(listing.genderPolicy) }
  })

  // New rooms first, then ones they already saved (only to fill the gaps), and rooms limited to
  // one gender that they have never looked at come last, since they may not be able to take them.
  // With nothing to go on yet the list is "closest to VSU" and nothing else, in that order; the
  // chips on each card already say if a room is for one gender only.
  const group = (item) => (item.restricted ? 2 : item.saved ? 1 : 0)
  const ranked = anchor ? scored.sort((a, b) => group(a) - group(b) || b.score - a.score) : scored.sort((a, b) => a.km - b.km)
  return { items: ranked.slice(0, count), anchor, basis: anchor ? 'history' : 'distance', interestCount: interest.length }
}

// ---------- Boarder: what happens next ----------

// The boarder's open loops, most pressing first: an approval to follow up, new messages, a
// request still waiting, a request that was declined (with similar open rooms).
export function boarderSteps({ reservations, conversations, listings, listingById, ownerOf, now = Date.now(), limit = 4 }) {
  const steps = []
  const recent = (reservation) => daysSince(reservation.decidedAt ?? reservation.date, now) <= 14

  for (const reservation of reservations.filter((item) => item.status === 'Approved' && (recent(item) || daysUntil(item.moveIn, now) >= -14))) {
    const listing = listingById(reservation.listingId)
    const name = listing?.name ?? reservation.listingName ?? 'The boarding house'
    const landlord = listing ? ownerOf(listing) : { name: reservation.landlordName, phone: reservation.landlordPhone }
    steps.push({
      key: `approved-${reservation.id}`,
      tone: 'good',
      label: 'Approved',
      title: `${name} said yes`,
      detail: `Move-in ${whenText(reservation.moveIn, now)}${landlord?.name ? `. Contact ${landlord.name} to arrange it.` : '.'}`,
      actions: [{ label: 'See request', to: '/boarder/reservations' }, ...(landlord?.phone ? [{ label: 'Call', href: `tel:${landlord.phone.replace(/\s+/g, '')}` }] : [])],
    })
  }

  for (const conversation of conversations.filter((item) => item.unread > 0)) {
    const last = conversation.lastMessage?.text
    steps.push({
      key: `chat-${conversation.id}`,
      tone: 'info',
      label: conversation.unread === 1 ? 'New message' : `${conversation.unread} new messages`,
      title: `${conversation.otherName} wrote to you`,
      detail: last ? `“${initial(last)}”` : conversation.listing?.name ?? '',
      actions: [{ label: 'Reply', to: `/boarder/messages/${conversation.id}` }],
    })
  }

  for (const reservation of reservations.filter((item) => item.status === 'Pending').sort((a, b) => a.date.localeCompare(b.date))) {
    const listing = listingById(reservation.listingId)
    const name = listing?.name ?? reservation.listingName ?? 'the boarding house'
    const waited = daysSince(reservation.date, now)
    steps.push({
      key: `pending-${reservation.id}`,
      tone: waited >= 3 ? 'warn' : 'wait',
      label: waited >= 3 ? `No reply for ${waited} days` : 'Waiting',
      title: `Waiting for ${name}`,
      detail:
        waited >= 3
          ? `${reservation.roomType}, sent ${sinceText(reservation.date, now)}. Message the landlord, or keep looking in case it falls through.`
          : `${reservation.roomType}, sent ${sinceText(reservation.date, now)}. You’ll get a notification when they answer.`,
      actions: [{ label: 'See request', to: '/boarder/reservations' }, ...(waited >= 3 ? [{ label: 'Keep looking', to: '/boarder/browse' }] : [])],
    })
  }

  for (const reservation of reservations.filter((item) => item.status === 'Declined' && recent(item))) {
    const listing = listingById(reservation.listingId)
    const name = listing?.name ?? reservation.listingName ?? 'The boarding house'
    const ceiling = listing ? Math.ceil((listing.price * 1.2) / 500) * 500 : null
    const similar = listings.filter(
      (item) => item.id !== reservation.listingId && item.availableRooms > 0 && (item.roomTypes ?? [item.roomType]).includes(reservation.roomType) && (!ceiling || item.price <= ceiling),
    )
    const params = new URLSearchParams({ roomType: reservation.roomType, ...(ceiling ? { max: String(ceiling) } : {}) })
    steps.push({
      key: `declined-${reservation.id}`,
      tone: 'bad',
      label: 'Declined',
      title: `${name} can’t take you`,
      detail: `${reservation.landlordNote ? `“${reservation.landlordNote}” ` : ''}${similar.length ? `${similar.length} similar ${similar.length === 1 ? 'room is' : 'rooms are'} still open.` : 'No similar rooms are open right now.'}`.trim(),
      actions: [{ label: similar.length ? 'See similar rooms' : 'Browse rooms', to: similar.length ? `/boarder/browse?${params}` : '/boarder/browse' }],
    })
  }

  return steps.slice(0, limit)
}

// ---------- Landlord: needs you, rates, per-property checks ----------

// Things only the landlord can do, most pressing first: requests (oldest first), chats with new
// messages, and listings an admin sent back.
export function landlordQueue({ reservations, listings, conversations, listingById, now = Date.now() }) {
  const requests = reservations
    .filter((item) => item.status === 'Pending')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((reservation) => {
      const listing = listingById(reservation.listingId)
      return {
        kind: 'request',
        key: `request-${reservation.id}`,
        reservation,
        listing,
        waited: daysSince(reservation.date, now),
        moveInIn: reservation.moveIn ? daysUntil(reservation.moveIn, now) : null,
        slotsLeft: listing?.availableSlots ?? null,
      }
    })
  const chats = conversations
    .filter((item) => item.unread > 0)
    .map((conversation) => ({ kind: 'chat', key: `chat-${conversation.id}`, conversation }))
  const sentBack = listings
    .filter((item) => item.approval === 'Rejected' && !item.removed)
    .map((listing) => ({ kind: 'sent-back', key: `sent-back-${listing.id}`, listing }))
  return [...requests, ...chats, ...sentBack]
}

// The four numbers at the top of the landlord dashboard. Each carries the sentence that says
// what to do about it.
export function landlordKpis({ listings, reservations, now = Date.now() }) {
  const pending = reservations.filter((item) => item.status === 'Pending')
  const oldest = pending.length ? Math.max(...pending.map((item) => daysSince(item.date, now))) : 0
  const totalRooms = listings.reduce((sum, listing) => sum + listing.totalRooms, 0)
  const freeRooms = listings.reduce((sum, listing) => sum + listing.availableRooms, 0)
  const freeSlots = listings.reduce((sum, listing) => sum + listing.availableSlots, 0)
  const approved = reservations.filter((item) => item.status === 'Approved').length
  const declined = reservations.filter((item) => item.status === 'Declined').length
  const answered = approved + declined
  const replyDays = reservations.filter((item) => item.decidedAt && (item.status === 'Approved' || item.status === 'Declined')).map((item) => Math.max(0, daysSince(item.date, now) - daysSince(item.decidedAt, now)))
  const typicalReply = median(replyDays)
  return {
    waiting: { count: pending.length, oldest },
    occupancy: totalRooms ? { percent: Math.round(((totalRooms - freeRooms) / totalRooms) * 100), freeRooms, freeSlots, totalRooms } : null,
    reply: typicalReply === null ? null : { days: typicalReply, sample: replyDays.length },
    approval: answered ? { percent: Math.round((approved / answered) * 100), approved, answered } : null,
  }
}

// The one thing worth saying about a listing right now, or null. `peers` are the other approved
// listings on the platform (to compare the rent with).
export function propertyCheck({ listing, requests, peers, now = Date.now() }) {
  const edit = `/landlord/listings/${listing.id}/edit`
  if (listing.approval === 'Rejected' && !listing.removed) return { tone: 'bad', text: listing.rejectionReason ? `Sent back: ${listing.rejectionReason}` : 'Sent back for changes.', action: { label: 'Fix it', to: edit } }
  if (listing.approval === 'Pending' && !listing.removed) {
    const waited = listing.submittedAt ? daysSince(listing.submittedAt, now) : 0
    return { tone: 'info', text: `In admin review${waited > 0 ? ` for ${dayCount(waited)}` : ' since today'}. Boarders can’t see it yet.` }
  }
  if (!listing.photos?.length) return { tone: 'warn', text: 'No photos yet, so boarders only see an illustration.', action: { label: 'Add photos', to: edit } }
  if (listing.views >= 30 && requests === 0) return { tone: 'warn', text: `${listing.views} views and no requests yet. Check the rent and the photos.`, action: { label: 'Edit listing', to: edit } }
  const similar = peers.filter((item) => item.id !== listing.id && item.roomType === listing.roomType && item.price > 0)
  const typical = similar.length >= 3 ? median(similar.map((item) => item.price)) : null
  if (typical && listing.price > typical * 1.15) return { tone: 'warn', text: `${formatPeso(listing.price)} is above the ${formatPeso(typical)} median for ${similar.length} similar rooms.`, action: { label: 'Edit rent', to: edit } }
  if (listing.totalRooms > 0 && listing.availableRooms === listing.totalRooms) return { tone: 'info', text: 'Every room is open.' }
  if (listing.totalRooms > 0 && listing.availableRooms === 0) return { tone: 'good', text: 'Full right now.' }
  return null
}
