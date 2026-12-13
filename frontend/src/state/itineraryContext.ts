import { createContext, useContext } from 'react'
import type { Itinerary, NewStop, SavedTripRef, TravelMode } from '../lib/itinerary'

export interface ItineraryActions {
  itinerary: Itinerary
  activeDay: number
  setActiveDay: (index: number) => void
  setTitle: (title: string) => void
  setMode: (mode: TravelMode) => void
  addStop: (stop: NewStop, dayIndex?: number) => void
  removeStop: (dayIndex: number, stopKey: string) => void
  moveStop: (dayIndex: number, stopKey: string, offset: -1 | 1) => void
  moveStopToDay: (fromDay: number, stopKey: string, toDay: number) => void
  setNote: (dayIndex: number, stopKey: string, note: string) => void
  addDay: () => void
  removeDay: (dayIndex: number) => void
  replace: (itinerary: Itinerary) => void
  /** Adds whole days at the end of the trip, or replaces all days when `replaceAll` is true. */
  appendDays: (days: { stops: NewStop[] }[], replaceAll?: boolean) => void
  markSaved: (saved: SavedTripRef) => void
  reset: () => void
}

export const ItineraryContext = createContext<ItineraryActions | null>(null)

export function useItinerary(): ItineraryActions {
  const value = useContext(ItineraryContext)
  if (!value) throw new Error('useItinerary must be used inside ItineraryProvider')
  return value
}
