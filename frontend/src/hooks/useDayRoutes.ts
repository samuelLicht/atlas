import { useEffect, useMemo, useState } from 'react'
import { routesApi, type RouteResult } from '../lib/api'
import { routeGroups, type Itinerary, type TravelMode } from '../lib/itinerary'

export interface DayRoute {
  /** Road or path geometries, one per group of nearby stops. */
  paths: [number, number][][]
  /** Straight segments drawn when no route could be found. */
  fallbacks: [number, number][][]
  distanceMeters: number
  durationSeconds: number
  loading: boolean
}

type RouteEntry = { status: 'ok'; route: RouteResult } | { status: 'failed' }

const routeKey = (mode: TravelMode, coordinates: [number, number][]) =>
  `${mode}|${coordinates.map(([lng, lat]) => `${lng.toFixed(5)},${lat.toFixed(5)}`).join(';')}`

/** Fetches the route of every day of the trip, reusing routes that were already fetched. */
export function useDayRoutes(itinerary: Itinerary): DayRoute[] {
  const [entries, setEntries] = useState<Record<string, RouteEntry>>({})

  const requests = useMemo(
    () =>
      itinerary.days.map((day) =>
        routeGroups(day.stops)
          .filter((group) => group.length >= 2)
          .map((group) => {
            const coordinates = group.map((stop) => [stop.lng, stop.lat] as [number, number])
            return { key: routeKey(itinerary.mode, coordinates), coordinates }
          }),
      ),
    [itinerary.days, itinerary.mode],
  )

  useEffect(() => {
    const missing = requests.flat().filter((request) => !entries[request.key])
    if (!missing.length) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      for (const request of missing) {
        routesApi
          .route(itinerary.mode, request.coordinates, controller.signal)
          .then((route) => setEntries((current) => ({ ...current, [request.key]: { status: 'ok', route } })))
          .catch(() => {
            if (!controller.signal.aborted) {
              setEntries((current) => ({ ...current, [request.key]: { status: 'failed' } }))
            }
          })
      }
    }, 400)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [requests, entries, itinerary.mode])

  return useMemo(
    () =>
      requests.map((dayRequests) => {
        const result: DayRoute = { paths: [], fallbacks: [], distanceMeters: 0, durationSeconds: 0, loading: false }
        for (const request of dayRequests) {
          const entry = entries[request.key]
          if (!entry) {
            result.loading = true
            result.fallbacks.push(request.coordinates)
          } else if (entry.status === 'ok') {
            result.paths.push(entry.route.geometry)
            result.distanceMeters += entry.route.distanceMeters
            result.durationSeconds += entry.route.durationSeconds
          } else {
            result.fallbacks.push(request.coordinates)
          }
        }
        return result
      }),
    [requests, entries],
  )
}
