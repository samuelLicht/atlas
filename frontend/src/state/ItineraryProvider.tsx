import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as model from '../lib/itinerary'
import type { Itinerary, NewStop, SavedTripRef, TravelMode } from '../lib/itinerary'
import { ItineraryContext, type ItineraryActions } from './itineraryContext'

const STORAGE_KEY = 'atlas.draft'

function load(): Itinerary {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (model.isItinerary(parsed)) return parsed
    }
  } catch {
    // Ignore broken or unavailable storage and start a new draft.
  }
  return model.emptyItinerary()
}

/** Keeps the trip being planned, shared by the explore and plan pages and saved in the browser. */
export default function ItineraryProvider({ children }: { children: ReactNode }) {
  const [itinerary, setItinerary] = useState<Itinerary>(load)
  const [activeDay, setActiveDayState] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(itinerary))
    } catch {
      // Storage full or disabled: the draft just isn't kept between visits.
    }
  }, [itinerary])

  const safeDay = Math.min(activeDay, itinerary.days.length - 1)
  const setActiveDay = useCallback((index: number) => setActiveDayState(Math.max(0, index)), [])

  const actions = useMemo<ItineraryActions>(
    () => ({
      itinerary,
      activeDay: safeDay,
      setActiveDay,
      setTitle: (title: string) => setItinerary((current) => ({ ...current, title })),
      setMode: (mode: TravelMode) => setItinerary((current) => ({ ...current, mode })),
      addStop: (stop: NewStop, dayIndex?: number) =>
        setItinerary((current) => model.addStop(current, dayIndex ?? safeDay, stop)),
      removeStop: (dayIndex, stopKey) => setItinerary((current) => model.removeStop(current, dayIndex, stopKey)),
      moveStop: (dayIndex, stopKey, offset) => setItinerary((current) => model.moveStop(current, dayIndex, stopKey, offset)),
      moveStopToDay: (fromDay, stopKey, toDay) =>
        setItinerary((current) => model.moveStopToDay(current, fromDay, stopKey, toDay)),
      setNote: (dayIndex, stopKey, note) => setItinerary((current) => model.setNote(current, dayIndex, stopKey, note)),
      addDay: () => {
        setItinerary((current) => model.addDay(current))
        setActiveDayState(itinerary.days.length)
      },
      removeDay: (dayIndex) => {
        setItinerary((current) => model.removeDay(current, dayIndex))
        setActiveDayState((day) => Math.max(0, day >= dayIndex ? day - 1 : day))
      },
      replace: (next: Itinerary) => {
        setItinerary(next)
        setActiveDayState(0)
      },
      appendDays: (days, replaceAll) => {
        setItinerary((current) => {
          const added = days.map((day) => ({
            key: model.newKey(),
            stops: day.stops.map((stop) => ({ ...stop, key: model.newKey() })),
          }))
          const keep = replaceAll ? [] : current.days.filter((day, index) => day.stops.length > 0 || index < current.days.length - 1)
          return { ...current, days: [...keep, ...added] }
        })
        setActiveDayState(replaceAll ? 0 : itinerary.days.length)
      },
      markSaved: (saved: SavedTripRef) => setItinerary((current) => ({ ...current, saved })),
      reset: () => {
        setItinerary(model.emptyItinerary())
        setActiveDayState(0)
      },
    }),
    [itinerary, safeDay, setActiveDay],
  )

  return <ItineraryContext.Provider value={actions}>{children}</ItineraryContext.Provider>
}
