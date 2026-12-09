// Placeholder art has only three rooms and three houses, so listings without photos used to
// look identical. A tone recolours the walls, bedding and roofs: a listing can set art.tone,
// otherwise one is picked from its id, so the same listing always looks the same.
export const TONE_COUNT = 6

export function toneOf(listing) {
  if (Number.isInteger(listing.art?.tone)) return listing.art.tone % TONE_COUNT
  let hash = 0
  for (const character of String(listing.id)) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return hash % TONE_COUNT
}
