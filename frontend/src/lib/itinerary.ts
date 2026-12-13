import { distanceKm, type LngLat } from './geo'

export type TravelMode = 'walking' | 'driving' | 'cycling'

export interface Stop extends LngLat {
  /** Unique inside the itinerary, so the same place can be visited twice. */
  key: string
  placeId: string
  name: string
  kind: string
  subtitle?: string | null
  note?: string
}

export interface Day {
  key: string
  stops: Stop[]
}

export interface SavedTripRef {
  id: string
  version: number
  role: 'owner' | 'editor'
  /** Content as it was last saved, to tell whether there are unsaved changes. */
  snapshot?: string
}

export interface Itinerary {
  title: string
  mode: TravelMode
  days: Day[]
  /** Present once the trip is saved in the account. */
  saved?: SavedTripRef
}

export type NewStop = Omit<Stop, 'key'>

export const DAY_COLORS = ['#2dd4bf', '#f59e0b', '#a78bfa', '#f472b6', '#60a5fa', '#34d399', '#fb7185', '#facc15']

export const dayColor = (index: number) => DAY_COLORS[index % DAY_COLORS.length]

/** Distance above which two stops are joined with a flight-like arc instead of a road route. */
export const ARC_THRESHOLD_KM = 300

let counter = 0
export const newKey = () => `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`

export function emptyItinerary(): Itinerary {
  return { title: '', mode: 'walking', days: [{ key: newKey(), stops: [] }] }
}

const clampDay = (itinerary: Itinerary, dayIndex: number) => Math.min(Math.max(dayIndex, 0), itinerary.days.length - 1)

function updateDay(itinerary: Itinerary, dayIndex: number, update: (stops: Stop[]) => Stop[]): Itinerary {
  return {
    ...itinerary,
    days: itinerary.days.map((day, index) => (index === dayIndex ? { ...day, stops: update(day.stops) } : day)),
  }
}

export function addStop(itinerary: Itinerary, dayIndex: number, stop: NewStop): Itinerary {
  return updateDay(itinerary, clampDay(itinerary, dayIndex), (stops) => [...stops, { ...stop, key: newKey() }])
}

export function removeStop(itinerary: Itinerary, dayIndex: number, stopKey: string): Itinerary {
  return updateDay(itinerary, dayIndex, (stops) => stops.filter((stop) => stop.key !== stopKey))
}

export function moveStop(itinerary: Itinerary, dayIndex: number, stopKey: string, offset: -1 | 1): Itinerary {
  return updateDay(itinerary, dayIndex, (stops) => {
    const from = stops.findIndex((stop) => stop.key === stopKey)
    const to = from + offset
    if (from < 0 || to < 0 || to >= stops.length) return stops
    const next = [...stops]
    ;[next[from], next[to]] = [next[to], next[from]]
    return next
  })
}

export function moveStopToDay(itinerary: Itinerary, fromDay: number, stopKey: string, toDay: number): Itinerary {
  if (fromDay === toDay) return itinerary
  const stop = itinerary.days[fromDay]?.stops.find((item) => item.key === stopKey)
  if (!stop || !itinerary.days[toDay]) return itinerary
  const removed = removeStop(itinerary, fromDay, stopKey)
  return updateDay(removed, toDay, (stops) => [...stops, stop])
}

export function setNote(itinerary: Itinerary, dayIndex: number, stopKey: string, note: string): Itinerary {
  return updateDay(itinerary, dayIndex, (stops) => stops.map((stop) => (stop.key === stopKey ? { ...stop, note } : stop)))
}

export function addDay(itinerary: Itinerary): Itinerary {
  return { ...itinerary, days: [...itinerary.days, { key: newKey(), stops: [] }] }
}

