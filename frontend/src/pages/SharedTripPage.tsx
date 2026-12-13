import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import type { MapLine, MapMarker } from '../components/map/WorldMap'
import { tripsApi, type SharedTrip } from '../lib/api'
import { greatCircle } from '../lib/geo'
import { boundsOf, dayColor, fromTrip, longJumps } from '../lib/itinerary'
import { useItinerary } from '../state/itineraryContext'

const WorldMap = lazy(() => import('../components/map/WorldMap'))

/** Read-only view of a trip opened from its public link. */
export default function SharedTripPage() {
  const { token = '' } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { replace } = useItinerary()
  const [trip, setTrip] = useState<SharedTrip | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    tripsApi
      .shared(token)
      .then(setTrip)
      .catch(() => setFailed(true))
  }, [token])

  const itinerary = useMemo(() => (trip ? fromTrip(trip) : null), [trip])

  const markers = useMemo<MapMarker[]>(
    () =>
      itinerary?.days.flatMap((day, dayIndex) =>
        day.stops.map((stop, index) => ({
          id: stop.key,
          lat: stop.lat,
          lng: stop.lng,
          label: stop.name,
          badge: String(index + 1),
          variant: 'stop' as const,
          color: dayColor(dayIndex),
        })),
      ) ?? [],
    [itinerary],
  )

  const lines = useMemo<MapLine[]>(() => {
    if (!itinerary) return []
    const result: MapLine[] = []
    itinerary.days.forEach((day, dayIndex) => {
      if (day.stops.length > 1) {
        result.push({
          type: 'Feature',
          properties: { kind: 'arc', color: dayColor(dayIndex) },
          geometry: { type: 'LineString', coordinates: day.stops.map((stop) => [stop.lng, stop.lat]) },
        })
      }
    })
    for (const jump of longJumps(itinerary)) {
      result.push({
        type: 'Feature',
        properties: { kind: 'arc', color: dayColor(jump.dayIndex) },
        geometry: { type: 'LineString', coordinates: greatCircle(jump.from, jump.to) },
      })
    }
    return result
  }, [itinerary])

  const bounds = useMemo(() => (itinerary ? boundsOf(itinerary.days.flatMap((day) => day.stops)) : null), [itinerary])

  if (failed) {
    return (
      <section className="page page--narrow">
        <h1 className="page-title">{t('shared.notFoundTitle')}</h1>
        <p className="muted">{t('shared.notFoundText')}</p>
      </section>
    )
  }

  return (
    <div className="explore">
      <Suspense fallback={<div className="world-map world-map--loading" />}>
        <WorldMap markers={markers} lines={lines} bounds={bounds} />
      </Suspense>
      <aside className="side-panel">
        {!trip || !itinerary ? (
          <p className="muted">{t('shared.loading')}</p>
        ) : (
          <>
            <p className="place-card-kind">{t('shared.kicker', { name: trip.owner.name })}</p>
            <h1 className="side-panel-title">{trip.title}</h1>
            <button
              type="button"
              className="btn btn-primary btn-small"
              onClick={() => {
                if (window.confirm(t('shared.copyConfirm'))) {
                  replace(fromTrip(trip))
                  navigate('/planificar')
                }
              }}
            >
              {t('shared.copy')}
            </button>
            <ol className="day-list shared-days">
              {itinerary.days.map((day, dayIndex) => (
                <li key={day.key} className="day" style={{ '--day-color': dayColor(dayIndex) } as React.CSSProperties}>
                  <div className="day-header">
                    <span className="day-title">
                      <span className="day-dot" />
                      {t('plan.day', { number: dayIndex + 1 })}
                    </span>
                  </div>
                  <ol className="stop-list">
                    {day.stops.map((stop, index) => (
                      <li key={stop.key} className="stop">
                        <span className="stop-number">{index + 1}</span>
                        <span className="stop-name">
                          <span>{stop.name}</span>
                          {stop.note ? <small>{stop.note}</small> : stop.subtitle && <small>{stop.subtitle}</small>}
                        </span>
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  )
}