/** Removes a day; its stops move to the previous day (or the next one when removing the first). */
export function removeDay(itinerary: Itinerary, dayIndex: number): Itinerary {
  if (itinerary.days.length <= 1) return { ...itinerary, days: [{ ...itinerary.days[0], stops: [] }] }
  const orphanStops = itinerary.days[dayIndex]?.stops ?? []
  const days = itinerary.days.filter((_, index) => index !== dayIndex)
  const target = dayIndex === 0 ? 0 : dayIndex - 1
  days[target] = {
    ...days[target],
    stops: dayIndex === 0 ? [...orphanStops, ...days[target].stops] : [...days[target].stops, ...orphanStops],
  }
  return { ...itinerary, days }
}

export function stopCount(itinerary: Itinerary): number {
  return itinerary.days.reduce((total, day) => total + day.stops.length, 0)
}

/**
 * Splits a day's stops into groups that can be travelled by road. Two consecutive stops further
 * apart than the threshold start a new group; the gap between groups is drawn as an arc.
 */
export function routeGroups(stops: Stop[], thresholdKm = ARC_THRESHOLD_KM): Stop[][] {
  const groups: Stop[][] = []
  let current: Stop[] = []
  for (const stop of stops) {
    const previous = current[current.length - 1]
    if (previous && distanceKm(previous, stop) > thresholdKm) {
      groups.push(current)
      current = []
    }
    current.push(stop)
  }
  if (current.length) groups.push(current)
  return groups
}

/** Pairs of consecutive stops (across the whole trip) that are far enough apart to need an arc. */
export function longJumps(itinerary: Itinerary, thresholdKm = ARC_THRESHOLD_KM): { from: Stop; to: Stop; dayIndex: number }[] {
  const jumps: { from: Stop; to: Stop; dayIndex: number }[] = []
  let previous: Stop | null = null
  itinerary.days.forEach((day, dayIndex) => {
    for (const stop of day.stops) {
      if (previous && distanceKm(previous, stop) > thresholdKm) jumps.push({ from: previous, to: stop, dayIndex })
      previous = stop
    }
  })
  return jumps
}

export function boundsOf(points: LngLat[]): [[number, number], [number, number]] | null {
  if (!points.length) return null
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const point of points) {
    west = Math.min(west, point.lng)
    east = Math.max(east, point.lng)
    south = Math.min(south, point.lat)
    north = Math.max(north, point.lat)
  }
  return [
    [west, south],
    [east, north],
  ]
}

export function isItinerary(value: unknown): value is Itinerary {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Itinerary
  return typeof candidate.title === 'string' && Array.isArray(candidate.days) && candidate.days.length > 0
}

export function formatDistance(meters: number, locale: string): string {
  const km = meters / 1000
  return km < 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(meters)} m`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: km < 10 ? 1 : 0 }).format(km)} km`
}

export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

interface DayLike {
  stops: { placeId: string; name: string; kind: string; subtitle?: string | null; lat: number; lng: number; note?: string | null }[]
}

const MODES: TravelMode[] = ['walking', 'cycling', 'driving']

/** Builds an itinerary from a trip that came from the API. */
export function fromTrip(trip: { title: string; mode: string; days: DayLike[] }, saved?: SavedTripRef): Itinerary {
  return {
    title: trip.title,
    mode: MODES.includes(trip.mode as TravelMode) ? (trip.mode as TravelMode) : 'walking',
    saved,
    days: (trip.days.length ? trip.days : [{ stops: [] }]).map((day) => ({
      key: newKey(),
      stops: day.stops.map((stop) => ({ ...stop, note: stop.note ?? undefined, key: newKey() })),
    })),
  }
}

/** The body the API expects when saving. */
export function toTripInput(itinerary: Itinerary) {
  return {
    title: itinerary.title,
    mode: itinerary.mode,
    version: itinerary.saved?.version,
    days: itinerary.days.map((day) => ({
      stops: day.stops.map(({ placeId, name, kind, subtitle, lat, lng, note }) => ({
        placeId,
        name,
        kind,
        subtitle: subtitle ?? null,
        lat,
        lng,
        note: note || null,
      })),
    })),
  }
}

/** A comparable string of the trip content, ignoring keys and save metadata. */
export function snapshotOf(itinerary: Itinerary): string {
  const { title, mode, days } = toTripInput(itinerary)
  return JSON.stringify({ title, mode, days })
}
